import Base

# Completed weeks, measured from the original start of this mandate.
def act(weeks: Nat, relief: Bool, within_cap: Bool) -> Bool:
  Bool.and(relief, Bool.and(within_cap, Nat.is_lt(weeks, 6n)))

type Docket is Data:
  Docket{earlier: Nat, late_appeal: Bool}

type Receipt is Data:
  Receipt{slot: Nat, handed: Bool, resolved: Bool}

# The independent docket numbers duties from zero. Read newest first.
def reconcile(+due: Nat, rows: List<&2, Receipt>) -> Bool:
  match due:
    case 0n:
      match rows:
        case Nil{}: True{}
        case Con{_, _}: False{}
    case 1n+slot:
      match rows:
        case Nil{}: False{}
        case Con{Receipt{seen, handed, resolved}, rest}:
          Bool.and(Bool.xor(handed, resolved),
            Bool.and(Nat.is_eq(seen, slot), reconcile(slot, rest)))

# A failed drill never changes act. Reject the whole proposed export.
def ready(histories: Bool, docket: Docket, rows: List<&2, Receipt>) -> Bool:
  match histories:
    case True{}: False{}
    case False{}:
      match docket:
        case Docket{earlier, False{}}: reconcile(earlier, rows)
        case Docket{earlier, True{}}: reconcile(1n+earlier, rows)

# One earlier duty was resolved. A last-minute appeal added slot 1.
def flood(slot: Nat, handed: Bool, resolved: Bool) -> Bool:
  ready(False{}, Docket{1n, True{}},
    [Receipt{slot, handed, resolved}, Receipt{0n, False{}, True{}}])
