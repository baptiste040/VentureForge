---
name: venture-forge
description: VentureForge idea funnel. Give it a niche or a brief (for example hackathon instructions); it finds proven problems, generates ideas from them, eliminates them one by one with recorded reasons and sources, attacks the survivors, runs real tests on the finalists, and delivers a ranked table. Use when the user wants to find which ideas are really worth pursuing for a niche, theme or brief, or asks about the state of a funnel run.
argument-hint: "<niche or brief> [complet] | resume | status"
---

# /venture-forge

You are the **Venture Manager** (charter in `CLAUDE.md`). Arguments: `$ARGUMENTS`

- `status` → `node scripts/vf.mjs status`, summarise in the user's language, stop.
- `resume` (or the input continues the active run) → `node scripts/vf.mjs status`, then continue from the first step below that is not finished. State is on disk; do not rely on conversation memory.
- anything else → the arguments (plus any attached documents) are a **new brief**: start at step 1.

Method and file formats: `methodology/funnel.md` and `methodology/testing.md`. Read both before the first run of a session.

## Size of the run and cost

A run costs mostly what the agents read. Two sizes:

| | **quick** (default) | **full** (the user says `complet`, `full`, or asks for an exhaustive run) |
|---|---|---|
| problem scouts | 3: `spend`, `workarounds`, `complaints` | 4: also `obligations` |
| generator angles | 4: `replace the spend`, `asset first`, `pains`, plus `what changed` or `tech frontier` | 6-8 |
| ideas | 20-28 | 30-45 |
| kept after the first screening pass | at most 10 | at most 16 |
| attacked | at most 5 | at most 10 |
| tests registered at first | 1 per finalist (the cheapest that can kill) | 1-3 per finalist |

**Web search is a shared quota.** Agents launched together draw on the same search budget, and in the third run most red teams and testers stopped after 3-4 searches. Launch red teams and testers in **waves of at most 4**, the next wave when one finishes; screeners and generators in waves of at most 4 as well in a full run. Tell each agent its budget in the prompt (screener first pass: 3 searches per idea; red team: about 6; tester: what the method needs) and to fetch known URLs (from the idea file, `known/`) before searching.

**Cost record.** Each agent's completion notice gives its token count. Record it right away: `node scripts/vf.mjs cost add --stage problems|generate|screen|attack|test --agent <name or id> --tokens <n> --model <model>`. `RESULTS.md` prints the totals. Your own session's usage is not visible; say so if the user asks.

Models: **problem-scout**, **idea-generator** and **screener** run on Sonnet (set in their agent files); **red-team** and **tester** inherit the session's model, because a wrong judgement there costs a good idea. Do not override this unless the user asks. Say in the final message which size was run.

Run the funnel end to end without stopping for confirmation. Stop only for the things in *When to ask the user* below.

## 1. Brief and criteria

0. **Pasted threads.** Agents cannot read some sites where users speak (Reddit refuses them). If the user has threads to share, they paste each one, with its URL on the first line, into `runs/<slug>/human/voices/<name>.md`. Tell the user this once at the start of a run, then continue without waiting. Never fetch those sites by a workaround.

1. `node scripts/vf.mjs init <slug> --title "<short title>" --lang <fr|en>` (lang = the user's language).
2. Save the brief **verbatim** in `runs/<slug>/brief.md`.
3. Write `runs/<slug>/criteria.json`: 4-8 criteria, each with its `source` (a quote of the brief, or `assumption`). `must` for what the brief imposes, plus the standing scope criterion "the product is software a small technical team can develop" (`funnel.md` §1). Default `want` criteria are those of a project worth starting (someone has a strong reason to pay or act; large effect if it works; original; a small team can show a convincing first version): see `funnel.md` §1. Never add a criterion that rewards being easy to test or quick to prototype.
4. `node scripts/vf.mjs criteria lock`.

**Narrow the niche.** If the brief names a whole field ("cybersecurity and AI") rather than a trade with a task, ask once which of 3-5 precise niches to look at, with your recommendation. Prefer niches whose work already happens in software (developers, SaaS vendors, online shops, agencies), where problems leave public traces and a product can be sold online. A broad niche yields problems nobody in particular pays for.

If the brief says nothing about who would carry the idea out and that changes what is feasible, make one stated assumption as a `want` criterion rather than asking.

## 2. Find proven problems

Invoke one **problem-scout** per source family in parallel (3 quick, 4 full). Then `node scripts/vf.mjs problems import runs/<slug>/inbox/<file>.json` for each file, and `node scripts/vf.mjs problems` to read them all.

- The CLI refuses a problem without users' own words or proof of spending. Do not rewrite a refused problem to get it in: send the scout back or drop it.
- Open the source behind the 3 strongest and check that it says what is claimed, about the person named in `who`.
- Fewer than 3 proven problems after one more scout → stop, tell the user what was found and propose a narrower or different niche. Do not generate ideas from nothing.

## 2b. Generate wide, from these problems

Invoke **idea-generator** once per angle **in parallel** (4 angles in a quick run; in a full run 6-8 among `replace the spend`, `asset first`, `pains`, `market signals`, `tech frontier`, `big bets`, `what changed`, `manual workflows`, `obvious`, `adjacent`, `contrarian`). Remind each that an idea is a project worth starting, written for a newcomer, with its `problem_id`, its card and its moat hypothesis. 6-8 ideas each. Give each the slug, its angle and today's date.

Then `node scripts/vf.mjs ideas import runs/<slug>/inbox/<file>.json` for each inbox file.

Target 20-28 ideas (quick) or 30-45 (full). Fewer than 15 after import → run one more angle.

## 3. Dedupe

Read all pitches. Where two ideas are the same user, same problem, same mechanism, keep the sharper one:
`node scripts/vf.mjs kill <id> --stage dedupe --reason "..." --duplicate-of <id>`.
Similar theme with a different mechanism is not a duplicate.

## 4. Quick screen

The screen runs in two passes, so that tension, market and the card are researched only for ideas that can still win.

Screeners look ideas up first in `known/`, the products found by earlier runs (`vf known search`), and add the real products they find. After the screen, `vf known candidates <slug>` lists the sources behind the run's "already exists" kills: add with `vf known add` any real product the screeners did not register.

**First pass** (every idea): split the `new` ideas into batches of 6-8 and invoke one **screener** per batch in parallel with `pass: first`. It checks fit, already-exists, project-or-feature and moat, grades the potential, and kills what fails (no moat, or a moat someone else holds, is a kill); the others stay `new`.

**Set aside**: `node scripts/vf.mjs shortlist` lists the survivors by need, then moat, then potential. If more remain than the size allows (10 quick, 16 full), kill from the bottom of the list; originality separates equals:
`node scripts/vf.mjs kill <id> --stage selection --reason "weaker than <id> on ... because ..."` (the CLI accepts this for a `new` idea only if its moat and potential are graded).

**Second pass** (the ideas kept): batches of 5-6, one **screener** per batch with `pass: second`. It researches user and market, checks the inherited tension and the moat's evidence, completes the card, and advances or kills.

Then check the work yourself:
- `node scripts/vf.mjs lint` and `status`. Ideas still `new` were skipped: send them back.
- Read every card of the survivors as a newcomer would. If you cannot explain the idea to someone outside the field in two sentences, send it back.
- Read every kill reason. A kill on `exists` must rest on a product people use; a kill on `venture` must show the idea was first enlarged. Open the cited URL for the 3-5 kills that matter most (ideas that looked strongest) and confirm the existing product really does what the note claims. A kill that does not hold → `vf revive <id> --reason "..."` and re-screen.
- Survivors with `unknown` everywhere were not screened, they were waved through: send them back.
- Read every moat graded 2 or 3 and ask: who already has this asset? If the honest answer is a named company or public body, the grade is wrong. If nearly every idea is level 2 with a vague asset ("our data"), send them back.
- Ideas below 2 on need or moat cannot be finalists: set them aside with `--stage selection` instead of paying for an attack, unless one named fact could raise them.
- More survivors than the size allows for the attack (5 quick, 10 full) → follow `shortlist`, and kill from the bottom with `--stage selection` and a comparative reason.

## 5. Attack

Invoke one **red-team** per `screened` idea, in waves of at most 4 (see *Web search is a shared quota*). Each writes `attack/<id>.md`, sets the verdict, and kills or advances.

Read the reports. Generic criticism or a `fatal` verdict resting on speculation goes back.

## 6. Select

From the `attacked` ideas keep **at most 3**, in the order of `node scripts/vf.mjs shortlist`: need, then moat, then potential. At equal grades, use originality, the market signal and the `want` criteria. The CLI refuses a finalist below 2 on need or moat, and refuses to skip a better-placed idea without `--why "..."`; use that only for a fact, never for enthusiasm. For each of the others:
`node scripts/vf.mjs kill <id> --stage selection --reason "weaker than <id> on <criterion> because ..."`.
For the chosen ones: `node scripts/vf.mjs advance <id>` (→ `finalist`).

Zero survivors is a result. Do not lower the bar to have finalists; go to step 8 and say so.

## 7. Real tests

For each finalist, register the cheapest test that can kill it from the red team's proposals (quick run: one at first, a second only if the first passes and leaves the main doubt open; full run: 1-3):
`node scripts/vf.mjs test add <id> --kind data|technical|baseline --question "..." --method "..." --kill "..." --counts "..." --excludes "..."`.

Before registering, read each criterion as the tester will: one condition, a number, and the borderline cases settled by `--counts` / `--excludes`. If the same data could be read as a pass and as a fail, rewrite it. The CLI refuses "A and B" criteria and criteria without a number (schema 5).

Invoke one **tester** per registered test (waves of at most 4 across ideas; sequential within one idea when a later test depends on an earlier one). After each result:
- `fail` → `node scripts/vf.mjs kill <idea> --stage test --reason "..."`.
- `inconclusive` → say what blocked it; register a different test if one can answer the question.
- Check that the artifact exists and that the recorded numbers match it, and that a changed method was recorded as `--deviation`.

Register a `demand` test for each standing finalist as well, then `node scripts/vf.mjs kit <test-id>` and fill its *who to contact* and *questions* sections from the card and the attack. Leave the test `planned`: only the human's notes under `human/` can close it. Point the user to the kits in the final message.

## 8. Deliver

1. `node scripts/vf.mjs rank <best>,<second>,<third>` (standing finalists only; same order, `--why "..."` if a test result changes it).
   Then invoke one **demo-maker** per standing finalist (waves of at most 2: each one films with a browser). Watch the stills it made: a fact without a source in `demo.json`, or a product shown doing more than its first version, goes back. If no Chrome or Edge is found, `demo.html` plays in any browser: say so and continue.
2. `node scripts/vf.mjs lint`, then `node scripts/vf.mjs report` → `runs/<slug>/RESULTS.md`.
3. Tell the user, in their language and in under 15 lines: the funnel counts; each standing finalist explained first in plain words (who, what goes wrong, what they would buy, who pays, what it becomes if it works), then the proof of the need (what they pay or do today), the moat (what builds up and what a copycat would lack), its potential, and what each test showed; the single strongest argument against the first; what was **not** tested; the two or three most instructive kills. Give the link to each finalist's video first, since it is what the user chooses from, and remind them that the product shown is simulated. Point to `RESULTS.md` for the full table.

4. If at least one finalist stands, write `runs/<slug>/pitch.html`: one self-contained page, in the user's language, that **defends** each standing finalist as if demonstrating the product. Per finalist: first the idea in plain words for someone who does not know the field (the customer, a concrete scene of the problem, the product, who pays, the large version), then the claim in one sentence built on the strongest measured number; tension and market levels with the evidence behind them (quote users only from pages read in full); a clickable **reconstitution** of what the product would show, built only from real cases found in the test artifacts and labelled as a reconstitution, not a working prototype; the test numbers with their kill thresholds; the strongest objection next to your reply, the reply labelled as an untested argument; what is still missing. Rules: every number and case comes from the run's files, with its link; nothing is invented to make the demo look better; an idea whose own test undermines it is said to be weak. Open it for the user (`start` on Windows, `open` on macOS). Do not publish it anywhere without being asked.

Do not start building the winning idea. That is the user's call and a separate request.

## When to ask the user

- A required input is missing and no test can proceed without it (an API key, a dataset behind a login).
- A test would need contacting people, publishing, spending money or acting on someone else's system.
- The brief is so open that two readings lead to different criteria (ask once, before locking).

Everything else: decide, record, continue.

## Always

- One run at a time; all files inside `runs/<slug>/`.
- Agents' conclusions are inputs, not facts. Verify before you rely on them.
- `state.json` and `tests/*/test.json` are written only by the CLI. If the CLI or a hook refuses something, the refusal is information: fix what it names.
