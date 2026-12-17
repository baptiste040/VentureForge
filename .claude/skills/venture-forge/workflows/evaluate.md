# Workflow: evaluate (an idea or a shortlisted opportunity)

Goal: a decision-grade assessment ending in one outcome: REJECT · EXPLORE FURTHER · VALIDATE · PROTOTYPE · BUILD MVP · COMMIT.

1. **Context**: brief, active profiles (`theses/<profile>.md`), existing research. Do not redo research that exists and is recent.
2. **Research** (skip parts that exist): market-analyst + customer-researcher in parallel; add scout if no alternatives to the idea were considered — the strategy gate requires ≥ 2 opportunities, and comparing the idea with 1-2 variants (other segment, other wedge) is how good decisions get made. `vf gate research`.
3. **Commercial audit** (you, using `methodology/opportunity-scoring.md`): twelve dimensions in `opportunities/<id>.md`, bottom-up sizing, five scores in `scorecard.json`. Add the AI-era analysis (`methodology/ai-era-analysis.md`).
4. **Thesis application**: `investment-thesis/thesis-application.md` per active profile (theses/README.md).
5. **Moat analysis**: `moat-analysis/<id>.md` (three levels, seven sources). Ask the **cto** for the copycat estimate if the product is technical.
6. **Red Team** (always, on the leading opportunity; on others if close): `red-team/<id>.md`. Update `critical_risks` and `adversarial_tests` in the scorecard from its findings — keep the Red Team's wording; do not soften.
7. **Investment Committee** (when the outcome could be PROTOTYPE or beyond, or the user asks): invoke `investment-committee-member` **in parallel**, one per perspective: yc-style, venture-scale, tech-transformation, contrarian-founder, critical-reviewer (drop seats irrelevant to the profile, keep critical-reviewer). Then write `investment-thesis/committee-summary.md`: thesis, arguments for, against, unresolved questions, conditions for success, each member's position, **disagreements preserved**, recommendation, confidence. Do not force consensus.
8. `vf lint`, `vf gate strategy` → record with your judgment note.
9. **Outcome**: `vf recommend "<OUTCOME>" --opportunity <id> --rationale "..."`. The CLI refuses PROTOTYPE/BUILD MVP/COMMIT with open critical risks, and BUILD MVP/COMMIT without real-world validation — if refused, that is the answer, not an obstacle.
10. Report to the user: outcome, why, the strongest argument against, confidence, what would change it, the recommended next action (usually `validate`). Write `reports/evaluation-<date>.md`. Log the user's decision with `vf decide`. Checkpoint.
