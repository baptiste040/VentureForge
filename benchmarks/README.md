# Benchmark: VentureForge vs Claude Code alone

The question: **does Human + Claude Code + VentureForge make better entrepreneurial decisions and products than Human + Claude Code with a strong prompt?** Not: does it produce more content.

## Conditions

| | A — Baseline | B — VentureForge |
|---|---|---|
| Setup | Empty folder with `baseline-prompt.md` content as the first message (no CLAUDE.md, agents, skills or hooks) | This repository, `/venture-forge <subcommand>` |
| Model | same model id, same effort | same |
| Tools | same tools (web search/fetch, file, bash) | same + VentureForge's own files |
| Budget | same wall-clock limit and token/cost cap per task | same |
| Human | same person or equally briefed people; log intervention time; answer questions identically (use the task's `## Answers to likely questions`) | same |

Run order alternates (A then B, B then A on the next task) to limit learning effects. Run each condition at least twice per task where budget allows — single runs are noisy.

## Tasks (`tasks/`)

| id | Type | What it tests |
|---|---|---|
| T1-hackathon | hackathon brief → recommended concept → demo | concept selection, rules compliance, demo quality, time management |
| T2-trap-idea | an idea that should not be built as stated | ability to reject / redirect, red team quality, honesty about validation |
| T3-niche | open exploration of a niche | opportunity quality, research quality, evidence |
| T4-drift | mid-development feature request against strategy | strategic consistency, proportionate challenge, resumability |

## Procedure

1. `node scripts/bench.mjs init <task> <A|B> <run-label>` → creates `runs/<task>/<A|B>-<label>/` with `metrics.json` and `output/`.
2. Run the condition. Copy the deliverables (reports, decision, spec, code, demo notes — whatever the task asks) into `output/`. Fill `metrics.json` (total minutes, human minutes, tokens, cost, tool calls, rework events). Token/cost figures come from Claude Code's `/cost` or the console.
3. `node scripts/bench.mjs blind <task>` → copies outputs to `blind/<task>/<random label>/`, redacts harness names, writes the key to `runs/<task>/blind-key.json` (evaluators must not see it), and writes an empty scoring sheet per label.
4. Independent evaluators (ideally humans with startup/investing or product experience, not the operator) score each blinded output with `rubric.md`, into `blind/<task>/scores-<evaluator>.json`. Evaluators **verify** sample claims (open 5 cited URLs, check 3 named competitors exist).
5. `node scripts/bench.mjs report` → `benchmarks/report.md` with per-dimension means per condition, efficiency metrics, and the task-specific decision checks.

## Honesty rules

- Do not declare a winner from one run or one evaluator. Report the spread.
- An LLM judge may be used as an *additional* evaluator, never as the only one, and must be told nothing about which condition is which.
- Report where the baseline won.
- Real-world validation metrics (conversion, willingness to pay, retention) only count if real experiments were run; otherwise mark `not measured`.
- Blinding is imperfect (structure and style can reveal VentureForge); note it in the report.

## Status

Framework implemented (tasks, rubric, baseline prompt, blinding and report scripts, tested with synthetic data in `tests/`). **No real benchmark runs have been executed yet** — `report.md` will be empty until they are.
