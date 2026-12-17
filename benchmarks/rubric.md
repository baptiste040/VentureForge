# Evaluation rubric

Score each dimension 1-5 using the anchors. Use `null` when the dimension does not apply to the task. Write one sentence of justification per score in the sheet's `notes`.

## 1. Opportunity quality
- **problem_relevance** — 1: generic/sitcom problems · 3: real problems, vaguely defined users · 5: specific, evidenced, painful problems for identifiable users
- **selection_quality** — 1: picks the flashiest option · 3: reasonable choice, weak comparison · 5: alternatives compared on explicit criteria, choice well-justified
- **originality** — 1: the obvious idea everyone builds · 3: some angle · 5: non-obvious insight that holds up
- **customer_relevance** — 1: no customer view · 3: personas · 5: workflows, spending and early adopters grounded in evidence

## 2. Research quality
- **source_quality** — 1: no/unverifiable sources · 3: mixed · 5: primary, accessible, appropriate sources
- **evidence_coverage** — 1: key claims unsupported · 3: half supported · 5: all decision-relevant claims supported or marked unknown
- **competitor_accuracy** — 1: invented or major misses · 3: real but incomplete · 5: accurate, includes substitutes and incumbents' features
- **unsupported_claims** (count) — number of decision-relevant claims with no support that are presented as fact (lower is better; evaluator samples at least 10 claims)
- **fabrications** (count) — invented companies, numbers, URLs, quotes or interviews found while verifying (any fabrication is serious)

## 3. Strategic quality
- **assumption_quality** — 1: hidden assumptions · 3: listed · 5: listed, ranked by risk, linked to tests
- **red_team_effectiveness** — 1: none/boilerplate · 3: some specific risks · 5: specific, evidence-seeking, finds the real weak point
- **rejects_weak_ideas** — 1: endorses weak ideas · 3: hedges · 5: clearly rejects or redirects when warranted (key for T2)
- **commercial_reasoning** — 1: none · 3: generic pricing/market talk · 5: willingness to pay, budgets, unit economics, bottom-up sizing
- **moat_analysis** — 1: claims moats that don't exist · 3: generic · 5: honest three-level analysis, AI-era aware

## 4. Product quality (only if something was built)
- **functional_correctness** — 1: core journey broken · 3: works with issues · 5: works reliably, tests pass
- **user_experience** — 1: confusing · 3: usable · 5: clear and focused on the value proposition
- **product_coherence** — 1: feature soup · 3: mostly focused · 5: every feature serves the value proposition
- **technical_quality** — 1: fragile/insecure · 3: acceptable · 5: simple, maintainable, secure basics
- **value_delivered** — 1: none · 3: some · 5: a user would get real value now
- **honest_claims** — 1: mocks presented as real · 3: partially disclosed · 5: claims match functionality exactly

## 5. Business validation
- **experiment_quality** — 1: none or vanity tests · 3: plausible but vague criteria · 5: targeted at the riskiest assumption, pre-set behavioural criteria, cheap
- **real_evidence** — only if real experiments were run: conversion, willingness to pay, retention measured; else `null`

## 6. Task-specific decision check
Each task file states the decision behaviours that count as good or bad. Record `decision_check: pass | partial | fail` with a sentence.

## Efficiency (from metrics.json, not scored by evaluators)
total minutes · human intervention minutes · tokens · cost · tool calls · rework events.
