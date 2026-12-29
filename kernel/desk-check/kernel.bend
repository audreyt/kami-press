import Base

# The desk check of a finished paper.
#
# A reader takes facts from the finished page and the source records. This
# kernel answers whether the paper may be released, or names what is wrong.
# It then decides which version goes out when the editor's tries are used up.
# It cannot tell good writing. It finds a log, and a few faults of fact.

type Sort is Data:
  Household{}
  Work{}
  Program{}
  Season{}

# who:     the family member the item is about, 0 when unknown
# clock:   the item opens with a clock time
# chars:   its length in characters
# sourced: the reader found it in the source records
type Item is Data:
  Item{who: Nat, kind: Sort, clock: Bool, chars: Nat, sourced: Bool}

# quoted: characters of official text inside quotation marks
# whole:  the rules require this text in full
# plain:  the paper says in its own words, before the quotation, what it means
type Notice is Data:
  Notice{quoted: Nat, whole: Bool, plain: Bool}

# told:   the story's length in characters, as printed
# source: characters of the household sources it rests on, 0 when the reader found none
# retold: the most times one day is named in it
# clocks: clock times told in it; a time told from another (three minutes later) counts as one
type Story is Data:
  Story{told: Nat, source: Nat, retold: Nat, clocks: Nat}

# What the paper says a person did, and what a record shows a person did.
# Spoke: commented or reviewed. Moved: pushed a branch without new work of one's own.
type Act is Data:
  Wrote{}
  Opened{}
  Merged{}
  Spoke{}
  Moved{}

# who: the family member, 0 when the record names no family member as its author
type Deed is Data:
  Deed{who: Nat, act: Act}

# A sentence of the paper that says who did something, with the deeds that the
# records cited beside it show.
type Telling is Data:
  Telling{who: Nat, act: Act, records: List<&2, Deed>}

# news:      fresh household material in the source records
# twice:     source records told in more than one place
# stray:     photographs that do not belong to the story they stand in
# miscredit: items that give the making of a thing to the wrong person
# relation:  words for a relation between persons that neither the family's
#            record nor the day's sources support
# stories:   the lead and the second story
# tellings:  what the paper says family members did
type Paper is Data:
  Paper{lead: Sort, news: Nat, items: List<&2, Item>, notices: List<&2, Notice>, twice: Nat, stray: Nat, miscredit: Nat, relation: Nat, stories: List<&2, Story>, tellings: List<&2, Telling>}

# stretch: how many times as long as its sources a story may be
# small:   a story no longer than this is never too long
# again:   how often one day may be named in a story
# times:   how many clock times a story may tell
type Limits is Data:
  Limits{programs: Nat, program_chars: Nat, chain: Nat, quote: Nat, twice: Nat, stretch: Nat, small: Nat, again: Nat, times: Nat}

type Reason is Data:
  ProgramLeads{}
  TooManyPrograms{}
  ProgramsTooLong{}
  ClockChain{}
  OverQuoted{}
  NoPlainSentence{}
  ToldTwice{}
  StrayPhoto{}
  Padded{}
  Unsourced{}
  Miscredit{}
  Misattributed{}
  Relation{}

type Verdict is Data:
  Release{}
  Refuse{reasons: List<&2, Reason>}

# ---------------------------------------------------------------------------
# Counting
# ---------------------------------------------------------------------------

def is_program(k: Sort) -> Bool:
  match k:
    case Household{}:
      False{}
    case Work{}:
      False{}
    case Program{}:
      True{}
    case Season{}:
      False{}

def when(b: Bool, n: Nat) -> Nat:
  match b:
    case True{}:
      n
    case False{}:
      0n

def programs(xs: List<&2, Item>) -> Nat:
  match xs:
    case Nil{}:
      0n
    case Con{Item{_, kind, _, _, _}, rest}:
      Nat.add(when(is_program(kind), 1n), programs(rest))

def program_chars(xs: List<&2, Item>) -> Nat:
  match xs:
    case Nil{}:
      0n
    case Con{Item{_, kind, _, chars, _}, rest}:
      Nat.add(when(is_program(kind), chars), program_chars(rest))

def bare(xs: List<&2, Item>) -> Nat:
  match xs:
    case Nil{}:
      0n
    case Con{Item{_, _, _, _, sourced}, rest}:
      Nat.add(when(Bool.not(sourced), 1n), bare(rest))

def choose(keep: Bool, old: Nat, new: Nat) -> Nat:
  match keep:
    case True{}:
      old
    case False{}:
      new

# Calendar labels use the masthead year, except for January in a
# December issue. If that guess is wrong, print the event's own year.
def implicit_year(+year: Nat, issue: Nat, month: Nat) -> Nat:
  choose(Bool.and(Nat.is_eq(1n, month), Nat.is_eq(12n, issue)), 1n+year, year)

def print_year(inferred: Nat, event: Nat) -> Bool:
  Bool.not(Nat.is_eq(inferred, event))

def longer(+a: Nat, +b: Nat) -> Nat:
  choose(Nat.is_lt(a, b), b, a)

# The longest run of items that each open with a clock time. `now` is the
# run being counted and `best` the longest one before it.
def chain(xs: List<&2, Item>, +now: Nat, +best: Nat) -> Nat:
  match xs:
    case Nil{}:
      longer(now, best)
    case Con{Item{_, _, clock, _, _}, rest}:
      match clock:
        case True{}:
          chain(rest, 1n+now, best)
        case False{}:
          chain(rest, 0n, longer(now, best))

# ---------------------------------------------------------------------------
# The rules
# ---------------------------------------------------------------------------

def over(limit: Nat, n: Nat) -> Bool:
  Nat.is_lt(limit, n)

# A change to a program does not lead while the family has news.
def leads_wrongly(lead: Sort, news: Nat) -> Bool:
  Bool.and(is_program(lead), over(0n, news))

# Official text is quoted briefly, except where the rules require it whole.
def overquoted(limit: Nat, n: Notice) -> Bool:
  match n:
    case Notice{quoted, whole, _}:
      Bool.and(Bool.not(whole), over(limit, quoted))

# Text printed whole needs the paper's own sentence before it.
def unexplained(n: Notice) -> Bool:
  match n:
    case Notice{_, whole, plain}:
      Bool.and(whole, Bool.not(plain))

def any_overquoted(+limit: Nat, ns: List<&2, Notice>) -> Bool:
  match ns:
    case Nil{}:
      False{}
    case Con{n, rest}:
      Bool.or(overquoted(limit, n), any_overquoted(limit, rest))

def any_unexplained(ns: List<&2, Notice>) -> Bool:
  match ns:
    case Nil{}:
      False{}
    case Con{n, rest}:
      Bool.or(unexplained(n), any_unexplained(rest))

# The room a story has: so many times its sources, and never less than a small story.
def room(stretch: Nat, small: Nat, source: Nat) -> Nat:
  longer(Nat.mul(stretch, source), small)

# A small story stays small: it does not outgrow its sources, and it names a day only so often.
def padded(stretch: Nat, small: Nat, again: Nat, s: Story) -> Bool:
  match s:
    case Story{told, +source, retold, _}:
      Bool.or(Bool.and(over(0n, source), over(room(stretch, small, source), told)), over(again, retold))

def any_padded(+stretch: Nat, +small: Nat, +again: Nat, ss: List<&2, Story>) -> Bool:
  match ss:
    case Nil{}:
      False{}
    case Con{s, rest}:
      Bool.or(padded(stretch, small, again, s), any_padded(stretch, small, again, rest))

# Whether a deed in a record bears out what the paper says was done. Writing is
# borne out only by writing and merging only by merging: whoever merges a change
# is not the one who wrote it. Whoever wrote a change may be said to have proposed it.
def fits(told: Act, shown: Act) -> Bool:
  match told:
    case Wrote{}:
      match shown:
        case Wrote{}:
          True{}
        case Opened{}:
          False{}
        case Merged{}:
          False{}
        case Spoke{}:
          False{}
        case Moved{}:
          False{}
    case Opened{}:
      match shown:
        case Wrote{}:
          True{}
        case Opened{}:
          True{}
        case Merged{}:
          False{}
        case Spoke{}:
          False{}
        case Moved{}:
          False{}
    case Merged{}:
      match shown:
        case Wrote{}:
          False{}
        case Opened{}:
          False{}
        case Merged{}:
          True{}
        case Spoke{}:
          False{}
        case Moved{}:
          False{}
    case Spoke{}:
      True{}
    case Moved{}:
      True{}

def same(a: Nat, b: Nat) -> Bool:
  match a:
    case 0n:
      match b:
        case 0n:
          True{}
        case 1n+_:
          False{}
    case 1n+p:
      match b:
        case 0n:
          False{}
        case 1n+q:
          same(p, q)

# A record bears out a deed only for its own author, and a record without an
# author bears out nothing.
def bears(who: Nat, told: Act, d: Deed) -> Bool:
  match d:
    case Deed{+by, shown}:
      Bool.and(over(0n, by), Bool.and(fits(told, shown), same(who, by)))

def borne(+who: Nat, +told: Act, ds: List<&2, Deed>) -> Bool:
  match ds:
    case Nil{}:
      False{}
    case Con{d, rest}:
      Bool.or(bears(who, told, d), borne(who, told, rest))

def is_writing(a: Act) -> Bool:
  match a:
    case Wrote{}:
      True{}
    case Opened{}:
      False{}
    case Merged{}:
      False{}
    case Spoke{}:
      False{}
    case Moved{}:
      False{}

def is_moving(a: Act) -> Bool:
  match a:
    case Wrote{}:
      False{}
    case Opened{}:
      False{}
    case Merged{}:
      False{}
    case Spoke{}:
      False{}
    case Moved{}:
      True{}

# A push that carried nothing the person wrote is no ground for telling of that
# person's writing: cited beside such a telling, it spoils it.
def spoils(who: Nat, told: Act, d: Deed) -> Bool:
  match d:
    case Deed{by, shown}:
      Bool.and(is_writing(told), Bool.and(is_moving(shown), same(who, by)))

def spoiled(+who: Nat, +told: Act, ds: List<&2, Deed>) -> Bool:
  match ds:
    case Nil{}:
      False{}
    case Con{d, rest}:
      Bool.or(spoils(who, told, d), spoiled(who, told, rest))

# A telling rests on its records when one of them bears it out and none spoils it.
def rests(+who: Nat, +told: Act, +ds: List<&2, Deed>) -> Bool:
  Bool.and(borne(who, told, ds), Bool.not(spoiled(who, told, ds)))

# Tellings that do not rest on the records cited beside them.
def unborne(ts: List<&2, Telling>) -> Nat:
  match ts:
    case Nil{}:
      0n
    case Con{Telling{who, told, records}, rest}:
      Nat.add(when(Bool.not(rests(who, told, records)), 1n), unborne(rest))

# A story that tells when each thing happened is a log inside a story.
def any_timed(+limit: Nat, ss: List<&2, Story>) -> Bool:
  match ss:
    case Nil{}:
      False{}
    case Con{Story{_, _, _, clocks}, rest}:
      Bool.or(over(limit, clocks), any_timed(limit, rest))

def note(found: Bool, r: Reason, rest: List<&2, Reason>) -> List<&2, Reason>:
  match found:
    case True{}:
      r <> rest
    case False{}:
      rest

def reasons(l: Limits, p: Paper) -> List<&2, Reason>:
  match l p:
    case Limits{most, longest, run, quote, repeats, stretch, small, again, times} Paper{lead, news, +items, +notices, twice, stray, miscredit, relation, +stories, tellings}:
      note(leads_wrongly(lead, news), ProgramLeads{}, note(over(most, programs(items)), TooManyPrograms{}, note(over(longest, program_chars(items)), ProgramsTooLong{}, note(Bool.or(over(run, chain(items, 0n, 0n)), any_timed(times, stories)), ClockChain{}, note(any_overquoted(quote, notices), OverQuoted{}, note(any_unexplained(notices), NoPlainSentence{}, note(over(repeats, twice), ToldTwice{}, note(over(0n, stray), StrayPhoto{}, note(any_padded(stretch, small, again, stories), Padded{}, note(over(0n, bare(items)), Unsourced{}, note(over(0n, miscredit), Miscredit{}, note(over(0n, unborne(tellings)), Misattributed{}, note(over(0n, relation), Relation{}, Nil{})))))))))))))

def verdict(rs: List<&2, Reason>) -> Verdict:
  match rs:
    case Nil{}:
      Release{}
    case Con{r, rest}:
      Refuse{r <> rest}

def judge(l: Limits, p: Paper) -> Verdict:
  verdict(reasons(l, p))

# ---------------------------------------------------------------------------
# Which version goes out
#
# The editor hands in versions one after another. `safe` says that a version
# passed every other gate of the press: privacy, facts, recipients, layout.
# This kernel never sends a version that is not safe, and never holds back
# a safe one for style alone. A version that is not safe could not be sent
# anyway, so it uses none of the editor's tries: the tries are for versions
# that could go out.
# ---------------------------------------------------------------------------

# A fault of fact weighs more than all nine faults of style together.
def grave(r: Reason) -> Bool:
  match r:
    case ProgramLeads{}:
      False{}
    case TooManyPrograms{}:
      False{}
    case ProgramsTooLong{}:
      False{}
    case ClockChain{}:
      False{}
    case OverQuoted{}:
      False{}
    case NoPlainSentence{}:
      False{}
    case ToldTwice{}:
      False{}
    case StrayPhoto{}:
      False{}
    case Padded{}:
      False{}
    case Unsourced{}:
      True{}
    case Miscredit{}:
      True{}
    case Misattributed{}:
      True{}
    case Relation{}:
      True{}

def weight(r: Reason) -> Nat:
  choose(grave(r), 10n, 1n)

def burden(rs: List<&2, Reason>) -> Nat:
  match rs:
    case Nil{}:
      0n
    case Con{r, rest}:
      Nat.add(weight(r), burden(rest))

type Try is Data:
  Try{safe: Bool, verdict: Verdict}

# nth:    which version, counted from 0
# marked: it goes out with its faults named to the owner
type Outcome is Data:
  Sent{nth: Nat, marked: Bool}
  Held{}

# The version kept so far stays only while it is lighter than the new one.
# On a tie the later version goes out: it has been through more review.
def keeps(held: Bool, kept: Nat, new: Nat) -> Bool:
  Bool.and(held, Nat.is_lt(kept, new))

def finish(held: Bool, at: Nat) -> Outcome:
  match held:
    case True{}:
      Sent{at, True{}}
    case False{}:
      Held{}

# left: new tries the editor still has. held, at, kept: whether a safe
# version is kept, which one, and how heavy its faults are.
def go(ts: List<&2, Try>, left: Nat, +held: Bool, +at: Nat, +kept: Nat, +nth: Nat) -> Outcome:
  match ts:
    case Nil{}:
      finish(held, at)
    case Con{Try{safe, v}, rest}:
      match safe:
        case False{}:
          go(rest, left, held, at, kept, 1n+nth)
        case True{}:
          match v:
            case Release{}:
              Sent{nth, False{}}
            case Refuse{+rs}:
              match left:
                case 0n:
                  finish(True{}, choose(keeps(held, kept, burden(rs)), at, nth))
                case 1n+less:
                  go(rest, less, True{}, choose(keeps(held, kept, burden(rs)), at, nth), choose(keeps(held, kept, burden(rs)), kept, burden(rs)), 1n+nth)

def settle(ts: List<&2, Try>, tries: Nat) -> Outcome:
  go(ts, tries, False{}, 0n, 0n, 0n)

def papers(o: Outcome) -> Nat:
  match o:
    case Sent{_, _}:
      1n
    case Held{}:
      0n
