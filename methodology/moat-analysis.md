# Moat analysis

Inspired by public frameworks on durable advantage (e.g. Hamilton Helmer's *7 Powers*, NFX's writing on network effects, a16z essays on AI-era defensibility), adapted for idea-stage companies. See `knowledge/` for sources and their limits.

## Three levels — never conflate them

| Level | Question | At idea stage |
|---|---|---|
| **Initial differentiation** | Why would a customer choose this *today* over alternatives (including doing nothing)? | Must exist, or there is no product |
| **Defensibility potential** | What *could* become hard to replicate if the company succeeds, and through which mechanism? | A hypothesis, with the path to get there |
| **Demonstrated moat** | What is *already* hard to replicate, supported by real evidence (customers, data, contracts, usage)? | Almost always `none` — say so |

`vf lint` rejects a `demonstrated_moat` other than `"none"` unless it links commercial-signal or product-metric evidence.

## Seven sources to examine

For each: is it plausible here? what mechanism? what would have to be true? how long to build? what evidence exists?

1. **Workflow integration** — embedded in daily work, connected to systems of record, switching costs from configuration, habits, team adoption.
2. **Proprietary data** — data others cannot get that measurably improves the product (not just "we store the user's data"). Does it compound with usage? Is it actually exclusive?
3. **Distribution** — owned audience, partnerships, marketplace position, community, embedded in a channel competitors cannot access cheaply.
4. **Network effects** — direct, marketplace, data network effects. Distinguish real ones from "more users = more content" wishful thinking.
5. **Trust & regulatory barriers** — certifications, compliance, liability, brand trust in high-stakes domains (health, finance, legal, public sector).
6. **Technological differentiation** — genuinely hard engineering or science. In the AI era, check whether frontier model improvements erase it (see `ai-era-analysis.md`).
7. **Economies of scale & operations** — cost advantages, operational know-how, supply relationships, counter-positioning against incumbents' business models.

## Output (`moat-analysis/<opportunity>.md`)

```
## Initial differentiation
## Defensibility potential   (per relevant source: mechanism, conditions, timeline, evidence)
## Demonstrated moat         (usually: none at this stage, because ...)
## What does NOT need a moat (if the profile is profitable-saas/hackathon, say what suffices: speed, niche focus, service quality)
## Biggest threat to defensibility
```

Not every product needs a traditional moat: a profitable niche SaaS can win on focus and execution. Say which case applies.
