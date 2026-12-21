# Does the funnel beat a single prompt?

Not measured yet. This is the protocol, to run on request; nothing in the code runs it.

## Setup

1. Pick a brief that was not used to tune the harness (a real hackathon brief or a niche the user cares about).
2. **Baseline.** A fresh session, no VentureForge files, the same model as the run's red team, web search on. One prompt:

   > Here is a brief: <brief>. Propose the 3 best startup or hackathon projects for it. For each: who the customer is, who pays, what exists already (with links), the strongest argument against, and one test that could prove it wrong. Search the web. Do not invent competitors, numbers or links.

   Save the answer in `runs/<slug>/baseline/answer.md` and its token count.
3. **Funnel.** Run `/venture-forge <brief>` (quick size), record costs with `vf cost add`.

## Comparison (by the user, or by a third session that does not know which is which)

For each of the 6 proposed projects (3 + 3), with the output stripped of its formatting:

| question | how |
|---|---|
| Already exists? | 3 searches for a product that serves this customer and is used. A used product found = the proposal fails. |
| Sources hold? | open every link; count links that do not say what the text claims |
| Understandable? | can a newcomer say in two sentences who pays and for what? |
| Would you start it? | the user's own yes / no, before seeing which side it came from |

Report: proposals that survive the "already exists" check, broken links, yes answers, and tokens spent on each side. If the baseline does as well for a fraction of the cost, say so: that is the result.
