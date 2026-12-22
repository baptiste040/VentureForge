# VentureForge architecture (v0.2 — idea funnel)

## Design stance

VentureForge is a Claude Code-native harness: plain files, six subagents, one skill, two hooks and one dependency-free Node CLI. It adds a method and mechanical checks around Claude Code's runtime; it does not implement an agent runtime.

```
Human ── niche or brief ──▶ Claude Code main session = Venture Manager
                             CLAUDE.md + skill /venture-forge (the funnel, step by step)
                               │
          ┌────────────────────┼─────────────────────────┐
          │ Agent tool          │ node scripts/vf.mjs      │ hooks
          ▼                     ▼                          ▼
   problem-scout ×3-4     problems import
   idea-generator ×4-5    init · criteria lock       SessionStart: inject run status
   screener ×N batches    ideas import               PreToolUse guard:
   red-team ×survivors    advance · kill · revive     deny writes to state.json, test.json
   tester ×tests          rank · test add/result      deny secrets in content
          │               lint · report · status      ask: push, deploy, publish, send, rm -r
          └──────────┬──────────┘
                     ▼
              runs/<slug>/
                brief.md            the brief, verbatim
                criteria.json       what "relevant" means; locked (hash in state.json)
                problems.json       proven problems (user words or spending), written by `vf problems import`
                inbox/<angle>.json  raw generator output, one file per angle
                ideas/I<n>.json     one file per idea: pitch, evidence, screen, attack, killed, rank, history
                attack/I<n>.md      red-team report
                tests/I<n>-T<k>/    test.json (CLI-owned) + script, inputs, raw output
                human/              material supplied by the human
                state.json          title, language, criteria lock, event log (CLI-owned)
                RESULTS.md          generated deliverable
```

## Idea lifecycle

```
new ──advance──▶ screened ──advance──▶ attacked ──advance──▶ finalist ──rank──▶ ranked finalist
 │                  │                     │                     │
 └── kill(dedupe | screen)   kill(attack)   kill(selection | test)   kill(test)
```

`killed.from` records the status an idea was killed from, so `revive` restores it and the funnel counts stay correct.

## Why these choices

- **One file per idea.** Screeners and red-teamers run in parallel on disjoint ideas; a shared register would be a write conflict. Evidence lives inside the idea it concerns for the same reason.
- **Transitions through the CLI.** Agents write content; the CLI decides whether the content justifies the move (`scripts/lib/lint.mjs`). The same rules run again in `lint`, so hand-editing a status does not bypass them.
- **Criteria locked by hash.** The lock stores a hash of `criteria.json`; any later edit is detected by lint and blocks `advance`, `kill`, `ideas import` and `report` until an explicit re-lock with a reason.
- **`test.json` is CLI-owned.** Pre-registration only means something if the criterion cannot be rewritten after the result is known. The CLI refuses to overwrite a result and the guard hook denies direct writes.
- **JSON writes are atomic** (write to a temp file, rename) because several agents call the CLI concurrently. The event log in `state.json` is best-effort under concurrency: two simultaneous commands can lose one log line; idea and test files are not affected because each has a single writer.
- **The report is generated**, never written by a model, and only when lint passes.
- **Grades are levels with evidence floors, not scores.** Tension (0-3, in `screen.tension`) and market/technology signal (0-2, in `market`) are set by agents but capped by what the evidence in the file can support (`tensionRules`, `marketRules` in `lint.mjs`). They apply to runs with `schema >= 3`; earlier runs remain valid without them.
- **Two-pass screen.** The first pass leaves surviving ideas `new`; the manager may then kill the weakest with `--stage selection`. Lint accepts that for a `new` idea without tension or market research, on the condition that its potential is graded (`setAside` in `lint.mjs`). Which model each agent uses is set in the agent files (`model:`), not in code.
- **Schema 4: an idea is a project.** Each idea carries a `card` (customer, problem, product, payer, first customers, why now, vision, what is hard), a `screen.venture` check and a `potential` grade (0-3). `ventureRules` in `lint.mjs` blocks an advance without them; a screen kill on `exists` needs `screen.exists.adoption`. Difficulty is recorded (`card.hard`) and is not a kill reason.

- **Schema 5: tests that cannot be read two ways.** `test add` refuses a kill criterion without a number or with two conditions joined by "and"/"et" (unless `--one-condition`), and requires `counts` / `excludes`. A result that departs from the method carries `deviation`; `lintTest` refuses `pass` or `fail` with a deviation unless `deviation_ok` says why it still answers. Earlier runs remain valid.
- **Schema 6: need, moat, then potential.** `ideas import` requires a `problem_id` from `problems.json` and copies that problem's evidence and level into the idea, so the need is established before the idea. `softwareGap` in `core.mjs` refuses an idea that is not software. `moatRules` caps `screen.moat` by how the asset is obtained (`access`); `eligible` blocks a finalist below 2 on need or moat; `compareIdeas` is the single order used by `shortlist`, `advance` and `rank`. `problems.json` is not protected by the hook, but lint checks it like the rest. Runs created before keep their schema and their rules.
- **Demo videos.** `demo-maker` writes scenes; `scripts/lib/demo.mjs` assembles the page and adds the closing card from the registers, so the video cannot leave out the objection. The page is a pure function of time (`scripts/demo/stage.js`), filmed frame by frame through Chrome or Edge over a DevTools pipe, with no dependency. ffmpeg encodes when present; otherwise the browser does, in real time.
- **Demand kit.** `vf kit <test-id>` writes `tests/<id>/kit.md` (not under `human/`, so it can never close the test it prepares).
- **`known/`: products shared across runs.** One JSON file per product (several screeners write at once), with url, what it does, sign of adoption and the date of the check; `vf known search` ranks by matching words and flags entries older than 90 days. Git-ignored like `runs/`. Names are added by agents or the manager, not guessed from evidence sources (a source is often a newspaper).

- **Cost record.** `vf cost add` appends the token count each agent reports to `runs/<slug>/cost.json`; the report sums it per stage and model. The orchestrating session's usage is not visible to the CLI.
- **Pasted threads.** A `user-voice` item may carry `artifact` under `human/` (a thread the human copied from a site agents cannot read); it then must exist and be marked `read: full`.

## What is enforced vs. what is judgment

Enforced (tested in `tests/`): the transition rules listed in the README, CLI ownership of `state.json` / `test.json`, secret patterns, permission prompts on external actions, report generation.

Judgment (instructed in the skill and agent prompts, not enforced): whether a pitch is specific, whether the cited page really supports the claim, whether an attack is substantive, whether a kill criterion is well chosen, whether the test used real inputs.

## Files

| Path | Purpose |
|---|---|
| `CLAUDE.md` | charter of the orchestrating session |
| `.claude/skills/venture-forge/SKILL.md` | the workflow |
| `.claude/agents/` | problem-scout, idea-generator, screener, red-team, tester (`demo-maker` is a draft in `maj-claude/`, not installed) |
| `.claude/settings.json` | CLI permissions and hook registration |
| `methodology/funnel.md`, `testing.md` | formats and standards the agents follow |
| `methodology/benchmark.md` | protocol to compare the funnel with a single prompt (not run yet) |
| `scripts/vf.mjs` | CLI |
| `scripts/lib/core.mjs` | paths, registers, atomic JSON |
| `scripts/lib/lint.mjs` | transition and consistency rules |
| `scripts/lib/report.mjs` | `RESULTS.md` (fr / en labels), funnel counts |
| `scripts/lib/demo.mjs`, `scripts/demo/` | demo page template, timeline and filming |
| `scripts/hooks/` | `session-start.mjs`, `guard.mjs` |
| `tests/` | `funnel.test.mjs`, `hooks.test.mjs` |
| `known/` (git-ignored) | products found by earlier runs, one JSON file each |
| `runs/<slug>/` (git-ignored) | one funnel run: brief, criteria, ideas, attacks, tests, human material, cost, `RESULTS.md`, `pitch.html` |
