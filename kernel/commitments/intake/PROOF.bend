import Base
import ./kernel.bend as K
import ./LAWS.bend as L

def L.submission_tagged(rest):
  {==}

def L.submission_embedded(rest):
  {==}

def L.submission_missing(mark):
  {==}

def L.submission_absent():
  {==}

def L.submission_zero():
  {==}

def L.submission_other():
  {==}

def L.submission_empty_text():
  {==}

def L.submission_nonempty_text(n):
  {==}

def L.missing_row_stops_every_filing(mark, filing, consent):
  {==}

def L.printed_row_stops_every_filing(n, filing, consent):
  {==}

def right_veto(b: Bool) -> {Bool.and(b, False{}) == False{} : Bool}:
  match b:
    case True{}:
      {==}
    case False{}:
      {==}

def earlier(t: Nat, lag: Nat) -> {Nat.is_lt(1n+Nat.add(t, lag), t) == False{} : Bool}:
  match t:
    case 0n:
      {==}
    case 1n+p:
      earlier(p, lag)

def later(t: Nat, lead: Nat) -> {Nat.is_le(1n+Nat.add(t, lead), t) == False{} : Bool}:
  match t:
    case 0n:
      {==}
    case 1n+p:
      later(p, lead)

def same(t: Nat) -> {Nat.is_lt(t, t) == False{} : Bool}:
  match t:
    case 0n:
      {==}
    case 1n+p:
      same(p)

def L.window_requires_newer(t, lag, hi):
  %Equal.sym(Bool, Nat.is_lt(1n+Nat.add(t, lag), t), False{}, earlier(t, lag)) : {Bool.and(_, Nat.is_le(t, hi)) == False{} : Bool}
  {==}

def L.window_requires_as_of(hi, lead, lo):
  %Equal.sym(Bool, Nat.is_le(1n+Nat.add(hi, lead), hi), False{}, later(hi, lead)) : {Bool.and(Nat.is_lt(lo, 1n+Nat.add(hi, lead)), _) == False{} : Bool}
  right_veto(Nat.is_lt(lo, 1n+Nat.add(hi, lead)))

def L.window_equal_send_denied(t, hi):
  %Equal.sym(Bool, Nat.is_lt(t, t), False{}, same(t)) : {Bool.and(_, Nat.is_le(t, hi)) == False{} : Bool}
  {==}

def L.window_first_millisecond(t):
  match t:
    case 0n:
      {==}
    case 1n+p:
      L.window_first_millisecond(p)

def L.window_future_denied():
  {==}

def L.replay_is_never_new(consent, source):
  {==}

def L.no_timestamp_no_admission(consent, source):
  {==}

def L.stale_even_if_unused_and_explicit():
  {==}

def L.new_direct_submission():
  {==}

def L.intake_unprintable(blocked, consent, arrival, source):
  {==}

def L.intake_blocked(consent, arrival, source):
  {==}

def L.intake_no_anonymous_key(other):
  {==}

def L.intake_alias_is_one(seat, edition):
  match seat edition:
    case K.Unconfirmed{} K.TextOnly{}:
      {==}
    case K.Unconfirmed{} K.Illustrated{_}:
      {==}
    case K.FirstSeat{} K.TextOnly{}:
      {==}
    case K.FirstSeat{} K.Illustrated{_}:
      {==}
    case K.SecondSeat{} K.TextOnly{}:
      {==}
    case K.SecondSeat{} K.Illustrated{_}:
      {==}

def L.intake_archive_is_text_only():
  {==}

def L.intake_image_is_separate():
  {==}

def L.intake_both_pairs():
  {==}

def L.intake_protected_needs_keys(edition, other):
  match edition:
    case K.TextOnly{}:
      {==}
    case K.Illustrated{_}:
      {==}

def L.intake_protected_explicit():
  {==}

def clearance_bit(b: Bool, failure: K.Clearance, h: {K.complete(failure) == False{} : Bool}) -> {K.complete(Bool.pick(K.Clearance, b, K.Cleared{}, failure)) == b : Bool}:
  match b:
    case True{}:
      {==}
    case False{}:
      h

def L.proxy_cannot_replace_image_grants(image):
  clearance_bit(K.independent(image), K.NeedImage{}, {==})

def L.proxy_cannot_replace_text_grants(text):
  clearance_bit(K.independent(text), K.NeedText{}, {==})

def L.unknown_proxy_cannot_file(text, edition, consent):
  {==}

def L.standing_cannot_replace_explicit(text, edition):
  {==}

def L.intake_no_approval_prefix(filing):
  match filing:
    case K.OwnWork{}:
      {==}
    case K.Protected{agent, _, _}:
      right_veto(K.recognized(agent))
    case K.Delegated{K.SameFeed{}}:
      {==}
    case K.Delegated{K.SameDocument{}}:
      {==}
    case K.Delegated{K.Unbound{}}:
      {==}

def L.intake_no_silence(filing):
  match filing:
    case K.OwnWork{}:
      {==}
    case K.Protected{agent, _, _}:
      right_veto(K.recognized(agent))
    case K.Delegated{K.SameFeed{}}:
      {==}
    case K.Delegated{K.SameDocument{}}:
      {==}
    case K.Delegated{K.Unbound{}}:
      {==}

def L.intake_excluded_source(consent):
  {==}

def L.intake_private_explicit_only(consent):
  {==}

def L.intake_speech_public():
  {==}

def L.intake_post_public():
  {==}

def L.intake_no_post_extension(consent):
  {==}

def L.intake_activity_actor(matches):
  match matches:
    case True{}:
      {==}
    case False{}:
      {==}

def L.intake_no_other_feed(matches):
  {==}

def L.public_grant_needs_publication(role, work, consent):
  {==}

def L.no_automatic_scope_without_grant(work):
  {==}

def L.intake_feed_mandate():
  {==}

def L.intake_no_feed_transfer(consent):
  {==}

def L.document_mandate():
  {==}

def L.a_feed_is_not_a_document():
  {==}
