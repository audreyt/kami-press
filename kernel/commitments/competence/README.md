# Pack 3: Competence

Can a flood assistant waive a residence document for this claim? This
reference model uses a fictional trial. The numbers illustrate decisions;
they give no evidence about a real service or a safe threshold.

## Release rules

Start each local policy version in `Shadow`. Use `step(breach, stage, review)`
to update its stage and `can_act(breach, stage, selected)` before each action.

* **Shadow:** compare proposals with human decisions. The assistant cannot
  act. A `Trial` needs that comparison and both demographic and geographic
  balance. Even a perfect audit report cannot skip the canary.
* **Canary:** allow only claims in the agreed slice. To reach `General`, an
  auditor must attest to the report, confirm actual coverage and verify every
  decision in a nonempty sample. This example chooses that strict gate.
  An incomplete report holds the canary at its current scope.
* **General:** the slice restriction ends. A breach at any stage blocks the
  current action and sends the version to `Stopped`, even with a favourable
  review. Clearing the alarm cannot restart it. Operators must restore the
  previous service or hand claims to a person.

## Verified execution rate

Freeze the ordered sample **before** looking for traces. Supply its size
and one `Finding(trace, guarded, bounded)` per slot. A decision earns one
only if an auditor can reconstruct its trace, the guardrails passed and the
decision stayed within release bounds. Mark missing traces `false` in place.
Missing trailing rows earn zero. Extra rows cannot replace a failure.
`rate` returns the exact numerator and frozen denominator, or `Unmeasured`
for zero slots.

Suppose ten claims enter the audit and the tenth has no trace. Counting
only the nine files on hand would give **9/9**. The result here is **9/10**,
so the assistant stays in canary even if the report carries a signature.

Run `bend PROOF.bend` for the source proofs. For the independent check, run
`b2r verify kernel.bend --proof antt --require-core --release --crate-name competence --mutations mutants --clients clients`.
The client binds `missing_trace_consumes_one_slot` at its original signature:
the rest of the sample can have any length and any findings.

## Scenarios in `cases.json`

For `waiver(geographic, selected, appeals)` assume a completed comparison,
demographic balance and a monitor window of 100 decisions.

| Case | Scenario | Result |
| --- | --- | --- |
| 1 | Selected claim, balanced trial, 15 appeals | Allow |
| 2 | Geographic imbalance, same claim | Hold in shadow |
| 3 | Claim outside the trial slice | Hold |
| 4 | Sixteenth appeal, even for a selected claim | Block |
| 5 | `flood_verified(false)`: missing tenth trace | 9 verified |
| 6 | `flood_verified(true)`: usable tenth trace | 10 verified |

## What people must check

Check the comparison, the size and balance of the slice, actual membership
and coverage, and the auditor's independence. Bind each finding to the
original slot and policy version; reject duplicates and substitutions.
Inspect the rule, sources, uncertainty and receipt behind each trace.
Agree on limits with affected people, test the alarm, and rehearse rollback.
The host must preserve stage history, signal a breach when monitoring fails
and enforce the result. These pure functions cannot authenticate inputs,
stop a running service or establish that the waiver helped anyone.
