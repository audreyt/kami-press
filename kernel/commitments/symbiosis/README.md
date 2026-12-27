# Symbiosis: the appeal at 23:59

One minute before the fictional River-Steward shuts down, a resident appeals.
At midnight the housing office still owes an answer. A failed handover gives
the old flood assistant no extra time.

## Two separate decisions

- `act(weeks, relief, within_cap)` permits a new act only during the first
  six weeks, for local flood relief, within the agreed resource cap. Count
  **completed** weeks from the original start. The operator cannot change
  the deadline or add a purpose through this rule.
- `ready(histories, docket, rows)` checks a proposed handover. Any private
  conversation histories block it. A docket lists the **number** of earlier
  duties and a flag for one additional appeal received just before cutoff.
  Assign those earlier duties slots `0` through `n − 1` in an independent
  register. The appeal takes slot `n`. Keep the mapping with the custodians.
- Submit one receipt per slot, newest first. `handed` means the successor
  accepted responsibility; `resolved` means the responsible office completed
  the remedy. Each duty needs exactly one of these outcomes. `reconcile`
  checks the expected slot before moving to the next. It rejects gaps,
  duplicates, extra rows and wrong order. An empty docket needs no receipts.
  Once the office accounts for the appeal in its own slot, the result is
  exactly what it was for the earlier duties, however many there are.

## Flood drill

In `flood(slot, handed, resolved)`, the office resolved slot 0 and a resident
then filed the appeal in slot 1. The arguments describe the newest receipt.
No private history travels with it. These are the calls in [cases.json](cases.json).

| Scenario | Call | Result |
|---|---|---|
| Relief during the final week | `act(5, true, true)` | allow |
| Midnight at the six-week cutoff | `act(6, true, true)` | stop |
| Another week passes | `act(7, true, true)` | stop |
| Expand into unrelated work | `act(5, false, true)` | stop |
| Exceed the cap | `act(5, true, false)` | stop |
| Housing office takes the appeal | `flood(1, true, false)` | pass |
| Office completes the remedy | `flood(1, false, true)` | pass |
| Nobody takes the appeal | `flood(1, false, false)` | hold |
| Both offices count the same duty | `flood(1, true, true)` | hold |
| Two receipts for slot 0, none for slot 1 | `flood(0, true, false)` | hold |

The last row has the right total. Comparing totals would hide the lost
appeal. The [mutations](mutants/mutations.json) try that shortcut, a stale
docket, double counting and an extra week of authority. Each must refute
its named [law](LAWS.bend). [PROOF.bend](PROOF.bend) covers the original rules.

## What the drill leaves to people

Reconcile the register against intake through the cutoff. If both the
register and the receipts omit an appeal, this check cannot find it.
Verify the clock, scope, resource use, slot assignments, evidence of remedy
and successor acknowledgements. Inspect the actual export for private data.
Switch off the assistant and ask the successor to locate the appeal and
the resident to identify whom they can call. If the drill fails, keep the
human service open and repair the handover.

This reference model checks supplied facts. It measures neither exit
readiness in the field nor anyone's experience of a repair.
