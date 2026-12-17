# Workflow: resume

Never rely on conversation memory. Rebuild context from disk:

1. `node scripts/vf.mjs list`; pick the project (`vf use <slug>` if needed); `node scripts/vf.mjs status`.
2. Read, in order: last 5 checkpoints (project.json via status), the latest `reports/*`, the last ~10 entries of `decisions/decisions.md`, open critical hypotheses, blockers, and for build stages `engineering/architecture.md` + the project repo's `git log --oneline -15`.
3. `node scripts/vf.mjs lint` — repair register problems first.
4. Tell the user in ≤ 10 lines: where the project stands, last decision, what is blocked, the recommended next step (with the workflow to run). Then continue on their go-ahead — or directly if the next step is unambiguous and within approved scope.
