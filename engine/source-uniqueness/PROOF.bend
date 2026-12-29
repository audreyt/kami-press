import Base
import ./kernel.bend as K
import ./LAWS.bend as L

def L.unseen_with_clean_history_is_unique(): {==}
def L.seen_source_id_triggers_duplicate(had_dup): {==}
def L.prior_duplicate_stays_duplicate(seen_now):
  match seen_now:
    case True{}: {==}
    case False{}: {==}
def L.duplicate_source_always_rejects_build(has_items): {==}
def L.duplicate_source_never_permits_seat_assignment(has_items): {==}
def L.clean_empty_bundle_proceeds_empty(): {==}
def L.clean_nonempty_bundle_proceeds_to_assign(): {==}
def L.clean_bundle_permits_seat_assignment(has_items):
  match has_items:
    case False{}: {==}
    case True{}: {==}
def L.duplicate_never_assigns_lead_or_other(is_first): {==}
def L.unique_first_copy_keeps_lead_seat(): {==}
def L.unique_later_copy_takes_non_lead_seat(): {==}
