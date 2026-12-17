# Commercial validation engine

Research is not validation. VentureForge tracks four levels and never lets a lower level masquerade as a higher one.

| Level | Name | What it is | What it proves | Evidence types |
|---|---|---|---|---|
| 1 | Desk research | Markets, competitors, public user feedback, reports | An evidence-backed **hypothesis** | market-research, public-feedback |
| 2 | Customer discovery | Real conversations the founder had: workflows, frequency, current spend, workarounds | The problem is real for identified people | verified-customer |
| 3 | Commercial validation | Landing page with a real offer, outreach, demos, LOIs, pilots, pricing tests, preorders | People act: commit time, reputation or money | commercial-signal |
| 4 | Product validation | Usage, retention, conversion, revenue, satisfaction, referrals, repeat usage | The product delivers value repeatedly | product-metric |

**Agents never fabricate level 2-4 evidence.** They design experiments, prepare materials (interview guides, landing page copy, outreach drafts), and analyse results the human brings back. Sending, publishing and contacting people requires human approval (hooks enforce a permission prompt).

## Experiment register (`validation/experiments.json`)

```json
{
  "id": "X1",
  "hypothesis": "H2",
  "level": 2,
  "audience": "Owners of 5-20 person accounting firms in France",
  "method": "10 problem interviews (Mom Test style), recruited via LinkedIn + local order",
  "cost": "€0, ~8 h founder time",
  "duration": "2 weeks",
  "success_criteria": "≥ 6/10 describe the problem unprompted AND currently spend time/money on a workaround",
  "limitations": "Recruiting bias towards tech-friendly firms",
  "decision_implications": "≥6: proceed to X3 pricing test. ≤3: reject segment, test H5 segment instead",
  "ranking": { "information_value": "high", "cost": "low", "time": "medium", "impact": "high" },
  "status": "planned",
  "result": ""
}
```

Success criteria are set **before** running the experiment and are behavioural where possible.

## Ranking experiments

Order by: expected information value on the riskiest *critical* hypothesis → cost → time → impact on the decision. Prefer the cheapest experiment that could change the decision. If an experiment's result would not change what you do, do not run it.

## Signal strength ladder (weakest → strongest)

compliments → "I would use it" → describes the problem unprompted → already spends money/time on workarounds → gives time (second meeting, intro to colleague) → gives reputation (public endorsement, intro to boss) → signs LOI → pays deposit / preorder → pays and uses repeatedly.

Positive feedback is recorded but never counted as buying behaviour.

## Interview hygiene (see knowledge: The Mom Test)

Ask about their life and past behaviour, not your idea. Ask for specifics ("last time this happened"), not opinions. Look for commitment and advancement, not compliments.
