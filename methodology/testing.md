# Real tests

Research tells you what people wrote. A test tells you what happens when you try. Finalists get tests; everything before is reading.

## Register before running

```
node scripts/vf.mjs test add I7 --kind data \
  --question "Do public logs contain enough labelled benign hits per rule?" \
  --method "Extract hits for 5 rules from dataset X; count benign and attack rows" \
  --kill "Fewer than 3 rules with >= 20 benign hits" \
  --counts "a log line matched by the rule and labelled benign by the dataset" \
  --excludes "lines the dataset leaves unlabelled; duplicates of the same event"
```

The kill criterion is fixed at that moment: `test.json` is written only by the CLI and a recorded result cannot be replaced. If the criterion turns out to be badly chosen, register a new test and say why — do not reinterpret the old one.

A good kill criterion is a number or an observable fact decided in advance. "Results are disappointing" is not one.

From schema 5 the CLI enforces three rules, learnt from tests that passed without answering their question:

- **A number.** The criterion contains a count or a threshold.
- **One condition.** "A and B" kills only when both hold, so the test passes as soon as one of them fails and the real question stays open. Register one test per condition. If the "and" sits inside a single condition ("status and date shown together"), add `--one-condition`.
- **What counts, what does not.** `--counts` and `--excludes` settle in advance the borderline cases the tester will meet. Example: a test on "public results of attacks by a third party" must say whether a one-off researcher's demonstration counts; left open, the same data read one way passes and read the other way fails.

## Kinds

| kind | question | typical method | who can run it |
|---|---|---|---|
| `data` | Does the data the idea depends on exist, accessible and usable? | download it, count rows, check fields and licence | agent |
| `technical` | Does the hard part work on a real case? | smallest script that exercises the hard part on real input | agent |
| `baseline` | Does it beat the obvious alternative (a general assistant, a regex, a spreadsheet, doing nothing)? | run both on the same inputs, compare with a pre-set measure | agent |
| `demand` | Would people pay or change behaviour? | conversations, pre-orders, pilots | **human only** |

Order: the cheapest test that could kill the idea goes first. Usually `data`, then `technical`, then `baseline`.

## Running a test

- Work only inside `tests/<test-id>/`. Keep the script, the input sample and the raw output there.
- Use real inputs. A test on data invented for the occasion proves nothing; say so if nothing real is available and record `inconclusive`.
- Throwaway code. No product, no UI, no architecture: the smallest thing that answers the question.
- No contact with people, no publishing, no spending, no action on systems you do not own. Those need the human's explicit approval.
- API keys come from environment variables. If a needed key is missing, record `inconclusive` with the reason rather than simulating the call.

## Recording

```
node scripts/vf.mjs test result I7-T1 --outcome pass|fail|inconclusive \
  --result "4 of 5 rules have >= 20 benign hits (23, 41, 20, 87, 6)" \
  --artifact tests/I7-T1/counts.csv
```

- `result` states what was measured, with the numbers, against the kill criterion.
- `artifact` is the raw output; it must exist.
- `fail` means the kill criterion was met → `vf kill <idea> --stage test`. Keeping a failed idea alive needs a stated reason and a new test.
- `inconclusive` is a real outcome: the test could not answer. It is neither a pass nor a fail.
- **Deviation.** If the method could not be followed as registered (another sample, another source, fewer cases, a different population), say so with `--deviation "..."`. The outcome is then `inconclusive`, unless `--deviation-ok "..."` says why the deviation does not change the answer; the report prints the deviation next to the result.

## Demand

`node scripts/vf.mjs kit <test-id>` writes `tests/<test-id>/kit.md` for a demand test: the question, the fixed kill criterion with what counts and what does not, sections *who to contact* and *questions* that the manager fills from the card and the attack (profiles, not invented names; questions about what people already did and paid, never "would you like"), the rules, and the grid the human copies into `human/<test-id>.md`. The kit is not human material and cannot close the test.

Agents cannot test demand. A `demand` test can be registered (so the report shows it as planned) but only closed with material the human supplies under `human/` — raw notes or exports, not a summary written by an agent. Praise is not payment: "they liked it" closes nothing.
