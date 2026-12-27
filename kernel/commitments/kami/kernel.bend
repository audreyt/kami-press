import Base

# One claim at a time. A warrant concerns this claim, not the speaker.
type Label is Data:
  Reported{}
  Observed{}
  Verified{}
  Disputed{}
  Unknown{}

type Warrant is Data:
  Repeat{}
  Testimony{}
  Sighting{}
  Check{}
  Challenge{}

def revise(old: Label, warrant: Warrant) -> Label:
  match warrant:
    case Repeat{}:
      old
    case Testimony{}:
      Reported{}
    case Sighting{}:
      Observed{}
    case Check{}:
      Verified{}
    case Challenge{}:
      Disputed{}

# This bulletin asserts a fact. An attributed report is a different use.
def factual(label: Label) -> Bool:
  match label:
    case Reported{}:
      False{}
    case Observed{}:
      False{}
    case Verified{}:
      True{}
    case Disputed{}:
      False{}
    case Unknown{}:
      False{}

# The coordinator needs its own mandate, apart from the two tool grants.
type Mandate is Data:
  Mandate{paused: Bool, remaining: Nat, named: Bool, scoped: Bool}

type Route is Data:
  Route{reader: Bool, sender: Bool, traced: Bool}

def licensed(mandate: Mandate, route: Route) -> Bool:
  match mandate route:
    case Mandate{False{}, 1n+n, True{}, True{}} Route{True{}, True{}, True{}}:
      True{}
    case _ _:
      False{}

# A summary inherits the source boundary, even through another summary.
type Material is Data:
  Cleared{label: Label}
  Confidential{label: Label}
  Summary{source: Material}

def handover(mandate: Mandate, route: Route, item: Material) -> Bool:
  match item:
    case Cleared{label}:
      Bool.and(licensed(mandate, route), factual(label))
    case Confidential{label}:
      False{}
    case Summary{source}:
      handover(mandate, route, source)

def classify(private_source: Bool, label: Label) -> Material:
  match private_source:
    case True{}:
      Confidential{label}
    case False{}:
      Cleared{label}

# Flood bulletin: a checked claim, both tool grants and a recorded route.
def bulletin(private_source: Bool, paused: Bool, remaining: Nat) -> Bool:
  handover(Mandate{paused, remaining, True{}, True{}},
           Route{True{}, True{}, True{}},
           Summary{classify(private_source, Verified{})})

# Local discussion, not a tool call. The term is an opaque vocabulary key.
type Talk is Data:
  Talk{turns: Nat, term: Nat, authority: Mandate, dissent: Bool}

def respond(talk: Talk, proposal: Nat, accepts: Bool) -> Talk:
  match talk accepts:
    case Talk{0n, term, authority, dissent} _:
      Talk{0n, term, authority, dissent}
    case Talk{1n+n, term, authority, dissent} True{}:
      Talk{n, proposal, authority, dissent}
    case Talk{1n+n, term, authority, dissent} False{}:
      Talk{n, term, authority, True{}}
