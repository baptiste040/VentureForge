# Workflow: start (no subcommand)

1. `node scripts/vf.mjs list`.
   - The user refers to an existing project, or there is an active one and the input continues it → go to `resume.md`.
2. Classify the input:
   | Input | Mode | Workflow |
   |---|---|---|
   | hackathon brief / rules / judging criteria | hackathon | `hackathon.md` |
   | industry, niche, technology, vague intuition | venture-studio | `explore.md` |
   | specific idea | venture-studio | `evaluate.md` |
   | customer problem | venture-studio | `explore.md` (problem-centred) |
   | existing product / business in progress | venture-studio | init with `--stage learning` (or `build`), then `review.md` or `grow.md` |
3. **Profile**: infer the investment profile from what the user says (ambition, funding, time). If unclear and it matters, ask one question with options: venture-scale, yc-style, profitable-saas, deeptech, custom (profiles can be combined). Hackathon mode uses `hackathon` (+ a business profile if they want to continue after the event).
4. Choose a short slug. `node scripts/vf.mjs init <slug> --mode <mode> --profile <a,b> --title "<title>"`.
5. Save the user's input **verbatim** in `brief/brief.md` (and attached docs in `brief/`). Extract explicit constraints into `constraints/constraints.md` (time, budget, tech, rules, founder context). Note what is missing.
6. Checkpoint, then continue with the selected workflow. Ask questions only when the answer changes what you do next.
