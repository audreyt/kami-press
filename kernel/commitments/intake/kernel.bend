import Base

# A reader tokenizes the reference without dropping leading material.
type Token is Data:
  Tag{}
  Body{}

def tagged(parts: List<&2, Token>) -> Bool:
  match parts:
    case Nil{}:
      False{}
    case Con{Tag{}, _}:
      True{}
    case Con{Body{}, _}:
      False{}

type Mark is Data:
  Absent{}
  NumericZero{}
  Written{length: Nat}
  Other{}

type Ledger is Data:
  Missing{}
  Free{}
  Spent{}

def ledger(found: Bool, mark: Mark) -> Ledger:
  match found mark:
    case False{} _:
      Missing{}
    case True{} Absent{}:
      Free{}
    case True{} NumericZero{}:
      Free{}
    case True{} Written{0n}:
      Free{}
    case True{} Written{1n+_}:
      Spent{}
    case True{} Other{}:
      Spent{}

type Entry is Data:
  Entry{parts: List<&2, Token>, found: Bool, mark: Mark}

def unused(state: Ledger) -> Bool:
  match state:
    case Missing{}:
      False{}
    case Free{}:
      True{}
    case Spent{}:
      False{}

def available(entry: Entry) -> Bool:
  match entry:
    case Entry{parts, found, mark}:
      Bool.and(tagged(parts), unused(ledger(found, mark)))

def in_window(+stamp: Nat, after: Nat, through: Nat) -> Bool:
  Bool.and(Nat.is_lt(after, stamp), Nat.is_le(stamp, through))

# The time of the source, not the time a copy reached the desk.
type Arrival is Data:
  Undated{}
  Replay{}
  NewSource{stamp: Nat, after: Nat, through: Nat}

def fresh(arrival: Arrival) -> Bool:
  match arrival:
    case Undated{}:
      False{}
    case Replay{}:
      False{}
    case NewSource{stamp, after, through}:
      in_window(stamp, after, through)

# Two distinct approval seats per medium. An alias occupies the same seat.
type Key is Data:
  Unconfirmed{}
  FirstSeat{}
  SecondSeat{}

type Keys is Data:
  Keys{left: Key, right: Key}

def independent(keys: Keys) -> Bool:
  match keys:
    case Keys{FirstSeat{}, SecondSeat{}}:
      True{}
    case Keys{SecondSeat{}, FirstSeat{}}:
      True{}
    case Keys{_, _}:
      False{}

type Edition is Data:
  TextOnly{}
  Illustrated{image: Keys}

type Clearance is Data:
  NeedText{}
  NeedImage{}
  Cleared{}

def media(text: Keys, edition: Edition) -> Clearance:
  match edition:
    case TextOnly{}:
      Bool.pick(Clearance, independent(text), Cleared{}, NeedText{})
    case Illustrated{image}:
      Bool.pick(Clearance, independent(text),
        Bool.pick(Clearance, independent(image), Cleared{}, NeedImage{}), NeedText{})

def complete(result: Clearance) -> Bool:
  match result:
    case NeedText{}:
      False{}
    case NeedImage{}:
      False{}
    case Cleared{}:
      True{}

type Consent is Data:
  Silent{}
  Pending{}
  Explicit{}
  Standing{}
  FeedMandate{}
  DocumentMandate{}

def explicit(consent: Consent) -> Bool:
  match consent:
    case Explicit{}:
      True{}
    case _:
      False{}

type Binding is Data:
  SameFeed{}
  SameDocument{}
  Unbound{}

def mandated(binding: Binding, consent: Consent) -> Bool:
  match binding consent:
    case SameFeed{} FeedMandate{}:
      True{}
    case SameDocument{} DocumentMandate{}:
      True{}
    case _ _:
      False{}

type Agent is Data:
  InPerson{}
  AuthorizedProxy{}
  UnverifiedProxy{}

def recognized(agent: Agent) -> Bool:
  match agent:
    case InPerson{}:
      True{}
    case AuthorizedProxy{}:
      True{}
    case UnverifiedProxy{}:
      False{}

type Filing is Data:
  OwnWork{}
  Protected{agent: Agent, text: Keys, edition: Edition}
  Delegated{binding: Binding}

def authorized(filing: Filing, consent: Consent) -> Bool:
  match filing:
    case OwnWork{}:
      explicit(consent)
    case Protected{agent, text, edition}:
      Bool.and(recognized(agent), Bool.and(explicit(consent), complete(media(text, edition))))
    case Delegated{binding}:
      mandated(binding, consent)

# A role is the scope of a public grant, not the identity of the author.
type Role is Data:
  Speaker{}
  Correspondent{}
  Contributor{}
  NoGrant{}

type Work is Data:
  Talk{}
  Interview{}
  Article{}
  Post{}
  Activity{actor_matches: Bool}

def standing(role: Role, work: Work) -> Bool:
  match role work:
    case Speaker{} Talk{}:
      True{}
    case Speaker{} Interview{}:
      True{}
    case Speaker{} Article{}:
      True{}
    case Correspondent{} Post{}:
      True{}
    case Contributor{} Activity{matches}:
      matches
    case _ _:
      False{}

def public_grant(consent: Consent) -> Bool:
  match consent:
    case Explicit{}:
      True{}
    case Standing{}:
      True{}
    case _:
      False{}

type Source is Data:
  Submission{entry: Entry, filing: Filing}
  PublicWork{visible: Bool, role: Role, work: Work}
  PrivateNote{}
  Excluded{}

def permitted(source: Source, consent: Consent) -> Bool:
  match source:
    case Submission{entry, filing}:
      Bool.and(available(entry), authorized(filing, consent))
    case PublicWork{visible, role, work}:
      Bool.and(visible, Bool.and(standing(role, work), public_grant(consent)))
    case PrivateNote{}:
      explicit(consent)
    case Excluded{}:
      False{}

type Review is Data:
  Review{printable: Bool, blocked: Bool, consent: Consent}

def admit(review: Review, arrival: Arrival, source: Source) -> Bool:
  match review:
    case Review{printable, blocked, consent}:
      Bool.and(printable, Bool.and(Bool.not(blocked),
        Bool.and(fresh(arrival), permitted(source, consent))))
