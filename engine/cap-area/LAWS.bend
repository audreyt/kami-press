import Base
import ./kernel.bend as K

law no_home_never_adds_suffix:
  for +in_ov: Bool
  for +has_ar: Bool
  for +in_ar: Bool
  for +elev: Bool
  {K.area_suffix(False{}, in_ov, has_ar, in_ar, elev) == K.AsNone{} : K.AreaSuffix}

law overview_mention_never_marks_outside:
  for +has_ar: Bool
  for +in_ar: Bool
  for +elev: Bool
  {K.claims_outside(K.area_suffix(True{}, True{}, has_ar, in_ar, elev)) == False{} : Bool}

law structured_area_match_never_marks_outside:
  for +in_ov: Bool
  for +elev: Bool
  {K.claims_outside(K.area_suffix(True{}, in_ov, True{}, True{}, elev)) == False{} : Bool}

law unknown_areas_never_infer_outside:
  for +in_ov: Bool
  for +in_ar: Bool
  for +elev: Bool
  {K.claims_outside(K.area_suffix(True{}, in_ov, False{}, in_ar, elev)) == False{} : Bool}

law explicit_exclusion_advisory_marked:
  {K.area_suffix(True{}, False{}, True{}, False{}, False{}) == K.AsOutsideAdvisory{} : K.AreaSuffix}

law explicit_exclusion_elevated_marked:
  {K.area_suffix(True{}, False{}, True{}, False{}, True{}) == K.AsOutsideElevated{} : K.AreaSuffix}

law explicit_exclusion_claims_outside:
  for +elev: Bool
  {K.claims_outside(K.area_suffix(True{}, False{}, True{}, False{}, elev)) == True{} : Bool}

law non_regional_feed_always_accepted:
  for +has_pat: Bool
  for +matched: Bool
  {K.regional_accept(False{}, has_pat, matched) == True{} : Bool}

law regional_without_pattern_accepted:
  for +matched: Bool
  {K.regional_accept(True{}, False{}, matched) == True{} : Bool}

law regional_matching_pattern_accepted:
  {K.regional_accept(True{}, True{}, True{}) == True{} : Bool}

law regional_unmatched_pattern_rejected:
  {K.regional_accept(True{}, True{}, False{}) == False{} : Bool}

law non_actual_alert_rejected:
  for +is_cancel: Bool
  for +valid_win: Bool
  for +has_body: Bool
  {K.alert_status_accept(False{}, is_cancel, valid_win, has_body) == False{} : Bool}

law cancelled_alert_rejected:
  for +valid_win: Bool
  for +has_body: Bool
  {K.alert_status_accept(True{}, True{}, valid_win, has_body) == False{} : Bool}

law invalid_window_alert_rejected:
  for +has_body: Bool
  {K.alert_status_accept(True{}, False{}, False{}, has_body) == False{} : Bool}

law empty_body_alert_rejected:
  {K.alert_status_accept(True{}, False{}, True{}, False{}) == False{} : Bool}

law valid_active_alert_accepted:
  {K.alert_status_accept(True{}, False{}, True{}, True{}) == True{} : Bool}
