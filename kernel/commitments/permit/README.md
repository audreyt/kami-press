# Permit: which version did we approve?

A reviewer checks version `v7`. Someone replaces it with `v8`. All eight
stage marks are still green, and the approval is only a minute old. The
finish decision must be **stale**, even if another stage has since failed.
An explicit waiver of the approval pin does not waive the reviewer's version
check.

This is a pure reference policy. Its answers concern supplied observations;
none of them performs an action. The six families in `LAWS.bend` preserve
the following contracts:

| Family | What the decision means |
| --- | --- |
| `permit` (22) | A real, passing build must still be closed to action. Check the time windows, calendar, approval fields, named authority and version pin separately. |
| `arm` (5) | A proposed addition needs a terminated register, exactly one standing entry and no duplicate, in that refusal order. |
| `owner` (3) | A direct hold or a reference to a hold blocks the operation, even if the reference cannot be resolved. |
| `review` (4) | Support and inspection must both pass. Each needs a positive expected count and exactly that many checks. No unresolved support items; inspection must conform. |
| `binding` (2) | The checked version is nonempty. The reviewed version matches both the final and the checked versions exactly. |
| `finish` (4) | Missing or foreign evidence is stale before stage checks. Bound but incomplete work is denied. Complete work on the bound version is ready. |

The first 40 laws retain the family and claim names. An issue maps to one
item; its workflow is the process version. A standing forward entry becomes
a required standing register entry. Vision becomes a conformance inspection.
The eight marks are opening, collection, drafting, preflight, review,
preparation, checking and final review. Set that last mark only after
`review` succeeds. `Clear`, `Append` and `FinishReady` answer different
questions; none is a general authorization.

## Premises for a caller

`manifest` requires exactly `production` and `PASS` before looking at its
closed state. Set `closed` only for an explicit denial of build-time
authority. Use `exact` (nonempty expected value, equality without coercion)
to compare current process and artifact versions with the build record,
even if the approver allows an unseen result. Check build age, input cutoff and
the three dates (current, target, artifact) before the approval record.

Within that record report the first invalid field: schema, scope, date,
item number, process version, approver presence, approval time presence,
source reference, then flag type. After that check the named authority,
approval age and pin. A literal `false` is a well-typed flag and **requires**
a nonempty, exact pin. Missing or coerced flags are invalid.

* `Target` reports numeric schema `1`, the literal scope `single-item-v1`,
  `exact` date match, present item number with type-sensitive equality,
  and `exact` process-version match against the independently observed one.
* `Evidence` separates field presence from validity. Require a nonblank
  source reference or a positive safe integer. Map literal `false` to
  `Pinned`, literal `true` to `Unseen`, everything else to `InvalidFlag`.
  Supply the same rule to `accepts` and use a fresh version read for a pin.
* `operator` accepts only `keeper` or `delegate`. These are synthetic labels
  for two designated authorities, not a mechanism for authentication.

Set `Age.nonfuture` only for a valid, nonnegative elapsed time. Use whole
hours and the ceiling of the remaining minutes. A remainder can round to
60; 61 is malformed. The inclusive limits are 45 minutes for `build`, one
hour for `cutoff` and 72 hours for `approval`. At 72 hours plus one
millisecond, the input is `(72, 1)` and approval has expired. Unknown clock
names fail even at age zero.

## Checking the commitment

`PROOF.bend` discharges `LAWS.bend` against `kernel.bend`. Use the
`permit` crate with structural core read-back and the separate AnTT check
with `mutants/`. The extra laws cover adjacent refusals, valid and malformed
flags, replacement and time boundaries. `mutants/mutations.json` requires
refutations of `pin_rejects_replacement` and `arm_duplicate_denied`, not
just a failed search for proofs.

The checks concern source laws and their mathematical translation, not
equivalence of compiled binaries. For execution, supply valid text and
keep counts within the target's safe integer range.

## What people still have to check

Authenticate the approver and the scope of the decision. Establish the
calendar, clock, evidence inventory and actual version identities independently.
Check that each reported review covered the intended material, not just the
right number of items. Recheck holds and the register against the current
state and protect the checked version against replacement. This model cannot
establish consent, the truth of an observation, atomicity or what happened
after a decision.
