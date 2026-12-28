# Intake: may this item reach the desk?

`admit(review, arrival, source)` decides **eligibility for review**, not
publication. A school bulletin receives an illustrated submission through an
authorized proxy. Two approvers cleared the words. One cleared the drawing,
twice. Even at the last eligible instant, even with explicit permission to
submit and an unused ledger row, the answer is **no**. The drawing still
needs a second independent approval. File a text-only edition without the
drawing, or obtain the missing approval.

This is a self-contained reference rule. It reads no files or accounts,
stores no identities, and does not change the press's production policy.

## What the laws cover

The three source families map to the following public decisions. The
parenthesized counts name the concepts mapped, not a proof count.

| Family | Rule and boundary |
| --- | --- |
| Submission references (2) | `tagged` recognizes a leading `Tag` for every suffix. A tag embedded after body material does not qualify. |
| Submission ledger (6) | Missing row wins over any mark. A present row is free for an absent mark, numeric zero or zero-length text. Every nonempty string (including `"0"`) and every other mark (including `false`) counts as spent. |
| Window (5) | Time in integer ticks is open at the last proven delivery and closed at the observation time. The proofs exclude all earlier ticks, equality at delivery and all later ticks, admit the first tick in a one-tick window, and reject a concrete future source. |
| Intake vetoes (2) | Unprintable or blocked means no, regardless of source, consent or arrival. |
| Protected submissions (7) | Protected authors need keys and explicit consent even when filing in person. Anonymous or repeated seats do not make a pair. Text-only needs just the text pair. An illustrated edition needs a separate image pair as well. Text is checked first. |
| Consent and scope (4) | Pending is not explicit, silence grants nothing, excluded material stays out, and a private note requires explicit consent. |
| Standing authority (5) | A speaker's scope includes a public talk. A correspondent's includes a public post; a contributor's does not. A contributor's activity must match its actor, and a speaker's grant cannot authorize that activity. |
| Mandates (2) | A feed mandate covers a matching delegated filing and cannot transfer to another feed. A document has its own mandate. |

`LAWS.bend` also connects these decisions. A free row does not rescue old
material. `Replay` and `Undated` fail even with a printable, unblocked review.
`NewSource` requires a new underlying event *and* an in-window timestamp.
An unverified proxy cannot file; a verified one supplies neither approval
pair. With one medium fully cleared, the other medium decides for every
possible pair of keys. The same two people may approve both media, but each
must have answered separately for each use.

## What people and adapters must verify

- Establish the exact item, intended audience, version and requested media.
  Never relabel protected work `OwnWork`, a private note `PublicWork`, or
  a proxy as the author. `TextOnly` means no image will be used; an archival
  scan is not permission to print it. Record withdrawals and conflicts as
  blocked. Check the current charter and any notice or preview obligations.
- Authenticate both approvers for this item and medium. Assign distinct
  seats only to distinct eligible approvers; map aliases to the same seat,
  unknown or missing grants to `Unconfirmed`. Verify proxy authority
  separately. No names, byline parser or identity registry enter the proof.
- Check the actual publication, scope, actor and mandate against the original
  records before assigning a role, match or binding. Roles describe the
  relevant grant for this use. A role on its own cannot establish visibility.
  Parse exact statuses; a prefix, blank or missing legacy status is no grant.
- Preserve the leading reference position and JSON mark type. `Tag` stands
  for the complete reference prefix, `Body` for other material. Validate
  the suffix, locate the correct row in a complete ledger, and check the
  work itself for previous use. An absent mark is not an absent row.
- Verify the previous delivery, observation time, time units and source
  timestamp. Treat invalid or missing time evidence as `Undated`. A fresh
  receipt for an old work is `Replay`, not `NewSource`. Check that a claimed
  new contribution really has new provenance.

All 33 concepts have a typed counterpart. The model omits literal status
spellings, raw reference parsing, personal allowlists, provider lookups,
legacy exceptions and unrelated photo policies. It does not prove the
adapter, the truth of evidence, the completeness of the archive, or what
gets printed or delivered. The proofs apply to the definitions here.

## Reproduce from this directory

Use the locally provisioned `b2r` 0.6.0 with its pinned Bend and AnTT tools.
Choose a fresh temporary output location outside the checkout.

```sh
bend PROOF.bend
out=$(mktemp -d)
b2r --structural --read-back --require-core --laws-module \
  --kernel kernel.bend --laws LAWS.bend --proof PROOF.bend \
  --crate-name intake --out "$out/crate"
b2r verify kernel.bend --proof antt --require-core --release --crate-name intake \
  --mutations mutants
```

The first two checks use `PROOF.bend`. Expect core read-back of 17 functions,
81 equations and 47 laws (31 universally quantified). The last command
independently checks the translated definitions and proves all 47 laws in
AnTT. Its `sourceProof` field describes the headers it read, not the separate
Bend proof run. Neither check establishes binary equivalence.

The mutation makes `NeedImage` sufficient for clearance. It must **refute**
`intake_image_is_separate` on the example above. `intake_both_pairs` accepts
the same filing with two distinct image approvals. Neither a translation
failure nor an unsuccessful proof search counts as a refutation.
