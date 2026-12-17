# Workflow: status

1. `node scripts/vf.mjs status` (and `vf lint`).
2. Summarise for the user, concisely: stage and progress, current recommendation and confidence, gates passed, approvals granted, critical hypotheses and their validation level, open risks and blockers, last decisions, recorded spend, next step.
3. Do not invent progress: if a gate is pending, say it is pending.
