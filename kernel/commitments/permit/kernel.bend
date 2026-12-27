import Base

# A clean check is local to one gate. A build cannot authorize itself.
type Check is Data:
  Clear{}
  BadMode{}
  NotClosed{}
  BadSchema{}
  BadScope{}
  BadDate{}
  BadNumber{}
  BadProcess{}
  MissingApprover{}
  MissingTime{}
  BadSource{}
  BadFlag{}

def manifest(mode: String, verdict: String, closed: Bool) -> Check:
  Bool.pick(Check, Bool.and(String.eq(mode, "production"), String.eq(verdict, "PASS")),
    Bool.pick(Check, closed, Clear{}, NotClosed{}), BadMode{})

# The remainder is rounded up, not truncated. It may reach 60.
type Age is Data:
  Age{nonfuture: Bool, hours: Nat, minutes: Nat}

def within(+hours: Nat, minutes: Nat, +limit: Nat) -> Bool:
  Bool.or(Nat.is_lt(hours, limit), Bool.and(Nat.is_eq(hours, limit), Nat.is_eq(minutes, 0n)))

def fresh(+stamp: String, age: Age) -> Bool:
  match age:
    case Age{valid, +h, +m}:
      Bool.and(valid, Bool.and(Nat.is_le(m, 60n),
        Bool.pick(Bool, String.eq(stamp, "build"),
          Bool.and(Nat.is_eq(h, 0n), Nat.is_le(m, 45n)),
          Bool.pick(Bool, String.eq(stamp, "cutoff"), within(h, m, 1n),
            Bool.and(String.eq(stamp, "approval"), within(h, m, 72n))))))

def exact(+expected: String, actual: String) -> Bool:
  Bool.and(Bool.not(String.is_empty(expected)), String.eq(actual, expected))

def dates(today: String, +target: String, item: String) -> Bool:
  Bool.and(exact(today, target), exact(target, item))

# Decode only literal false and true as Pinned and Unseen respectively.
type PinRule is Data:
  InvalidFlag{}
  Pinned{}
  Unseen{}

type Target is Data:
  Target{schemaIsOne: Bool, scope: String, sameDay: Bool, sameNumber: Bool, sameProcess: Bool}

type Evidence is Data:
  Evidence{approverPresent: Bool, timePresent: Bool, sourceValid: Bool, rule: PinRule}

def flag(rule: PinRule) -> Check:
  match rule:
    case InvalidFlag{}:
      BadFlag{}
    case Pinned{}:
      Clear{}
    case Unseen{}:
      Clear{}

def credentials(evidence: Evidence) -> Check:
  match evidence:
    case Evidence{by, at, source, rule}:
      Bool.pick(Check, by,
        Bool.pick(Check, at,
          Bool.pick(Check, source, flag(rule), BadSource{}), MissingTime{}),
        MissingApprover{})

def fields(target: Target, evidence: Evidence) -> Check:
  match target:
    case Target{schema, scope, day, number, process}:
      Bool.pick(Check, schema,
        Bool.pick(Check, String.eq(scope, "single-item-v1"),
          Bool.pick(Check, day,
            Bool.pick(Check, number,
              Bool.pick(Check, process, credentials(evidence), BadProcess{}),
              BadNumber{}),
            BadDate{}),
          BadScope{}),
        BadSchema{})

def operator(+name: String) -> Bool:
  Bool.or(String.eq(name, "keeper"), String.eq(name, "delegate"))

def accepts(rule: PinRule, pin: String, actual: String) -> Bool:
  match rule:
    case InvalidFlag{}:
      False{}
    case Pinned{}:
      exact(pin, actual)
    case Unseen{}:
      True{}

# Admission to a register is separate from approval of an item.
type Admission is Data:
  Malformed{}
  BadStandingCount{}
  Duplicate{}
  Append{}

def arm(terminated: Bool, standing: Nat, duplicate: Bool) -> Admission:
  Bool.pick(Admission, terminated,
    Bool.pick(Admission, Nat.is_eq(standing, 1n),
      Bool.pick(Admission, duplicate, Duplicate{}, Append{}), BadStandingCount{}),
    Malformed{})

def owner_clear(hold: Bool, link: Bool) -> Bool:
  Bool.not(Bool.or(hold, link))

type Support is Data:
  Support{verdict: String, expected: Nat, checked: Nat, unresolved: Nat}

type Inspection is Data:
  Inspection{verdict: String, expected: Nat, checked: Nat, conforms: Bool}

def covered(+expected: Nat, checked: Nat, settled: Bool) -> Bool:
  Bool.and(Nat.is_ge(expected, 1n), Bool.and(Nat.is_eq(checked, expected), settled))

def supported(report: Support) -> Bool:
  match report:
    case Support{verdict, expected, checked, unresolved}:
      Bool.and(String.eq(verdict, "PASS"), covered(expected, checked, Nat.is_eq(unresolved, 0n)))

def inspected(report: Inspection) -> Bool:
  match report:
    case Inspection{verdict, expected, checked, conforms}:
      Bool.and(String.eq(verdict, "PASS"), covered(expected, checked, conforms))

def review(support: Support, inspection: Inspection) -> Bool:
  Bool.and(supported(support), inspected(inspection))

type Stages is Data:
  Stages{opened: Bool, collected: Bool, drafted: Bool, preflight: Bool,
         reviewed: Bool, prepared: Bool, checked: Bool, finalReview: Bool}

def complete(stages: Stages) -> Bool:
  match stages:
    case Stages{o, c, d, p, r, a, q, f}:
      Bool.and(o, Bool.and(c, Bool.and(d, Bool.and(p,
        Bool.and(r, Bool.and(a, Bool.and(q, f)))))))

type Versions is Data:
  Versions{qa: String, reviewed: String, final: String}

def bound(versions: Versions) -> Bool:
  match versions:
    case Versions{+qa, +reviewed, final}:
      Bool.and(Bool.not(String.is_empty(qa)),
        Bool.and(String.eq(final, reviewed), String.eq(qa, reviewed)))

type Finish is Data:
  Stale{}
  Denied{}
  FinishReady{}

def finish(stages: Stages, versions: Versions) -> Finish:
  match versions:
    case Versions{+qa, reviewed, +final}:
      Bool.pick(Finish, bound(Versions{qa, reviewed, final}),
        Bool.pick(Finish, Bool.and(complete(stages), String.eq(final, qa)),
          FinishReady{}, Denied{}), Stale{})
