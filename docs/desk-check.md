# The desk check: a paper is edited, not logged

A press that collects sources well and gates them well can still print a log. Every source is
true, every item is sourced, every gate is green, and the reader gets twelve entries that each
begin with a weekday and a clock time. Nothing in the pipeline was wrong. Nobody edited.

This page describes the failure, why a pipeline produces it, and a small check that catches it.
The examples are invented, from the Elm Street Gazette of this repository.

## What the failure looks like

One evening's first draft:

> **Dana · sign-up form fixed** Tuesday at 13:10, Dana merged a fix to the seed-swap sign-up form…
> **Dana · search box widened** Tuesday at 13:25, Dana changed the search box of the catalogue…
> **Dana · test runner updated** Tuesday at 14:40, Dana updated the tool that tests the site…
> *(seven more of the same length)*
> **Oskar · greenhouse door** Tuesday at 09:15, Oskar said the door still does not shut…
> **Mira · first loaf** Tuesday at 16:30, Mira sent a photograph of a loaf…

The lead was also one of Dana's changes. The greenhouse door, which the whole street had been
talking about for three days, and a child's first loaf of bread stood among the changes as if they
weighed the same.

The same evening, edited: the door leads, because it is what the street is living with and this
is its third day. One of Dana's changes carries the second story, the one a neighbour could
retell in a sentence. Three more get a line each under one heading. Six are left out. The loaf
keeps its photograph and comes first among the short items. No item opens with a clock time; the
one time that is printed is there because the story turns on it.

## Why a pipeline writes this way

- **The source record is a list of times and events.** A list invites a list. The writer walks it.
- **The instructions ask for completeness.** "One item per source", "state when, who and what".
  Each rule is reasonable. Together they describe a log.
- **The checks reward presence.** Floors on length and on the number of quotations, a check that
  every source is used. None asks whether anything was chosen.
- **The writer never says what the paper is about.** It goes from sources to sentences.

## What to change

1. **Plan before writing.** Before any section the writer answers, in the manifest: what is
   today's paper about, who will care about each thing kept, what gets room, what is left out
   and why. A writer that cannot answer the first question is not ready.
2. **Let leaving out be a decision on record.** Excluded sources are listed with a reason. Then
   "every source is accounted for" no longer means "every source is printed".
3. **Give times only where the story needs them.** The source keeps its time for the gates. The
   reader is told a time when it matters.
4. **Carry the sources of a continuing story.** When today's piece rests on what an earlier issue
   printed, hand the writer those earlier records with their original ids, marked as carried:
   never fresh, and good only beside a fresh source of the same story. Otherwise a rule that
   every fact needs a current source makes follow-ups impossible, and the writer leads with
   something lesser.

5. **Let a small story be small.** Length follows the sources. A message of two sentences is a
   short item, or a lead of a few sentences when nothing fuller is fresh. It is never filled to a
   paragraph count with a second telling, a reflection or advice.
6. **Take words for relations from the circle's own record.** Keep a few plain lines that say who
   is related to whom, give the writer those lines, and let the check read the same ones.

## Two faults that passed every gate

The first page a model wrote under these instructions was no log. It still printed two things
that no gate caught.

**A relation nobody had recorded.** A headline called Dana and Oskar "the brother-and-sister
team". The circle's own record lists them as neighbours at numbers 12 and 14 and says nothing
more. A paper for a small circle must not guess how its readers are related. A word for kinship
or friendship is printed only where the circle's record supports it for exactly those two people,
or where a source of the day uses it. Where the record is silent, the word stays out.

**A lead made of one short message.** Mira had written two sentences: lunch with the Hallorans on
Friday, the reading group on Sunday. The page gave it four paragraphs. It quoted the message,
retold both dates, retold them again on the way to a third fact, and ended with the forecast and
advice about coats. It also called the Hallorans "old friends", which Mira had not. The same
message at its size is three sentences. Three things had pushed the writer: the plan gave the
lead to that message, the manual asked a lead for four paragraphs, and a gate set a minimum
length. Check your own floors against your smallest true story before you blame the writer.

**Another person's work.** A third page said that Dana had fixed the way the catalogue cuts long
titles. Dana had pushed a branch that morning. The push carried sixty commits, because the
branch had been brought up to date with the project it came from, and the fix was one of them,
written two months earlier by somebody else. The record of the push held every commit message
and no author, so neither the writer nor any check could know. Record who wrote each commit and
when. Show the writer only what the pusher wrote since the last issue; the rest is one line, that
the branch caught up, and never a deed. Then check the verb against the record: wrote, proposed,
merged and commented are four different things, and whoever merges a change did not write it.

**A timetable inside a story.** A fourth page opened no item with a clock time, and its lead was
still a log: who wrote at 6:13, who answered at 8:08, who followed a minute later, eight times in
one story. When a message arrived is not news. The lead has a question: what was open, and how did
it close? Two people left the house that morning, and by noon both had said they were well. Count
the clock times inside a story as well as at the head of an item, and leave alone a time that is
the news itself, such as when something begins.

**Findings that wait.** On one night three drafts in a row failed a layout check. Each time the
desk check saw the same two faults in the draft and said nothing, because it ran only after every
other check had passed. A headline too wide for a phone waited in the same way behind a missing
joke. The editor heard of both in the fourth round. Run every check on every draft and give the
editor all the findings in one message. A check waits for another only when it cannot run without
it (a browser needs the built page), and the loop says which those are. A draft that another check
refuses could not be sent, so it uses none of the desk check's tries: the tries are for drafts that
could go out. When the rounds run out, judge the page that goes out once more and tell the owner
what is still wrong with it; when no draft could be sent, say what the last one still lacked.

## The check

`kernel/desk-check/` holds a small Bend kernel with its laws and proofs.

- The **reader** (`engine/desk_check.ts`) takes facts from the finished page and the frozen
  evidence. It uses no model, and the model that wrote the paper reports nothing. It finds what
  kind of story leads, how many items are changes to programs and how long they are, the longest
  run of items that open with a clock time, whether official text stands behind a sentence of the
  paper's own, whether a source is told in more than one place, whether a picture stands in its own
  story, whether an item has a source, whether the maker whom the record names is the one credited,
  how long the lead and the second story run against the household sources they rest on, how often
  one day is named in them, whether a word for a relation has the circle's record or a source
  behind it, and what each sentence says a member did, beside what the cited records show.
- `judge(limits, paper)` answers release, or refuse with reasons.
- `settle(versions, tries)` says which version goes out. A released version goes at once. A
  refused one returns to the writer with its reasons, a fixed number of times. After that the
  lightest refused version that passed every other gate goes out, marked for the editor. A fault
  of fact outweighs every fault of style together.

The laws state both directions: a log is refused, the edited paper is released, and a quiet day
with no news at all passes for any limits. They also state that a rule about style never costs
the readers their paper: once one version has passed the other gates, exactly one paper goes
out. Privacy, consent and delivery stay with the gates that own them; this kernel never sends a
version that failed one.

## Using it

`compose` runs the check and prints it beside the gates, so the writer hears of everything at once:

```json
{ "ok": false, "mayShip": true, "failures": [],
  "desk_check": {
    "went": "returned",
    "lines": ["8 short items are changes to programs, and at most 5 may be. Join them, or leave some out."],
    "goesOut": "…/desk/versions/1.html" } }
```

| `went` | What happened | Exit code |
| --- | --- | --- |
| `advice` | Another gate refuses this page, so it could not be sent. Its desk lines come along, and no try is used | 1 |
| `returned` | It could be sent, the desk check refuses it and a try is left | 1 |
| `stands` | It goes out: released, or the tries are used up and `lines` names the faults for the keeper | 0 |
| `earlier` | The tries are used up, and an earlier version has lighter faults: `goesOut` names it | 0 |

A page handed in after that opens a new round. `verify` prints the lines as `DESK …` and does not
change its verdict for them. `stage` writes them into the receipt.

What the reader needs from you, all of it optional:

- In a note's front matter, `act: wrote | opened | merged | spoke | moved` for a record of kind
  `activity`. Without it the reader does not judge who did what, and does not guess.
- In `press.json`, `circle.relations`: `[{ "members": ["mele", "dev"], "words": ["siblings"] }]`.
  Without it the reader does not judge words for relations. With an empty list, every such word
  needs a source of the day.
- In `press.json`, `desk_check.limits` and `desk_check.tries`.
- On a picture that you place by hand, `data-media-of="<source_id>"`.

The reader knows English and Mandarin, and it reads by form. It takes the nearest name before a
verb for the one who acted, and it can misread a correct sentence. The price is one more round.

**Limits are yours.** `papers.bend` and `engine/desk_check.ts` carry example numbers; the English ones
are about three times the Mandarin ones. Measure your own issues, take each
limit from several issues that your readers liked, and never from one issue alone. Expect to find
that some issues you sent were logs.

**What it cannot do.** It finds dull repetition and a few faults of fact. It cannot tell good
writing, and a writer can satisfy every number with a paper nobody wants to read. That is why a
refusal goes back to the writer with reasons and does not decide alone.

**Check the laws themselves.** Change the kernel at one place at a time (and to or, true to false,
less to less-or-equal, a number by one) and see that a named law refuses each change. The first
run here left five changes standing, each in a word that only the laws used. Pin those too.
