# Standing instructions for one issue

An editor hands a writer note 1. While the writer works, note 2 arrives.
The returned draft lists both as answered. Can it replace the saved draft?
Yes, if it passes the checks, respects the locks and preserves prior answers.
But if note 2 was neither assigned nor previously answered, **note 2 is still
due**. Accepting a draft and crediting an answer are separate decisions.

`kernel.bend` models one issue as a `Night`. The brief lists standing notes
in arrival order and locked sections. The bank is either absent or holds a
draft ID and credited note IDs. `step` processes one event; `runTrace`
processes any finite list in order. IDs are natural numbers, directives are
opaque strings, and no event reads or writes a document.

## The 26 claims in `LAWS.bend`

Below, “untouched” means the rest of the trace contains neither `Withdrawn`
for that ID nor `Replaced` naming it as the old ID. `notRemoved` excludes
even an unsuccessful replacement request. A run is a patch or a redraft.

| Laws | What follows, and when |
| --- | --- |
| `empty_night_empty_brief`, `quiet_night_first_draft` | A new issue has no notes or locks. A passing first redraft with locks respected and both ID lists empty saves that draft with no answers. |
| `remembered`, `remembered_existing` | Hearing a new, non-withdrawn ID preserves its exact text in later briefs. Hearing an existing ID preserves the original text instead. Both guarantees require the ID to remain untouched. |
| `same_brief`, `running_forgets_nothing` | Patch and redraft receive identical briefs after any trace. Completing a run leaves the brief intact, whether the draft is accepted or not. |
| `locks_stay`, `withdrawn_stays_out` | A locked section stays locked for the issue. A withdrawn ID stays out of every later brief, even on replay. |
| `no_double_idempotent`, `no_double_unique` | Hearing an ID twice in succession has the same effect as hearing it once, even with different text. Any trace preserves a duplicate-free starting note list. |
| `order_kept` | A fresh, non-withdrawn ID follows a distinct already standing ID in the redraft brief as long as both remain untouched. |
| `replaced_needs_a_later_word` | Replacement requires two distinct standing IDs, old before new. If that test fails, the entire state stays unchanged. |
| `newest_word_can_win_old_out`, `newest_word_can_win_by_stays` | After valid replacement the old ID cannot return. The newer note keeps its exact text if it remains untouched. |
| `newest_word_replaces_bank` | If the bank answered only the old ID, valid replacement followed by a passing, lock-respecting run given and answering only the new ID saves the new draft and credits the new ID. |
| `bank_guard_gates`, `bank_guard_locks`, `bank_guard_given`, `bank_guard_refused`, `bank_guard_only_if` | Failed checks, a broken lock or a missing assigned answer each preserve the exact bank. Any refusal does so. Acceptance requires all three checks to pass. |
| `bank_keeps_word` | An already credited standing ID stays credited through every subsequent trace that leaves it untouched. A new draft cannot drop that obligation. |
| `late_word_not_answered`, `late_word_stays_due` | If an ID was neither previously credited nor assigned, hearing it just before a run finishes cannot earn credit in that run. If not withdrawn, it remains due. |
| `never_paperless_refused`, `never_paperless_trace` | Once a bank exists, neither a refusal nor any sequence of events can make it absent. The saved draft may change. |
| `bank_decision_matches_can_replace` | With flags derived from the same bank, assignments and answers, `bankDecision` returns `"replace"` exactly when `canReplace` is true. This says nothing about the wording of `bankReason`. |

## A failure you can reproduce

The mutation in `mutants/mutations.json` carries a lock on section 0 into
a fresh issue. Even with no events, the first brief then has locks `[0]`
instead of `[]`. The verifier must refute **`empty_night_empty_brief`** by
name. A parse error or an unsuccessful proof search does not count.

With the local b2r 0.6.0 toolchain and its pinned Bend and AnTT installations,
run both commands from this directory. Use a fresh temporary output path.

```sh
work=$(mktemp -d)
b2r --structural --read-back --require-core --laws-module \
  --kernel kernel.bend --laws LAWS.bend --proof PROOF.bend \
  --crate-name standing_word --out "$work/readback"
b2r verify kernel.bend --proof antt --require-core --release \
  --crate-name standing_word --mutations mutants --clients clients
```

The first command checks the Bend proofs and the translation. The second
checks the generated mathematical definitions and the mutation. Its
`clients/clients.json` binds 14 handwritten proofs to exact law signatures;
the other 12 use generated proofs. Helpers are not additional claims.

## What people still have to verify

Keep a separate, ordered event history for each issue. Assign stable,
collision-free IDs, authenticate who may withdraw or supersede a note, and
record which notes actually reached the writer. Check the draft itself for
answers and unchanged locked sections before supplying `answered`,
`keptLocks` and `gatesPassed`. The kernel cannot detect dishonest inputs,
restore missing events or confirm that saved bytes still exist. These proofs
do not establish consent, authorize publication or demonstrate delivery.
