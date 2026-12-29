import Base
import ./kernel.bend as K

law missing_main_db_rejected:
  for +reg: Bool
  for +req_comp: Bool
  {K.source_file_action(False{}, reg, True{}, req_comp) == K.SaRejectMissing{} : K.SourceAction}

law missing_required_companion_rejected:
  for +reg: Bool
  {K.source_file_action(False{}, reg, False{}, True{}) == K.SaRejectMissing{} : K.SourceAction}

law missing_optional_companion_skipped:
  for +reg: Bool
  {K.source_file_action(False{}, reg, False{}, False{}) == K.SaSkipOptional{} : K.SourceAction}

law existing_non_regular_source_always_rejected:
  for +is_main: Bool
  for +req_comp: Bool
  {K.source_file_action(True{}, False{}, is_main, req_comp) == K.SaRejectNonRegular{} : K.SourceAction}

law existing_regular_source_copied:
  for +is_main: Bool
  for +req_comp: Bool
  {K.source_file_action(True{}, True{}, is_main, req_comp) == K.SaCopy{} : K.SourceAction}

law zero_copy_budget_is_unstable:
  for +same_sig: Bool
  for +has_next: Bool
  {K.copy_step(False{}, same_sig, has_next) == K.CsUnstable{} : K.CopyStep}

law matching_signature_accepts_copy:
  for +has_next: Bool
  {K.copy_step(True{}, True{}, has_next) == K.CsAccept{} : K.CopyStep}

law drifting_signature_with_budget_retries_copy:
  {K.copy_step(True{}, False{}, True{}) == K.CsRetry{} : K.CopyStep}

law drifting_signature_on_last_pass_fails_copy:
  {K.copy_step(True{}, False{}, False{}) == K.CsUnstable{} : K.CopyStep}

law zero_attempt_budget_never_opens:
  for +stable: Bool
  for +has_next: Bool
  {K.open_step(False{}, stable, has_next) == K.OsFailUnstable{} : K.OpenStep}

law stable_snapshot_with_budget_opens:
  for +has_next: Bool
  {K.open_step(True{}, True{}, has_next) == K.OsOpen{} : K.OpenStep}

law unstable_snapshot_with_budget_retries_without_opening:
  {K.open_step(True{}, False{}, True{}) == K.OsRetryUnstable{} : K.OpenStep}

law unstable_snapshot_on_last_attempt_fails_closed:
  {K.open_step(True{}, False{}, False{}) == K.OsFailUnstable{} : K.OpenStep}

law unstable_snapshot_never_permits_open:
  for +valid_budget: Bool
  for +has_next: Bool
  {K.may_open(K.open_step(valid_budget, False{}, has_next)) == False{} : Bool}

law stable_snapshot_permits_open:
  for +has_next: Bool
  {K.may_open(K.open_step(True{}, True{}, has_next)) == True{} : Bool}

law non_torn_error_never_retried:
  for +has_next: Bool
  {K.error_step(False{}, has_next) == K.EsRethrow{} : K.ErrStep}

law torn_error_with_budget_retries:
  {K.error_step(True{}, True{}) == K.EsRetryTorn{} : K.ErrStep}

law torn_error_on_last_attempt_rethrows:
  {K.error_step(True{}, False{}) == K.EsRethrow{} : K.ErrStep}
