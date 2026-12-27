import Base

# A route for one observation, not permission to edit or publish.
def storyAction(fresh: Bool, locked: Bool, writable: Bool, reviewed: Bool) -> String:
  match fresh locked writable reviewed:
    case False{} _ _ _:
      "ignore"
    case True{} True{} _ _:
      "queue"
    case True{} False{} False{} _:
      "queue"
    case True{} False{} True{} False{}:
      "queue"
    case True{} False{} True{} True{}:
      "merge"

# The receipt must describe the candidate that passed the gates.
def canCredit(gates: Bool, sameIssue: Bool, sameParent: Bool, sameRequest: Bool, sameBundle: Bool) -> Bool:
  identity = Bool.and(sameIssue, sameParent)
  patch = Bool.and(sameRequest, sameBundle)
  Bool.and(gates, Bool.and(identity, patch))

# Count the slots attributed to one contributor. Consolidation is allowed.
def uniqueStory(before: Nat, after: Nat) -> Bool:
  match after:
    case 0n:
      Nat.is_eq(before, 0n)
    case 1n:
      True{}
    case 2n+extra:
      False{}

# A reused link identifies the story, not the revision.
def revisionWritten(marked: Bool, changed: Bool, reused: Bool, bound: Bool) -> Bool:
  reported = Bool.and(marked, changed)
  identified = Bool.or(Bool.not(reused), bound)
  Bool.and(reported, identified)
