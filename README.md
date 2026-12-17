# VentureForge

**An entrepreneurial operating environment for Claude Code.** VentureForge helps a human entrepreneur discover opportunities, judge their commercial potential, validate them in the real world, build when — and only when — it is justified, and keep improving with real feedback.

It is not an idea generator and not an MVP factory. A good VentureForge session can end with *"reject this"*, *"we need evidence first"* or *"building now would waste your time"*.

```
Human entrepreneur + Claude Code + VentureForge  >  Claude Code alone   (to be demonstrated — see Benchmarking)
```

## What it adds to Claude Code

| | Claude Code alone | With VentureForge |
|---|---|---|
| Method | whatever the prompt says | evidence protocol, 12-dimension commercial audit, moat analysis, 4 adversarial tests, AI-era analysis, validation levels |
| Criticism | the same model that proposed the idea | independent Red Team and a multi-perspective Investment Committee run in separate contexts |
| Honesty | prompt-dependent | enforced in code: no "validated" without real customer evidence, no high score without evidence, no BUILD with open critical risks |
| Building | starts when asked | conditional: blocked until a human approves the spec and the build |
| Memory | conversation | persistent project workspace, decision log, checkpoints, resumable |
| After launch | — | feedback → evidence → hypotheses → strategy loop |

## Installation

Requirements: [Claude Code](https://claude.com/claude-code), Node.js ≥ 18, git. No npm dependencies.

```bash
git clone https://github.com/baptiste040/VentureForge.git
cd VentureForge
npm test          # 8 tests: registers, gates, lifecycle, hooks, benchmark tooling
claude            # open Claude Code here: CLAUDE.md, agents, skill and hooks load automatically
```

Web research uses Claude Code's built-in WebSearch/WebFetch. Optional MCP servers (e.g. PubMed for deeptech, Google Drive for customer notes) can be added with `claude mcp add`; agents use them when present.

## Commands

All are subcommands of one skill: `/venture-forge <cmd> [details]`. You can also just talk; the Venture Manager routes to the right workflow.

| Command | What it does |
|---|---|
| `/venture-forge` | Start a project from any input (idea, niche, brief, existing product) or continue the active one |
| `/venture-forge hackathon` | Hackathon Mode: brief → constraints & judging → concepts → red team → your approval → spec → build → QA → pitch |
| `/venture-forge explore` | Explore an industry, niche, problem or technology → evidence-backed opportunities |
| `/venture-forge evaluate` | Audit an idea → thesis → moat → red team → committee → REJECT / EXPLORE FURTHER / VALIDATE / PROTOTYPE / BUILD MVP / COMMIT |
| `/venture-forge challenge` | Adversarial review of an idea, decision or direction |
| `/venture-forge validate` | Design customer & commercial experiments; ingest real results |
| `/venture-forge design` | Product spec + architecture; asks for approval |
| `/venture-forge build` | Execute an approved build, slice by slice, with tests |
| `/venture-forge review <type>` | product · architecture · features · code · security · demo · competitive · strategy |
| `/venture-forge grow` | Distribution, metrics, feedback loop, strategy updates |
| `/venture-forge resume` | Rebuild context from disk and continue |
| `/venture-forge status` | State, gates, decisions, blockers |
| `/venture-forge report` | Comprehensive report from project files |

State CLI (used by Claude, usable by you): `node scripts/vf.mjs help`.

## Agents

| Agent | Role |
|---|---|
| **Venture Manager** | the main session (CLAUDE.md): orchestrates, checks evidence, enforces gates, asks for approval |
| `scout` | opportunity discovery: structural problems, underserved workflows, why now |
| `market-analyst` | competitors, substitutes, pricing, market structure, bottom-up sizing |
| `customer-researcher` | segments, workflows, pains, spending; interview guides; analysis of real feedback |
| `product-strategist` | concepts, value proposition, spec, feature reviews — can recommend not building |
| `red-team` | adversarial: contradictory evidence, stronger competitors, 4 adversarial tests, kill criteria |
| `investment-committee-member` | one seat per call: yc-style, venture-scale, tech-transformation, contrarian founder, critical reviewer |
| `cto` | architecture, stack, technical risk, prototype vs MVP, copycat estimate |
| `builder` | implements approved scope with tests |
| `qa-reviewer` | runs the product, claims vs reality, security, demo script |
| `growth-strategist` | channels, first 10/100/1,000 customers, metrics, post-launch loop |

Agents are invoked selectively — never all of them for every task.

## Investment profiles

`venture-scale` · `yc-style` · `profitable-saas` · `hackathon` · `deeptech` · `custom` (template in `theses/custom-template.md`). Combine them (`--profile yc-style,profitable-saas`): the opportunity is judged against each, and conflicts are shown rather than averaged. Profiles are inspired by public writing (see `knowledge/`), not by any investor's private criteria.

## How to use it

**In a hackathon**
```
/venture-forge hackathon   (paste the brief, rules and judging criteria, time available)
```
It extracts constraints and judging weights, researches quickly, proposes ≥ 3 concepts, red-teams them, recommends one, and asks your approval. After you approve the direction, the spec and the build, it builds the demo, runs QA, and prepares the pitch.

**To explore or evaluate an opportunity**
```
/venture-forge explore les cliniques vétérinaires indépendantes en France
/venture-forge evaluate <your idea>
```
Expect an outcome with confidence, the strongest argument against, and a validation plan. Then run the experiments yourself (interviews, landing page, pilots) and bring the results back with `/venture-forge validate` — only real results move hypotheses to "validated".

**To build with it**
`/venture-forge design` → approve spec and build (permission prompts) → `/venture-forge build`. During development, keep working normally in the same session; feature requests are checked against strategy and evidence, ordinary changes are not slowed down. `/venture-forge review code|security|demo` before showing it.

**To resume**
Open Claude Code in the repo: the SessionStart hook prints the active project's state. `/venture-forge resume` reads checkpoints, decisions and reports and proposes the next step.

## Human control

Autonomous: research, analysis, hypotheses, delegation, project files, plans, changes to approved code, tests.
Needs your explicit approval (permission prompt): recording approvals, starting a build, pushing, deploying, publishing, sending messages, recursive deletes, MCP actions that send/share/delete. Claude cannot write `approvals.json` or a project's `implementation/` before you approve the build. Secrets are blocked from files other than `.env`.

## Repository layout

```
CLAUDE.md                      Venture Manager charter and harness rules
.claude/settings.json          hooks + safe command permissions
.claude/agents/                10 subagents
.claude/skills/venture-forge/  /venture-forge skill + 13 workflows
methodology/                   evidence, scoring, moat, adversarial tests, AI-era, validation, gates, product/eng, learning
theses/                        investment profiles
knowledge/                     curated, sourced principles (+ INDEX.md)
templates/project/             project workspace skeleton
scripts/vf.mjs                 state, lint, gates, recommendations, approvals
scripts/kb.mjs                 knowledge base check (incl. live URL check) and index
scripts/bench.mjs              benchmark init / blind / report
scripts/hooks/                 guard (PreToolUse) and session-start
benchmarks/                    protocol, rubric, baseline prompt, 4 tasks
tests/                         node:test suite
docs/architecture.md           architecture and design decisions
docs/spec.md                   the original specification
projects/                      your project workspaces (git-ignored)
```

## Extending

- **New agent**: add `.claude/agents/<name>.md` (frontmatter `name`, `description`, `tools`), reference it from the relevant workflow.
- **New workflow / command**: add `workflows/<cmd>.md` and a row in the skill's routing table.
- **New profile**: add `theses/<profile>.md` and the name to `PROFILES` in `scripts/lib/core.mjs`.
- **New gate check**: `scripts/lib/gates.mjs`; new register rule: `scripts/lib/schema.mjs` — add a test.
- **New principle**: `knowledge/principles/<id>.md` with all five sections, then `node scripts/kb.mjs check --online && node scripts/kb.mjs index`.

## Benchmarking

`benchmarks/` compares Claude Code + strong prompt (A) with Claude Code + VentureForge (B) on four tasks (hackathon, trap idea, niche exploration, mid-development drift), with a rubric, blinding and an aggregate report. See `benchmarks/README.md`.

## Current limitations (honest status)

- **Not yet benchmarked.** The framework exists and is tested on synthetic data; no A/B runs have been done, so VentureForge's superiority over Claude Code alone is a hypothesis, not a result.
- **No live end-to-end run recorded yet.** The mechanics (state, gates, honesty rules, approvals, hooks) are covered by an automated lifecycle test; a full agent-driven evaluation on a real idea has not been run and committed as an example.
- Hooks are guardrails, not a security boundary; permission modes that auto-approve everything bypass the approval prompts.
- Judgment quality (research depth, red-team sharpness) cannot be enforced mechanically.
- Knowledge-base URLs were checked as reachable on 2026-12-17; the summaries are paraphrases and should be re-read at the source before being quoted externally.
- Cost tracking is manual (`vf cost`); Claude Code does not expose per-project spend to the harness.
- Tested on Windows (Git Bash) with Node 20; the scripts are cross-platform Node but have not been run on macOS/Linux yet.
