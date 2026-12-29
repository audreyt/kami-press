import Base
import ./kernel.bend as K
import ./LAWS.bend as L

def L.base_declaration_overwrites_even_when_already_set(already_set):
  match already_set:
    case False{}: {==}
    case True{}: {==}
def L.dark_declaration_targets_dark_even_when_already_set(already_set):
  match already_set:
    case False{}: {==}
    case True{}: {==}
def L.missing_base_tokens_fails_closed(has_dark, dark_ok, base_pass, dark_pass): {==}
def L.missing_dark_tokens_fails_closed(base_pass, dark_pass): {==}
def L.base_only_passing_passes(dark_ok, dark_pass): {==}
def L.base_only_failing_fails_base(dark_ok, dark_pass): {==}
def L.dark_override_failing_fails_contrast_even_when_base_passes(): {==}
def L.dark_override_failing_never_passes(base_pass):
  match base_pass:
    case True{}: {==}
    case False{}: {==}
def L.base_failing_never_passes(has_dark, dark_ok, dark_pass):
  match has_dark:
    case False{}: {==}
    case True{}:
      match dark_ok:
        case False{}: {==}
        case True{}:
          match dark_pass:
            case True{}: {==}
            case False{}: {==}
def L.both_themes_failing_reports_both(): {==}
def L.both_themes_passing_passes(): {==}
def L.first_issue_rotation_always_passes(reused, residue, de_ok): {==}
def L.reused_accent_rejected(residue, de_ok): {==}
def L.prior_residue_rejected(de_ok): {==}
def L.too_close_accent_rejected(): {==}
def L.distinct_clean_accent_passes(): {==}
