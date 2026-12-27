import Base

# The next step on a flood claim. There is no automatic refusal.
type Route is Data:
  Proceed{}
  Caseworker{}
  Bilingual{}

def route(uncertain: Bool, appeal: Bool) -> Route:
  match uncertain:
    case True{}: Bilingual{}
    case False{}:
      match appeal:
        case True{}: Caseworker{}
        case False{}: Proceed{}

def may_run(step: Route) -> Bool:
  match step:
    case Proceed{}: True{}
    case Caseworker{}: False{}
    case Bilingual{}: False{}

def automatic(uncertain: Bool, appeal: Bool) -> Bool:
  may_run(route(uncertain, appeal))

# One contested decision. A reply is evidence of contact, not a remedy.
type History is Data:
  History{decision: Bool, challenge: Bool, reply: Bool}

type Repair is Data:
  Repair{incident: Nat, remedy_for: Nat, regression_for: Nat}

def same(a: Nat, b: Nat) -> Bool:
  match a:
    case 0n:
      match b:
        case 0n: True{}
        case 1n+_: False{}
    case 1n+x:
      match b:
        case 0n: False{}
        case 1n+y: same(x, y)

# Zero is absent, even when every slot is zero.
def linked(+incident: Nat, remedy_for: Nat, regression_for: Nat) -> Bool:
  match incident:
    case 0n: False{}
    case 1n+n:
      Bool.and(same(1n+n, remedy_for), same(1n+n, regression_for))

def complete(history: History, repair: Repair) -> Bool:
  match history:
    case History{True{}, True{}, True{}}:
      match repair:
        case Repair{i, m, t}: linked(i, m, t)
    case _: False{}

# For the implicated rule, recording the test and passing it are separate.
def revision(history: History, repair: Repair, passed: Bool) -> Bool:
  Bool.and(passed, complete(history, repair))

# Independent records: the decision and appeal cite the original version;
# the proposed remedy and the regression result identify the tested candidate.
def version_pair(recorded: Nat, cited: Nat) -> Bool:
  match recorded:
    case 0n: False{}
    case 1n+n: same(1n+n, cited)

def bound_versions(applied: Nat, appealed: Nat, candidate: Nat, tested: Nat) -> Bool:
  Bool.and(version_pair(applied, appealed), version_pair(candidate, tested))

type Versions is Data:
  Versions{applied: Nat, appealed: Nat, candidate: Nat, tested: Nat}

def checked_revision(history: History, repair: Repair, passed: Bool, versions: Versions) -> Bool:
  match versions:
    case Versions{a, b, c, d}: Bool.and(bound_versions(a, b, c, d), revision(history, repair, passed))

# Evidence of reported improvement after loss and attempted repair.
type Feedback is Data:
  Feedback{closed: Bool, improved: Bool, accountable: Bool, independent: Bool}

def credit(response: Feedback) -> Bool:
  match response:
    case Feedback{_, improved, accountable, independent}:
      Bool.and(improved, Bool.and(accountable, independent))
