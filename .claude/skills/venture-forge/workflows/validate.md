# Workflow: validate (design experiments, ingest real results)

Real-world validation is done by the human. VentureForge designs it, prepares materials, and analyses results honestly.

## A. Design
1. Read hypotheses (`strategy/hypotheses.json`) — create them with **customer-researcher** if missing. Mark the critical ones.
2. **customer-researcher** (+ **growth-strategist** for level 3 experiments) designs experiments in `validation/experiments.json` per `methodology/validation-levels.md`: hypothesis, audience, method, cost, duration, success criteria (set before running, behavioural), limitations, decision implications, ranking.
3. Rank by information value on the riskiest critical hypothesis, then cost and time. Propose the **2-3 to run first**.
4. Prepare materials: interview guide, screener, outreach drafts, landing page copy, pricing test design. Drafts only — sending, posting, publishing need approval (`external-action`).
5. `vf gate validation`. Present the plan to the user with what each result would change.

## B. Ingest results (when the user returns with real data)
1. Store raw material as given (notes, exports, screenshots) in `evidence/` or `feedback/` — do not paraphrase into the raw file.
2. Register evidence (`verified-customer` / `commercial-signal` / `product-metric`) pointing to the artifact. Count only what happened: praise is not purchase.
3. Update hypotheses (status, validation_level) — `vf lint` keeps this honest.
4. Mark experiments `done` with result vs pre-set success criteria.
5. Re-assess: does the recommendation change? If evidence now supports it, re-run `evaluate` step 9. Log decisions. Checkpoint.
