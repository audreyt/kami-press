# Pure decision kernel for one target issue's standing notes,
# section locks, and bank replacement guard.
#
# State of a night for ONE target issue:
#   notes     — standing notes (id, directive) in the order heard
#   withdrawn — ids withdrawn or replaced during the night (they stay out forever)
#   locks     — locked section ids
#   bank      — absent, or present with paper id and answered note ids
#
# Identities (note id, section id, paper id) are Nat handles assigned
# bijectively by the caller; directives are opaque Strings carried
# untouched in the order heard. No I/O, no clock, no prose reading:
# "answered" is supplied by the reader.

import Base

type Note is Data:
  Note{id: Nat, directive: String}

type MaybeString is Data:
  SNone{}
  SSome{val: String}

type RunKind is Data:
  Patch{}
  Redraft{}

type NatList is Data:
  NNil{}
  NCon{head: Nat, tail: NatList}

type NoteList is Data:
  MNil{}
  MCon{head: Note, tail: NoteList}

type Bank is Data:
  NoBank{}
  Banked{paper: Nat, answered: NatList}

type Brief is Data:
  Brief{notes: NoteList, locks: NatList}

type Night is Data:
  Night{notes: NoteList, withdrawn: NatList, locks: NatList, bank: Bank}

type NightEvent is Data:
  Heard{note: Note}
  Withdrawn{id: Nat}
  Replaced{old: Nat, by: Nat}
  Locked{section: Nat}
  Ran{
    kind: RunKind,
    paper: Nat,
    given: NatList,
    answered: NatList,
    keptLocks: Bool,
    gatesPassed: Bool
  }

type NightEventList is Data:
  ENil{}
  ECon{head: NightEvent, tail: NightEventList}

def Bool.disc(b: Bool) -> Type:
  match b:
    case True{}:
      Unit
    case False{}:
      Empty

def MaybeString.disc(m: MaybeString) -> Type:
  match m:
    case SNone{}:
      Empty
    case SSome{val}:
      Unit

def implies(a: Bool, b: Bool) -> Bool:
  Bool.or(Bool.not(a), b)

def hasNat(+xs: NatList, +x: Nat) -> Bool:
  match xs:
    case NNil{}:
      False{}
    case NCon{head, tail}:
      Bool.or(Nat.is_eq(head, x), hasNat(tail, x))

def hasNote(+notes: NoteList, +id: Nat) -> Bool:
  match notes:
    case MNil{}:
      False{}
    case MCon{head, tail}:
      match head:
        case Note{nid, directive}:
          Bool.or(Nat.is_eq(nid, id), hasNote(tail, id))

def lookup(+notes: NoteList, +id: Nat) -> MaybeString:
  match notes:
    case MNil{}:
      SNone{}
    case MCon{head, tail}:
      match head:
        case Note{nid, directive}:
          Bool.pick(MaybeString, Nat.is_eq(nid, id), SSome{directive}, lookup(tail, id))

def snocNote(+notes: NoteList, n: Note) -> NoteList:
  match notes:
    case MNil{}:
      MCon{n, MNil{}}
    case MCon{head, tail}:
      MCon{head, snocNote(tail, n)}

def removeNote(+notes: NoteList, +id: Nat) -> NoteList:
  match notes:
    case MNil{}:
      MNil{}
    case MCon{head, tail}:
      match head:
        case Note{nid, directive}:
          Bool.pick(NoteList, Nat.is_eq(nid, id),
            removeNote(tail, id),
            MCon{Note{nid, directive}, removeNote(tail, id)})

def addNat(+xs: NatList, +x: Nat) -> NatList:
  Bool.pick(NatList, hasNat(xs, x), xs, NCon{x, xs})

def uniqueNotes(+notes: NoteList) -> Bool:
  match notes:
    case MNil{}:
      True{}
    case MCon{head, tail}:
      match head:
        case Note{nid, directive}:
          Bool.and(Bool.not(hasNote(tail, nid)), uniqueNotes(tail))

# True iff `a` appears strictly before `b` in `notes`.
def comesBefore(+notes: NoteList, +a: Nat, +b: Nat) -> Bool:
  match notes:
    case MNil{}:
      False{}
    case MCon{head, tail}:
      match head:
        case Note{nid, directive}:
          Bool.pick(Bool, Nat.is_eq(nid, a),
            hasNote(tail, b),
            Bool.pick(Bool, Nat.is_eq(nid, b),
              False{},
              comesBefore(tail, a, b)))

# Replaced{old, by} takes effect only when both are standing, distinct, and `by` was heard after `old`.
def canReplaceNote(+notes: NoteList, +old: Nat, +by: Nat) -> Bool:
  Bool.and(Bool.not(Nat.is_eq(old, by)), comesBefore(notes, old, by))

def allIn(+need: NatList, +got: NatList) -> Bool:
  match need:
    case NNil{}:
      True{}
    case NCon{head, tail}:
      Bool.and(hasNat(got, head), allIn(tail, got))

def hasBank(b: Bank) -> Bool:
  match b:
    case NoBank{}:
      False{}
    case Banked{paper, answered}:
      True{}

def bankAnswers(b: Bank, +id: Nat) -> Bool:
  match b:
    case NoBank{}:
      False{}
    case Banked{paper, answered}:
      hasNat(answered, id)

# Every id in `prev` that is still a standing note in `notes` must be in `answered`.
def preservesIds(+prev: NatList, +notes: NoteList, +answered: NatList) -> Bool:
  match prev:
    case NNil{}:
      True{}
    case NCon{head, tail}:
      Bool.and(
        implies(hasNote(notes, head), hasNat(answered, head)),
        preservesIds(tail, notes, answered))

def preservesBankWord(+notes: NoteList, b: Bank, +answered: NatList) -> Bool:
  match b:
    case NoBank{}:
      True{}
    case Banked{paper, prev}:
      preservesIds(prev, notes, answered)

# Keep only ids the run actually answered that were either given to this run or
# already answered by the prior bank. A note heard while the run was under way
# (neither given nor previously answered) is never credited to this run.
def keepAnswered(+answered: NatList, +given: NatList, +prevBank: Bank) -> NatList:
  match answered:
    case NNil{}:
      NNil{}
    case NCon{head, tail}:
      Bool.pick(NatList,
        Bool.or(hasNat(given, head), bankAnswers(prevBank, head)),
        NCon{head, keepAnswered(tail, given, prevBank)},
        keepAnswered(tail, given, prevBank))

def canReplace(
  +notes: NoteList,
  +bank: Bank,
  +given: NatList,
  +answered: NatList,
  keptLocks: Bool,
  gatesPassed: Bool
) -> Bool:
  Bool.and(gatesPassed,
    Bool.and(keptLocks,
      Bool.and(allIn(given, answered),
        preservesBankWord(notes, bank, answered))))

def emptyNight() -> Night:
  Night{MNil{}, NNil{}, NNil{}, NoBank{}}

def brief(s: Night, kind: RunKind) -> Brief:
  match s:
    case Night{notes, withdrawn, locks, bank}:
      Brief{notes, locks}

def isDue(s: Night, +id: Nat) -> Bool:
  match s:
    case Night{notes, withdrawn, locks, bank}:
      Bool.and(hasNote(notes, id), Bool.not(bankAnswers(bank, id)))

def notRemoved(+es: NightEventList, +id: Nat) -> Bool:
  match es:
    case ENil{}:
      True{}
    case ECon{head, tail}:
      match head:
        case Heard{note}:
          notRemoved(tail, id)
        case Withdrawn{wid}:
          Bool.and(Bool.not(Nat.is_eq(wid, id)), notRemoved(tail, id))
        case Replaced{old, by}:
          Bool.and(Bool.not(Nat.is_eq(old, id)), notRemoved(tail, id))
        case Locked{sec}:
          notRemoved(tail, id)
        case Ran{kind, paper, given, answered, keptLocks, gatesPassed}:
          notRemoved(tail, id)

def step(+s: Night, +e: NightEvent) -> Night:
  match s:
    case Night{notes, withdrawn, locks, bank}:
      match e:
        case Heard{note}:
          match note:
            case Note{nid, directive}:
              Bool.pick(Night,
                Bool.or(hasNat(withdrawn, nid), hasNote(notes, nid)),
                Night{notes, withdrawn, locks, bank},
                Night{snocNote(notes, Note{nid, directive}), withdrawn, locks, bank})
        case Withdrawn{wid}:
          Night{removeNote(notes, wid), addNat(withdrawn, wid), locks, bank}
        case Replaced{old, by}:
          Bool.pick(Night,
            canReplaceNote(notes, old, by),
            Night{removeNote(notes, old), addNat(withdrawn, old), locks, bank},
            Night{notes, withdrawn, locks, bank})
        case Locked{sec}:
          Night{notes, withdrawn, addNat(locks, sec), bank}
        case Ran{kind, paper, given, answered, keptLocks, gatesPassed}:
          Bool.pick(Night,
            canReplace(notes, bank, given, answered, keptLocks, gatesPassed),
            Night{notes, withdrawn, locks, Banked{paper, keepAnswered(answered, given, bank)}},
            Night{notes, withdrawn, locks, bank})

def runTrace(+es: NightEventList, s: Night) -> Night:
  match es:
    case ENil{}:
      s
    case ECon{head, tail}:
      runTrace(tail, step(s, head))

# Scalar decision: the "replace" test agrees with canReplace on derived inputs.
def bankDecision(hadBank: Bool, gatesPassed: Bool, keptLocks: Bool, answeredGiven: Bool, keptPriorWord: Bool) -> String:
  Bool.pick(String,
    Bool.and(gatesPassed, Bool.and(keptLocks, Bool.and(answeredGiven, Bool.or(Bool.not(hadBank), keptPriorWord)))),
    "replace",
    "keep")

def bankReason(hadBank: Bool, gatesPassed: Bool, keptLocks: Bool, answeredGiven: Bool, keptPriorWord: Bool) -> String:
  Bool.pick(String, gatesPassed,
    Bool.pick(String, keptLocks,
      Bool.pick(String, answeredGiven,
        Bool.pick(String, Bool.or(Bool.not(hadBank), keptPriorWord), "", "dropped-standing-word"),
        "unanswered-note"),
      "locked-section-changed"),
    "gates-failed")
