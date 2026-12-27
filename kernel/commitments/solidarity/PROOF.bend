import Base
import ./kernel.bend as K
import ./LAWS.bend as L

def L.renters_first(v, r, o): {==}
def L.owners_first(v, o, r): {==}

def L.matching_endorsements_count(v):
  match v:
    case 0n: {==}
    case 1n+p: L.matching_endorsements_count(p)

def L.one_group_cannot_sign_twice(v, group, x, y):
  match group:
    case K.Renters{}: {==}
    case K.Owners{}: {==}

def L.silent_first(v, other): {==}

def L.silent_second(v, other):
  match other:
    case K.Silent{}: {==}
    case K.Oppose{}: {==}
    case K.Endorse{_, _}: {==}

def L.opposition_first(v, other): {==}

def L.opposition_second(v, other):
  match other:
    case K.Silent{}: {==}
    case K.Oppose{}: {==}
    case K.Endorse{_, _}: {==}

def L.dropping_renters_earns_nothing(v, owners, a, b): {==}

def L.dropping_owners_earns_nothing(v, renters, a, b):
  match renters:
    case False{}: {==}
    case True{}: {==}

def L.flood_shared_remedy(): {==}
def L.flood_copied_signature(): {==}
def L.agreement_on_another_plan(): {==}

def L.local_veto(peer, item): {==}
def L.expired_peer(item): {==}
def L.warn_peers(): {==}
def L.files_stay_local(): {==}
def L.contacts_stay_local(): {==}
def L.unknown_stays_local(): {==}

def L.no_forced_move(authorised, result): {==}
def L.choice_alone_is_not_authority(result): {==}

def L.all_three_must_survive(file, consents, contacts):
  match file consents contacts:
    case False{} _ _: {==}
    case True{} False{} _: {==}
    case True{} True{} False{}: {==}
    case True{} True{} True{}: {==}

def L.chosen_handover_works(): {==}

def L.unchanged_register_is_comparable(): {==}
def L.smaller_register_cannot_reuse_version(): {==}
def L.equal_headcounts_can_hide_a_replacement(): {==}
def L.changed_register_starts_a_new_series(): {==}
def L.old_version_cannot_restart_a_series(): {==}
