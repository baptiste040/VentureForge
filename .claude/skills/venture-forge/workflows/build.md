# Workflow: build (execute an approved development plan)

1. `vf status`. Required: `build` approval and product gate passed. If missing, stop and route to `design.md`. **Building is conditional, never automatic.**
2. `vf stage build`.
3. Plan the build in small vertical slices, core user journey first, riskiest technical unknown spiked first (from architecture.md).
4. Delegate to **builder** slice by slice (or implement directly for small slices — you are allowed to). For each slice: implement, test, record in `tests/results.md`, commit in the project repo, checkpoint.
5. Between slices, check for drift (methodology/product-engineering.md §6). New feature ideas during build → feature review by **product-strategist** before implementation; ordinary fixes → just do them.
6. When the core journey works: **qa-reviewer** → `reports/demo-readiness.md`. Fix blocking issues.
7. `vf gate engineering` (+ `vf gate launch` before a demo or deployment). Record with judgment notes.
8. Report to the user: what works, test results, limitations/mocks, what is next. Deploying publicly or publishing requires their approval.
