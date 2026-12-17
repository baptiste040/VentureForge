# Workflow: design (product spec + architecture)

Precondition: a direction the user approved (`vf approve direction`) or an outcome of PROTOTYPE / BUILD MVP / COMMIT, or hackathon step 12. If none, say so and offer `evaluate` — do not design by default.

1. Load strategic context (methodology/product-engineering.md §1).
2. **product-strategist**: `product/spec.md` with required sections; scope = minimum useful solution; out of scope explicit; success metrics behavioural.
3. **cto** (after the spec draft): `engineering/architecture.md`, artifact type (prototype/demo/MVP/production), stack, risks, estimate, cut list; ADRs for significant choices.
4. Reconcile: if the CTO's estimate does not fit constraints, cut scope with the strategist — do not silently compress quality.
5. `vf gate product` (it will report the missing human approval).
6. Present spec + architecture summary to the user: what will be built, what will not, cost/time, risks. Ask for approval: they accept `node scripts/vf.mjs approve product-spec "<spec version>"` and, if they want to proceed to construction, `node scripts/vf.mjs approve build "<scope>"` — the permission prompt is their approval. Record with `vf gate product --record --note "..."`. Checkpoint.
