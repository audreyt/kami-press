import Base

type Voice is Data:
  Absent{}
  Endorsed{}
  Dissented{}
  Declined{}
  Abstained{}
  Unclassified{}

type Note is Data:
  Note{voice: Voice, language: Bool, source: Bool}

type Reading is Data:
  Filed{note: Note}
  Challenged{prior: Note}
  Corrected{prior: Note, replacement: Note}

type Seat is Data:
  Seat{slot: Nat, reading: Reading}

def backed(note: Note) -> Bool:
  match note:
    case Note{Endorsed{}, language, source}:
      Bool.and(language, source)
    case _:
      False{}

def counts(reading: Reading) -> Bool:
  match reading:
    case Filed{note}:
      backed(note)
    case Challenged{_}:
      False{}
    case Corrected{_, replacement}:
      backed(replacement)

def same(a: Nat, b: Nat) -> Bool:
  match a:
    case 0n:
      match b:
        case 0n: True{}
        case 1n+_: False{}
    case 1n+p:
      match b:
        case 0n: False{}
        case 1n+q: same(p, q)

# The frozen roll has slots size-1 down to 0. Inspect an actual slot,
# not just a tally: two copies of one reply cannot fill two seats.
def covered(+size: Nat, rows: List<&2, Seat>) -> Bool:
  match size:
    case 0n:
      match rows:
        case Nil{}: True{}
        case Con{_, _}: False{}
    case 1n+next:
      match rows:
        case Nil{}: False{}
        case Con{Seat{slot, reading}, rest}:
          Bool.and(counts(reading), Bool.and(same(slot, next), covered(next, rest)))

def claim(agreed: Bool, size: Nat, rows: List<&2, Seat>) -> Bool:
  match agreed:
    case False{}: False{}
    case True{}:
      match size:
        case 0n: False{}
        case 1n+n: covered(1n+n, rows)

# Scalar fixture for the public flood-assistance example. The other seat
# has a documented yes; these codes describe the renter seat (see README).
def renter(code: Nat, language: Bool, source: Bool) -> Reading:
  match code:
    case 0n: Filed{Note{Absent{}, language, source}}
    case 1n: Filed{Note{Endorsed{}, language, source}}
    case 2n: Filed{Note{Dissented{}, language, source}}
    case 3n: Filed{Note{Declined{}, language, source}}
    case 4n: Filed{Note{Abstained{}, language, source}}
    case 5n: Challenged{Note{Endorsed{}, language, source}}
    case 6n: Corrected{Note{Endorsed{}, True{}, True{}}, Note{Dissented{}, language, source}}
    case 7n: Corrected{Note{Dissented{}, True{}, True{}}, Note{Endorsed{}, language, source}}
    case _: Filed{Note{Unclassified{}, language, source}}

def flood(code: Nat, language: Bool, source: Bool) -> Bool:
  claim(True{}, 2n, [Seat{1n, Filed{Note{Endorsed{}, True{}, True{}}}}, Seat{0n, renter(code, language, source)}])
