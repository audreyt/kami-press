import Base

# One policy version in one community. A stopped version cannot restart.
type Stage is Data:
  Shadow{}
  Canary{}
  General{}
  Stopped{}

type Finding is Data:
  Finding{trace: Bool, guarded: Bool, bounded: Bool}

type Review is Data:
  Trial{compared: Bool, demographic: Bool, geographic: Bool}
  Report{covered: Bool, attested: Bool, frozen: Nat, rows: +List<Finding>}

# Check the brake on the current action, even before the next review.
def can_act(breach: Bool, stage: Stage, selected: Bool) -> Bool:
  match breach stage:
    case True{} _:
      False{}
    case False{} Shadow{}:
      False{}
    case False{} Canary{}:
      selected
    case False{} General{}:
      True{}
    case False{} Stopped{}:
      False{}

type Rate is Data:
  Unmeasured{}
  Ratio{passed: Nat, total: Nat}

def credit(row: Finding) -> Nat:
  match row:
    case Finding{True{}, True{}, True{}}:
      1n
    case _:
      0n

# Rows line up with preselected slots. A short tail earns no credit;
# evidence after the last slot cannot replace a failed decision.
def verified(slots: Nat, rows: +List<Finding>) -> Nat:
  match slots rows:
    case 0n _:
      0n
    case 1n+n Nil{}:
      0n
    case 1n+n Con{row, rest}:
      Nat.add(credit(row), verified(n, rest))

def rate(+frozen: Nat, rows: +List<Finding>) -> Rate:
  match frozen:
    case 0n:
      Unmeasured{}
    case 1n+n:
      Ratio{verified(1n+n, rows), 1n+n}

def rollout(clean: Bool) -> Stage:
  match clean:
    case True{}:
      General{}
    case False{}:
      Canary{}

# This example requires a clean audit; the rate alone never promotes.
def after_audit(covered: Bool, attested: Bool, result: Rate) -> Stage:
  match covered attested result:
    case True{} True{} Ratio{passed, 1n+n}:
      rollout(Nat.is_eq(passed, 1n+n))
    case _ _ _:
      Canary{}

def step(breach: Bool, stage: Stage, review: Review) -> Stage:
  match breach stage review:
    case True{} _ _:
      Stopped{}
    case False{} Shadow{} Trial{True{}, True{}, True{}}:
      Canary{}
    case False{} Shadow{} _:
      Shadow{}
    case False{} Canary{} Report{covered, attested, frozen, rows}:
      after_audit(covered, attested, rate(frozen, rows))
    case False{} Canary{} _:
      Canary{}
    case False{} General{} _:
      General{}
    case False{} Stopped{} _:
      Stopped{}

# Fictional waiver: comparison and demographic checks passed.
# The monitor counts appeals in a fixed window of 100 decisions.
def waiver(geographic: Bool, selected: Bool, appeals: Nat) -> Bool:
  stage = step(False{}, Shadow{}, Trial{True{}, True{}, geographic})
  can_act(Nat.is_lt(15n, appeals), stage, selected)

# Ten selected decisions; only the tenth trace varies.
def flood_rows(last_trace: Bool) -> +List<Finding>:
  +ok = {Finding{True{}, True{}, True{}} : Finding}
  [ok, ok, ok, ok, ok, ok, ok, ok, ok, Finding{last_trace, True{}, True{}}]

def flood_verified(last_trace: Bool) -> Nat:
  verified(10n, flood_rows(last_trace))
