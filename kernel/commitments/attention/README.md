# Attention: who actually said yes?

The fictional flood assistant wants to put one sentence on its map: **“Every
group on the agreed roster endorsed this documentation proposal.”** `claim`
checks that sentence, not whether the proposal is good. A `false` result
holds the sentence. It does not deny emergency cash, silence a dissenter or
hold up immediate protective action.

## What counts

- Fix the roster **before** looking at replies. Supply agreement on that
  roster, its size and one labelled row per seat in descending order
  (`size − 1` through `0`). An unagreed or empty roster, a gap, duplicate,
  extra or out-of-order row cannot yield unanimity. Two copies of a
  homeowner's reply cannot stand in for a missing renter. If the remaining
  roster has seats and fails the check, no reply in front of it can override
  that result.
- A filed note distinguishes an explicit endorsement from absence, dissent,
  declining to participate, abstention and an unclassified response. Only
  endorsement can count. A documented objection is evidence of a voice
  heard, not a vote in favour. Keep those distinctions on the map; the
  Boolean is an answer to one question, not the map itself.
- `language` means the original is available alongside any needed, checked
  translation. `source` means the note can be traced to that seat's account
  of **this proposal** through a perspective receipt the contributor can use
  to inspect and correct it. Both are needed, including on a replacement.
- An open challenge gives the previous note no credit. A resolved correction
  keeps the prior and replacement distinct and uses only the replacement:
  a corrected “no” withdraws a former “yes”; a genuine, documented change of
  mind can count. Neither a prior receipt nor its language check transfers.

## Twelve calls to the flood assistant

`flood(code, language, source)` fixes an agreed two-seat roster. The homeowner
seat has a documented yes. The inputs describe the renter seat; on a
correction, the flags describe the replacement. The rows below are in
[`cases.json`](cases.json) order.

| Renter scenario | Code | Language | Source | All endorsed? |
|---|---:|---|---|---|
| Both explicitly endorse | 1 | yes | yes | yes |
| No renter reply | 0 | yes | yes | no |
| Renter objects to the proof requirement | 2 | yes | yes | no |
| Renter declines to take part | 3 | yes | yes | no |
| Renter takes part but abstains | 4 | yes | yes | no |
| Yes with only an unchecked translation | 1 | no | yes | no |
| Yes with no traceable source | 1 | yes | no | no |
| Renter challenges a recorded yes | 5 | yes | yes | no |
| Recorded yes corrected to dissent | 6 | yes | yes | no |
| Dissent corrected to a documented yes | 7 | yes | yes | yes |
| Replacement yes borrows the old receipt | 7 | yes | no | no |
| Unrecognised input | 8 | yes | yes | no |

## What to verify

[`LAWS.bend`](LAWS.bend) states the claims; [`PROOF.bend`](PROOF.bend)
discharges them. The [mutation checks](mutants/mutations.json) deliberately
credit documented dissent and reuse a superseded yes. Each must break its
named flood law, not merely make the code fail to compile.

From this directory, with b2r 0.6.0 and its pinned tools already installed:

```sh
b2r --structural --read-back --require-core --laws-module --kernel kernel.bend \
  --laws LAWS.bend --proof PROOF.bend --crate-name attention --out "$(mktemp -d)/crate"
b2r verify kernel.bend --proof antt --require-core --release --crate-name attention \
  --mutations mutants --compare native,wasm,rust
```

The premise most worth challenging is the roster itself: leave renters off
the agreed list and the kernel can truthfully report unanimity **on that list**
while missing the people most affected. People must check standing and missing
groups, the slot-to-group mapping, original words and translation, receipt
access, and whether the latest correction was actually heard and authorised.
The kernel stores no identities, authenticates no records and measures neither
the [representation gap](https://civic.ai/measures/#representation-gap) nor a
deployed system's performance. This is a reference rule for
[Attentiveness](https://civic.ai/1/), not operating evidence for
[Competence](https://civic.ai/3/).
