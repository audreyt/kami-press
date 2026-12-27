import Base
import ./kernel.bend as K
import ./LAWS.bend as L

def expired(n: Nat) -> {Nat.is_lt(Nat.add(6n, n), 6n) == False{} : Bool}:
  match n:
    case 0n: {==}
    case 1n+_: {==}

def L.sunset_stops_every_act(elapsed, relief, room):
  match relief:
    case False{}: {==}
    case True{}:
      match room:
        case False{}: {==}
        case True{}: expired(elapsed)

def L.no_expansion(weeks, room): {==}
def L.cap_stops_relief(weeks): {==}
def L.relief_window(weeks): {==}
def L.histories_block_export(docket, rows): {==}
def L.empty_docket(): {==}
def L.surplus_receipt(row, rest): {==}
def L.missing_receipt(n): {==}
def L.check_the_entire_docket(n, rows): {==}
def L.appeal_adds_one_duty(n, rows): {==}
def L.neither_fails(n, slot, rest): {==}
def L.both_fail(n, slot, rest): {==}
def L.handover_step(n, slot, rest): {==}
def L.resolution_step(n, slot, rest): {==}

def same_slot(+n: Nat) -> {Nat.is_eq(n, n) == True{} : Bool}:
  match n:
    case 0n: {==}
    case 1n+p: same_slot(p)

def aligned(+n: Nat, +tail: Bool) -> {Bool.and(Nat.is_eq(n, n), tail) == tail : Bool}:
  %Equal.sym(Bool, Nat.is_eq(n, n), True{}, same_slot(n))
    : {Bool.and(_, tail) == tail : Bool}
  {==}

def L.settling_appeal_preserves_earlier_duties(n, handed, rest):
  match handed:
    case False{}: aligned(n, K.reconcile(n, rest))
    case True{}: aligned(n, K.reconcile(n, rest))

def distinct(+n: Nat) -> {Nat.is_eq(n, 1n+n) == False{} : Bool}:
  match n:
    case 0n: {==}
    case 1n+p: distinct(p)

def L.previous_slot_cannot_take_appeal(n, rest):
  %Equal.sym(Bool, Nat.is_eq(n, 1n+n), False{}, distinct(n))
    : {Bool.and(_, K.reconcile(1n+n, rest)) == False{} : Bool}
  {==}

def L.switch_off(): {==}
def L.old_manifest_fails(): {==}
def L.appeal_received(): {==}
def L.duplicate_hides_appeal(): {==}
def L.appeal_counted_twice(): {==}
