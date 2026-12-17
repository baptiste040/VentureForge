# Investment theses

A thesis tells VentureForge **what kind of company the user wants to build**, so the same idea can be judged differently: a great niche SaaS can be a poor venture bet, and a winning hackathon demo can be a weak business.

Profiles: `venture-scale`, `yc-style`, `profitable-saas`, `hackathon`, `deeptech`, `custom`.

## Using profiles

- Set at init: `node scripts/vf.mjs init <slug> --mode venture-studio --profile yc-style,profitable-saas`
- **Combining** profiles: the opportunity is evaluated against each profile separately; the write-up in `investment-thesis/` shows where they agree and where they conflict (e.g. "strong profitable-saas fit, weak venture-scale fit because the market caps at ~€20M ARR"). Do not average them.
- **Custom thesis**: copy `custom-template.md` to `projects/<slug>/investment-thesis/custom-thesis.md`, fill it, and use profile `custom`.

## Applying a thesis (output: `investment-thesis/thesis-application.md`)

For each criterion of each active profile: finding, evidence ids, rating (`strong / adequate / weak / unknown`), and what would change the rating. End with the profile's **red flags present** and its **verdict**.

These profiles draw inspiration from publicly available writing (see `knowledge/`). They are not the private criteria of any real investor, and no investor's philosophy is treated as universal truth.
