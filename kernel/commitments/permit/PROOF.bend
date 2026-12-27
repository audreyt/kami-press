import Base
import ./kernel.bend as K
import ./LAWS.bend as L

# Each projection holds even when both requirements fail.
def needs_left(+a: Bool, b: Bool) -> {Bool.or(Bool.not(Bool.and(a, b)), a) == True{} : Bool}:
  match a b:
    case False{} _:
      {==}
    case True{} False{}:
      {==}
    case True{} True{}:
      {==}

def needs_right(a: Bool, +b: Bool) -> {Bool.or(Bool.not(Bool.and(a, b)), b) == True{} : Bool}:
  match a b:
    case False{} _:
      {==}
    case True{} False{}:
      {==}
    case True{} True{}:
      {==}

def L.permit_production_pass():
  {==}

def L.permit_dry_run(verdict, closed):
  {==}

def L.permit_failed_verdict_first(closed):
  {==}

def L.permit_compile_cannot_grant():
  {==}

def L.permit_future_denied(stamp, h, m):
  {==}

def L.permit_compile_window(h, m):
  {==}

def L.permit_cutoff_window(h, m):
  {==}

def L.permit_approval_window(h, m):
  {==}

def L.permit_unknown_stamp():
  {==}

def L.permit_date_needs_today(today, target, item):
  needs_left(K.exact(today, target), K.exact(target, item))

def L.permit_date_needs_issue(today, target, item):
  needs_right(K.exact(today, target), K.exact(target, item))

def L.permit_schema_first(scope, day, number, process, evidence):
  {==}

def L.permit_scope_first(day, number, process, evidence):
  {==}

def L.permit_workflow_before_operator(evidence):
  {==}

def L.permit_source_before_mode(rule):
  {==}

def L.permit_requires_boolean_flag():
  {==}

def L.permit_fields_complete():
  {==}

def L.permit_only_named_operators(name):
  {==}

def L.permit_explicit_unseen(pin, actual):
  {==}

def L.permit_missing_pin(actual):
  {==}

def L.permit_requires_matching_pin(pin, actual):
  {==}

def L.permit_pinned():
  {==}

def L.arm_unterminated_denied(standing, duplicate):
  {==}

def L.arm_no_forward_denied(duplicate):
  {==}

def L.arm_multiple_forward_denied(extra, duplicate):
  {==}

def L.arm_duplicate_denied():
  {==}

def L.arm_one_forward():
  {==}

def L.owner_hold_blocks(link):
  {==}

def L.owner_link_blocks():
  {==}

def L.owner_no_hold():
  {==}

def L.review_complete():
  {==}

def L.review_cannot_skip_support(expected, checked, unresolved, inspection):
  {==}

def L.review_requires_vision(support, verdict, expected, checked, conforms):
  needs_right(K.supported(support), K.inspected(K.Inspection{verdict, expected, checked, conforms}))

def L.review_requires_support(verdict, expected, checked, unresolved, inspection):
  needs_left(K.supported(K.Support{verdict, expected, checked, unresolved}), K.inspected(inspection))

def L.binding_needs_qa(qa, reviewed, final):
  needs_left(Bool.not(String.is_empty(qa)), Bool.and(String.eq(final, reviewed), String.eq(qa, reviewed)))

def L.binding_needs_both(qa, reviewed, final):
  needs_right(Bool.not(String.is_empty(qa)), Bool.and(String.eq(final, reviewed), String.eq(qa, reviewed)))

def L.finish_no_qa(stages, reviewed, final):
  {==}

def L.finish_foreign(stages, qa, reviewed, final, h):
  %Equal.sym(Bool, K.bound(K.Versions{qa, reviewed, final}), False{}, h) :
    {Bool.pick(K.Finish, _, Bool.pick(K.Finish, Bool.and(K.complete(stages), String.eq(final, qa)),
      K.FinishReady{}, K.Denied{}), K.Stale{}) == K.Stale{} : K.Finish}
  {==}

def L.finish_incomplete():
  {==}

def L.finish_bound():
  {==}

def L.date_precedes_number(number, process, evidence):
  {==}

def L.number_precedes_process(process, evidence):
  {==}

def L.approver_precedes_time(at, source, rule):
  {==}

def L.time_precedes_source(source, rule):
  {==}

def L.valid_unseen_record():
  {==}

def L.malformed_flag_cannot_bind(pin, actual):
  {==}

def L.pin_rejects_replacement():
  {==}

def L.replacement_is_stale(stages):
  {==}

def L.approval_last_instant():
  {==}

def L.approval_expired():
  {==}

def L.rounded_remainder():
  {==}

def L.invalid_remainder():
  {==}
