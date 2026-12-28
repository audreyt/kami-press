# Pack 2 — Who can keep the promise?

A fictional flood office promises a livelihood decision within 48 hours. Its
assistant can check the terms of one obligation. It cannot decide whether a
claimant deserves relief. A `false` action decision holds **the automation**;
the office still owes the person an answer.

## Public rules

| Call | What it decides |
| --- | --- |
| `ready(named, authority, need, funds)` | One person is answerable, has the powers this duty needs, and has at least `need` resource units available. A name without power, or power without resources, is not enough. |
| `answered(adopted, reason, remedy)` | The Assembly recommendation was put into practice **or** the team published a reasoned deviation and offered an alternative remedy. An explanation alone does not qualify. This answers a recommendation; it neither grants a power nor fulfils a livelihood promise. |
| `kept(delivered, age, due, named, authority, need, funds)` | For this one obligation, count only delivery on the published terms by an owner who passes `ready`, at `age <= due`. A promise to deliver is not delivery. |
| `narrow(prior, capable)` | For the **same operation**, intersect the scope already in force with what the changed model can do. Carry the result into the next change. An upgrade cannot restore a permission lost on an earlier change; a new grant needs a separate human decision. |
| `mayAct(brake, age, due, prior, capable, named, authority, need, funds)` | An outstanding case may proceed automatically only with the brake off, the operation still in scope, the owner ready and `age < due`. At the deadline a recorded delivery can count, but an undecided case must go to a person; the clock never grants a last-minute exception. |
| `step(policy, reverse, remaining)` | An emergency record holds both the previous procedure bit and its temporary replacement. Reversal now **or** zero ticks left restores `Stable{prior}`. Otherwise the exception stays temporary. Feed the returned state forward: clearing the brake or resetting the timer cannot reintroduce a reversed rule. |

The procedure bit selects whether a provisional relief route is enabled.
Restoring it does not claw back a payment, settle a claim or override `mayAct`.
Age and deadline use the same clock. Resource numbers count **one** agreed unit;
money, caseworker hours and legal authority are not interchangeable.

## Flood-assistant scenarios

`cases.json` contains scalar calls, in this order. The numbers are teaching
values, not recommended deadlines or budgets.

| Cases | Scenario and expected result |
| --- | --- |
| 1–4 | **Staff the relief desk.** Three units required and three available: ready. One unit short, no matching authority, or no named owner: not ready. |
| 5–8 | **Accept alternative residence evidence.** Integration answers the recommendation. A reasoned public deviation with a substitute does too; just the reason or just the substitute does not. |
| 9–12 | **Audit the 48-hour promise.** A funded delivery at hour 48 counts. Delivery at 49, a plan at 47 without delivery, and a reported delivery without adequate resources do not. |
| 13–16 | **Decide a pending relief case.** At hour 47 the authorised and funded route may act. Remove one resource unit, pull the brake, or reach hour 48 with the case outstanding: hold. |
| 17–18 | **Upgrade the assistant.** Newly possible fraud screening was never in the relief mandate: hold. A previously granted operation the replacement model can no longer perform also waits. |

`LAWS.bend` also tests **reverse a suspended waiver**: the district had its
provisional route enabled before an emergency rule switched it off. Reversing
that rule must switch the route back **on**. “Always switch off” looks like a
brake but loses the prior decision. The two named mutations test that mistake
and the mistake of counting one unavailable resource unit as funded.

## Replay and limits

With the pinned Bend compiler and an existing b2r 0.6.0 / AnTT installation,
run from this directory:

```sh
tmp=$(mktemp -d)
b2r --structural --read-back --require-core --laws-module \
  --kernel kernel.bend --laws LAWS.bend --proof PROOF.bend \
  --crate-name responsibility --out "$tmp/crate"
b2r verify kernel.bend --proof antt --require-core --release \
  --crate-name responsibility --mutations mutants
```

The first command checks the Bend proofs and reads the translation back. The
second proves the translated laws independently and requires refutations of
the named changed rules. Add `--compare native,wasm,rust` to the second command
to execute the scalar cases on those three targets.

People must inspect the public ledger and the underlying records: is the
owner answerable, can they use the budget and pull the brake, are those funds
actually available, was the promised work delivered, is the alternative
remedy usable, and did a person take over? The model has no clock, ledger,
caseworker or payment connection. The host must supply truthful inputs,
persist reversals, and test the handoff and rollback in practice.

This is a reference rule for [Responsibility](https://civic.ai/2/), not a
measurement of [promise fidelity](https://civic.ai/measures/#promise-fidelity).
That measure needs the material obligations of a real deployment, including
the ones it missed. Passing these laws is not [operating evidence](https://civic.ai/3/).
