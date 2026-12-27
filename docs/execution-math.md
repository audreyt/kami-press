# Pack 3: which decisions count?

Freeze ten decisions before inspecting the records. If nine qualify and the
tenth trace is missing, the verified execution rate is **9/10**. Dividing by
the nine records you could reconstruct would hide the very failure you set out
to measure.

[Execution.antt](../kernel/mathlib/src/Execution.antt) models the
[verified execution rate](https://civic.ai/measures/#verified-execution-rate)
from Pack 3 by Audrey Tang and Caroline Emmer De Albuquerque Green. Use one
unit throughout an audit: decisions or releases. The model takes assessments
and counts, without trace contents, identifiers or a connection to a service.

## From frozen slots to a result

Call `report n rows` with the frozen size `n` and findings in the original
order. Each `Decision` carries two flags: guardrails passed, then release
within bounds. `credit_iff` gives exactly one qualifying case:
`reconstructed true true`. Even when both flags are true, `missing` and
`incomplete` each earn zero. `trace_status` and `one_bucket` assign a trace
gap priority over other failures, so a single decision cannot count twice.

Use `align n rows` to inspect the accounting:

* Keep a placeholder at each missing interior position. The model cannot
  infer where a removed row belonged.
* For a short tail, `align` fills each vacant slot with `missing false false`.
  Both flags stand for no evidence. `padded_gaps` proves that if `r ≤ n` rows
  arrived, the new gap count plus `r` equals the original gap count plus `n`.
  By `short_cannot_pass`, even a perfect set of surviving rows falls short.
* For a full prefix `xs`, `extra_rows_ignored` proves
  `align (sampled xs) (append xs ys) ≡ xs` for any surplus `ys`.

`frozen_denominator` proves that the aligned sample has exactly `n` slots.
`alignment_preserves_credit` proves that summing their credits gives the
same numerator as `prefix_credit`, which stops when either slots or records
run out. `report` uses this shorter calculation. For `n = 0` it returns
`unmeasured`, even if records arrived. Each `ratio` carries proofs that the
denominator is positive and the numerator does not exceed it.

## Combining batches

**Align each batch first.** Suppose two batches each have one frozen slot.
The first has no row. The second has two qualifying rows. Correct accounting
gives **1/2**. Concatenating the raw inputs before alignment gives **2/2**:
the second batch's surplus covers the first batch's gap.

For disjoint samples under the same rule, add the numerators and add the
denominators. `total_append` proves additivity for any natural-number weight
on a decision, including constant one, `credit`, `gap` and `other_failure`.
`partition` proves, for every finite sample:

```text
verified + trace gaps + other failures = sampled
```

`gap_anywhere` puts the numerator at least one below the denominator for a
gap between arbitrary prefixes and suffixes. `equal_counts_iff` characterises
equal counts by zero exclusions. The empty sample also satisfies that
equality, which is why equality alone cannot establish a perfect rate.

## Proof and limits

The fold `total` uses Mathlib's `Nat.add`. In `total_step`,
`mathlib.Base.Nat.Laws.Nat.add_native` rewrites `add a b` to **`b + a`**
in native natural arithmetic. The inductions for `partition` and
`total_append` use this step with `omega`. Bucket conservation alone would
allow a checker to award credit for going out of bounds and subtract one
failure. The independent `credit_iff` proof rules out that change.

The [Pack 3 Bend model](../kernel/commitments/competence/kernel.bend) uses
`Finding(trace, guarded, bounded)`. Both gap cases correspond to `trace = false`.
The AnTT proof compares two calculations **inside AnTT**. It does not prove
equivalence to Bend, check a collector, or authorise rollout. Auditors must
check sampling, row identity, disjointness, reconstruction, coverage and
attestation. Repeating a batch doubles its counts. A perfect rate for one
district says nothing about an omitted district.

The [checker](../scripts/mathlib-check.sh) pins the project, including the
`Execution` module. Replay `bun run proof:mathlib` with
the local b2r 0.5.0 checkout and AnTT Mathlib directory as its two arguments.
Require a fresh, pinned check with `usedAxioms = []`, only `Prim.Axiom.lem`
in the dependency closure, and only the native `nat` extension. The shipping
crate check belongs to the existing review audit, not to these counting laws.
