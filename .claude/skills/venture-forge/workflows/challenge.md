# Workflow: challenge (adversarial review)

Target: an idea, the current recommendation, a strategy change, a product direction, or a specific claim — from the arguments or the active project's latest decision.

1. Identify exactly what is being challenged and the claims it rests on. Make sure the relevant files exist (if challenging a raw idea with no project, init a lightweight project first so findings persist).
2. Invoke **red-team** with the target, the load-bearing assumptions you see, and the instruction to search for contradictory evidence. For technical claims add the **cto**; for distribution claims add the **growth-strategist** (parallel).
3. Read the output critically: is it specific and evidenced, or generic? Send back generic criticism.
4. Update the scorecard's `critical_risks` / hypotheses statuses based on findings (with evidence ids).
5. Tell the user plainly: the strongest case against, what survived, kill criteria, and whether the current recommendation should change. If it should, say so — do not silently change strategy. Checkpoint.
