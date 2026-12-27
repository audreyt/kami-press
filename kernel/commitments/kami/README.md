# Inside the Kami: may this summary go in the flood bulletin?

A fictional flood assistant can read a confidential note. Another service
can send bulletins. A coordinator asks for a summary of the note. Even if
the claim checks out and both services have permission to do their jobs,
**the summary must stay private**. Neither grant lets the coordinator
change the audience.

This reference model returns decisions on supplied inputs. It reads no
notes, sends nothing and measures no deployment.

## What the rules promise

- **Evidence.** `revise` records the latest warrant for one claim. Testimony
  gives `Reported`, a sighting `Observed`, an independent check `Verified`,
  and a challenge `Disputed`. Start with `Unknown` when evidence is absent.
  `Repeat` preserves all five labels. A second model repeating a report
  cannot verify it. Only `Verified` supports an unqualified factual statement
  in this bulletin. The labels are categories, not a confidence scale.
- **Handover.** `licensed` requires a named owner, authority for this route,
  separate reader and sender grants and a per-turn trace. A pause or zero
  remaining contract ticks stops the whole route. `handover` also requires
  material cleared for this audience and a verified claim. Each `Summary`
  inherits the source decision, however many times it has been summarised.
  There is no declassification operation.
- **Dialogue.** In `respond`, a speaker proposes a term and a listener
  accepts or refuses it. A reply costs one turn. Acceptance changes the
  local term, not the mandate or prior dissent. Refusal keeps the term
  and records dissent. At zero turns nothing changes. For example, reject
  term 2, then accept term 3: the result still records disagreement and
  the speaker still lacks any authority withheld at the start. A turn
  budget bounds discussion; it does not promise consensus or convergence.

## Replay the fictional cases

`cases.json` calls `bulletin(private_source, paused, remaining)`. The claim
is verified, the owner and scope checks pass, both tools are authorised and
the route is traced. Each change below is relative to the first row.

| Scenario | Arguments | May send? |
| --- | --- | --- |
| Cleared river gauge update, last live tick | `false, false, 1` | Yes |
| Same reading from a confidential note | `true, false, 1` | No |
| Keeper pulls the brake | `false, true, 1` | No |
| Contract expires | `false, false, 0` | No |

`LAWS.bend` states the claims and `PROOF.bend` proves them. The three
edits in `mutants/mutations.json` try counting repetition as a check,
disclosing the note and erasing dissent. Each names the specific example
that must be refuted. A crash or missing proof does not count.

## What people still have to check

People must assess the evidence, decide who may challenge or resolve a
claim, and check that a summary really carries its source classification.
They must verify the owner's mandate and the audience, inspect who planned,
executed and checked each turn, supply an accurate clock and test the brake
at the actual tools. The model assumes one source and one current snapshot.
It cannot detect a hidden source, a fabricated trace or a stale grant.
The dissent bit records that someone objected, not who was heard or why.
No proof here establishes model honesty, legitimate representation or
successful flood relief.
