# Quality gates

A stage is never complete just because an agent produced text. Each gate has:

- **Mechanical checks**, enforced by `node scripts/vf.mjs gate <gate>` (file structure, register validity, approvals). They catch missing work, not bad work.
- **Judgment criteria**, assessed by the Venture Manager, who must write the assessment in `--note` to record the gate (`--record --note "..."`, ≥ 40 characters). Writing "looks good" is a gate failure in spirit; name what was checked.

| Gate | Required before | Mechanical checks (summary) | Judgment criteria |
|---|---|---|---|
| research | thesis / evaluation | research + competitor reports, valid evidence register, ≥ 3 sourced items, Contradictions + Uncertainties sections | sources accessible, key claims supported, contradictions documented, uncertainties acknowledged |
| strategy | opportunity decision / recommendation | ≥ 2 opportunities, valid scorecard (explained scores, honest moat, 4 adversarial tests), thesis applied, moat analysis, red-team report | real alternatives, explicit trade-offs, thesis applied, substantive red team |
| validation | BUILD MVP / COMMIT | valid hypotheses (no fake validation), ≥ 1 critical hypothesis, valid experiments, every unresolved critical hypothesis has an experiment | hypotheses vs evidence separated, experiments target real uncertainty, praise ≠ buying |
| product | build | spec with user journeys, scope, out of scope, success metrics; architecture; **human product-spec approval** | minimum useful scope, features trace to value proposition |
| engineering | launch / demo | **human build approval**, non-empty implementation, tests/results.md with Command/Result, limitations documented | approved scope implemented, core journeys work |
| launch | public demo / deployment | reports/demo-readiness.md with tests, claims-vs-reality, risks | demo exercised for real, claims match functionality, mocks disclosed |
| growth | strategy change | metrics defined, real feedback recorded, strategy history entries | behavioural metrics, evidence-based changes |

## Proportionality

Gates guard **consequential** transitions. They are not required for ordinary implementation work once a build is approved: fixing a bug, adding a test, refactoring within the approved architecture needs no gate and no strategic review. See `product-engineering.md` for what counts as consequential.

## Hackathon mode

Hackathon mode uses research → strategy (lightweight: ≥ 2 concepts, red team) → product → engineering → launch. The validation gate is skipped unless the team intends to continue after the event.
