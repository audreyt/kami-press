import Base

type TokenWrite is Data:
  TwWriteBase{}
  TwWriteDark{}
  TwKeepOld{}

type ContrastVerdict is Data:
  CvMissingTokens{}
  CvPass{}
  CvFailBase{}
  CvFailDark{}
  CvFailBoth{}

type RotationVerdict is Data:
  RvFirstIssue{}
  RvPass{}
  RvFailReused{}
  RvFailResidue{}
  RvFailTooClose{}

def token_write_action(in_dark_media: Bool, already_set: Bool) -> TokenWrite:
  match in_dark_media:
    case False{}:
      match already_set:
        case False{}: TwWriteBase{}
        case True{}: TwWriteBase{}
    case True{}:
      match already_set:
        case False{}: TwWriteDark{}
        case True{}: TwWriteDark{}

def contrast_verdict(base_tokens_ok: Bool, has_dark: Bool, dark_tokens_ok: Bool, base_pass: Bool, dark_pass: Bool) -> ContrastVerdict:
  match base_tokens_ok:
    case False{}: CvMissingTokens{}
    case True{}:
      match has_dark:
        case False{}:
          match base_pass:
            case True{}: CvPass{}
            case False{}: CvFailBase{}
        case True{}:
          match dark_tokens_ok:
            case False{}: CvMissingTokens{}
            case True{}:
              match base_pass:
                case True{}:
                  match dark_pass:
                    case True{}: CvPass{}
                    case False{}: CvFailDark{}
                case False{}:
                  match dark_pass:
                    case True{}: CvFailBase{}
                    case False{}: CvFailBoth{}

def contrast_passed(v: ContrastVerdict) -> Bool:
  match v:
    case CvPass{}: True{}
    case CvMissingTokens{}: False{}
    case CvFailBase{}: False{}
    case CvFailDark{}: False{}
    case CvFailBoth{}: False{}

def rotation_verdict(has_priors: Bool, reused: Bool, has_residue: Bool, delta_e_ok: Bool) -> RotationVerdict:
  match has_priors:
    case False{}: RvFirstIssue{}
    case True{}:
      match reused:
        case True{}: RvFailReused{}
        case False{}:
          match has_residue:
            case True{}: RvFailResidue{}
            case False{}:
              match delta_e_ok:
                case True{}: RvPass{}
                case False{}: RvFailTooClose{}

def rotation_passed(v: RotationVerdict) -> Bool:
  match v:
    case RvFirstIssue{}: True{}
    case RvPass{}: True{}
    case RvFailReused{}: False{}
    case RvFailResidue{}: False{}
    case RvFailTooClose{}: False{}

def enc_tw(w: TokenWrite) -> Nat:
  match w:
    case TwWriteBase{}: 0n
    case TwWriteDark{}: 1n
    case TwKeepOld{}: 2n

def probe_token_write(in_dark_media: Bool, already_set: Bool) -> Nat:
  enc_tw(token_write_action(in_dark_media, already_set))

def enc_cv(v: ContrastVerdict) -> Nat:
  match v:
    case CvMissingTokens{}: 0n
    case CvPass{}: 1n
    case CvFailBase{}: 2n
    case CvFailDark{}: 3n
    case CvFailBoth{}: 4n

def probe_contrast_verdict(base_tokens_ok: Bool, has_dark: Bool, dark_tokens_ok: Bool, base_pass: Bool, dark_pass: Bool) -> Nat:
  enc_cv(contrast_verdict(base_tokens_ok, has_dark, dark_tokens_ok, base_pass, dark_pass))

def probe_contrast_passed(base_tokens_ok: Bool, has_dark: Bool, dark_tokens_ok: Bool, base_pass: Bool, dark_pass: Bool) -> Bool:
  contrast_passed(contrast_verdict(base_tokens_ok, has_dark, dark_tokens_ok, base_pass, dark_pass))

def enc_rv(v: RotationVerdict) -> Nat:
  match v:
    case RvFirstIssue{}: 0n
    case RvPass{}: 1n
    case RvFailReused{}: 2n
    case RvFailResidue{}: 3n
    case RvFailTooClose{}: 4n

def probe_rotation_verdict(has_priors: Bool, reused: Bool, has_residue: Bool, delta_e_ok: Bool) -> Nat:
  enc_rv(rotation_verdict(has_priors, reused, has_residue, delta_e_ok))
