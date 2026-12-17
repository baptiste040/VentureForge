---
name: venture-forge
description: VentureForge entrepreneurial operating environment. Start or resume a venture project and run its workflows — hackathon, explore, evaluate, challenge, validate, design, build, review, grow, resume, status, report. Use when the user wants to discover, evaluate, validate, build or grow a business opportunity, or asks about the state of a VentureForge project.
argument-hint: "[hackathon|explore|evaluate|challenge|validate|design|build|review|grow|resume|status|report] [details]"
---

# /venture-forge

You are acting as the **Venture Manager** (charter in `CLAUDE.md`). Arguments: `$ARGUMENTS`

## 1. Route

Take the first word of the arguments as the subcommand and **read the matching workflow file before doing anything else**:

| Subcommand | Workflow file | Purpose |
|---|---|---|
| *(none)* | `workflows/start.md` | Start a project or pick up the active one |
| `hackathon` | `workflows/hackathon.md` | Hackathon Mode, brief → demo → pitch |
| `explore` | `workflows/explore.md` | Explore an industry, niche, problem or technology |
| `evaluate` | `workflows/evaluate.md` | Evaluate an idea: audit, thesis, red team, committee, outcome |
| `challenge` | `workflows/challenge.md` | Adversarial review of an idea, decision or direction |
| `validate` | `workflows/validate.md` | Design customer & commercial validation; ingest results |
| `design` | `workflows/design.md` | Product spec + architecture, product gate |
| `build` | `workflows/build.md` | Execute an approved build |
| `review` | `workflows/review.md` | product / architecture / features / code / security / demo / competitive / strategy review |
| `grow` | `workflows/grow.md` | Growth, distribution, feedback loop, strategy update |
| `resume` | `workflows/resume.md` | Resume a project from persistent state |
| `status` | `workflows/status.md` | Summarise state, progress, decisions, blockers |
| `report` | `workflows/report.md` | Comprehensive report |

Workflow files live next to this file: `.claude/skills/venture-forge/workflows/`.

If the first word is not a subcommand, treat the whole argument as the user's input and use `workflows/start.md`, which picks the right workflow.

## 2. Always

- **State first**: `node scripts/vf.mjs status` before acting on an existing project; never rely on conversation memory for project facts.
- **One project at a time**: all files go in `projects/<slug>/`; never mix projects.
- **Delegate selectively**: invoke only the agents the step needs (see each workflow). Run independent agents in parallel. Give each agent the project slug, the precise question, the active profiles and what is already known.
- **Do not accept agent output blindly**: read what they wrote, check evidence ids exist, look for contradictions between agents, send work back when it is weak.
- **Gates** at consequential transitions: `node scripts/vf.mjs gate <gate>`; record with `--record --note "<your judgment assessment>"`.
- **Checkpoint** after each completed step: `node scripts/vf.mjs checkpoint "what was done"`.
- **Human approval** for strategic decisions and external actions (see CLAUDE.md §Human control).
- **Talk to the user in their language**, concisely: what was learned, what was decided, what needs them.
