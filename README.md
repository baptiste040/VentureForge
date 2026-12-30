# VentureForge

**Main use: a hackathon, from the brief to the submission.** One skill, three stages, run one at a time:

| You say | You get |
|---|---|
| `/hackathon <brief or link>` | A recommendation, 3 ideas compared on the jury's criteria, a short framing (user, demo, what to build, plan, pitch) |
| "On démarre" | The riskiest technical point tested against a number set beforehand, then a starter project that plays the demo path end to end |
| "Prépare le rendu" | The submission text, the pitch with likely jury questions, and a narrated demo video of the real product |

Everything is in one instruction file, [`hackathon/SKILL.md`](hackathon/SKILL.md), with no agents. Install it by saving it as a skill in Claude, or by copying it to `.claude/skills/hackathon/SKILL.md`. One worked example of the first stage: [`hackathon/exemples/mistral-mcp-2025.md`](hackathon/exemples/mistral-mcp-2025.md), written with the first version, so its layout differs.

**The demo video.** [`hackathon/video/film.mjs`](hackathon/video/film.mjs) plays a scenario (`demo.json`) on the running product and films it: pointer, keys pressed, subtitles, voice. If a step fails or the promised result does not appear, no video is written. It needs Node 18, Chrome or Edge, and ffmpeg (`winget install Gyan.FFmpeg` on Windows). The voice is your own recording, or a free offline one (`pip install kokoro-onnx soundfile`, about 120 MB downloaded once). Phone, terminal or hardware footage goes in as clips. Tried on Linux only so far.

**Everything below describes the earlier startup funnel, set aside in December 2026.** It still works (`/venture-forge`) but is far too heavy for a hackathon.

---

**An idea funnel for Claude Code.** Give it a niche or a brief (hackathon instructions, a theme, a customer segment). It first looks for problems people voice or already pay for, generates ideas from them, examines them one after another, eliminates most of them with a recorded reason and source, attacks the survivors, runs real tests on the finalists, and gives you one table: every idea, where it died and why, and a ranked shortlist with what was tested and what was not.

```
brief → criteria (locked) → proven problems → 20-45 ideas → dedupe → quick screen in two passes (moat included) → attack → ≤ 3 finalists → real tests → RESULTS.md
```

It only looks for **software to develop**: SaaS, API, app, extension or developer tool.

It does not build the winning idea. It tells you which ideas are worth your time, and shows its work.

## What it can and cannot test

| Can test (agents do it) | Cannot test |
|---|---|
| Does it already exist? (named products, URLs) | Whether people would pay |
| Is there a documented user with this problem? | Whether they would change habits |
| Does it fit the brief's criteria? | Anything needing a conversation with a real person |
| How much does the problem hurt, from what users write publicly? (tension, 0-3) | |
| Does something scarce build up that a copycat would lack, and who holds it today? (moat, 0-3: a plausible mechanism, not an advantage already won) | |
| Is there a dated market or technology signal? (investor requests, funding, new capabilities, rules; 0-2) | |
| Does the data it depends on exist and is it usable? | |
| Does the hard technical part work on a real case? | |
| Does it beat the obvious alternative on the same inputs? | |

Demand stays "not tested" in the report until you supply real material (call notes, pre-orders) under `runs/<slug>/human/`.

## Installation

Requirements: [Claude Code](https://claude.com/claude-code), Node.js ≥ 18. No npm dependencies.

```bash
git clone https://github.com/baptiste040/VentureForge.git
cd VentureForge
npm test          # 16 tests: funnel rules, report, hooks
claude            # CLAUDE.md, agents, skill and hooks load automatically
```

Web research uses Claude Code's built-in WebSearch / WebFetch.

## Use

```
/venture-forge <niche or brief>      start a funnel (quick size: 4 angles, 20-28 ideas)
/venture-forge <brief> complet       wide size: 6-8 angles, 30-45 ideas, up to 10 attacked
/venture-forge resume                continue the active run from disk
/venture-forge status                where the active run stands
```

You can also just describe the niche or paste the brief in plain language.

The run goes end to end without asking for confirmation. It stops only if a test needs something it must not do alone (contact people, publish, spend money) or something it does not have (an API key, a dataset behind a login).

## What you get

`runs/<slug>/RESULTS.md`, in your language:

- **Funnel counts**: generated → unique → passed the screen → survived the attack → finalists → still standing after tests.
- **Finalists, ranked**: the pitch, the strongest argument against, each test with its kill criterion (written before the test), the outcome and the measured numbers, then what was not tested.
- **Proven problems** the ideas started from, with what people do or pay today.
- **Criteria** used to judge relevance, fixed before any idea was generated.
- **All ideas**: one line each, with the stage where it died, the reason, and links to the sources.

Also `runs/<slug>/demo/<id>/demo.mp4`, a 45-second silent demo video per standing finalist, all built on the same outline so they can be compared: the problem, a real case, the simulated product at work, the best measured number, then a closing card written from the registers (need, moat, potential, strongest objection, what is not proven). Filming needs Chrome or Edge; ffmpeg is used when installed.

And `runs/<slug>/pitch.html`, a page that defends each standing finalist with reconstitutions built from real test cases (advocacy, not the record), and for each demand test a conversation kit in `tests/<id>/kit.md`.

Behind it, in `runs/<slug>/`: `brief.md`, `criteria.json`, one file per idea (`ideas/I<n>.json`), one attack report per surviving idea (`attack/`), one directory per test with its script and raw output (`tests/`).

## How it stays honest

Rules enforced by the CLI (`node scripts/vf.mjs`), not by prompt:

| Rule | Enforcement |
|---|---|
| Criteria are decided before ideas exist | ideas cannot be imported until `criteria lock`; editing criteria afterwards fails lint until an explicit `--relock "reason"` |
| An idea cannot pass the screen unexamined | `advance` requires the three checks filled, ≥ 2 search queries listed, and evidence for a "real user" pass |
| Ideas start from a proven need | from schema 6, `ideas import` requires a `problem_id`; `problems import` refuses a problem without users' own words or proof of spending, read in full |
| Software only | from schema 6, `ideas import` refuses an idea whose card does not say which form of software it is and what is coded first |
| No finalist without need and moat | from schema 6, a finalist needs tension ≥ 2 and moat ≥ 2; an asset held by someone else is level 0 and kills, public data or an agreement not yet obtained is level 1 at most |
| Potential does not jump the queue | from schema 6, promotion and ranking follow need, then moat, then potential; departing from it requires `--why`, and a ranking departure is printed in the report |
| Tension is not inflated | level ≥ 2 requires a user's own words on a page read in full; an article about users is level 1; "not found" requires the queries run |
| A market signal is dated | level 2 requires an evidence item carrying the date of the announcement |
| An idea is a project, not a phrase | from schema 4, an idea cannot pass the screen without a card saying customer, problem, product, who pays and the large version, a "project or feature?" verdict and a potential grade |
| "Already exists" needs a used product | a screen kill on `exists` is refused without the sign that the targeted customer already uses the existing solution |
| An idea cannot be killed on a feeling | `kill` requires a failed check; "already exists" needs the existing solution's URL; "off-brief" needs the criterion id; an attack kill needs evidence; a test kill needs a failed test |
| A kill criterion cannot be read two ways | from schema 5, `test add` refuses a criterion without a number or joining two conditions with "and", and requires what counts and what does not; a result that left its method must say so and is `inconclusive` unless the deviation is justified |
| Kill criteria are written before the test | `test.json` is written only by the CLI; a recorded result cannot be replaced; a hook denies direct edits |
| A test result is backed by raw output | `test result` requires an existing artifact file inside the run |
| A pasted thread is the human's material | a `user-voice` evidence item can point to a thread the human copied under `human/` (sites agents cannot read); it must exist there |
| Agents cannot claim demand | a `demand` test can only be closed with a file under `human/`; `vf kit` prepares the conversations (who, questions, grid) in the test folder, which cannot close it |
| Known products are not researched twice | `known/` holds the products found by earlier runs with their sign of adoption and the date checked; `vf known add` refuses an entry without them, `vf known search` flags entries older than 90 days |
| The report cannot say more than the registers | `report` is generated from the files and refuses to run if lint fails |

These checks catch missing work, not bad work. The orchestrating session is instructed to open the sources behind the important kills and to compare test artifacts with recorded results; that part is judgment and is not mechanically enforced.

## Agents

| Agent | Role |
|---|---|
| `problem-scout` (Sonnet) | problems people voice, pay for or work around, from one family of sources; never a solution |
| `idea-generator` (Sonnet) | many ideas from the proven problems, through one assigned angle (replace the spend, asset first, pains, market signals, tech frontier, what changed, manual workflows, obvious, adjacent, contrarian); run in parallel |
| `screener` (Sonnet) | quick elimination screen on a batch of ideas, one at a time, in two passes: first *fit / already exists / project or feature / moat / potential* for every idea, then *user / tension / market / card* only for the ideas kept |
| `red-team` (session model) | adversarial review of one surviving idea; proposes the tests that could kill it |
| `demo-maker` (session model) | the 45-second demo video of one standing finalist; set aside, not installed (draft in `maj-claude/`) |
| `tester` (session model) | runs one registered test for real and records the outcome against the pre-set kill criterion |

The main Claude Code session orchestrates (see `CLAUDE.md` and `.claude/skills/venture-forge/SKILL.md`).

### Cost

A run costs mostly what the agents read on the web. The third run (47 ideas, every agent on the session's top model, every idea fully graded) recorded about 2.1 million tokens for 23 of its agents: 0.82 M for the screen, 0.67 M for the attack, 0.54 M for the tests (7 generators and the orchestrating session not counted). Since then:

- generation and screening run on Sonnet; attack and tests keep the session's model;
- the screen has two passes, so tension, market and the card are researched only for ideas that survive the cheap checks and a comparison on potential;
- products already found are kept in `known/` and not researched again;
- agents run in waves of at most 4, each told its search budget;
- two sizes: **quick** (default) and **complet / full**.

`vf cost add` records each agent's tokens and `RESULTS.md` sums them, so the next run can be compared with this one.

## CLI

```
node scripts/vf.mjs help
node scripts/vf.mjs status          # funnel counts, what is waiting at each stage
node scripts/vf.mjs problems        # proven problems, strongest need first
node scripts/vf.mjs shortlist       # live ideas by need, then moat, then potential
node scripts/vf.mjs lint            # check criteria, problems, ideas, tests
node scripts/vf.mjs report          # regenerate RESULTS.md
node scripts/vf.mjs kit <test-id>   # conversation kit for a demand test
node scripts/vf.mjs demo render <id>   # film a finalist's demo (after demo new and demo stills)
node scripts/vf.mjs known search <words>   # products already found by earlier runs
node scripts/vf.mjs cost            # tokens per stage and model
```

## Limits

- **Not benchmarked.** There is no measurement yet showing this funnel finds better ideas than a single well-written prompt; `methodology/benchmark.md` describes the comparison, which has not been run. Treat its output as a structured, sourced first pass.
- **Schema 6 (proven problems, moat, selection order) has not been used on a live run yet**; its CLI rules are tested. The CLI checks that a moat is argued and sourced, not that the argument is right.
- **Four runs so far, all before schema 6** (AI against disinformation; AI and cybersecurity, twice; ecology and carbon). The first showed generators working from press snippets rather than users; the second ended on one narrow feature, which led to the startup card, the "project or feature?" check and the potential grade; the third (47 ideas) exercised those and ended with two finalists standing and demand not tested.
- **Not yet exercised on a live run**, though their CLI rules are tested: the Sonnet split, the two-pass screen and the two sizes; strict kill criteria (`counts` / `excludes` / `deviation`); the demand kit; the `known/` registry (seeded by hand with 23 products; how well a word search finds a product described in other words is untested); threads pasted under `human/voices/`; waves of 4 agents; the cost record. A lighter model reads sources less carefully, so expect more doubtful screen kills; the manager still opens the sources behind the kills that matter.
- Tension and market levels measure what is written publicly. They are not demand.
- Whether a card is understandable and whether a potential grade is fair are judgments no check enforces.
- Demo videos: one made so far, from an earlier run, on Linux. The CLI checks that the notice and the closing card are visible and that sources are listed, not that each fact matches its source.
- The pitch page is written by the manager from the run's files, following rules in the skill. Unlike `RESULTS.md` it is not generated by code and no check enforces those rules: treat it as advocacy and `RESULTS.md` as the record.
- Screening is fast by design, so a kill can be wrong. Every kill keeps its reason and source so you can overturn it (`vf revive`).
- Sources are checked by agents; a URL in the table means a page was found, and `(search snippet only)` marks the ones that were not opened.
- The cost record counts the tokens agents report, not the orchestrating session.
- The guard hook is a guardrail, not a security boundary.

## History

- **v0.1** was a single-project "entrepreneurial operating environment" (stages, gates, investment committee, build workflow). It went deep on one idea and stopped at a recommendation. Its specification is in the git history (`docs/spec.md`, removed in v0.3).
- **v0.2** replaced it with the funnel, then added tension and market grades (schema 3) and the startup card (schema 4).
- **v0.3**: cost (Sonnet for generation and screening, two-pass screen, two sizes, cost record), strict kill criteria (schema 5), demand kit, shared registry of known products, threads pasted by the human, agent waves, benchmark protocol.
- **Unreleased**: proven problems before ideas, eliminatory moat grade, selection by need, then moat, then potential, software only (schema 6); demo video per finalist. Earlier runs keep their own rules.
