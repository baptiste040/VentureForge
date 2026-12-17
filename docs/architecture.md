# VentureForge architecture

## Design stance

VentureForge is a **Claude Code-native harness**: it adds entrepreneurial method, state and controls around Claude Code's existing runtime instead of re-implementing an agent runtime. Everything is plain files plus three small dependency-free Node scripts.

```
                ┌──────────────────────── Human entrepreneur ────────────────────────┐
                │  talks naturally or runs /venture-forge <cmd>; accepts/declines     │
                │  permission prompts (= approvals); brings real-world evidence       │
                └───────────────┬──────────────────────────────────────▲─────────────┘
                                │                                      │ asks / reports
┌───────────────────────────────▼──────────────────────────────────────┴─────────────┐
│ Claude Code main session = VENTURE MANAGER (orchestrator)                           │
│  CLAUDE.md (charter, rules) + skill /venture-forge (router) + workflows/*.md        │
│  reads state → picks workflow → delegates → checks evidence → gates → asks human    │
└──────┬───────────────────────┬─────────────────────────┬───────────────────────────┘
       │ Agent tool (parallel)  │ node scripts/vf.mjs      │ hooks (automatic)
┌──────▼──────────────┐ ┌──────▼──────────────────┐ ┌────▼─────────────────────────┐
│ Subagents            │ │ State & quality CLI     │ │ SessionStart: inject state   │
│ scout, market-analyst│ │ init/status/stage       │ │ PreToolUse guard:            │
│ customer-researcher  │ │ lint (honesty rules)    │ │  deny approvals.json writes  │
│ product-strategist   │ │ gate (mechanical checks)│ │  deny impl/ before build OK  │
│ red-team             │ │ recommend (risk rules)  │ │  deny secrets in content     │
│ committee-member ×N  │ │ approve (human prompt)  │ │  ask: approve, push, deploy, │
│ cto, builder         │ │ decide/checkpoint/cost  │ │       publish, send, rm -rf  │
│ qa-reviewer, growth  │ └──────┬──────────────────┘ └──────────────────────────────┘
└──────┬──────────────┘        │
       │ read/write             │ read/write
┌──────▼────────────────────────▼─────────────────────────────────────────────────────┐
│ projects/<slug>/   (one isolated workspace per opportunity, its own git repo)        │
│ brief constraints research evidence competitors customer-insights opportunities      │
│ investment-thesis moat-analysis red-team decisions validation product engineering    │
│ implementation tests growth feedback reports strategy state                         │
└─────────────────────────────────────────────────────────────────────────────────────┘
  shared, read-only during project work: methodology/  theses/  knowledge/
```

## Concepts and where they live

| Concept | Implementation | Why this mechanism |
|---|---|---|
| Harness | `CLAUDE.md`, `.claude/settings.json`, `scripts/hooks/`, `scripts/vf.mjs` | Native project memory, hooks and permissions |
| Orchestrator | Main session + `/venture-forge` skill | Subagents cannot spawn subagents; the main session is the only place that can coordinate them |
| Workflow | `.claude/skills/venture-forge/workflows/*.md` | Loaded on demand (progressive disclosure), editable as text |
| Agent | `.claude/agents/*.md` | Native subagents: own context, restricted tools, parallelisable |
| Skill / procedure | the skill + `methodology/*.md` | Procedures read by whichever agent needs them |
| Project workspace | `projects/<slug>/` from `templates/project/` | Persistent, inspectable, isolated, versioned |

## Key decisions

1. **One user-facing skill with subcommands** (`/venture-forge <cmd>`) instead of 13 skills: one entry point, a routing table, workflows loaded only when needed.
2. **Investment Committee = one agent definition invoked once per perspective in parallel.** Independent contexts prevent the artificial consensus that a single "committee" prompt produces; the Venture Manager consolidates and preserves disagreements.
3. **Hybrid state**: JSON for what must be machine-checked (project state, evidence, hypotheses, scorecard, experiments, approvals), Markdown for reasoning (reports, decisions, specs). No database.
4. **Honesty rules are code, not just prompts.** `vf lint` rejects "validated" without real-world evidence, high scores without evidence, demonstrated moats without traction; `vf recommend` refuses PROTOTYPE/BUILD MVP/COMMIT with open critical risks or unvalidated critical hypotheses.
5. **Approvals use Claude Code's native permission prompt.** The guard turns `vf approve` into an `ask` decision and blocks direct writes to `approvals.json`; accepting the prompt is the human's approval. Writes to `implementation/` are denied until a `build` approval exists.
6. **Gates = mechanical checks + written judgment.** Scripts catch missing work; the Venture Manager must write an assessment to record a gate. Gates guard consequential transitions only.
7. **Projects are git-ignored by the harness repo** and each is its own git repo: harness stays reusable/shareable, project data stays private, checkpoints are commits.
8. **No dashboard, no database, no framework, no npm dependencies.**

## Limits of the enforcement

Hooks are guardrails against mistakes and drift, not a security boundary: a user can edit files by hand, and permission modes that auto-approve (e.g. bypass) remove the human prompt. Judgment quality (is the research good? is the red team sharp?) is not machine-checkable; it relies on the agents, the Venture Manager and the human — and is what the benchmark measures.
