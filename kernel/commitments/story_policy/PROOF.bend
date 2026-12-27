import Base
import ./LAWS.bend as L

# Each equation reduces with the remaining inputs still symbolic.
def L.stale_ignores(locked, writable, reviewed):
  {==}

def L.fresh_locked_queues(writable, reviewed):
  {==}

def L.fresh_unauthorized_queues(reviewed):
  {==}

def L.fresh_failed_review_queues():
  {==}

def L.fresh_authorized_reviewed_merges():
  {==}

def L.failed_gates_no_credit(issue, parent, request, bundle):
  {==}

def L.wrong_issue_no_credit(parent, request, bundle):
  {==}

def L.wrong_parent_no_credit(request, bundle):
  {==}

def L.wrong_request_no_credit(bundle):
  {==}

def L.wrong_bundle_no_credit():
  {==}

def L.exact_binding_can_credit():
  {==}

def L.absent_stays_absent():
  {==}

def L.one_slot_allowed(before):
  {==}

def L.no_slot_loss(prior):
  {==}

def L.no_split(before, more):
  {==}

def L.split_one_to_three_rejected():
  {==}

def L.split_three_to_four_rejected():
  {==}

def L.split_four_to_five_rejected():
  {==}

def L.deleting_owned_slot_rejected():
  {==}

def L.initial_split_rejected():
  {==}

def L.attribution_is_required(changed, reused, bound):
  {==}

def L.citation_only_never_clears(reused, bound):
  {==}

def L.paraphrase_cannot_clear_reused_link():
  {==}

def L.reported_revision_clears():
  {==}

def L.new_link_and_new_copy(bound):
  {==}
