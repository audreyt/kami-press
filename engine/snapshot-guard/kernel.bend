import Base

type SourceAction is Data:
  SaCopy{}
  SaSkipOptional{}
  SaRejectMissing{}
  SaRejectNonRegular{}

type CopyStep is Data:
  CsAccept{}
  CsRetry{}
  CsUnstable{}

type OpenStep is Data:
  OsOpen{}
  OsRetryUnstable{}
  OsFailUnstable{}

type ErrStep is Data:
  EsRetryTorn{}
  EsRethrow{}

def source_file_action(exists: Bool, regular_non_symlink: Bool, is_main: Bool, req_comp: Bool) -> SourceAction:
  match exists:
    case True{}:
      match regular_non_symlink:
        case True{}: SaCopy{}
        case False{}: SaRejectNonRegular{}
    case False{}:
      match is_main:
        case True{}: SaRejectMissing{}
        case False{}:
          match req_comp:
            case True{}: SaRejectMissing{}
            case False{}: SaSkipOptional{}

def copy_step(valid_budget: Bool, same_sig: Bool, has_next_pass: Bool) -> CopyStep:
  match valid_budget:
    case False{}: CsUnstable{}
    case True{}:
      match same_sig:
        case True{}: CsAccept{}
        case False{}:
          match has_next_pass:
            case True{}: CsRetry{}
            case False{}: CsUnstable{}

def open_step(valid_budget: Bool, stable: Bool, has_next_attempt: Bool) -> OpenStep:
  match valid_budget:
    case False{}: OsFailUnstable{}
    case True{}:
      match stable:
        case True{}: OsOpen{}
        case False{}:
          match has_next_attempt:
            case True{}: OsRetryUnstable{}
            case False{}: OsFailUnstable{}

def may_open(step: OpenStep) -> Bool:
  match step:
    case OsOpen{}: True{}
    case OsRetryUnstable{}: False{}
    case OsFailUnstable{}: False{}

def error_step(torn: Bool, has_next_attempt: Bool) -> ErrStep:
  match torn:
    case False{}: EsRethrow{}
    case True{}:
      match has_next_attempt:
        case True{}: EsRetryTorn{}
        case False{}: EsRethrow{}

def enc_source(a: SourceAction) -> Nat:
  match a:
    case SaCopy{}: 0n
    case SaSkipOptional{}: 1n
    case SaRejectMissing{}: 2n
    case SaRejectNonRegular{}: 3n

def probe_source_file_action(exists: Bool, regular_non_symlink: Bool, is_main: Bool, req_comp: Bool) -> Nat:
  enc_source(source_file_action(exists, regular_non_symlink, is_main, req_comp))

def enc_copy(c: CopyStep) -> Nat:
  match c:
    case CsAccept{}: 0n
    case CsRetry{}: 1n
    case CsUnstable{}: 2n

def probe_copy_step(valid_budget: Bool, same_sig: Bool, has_next_pass: Bool) -> Nat:
  enc_copy(copy_step(valid_budget, same_sig, has_next_pass))

def enc_open(o: OpenStep) -> Nat:
  match o:
    case OsOpen{}: 0n
    case OsRetryUnstable{}: 1n
    case OsFailUnstable{}: 2n

def probe_open_step(valid_budget: Bool, stable: Bool, has_next_attempt: Bool) -> Nat:
  enc_open(open_step(valid_budget, stable, has_next_attempt))

def probe_may_open(valid_budget: Bool, stable: Bool, has_next_attempt: Bool) -> Bool:
  may_open(open_step(valid_budget, stable, has_next_attempt))

def enc_err(e: ErrStep) -> Nat:
  match e:
    case EsRetryTorn{}: 0n
    case EsRethrow{}: 1n

def probe_error_step(torn: Bool, has_next_attempt: Bool) -> Nat:
  enc_err(error_step(torn, has_next_attempt))
