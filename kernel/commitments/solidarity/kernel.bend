import Base

# One scheduled decision. The original map always has these two groups.
type Group is Data:
  Renters{}
  Owners{}

type Reply is Data:
  Silent{}
  Oppose{}
  Endorse{group: Group, version: Nat}

# The submitted roll is evidence, not a replacement for the original map.
type Return is Data:
  Return{rentersListed: Bool, ownersListed: Bool, first: Reply, second: Reply}

def distinct(a: Group, b: Group) -> Bool:
  match a b:
    case Renters{} Owners{}: True{}
    case Owners{} Renters{}: True{}
    case _ _: False{}

def joint(+scheduled: Nat, sheet: Return) -> Bool:
  match sheet:
    case Return{True{}, True{}, Endorse{a, x}, Endorse{b, y}}:
      Bool.and(distinct(a, b), Bool.and(Nat.is_eq(x, scheduled), Nat.is_eq(y, scheduled)))
    case _: False{}

# River-Steward: owners endorsed version 1. Zero means no second reply.
def flood(rentersListed: Bool, fromRenters: Bool, version: Nat) -> Bool:
  match fromRenters version:
    case _ 0n:
      joint(1n, Return{rentersListed, True{}, Endorse{Owners{}, 1n}, Silent{}})
    case True{} 1n+n:
      joint(1n, Return{rentersListed, True{}, Endorse{Owners{}, 1n}, Endorse{Renters{}, 1n+n}})
    case False{} 1n+n:
      joint(1n, Return{rentersListed, True{}, Endorse{Owners{}, 1n}, Endorse{Owners{}, 1n+n}})

# The federation can receive a warning, never the material behind it.
type Material is Data:
  ScamPattern{}
  CaseFile{}
  Contact{}
  Unclassified{}

type Signal is Data:
  Withhold{}
  ScamWarning{}

def federate(permitted: Bool, currentPeer: Bool, item: Material) -> Signal:
  match permitted currentPeer item:
    case True{} True{} ScamPattern{}: ScamWarning{}
    case _ _ _: Withhold{}

# A separate, private handover. Each flag records a faithful read at destination.
type Recovery is Data:
  Recovery{file: Bool, consents: Bool, contacts: Bool}

def portable(chosen: Bool, authorised: Bool, result: Recovery) -> Bool:
  match chosen authorised result:
    case True{} True{} Recovery{True{}, True{}, True{}}: True{}
    case _ _ _: False{}
