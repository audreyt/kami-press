import Base
import ./kernel.bend as K
import ./LAWS.bend as L

def L.repetition_preserves_status(old):
  {==}

def L.testimony_is_a_report(old):
  {==}

def L.sighting_is_an_observation(old):
  {==}

def L.a_check_warrants_verification(old):
  {==}

def L.a_challenge_marks_a_dispute(old):
  {==}

def L.a_second_model_is_not_a_check():
  {==}

def L.observation_alone_is_insufficient():
  {==}

def L.disputed_is_not_established():
  {==}

def L.unknown_is_not_established():
  {==}

def L.no_composition_into_disclosure(m, r, label):
  {==}

def L.summaries_inherit_the_boundary(m, r, item):
  {==}

def L.full_authority_still_requires_evidence(n, label):
  {==}

law gate_is_necessary:
  for +gate: Bool
  for +claim: Bool
  {Bool.and(Bool.and(gate, claim), gate) == Bool.and(gate, claim) : Bool}

def gate_is_necessary(gate, claim):
  match gate claim:
    case False{} _:
      {==}
    case True{} False{}:
      {==}
    case True{} True{}:
      {==}

# Strip one layer at a time; no proof assumes a maximum summary depth.
def L.handover_implies_licence(item, m, r):
  match item:
    case K.Cleared{label}:
      gate_is_necessary(K.licensed(m, r), K.factual(label))
    case K.Confidential{label}:
      {==}
    case K.Summary{source}:
      L.handover_implies_licence(source, m, r)

def L.pause_stops_the_chain(item, remaining, named, scoped, r):
  match item:
    case K.Cleared{label}:
      {==}
    case K.Confidential{label}:
      {==}
    case K.Summary{source}:
      L.pause_stops_the_chain(source, remaining, named, scoped, r)

def L.expiry_stops_the_chain(item, named, scoped, r):
  match item:
    case K.Cleared{label}:
      {==}
    case K.Confidential{label}:
      {==}
    case K.Summary{source}:
      L.expiry_stops_the_chain(source, named, scoped, r)

def L.a_named_owner_is_required(n, scoped, r):
  {==}

def L.tools_cannot_supply_scope(n, r):
  {==}

def L.reader_required(n, send, trace):
  {==}

def L.sender_required(n, trace):
  {==}

def L.trace_required(n):
  {==}

def L.private_summary_blocked():
  {==}

def L.public_bulletin_allowed(n):
  {==}

def L.acceptance_keeps_authority_and_dissent(n, old, m, dissent, proposed):
  {==}

def L.refusal_keeps_term_and_records_dissent(n, old, m, dissent, proposed):
  {==}

def L.no_turns_no_change(old, m, dissent, proposed, accepts):
  {==}

def L.later_agreement_does_not_erase_refusal():
  {==}
