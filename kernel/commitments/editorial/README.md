# Editorial commitments

A tool library has a locked list of repairs. An editor may add “replace the
hinge”, and has general permission to edit the page. May the editor quietly
change an earlier entry? **No.** With both grants present, `edit_right` returns
`AppendOnly`, not `Replace`. It returns an instruction; it does not write a file.

This standalone reference kernel concerns one editorial choice at a time. It
contains no issue, source text, identifiers or adapter. The [existing desk
check](../../desk-check/kernel.bend) owns whole-page judgments, source-matching
mechanics, and the choice between previously reviewed versions. None of those
mechanisms is copied here.

| Decision | Inputs the editor must establish | What the laws establish |
|---|---|---|
| `edit_right`, `wording` | Lock and grants for this slot; whether the text is a submission and the author permitted rewording | A lock permits at most an authorized append. Without a lock, an append grant alone is not a replacement grant. Submitted words stay verbatim unless rewording was granted. Permission to edit the slot is not permission to reword the author. |
| `assign` | Eligibility (including consent and freshness), source class and event date; the target date for a fixed service | Failed admission always holds. Even with a positive flag, private or unknown material and undated dispatches are held. A current forecast, schedule or almanac keeps its own seat without a message clock. An eligible dated dispatch follows `place`. |
| `place` | One already eligible pitch, its relationship to the circle, the actual vacancies, and independent support for a second feature | A circle or related outside report takes an open lead before a second. With the lead occupied, the second requires **both** a vacancy and support; otherwise the report stays a brief in its own column. Ordinary wire stays in the digest for **every** combination, even with both features empty. |
| `digest` | A count of distinct, eligible digest items, not the number of paragraphs | Zero through two is short; three, four and five fit; six **plus any natural number** is excess. Short is a finding, not an instruction to invent or duplicate an item. |
| `review` | One observation from the actual page and its sources | A deed claim without a source for **both actor and act** is flagged. So are a cleared, required companion photo missing from its own item; an applicable notice named only inside a fold; one main section inside another; and circle news without a visible indication of its origin. The laws also cover the corresponding clean cases. |
| `weight` | A ceiling on distinct style findings; each category is counted at most once per edition | Missing companion, fold-only notice and unplaced news each cost one. Unsupported credit and broken section structure each cost `ceiling + 1`; with twelve style categories either costs thirteen. `NoFinding` costs zero. The ranking is **not** an unconditional claim about a list with repeated faults. |

For example, a wire note does not become the second feature because the repair
column is empty. If the library's own notice is in a closed fold, naming it in
the fold's **visible summary** counts; printing its full text only inside does
not. Nor is “the hinge was replaced” together with “the volunteer was there”
evidence that the volunteer replaced it.

## Replay and challenge

From this directory, using the installed `b2r` 0.6.0 and its pinned Bend and
AnTT tools, run:

```sh
scratch=$(mktemp -d)
b2r --structural --read-back --require-core --laws-module \
  --kernel kernel.bend --laws LAWS.bend --proof PROOF.bend \
  --crate-name editorial --out "$scratch/crate"
b2r verify kernel.bend --proof antt --require-core --release \
  --crate-name editorial --mutations mutants
```

The first command checks [the Bend proofs](PROOF.bend) at [the source
laws](LAWS.bend) and requires core read-back. The second independently checks the
translated laws. The [three mutations](mutants/mutations.json) must refute their
named witnesses: let a general grant override a lock, reject a five-item digest,
or charge one style point for a broken section when the ceiling is twelve. A
compiler error is not a refutation.

## What still needs a keeper

- Check freshness and consent to publish before setting `eligible`. The
  [shipping kernel](../../press_kernel.bend) also gates on those inputs;
  neither kernel establishes that the flags are true in the world. Verify fixed
  services against the target date. Check the scope of the rewrite grant and the
  original words. Verify that the program applying an `AppendOnly` instruction
  really leaves the old entries untouched.
- Establish the order of competing pitches, local relevance and independent
  support; count the distinct stories. The kernel neither ranks candidates
  against each other nor measures whether the prose itself is padded.
- Match the cited record to the actor **and the particular deed**. Check the
  photo permission and identity, the official notice inventory, the closed
  page including visible summaries, section boundaries and visible source cues.
  `NoFinding` for a photo that was not due is **not** permission to print it.
- Check that every relevant item was inspected and that the supplied style
  ceiling really bounds the deduplicated findings. A result about these typed
  inputs does not establish the facts, the quality of the page, permission to
  send it, or delivery.
