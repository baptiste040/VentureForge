# Mandatory adversarial tests

Run on every promising opportunity, by the Red Team (with the CTO's input for the Copycat test). Results go in the red-team report under `## Adversarial tests` and are summarised in `scorecard.json → adversarial_tests`.

A test answer is useful only if it is **specific**: named competitors, named channels, concrete numbers or explicit unknowns. "Competition could be a risk" is not an answer.

## 1. Copycat test
A small team with Claude Code, frontier models and existing APIs tries to reproduce the product.
- How long to reproduce 80% of the visible functionality? (days / weeks / months — justify)
- List what is in the 80% and what is in the remaining 20%.
- What remains hard to copy: data, integrations, trust, distribution, operations, regulation?
- Verdict: `easily copied` / `copyable but with lasting friction` / `hard to copy` — with the reason.

## 2. Incumbent test
OpenAI, Anthropic, Google, Microsoft, or the strongest established competitor in the segment ships equivalent functionality (often as a feature, often free).
- Who is the most likely incumbent to do it, and how likely in 12-24 months? (cite their roadmap/public moves if any)
- What happens to customers? Which segment stays, and why?
- Does the business survive? `no` / `as a niche` / `yes` — with the mechanism.

## 3. Distribution test
- First 10 customers: names of channels/communities/people types, how the founder reaches them personally.
- First 100: the repeatable channel, estimated cost per customer, constraints.
- First 1,000: the scalable channel; does unit economics hold?
- Who already owns access to these customers, and why would they not do this themselves?

## 4. Compounding advantage test
- Does the product get better or harder to leave with each customer / each month of usage?
- Name the mechanism (data, integrations, network, content, brand, switching costs) and the evidence it would produce.
- If nothing compounds: say so — the business must then win on other grounds (execution, niche, service).

## Red Team report structure (`red-team/<opportunity>.md`, enforced by the strategy gate)

```
## Strongest case against        (the single most likely way this fails)
## Contradictory evidence        (evidence found that cuts against the thesis, with E# ids; searched-for queries listed)
## Adversarial tests             (the four tests above)
## Assumptions most likely wrong
## Kill criteria                 (observable facts that should stop the project)
## What would change my mind
```
