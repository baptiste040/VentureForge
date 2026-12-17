# Growth & continuous learning

After launch, the loop is: **evidence in → hypotheses updated → decision → product/strategy change → metrics → evidence in.**

## Triggers that must update the project's understanding

| Trigger | Record as | Then |
|---|---|---|
| Competitor launches something | `market-research` evidence + `competitors/` update | Re-run incumbent/copycat tests for affected opportunity |
| Customer feedback contradicts an assumption | `feedback/` entry + evidence (`verified-customer`) with `contradicts` | Update hypothesis status (`weakened` / `contradicted`) |
| Feature not adopted | `product-metric` evidence | Feature review: fix, reposition or remove |
| Customers refuse to pay | `commercial-signal` evidence (negative) | Revisit pricing, segment, value proposition |
| New technology changes the opportunity | `market-research` evidence | Re-run AI-era analysis |
| New distribution channel | evidence + `growth/` | Distribution test update |
| Business model under pressure | metrics + evidence | Strategy review |

## Feedback entries (`feedback/YYYY-MM-DD-<source>.md`)

```
Source: (who, how — interview / support ticket / analytics / sales call)
Raw: (verbatim quote or data, supplied by the human or exported from a tool)
Interpretation:
Hypotheses affected: H#
Evidence id registered: E#
```

## Strategy recommendations

After reviewing new evidence, the Venture Manager may recommend: **CONTINUE · IMPROVE · PIVOT · REPOSITION · EXPLORE ANOTHER SEGMENT · STOP**, with the evidence that drives it and what would have to be true for the alternative.

**Never change strategy silently.** A strategy change needs the human's decision (`vf approve strategy-change "..."` for major changes) and an entry in `strategy/history.md`:

```
## 2027-02-10 — Reposition from freelancers to 5-20 person firms
Trigger: E31, E34 (3 of 4 paying users are small firms; freelancers churned)
Before: ...
After: ...
Expected effect / metric to watch: ...
Decision: D14
```

## Metrics (`growth/metrics.md`)

Define a small set of behavioural metrics tied to the value proposition: activation (first value moment), usage frequency vs problem frequency, retention cohort, conversion to paid, revenue, referral. Each with: definition, how measured, current value (or "not instrumented"), target, and the decision it informs.
