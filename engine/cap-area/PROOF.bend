import Base
import ./kernel.bend as K
import ./LAWS.bend as L

def L.no_home_never_adds_suffix(in_ov, has_ar, in_ar, elev): {==}
def L.overview_mention_never_marks_outside(has_ar, in_ar, elev): {==}
def L.structured_area_match_never_marks_outside(in_ov, elev):
  match in_ov:
    case True{}: {==}
    case False{}: {==}
def L.unknown_areas_never_infer_outside(in_ov, in_ar, elev):
  match in_ov:
    case True{}: {==}
    case False{}: {==}
def L.explicit_exclusion_advisory_marked(): {==}
def L.explicit_exclusion_elevated_marked(): {==}
def L.explicit_exclusion_claims_outside(elev):
  match elev:
    case False{}: {==}
    case True{}: {==}
def L.non_regional_feed_always_accepted(has_pat, matched): {==}
def L.regional_without_pattern_accepted(matched): {==}
def L.regional_matching_pattern_accepted(): {==}
def L.regional_unmatched_pattern_rejected(): {==}
def L.non_actual_alert_rejected(is_cancel, valid_win, has_body): {==}
def L.cancelled_alert_rejected(valid_win, has_body): {==}
def L.invalid_window_alert_rejected(has_body): {==}
def L.empty_body_alert_rejected(): {==}
def L.valid_active_alert_accepted(): {==}
