import Base

type AreaSuffix is Data:
  AsNone{}
  AsOutsideAdvisory{}
  AsOutsideElevated{}

def area_suffix(has_home: Bool, in_overview: Bool, has_areas: Bool, in_areas: Bool, elevated: Bool) -> AreaSuffix:
  match has_home:
    case False{}: AsNone{}
    case True{}:
      match in_overview:
        case True{}: AsNone{}
        case False{}:
          match has_areas:
            case False{}: AsNone{}
            case True{}:
              match in_areas:
                case True{}: AsNone{}
                case False{}:
                  match elevated:
                    case False{}: AsOutsideAdvisory{}
                    case True{}: AsOutsideElevated{}

def claims_outside(s: AreaSuffix) -> Bool:
  match s:
    case AsNone{}: False{}
    case AsOutsideAdvisory{}: True{}
    case AsOutsideElevated{}: True{}

def regional_accept(regional: Bool, has_pattern: Bool, pattern_matched: Bool) -> Bool:
  match regional:
    case False{}: True{}
    case True{}:
      match has_pattern:
        case False{}: True{}
        case True{}: pattern_matched

def alert_status_accept(is_actual: Bool, is_cancel: Bool, valid_window: Bool, has_body: Bool) -> Bool:
  match is_actual:
    case False{}: False{}
    case True{}:
      match is_cancel:
        case True{}: False{}
        case False{}:
          match valid_window:
            case False{}: False{}
            case True{}: has_body

def enc_suffix(s: AreaSuffix) -> Nat:
  match s:
    case AsNone{}: 0n
    case AsOutsideAdvisory{}: 1n
    case AsOutsideElevated{}: 2n

def probe_area_suffix(has_home: Bool, in_overview: Bool, has_areas: Bool, in_areas: Bool, elevated: Bool) -> Nat:
  enc_suffix(area_suffix(has_home, in_overview, has_areas, in_areas, elevated))

def probe_claims_outside(has_home: Bool, in_overview: Bool, has_areas: Bool, in_areas: Bool, elevated: Bool) -> Bool:
  claims_outside(area_suffix(has_home, in_overview, has_areas, in_areas, elevated))
