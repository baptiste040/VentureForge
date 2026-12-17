# Commercial potential audit & opportunity scoring

**An interesting idea is not a validated business opportunity.** This audit is run on every shortlisted opportunity (not on every brainstormed idea).

## 1. The twelve audit dimensions

For each, write the finding, the evidence ids, and what is unknown. "Unknown" is an acceptable, often correct, answer.

| # | Dimension | Key questions | Typical evidence |
|---|---|---|---|
| 1 | Problem severity | What happens if it is not solved? Cost in money, time, risk, revenue? | public-feedback, interviews |
| 2 | Problem frequency | Daily / weekly / yearly? Recurring or one-off? | workflow analysis |
| 3 | Willingness to pay | Who would pay, from which budget line, how much? | commercial-signal only proves it |
| 4 | Existing spending | What do they pay today (tools, people, agencies, time)? | pricing pages, job posts |
| 5 | Market size & growth | Bottom-up: #reachable customers × realistic price × adoption | see §3 |
| 6 | Competitive intensity | Direct, indirect, substitutes, DIY; funding of competitors | competitors/ |
| 7 | Distribution potential | Where are the users concentrated; channel cost | growth |
| 8 | Unit economics | Price vs inference / infra / support / CAC; gross margin | estimates labelled as such |
| 9 | Technical feasibility | Can it be built to the needed quality? What is unproven? | CTO review |
| 10 | Scalability | What breaks at 10×, 100×? Services-heavy? | |
| 11 | Capital requirements | To reach first revenue / profitability / scale | |
| 12 | Fundraising attractiveness | Would the profile's investors care? Why now? | thesis |

## 2. The five scores (separate, never averaged into one number)

`business`, `fundraising`, `hackathon`, `execution`, `defensibility`.

Ratings are ordinal and coarse to avoid false precision: `very-low | low | medium | high | very-high | unknown | not-applicable`.

Each score in `opportunities/scorecard.json` carries:

```json
"business": {
  "rating": "medium",
  "explanation": "Recurring monthly pain for ~X firms; existing spend on Y; but price ceiling unclear",
  "evidence": ["E3", "E7"],
  "assumptions": ["Firms of 5-50 people have a dedicated budget line"],
  "confidence": "low",
  "missing": ["Actual price paid for current tools", "Decision maker identity"]
}
```

Rules enforced by `vf lint`:
- `high` / `very-high` with zero linked evidence is rejected.
- Every opportunity has `critical_risks` (with status), a three-level `moat`, and the four `adversarial_tests`.

Rules enforced by `vf recommend`:
- **A high score never overrides a critical unresolved risk**: `PROTOTYPE`, `BUILD MVP`, `COMMIT` are refused while any critical risk of the chosen opportunity is `open`.
- `BUILD MVP` (venture-studio) needs every critical hypothesis validated at level ≥ 2; `COMMIT` at level ≥ 3.

## 3. Bottom-up sizing template

```
Segment definition (who exactly, where):
Number of such customers (source, E#):
Share realistically reachable in 3 years via identified channels (assumption, why):
Price per customer per year (anchor: current spend E#, competitor price E#):
=> Reachable revenue = customers × share × price  (show the arithmetic)
Top-down figure, if any, for sanity check only (source):
Biggest uncertainty in this calculation:
```

## 4. Opportunity outcomes

At the end of an assessment the Venture Manager recommends exactly one:

| Outcome | Meaning | Typical trigger |
|---|---|---|
| REJECT | Stop. Record why, so it is not re-explored blindly. | Fatal risk, no credible buyer, crushed by incumbents |
| EXPLORE FURTHER | Research is insufficient to judge. | Key unknowns answerable by more desk research |
| VALIDATE | Promising; the next step is real-world evidence, not code. | Critical hypotheses at level ≤ 1 |
| PROTOTYPE | Build something throwaway to learn (demo for interviews, concierge, Wizard of Oz). | A hypothesis only testable with an artifact |
| BUILD MVP | Real users will use it; critical hypotheses have level ≥ 2 evidence. | |
| COMMIT | Commit significant resources; commercial evidence (level ≥ 3) exists. | |

The recommendation is a recommendation. The human decides; the decision is logged with `vf decide`.
