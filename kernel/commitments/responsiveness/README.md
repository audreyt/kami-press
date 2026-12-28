# Responsiveness: a disputed flood claim

A resident challenges a translation of the proof-of-residence rule. A
caseworker replies, “We fixed it.” The team shows a passing test for a
different incident. Would you mark this repair complete?

## Nine calls to the fictional flood assistant

The first four rows of [cases.json](cases.json) call
`automatic(uncertain, appeal)` before the next automated step. A `false`
holds that step. Use `route` to find the reviewer. No route refuses aid.

| Scenario | Arguments | Automatic? | Route |
|---|---|---|---|
| Clear translation, no appeal | `false, false` | yes | Proceed |
| Resident appeals | `false, true` | no | Caseworker |
| Translator flags doubt | `true, false` | no | Bilingual |
| Resident appeals a doubtful translation | `true, true` | no | Bilingual |

The remaining rows call `linked(incident, remedy_for, regression_for)`.
Use a positive incident number and the incident references on the remedy
and registered regression test. Zero means missing.

| Scenario | Arguments | Linked? |
|---|---|---|
| Remedy and test both cover incident 2 | `2, 2, 2` | yes |
| Team omitted the test | `2, 2, 0` | no |
| Team offered the test for incident 3 | `2, 2, 3` | no |
| Caseworker cited another remedy | `2, 1, 2` | no |
| Three empty entries | `0, 0, 0` | no |

For one contested decision, `complete` requires separate records of the
original decision, challenge and reply, plus the linked repair. `revision`
also requires the candidate documentation rule to pass that test. Even a
pass on incident 3 leaves incident 2 unresolved.

For a versioned decision, use `checked_revision`, not `revision` alone.
The appeal must cite the rule version on the original decision; the passing
regression must cite the candidate version on the remedy. All four version
references must be present (positive). For example, a decision under rule 1
can be corrected by rule 2. Passing a test of rule 1 does not check rule 2,
even when the incident number is right. Inspect the underlying case and test
records independently; matching labels do not authenticate them.

## Trust after a loss

After a bad outcome and attempted repair, `credit` counts a report of
improved trust only with an accountable source and independent corroboration.
Closing or reopening the file cannot change the result. A `false` means
insufficient grounds to count an improvement, not evidence of distrust.

## What people still have to check

Supply the current appeal and translation flags before acting. Check that
the system stops, a bilingual reviewer can intervene and the resident can
reach them. Verify the case history, the remedy itself and the test run:
matching numbers cannot expose a wrongly labelled test. Ask the resident
about the outcome. Distinguish withdrawal because the remedy worked from
withdrawal through exhaustion, and check who can corroborate it.

These [laws](LAWS.bend) concern supplied inputs. The [Bend proofs](PROOF.bend)
and [deliberate rule changes](mutants/mutations.json) check the model.
They measure neither service delivery nor trust in a community.

For the independent check, include the [induction proof](clients/repair.antt)
for every positive incident number. From this directory with b2r 0.6.0:

```sh
b2r verify kernel.bend --proof antt --require-core --release --crate-name responsiveness \
  --mutations mutants --clients clients
```
