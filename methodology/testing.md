# Real tests

Research tells you what people wrote. A test tells you what happens when you try. Finalists get tests; everything before is reading.

## Register before running

```
node scripts/vf.mjs test add I7 --kind data \
  --question "Do public logs contain enough labelled benign hits per rule?" \
  --method "Extract hits for 5 rules from dataset X; count benign and attack rows" \
  --kill "Fewer than 3 rules with >= 20 benign hits"
```

The kill criterion is fixed at that moment: `test.json` is written only by the CLI and a recorded result cannot be replaced. If the criterion turns out to be badly chosen, register a new test and say why — do not reinterpret the old one.

A good kill criterion is a number or an observable fact decided in advance. "Results are disappointing" is not one.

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

## Demand

Agents cannot test demand. A `demand` test can be registered (so the report shows it as planned) but only closed with material the human supplies under `human/` — raw notes or exports, not a summary written by an agent. Praise is not payment: "they liked it" closes nothing.
