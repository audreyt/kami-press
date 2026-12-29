import Base

type RegStep is Data:
  RsUnique{}
  RsDuplicate{}

type BuildAction is Data:
  BaRejectDuplicate{}
  BaProceedEmpty{}
  BaProceedAssign{}

type LeadOutcome is Data:
  LoRejectDuplicate{}
  LoAssignLead{}
  LoAssignOther{}

def register_source_step(seen_before: Bool, had_duplicate: Bool) -> RegStep:
  match seen_before:
    case True{}: RsDuplicate{}
    case False{}:
      match had_duplicate:
        case True{}: RsDuplicate{}
        case False{}: RsUnique{}

def build_structure_action(has_duplicate: Bool, has_items: Bool) -> BuildAction:
  match has_duplicate:
    case True{}: BaRejectDuplicate{}
    case False{}:
      match has_items:
        case False{}: BaProceedEmpty{}
        case True{}: BaProceedAssign{}

def may_assign_seats(action: BuildAction) -> Bool:
  match action:
    case BaRejectDuplicate{}: False{}
    case BaProceedEmpty{}: True{}
    case BaProceedAssign{}: True{}

def lead_seat_preserved(has_duplicate: Bool, is_first_copy: Bool) -> LeadOutcome:
  match has_duplicate:
    case True{}: LoRejectDuplicate{}
    case False{}:
      match is_first_copy:
        case True{}: LoAssignLead{}
        case False{}: LoAssignOther{}

def enc_reg(r: RegStep) -> Nat:
  match r:
    case RsUnique{}: 0n
    case RsDuplicate{}: 1n

def probe_register(seen_before: Bool, had_duplicate: Bool) -> Nat:
  enc_reg(register_source_step(seen_before, had_duplicate))

def enc_build(b: BuildAction) -> Nat:
  match b:
    case BaRejectDuplicate{}: 0n
    case BaProceedEmpty{}: 1n
    case BaProceedAssign{}: 2n

def probe_build(has_duplicate: Bool, has_items: Bool) -> Nat:
  enc_build(build_structure_action(has_duplicate, has_items))

def probe_may_assign(has_duplicate: Bool, has_items: Bool) -> Bool:
  may_assign_seats(build_structure_action(has_duplicate, has_items))

def enc_lead(l: LeadOutcome) -> Nat:
  match l:
    case LoRejectDuplicate{}: 0n
    case LoAssignLead{}: 1n
    case LoAssignOther{}: 2n

def probe_lead(has_duplicate: Bool, is_first_copy: Bool) -> Nat:
  enc_lead(lead_seat_preserved(has_duplicate, is_first_copy))
