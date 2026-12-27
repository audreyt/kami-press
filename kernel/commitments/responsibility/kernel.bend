import Base

# One published duty, one accountable owner, one kind of resource unit.
def ready(named: Bool, authority: Bool, need: Nat, funds: Nat) -> Bool:
  Bool.and(named, Bool.and(authority, Nat.is_le(need, funds)))

# A recommendation was integrated, or a reason and an alternative remedy
# were made public. Answering is neither delivery nor authority to act.
def answered(adopted: Bool, reason: Bool, remedy: Bool) -> Bool:
  Bool.or(adopted, Bool.and(reason, remedy))

def kept(delivered: Bool, age: Nat, due: Nat, named: Bool, authority: Bool, need: Nat, funds: Nat) -> Bool:
  Bool.and(delivered, Bool.and(ready(named, authority, need, funds), Nat.is_le(age, due)))

# For one operation, carry its existing permission across a model change.
def narrow(prior: Bool, capable: Bool) -> Bool:
  Bool.and(prior, capable)

# An outstanding case goes to a person once its deadline is reached.
def mayAct(brake: Bool, age: Nat, due: Nat, prior: Bool, capable: Bool, named: Bool, authority: Bool, need: Nat, funds: Nat) -> Bool:
  Bool.and(Bool.not(brake), Bool.and(narrow(prior, capable), Bool.and(ready(named, authority, need, funds), Nat.is_lt(age, due))))

# The bit selects a relief procedure, not a claimant's entitlement. Keep
# the actual previous choice: in different districts it can be either bit.
type Policy is Data:
  Stable{rule: Bool}
  Emergency{prior: Bool, interim: Bool}

def step(policy: Policy, reverse: Bool, remaining: Nat) -> Policy:
  match policy:
    case Stable{rule}:
      Stable{rule}
    case Emergency{prior, interim}:
      match reverse remaining:
        case True{} _:
          Stable{prior}
        case False{} 0n:
          Stable{prior}
        case False{} 1n+_:
          Emergency{prior, interim}
