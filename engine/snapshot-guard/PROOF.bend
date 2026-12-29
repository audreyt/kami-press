import Base
import ./kernel.bend as K
import ./LAWS.bend as L

def L.missing_main_db_rejected(reg, req_comp): {==}
def L.missing_required_companion_rejected(reg): {==}
def L.missing_optional_companion_skipped(reg): {==}
def L.existing_non_regular_source_always_rejected(is_main, req_comp): {==}
def L.existing_regular_source_copied(is_main, req_comp): {==}
def L.zero_copy_budget_is_unstable(same_sig, has_next): {==}
def L.matching_signature_accepts_copy(has_next): {==}
def L.drifting_signature_with_budget_retries_copy(): {==}
def L.drifting_signature_on_last_pass_fails_copy(): {==}
def L.zero_attempt_budget_never_opens(stable, has_next): {==}
def L.stable_snapshot_with_budget_opens(has_next): {==}
def L.unstable_snapshot_with_budget_retries_without_opening(): {==}
def L.unstable_snapshot_on_last_attempt_fails_closed(): {==}
def L.unstable_snapshot_never_permits_open(valid_budget, has_next):
  match valid_budget:
    case False{}: {==}
    case True{}:
      match has_next:
        case False{}: {==}
        case True{}: {==}
def L.stable_snapshot_permits_open(has_next): {==}
def L.non_torn_error_never_retried(has_next): {==}
def L.torn_error_with_budget_retries(): {==}
def L.torn_error_on_last_attempt_rethrows(): {==}
