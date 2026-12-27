import Base

# A batch contains only the reports from one send attempt.
type Batch is Data:
  EmptyBatch{}
  SentBatch{}
  BrokenBatch{}

def observe(batch: Batch, sent: Bool) -> Batch:
  match batch:
    case EmptyBatch{}:
      Bool.pick(Batch, sent, SentBatch{}, BrokenBatch{})
    case SentBatch{}:
      Bool.pick(Batch, sent, SentBatch{}, BrokenBatch{})
    case BrokenBatch{}:
      BrokenBatch{}

def allSent(batch: Batch) -> Bool:
  match batch:
    case EmptyBatch{}: False{}
    case SentBatch{}: True{}
    case BrokenBatch{}: False{}

# The adapter preserves diagnostic order, including any leading non-marker text.
type Fragment is Data:
  ClaimLoss{}
  OtherText{}

type Reporter is Data:
  AuthoritativeHandler{}
  ClientReport{notice: List<&2, Fragment>}

def reportSupportsAttempt(reporter: Reporter, batch: Batch) -> Bool:
  match reporter:
    case AuthoritativeHandler{}: True{}
    case ClientReport{notice}:
      match notice:
        case Nil{}: False{}
        case Con{ClaimLoss{}, _}: allSent(batch)
        case Con{OtherText{}, _}: False{}

type Outcome is Data:
  PartialFailure{failed: Bool, sentBeforeError: Bool, identified: Bool}
  UnknownAfterSend{}
  OtherOutcome{}

# This recognizes one post-send exception, not normal success or delivery.
def exceptionalAttempt(outcome: Outcome, reporter: Reporter, batch: Batch) -> Bool:
  match outcome:
    case PartialFailure{failed, sent, identified}:
      Bool.and(failed, Bool.and(sent, Bool.and(identified, reportSupportsAttempt(reporter, batch))))
    case UnknownAfterSend{}: False{}
    case OtherOutcome{}: False{}

# Opaque local correlation keys. Zero means absent, never a matching key.
def sameKey(left: Nat, right: Nat) -> Bool:
  match left:
    case 0n: False{}
    case 1n+x:
      match right:
        case 0n: False{}
        case 1n+y: Nat.is_eq(x, y)

type Receipt is Data:
  Untimed{}
  Timed{message: Nat}

type Mirror is Data:
  OtherEvent{}
  MirrorEvent{currentLineage: Bool, boundToAttempt: Bool}

def validMirror(event: Mirror) -> Bool:
  match event:
    case OtherEvent{}: False{}
    case MirrorEvent{current, bound}: Bool.and(current, bound)

def linkedFanout(content: Nat, fanoutContent: Nat, hasRecipients: Bool) -> Bool:
  Bool.and(hasRecipients, sameKey(content, fanoutContent))

type Rows is Data:
  Rows{stamp: Nat, grouped: Bool, content: Nat, fanoutContent: Nat, hasRecipients: Bool}

def transport(message: Nat, rows: Rows) -> Bool:
  match rows:
    case Rows{stamp, grouped, content, owner, positive}:
      Bool.and(grouped, Bool.and(sameKey(message, stamp), linkedFanout(content, owner, positive)))

type Trace is Data:
  Trace{event: Mirror, rows: Rows}

def platformRecord(message: Nat, trace: Trace) -> Bool:
  match trace:
    case Trace{event, rows}: Bool.and(validMirror(event), transport(message, rows))

type Endpoint is Data:
  NoConfirmation{}
  EndpointAck{message: Nat, boundToEditionAndAudience: Bool}

def confirmed(message: Nat, endpoint: Endpoint) -> Bool:
  match endpoint:
    case NoConfirmation{}: False{}
    case EndpointAck{observed, bound}: Bool.and(sameKey(message, observed), bound)

type Decision is Data:
  Hold{}
  Advance{}

# There is no resend action. Hold means keep the number and reconcile.
def account(receipt: Receipt, trace: Trace, endpoint: Endpoint) -> Decision:
  match receipt:
    case Untimed{}: Hold{}
    case Timed{+key}:
      Bool.pick(Decision, Bool.and(confirmed(key, endpoint), platformRecord(key, trace)), Advance{}, Hold{})
