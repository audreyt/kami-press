# Delivery accounting

Which issue number should the ledger keep after a send attempt? `account`
returns `Hold` or `Advance`. It returns `Advance` only for a timed receipt, a
matching platform record **and** a separate confirmation from the intended
endpoint. `Hold` means reconcile the evidence for this issue; it does not
mean the send failed. Neither result requests a send or a resend.

This is a reference kernel, not a transport or a change to the CLI.

## Mapping the three source law families

| Source laws | Public rule | Adapter premise |
| --- | --- | --- |
| `payload_*` | Start at `EmptyBatch`. One positive observation makes `SentBatch`; another preserves it. Any other observation makes `BrokenBatch` permanent. An empty or broken batch is not complete. | Feed **every** payload outcome of this attempt to `observe`, not just the successes. Only an explicit sent outcome is positive. This says nothing about receipt at an endpoint. |
| `platform_*` | `exceptionalAttempt` recognizes a reported partial failure only if the call failed, sending preceded the error, and the attempt was identified. An authoritative handler suffices under those three conditions. Other reporters need a diagnostic **beginning** with the claim-loss marker and a complete payload batch. A suffix is allowed; an embedded marker is not. | Map only the documented handler and failure status to their constructors. Tokenize the adapter's exact diagnostic marker as `ClaimLoss` without discarding leading text. An unrecognized status or `UnknownAfterSend` cannot establish this exception. A negative answer is not evidence of non-delivery. |
| `delivery_*` | A receipt needs a recorded send time and a nonzero message key. The mirror must be the right kind, belong to the current conversation lineage and bind to the attempt. The scoped content row's stamp must match the message key; at least one recipient row must join to **that content row**, not merely exist. | Preserve both joins separately: receipt message key ↔ content stamp; content key ↔ recipient row's content key. `Untimed` is a missing or invalid send time. Zero is a missing or invalid key and never matches, even against zero. |

**Additional public requirement:** the four source records (receipt, mirror,
content, fanout) are not endpoint evidence. `EndpointAck` must carry the
same message key and be bound to the exact edition and intended audience.
`exceptionalAttempt` is deliberately not an input to `account`: recovering
from a bookkeeping error cannot manufacture any of these records.

In the public [delivery schema](https://github.com/audreyt/kami-press/blob/ebeb7c6d5965148083943614f3c4c058ff2808a3/schemas/delivery.schema.json),
`send_receipt` corresponds to the receipt, `platform_record` to the mirror
plus joined transport records, and `endpoint_confirm` to the independent
acknowledgment. These are semantic correspondences, not validation of those
strings. The [0.5.0 recorder](https://github.com/audreyt/kami-press/blob/ebeb7c6d5965148083943614f3c4c058ff2808a3/engine/workspace.ts)
requires all three non-blank references for the same attempt before marking
it proven, even if an older configuration asks for a receipt alone. Missing
evidence means reconcile the attempt, not resend. Neither the recorder nor
this model establishes that a supplied reference is authentic.

## A failure worth reproducing

Take a timed receipt for synthetic key `2`. Its current mirror names this
attempt, the grouped content row has stamp `2` and content key `3`, and
recipient rows join to `3`. With no endpoint confirmation the answer is
**`Hold`** (`fanout_is_not_endpoint`). Add a bound acknowledgment for `2` and
the answer changes to **`Advance`** (`delivery_complete`). An acknowledgment
for `3` still fails: `3` identifies content here, not the send. Conversely,
even the right acknowledgment cannot repair recipient rows joined to `4`
instead of `3` (`other_contents_fanout_held`).

The [mutations](mutants/mutations.json) remove each of the two independent
checks in turn: accepting a missing endpoint and counting another row's
recipients. Each names the closed law the changed rule must refute.

## What the keeper still checks

* Correlate records for the same attempt, edition bytes and destination.
  Keys are opaque natural numbers scoped to that comparison. The adapter
  must preserve equality without truncation, collisions or reusing keys
  from another namespace. A send time is not itself an endpoint receipt.
* Inspect the external records: which handler produced them, whether the
  mirror is current, which audience the transport row actually names and
  which endpoints actually acknowledged. A nonempty fanout is not coverage
  of a roster. Set the required endpoint coverage before classifying a bound
  acknowledgment. Acknowledgment does not prove anyone opened or read it.
* Keep approval to send, durable ledger updates, duplicate prevention and
  any decision to retry outside this kernel. It performs no I/O. The laws
  prove decisions on supplied values, not a live delivery, a deployed binary
  or an audited host adapter.

## Replay

From this directory, with b2r 0.6.0 and its pinned tools already installed:

```sh
tmp=$(mktemp -d)
b2r --structural --read-back --require-core --laws-module \
  --kernel kernel.bend --laws LAWS.bend --proof PROOF.bend \
  --crate-name delivery --out "$tmp/crate"
b2r verify kernel.bend --proof antt --require-core --release \
  --crate-name delivery --mutations mutants
```

The first command checks the source proofs as well as core read-back. The
second separately checks the translated laws and the named refutations.
