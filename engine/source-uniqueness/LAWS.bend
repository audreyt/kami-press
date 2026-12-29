import Base
import ./kernel.bend as K

law unseen_with_clean_history_is_unique:
  {K.register_source_step(False{}, False{}) == K.RsUnique{} : K.RegStep}

law seen_source_id_triggers_duplicate:
  for +had_dup: Bool
  {K.register_source_step(True{}, had_dup) == K.RsDuplicate{} : K.RegStep}

law prior_duplicate_stays_duplicate:
  for +seen_now: Bool
  {K.register_source_step(seen_now, True{}) == K.RsDuplicate{} : K.RegStep}

law duplicate_source_always_rejects_build:
  for +has_items: Bool
  {K.build_structure_action(True{}, has_items) == K.BaRejectDuplicate{} : K.BuildAction}

law duplicate_source_never_permits_seat_assignment:
  for +has_items: Bool
  {K.may_assign_seats(K.build_structure_action(True{}, has_items)) == False{} : Bool}

law clean_empty_bundle_proceeds_empty:
  {K.build_structure_action(False{}, False{}) == K.BaProceedEmpty{} : K.BuildAction}

law clean_nonempty_bundle_proceeds_to_assign:
  {K.build_structure_action(False{}, True{}) == K.BaProceedAssign{} : K.BuildAction}

law clean_bundle_permits_seat_assignment:
  for +has_items: Bool
  {K.may_assign_seats(K.build_structure_action(False{}, has_items)) == True{} : Bool}

law duplicate_never_assigns_lead_or_other:
  for +is_first: Bool
  {K.lead_seat_preserved(True{}, is_first) == K.LoRejectDuplicate{} : K.LeadOutcome}

law unique_first_copy_keeps_lead_seat:
  {K.lead_seat_preserved(False{}, True{}) == K.LoAssignLead{} : K.LeadOutcome}

law unique_later_copy_takes_non_lead_seat:
  {K.lead_seat_preserved(False{}, False{}) == K.LoAssignOther{} : K.LeadOutcome}
