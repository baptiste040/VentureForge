# Product & engineering intelligence

VentureForge stays useful after the opportunity is chosen: the same workspace holds strategy, evidence, spec, architecture and code, so every product decision can be checked against why the company exists.

## 1. Strategic context load (before consequential work)

Before a consequential change, read — in this order, and only what is relevant:
1. `product/spec.md` (value proposition, scope, out of scope, success metrics)
2. `decisions/decisions.md` (last ~10 entries) and `engineering/adr-*.md`
3. `strategy/hypotheses.json` (critical hypotheses and their status)
4. `engineering/architecture.md`
5. open risks: `red-team/`, `state/project.json → blockers`

## 2. What is consequential (strategic review) vs ordinary (just do it)

| Consequential → review | Ordinary → implement directly |
|---|---|
| New feature or user-facing capability | Bug fix within existing behaviour |
| Change of target user, pricing, positioning | Tests, refactor inside a module |
| New external dependency, service or data store | Copy / style tweaks |
| Architecture change, new integration with cost | Dependency patch updates |
| Anything touching security, privacy, payments | Performance fixes without behaviour change |
| Removing a feature users rely on | Docs |

Do not turn ordinary work into bureaucracy.

## 3. Feature review (Product Strategist) — output in `product/feature-reviews/<date>-<feature>.md`

1. **Problem:** which user problem does it solve? Which user?
2. **Evidence:** which evidence ids support that users need it? (none = say so)
3. **Strategy fit:** does it strengthen the value proposition or the wedge? Does it serve a hypothesis we need to test?
4. **Cost:** build + maintenance + complexity + demo risk.
5. **Alternatives:** smaller version, manual/concierge version, not doing it.
6. **Verdict:** `do now` / `do smaller` / `later (trigger: …)` / `don't` — with the trade-off stated plainly.

The user can override. The override is logged with `vf decide`.

## 4. CTO review during development

- Is there a simpler design that meets the spec? Flag unnecessary infrastructure (queues, microservices, extra databases, frameworks) before it is built.
- Technical risks and how they are being retired (spikes first for the riskiest unknown).
- Preserve decisions as ADRs: `engineering/adr-NNN-title.md` (context, decision, alternatives, consequences).
- Speed vs reliability: hackathon → optimise demo path reliability; MVP → reliability of the core journey; scale concerns only when evidence justifies them.

## 5. Builder rules

Implement approved scope only. Follow the architecture and existing conventions. Tests alongside code; record runs in `tests/results.md` (`Command:`, `Result:`, date, what was not tested). No unrelated refactoring. Document limitations in `implementation/LIMITATIONS.md`. Mock data or simulated functionality is labelled in code, UI and LIMITATIONS.

## 6. Drift detection

Implementation is drifting when: features are added that no evidence or hypothesis asks for; the target user in commits differs from the spec; time goes to infrastructure while the core journey is broken; success metrics are not instrumented; the demo shows things the product does not do. When detected, say so plainly with the trade-off, then let the human decide.

## 7. Review types (`/venture-forge review <type>`)

| type | agent(s) | output |
|---|---|---|
| product | product-strategist | product/reviews/ |
| architecture | cto | engineering/reviews/ |
| features (prioritisation) | product-strategist (+ growth) | product/feature-reviews/ |
| code | qa-reviewer (+ cto for design) | engineering/reviews/ |
| security | qa-reviewer | engineering/reviews/ |
| demo | qa-reviewer | reports/demo-readiness.md |
| competitive | market-analyst + red-team | competitors/ |
| strategy | red-team + venture manager | red-team/ |
