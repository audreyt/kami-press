# Story revisions

One link can point to a report that changes over time. Suppose a notice
first says a footbridge is closed. The same page later says it has reopened.
Changing “the bridge is closed” to “the crossing is shut” and keeping the
link does not report the reopening.

This reference kernel makes four decisions on supplied facts. It does not
read a page, edit copy, update a ledger or grant permission to publish.
`LAWS.bend` states 25 claims; `PROOF.bend` proves them against `kernel.bend`.

| Decision | Claims | Rule |
| --- | ---: | --- |
| `storyAction` | 5 | Ignore stale evidence, even on a locked slot. Queue fresh evidence if the slot is locked, the edit lacks permission or the review check fails. Only the remaining case returns `merge` (eligible for consideration). |
| `canCredit` | 6 | Count a successful revision only if the gates passed and the issue, parent version, request and evidence bundle all match. Each mismatch defeats credit even if every other check passes. |
| `uniqueStory` | 9 | Count attributed story slots for **one contributor**, not links or section totals. The new count must be one, except that zero may stay zero. Any number of old duplicates can become one. Losing the last slot or splitting a story fails. |
| `revisionWritten` | 5 | Require attribution and changed body copy. If the contributor already used this link, also require a binding to this revision. A new link does not need that extra binding. |

The slot laws cover arbitrary natural counts and include five concrete
failures: 1 → 3, 3 → 4, 4 → 5, 1 → 0 and 0 → 2. A count of one alone
cannot show that the new information made it into print.

## What counts as revision evidence?

The caller supplies four Booleans for the candidate slot:

* `marked`: the slot is attributed to the right contributor, its source
  mark points to the expected URL, and the section cites the source ID or
  a recognized alias.
* `changed`: the normalized visible body is nonempty and differs from
  every prior body for that contributor. Changing only the heading, source
  mark, figure, comments or whitespace does not count.
* `reused`: that URL appeared in any of the contributor's old slots.
* `bound`: the record keyed by the current revision's fingerprint pairs
  a source passage with printed words. Both must contain a letter or digit.
  The trimmed passage must occur in the current source and not in a
  different prior revision of the same source ID supplied for comparison.
  The words, ignoring whitespace, must occur in the candidate body and
  in none of that contributor's prior bodies.

For the bridge example, `paraphrase_cannot_clear_reused_link` requires
`(true, true, true, false)` to return `false`. The mutant treats the
binding as present and would accept that exact edit. With a valid binding,
the last input changes to `true` and `reported_revision_clears` accepts it.

These are occurrence and novelty checks, not a test of meaning. Even
“reopened” paired with “still shut” could pass if both fragments are new
in their respective texts. A person must compare them in context, check
the attribution and confirm that the update is accurate and consented to.

## What the caller must establish

Check freshness against the actual cutoff and a valid timestamp. Supply
the lock and existing write or append permission independently. The
`reviewed` input can represent a source-link check; it does not prove human
review. A queued observation gives no right to change a locked story.

For credit, check the successful run and its emitted and stored receipts
against the observed candidate: edition and date, parent digest, request
ID and scope, bundle and manifest digests. The kernel only combines the
results. Neither a match nor a `merge` decision proves delivery.

## Check locally

With the pinned toolchain and b2r 0.6.0 installed, run here with `OUT`
set to a fresh destination in a private temporary directory:

```sh
bend PROOF.bend
b2r --structural --read-back --require-core --laws-module \
  --kernel kernel.bend --laws LAWS.bend --proof PROOF.bend \
  --crate-name story_policy --out "$OUT"
b2r verify kernel.bend --proof antt --require-core --release \
  --crate-name story_policy --mutations mutants
```

The first two commands check the Bend proofs and the translation.
The last checks the translated laws independently with AnTT and requires
a refutation of the named law on the changed rule. None of these checks
certifies the caller's inputs or a deployed executable.
