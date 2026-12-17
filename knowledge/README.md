# Knowledge base

A small, curated set of entrepreneurial principles that agents cite when reasoning. Curated on purpose: **a principle earns its place only if it changes decisions** in scoring, red-teaming, validation or product work. Do not bulk-ingest documents.

Each principle (`principles/<id>.md`) preserves: source, author, URL, main idea, practical interpretation, use cases, limitations, counterexamples.

## Rules for agents
- Cite principles by id (e.g. `[mom-test]`), and apply their **limitations** as well as their ideas.
- No principle is universal truth — including YC's or any investor's. When principles conflict, say so.
- Summaries are paraphrases written for this harness. Before quoting a principle as an authority in an external document (pitch, report for investors), open the source and check the wording.

## Maintenance
- `node scripts/kb.mjs check` — structure; `--online` — fetches each URL and records `url_status`. "ok" means the page was reachable on that date, not that the summary was re-verified.
- `node scripts/kb.mjs index` — regenerate INDEX.md.
- `node scripts/kb.mjs search <term>` — find principles by tag or text.

## Adding a principle
Copy an existing file, keep all five sections, prefer primary sources, include at least one limitation and one counterexample, then run `check --online` and `index`.
