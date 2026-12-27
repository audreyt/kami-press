import Base
import ./kernel.bend as K
import ./LAWS.bend as L

def L.unagreed_roll_cannot_speak(size, rows): {==}
def L.empty_roll_cannot_speak(rows): {==}
def L.missing_slot_holds(n): {==}
def L.extra_slot_holds(row, rest): {==}
def L.no_reply_is_not_support(lang, src): {==}
def L.dissent_is_not_support(lang, src): {==}
def L.declining_is_not_support(lang, src): {==}
def L.abstention_is_not_support(lang, src): {==}
def L.unknown_is_not_support(lang, src): {==}
def L.yes_requires_language_and_source(lang, src): {==}
def L.challenge_suspends_prior_credit(prior): {==}
def L.correction_counts_only_replacement(prior, replacement): {==}
def L.one_yes_covers_one_slot(n, slot, rest): {==}

def no_override(voice: Bool, slot: Bool, +tail: Bool) -> {Bool.and(Bool.and(voice, Bool.and(slot, tail)), Bool.not(tail)) == False{} : Bool}:
  match voice:
    case False{}: {==}
    case True{}:
      match slot:
        case False{}: {==}
        case True{}:
          match tail:
            case False{}: {==}
            case True{}: {==}

def L.a_held_tail_cannot_be_outvoted(n, slot, reading, rest):
  no_override(K.counts(reading), K.same(slot, 1n+n), K.covered(1n+n, rest))

def false_tail(b: Bool) -> {Bool.and(b, False{}) == False{} : Bool}:
  match b:
    case True{}: {==}
    case False{}: {==}

def L.duplicate_is_not_coverage(reading): false_tail(K.counts(reading))
def L.flood_both_yes(): {==}
def L.flood_with_dissent(): {==}
def L.flood_yes_corrected_to_dissent(): {==}
