import Base

type Edit is Data:
  Preserve{}
  AppendOnly{}
  Replace{}

def edit_right(locked: Bool, may_append: Bool, may_replace: Bool) -> Edit:
  match locked:
    case True{}:
      Bool.pick(Edit, may_append, AppendOnly{}, Preserve{})
    case False{}:
      Bool.pick(Edit, may_replace, Replace{}, Preserve{})

type Wording is Data:
  QuoteExactly{}
  ComposeCopy{}

def wording(submitted: Bool, may_reword: Bool) -> Wording:
  match submitted:
    case True{}:
      Bool.pick(Wording, may_reword, ComposeCopy{}, QuoteExactly{})
    case False{}:
      ComposeCopy{}

type Pitch is Data:
  CircleReport{}
  RelatedReport{}
  WireOnly{}

type Openings is Data:
  Openings{lead: Bool, second: Bool}

type Column is Data:
  CircleColumn{}
  DigestColumn{}

type Service is Data:
  Forecast{}
  Schedule{}
  Almanac{}

type Seat is Data:
  Hold{}
  ServiceSeat{service: Service}
  Lead{}
  Second{}
  Brief{column: Column}

def feature_seat(openings: Openings, supported: Bool, column: Column) -> Seat:
  match openings:
    case Openings{lead, second}:
      Bool.pick(Seat, lead, Lead{},
        Bool.pick(Seat, Bool.and(supported, second), Second{}, Brief{column}))

def place(pitch: Pitch, openings: Openings, supported: Bool) -> Seat:
  match pitch:
    case CircleReport{}:
      feature_seat(openings, supported, CircleColumn{})
    case RelatedReport{}:
      feature_seat(openings, supported, DigestColumn{})
    case WireOnly{}:
      Brief{DigestColumn{}}

type Source is Data:
  PrivateOrUnknown{}
  FixedService{service: Service}
  Dispatch{dated: Bool, pitch: Pitch}

type Intake is Data:
  Intake{eligible: Bool, source: Source}

# Eligibility is supplied by intake. A service has its own target-date contract,
# not an event clock; eligible and dated are separate questions for a dispatch.
def assign(item: Intake, openings: Openings, supported: Bool) -> Seat:
  match item:
    case Intake{False{}, _}:
      Hold{}
    case Intake{True{}, PrivateOrUnknown{}}:
      Hold{}
    case Intake{True{}, FixedService{service}}:
      ServiceSeat{service}
    case Intake{True{}, Dispatch{False{}, _}}:
      Hold{}
    case Intake{True{}, Dispatch{True{}, pitch}}:
      place(pitch, openings, supported)

type Digest is Data:
  Short{}
  InRange{}
  Excess{}

def digest(+count: Nat) -> Digest:
  Bool.pick(Digest, Nat.is_lt(count, 3n), Short{},
    Bool.pick(Digest, Nat.is_gt(count, 5n), Excess{}, InRange{}))

# Each observation concerns a single claim, submission, notice, section or item.
# A match of credit means the same source supports both the actor and the act.
type Observation is Data:
  Credit{claims_deed: Bool, has_joint_source: Bool}
  Companion{cleared_and_due: Bool, present_here: Bool}
  Notice{applies: Bool, named_in_open_copy: Bool}
  Section{inside_another: Bool}
  Origin{is_circle_news: Bool, origin_visible: Bool}

type Finding is Data:
  NoFinding{}
  UnsupportedCredit{}
  MissingCompanion{}
  FoldOnlyNotice{}
  BrokenSection{}
  UnplacedNews{}

def obligation(due: Bool, met: Bool, fault: Finding) -> Finding:
  Bool.pick(Finding, due, Bool.pick(Finding, met, NoFinding{}, fault), NoFinding{})

def review(observation: Observation) -> Finding:
  match observation:
    case Credit{claims_deed, has_joint_source}:
      obligation(claims_deed, has_joint_source, UnsupportedCredit{})
    case Companion{cleared_and_due, present_here}:
      obligation(cleared_and_due, present_here, MissingCompanion{})
    case Notice{applies, named_in_open_copy}:
      obligation(applies, named_in_open_copy, FoldOnlyNotice{})
    case Section{inside_another}:
      Bool.pick(Finding, inside_another, BrokenSection{}, NoFinding{})
    case Origin{is_circle_news, origin_visible}:
      obligation(is_circle_news, origin_visible, UnplacedNews{})

# The ceiling counts distinct style categories in the edition's policy,
# not occurrences. One broken section or fact must cost more than that ceiling.
def weight(finding: Finding, style_ceiling: Nat) -> Nat:
  match finding:
    case NoFinding{}:
      0n
    case UnsupportedCredit{}:
      1n+style_ceiling
    case MissingCompanion{}:
      1n
    case FoldOnlyNotice{}:
      1n
    case BrokenSection{}:
      1n+style_ceiling
    case UnplacedNews{}:
      1n
