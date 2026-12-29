import Base
import ./kernel.bend as K

law base_declaration_overwrites_even_when_already_set:
  for +already_set: Bool
  {K.token_write_action(False{}, already_set) == K.TwWriteBase{} : K.TokenWrite}

law dark_declaration_targets_dark_even_when_already_set:
  for +already_set: Bool
  {K.token_write_action(True{}, already_set) == K.TwWriteDark{} : K.TokenWrite}

law missing_base_tokens_fails_closed:
  for +has_dark: Bool
  for +dark_ok: Bool
  for +base_pass: Bool
  for +dark_pass: Bool
  {K.contrast_verdict(False{}, has_dark, dark_ok, base_pass, dark_pass) == K.CvMissingTokens{} : K.ContrastVerdict}

law missing_dark_tokens_fails_closed:
  for +base_pass: Bool
  for +dark_pass: Bool
  {K.contrast_verdict(True{}, True{}, False{}, base_pass, dark_pass) == K.CvMissingTokens{} : K.ContrastVerdict}

law base_only_passing_passes:
  for +dark_ok: Bool
  for +dark_pass: Bool
  {K.contrast_verdict(True{}, False{}, dark_ok, True{}, dark_pass) == K.CvPass{} : K.ContrastVerdict}

law base_only_failing_fails_base:
  for +dark_ok: Bool
  for +dark_pass: Bool
  {K.contrast_verdict(True{}, False{}, dark_ok, False{}, dark_pass) == K.CvFailBase{} : K.ContrastVerdict}

law dark_override_failing_fails_contrast_even_when_base_passes:
  {K.contrast_verdict(True{}, True{}, True{}, True{}, False{}) == K.CvFailDark{} : K.ContrastVerdict}

law dark_override_failing_never_passes:
  for +base_pass: Bool
  {K.contrast_passed(K.contrast_verdict(True{}, True{}, True{}, base_pass, False{})) == False{} : Bool}

law base_failing_never_passes:
  for +has_dark: Bool
  for +dark_ok: Bool
  for +dark_pass: Bool
  {K.contrast_passed(K.contrast_verdict(True{}, has_dark, dark_ok, False{}, dark_pass)) == False{} : Bool}

law both_themes_failing_reports_both:
  {K.contrast_verdict(True{}, True{}, True{}, False{}, False{}) == K.CvFailBoth{} : K.ContrastVerdict}

law both_themes_passing_passes:
  {K.contrast_verdict(True{}, True{}, True{}, True{}, True{}) == K.CvPass{} : K.ContrastVerdict}

law first_issue_rotation_always_passes:
  for +reused: Bool
  for +residue: Bool
  for +de_ok: Bool
  {K.rotation_verdict(False{}, reused, residue, de_ok) == K.RvFirstIssue{} : K.RotationVerdict}

law reused_accent_rejected:
  for +residue: Bool
  for +de_ok: Bool
  {K.rotation_verdict(True{}, True{}, residue, de_ok) == K.RvFailReused{} : K.RotationVerdict}

law prior_residue_rejected:
  for +de_ok: Bool
  {K.rotation_verdict(True{}, False{}, True{}, de_ok) == K.RvFailResidue{} : K.RotationVerdict}

law too_close_accent_rejected:
  {K.rotation_verdict(True{}, False{}, False{}, False{}) == K.RvFailTooClose{} : K.RotationVerdict}

law distinct_clean_accent_passes:
  {K.rotation_verdict(True{}, False{}, False{}, True{}) == K.RvPass{} : K.RotationVerdict}
