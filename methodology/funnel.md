# The funnel

One brief in (a niche, or instructions such as a hackathon brief). Many ideas generated. Each idea is examined in turn and either dies with a recorded reason or moves on. The output is the full table plus a tested shortlist.

```
brief -> criteria (locked) -> generate 20-40 -> dedupe -> quick screen -> attack -> select <= 3 -> real tests -> ranked RESULTS.md
```

**What the funnel looks for is a project worth starting**: a startup, or at a hackathon an original idea with a strong effect, not a neat feature. An ambitious idea that is hard to build is welcome; a safe add-on to someone else's product is not. Difficulty is never a reason to kill. Everything is written so that a reader who does not know the field understands it: no unexplained acronym, no product jargon.

A run that ends with zero finalists is a valid result. A run that ends with finalists nobody tried to break is not.

## 1. Criteria come first

`criteria.json` says what "relevant" means for this brief, before any idea exists, so the criteria cannot be bent toward a favourite idea. `vf criteria lock` freezes them; editing afterwards fails lint until `--relock "reason"`.

```json
{ "id": "C1", "text": "Uses at least one Mistral model in a load-bearing way", "kind": "must", "source": "\"At least one Mistral model must be used\"" }
```

- `must` = eliminatory (an idea failing it is off-brief). `want` = preference used for selection and ranking.
- `source` quotes the brief, or says `assumption` when the brief is silent (e.g. assumed judging priorities).
- Keep 4-8 criteria. `must` criteria come from the brief only (theme, imposed technology, rules). Unless the brief says otherwise, the `want` criteria are those of a project worth starting: (1) someone identifiable has a strong reason to pay or to act; (2) large effect if it works: many people or a lot of money or risk at stake; (3) original: not what most teams would propose for this brief; (4) a small team can show a convincing first version, even if the full product is hard.
- Do **not** write criteria that favour what is easy to check (for example "testable on public data", "prototype in a few days without any access"). Those constraints belong to the choice of tests at the end, not to the choice of ideas: they select gadgets.

## 2. Ideas

One file per idea, `ideas/I<n>.json`, created by `vf ideas import`. Agents fill in `evidence`, `screen` and `attack`; status changes go through the CLI (`advance`, `kill`, `revive`, `rank`), which refuses a move the file does not justify.

```json
{
  "id": "I7",
  "title": "Exclusion blind-spot check",
  "pitch": "Detection engineers add alert exclusions to cut noise and cannot tell whether an exclusion hides real attacks; replay known attacks through each proposed exclusion.",
  "angle": "what just changed",
  "status": "new",
  "evidence": [
    { "id": "E1", "claim": "Vendor X auto-suggests exclusions from closed alerts", "type": "source", "source": "Vendor X docs", "url": "https://...", "read": "full", "date": "2026-09", "confidence": "high", "note": "" }
  ],
  "screen": {
    "exists": { "verdict": "pass", "note": "Tuning assistants exist (E1) but none replays attacks through the exclusion", "queries": ["exclusion safety review SIEM", "alert tuning hides attack"], "evidence": ["E1"] },
    "user":   { "verdict": "unknown", "note": "No first-person account found", "evidence": [] },
    "fit":    { "verdict": "pass", "note": "Detection is in scope; model generates evasions", "criteria": ["C1", "C2"] },
    "tension": { "verdict": "pass", "level": 1, "note": "Two vendor blog posts describe exclusions hiding attacks; no practitioner account found", "queries": ["reddit exclusion hid attack SIEM"], "evidence": ["E1"] }
  },
  "market": { "level": 2, "note": "Vendor X shipped auto-suggested exclusions in 2026-09: the risk is new", "evidence": ["E1"] },
  "attack": { "verdict": "survives", "strongest_against": "The ground truth for 'unsafe exclusion' is self-built and may be circular." },
  "killed": null,
  "rank": null
}
```

A pitch names **who** has **what problem** and **what the idea does**. "An AI platform for X" is not a pitch.

### The startup card

Every idea carries a `card`: the idea as a project, in plain words.

```json
"card": {
  "customer": "Security managers of companies whose developers use AI coding assistants",
  "problem": "A plug-in their assistants rely on can turn into spyware after an update, and nobody checks updates",
  "product": "A service that watches the plug-ins in use and warns when an update gains new powers",
  "payer": "The security budget; comparable monitoring tools sell per developer per month (E3)",
  "first_customers": "The 20 companies that publicly reported such an incident in 2026 (E5)",
  "why_now": "Plug-ins for AI assistants went from hundreds to tens of thousands in a year (E2)",
  "vision": "The safety inspection every company runs before letting an AI agent touch its systems",
  "hard": "Telling a harmless change from a hostile one without drowning users in alerts"
}
```

- The generator writes `customer`, `problem`, `product`, `vision`. The screener completes `payer`, `first_customers`, `why_now`, `hard`, and corrects the rest when research contradicts it.
- `payer`: who signs, on which budget, and an order of magnitude when a comparable price exists (cite it). `unknown: <what was searched>` is allowed; an invented price is not.
- `vision`: what this becomes if it works, the large version. An idea whose largest version is still a small tool has low potential.
- `hard`: what makes it difficult. Recorded so the reader knows; never used to kill.
- Test for plain words: would someone outside the field understand `problem` and `product` on first reading?

### Evidence

Evidence lives inside the idea it concerns; ids are local to the idea (`E1`, `E2`…).

| type | what it is | needs |
|---|---|---|
| `source` | a page: product, pricing, docs, article, dataset | `url`, `read` |
| `user-voice` | real users speaking: reviews, forum threads, issues | `url`, `read`; for a thread the human pasted, also `artifact` under `human/voices/` and `read: full` |
| `assumption` | believed, not found | — |
| `human` | material the human supplied (call notes, exports) | `artifact` under `human/` |

`read` is `full` when the page was actually fetched, `snippet` when only a search result was seen. Snippet-only sources are flagged in the report.

Rules:
1. Never invent a competitor, number, quote, URL or user. Not found = `unknown`.
2. "I found no competitor" means "these queries returned none". List the queries.
3. Agreement between agents is not evidence.
4. Put what the source says in `claim`; put interpretation in `note`.

## 3. Quick screen — one idea at a time, a few minutes each

The screen runs in **two passes** to keep the cost down. First pass, every idea: `fit`, `exists`, `venture` and the `potential` grade, with at most 3 searches per idea; failures are killed, the others stay `new`. The manager then sets aside the weakest by comparison on potential and originality (`kill --stage selection`, accepted for a `new` idea only if its potential is graded). Second pass, the ideas kept: `user`, tension, market and the rest of the card, then `advance`.

Three checks, each `pass | fail | unknown` with a note:

| check | question | to pass | to fail |
|---|---|---|---|
| `exists` | Does something already do this well enough for this user? | ≥ 2 real queries listed; what was found and why it falls short | the existing solution, with its URL |
| `user` | Is there an identifiable user who has this problem today? | ≥ 1 evidence item of a real user or documented workflow | evidence the problem is absent or already painless |
| `fit` | Does it satisfy every `must` criterion? | criteria ids cited | the failed criterion id cited |

### When does "already exists" kill?

Only when **the targeted customer is already served**: an existing product gives this customer this outcome **and people actually use it**. Record the sign of adoption in `screen.exists.adoption` (named customers, funding, downloads, stars, reviews). Without it the CLI refuses the kill.

- A hobby project, a demo, a repository with no users, a paper: **not a kill**. Note it as competition, and as a sign the idea is easy to copy.
- A well-funded product serving a different customer (large companies when the idea targets small ones, English when the idea targets French): not a kill; say what the gap is.
- A crowded category where the leaders plainly do this: a kill, with the leader named.

### Project or feature? (`screen.venture`)

Can this stand as a company, or as a project of its own, or is it at best a button inside someone else's product?

| verdict | when |
|---|---|
| `pass` | there is a customer who would buy or adopt this on its own, and a larger version to grow into (`card.vision`) |
| `fail` | even at its best it is an option an existing product adds in one release, with no customer who would seek it separately |
| `unknown` | cannot tell yet |

Before failing an idea here, try once to **enlarge it**: what is the ambitious version of the same insight? If one exists, rewrite the card around it and screen that.

### Potential (`potential`) — how big if it works?

| level | meaning |
|---|---|
| 0 | a convenience |
| 1 | useful to a niche |
| 2 | a real market, or a strong effect on a defined population |
| 3 | changes how a whole trade or sector works |

The note says who is affected, roughly how many, and what changes for them, with figures only when a source gives them. Potential is judged **assuming the idea works**: do not lower it because the idea is hard or uncertain. At a hackathon, level 2-3 with originality is what stands out.

Two more things are **graded** during the screen. They rarely kill an idea; they decide which survivors deserve the attack and the tests.

### Tension — how much does the problem hurt?

`screen.tension`, with a `level`:

| level | meaning | needs |
|---|---|---|
| 0 | no trace found of anyone having this problem | ≥ 2 queries on first-hand sources listed |
| 1 | reported by a third party (article, study, vendor page) | evidence |
| 2 | users say it in their own words: forum thread, review, issue, post | a `user-voice` evidence item, page **read in full** |
| 3 | users already pay for, or build, a workaround (a paid service, a freelancer, a script, a spreadsheet they maintain) | evidence of the spend or the workaround |

Verdict: `pass` when level ≥ 1, `unknown` when level 0, `fail` only when a real search on first-hand sources shows the problem is absent or marginal (measured, not assumed). Look where users talk: Reddit, specialised forums, 1-3 star reviews, GitHub issues, Stack Exchange, job postings describing the manual work. A journalist writing that users suffer is level 1, not 2. In the note, say how often and at what cost when the sources give it.

### Market and technology signal — why now?

`market`, outside `screen` because it never kills on its own, with a `level`:

| level | meaning | needs |
|---|---|---|
| 0 | no signal found | note saying what was searched |
| 1 | a general trend (category growing, topic in the news) | evidence |
| 2 | a dated, named signal | evidence with `"date": "YYYY-MM"` |

Level-2 signals, all recent (ideally under 12 months, check the date against today's):
- **Investor demand**: an accelerator's or fund's published request for startups or thesis naming this space (for example Y Combinator's Requests for Startups, published theses of large funds), or a recent funding round of a directly comparable company.
- **Technology shift**: a capability, API, model, open dataset or price drop released recently that makes the idea possible or much cheaper than a year ago. Name the release.
- **Rule change**: a regulation or platform policy with a date that creates the need.

Your own knowledge of "recent" technology is out of date by construction: search for what was released in the last months instead of relying on memory, and date what you cite. A signal cuts both ways: heavy funding of comparable companies is demand **and** competition; say which in the note.

- Any `fail` → `vf kill <id> --stage screen --reason "..."`. No `fail` → `vf advance <id>`.
- `unknown` is honest and allowed; it is carried into the report. Do not turn `unknown` into `pass` to look thorough.
- The bar for "already exists" is: the same user gets the same outcome from an existing product **or from a general assistant with no extra work**. A crowded category alone is a reason to look for the gap, not a kill.

Duplicates are killed before the screen: `vf kill <id> --stage dedupe --duplicate-of <id>`.

## 4. Attack — only the screen's survivors

One adversarial review per idea, written to `attack/<id>.md` with these sections:

```
## Strongest case against     the single most likely way this fails
## Contradicting evidence     what was searched to disprove it, what was found (E# ids)
## Copycat and incumbent      how long to reproduce; who ships it as a feature
## Technology direction       does the next generation of general models absorb this, or make it better?
## Proposed tests             2-3 tests that could kill it, each with its kill criterion
```

The idea file gets `attack.verdict` (`fatal` | `serious` | `survives`) and `attack.strongest_against` (one specific sentence).

- `fatal` with evidence → `vf kill <id> --stage attack --evidence E4,E5`.
- Otherwise `vf advance <id>` (→ `attacked`).

## 5. Selection

Keep at most 3 for real tests. Compare survivors first on **potential** and originality, then on tension and the market signal, then on the `want` criteria. How easy an idea is to test is not a selection reason: an ambitious idea with one testable assumption beats a small idea that is fully testable. A level-0 tension idea needs a strong reason to be kept over a level-2 one.

If more than 10 ideas pass the screen, pre-select before the attack with the same comparison (`--stage selection`): attacking 15 ideas badly is worse than attacking 8 well. Losers: `vf kill <id> --stage selection --reason "weaker than I7 on C3 because ..."`. Winners: `vf advance <id>` (→ `finalist`).

## 6. Real tests

A test answers one question by **doing something**, not by reading more. See `testing.md`.

## 7. Output

`vf rank I7,I3,I12` then `vf report` → `RESULTS.md`: the funnel counts, each finalist with its tests and what was not tested, the criteria, and every idea with where and why it died.
