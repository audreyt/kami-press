import Base
import ./kernel.bend as K
import ./LAWS.bend as L

def L.shadow_cannot_act(breach, selected):
  match breach:
    case True{}:
      {==}
    case False{}:
      {==}

def L.canary_is_confined_to_the_slice(selected):
  {==}

def L.breach_blocks_the_current_action(stage, selected):
  {==}

def L.breach_rolls_back_before_promotion(stage, review):
  {==}

def L.stopped_version_cannot_restart(review):
  {==}

def L.clearing_the_alarm_does_not_restore_authority(selected):
  {==}

def L.report_cannot_skip_canary(covered, attested, n, rows):
  {==}

def L.comparison_required(d, g):
  {==}

def L.demographic_balance_required(g):
  {==}

def L.geographic_balance_required():
  {==}

def L.good_trial_plan_only_opens_canary():
  {==}

def L.another_plan_is_not_an_audit(compared, d, g):
  {==}

def L.actual_coverage_required(attested, n, rows):
  {==}

def L.independent_attestation_required(n, rows):
  {==}

def L.empty_audit_cannot_promote(rows):
  {==}

def L.empty_is_unmeasured(rows):
  {==}

def L.denominator_is_frozen(n, rows):
  {==}

def L.missing_tail_stays_in_denominator(n):
  {==}

def L.missing_trace_consumes_one_slot(n, rest):
  {==}

def L.extra_rows_cannot_replace_a_failure(rest):
  {==}

def L.outside_release_bounds_earns_nothing(n, rest):
  {==}

def L.verified_decision_counts_once(n, rest):
  {==}

def L.selected_at_the_limit():
  {==}

def L.one_appeal_over_stops_the_waiver():
  {==}

def L.nine_of_ten():
  {==}

def L.incomplete_report_holds():
  {==}

def L.audited_canary_can_reach_general():
  {==}

def L.general_reaches_beyond_the_slice():
  {==}
