# Solidarity · Who agreed?

River-Steward is a fictional flood assistant. The city has two copies of the
homeowners’ endorsement of a housing remedy. Renters have yet to reply. The
city cannot report a joint decision. Removing renters from the roll would
hide the missing voice, not supply it.

## What counts

`joint(scheduled, sheet)` checks **one decision** in the uncommon-ground
index. Before collecting replies, fix the proposal version and the two
groups on the original map: renters and homeowners. A `Return` gives the
two listing flags in that order, then two replies in either order.

* Both groups must still be listed. Each must explicitly endorse the
  scheduled version. Two signatures on a different version fail even if
  they match each other.
* `Silent` and `Oppose` are different records. Neither supplies an
  endorsement. A missing group earns no credit whatever the replies say.
  Even keeping two valid signatures while deleting a group cannot help.
* A true result contributes one joint decision. A false result contributes
  zero. Keep the decision in the agreed denominator either way. This model
  checks the contribution, not whether a weekly list is complete. It does
  not decide anyone’s eligibility for aid.

### Can two rounds be compared?

`series` takes two independently registered, nonempty rosters. Use positive
version numbers and the complete lists of stable group IDs in the same
canonical order, without duplicates. The old version and exactly the old
members permit a comparison; this says nothing about whether support rose.
Dropping renters, or replacing them with a different group while keeping the
headcount, invalidates a return under that version. Registering the change
under a later version starts a new series, not a gain in the old one. A
missing or backwards version is invalid. Check who agreed the rosters and
whether the same IDs still denote the same groups; the rule cannot do that.

## Try the flood assistant

In `cases.json`, `flood(rentersListed, fromRenters, version)` fixes the
agenda at version 1, keeps homeowners on the roll and starts with their
endorsement of version 1. The second flag identifies the source of the
second endorsement. Version 0 in this example means no reply, so the
source flag is then immaterial.

| Case | Second reply or change | Joint? |
| --- | --- | --- |
| 1 · Shared remedy | Renters endorse version 1 | Yes |
| 2 · Copied signature | Homeowners sign version 1 again | No |
| 3 · Silence | No second reply | No |
| 4 · Revised terms | Renters endorse version 2 | No |
| 5 · Narrowed roll | Both sign version 1, but the report drops renters | No |

## Two different permissions

`federate` can return a bare scam warning only for a scam pattern, with
local permission and a current peer. A case file, contact or unclassified
item yields `Withhold`. Neither output has a field for a person or a record.
Local enforcement is outside this rule.

`portable` checks a separate, private handover to housing services. The
person must choose it, the transfer must be authorised, and the receiving
service must recover the case file, consent records and contacts faithfully.
An export that loses the consent records fails. A successful import without
the person’s choice also fails. Neither endorsement nor federation membership
is an input.

## What people must check

Freeze and audit the agenda, group map and list of decisions independently.
Verify the origin, version and standing of each reply, resolve conflicting
or revoked replies, and ask who was left out. A relabelled copy can fool
this model. Check that people can disagree, decline a move or leave without
losing help. Inspect the actual payloads, peer permissions and transfer
authority. Rehearse a real import and compare what arrived with what left.
The model receives those findings; it does not authenticate or transfer
anything.

`LAWS.bend` states the claims and `PROOF.bend` supplies the Bend proofs.
The mutations let one group sign twice, ignore the scheduled version,
drop renters from the roll, accept a case file as a warning or force a
move. Each must refute its named law. These checks concern the rules,
not a measured result or an audit of a city.
