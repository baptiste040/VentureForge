# Workflow: Hackathon Mode

Goal: the strongest functional demo within the time and rules. Speed matters: keep research and choice within ~15% of the available time.

Init if needed: `init <slug> --mode hackathon --profile hackathon[,<business profile>]`.

| # | Step | Who | Output | Notes |
|---|---|---|---|---|
| 1 | Parse all documents | you | `brief/` verbatim | |
| 2 | Extract explicit constraints | you | `constraints/constraints.md` | deadline (absolute time), team, required tech/APIs, credits, eligibility, IP/licence rules, submission format |
| 3 | Judging criteria | you | `constraints/judging.md` | criteria + weights; this overrides theses/hackathon.md where they differ |
| 4-5 | Problem space, users, competitors | scout + market-analyst (parallel, time-boxed) | `research/`, `competitors/`, evidence | tell them the time box |
| 6-7 | Opportunities → ≥ 3 concepts | product-strategist | `product/concepts.md` | |
| 8 | Evaluate concepts | you | `opportunities/scorecard.json` | hackathon + execution scores weigh most; business/fundraising if they want to continue |
| 9 | Red Team | red-team | `red-team/<id>.md` | focus: originality vs what judges see daily, demo risk, feasibility in time, rules |
| 10 | Committee | committee-member ×2-3 (optional) | `investment-thesis/committee-*.md` | only if continuing after the event matters |
| — | Gates | you | `vf gate research`, `vf gate strategy` | |
| 11 | Recommend the strongest concept | you | message + `vf decide` | include the runner-up and why it lost |
| 12 | **Human approval of the direction** | human | `vf approve direction "<concept>"` | permission prompt = approval |
| 13 | Product spec | product-strategist | `product/spec.md` | demo path = primary user journey |
| 14 | Architecture | cto | `engineering/architecture.md` | demo-grade, cut list, riskiest spike first |
| — | Product gate + **build approval** | you + human | `vf approve product-spec`, `vf approve build` | in hackathon mode, ask both in one prompt sequence once the spec is ready |
| 15 | Build product + demo | builder | implementation/ | `vf stage build`; core path first; checkpoint often |
| 16 | QA & tests | qa-reviewer | `reports/demo-readiness.md`, `tests/results.md` | `vf gate engineering`, `vf gate launch` |
| 17 | Pitch & demo | product-strategist + you | `reports/pitch.md`, demo script | 2-3 min story: problem, user, live demo, why now, what's next; disclose mocks if rules require |
| 18 | Final report | you | `reports/final-report.md` | see report.md |

Rules: respect the hackathon rules (no forbidden pre-built code, allowed APIs only); avoid features that do not serve the demo or judging criteria; never present mocks as real.
