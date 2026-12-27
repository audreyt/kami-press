# PROOF.bend — proofs of every law in LAWS.bend for kernel.bend.
# Zero holes, zero axioms, zero unsafe definitions; proved by structural
# induction over NightEventList, NoteList, NatList, and Nat.

import Base
import ./LAWS.bend as L
import ./kernel.bend as K

# ---------------------------------------------------------------------------
# Basic Bool, MaybeString, & Nat lemmas
# ---------------------------------------------------------------------------

def absurd_tf(e: {True{} == False{} : Bool}) -> Empty:
  %e : {K.Bool.disc(_) : Type}
  Unit{}

def absurd_ft(e: {False{} == True{} : Bool}) -> Empty:
  %Equal.sym(Bool, False{}, True{}, e) : {K.Bool.disc(_) : Type}
  Unit{}

def absurd_snone_ssome(+d: String, e: {K.SNone{} == K.SSome{d} : K.MaybeString}) -> Empty:
  %Equal.sym(K.MaybeString, K.SNone{}, K.SSome{d}, e) : {K.MaybeString.disc(_) : Type}
  Unit{}

def subst(A: Data, P: A -> Type, +x: A, +y: A, eq: {x == y : A}, px: P(x)) -> P(y):
  %eq : P(_)
  px

def subst_sym(A: Data, P: A -> Type, +x: A, +y: A, eq: {x == y : A}, py: P(y)) -> P(x):
  %Equal.sym(A, x, y, eq) : P(_)
  py

def or_true_r(+a: Bool) -> {Bool.or(a, True{}) == True{} : Bool}:
  match a:
    case False{}:
      {==}
    case True{}:
      {==}

def or_true_of_r(+a: Bool, +b: Bool, eb: {b == True{} : Bool}) -> {Bool.or(a, b) == True{} : Bool}:
  %Equal.sym(Bool, b, True{}, eb) : {Bool.or(a, _) == True{} : Bool}
  or_true_r(a)

def or_true_of_l(+a: Bool, +b: Bool, ea: {a == True{} : Bool}) -> {Bool.or(a, b) == True{} : Bool}:
  %Equal.sym(Bool, a, True{}, ea) : {Bool.or(_, b) == True{} : Bool}
  {==}

def dup_bool_eq(+x: Bool, +y: Bool, e: {x == y : Bool}, R: Type,
  k: {x == y : Bool} -> {x == y : Bool} -> R) -> R:
  match x y:
    case False{} False{}:
      k({==})({==})
    case True{} True{}:
      k({==})({==})
    case True{} False{}:
      Empty.absurd(R, absurd_tf(e))
    case False{} True{}:
      Empty.absurd(R, absurd_ft(e))

def and_true_split(+a: Bool, +b: Bool, h: {Bool.and(a, b) == True{} : Bool}, R: Type,
  k: {a == True{} : Bool} -> {b == True{} : Bool} -> R) -> R:
  match a:
    case True{}:
      k({==})(h)
    case False{}:
      Empty.absurd(R, absurd_ft(h))

def or_false_split(+a: Bool, +b: Bool, h: {Bool.or(a, b) == False{} : Bool}, R: Type,
  k: {a == False{} : Bool} -> {b == False{} : Bool} -> R) -> R:
  match a:
    case False{}:
      k({==})(h)
    case True{}:
      Empty.absurd(R, absurd_tf(h))

def and_elim_l(+a: Bool, +b: Bool, e: {Bool.and(a, b) == True{} : Bool}) -> {a == True{} : Bool}:
  match a:
    case True{}:
      {==}
    case False{}:
      Empty.absurd({False{} == True{} : Bool}, absurd_ft(e))

def and_elim_r(+a: Bool, +b: Bool, e: {Bool.and(a, b) == True{} : Bool}) -> {b == True{} : Bool}:
  match a:
    case True{}:
      e
    case False{}:
      Empty.absurd({b == True{} : Bool}, absurd_ft(e))

def and_intro(+a: Bool, +b: Bool, ea: {a == True{} : Bool}, eb: {b == True{} : Bool}) -> {Bool.and(a, b) == True{} : Bool}:
  %Equal.sym(Bool, a, True{}, ea) : {Bool.and(_, b) == True{} : Bool}
  %Equal.sym(Bool, b, True{}, eb) : {Bool.and(True{}, _) == True{} : Bool}
  {==}

def or_false_l(+a: Bool, +b: Bool, ea: {a == False{} : Bool}, eb: {b == False{} : Bool}) -> {Bool.or(a, b) == False{} : Bool}:
  %Equal.sym(Bool, a, False{}, ea) : {Bool.or(_, b) == False{} : Bool}
  %Equal.sym(Bool, b, False{}, eb) : {Bool.or(False{}, _) == False{} : Bool}
  {==}

def or_elim_false_r(+a: Bool, +b: Bool, e: {Bool.or(a, b) == False{} : Bool}) -> {b == False{} : Bool}:
  match a:
    case False{}:
      e
    case True{}:
      Empty.absurd({b == False{} : Bool}, absurd_tf(e))

def not_true_is_false(+b: Bool, e: {Bool.not(b) == True{} : Bool}) -> {b == False{} : Bool}:
  match b:
    case False{}:
      {==}
    case True{}:
      Empty.absurd({True{} == False{} : Bool}, absurd_ft(e))

def nat_eq_refl(+a: Nat) -> {Nat.is_eq(a, a) == True{} : Bool}:
  match a:
    case 0n:
      {==}
    case 1n+p:
      nat_eq_refl(p)

def nat_eq_sym(+a: Nat, +b: Nat) -> {Nat.is_eq(a, b) == Nat.is_eq(b, a) : Bool}:
  match a b:
    case 0n 0n:
      {==}
    case 0n 1n+bp:
      {==}
    case 1n+ap 0n:
      {==}
    case 1n+ap 1n+bp:
      nat_eq_sym(ap, bp)

def nat_succ_cong(+a: Nat, +b: Nat, e: {a == b : Nat}) -> {1n+a == 1n+b : Nat}:
  %Equal.sym(Nat, a, b, e) : {1n+_ == 1n+b : Nat}
  {==}

def nat_eq_sound(+a: Nat, +b: Nat, e: {Nat.is_eq(a, b) == True{} : Bool}) -> {a == b : Nat}:
  match a b:
    case 0n 0n:
      {==}
    case 0n 1n+bp:
      Empty.absurd({0n == 1n+bp : Nat}, absurd_ft(e))
    case 1n+ap 0n:
      Empty.absurd({1n+ap == 0n : Nat}, absurd_ft(e))
    case 1n+ap 1n+bp:
      nat_succ_cong(ap, bp, nat_eq_sound(ap, bp, e))

def nat_eq_false_sym(+a: Nat, +b: Nat, e: {Nat.is_eq(a, b) == False{} : Bool}) -> {Nat.is_eq(b, a) == False{} : Bool}:
  %nat_eq_sym(a, b) : {_ == False{} : Bool}
  e

def nat_eq_true_of_eq(+y: Nat, +z: Nat, eq: {y == z : Nat}) -> {Nat.is_eq(y, z) == True{} : Bool}:
  %Equal.sym(Nat, y, z, eq) : {Nat.is_eq(_, z) == True{} : Bool}
  nat_eq_refl(z)

def nat_eq_contra(+x: Nat, +y: Nat, +z: Nat,
  exy: {Nat.is_eq(x, y) == True{} : Bool},
  exz: {Nat.is_eq(x, z) == True{} : Bool},
  hyz: {Nat.is_eq(y, z) == False{} : Bool}
) -> Empty:
  eq1 = nat_eq_sound(x, y, exy)
  eq2 = nat_eq_sound(x, z, exz)
  eq_yz = Equal.trans(Nat, y, x, z, Equal.sym(Nat, x, y, eq1), eq2)
  eq_true = nat_eq_true_of_eq(y, z, eq_yz)
  absurd_tf(Equal.trans(Bool, True{}, Nat.is_eq(y, z), False{}, Equal.sym(Bool, Nat.is_eq(y, z), True{}, eq_true), hyz))

# ---------------------------------------------------------------------------
# NatList and NoteList lemmas (hasNat, hasNote, lookup)
# ---------------------------------------------------------------------------

def hasNat_addNat_self_aux(+xs: K.NatList, +x: Nat, +b: Bool, eb: {b == K.hasNat(xs, x) : Bool})
  -> {K.hasNat(Bool.pick(K.NatList, b, xs, K.NCon{x, xs}), x) == True{} : Bool}:
  match b:
    case True{}:
      Equal.sym(Bool, True{}, K.hasNat(xs, x), eb)
    case False{}:
      %Equal.sym(Bool, Nat.is_eq(x, x), True{}, nat_eq_refl(x))
        : {Bool.or(_, K.hasNat(xs, x)) == True{} : Bool}
      {==}

def hasNat_addNat_self(+xs: K.NatList, +x: Nat) -> {K.hasNat(K.addNat(xs, x), x) == True{} : Bool}:
  hasNat_addNat_self_aux(xs, x, K.hasNat(xs, x), {==})

def hasNat_addNat_keep_aux(+xs: K.NatList, +y: Nat, +x: Nat, +b: Bool, hx: {K.hasNat(xs, x) == True{} : Bool})
  -> {K.hasNat(Bool.pick(K.NatList, b, xs, K.NCon{y, xs}), x) == True{} : Bool}:
  match b:
    case True{}:
      hx
    case False{}:
      %Equal.sym(Bool, K.hasNat(xs, x), True{}, hx)
        : {Bool.or(Nat.is_eq(y, x), _) == True{} : Bool}
      or_true_r(Nat.is_eq(y, x))

def hasNat_addNat_keep(+xs: K.NatList, +y: Nat, +x: Nat, hx: {K.hasNat(xs, x) == True{} : Bool})
  -> {K.hasNat(K.addNat(xs, y), x) == True{} : Bool}:
  hasNat_addNat_keep_aux(xs, y, x, K.hasNat(xs, y), hx)

def hasNote_snoc_self(+xs: K.NoteList, +id: Nat, +d: String)
  -> {K.hasNote(K.snocNote(xs, K.Note{id, d}), id) == True{} : Bool}:
  match xs:
    case K.MNil{}:
      %Equal.sym(Bool, Nat.is_eq(id, id), True{}, nat_eq_refl(id))
        : {Bool.or(_, False{}) == True{} : Bool}
      {==}
    case K.MCon{head, tail}:
      match head:
        case K.Note{nid, dir}:
          %Equal.sym(Bool, K.hasNote(K.snocNote(tail, K.Note{id, d}), id), True{}, hasNote_snoc_self(tail, id, d))
            : {Bool.or(Nat.is_eq(nid, id), _) == True{} : Bool}
          or_true_r(Nat.is_eq(nid, id))

def hasNote_snoc_keep_aux(
  +nid: Nat, +tail: K.NoteList, +n: K.Note, +id: Nat,
  +b: Bool, eb: {b == Nat.is_eq(nid, id) : Bool},
  h: {Bool.or(b, K.hasNote(tail, id)) == True{} : Bool},
  ih: {K.hasNote(tail, id) == True{} : Bool} -> {K.hasNote(K.snocNote(tail, n), id) == True{} : Bool}
) -> {Bool.or(b, K.hasNote(K.snocNote(tail, n), id)) == True{} : Bool}:
  match b:
    case True{}:
      {==}
    case False{}:
      ih(h)

def hasNote_snoc_keep(+xs: K.NoteList, +n: K.Note, +id: Nat, h: {K.hasNote(xs, id) == True{} : Bool})
  -> {K.hasNote(K.snocNote(xs, n), id) == True{} : Bool}:
  match xs:
    case K.MNil{}:
      Empty.absurd({K.hasNote(K.snocNote(K.MNil{}, n), id) == True{} : Bool}, absurd_ft(h))
    case K.MCon{head, tail}:
      match head:
        case K.Note{nid, dir}:
          hasNote_snoc_keep_aux(nid, tail, n, id, Nat.is_eq(nid, id), {==}, h,
            ht => hasNote_snoc_keep(tail, n, id, ht))

def hasNote_snoc_other_false(
  +xs: K.NoteList, +nid: Nat, +d: String, +id: Nat,
  hxs: {K.hasNote(xs, id) == False{} : Bool},
  hne: {Nat.is_eq(nid, id) == False{} : Bool}
) -> {K.hasNote(K.snocNote(xs, K.Note{nid, d}), id) == False{} : Bool}:
  match xs:
    case K.MNil{}:
      %Equal.sym(Bool, Nat.is_eq(nid, id), False{}, hne)
        : {Bool.or(_, False{}) == False{} : Bool}
      {==}
    case K.MCon{head, tail}:
      match head:
        case K.Note{hid, hdir}:
          or_false_split(Nat.is_eq(hid, id), K.hasNote(tail, id), hxs,
            {K.hasNote(K.snocNote(K.MCon{K.Note{hid, hdir}, tail}, K.Note{nid, d}), id) == False{} : Bool},
            e1 => e2 => or_false_l(Nat.is_eq(hid, id), K.hasNote(K.snocNote(tail, K.Note{nid, d}), id),
              e1, hasNote_snoc_other_false(tail, nid, d, id, e2, hne)))

def hasNote_remove_self_aux(
  +nid: Nat, +dir: String, +tail: K.NoteList, +id: Nat,
  +b: Bool, eb: {b == Nat.is_eq(nid, id) : Bool},
  ih: {K.hasNote(K.removeNote(tail, id), id) == False{} : Bool}
) -> {K.hasNote(Bool.pick(K.NoteList, b, K.removeNote(tail, id), K.MCon{K.Note{nid, dir}, K.removeNote(tail, id)}), id) == False{} : Bool}:
  match b:
    case True{}:
      ih
    case False{}:
      or_false_l(Nat.is_eq(nid, id), K.hasNote(K.removeNote(tail, id), id),
        Equal.sym(Bool, False{}, Nat.is_eq(nid, id), eb), ih)

def hasNote_remove_self(+xs: K.NoteList, +id: Nat) -> {K.hasNote(K.removeNote(xs, id), id) == False{} : Bool}:
  match xs:
    case K.MNil{}:
      {==}
    case K.MCon{head, tail}:
      match head:
        case K.Note{nid, dir}:
          hasNote_remove_self_aux(nid, dir, tail, id, Nat.is_eq(nid, id), {==}, hasNote_remove_self(tail, id))

def hasNote_remove_other_aux(
  +nid: Nat, +dir: String, +tail: K.NoteList, +wid: Nat, +id: Nat,
  +bw: Bool, ebw: {bw == Nat.is_eq(nid, wid) : Bool},
  +bi: Bool, ebi: {bi == Nat.is_eq(nid, id) : Bool},
  h: {Bool.or(bi, K.hasNote(tail, id)) == True{} : Bool},
  hne: {Nat.is_eq(wid, id) == False{} : Bool},
  ih: {K.hasNote(tail, id) == True{} : Bool} -> {Nat.is_eq(wid, id) == False{} : Bool} -> {K.hasNote(K.removeNote(tail, wid), id) == True{} : Bool}
) -> {K.hasNote(Bool.pick(K.NoteList, bw, K.removeNote(tail, wid), K.MCon{K.Note{nid, dir}, K.removeNote(tail, wid)}), id) == True{} : Bool}:
  match bw bi:
    case True{} True{}:
      Empty.absurd({K.hasNote(K.removeNote(tail, wid), id) == True{} : Bool},
        nat_eq_contra(nid, wid, id,
          Equal.sym(Bool, True{}, Nat.is_eq(nid, wid), ebw),
          Equal.sym(Bool, True{}, Nat.is_eq(nid, id), ebi),
          hne))
    case True{} False{}:
      ih(h)(hne)
    case False{} True{}:
      %Equal.sym(Bool, Nat.is_eq(nid, id), True{}, Equal.sym(Bool, True{}, Nat.is_eq(nid, id), ebi))
        : {Bool.or(_, K.hasNote(K.removeNote(tail, wid), id)) == True{} : Bool}
      {==}
    case False{} False{}:
      %Equal.sym(Bool, K.hasNote(K.removeNote(tail, wid), id), True{}, ih(h)(hne))
        : {Bool.or(Nat.is_eq(nid, id), _) == True{} : Bool}
      or_true_r(Nat.is_eq(nid, id))

def hasNote_remove_other(
  +xs: K.NoteList, +wid: Nat, +id: Nat,
  h: {K.hasNote(xs, id) == True{} : Bool},
  hne: {Nat.is_eq(wid, id) == False{} : Bool}
) -> {K.hasNote(K.removeNote(xs, wid), id) == True{} : Bool}:
  match xs:
    case K.MNil{}:
      Empty.absurd({False{} == True{} : Bool}, absurd_ft(h))
    case K.MCon{head, tail}:
      match head:
        case K.Note{nid, dir}:
          hasNote_remove_other_aux(nid, dir, tail, wid, id,
            Nat.is_eq(nid, wid), {==}, Nat.is_eq(nid, id), {==}, h, hne,
            ht => hne2 => hasNote_remove_other(tail, wid, id, ht, hne2))

def hasNote_remove_false_aux(
  +nid: Nat, +dir: String, +tail: K.NoteList, +wid: Nat, +id: Nat,
  +bw: Bool,
  he1: {Nat.is_eq(nid, id) == False{} : Bool},
  ih: {K.hasNote(K.removeNote(tail, wid), id) == False{} : Bool}
) -> {K.hasNote(Bool.pick(K.NoteList, bw, K.removeNote(tail, wid), K.MCon{K.Note{nid, dir}, K.removeNote(tail, wid)}), id) == False{} : Bool}:
  match bw:
    case True{}:
      ih
    case False{}:
      or_false_l(Nat.is_eq(nid, id), K.hasNote(K.removeNote(tail, wid), id), he1, ih)

def hasNote_remove_false(
  +xs: K.NoteList, +wid: Nat, +id: Nat,
  h: {K.hasNote(xs, id) == False{} : Bool}
) -> {K.hasNote(K.removeNote(xs, wid), id) == False{} : Bool}:
  match xs:
    case K.MNil{}:
      {==}
    case K.MCon{head, tail}:
      match head:
        case K.Note{nid, dir}:
          or_false_split(Nat.is_eq(nid, id), K.hasNote(tail, id), h,
            {K.hasNote(K.removeNote(K.MCon{K.Note{nid, dir}, tail}, wid), id) == False{} : Bool},
            e1 => e2 => hasNote_remove_false_aux(nid, dir, tail, wid, id, Nat.is_eq(nid, wid), e1,
              hasNote_remove_false(tail, wid, id, e2)))

# ---------------------------------------------------------------------------
# lookup lemmas (content-level preservation)
# ---------------------------------------------------------------------------

def lookup_of_hasNote_false_step(
  +nid: Nat, +dir: String, +tail: K.NoteList, +id: Nat,
  e1: {Nat.is_eq(nid, id) == False{} : Bool},
  ih: {K.lookup(tail, id) == K.SNone{} : K.MaybeString}
) -> {Bool.pick(K.MaybeString, Nat.is_eq(nid, id), K.SSome{dir}, K.lookup(tail, id)) == K.SNone{} : K.MaybeString}:
  %Equal.sym(Bool, Nat.is_eq(nid, id), False{}, e1)
    : {Bool.pick(K.MaybeString, _, K.SSome{dir}, K.lookup(tail, id)) == K.SNone{} : K.MaybeString}
  ih

def lookup_of_hasNote_false(
  +xs: K.NoteList, +id: Nat,
  habs: {K.hasNote(xs, id) == False{} : Bool}
) -> {K.lookup(xs, id) == K.SNone{} : K.MaybeString}:
  match xs:
    case K.MNil{}:
      {==}
    case K.MCon{head, tail}:
      match head:
        case K.Note{nid, dir}:
          or_false_split(Nat.is_eq(nid, id), K.hasNote(tail, id), habs,
            {K.lookup(K.MCon{K.Note{nid, dir}, tail}, id) == K.SNone{} : K.MaybeString},
            e1 => e2 => lookup_of_hasNote_false_step(nid, dir, tail, id, e1, lookup_of_hasNote_false(tail, id, e2)))

def hasNote_of_lookup_some_aux(
  +dir: String, +tail: K.NoteList, +id: Nat, +d: String,
  +b: Bool,
  h: {Bool.pick(K.MaybeString, b, K.SSome{dir}, K.lookup(tail, id)) == K.SSome{d} : K.MaybeString},
  ih: {K.lookup(tail, id) == K.SSome{d} : K.MaybeString} -> {K.hasNote(tail, id) == True{} : Bool}
) -> {Bool.or(b, K.hasNote(tail, id)) == True{} : Bool}:
  match b:
    case True{}:
      {==}
    case False{}:
      ih(h)

def hasNote_of_lookup_some(
  +xs: K.NoteList, +id: Nat, +d: String,
  h: {K.lookup(xs, id) == K.SSome{d} : K.MaybeString}
) -> {K.hasNote(xs, id) == True{} : Bool}:
  match xs:
    case K.MNil{}:
      Empty.absurd({False{} == True{} : Bool}, absurd_snone_ssome(d, h))
    case K.MCon{head, tail}:
      match head:
        case K.Note{nid, dir}:
          hasNote_of_lookup_some_aux(dir, tail, id, d, Nat.is_eq(nid, id), h,
            ht => hasNote_of_lookup_some(tail, id, d, ht))

def lookup_snoc_new_step(
  +nid: Nat, +dir: String, +tail: K.NoteList, +id: Nat, +d: String,
  e1: {Nat.is_eq(nid, id) == False{} : Bool},
  ih: {K.lookup(K.snocNote(tail, K.Note{id, d}), id) == K.SSome{d} : K.MaybeString}
) -> {Bool.pick(K.MaybeString, Nat.is_eq(nid, id), K.SSome{dir}, K.lookup(K.snocNote(tail, K.Note{id, d}), id)) == K.SSome{d} : K.MaybeString}:
  %Equal.sym(Bool, Nat.is_eq(nid, id), False{}, e1)
    : {Bool.pick(K.MaybeString, _, K.SSome{dir}, K.lookup(K.snocNote(tail, K.Note{id, d}), id)) == K.SSome{d} : K.MaybeString}
  ih

def lookup_snoc_new(
  +xs: K.NoteList, +id: Nat, +d: String,
  habs: {K.hasNote(xs, id) == False{} : Bool}
) -> {K.lookup(K.snocNote(xs, K.Note{id, d}), id) == K.SSome{d} : K.MaybeString}:
  match xs:
    case K.MNil{}:
      %Equal.sym(Bool, Nat.is_eq(id, id), True{}, nat_eq_refl(id))
        : {Bool.pick(K.MaybeString, _, K.SSome{d}, K.SNone{}) == K.SSome{d} : K.MaybeString}
      {==}
    case K.MCon{head, tail}:
      match head:
        case K.Note{nid, dir}:
          or_false_split(Nat.is_eq(nid, id), K.hasNote(tail, id), habs,
            {K.lookup(K.snocNote(K.MCon{K.Note{nid, dir}, tail}, K.Note{id, d}), id) == K.SSome{d} : K.MaybeString},
            e1 => e2 => lookup_snoc_new_step(nid, dir, tail, id, d, e1, lookup_snoc_new(tail, id, d, e2)))

def lookup_snoc_keep_aux(
  +dir: String, +tail: K.NoteList, +n: K.Note, +id: Nat, +d: String,
  +b: Bool,
  h: {Bool.pick(K.MaybeString, b, K.SSome{dir}, K.lookup(tail, id)) == K.SSome{d} : K.MaybeString},
  ih: {K.lookup(tail, id) == K.SSome{d} : K.MaybeString} -> {K.lookup(K.snocNote(tail, n), id) == K.SSome{d} : K.MaybeString}
) -> {Bool.pick(K.MaybeString, b, K.SSome{dir}, K.lookup(K.snocNote(tail, n), id)) == K.SSome{d} : K.MaybeString}:
  match b:
    case True{}:
      h
    case False{}:
      ih(h)

def lookup_snoc_keep(
  +xs: K.NoteList, +n: K.Note, +id: Nat, +d: String,
  h: {K.lookup(xs, id) == K.SSome{d} : K.MaybeString}
) -> {K.lookup(K.snocNote(xs, n), id) == K.SSome{d} : K.MaybeString}:
  match xs:
    case K.MNil{}:
      Empty.absurd({K.lookup(K.snocNote(K.MNil{}, n), id) == K.SSome{d} : K.MaybeString}, absurd_snone_ssome(d, h))
    case K.MCon{head, tail}:
      match head:
        case K.Note{nid, dir}:
          lookup_snoc_keep_aux(dir, tail, n, id, d, Nat.is_eq(nid, id), h,
            ht => lookup_snoc_keep(tail, n, id, d, ht))

def lookup_remove_other_aux(
  +nid: Nat, +dir: String, +tail: K.NoteList, +wid: Nat, +id: Nat, +d: String,
  +bw: Bool, ebw: {bw == Nat.is_eq(nid, wid) : Bool},
  +bi: Bool, ebi: {bi == Nat.is_eq(nid, id) : Bool},
  h: {Bool.pick(K.MaybeString, bi, K.SSome{dir}, K.lookup(tail, id)) == K.SSome{d} : K.MaybeString},
  hne: {Nat.is_eq(wid, id) == False{} : Bool},
  ih: {K.lookup(tail, id) == K.SSome{d} : K.MaybeString} -> {Nat.is_eq(wid, id) == False{} : Bool} -> {K.lookup(K.removeNote(tail, wid), id) == K.SSome{d} : K.MaybeString}
) -> {K.lookup(Bool.pick(K.NoteList, bw, K.removeNote(tail, wid), K.MCon{K.Note{nid, dir}, K.removeNote(tail, wid)}), id) == K.SSome{d} : K.MaybeString}:
  match bw bi:
    case True{} True{}:
      Empty.absurd({K.lookup(K.removeNote(tail, wid), id) == K.SSome{d} : K.MaybeString},
        nat_eq_contra(nid, wid, id,
          Equal.sym(Bool, True{}, Nat.is_eq(nid, wid), ebw),
          Equal.sym(Bool, True{}, Nat.is_eq(nid, id), ebi),
          hne))
    case True{} False{}:
      ih(h)(hne)
    case False{} True{}:
      %Equal.sym(Bool, Nat.is_eq(nid, id), True{}, Equal.sym(Bool, True{}, Nat.is_eq(nid, id), ebi))
        : {Bool.pick(K.MaybeString, _, K.SSome{dir}, K.lookup(K.removeNote(tail, wid), id)) == K.SSome{d} : K.MaybeString}
      h
    case False{} False{}:
      %Equal.sym(Bool, Nat.is_eq(nid, id), False{}, Equal.sym(Bool, False{}, Nat.is_eq(nid, id), ebi))
        : {Bool.pick(K.MaybeString, _, K.SSome{dir}, K.lookup(K.removeNote(tail, wid), id)) == K.SSome{d} : K.MaybeString}
      ih(h)(hne)

def lookup_remove_other(
  +xs: K.NoteList, +wid: Nat, +id: Nat, +d: String,
  h: {K.lookup(xs, id) == K.SSome{d} : K.MaybeString},
  hne: {Nat.is_eq(wid, id) == False{} : Bool}
) -> {K.lookup(K.removeNote(xs, wid), id) == K.SSome{d} : K.MaybeString}:
  match xs:
    case K.MNil{}:
      Empty.absurd({K.SNone{} == K.SSome{d} : K.MaybeString}, absurd_snone_ssome(d, h))
    case K.MCon{head, tail}:
      match head:
        case K.Note{nid, dir}:
          lookup_remove_other_aux(nid, dir, tail, wid, id, d,
            Nat.is_eq(nid, wid), {==}, Nat.is_eq(nid, id), {==}, h, hne,
            ht => hne2 => lookup_remove_other(tail, wid, id, d, ht, hne2))

# ---------------------------------------------------------------------------
# Uniqueness lemmas
# ---------------------------------------------------------------------------

def unique_snoc_step(
  +nid: Nat, +dir: String, +tail: K.NoteList, +id: Nat, +d: String,
  u1_raw: {Bool.not(K.hasNote(tail, nid)) == True{} : Bool},
  u2: {K.uniqueNotes(tail) == True{} : Bool},
  a1: {Nat.is_eq(nid, id) == False{} : Bool},
  a2: {K.hasNote(tail, id) == False{} : Bool},
  ih: {K.uniqueNotes(tail) == True{} : Bool} -> {K.hasNote(tail, id) == False{} : Bool} -> {K.uniqueNotes(K.snocNote(tail, K.Note{id, d})) == True{} : Bool}
) -> {K.uniqueNotes(K.snocNote(K.MCon{K.Note{nid, dir}, tail}, K.Note{id, d})) == True{} : Bool}:
  u1 = not_true_is_false(K.hasNote(tail, nid), u1_raw)
  hne = nat_eq_false_sym(nid, id, a1)
  hnot = hasNote_snoc_other_false(tail, id, d, nid, u1, hne)
  %Equal.sym(Bool, K.hasNote(K.snocNote(tail, K.Note{id, d}), nid), False{}, hnot)
    : {Bool.and(Bool.not(_), K.uniqueNotes(K.snocNote(tail, K.Note{id, d}))) == True{} : Bool}
  ih(u2)(a2)

def unique_snoc(
  +xs: K.NoteList, +id: Nat, +d: String,
  hu: {K.uniqueNotes(xs) == True{} : Bool},
  habs: {K.hasNote(xs, id) == False{} : Bool}
) -> {K.uniqueNotes(K.snocNote(xs, K.Note{id, d})) == True{} : Bool}:
  match xs:
    case K.MNil{}:
      {==}
    case K.MCon{head, tail}:
      match head:
        case K.Note{nid, dir}:
          and_true_split(Bool.not(K.hasNote(tail, nid)), K.uniqueNotes(tail), hu,
            {K.uniqueNotes(K.snocNote(K.MCon{K.Note{nid, dir}, tail}, K.Note{id, d})) == True{} : Bool},
            u1_raw => u2 => or_false_split(Nat.is_eq(nid, id), K.hasNote(tail, id), habs,
              {K.uniqueNotes(K.snocNote(K.MCon{K.Note{nid, dir}, tail}, K.Note{id, d})) == True{} : Bool},
              a1 => a2 => unique_snoc_step(nid, dir, tail, id, d, u1_raw, u2, a1, a2,
                u2b => a2b => unique_snoc(tail, id, d, u2b, a2b))))

def unique_remove_aux(
  +nid: Nat, +dir: String, +tail: K.NoteList, +wid: Nat,
  +bw: Bool,
  u1: {K.hasNote(tail, nid) == False{} : Bool},
  ih: {K.uniqueNotes(K.removeNote(tail, wid)) == True{} : Bool}
) -> {K.uniqueNotes(Bool.pick(K.NoteList, bw, K.removeNote(tail, wid), K.MCon{K.Note{nid, dir}, K.removeNote(tail, wid)})) == True{} : Bool}:
  match bw:
    case True{}:
      ih
    case False{}:
      hrem = hasNote_remove_false(tail, wid, nid, u1)
      %Equal.sym(Bool, K.hasNote(K.removeNote(tail, wid), nid), False{}, hrem)
        : {Bool.and(Bool.not(_), K.uniqueNotes(K.removeNote(tail, wid))) == True{} : Bool}
      ih

def unique_remove(
  +xs: K.NoteList, +wid: Nat,
  hu: {K.uniqueNotes(xs) == True{} : Bool}
) -> {K.uniqueNotes(K.removeNote(xs, wid)) == True{} : Bool}:
  match xs:
    case K.MNil{}:
      {==}
    case K.MCon{head, tail}:
      match head:
        case K.Note{nid, dir}:
          and_true_split(Bool.not(K.hasNote(tail, nid)), K.uniqueNotes(tail), hu,
            {K.uniqueNotes(K.removeNote(K.MCon{K.Note{nid, dir}, tail}, wid)) == True{} : Bool},
            u1_raw => u2 => unique_remove_aux(nid, dir, tail, wid, Nat.is_eq(nid, wid),
              not_true_is_false(K.hasNote(tail, nid), u1_raw), unique_remove(tail, wid, u2)))

# ---------------------------------------------------------------------------
# Order (comesBefore) lemmas
# ---------------------------------------------------------------------------

def comesBefore_snoc_new_aux(
  +nid: Nat, +tail: K.NoteList, +a: Nat, +b: Nat, +db: String,
  +ba: Bool, eba: {ba == Nat.is_eq(nid, a) : Bool},
  +bb: Bool, ebb: {bb == Nat.is_eq(nid, b) : Bool},
  ha: {Bool.or(ba, K.hasNote(tail, a)) == True{} : Bool},
  hb: {Bool.or(bb, K.hasNote(tail, b)) == False{} : Bool},
  ih: {K.hasNote(tail, a) == True{} : Bool} -> {K.hasNote(tail, b) == False{} : Bool}
      -> {K.comesBefore(K.snocNote(tail, K.Note{b, db}), a, b) == True{} : Bool}
) -> {Bool.pick(Bool, ba, K.hasNote(K.snocNote(tail, K.Note{b, db}), b),
        Bool.pick(Bool, bb, False{}, K.comesBefore(K.snocNote(tail, K.Note{b, db}), a, b))) == True{} : Bool}:
  match ba bb:
    case True{} _:
      hasNote_snoc_self(tail, b, db)
    case False{} True{}:
      Empty.absurd({False{} == True{} : Bool}, absurd_tf(hb))
    case False{} False{}:
      ih(ha)(hb)

def comesBefore_snoc_new(
  +xs: K.NoteList, +a: Nat, +b: Nat, +db: String,
  ha: {K.hasNote(xs, a) == True{} : Bool},
  hb: {K.hasNote(xs, b) == False{} : Bool}
) -> {K.comesBefore(K.snocNote(xs, K.Note{b, db}), a, b) == True{} : Bool}:
  match xs:
    case K.MNil{}:
      Empty.absurd({K.comesBefore(K.snocNote(K.MNil{}, K.Note{b, db}), a, b) == True{} : Bool}, absurd_ft(ha))
    case K.MCon{head, tail}:
      match head:
        case K.Note{nid, dir}:
          comesBefore_snoc_new_aux(nid, tail, a, b, db,
            Nat.is_eq(nid, a), {==}, Nat.is_eq(nid, b), {==}, ha, hb,
            hta => htb =>
              comesBefore_snoc_new(tail, a, b, db, hta, htb))

def comesBefore_snoc_keep_aux(
  +nid: Nat, +tail: K.NoteList, +n: K.Note, +a: Nat, +b: Nat,
  +ba: Bool, +bb: Bool,
  h: {Bool.pick(Bool, ba, K.hasNote(tail, b), Bool.pick(Bool, bb, False{}, K.comesBefore(tail, a, b))) == True{} : Bool},
  ih: {K.comesBefore(tail, a, b) == True{} : Bool} -> {K.comesBefore(K.snocNote(tail, n), a, b) == True{} : Bool}
) -> {Bool.pick(Bool, ba, K.hasNote(K.snocNote(tail, n), b), Bool.pick(Bool, bb, False{}, K.comesBefore(K.snocNote(tail, n), a, b))) == True{} : Bool}:
  match ba bb:
    case True{} _:
      hasNote_snoc_keep(tail, n, b, h)
    case False{} True{}:
      Empty.absurd({False{} == True{} : Bool}, absurd_ft(h))
    case False{} False{}:
      ih(h)

def comesBefore_snoc_keep(
  +xs: K.NoteList, +n: K.Note, +a: Nat, +b: Nat,
  h: {K.comesBefore(xs, a, b) == True{} : Bool}
) -> {K.comesBefore(K.snocNote(xs, n), a, b) == True{} : Bool}:
  match xs:
    case K.MNil{}:
      Empty.absurd({K.comesBefore(K.snocNote(K.MNil{}, n), a, b) == True{} : Bool}, absurd_ft(h))
    case K.MCon{head, tail}:
      match head:
        case K.Note{nid, dir}:
          comesBefore_snoc_keep_aux(nid, tail, n, a, b, Nat.is_eq(nid, a), Nat.is_eq(nid, b), h,
            ht => comesBefore_snoc_keep(tail, n, a, b, ht))

def comesBefore_remove_other_aux(
  +nid: Nat, +dir: String, +tail: K.NoteList, +wid: Nat, +a: Nat, +b: Nat,
  +bw: Bool, ebw: {bw == Nat.is_eq(nid, wid) : Bool},
  +ba: Bool, eba: {ba == Nat.is_eq(nid, a) : Bool},
  +bb: Bool, ebb: {bb == Nat.is_eq(nid, b) : Bool},
  h: {Bool.pick(Bool, ba, K.hasNote(tail, b), Bool.pick(Bool, bb, False{}, K.comesBefore(tail, a, b))) == True{} : Bool},
  hnea: {Nat.is_eq(wid, a) == False{} : Bool},
  hneb: {Nat.is_eq(wid, b) == False{} : Bool},
  ih: {K.comesBefore(tail, a, b) == True{} : Bool} -> {Nat.is_eq(wid, a) == False{} : Bool} -> {Nat.is_eq(wid, b) == False{} : Bool} -> {K.comesBefore(K.removeNote(tail, wid), a, b) == True{} : Bool}
) -> {K.comesBefore(Bool.pick(K.NoteList, bw, K.removeNote(tail, wid), K.MCon{K.Note{nid, dir}, K.removeNote(tail, wid)}), a, b) == True{} : Bool}:
  match bw ba bb:
    case True{} True{} _:
      Empty.absurd({K.comesBefore(K.removeNote(tail, wid), a, b) == True{} : Bool},
        nat_eq_contra(nid, wid, a,
          Equal.sym(Bool, True{}, Nat.is_eq(nid, wid), ebw),
          Equal.sym(Bool, True{}, Nat.is_eq(nid, a), eba),
          hnea))
    case True{} False{} True{}:
      Empty.absurd({K.comesBefore(K.removeNote(tail, wid), a, b) == True{} : Bool}, absurd_ft(h))
    case True{} False{} False{}:
      ih(h)(hnea)(hneb)
    case False{} True{} _:
      %Equal.sym(Bool, Nat.is_eq(nid, a), True{}, Equal.sym(Bool, True{}, Nat.is_eq(nid, a), eba))
        : {Bool.pick(Bool, _, K.hasNote(K.removeNote(tail, wid), b),
            Bool.pick(Bool, Nat.is_eq(nid, b), False{}, K.comesBefore(K.removeNote(tail, wid), a, b))) == True{} : Bool}
      hasNote_remove_other(tail, wid, b, h, hneb)
    case False{} False{} True{}:
      Empty.absurd({K.comesBefore(K.MCon{K.Note{nid, dir}, K.removeNote(tail, wid)}, a, b) == True{} : Bool}, absurd_ft(h))
    case False{} False{} False{}:
      %Equal.sym(Bool, Nat.is_eq(nid, a), False{}, Equal.sym(Bool, False{}, Nat.is_eq(nid, a), eba))
        : {Bool.pick(Bool, _, K.hasNote(K.removeNote(tail, wid), b),
            Bool.pick(Bool, Nat.is_eq(nid, b), False{}, K.comesBefore(K.removeNote(tail, wid), a, b))) == True{} : Bool}
      %Equal.sym(Bool, Nat.is_eq(nid, b), False{}, Equal.sym(Bool, False{}, Nat.is_eq(nid, b), ebb))
        : {Bool.pick(Bool, _, False{}, K.comesBefore(K.removeNote(tail, wid), a, b)) == True{} : Bool}
      ih(h)(hnea)(hneb)

def comesBefore_remove_other(
  +xs: K.NoteList, +wid: Nat, +a: Nat, +b: Nat,
  h: {K.comesBefore(xs, a, b) == True{} : Bool},
  hnea: {Nat.is_eq(wid, a) == False{} : Bool},
  hneb: {Nat.is_eq(wid, b) == False{} : Bool}
) -> {K.comesBefore(K.removeNote(xs, wid), a, b) == True{} : Bool}:
  match xs:
    case K.MNil{}:
      Empty.absurd({False{} == True{} : Bool}, absurd_ft(h))
    case K.MCon{head, tail}:
      match head:
        case K.Note{nid, dir}:
          comesBefore_remove_other_aux(nid, dir, tail, wid, a, b,
            Nat.is_eq(nid, wid), {==}, Nat.is_eq(nid, a), {==}, Nat.is_eq(nid, b), {==},
            h, hnea, hneb,
            ht => ha2 => hb2 => comesBefore_remove_other(tail, wid, a, b, ht, ha2, hb2))

# ---------------------------------------------------------------------------
# Bank, preservesIds, and keepAnswered lemmas
# ---------------------------------------------------------------------------

def implies_mp(+a: Bool, +b: Bool, hi: {K.implies(a, b) == True{} : Bool}, ha: {a == True{} : Bool}) -> {b == True{} : Bool}:
  match a:
    case True{}:
      hi
    case False{}:
      Empty.absurd({b == True{} : Bool}, absurd_ft(ha))

def preservesIds_same(
  +notes: K.NoteList, +answered: K.NatList, +head: Nat, +id: Nat,
  eq: {head == id : Nat},
  hp1: {K.implies(K.hasNote(notes, head), K.hasNat(answered, head)) == True{} : Bool},
  hnote: {K.hasNote(notes, id) == True{} : Bool}
) -> {K.hasNat(answered, id) == True{} : Bool}:
  hp_id = subst(Nat, n => {K.implies(K.hasNote(notes, n), K.hasNat(answered, n)) == True{} : Bool}, head, id, eq, hp1)
  implies_mp(K.hasNote(notes, id), K.hasNat(answered, id), hp_id, hnote)

def preservesIds_lookup_aux(
  +head: Nat, +tail: K.NatList, +notes: K.NoteList, +answered: K.NatList, +id: Nat,
  +b: Bool, eb: {b == Nat.is_eq(head, id) : Bool},
  hp1: {K.implies(K.hasNote(notes, head), K.hasNat(answered, head)) == True{} : Bool},
  hp2: {K.preservesIds(tail, notes, answered) == True{} : Bool},
  hin: {Bool.or(b, K.hasNat(tail, id)) == True{} : Bool},
  hnote: {K.hasNote(notes, id) == True{} : Bool},
  ih: {K.preservesIds(tail, notes, answered) == True{} : Bool} -> {K.hasNat(tail, id) == True{} : Bool} -> {K.hasNote(notes, id) == True{} : Bool} -> {K.hasNat(answered, id) == True{} : Bool}
) -> {K.hasNat(answered, id) == True{} : Bool}:
  match b:
    case True{}:
      eq = nat_eq_sound(head, id, Equal.sym(Bool, True{}, Nat.is_eq(head, id), eb))
      preservesIds_same(notes, answered, head, id, eq, hp1, hnote)
    case False{}:
      ih(hp2)(hin)(hnote)

def preservesIds_lookup(
  +prev: K.NatList, +notes: K.NoteList, +answered: K.NatList, +id: Nat,
  hp: {K.preservesIds(prev, notes, answered) == True{} : Bool},
  hin: {K.hasNat(prev, id) == True{} : Bool},
  hnote: {K.hasNote(notes, id) == True{} : Bool}
) -> {K.hasNat(answered, id) == True{} : Bool}:
  match prev:
    case K.NNil{}:
      Empty.absurd({K.hasNat(answered, id) == True{} : Bool}, absurd_ft(hin))
    case K.NCon{head, tail}:
      and_true_split(K.implies(K.hasNote(notes, head), K.hasNat(answered, head)), K.preservesIds(tail, notes, answered), hp,
        {K.hasNat(answered, id) == True{} : Bool},
        hp1 => hp2 => preservesIds_lookup_aux(head, tail, notes, answered, id,
          Nat.is_eq(head, id), {==}, hp1, hp2, hin, hnote,
          hp2b => ht => hn2 => preservesIds_lookup(tail, notes, answered, id, hp2b, ht, hn2)))

def preservesBankWord_lookup(
  +notes: K.NoteList, +bank: K.Bank, +answered: K.NatList, +id: Nat,
  hp: {K.preservesBankWord(notes, bank, answered) == True{} : Bool},
  hb: {K.bankAnswers(bank, id) == True{} : Bool},
  hnote: {K.hasNote(notes, id) == True{} : Bool}
) -> {K.hasNat(answered, id) == True{} : Bool}:
  match bank:
    case K.NoBank{}:
      Empty.absurd({K.hasNat(answered, id) == True{} : Bool}, absurd_ft(hb))
    case K.Banked{paper, prev}:
      preservesIds_lookup(prev, notes, answered, id, hp, hb, hnote)

def keepAnswered_has_aux(
  +head: Nat, +tail: K.NatList, +given: K.NatList, +bank: K.Bank, +id: Nat,
  +b: Bool, eb: {b == Nat.is_eq(head, id) : Bool},
  +bk: Bool, ebk: {bk == Bool.or(K.hasNat(given, head), K.bankAnswers(bank, head)) : Bool},
  ha: {Bool.or(b, K.hasNat(tail, id)) == True{} : Bool},
  hb: {K.bankAnswers(bank, id) == True{} : Bool},
  ih: {K.hasNat(tail, id) == True{} : Bool} -> {K.bankAnswers(bank, id) == True{} : Bool} -> {K.hasNat(K.keepAnswered(tail, given, bank), id) == True{} : Bool}
) -> {K.hasNat(Bool.pick(K.NatList, bk, K.NCon{head, K.keepAnswered(tail, given, bank)}, K.keepAnswered(tail, given, bank)), id) == True{} : Bool}:
  match b bk:
    case True{} True{}:
      %Equal.sym(Bool, Nat.is_eq(head, id), True{}, Equal.sym(Bool, True{}, Nat.is_eq(head, id), eb))
        : {Bool.or(_, K.hasNat(K.keepAnswered(tail, given, bank), id)) == True{} : Bool}
      {==}
    case True{} False{}:
      eq = nat_eq_sound(head, id, Equal.sym(Bool, True{}, Nat.is_eq(head, id), eb))
      hb_head = subst_sym(Nat, n => {K.bankAnswers(bank, n) == True{} : Bool}, head, id, eq, hb)
      or_true = or_true_of_r(K.hasNat(given, head), K.bankAnswers(bank, head), hb_head)
      Empty.absurd({K.hasNat(K.keepAnswered(tail, given, bank), id) == True{} : Bool},
        absurd_ft(Equal.trans(Bool, False{}, Bool.or(K.hasNat(given, head), K.bankAnswers(bank, head)), True{}, ebk, or_true)))
    case False{} True{}:
      %Equal.sym(Bool, K.hasNat(K.keepAnswered(tail, given, bank), id), True{}, ih(ha)(hb))
        : {Bool.or(Nat.is_eq(head, id), _) == True{} : Bool}
      or_true_r(Nat.is_eq(head, id))
    case False{} False{}:
      ih(ha)(hb)

def keepAnswered_has(
  +answered: K.NatList, +given: K.NatList, +bank: K.Bank, +id: Nat,
  ha: {K.hasNat(answered, id) == True{} : Bool},
  hb: {K.bankAnswers(bank, id) == True{} : Bool}
) -> {K.hasNat(K.keepAnswered(answered, given, bank), id) == True{} : Bool}:
  match answered:
    case K.NNil{}:
      Empty.absurd({False{} == True{} : Bool}, absurd_ft(ha))
    case K.NCon{head, tail}:
      keepAnswered_has_aux(head, tail, given, bank, id,
        Nat.is_eq(head, id), {==},
        Bool.or(K.hasNat(given, head), K.bankAnswers(bank, head)), {==},
        ha, hb,
        ht => hb2 => keepAnswered_has(tail, given, bank, id, ht, hb2))

def keepAnswered_absent_contra(
  +head: Nat, +id: Nat, +given: K.NatList, +bank: K.Bank,
  eq: {head == id : Nat},
  hg: {K.hasNat(given, id) == False{} : Bool},
  hb: {K.bankAnswers(bank, id) == False{} : Bool}
) -> {Bool.or(K.hasNat(given, head), K.bankAnswers(bank, head)) == False{} : Bool}:
  or_id = or_false_l(K.hasNat(given, id), K.bankAnswers(bank, id), hg, hb)
  subst_sym(Nat, n => {Bool.or(K.hasNat(given, n), K.bankAnswers(bank, n)) == False{} : Bool}, head, id, eq, or_id)

def keepAnswered_absent_aux(
  +head: Nat, +tail: K.NatList, +given: K.NatList, +bank: K.Bank, +id: Nat,
  +b: Bool, eb: {b == Nat.is_eq(head, id) : Bool},
  +bk: Bool, ebk: {bk == Bool.or(K.hasNat(given, head), K.bankAnswers(bank, head)) : Bool},
  hg: {K.hasNat(given, id) == False{} : Bool},
  hb: {K.bankAnswers(bank, id) == False{} : Bool},
  ih: {K.hasNat(given, id) == False{} : Bool} -> {K.bankAnswers(bank, id) == False{} : Bool} -> {K.hasNat(K.keepAnswered(tail, given, bank), id) == False{} : Bool}
) -> {K.hasNat(Bool.pick(K.NatList, bk, K.NCon{head, K.keepAnswered(tail, given, bank)}, K.keepAnswered(tail, given, bank)), id) == False{} : Bool}:
  match b bk:
    case True{} True{}:
      eq = nat_eq_sound(head, id, Equal.sym(Bool, True{}, Nat.is_eq(head, id), eb))
      or_f = keepAnswered_absent_contra(head, id, given, bank, eq, hg, hb)
      Empty.absurd({K.hasNat(K.NCon{head, K.keepAnswered(tail, given, bank)}, id) == False{} : Bool},
        absurd_tf(Equal.trans(Bool, True{}, Bool.or(K.hasNat(given, head), K.bankAnswers(bank, head)), False{}, ebk, or_f)))
    case True{} False{}:
      ih(hg)(hb)
    case False{} True{}:
      or_false_l(Nat.is_eq(head, id), K.hasNat(K.keepAnswered(tail, given, bank), id),
        Equal.sym(Bool, False{}, Nat.is_eq(head, id), eb), ih(hg)(hb))
    case False{} False{}:
      ih(hg)(hb)

def keepAnswered_absent(
  +answered: K.NatList, +given: K.NatList, +bank: K.Bank, +id: Nat,
  hg: {K.hasNat(given, id) == False{} : Bool},
  hb: {K.bankAnswers(bank, id) == False{} : Bool}
) -> {K.hasNat(K.keepAnswered(answered, given, bank), id) == False{} : Bool}:
  match answered:
    case K.NNil{}:
      {==}
    case K.NCon{head, tail}:
      keepAnswered_absent_aux(head, tail, given, bank, id,
        Nat.is_eq(head, id), {==},
        Bool.or(K.hasNat(given, head), K.bankAnswers(bank, head)), {==},
        hg, hb, hg2 => hb2 => keepAnswered_absent(tail, given, bank, id, hg2, hb2))

# ---------------------------------------------------------------------------
# Step preservation lemmas
# ---------------------------------------------------------------------------

def step_heard_has_self_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +id: Nat, +d: String,
  +b: Bool, eb: {b == K.hasNote(notes, id) : Bool},
  ew: {K.hasNat(withdrawn, id) == False{} : Bool}
) -> {K.hasNote(L.nightNotes(Bool.pick(K.Night, Bool.or(K.hasNat(withdrawn, id), b),
        K.Night{notes, withdrawn, locks, bank},
        K.Night{K.snocNote(notes, K.Note{id, d}), withdrawn, locks, bank})), id) == True{} : Bool}:
  match b:
    case True{}:
      %Equal.sym(Bool, K.hasNat(withdrawn, id), False{}, ew)
        : {K.hasNote(L.nightNotes(Bool.pick(K.Night, Bool.or(_, True{}),
            K.Night{notes, withdrawn, locks, bank},
            K.Night{K.snocNote(notes, K.Note{id, d}), withdrawn, locks, bank})), id) == True{} : Bool}
      Equal.sym(Bool, True{}, K.hasNote(notes, id), eb)
    case False{}:
      %Equal.sym(Bool, K.hasNat(withdrawn, id), False{}, ew)
        : {K.hasNote(L.nightNotes(Bool.pick(K.Night, Bool.or(_, False{}),
            K.Night{notes, withdrawn, locks, bank},
            K.Night{K.snocNote(notes, K.Note{id, d}), withdrawn, locks, bank})), id) == True{} : Bool}
      hasNote_snoc_self(notes, id, d)

def step_heard_has_self(
  +s: K.Night, +id: Nat, +d: String,
  ew: {K.hasNat(L.nightWithdrawn(s), id) == False{} : Bool}
) -> {K.hasNote(L.nightNotes(K.step(s, K.Heard{K.Note{id, d}})), id) == True{} : Bool}:
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      step_heard_has_self_aux(notes, withdrawn, locks, bank, id, d, K.hasNote(notes, id), {==}, ew)

def step_heard_keeps_note_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +n: K.Note, +id: Nat, +b: Bool,
  h: {K.hasNote(notes, id) == True{} : Bool}
) -> {K.hasNote(L.nightNotes(Bool.pick(K.Night, b,
        K.Night{notes, withdrawn, locks, bank},
        K.Night{K.snocNote(notes, n), withdrawn, locks, bank})), id) == True{} : Bool}:
  match b:
    case True{}:
      h
    case False{}:
      hasNote_snoc_keep(notes, n, id, h)

def step_heard_keeps_lookup_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +n: K.Note, +id: Nat, +d: String, +b: Bool,
  h: {K.lookup(notes, id) == K.SSome{d} : K.MaybeString}
) -> {K.lookup(L.nightNotes(Bool.pick(K.Night, b,
        K.Night{notes, withdrawn, locks, bank},
        K.Night{K.snocNote(notes, n), withdrawn, locks, bank})), id) == K.SSome{d} : K.MaybeString}:
  match b:
    case True{}:
      h
    case False{}:
      lookup_snoc_keep(notes, n, id, d, h)

def step_replaced_keeps_note_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +old: Nat, +id: Nat, +b: Bool,
  en: {K.hasNote(notes, id) == True{} : Bool},
  hne: {Nat.is_eq(old, id) == False{} : Bool}
) -> {K.hasNote(L.nightNotes(Bool.pick(K.Night, b,
        K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, bank},
        K.Night{notes, withdrawn, locks, bank})), id) == True{} : Bool}:
  match b:
    case True{}:
      hasNote_remove_other(notes, old, id, en, hne)
    case False{}:
      en

def step_replaced_keeps_lookup_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +old: Nat, +id: Nat, +d: String, +b: Bool,
  hl: {K.lookup(notes, id) == K.SSome{d} : K.MaybeString},
  hne: {Nat.is_eq(old, id) == False{} : Bool}
) -> {K.lookup(L.nightNotes(Bool.pick(K.Night, b,
        K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, bank},
        K.Night{notes, withdrawn, locks, bank})), id) == K.SSome{d} : K.MaybeString}:
  match b:
    case True{}:
      lookup_remove_other(notes, old, id, d, hl, hne)
    case False{}:
      hl

def step_replaced_keeps_locks_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +old: Nat, +b: Bool
) -> {L.nightLocks(Bool.pick(K.Night, b,
        K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, bank},
        K.Night{notes, withdrawn, locks, bank})) == locks : K.NatList}:
  match b:
    case True{}:
      {==}
    case False{}:
      {==}

def step_replaced_keeps_bank_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +old: Nat, +b: Bool
) -> {L.nightBank(Bool.pick(K.Night, b,
        K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, bank},
        K.Night{notes, withdrawn, locks, bank})) == bank : K.Bank}:
  match b:
    case True{}:
      {==}
    case False{}:
      {==}

def step_replaced_keeps_withdrawn_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +old: Nat, +id: Nat, +b: Bool,
  hw: {K.hasNat(withdrawn, id) == True{} : Bool}
) -> {K.hasNat(L.nightWithdrawn(Bool.pick(K.Night, b,
        K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, bank},
        K.Night{notes, withdrawn, locks, bank})), id) == True{} : Bool}:
  match b:
    case True{}:
      hasNat_addNat_keep(withdrawn, old, id, hw)
    case False{}:
      hw

def step_replaced_keeps_absent_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +old: Nat, +id: Nat, +b: Bool,
  habs: {K.hasNote(notes, id) == False{} : Bool}
) -> {K.hasNote(L.nightNotes(Bool.pick(K.Night, b,
        K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, bank},
        K.Night{notes, withdrawn, locks, bank})), id) == False{} : Bool}:
  match b:
    case True{}:
      hasNote_remove_false(notes, old, id, habs)
    case False{}:
      habs

def step_replaced_unique_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +old: Nat, +b: Bool,
  eu: {K.uniqueNotes(notes) == True{} : Bool}
) -> {K.uniqueNotes(L.nightNotes(Bool.pick(K.Night, b,
        K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, bank},
        K.Night{notes, withdrawn, locks, bank}))) == True{} : Bool}:
  match b:
    case True{}:
      unique_remove(notes, old, eu)
    case False{}:
      eu

def step_replaced_keeps_order_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +old: Nat, +a: Nat, +b: Nat, +br: Bool,
  hcb: {K.comesBefore(notes, a, b) == True{} : Bool},
  hnea: {Nat.is_eq(old, a) == False{} : Bool},
  hneb: {Nat.is_eq(old, b) == False{} : Bool}
) -> {K.comesBefore(L.nightNotes(Bool.pick(K.Night, br,
        K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, bank},
        K.Night{notes, withdrawn, locks, bank})), a, b) == True{} : Bool}:
  match br:
    case True{}:
      comesBefore_remove_other(notes, old, a, b, hcb, hnea, hneb)
    case False{}:
      hcb

def step_ran_keeps_notes_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +paper: Nat, +given: K.NatList, +answered: K.NatList, +b: Bool
) -> {L.nightNotes(Bool.pick(K.Night, b,
        K.Night{notes, withdrawn, locks, K.Banked{paper, K.keepAnswered(answered, given, bank)}},
        K.Night{notes, withdrawn, locks, bank})) == notes : K.NoteList}:
  match b:
    case True{}:
      {==}
    case False{}:
      {==}

def step_ran_keeps_brief_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +paper: Nat, +given: K.NatList, +answered: K.NatList, +k2: K.RunKind, +b: Bool
) -> {K.brief(Bool.pick(K.Night, b,
        K.Night{notes, withdrawn, locks, K.Banked{paper, K.keepAnswered(answered, given, bank)}},
        K.Night{notes, withdrawn, locks, bank}), k2) == K.Brief{notes, locks} : K.Brief}:
  match b:
    case True{}:
      {==}
    case False{}:
      {==}

def step_ran_keeps_locks_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +paper: Nat, +given: K.NatList, +answered: K.NatList, +b: Bool
) -> {L.nightLocks(Bool.pick(K.Night, b,
        K.Night{notes, withdrawn, locks, K.Banked{paper, K.keepAnswered(answered, given, bank)}},
        K.Night{notes, withdrawn, locks, bank})) == locks : K.NatList}:
  match b:
    case True{}:
      {==}
    case False{}:
      {==}

def step_ran_keeps_withdrawn_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +paper: Nat, +given: K.NatList, +answered: K.NatList, +b: Bool
) -> {L.nightWithdrawn(Bool.pick(K.Night, b,
        K.Night{notes, withdrawn, locks, K.Banked{paper, K.keepAnswered(answered, given, bank)}},
        K.Night{notes, withdrawn, locks, bank})) == withdrawn : K.NatList}:
  match b:
    case True{}:
      {==}
    case False{}:
      {==}

def step_heard_keeps_withdrawn_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +n: K.Note, +b: Bool
) -> {L.nightWithdrawn(Bool.pick(K.Night, b,
        K.Night{notes, withdrawn, locks, bank},
        K.Night{K.snocNote(notes, n), withdrawn, locks, bank})) == withdrawn : K.NatList}:
  match b:
    case True{}:
      {==}
    case False{}:
      {==}

def step_heard_keeps_locks_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +n: K.Note, +b: Bool
) -> {L.nightLocks(Bool.pick(K.Night, b,
        K.Night{notes, withdrawn, locks, bank},
        K.Night{K.snocNote(notes, n), withdrawn, locks, bank})) == locks : K.NatList}:
  match b:
    case True{}:
      {==}
    case False{}:
      {==}

def step_heard_keeps_bank_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +n: K.Note, +b: Bool
) -> {L.nightBank(Bool.pick(K.Night, b,
        K.Night{notes, withdrawn, locks, bank},
        K.Night{K.snocNote(notes, n), withdrawn, locks, bank})) == bank : K.Bank}:
  match b:
    case True{}:
      {==}
    case False{}:
      {==}

def step_heard_fresh_eq(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +b: Nat, +db: String,
  or_f: {Bool.or(K.hasNat(withdrawn, b), K.hasNote(notes, b)) == False{} : Bool}
) -> {K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{K.Note{b, db}})
      == K.Night{K.snocNote(notes, K.Note{b, db}), withdrawn, locks, bank} : K.Night}:
  %Equal.sym(Bool, Bool.or(K.hasNat(withdrawn, b), K.hasNote(notes, b)), False{}, or_f)
    : {Bool.pick(K.Night, _,
        K.Night{notes, withdrawn, locks, bank},
        K.Night{K.snocNote(notes, K.Note{b, db}), withdrawn, locks, bank})
      == K.Night{K.snocNote(notes, K.Note{b, db}), withdrawn, locks, bank} : K.Night}
  {==}

def notRemoved_split(+e: K.NightEvent, +tail: K.NightEventList, +id: Nat,
  ew: {K.notRemoved(K.ECon{e, tail}, id) == True{} : Bool}, R: Type,
  k: {K.notRemoved(K.ECon{e, K.ENil{}}, id) == True{} : Bool} -> {K.notRemoved(tail, id) == True{} : Bool} -> R
) -> R:
  match e:
    case K.Heard{note}:
      k({==})(ew)
    case K.Withdrawn{wid}:
      and_true_split(Bool.not(Nat.is_eq(wid, id)), K.notRemoved(tail, id), ew, R,
        e1 => e2 => k(and_intro(Bool.not(Nat.is_eq(wid, id)), True{}, e1, {==}))(e2))
    case K.Replaced{old, by}:
      and_true_split(Bool.not(Nat.is_eq(old, id)), K.notRemoved(tail, id), ew, R,
        e1 => e2 => k(and_intro(Bool.not(Nat.is_eq(old, id)), True{}, e1, {==}))(e2))
    case K.Locked{sec}:
      k({==})(ew)
    case K.Ran{kind, paper, given, answered, kl, gp}:
      k({==})(ew)

def briefNotes_eq_nightNotes(+s: K.Night, +k: K.RunKind)
  -> {L.briefNotes(K.brief(s, k)) == L.nightNotes(s) : K.NoteList}:
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      {==}

def briefLocks_eq_nightLocks(+s: K.Night, +k: K.RunKind)
  -> {L.briefLocks(K.brief(s, k)) == L.nightLocks(s) : K.NatList}:
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      {==}

# ---------------------------------------------------------------------------
# 1a & 1b. remembered & remembered_existing (proved on directive content!)
# ---------------------------------------------------------------------------

def lookup_step_heard(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +note: K.Note, +id: Nat, +d: String,
  hl: {K.lookup(notes, id) == K.SSome{d} : K.MaybeString}
) -> {K.lookup(L.nightNotes(K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{note})), id) == K.SSome{d} : K.MaybeString}:
  match note:
    case K.Note{nid, dir}:
      step_heard_keeps_lookup_aux(notes, withdrawn, locks, bank, K.Note{nid, dir}, id, d,
        Bool.or(K.hasNat(withdrawn, nid), K.hasNote(notes, nid)), hl)

def lookup_step_ran(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +kind: K.RunKind, +paper: Nat, +given: K.NatList, +answered: K.NatList, +kl: Bool, +gp: Bool,
  +id: Nat, +d: String,
  hl: {K.lookup(notes, id) == K.SSome{d} : K.MaybeString}
) -> {K.lookup(L.nightNotes(K.step(K.Night{notes, withdrawn, locks, bank}, K.Ran{kind, paper, given, answered, kl, gp})), id) == K.SSome{d} : K.MaybeString}:
  +s1 = K.step(K.Night{notes, withdrawn, locks, bank}, K.Ran{kind, paper, given, answered, kl, gp})
  eq_n = step_ran_keeps_notes_aux(notes, withdrawn, locks, bank, paper, given, answered,
    K.canReplace(notes, bank, given, answered, kl, gp))
  subst_sym(K.NoteList, xs => {K.lookup(xs, id) == K.SSome{d} : K.MaybeString}, L.nightNotes(s1), notes, eq_n, hl)

def lookup_step(
  +s: K.Night, +e: K.NightEvent, +id: Nat, +d: String,
  hl: {K.lookup(L.nightNotes(s), id) == K.SSome{d} : K.MaybeString},
  ew: {K.notRemoved(K.ECon{e, K.ENil{}}, id) == True{} : Bool}
) -> {K.lookup(L.nightNotes(K.step(s, e)), id) == K.SSome{d} : K.MaybeString}:
  match s e:
    case K.Night{notes, withdrawn, locks, bank} K.Heard{note}:
      lookup_step_heard(notes, withdrawn, locks, bank, note, id, d, hl)
    case K.Night{notes, withdrawn, locks, bank} K.Withdrawn{wid}:
      hne = not_true_is_false(Nat.is_eq(wid, id), and_elim_l(Bool.not(Nat.is_eq(wid, id)), True{}, ew))
      lookup_remove_other(notes, wid, id, d, hl, hne)
    case K.Night{notes, withdrawn, locks, bank} K.Replaced{old, by}:
      hne = not_true_is_false(Nat.is_eq(old, id), and_elim_l(Bool.not(Nat.is_eq(old, id)), True{}, ew))
      step_replaced_keeps_lookup_aux(notes, withdrawn, locks, bank, old, id, d,
        K.canReplaceNote(notes, old, by), hl, hne)
    case K.Night{notes, withdrawn, locks, bank} K.Locked{sec}:
      hl
    case K.Night{notes, withdrawn, locks, bank} K.Ran{kind, paper, given, answered, kl, gp}:
      lookup_step_ran(notes, withdrawn, locks, bank, kind, paper, given, answered, kl, gp, id, d, hl)

def lookup_trace(
  +es: K.NightEventList, +s: K.Night, +id: Nat, +d: String,
  hl: {K.lookup(L.nightNotes(s), id) == K.SSome{d} : K.MaybeString},
  ew: {K.notRemoved(es, id) == True{} : Bool}
) -> {K.lookup(L.nightNotes(K.runTrace(es, s)), id) == K.SSome{d} : K.MaybeString}:
  match es:
    case K.ENil{}:
      hl
    case K.ECon{head, tail}:
      notRemoved_split(head, tail, id, ew,
        {K.lookup(L.nightNotes(K.runTrace(tail, K.step(s, head))), id) == K.SSome{d} : K.MaybeString},
        ew_h => ew_t => lookup_trace(tail, K.step(s, head), id, d, lookup_step(s, head, id, d, hl, ew_h), ew_t))

def step_heard_lookup_fresh_go(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +id: Nat, +d: String,
  e1: {K.hasNat(withdrawn, id) == False{} : Bool},
  e2a: {K.hasNote(notes, id) == False{} : Bool},
  e2b: {K.hasNote(notes, id) == False{} : Bool}
) -> {K.lookup(L.nightNotes(K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{K.Note{id, d}})), id) == K.SSome{d} : K.MaybeString}:
  or_f = or_false_l(K.hasNat(withdrawn, id), K.hasNote(notes, id), e1, e2a)
  eq_step = step_heard_fresh_eq(notes, withdrawn, locks, bank, id, d, or_f)
  subst_sym(K.Night, st => {K.lookup(L.nightNotes(st), id) == K.SSome{d} : K.MaybeString},
    K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{K.Note{id, d}}),
    K.Night{K.snocNote(notes, K.Note{id, d}), withdrawn, locks, bank}, eq_step,
    lookup_snoc_new(notes, id, d, e2b))

def step_heard_lookup_fresh(
  +s: K.Night, +id: Nat, +d: String,
  e1: {K.hasNat(L.nightWithdrawn(s), id) == False{} : Bool},
  e2: {K.hasNote(L.nightNotes(s), id) == False{} : Bool}
) -> {K.lookup(L.nightNotes(K.step(s, K.Heard{K.Note{id, d}})), id) == K.SSome{d} : K.MaybeString}:
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      dup_bool_eq(K.hasNote(notes, id), False{}, e2,
        {K.lookup(L.nightNotes(K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{K.Note{id, d}})), id) == K.SSome{d} : K.MaybeString},
        e2a => e2b => step_heard_lookup_fresh_go(notes, withdrawn, locks, bank, id, d, e1, e2a, e2b))

def remembered_go(
  +s: K.Night, +id: Nat, +d: String, +es: K.NightEventList, +k: K.RunKind,
  e1: {K.hasNat(L.nightWithdrawn(s), id) == False{} : Bool},
  e2: {K.hasNote(L.nightNotes(s), id) == False{} : Bool},
  e3: {K.notRemoved(es, id) == True{} : Bool}
) -> {K.lookup(L.briefNotes(K.brief(K.runTrace(es, K.step(s, K.Heard{K.Note{id, d}})), k)), id) == K.SSome{d} : K.MaybeString}:
  +s1 = K.step(s, K.Heard{K.Note{id, d}})
  +sf = K.runTrace(es, s1)
  %Equal.sym(K.NoteList, L.briefNotes(K.brief(sf, k)), L.nightNotes(sf), briefNotes_eq_nightNotes(sf, k))
    : {K.lookup(_, id) == K.SSome{d} : K.MaybeString}
  lookup_trace(es, s1, id, d, step_heard_lookup_fresh(s, id, d, e1, e2), e3)

def L.remembered(s, id, d, es, k, e1, e2, e3):
  remembered_go(s, id, d, es, k, e1, e2, e3)

def remembered_existing_go(
  +s: K.Night, +id: Nat, +d0: String, +d: String, +es: K.NightEventList, +k: K.RunKind,
  e1: {K.lookup(L.nightNotes(s), id) == K.SSome{d0} : K.MaybeString},
  e2: {K.notRemoved(es, id) == True{} : Bool}
) -> {K.lookup(L.briefNotes(K.brief(K.runTrace(es, K.step(s, K.Heard{K.Note{id, d}})), k)), id) == K.SSome{d0} : K.MaybeString}:
  +s1 = K.step(s, K.Heard{K.Note{id, d}})
  +sf = K.runTrace(es, s1)
  %Equal.sym(K.NoteList, L.briefNotes(K.brief(sf, k)), L.nightNotes(sf), briefNotes_eq_nightNotes(sf, k))
    : {K.lookup(_, id) == K.SSome{d0} : K.MaybeString}
  hl1 = lookup_step(s, K.Heard{K.Note{id, d}}, id, d0, e1, {==})
  lookup_trace(es, s1, id, d0, hl1, e2)

def L.remembered_existing(s, id, d0, d, es, k, e1, e2):
  remembered_existing_go(s, id, d0, d, es, k, e1, e2)

# Also keep hasNote trace preservation (used by bank_keeps_word & late_word_stays_due).
def hasNote_step_heard(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +note: K.Note, +id: Nat,
  en: {K.hasNote(notes, id) == True{} : Bool}
) -> {K.hasNote(L.nightNotes(K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{note})), id) == True{} : Bool}:
  match note:
    case K.Note{nid, dir}:
      step_heard_keeps_note_aux(notes, withdrawn, locks, bank, K.Note{nid, dir}, id,
        Bool.or(K.hasNat(withdrawn, nid), K.hasNote(notes, nid)), en)

def hasNote_step_ran(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +kind: K.RunKind, +paper: Nat, +given: K.NatList, +answered: K.NatList, +kl: Bool, +gp: Bool, +id: Nat,
  en: {K.hasNote(notes, id) == True{} : Bool}
) -> {K.hasNote(L.nightNotes(K.step(K.Night{notes, withdrawn, locks, bank}, K.Ran{kind, paper, given, answered, kl, gp})), id) == True{} : Bool}:
  +s1 = K.step(K.Night{notes, withdrawn, locks, bank}, K.Ran{kind, paper, given, answered, kl, gp})
  eq_n = step_ran_keeps_notes_aux(notes, withdrawn, locks, bank, paper, given, answered,
    K.canReplace(notes, bank, given, answered, kl, gp))
  subst_sym(K.NoteList, xs => {K.hasNote(xs, id) == True{} : Bool}, L.nightNotes(s1), notes, eq_n, en)

def hasNote_step(
  +s: K.Night, +e: K.NightEvent, +id: Nat,
  en: {K.hasNote(L.nightNotes(s), id) == True{} : Bool},
  ew: {K.notRemoved(K.ECon{e, K.ENil{}}, id) == True{} : Bool}
) -> {K.hasNote(L.nightNotes(K.step(s, e)), id) == True{} : Bool}:
  match s e:
    case K.Night{notes, withdrawn, locks, bank} K.Heard{note}:
      hasNote_step_heard(notes, withdrawn, locks, bank, note, id, en)
    case K.Night{notes, withdrawn, locks, bank} K.Withdrawn{wid}:
      hne = not_true_is_false(Nat.is_eq(wid, id), and_elim_l(Bool.not(Nat.is_eq(wid, id)), True{}, ew))
      hasNote_remove_other(notes, wid, id, en, hne)
    case K.Night{notes, withdrawn, locks, bank} K.Replaced{old, by}:
      hne = not_true_is_false(Nat.is_eq(old, id), and_elim_l(Bool.not(Nat.is_eq(old, id)), True{}, ew))
      step_replaced_keeps_note_aux(notes, withdrawn, locks, bank, old, id,
        K.canReplaceNote(notes, old, by), en, hne)
    case K.Night{notes, withdrawn, locks, bank} K.Locked{sec}:
      en
    case K.Night{notes, withdrawn, locks, bank} K.Ran{kind, paper, given, answered, kl, gp}:
      hasNote_step_ran(notes, withdrawn, locks, bank, kind, paper, given, answered, kl, gp, id, en)

def hasNote_trace(
  +es: K.NightEventList, +s: K.Night, +id: Nat,
  en: {K.hasNote(L.nightNotes(s), id) == True{} : Bool},
  ew: {K.notRemoved(es, id) == True{} : Bool}
) -> {K.hasNote(L.nightNotes(K.runTrace(es, s)), id) == True{} : Bool}:
  match es:
    case K.ENil{}:
      en
    case K.ECon{head, tail}:
      notRemoved_split(head, tail, id, ew,
        {K.hasNote(L.nightNotes(K.runTrace(tail, K.step(s, head))), id) == True{} : Bool},
        ew_h => ew_t => hasNote_trace(tail, K.step(s, head), id, hasNote_step(s, head, id, en, ew_h), ew_t))

# ---------------------------------------------------------------------------
# 2. same_brief & 3. running_forgets_nothing
# ---------------------------------------------------------------------------

def brief_ignores_kind(+s: K.Night) -> {K.brief(s, K.Redraft{}) == K.brief(s, K.Patch{}) : K.Brief}:
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      {==}

def L.same_brief(s, es):
  brief_ignores_kind(K.runTrace(es, s))

def running_forgets_nothing_go(
  +s: K.Night, +k: K.RunKind, +p: Nat, +g: K.NatList, +a: K.NatList, +kl: Bool, +gp: Bool, +k2: K.RunKind
) -> {K.brief(K.step(s, K.Ran{k, p, g, a, kl, gp}), k2) == K.brief(s, k2) : K.Brief}:
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      step_ran_keeps_brief_aux(notes, withdrawn, locks, bank, p, g, a, k2,
        K.canReplace(notes, bank, g, a, kl, gp))

def L.running_forgets_nothing(s, k, p, g, a, kl, gp, k2):
  running_forgets_nothing_go(s, k, p, g, a, kl, gp, k2)

# ---------------------------------------------------------------------------
# 4. locks_stay
# ---------------------------------------------------------------------------

def locks_step_heard(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +note: K.Note, +sec: Nat,
  hl: {K.hasNat(locks, sec) == True{} : Bool}
) -> {K.hasNat(L.nightLocks(K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{note})), sec) == True{} : Bool}:
  match note:
    case K.Note{nid, dir}:
      +s1 = K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{K.Note{nid, dir}})
      eq_l = step_heard_keeps_locks_aux(notes, withdrawn, locks, bank, K.Note{nid, dir},
        Bool.or(K.hasNat(withdrawn, nid), K.hasNote(notes, nid)))
      subst_sym(K.NatList, xs => {K.hasNat(xs, sec) == True{} : Bool}, L.nightLocks(s1), locks, eq_l, hl)

def locks_step(
  +s: K.Night, +e: K.NightEvent, +sec: Nat,
  hl: {K.hasNat(L.nightLocks(s), sec) == True{} : Bool}
) -> {K.hasNat(L.nightLocks(K.step(s, e)), sec) == True{} : Bool}:
  match s e:
    case K.Night{notes, withdrawn, locks, bank} K.Heard{note}:
      locks_step_heard(notes, withdrawn, locks, bank, note, sec, hl)
    case K.Night{notes, withdrawn, locks, bank} K.Withdrawn{wid}:
      hl
    case K.Night{notes, withdrawn, locks, bank} K.Replaced{old, by}:
      +s1 = K.step(K.Night{notes, withdrawn, locks, bank}, K.Replaced{old, by})
      eq_l = step_replaced_keeps_locks_aux(notes, withdrawn, locks, bank, old,
        K.canReplaceNote(notes, old, by))
      subst_sym(K.NatList, xs => {K.hasNat(xs, sec) == True{} : Bool}, L.nightLocks(s1), locks, eq_l, hl)
    case K.Night{notes, withdrawn, locks, bank} K.Locked{sec2}:
      hasNat_addNat_keep(locks, sec2, sec, hl)
    case K.Night{notes, withdrawn, locks, bank} K.Ran{kind, paper, given, answered, kl, gp}:
      +s1 = K.step(K.Night{notes, withdrawn, locks, bank}, K.Ran{kind, paper, given, answered, kl, gp})
      eq_l = step_ran_keeps_locks_aux(notes, withdrawn, locks, bank, paper, given, answered,
        K.canReplace(notes, bank, given, answered, kl, gp))
      subst_sym(K.NatList, xs => {K.hasNat(xs, sec) == True{} : Bool}, L.nightLocks(s1), locks, eq_l, hl)

def locks_stay_trace(
  +es: K.NightEventList, +s: K.Night, +sec: Nat,
  hl: {K.hasNat(L.nightLocks(s), sec) == True{} : Bool}
) -> {K.hasNat(L.nightLocks(K.runTrace(es, s)), sec) == True{} : Bool}:
  match es:
    case K.ENil{}:
      hl
    case K.ECon{head, tail}:
      locks_stay_trace(tail, K.step(s, head), sec, locks_step(s, head, sec, hl))

def locks_stay_night(+s: K.Night, +sec: Nat, +es: K.NightEventList)
  -> {K.hasNat(L.nightLocks(K.runTrace(es, K.step(s, K.Locked{sec}))), sec) == True{} : Bool}:
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      locks_stay_trace(es, K.Night{notes, withdrawn, K.addNat(locks, sec), bank}, sec,
        hasNat_addNat_self(locks, sec))

def locks_stay_go(+s: K.Night, +sec: Nat, +es: K.NightEventList, +k: K.RunKind)
  -> {K.hasNat(L.briefLocks(K.brief(K.runTrace(es, K.step(s, K.Locked{sec})), k)), sec) == True{} : Bool}:
  +s1 = K.step(s, K.Locked{sec})
  +sf = K.runTrace(es, s1)
  %Equal.sym(K.NatList, L.briefLocks(K.brief(sf, k)), L.nightLocks(sf), briefLocks_eq_nightLocks(sf, k))
    : {K.hasNat(_, sec) == True{} : Bool}
  locks_stay_night(s, sec, es)

def L.locks_stay(s, sec, es, k):
  locks_stay_go(s, sec, es, k)

# ---------------------------------------------------------------------------
# 5. withdrawn_stays_out
# ---------------------------------------------------------------------------

def step_heard_keeps_absent_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +nid: Nat, +dir: String, +id: Nat,
  +be: Bool, ebe: {be == Nat.is_eq(nid, id) : Bool},
  +bg: Bool, ebg: {bg == Bool.or(K.hasNat(withdrawn, nid), K.hasNote(notes, nid)) : Bool},
  hw: {K.hasNat(withdrawn, id) == True{} : Bool},
  habs: {K.hasNote(notes, id) == False{} : Bool}
) -> {K.hasNote(L.nightNotes(Bool.pick(K.Night, bg,
        K.Night{notes, withdrawn, locks, bank},
        K.Night{K.snocNote(notes, K.Note{nid, dir}), withdrawn, locks, bank})), id) == False{} : Bool}:
  match be bg:
    case _ True{}:
      habs
    case True{} False{}:
      eq = nat_eq_sound(nid, id, Equal.sym(Bool, True{}, Nat.is_eq(nid, id), ebe))
      hw_nid = subst_sym(Nat, n => {K.hasNat(withdrawn, n) == True{} : Bool}, nid, id, eq, hw)
      or_t = or_true_of_l(K.hasNat(withdrawn, nid), K.hasNote(notes, nid), hw_nid)
      Empty.absurd({K.hasNote(K.snocNote(notes, K.Note{nid, dir}), id) == False{} : Bool},
        absurd_ft(Equal.trans(Bool, False{}, Bool.or(K.hasNat(withdrawn, nid), K.hasNote(notes, nid)), True{}, ebg, or_t)))
    case False{} False{}:
      hasNote_snoc_other_false(notes, nid, dir, id, habs, Equal.sym(Bool, False{}, Nat.is_eq(nid, id), ebe))

def withdrawn_step_w_heard(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +note: K.Note, +id: Nat,
  hw: {K.hasNat(withdrawn, id) == True{} : Bool}
) -> {K.hasNat(L.nightWithdrawn(K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{note})), id) == True{} : Bool}:
  match note:
    case K.Note{nid, dir}:
      +s1 = K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{K.Note{nid, dir}})
      eq_w = step_heard_keeps_withdrawn_aux(notes, withdrawn, locks, bank, K.Note{nid, dir},
        Bool.or(K.hasNat(withdrawn, nid), K.hasNote(notes, nid)))
      subst_sym(K.NatList, xs => {K.hasNat(xs, id) == True{} : Bool}, L.nightWithdrawn(s1), withdrawn, eq_w, hw)

def withdrawn_step_w(
  +s: K.Night, +e: K.NightEvent, +id: Nat,
  hw: {K.hasNat(L.nightWithdrawn(s), id) == True{} : Bool}
) -> {K.hasNat(L.nightWithdrawn(K.step(s, e)), id) == True{} : Bool}:
  match s e:
    case K.Night{notes, withdrawn, locks, bank} K.Heard{note}:
      withdrawn_step_w_heard(notes, withdrawn, locks, bank, note, id, hw)
    case K.Night{notes, withdrawn, locks, bank} K.Withdrawn{wid}:
      hasNat_addNat_keep(withdrawn, wid, id, hw)
    case K.Night{notes, withdrawn, locks, bank} K.Replaced{old, by}:
      step_replaced_keeps_withdrawn_aux(notes, withdrawn, locks, bank, old, id,
        K.canReplaceNote(notes, old, by), hw)
    case K.Night{notes, withdrawn, locks, bank} K.Locked{sec}:
      hw
    case K.Night{notes, withdrawn, locks, bank} K.Ran{kind, paper, given, answered, kl, gp}:
      +s1 = K.step(K.Night{notes, withdrawn, locks, bank}, K.Ran{kind, paper, given, answered, kl, gp})
      eq_w = step_ran_keeps_withdrawn_aux(notes, withdrawn, locks, bank, paper, given, answered,
        K.canReplace(notes, bank, given, answered, kl, gp))
      subst_sym(K.NatList, xs => {K.hasNat(xs, id) == True{} : Bool}, L.nightWithdrawn(s1), withdrawn, eq_w, hw)

def withdrawn_step_abs_heard(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +note: K.Note, +id: Nat,
  hw: {K.hasNat(withdrawn, id) == True{} : Bool},
  habs: {K.hasNote(notes, id) == False{} : Bool}
) -> {K.hasNote(L.nightNotes(K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{note})), id) == False{} : Bool}:
  match note:
    case K.Note{nid, dir}:
      step_heard_keeps_absent_aux(notes, withdrawn, locks, bank, nid, dir, id,
        Nat.is_eq(nid, id), {==},
        Bool.or(K.hasNat(withdrawn, nid), K.hasNote(notes, nid)), {==}, hw, habs)

def withdrawn_step_abs(
  +s: K.Night, +e: K.NightEvent, +id: Nat,
  hw: {K.hasNat(L.nightWithdrawn(s), id) == True{} : Bool},
  habs: {K.hasNote(L.nightNotes(s), id) == False{} : Bool}
) -> {K.hasNote(L.nightNotes(K.step(s, e)), id) == False{} : Bool}:
  match s e:
    case K.Night{notes, withdrawn, locks, bank} K.Heard{note}:
      withdrawn_step_abs_heard(notes, withdrawn, locks, bank, note, id, hw, habs)
    case K.Night{notes, withdrawn, locks, bank} K.Withdrawn{wid}:
      hasNote_remove_false(notes, wid, id, habs)
    case K.Night{notes, withdrawn, locks, bank} K.Replaced{old, by}:
      step_replaced_keeps_absent_aux(notes, withdrawn, locks, bank, old, id,
        K.canReplaceNote(notes, old, by), habs)
    case K.Night{notes, withdrawn, locks, bank} K.Locked{sec}:
      habs
    case K.Night{notes, withdrawn, locks, bank} K.Ran{kind, paper, given, answered, kl, gp}:
      +s1 = K.step(K.Night{notes, withdrawn, locks, bank}, K.Ran{kind, paper, given, answered, kl, gp})
      eq_n = step_ran_keeps_notes_aux(notes, withdrawn, locks, bank, paper, given, answered,
        K.canReplace(notes, bank, given, answered, kl, gp))
      subst_sym(K.NoteList, xs => {K.hasNote(xs, id) == False{} : Bool}, L.nightNotes(s1), notes, eq_n, habs)

def withdrawn_trace(
  +es: K.NightEventList, +s: K.Night, +id: Nat,
  hw: {K.hasNat(L.nightWithdrawn(s), id) == True{} : Bool},
  habs: {K.hasNote(L.nightNotes(s), id) == False{} : Bool}
) -> {K.hasNote(L.nightNotes(K.runTrace(es, s)), id) == False{} : Bool}:
  match es:
    case K.ENil{}:
      habs
    case K.ECon{head, tail}:
      dup_bool_eq(K.hasNat(L.nightWithdrawn(s), id), True{}, hw,
        {K.hasNote(L.nightNotes(K.runTrace(tail, K.step(s, head))), id) == False{} : Bool},
        hw1 => hw2 => withdrawn_trace(tail, K.step(s, head), id,
          withdrawn_step_w(s, head, id, hw1),
          withdrawn_step_abs(s, head, id, hw2, habs)))

def withdrawn_stays_out_night(+s: K.Night, +id: Nat, +es: K.NightEventList)
  -> {K.hasNote(L.nightNotes(K.runTrace(es, K.step(s, K.Withdrawn{id}))), id) == False{} : Bool}:
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      withdrawn_trace(es, K.Night{K.removeNote(notes, id), K.addNat(withdrawn, id), locks, bank}, id,
        hasNat_addNat_self(withdrawn, id), hasNote_remove_self(notes, id))

def withdrawn_stays_out_go(+s: K.Night, +id: Nat, +es: K.NightEventList, +k: K.RunKind)
  -> {K.hasNote(L.briefNotes(K.brief(K.runTrace(es, K.step(s, K.Withdrawn{id})), k)), id) == False{} : Bool}:
  +s1 = K.step(s, K.Withdrawn{id})
  +sf = K.runTrace(es, s1)
  %Equal.sym(K.NoteList, L.briefNotes(K.brief(sf, k)), L.nightNotes(sf), briefNotes_eq_nightNotes(sf, k))
    : {K.hasNote(_, id) == False{} : Bool}
  withdrawn_stays_out_night(s, id, es)

def L.withdrawn_stays_out(s, id, es, k):
  withdrawn_stays_out_go(s, id, es, k)

# ---------------------------------------------------------------------------
# 6a. no_double_idempotent & 6b. no_double_unique
# ---------------------------------------------------------------------------

def no_double_idem_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +id: Nat, +d1: String, +d2: String,
  +b: Bool, eb: {b == Bool.or(K.hasNat(withdrawn, id), K.hasNote(notes, id)) : Bool}
) -> {K.step(Bool.pick(K.Night, b,
        K.Night{notes, withdrawn, locks, bank},
        K.Night{K.snocNote(notes, K.Note{id, d1}), withdrawn, locks, bank}),
        K.Heard{K.Note{id, d2}})
      == Bool.pick(K.Night, b,
        K.Night{notes, withdrawn, locks, bank},
        K.Night{K.snocNote(notes, K.Note{id, d1}), withdrawn, locks, bank}) : K.Night}:
  match b:
    case True{}:
      %eb : {Bool.pick(K.Night, _, K.Night{notes, withdrawn, locks, bank},
        K.Night{K.snocNote(notes, K.Note{id, d2}), withdrawn, locks, bank})
        == K.Night{notes, withdrawn, locks, bank} : K.Night}
      {==}
    case False{}:
      h1 = hasNote_snoc_self(notes, id, d1)
      or_t = or_true_of_r(K.hasNat(withdrawn, id), K.hasNote(K.snocNote(notes, K.Note{id, d1}), id), h1)
      %Equal.sym(Bool, Bool.or(K.hasNat(withdrawn, id), K.hasNote(K.snocNote(notes, K.Note{id, d1}), id)), True{}, or_t)
        : {Bool.pick(K.Night, _,
            K.Night{K.snocNote(notes, K.Note{id, d1}), withdrawn, locks, bank},
            K.Night{K.snocNote(K.snocNote(notes, K.Note{id, d1}), K.Note{id, d2}), withdrawn, locks, bank})
          == K.Night{K.snocNote(notes, K.Note{id, d1}), withdrawn, locks, bank} : K.Night}
      {==}

def no_double_idem_go(+s: K.Night, +id: Nat, +d1: String, +d2: String)
  -> {K.step(K.step(s, K.Heard{K.Note{id, d1}}), K.Heard{K.Note{id, d2}}) == K.step(s, K.Heard{K.Note{id, d1}}) : K.Night}:
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      no_double_idem_aux(notes, withdrawn, locks, bank, id, d1, d2,
        Bool.or(K.hasNat(withdrawn, id), K.hasNote(notes, id)), {==})

def L.no_double_idempotent(s, id, d1, d2):
  no_double_idem_go(s, id, d1, d2)

def step_heard_unique_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +nid: Nat, +dir: String,
  +b: Bool, eb: {b == Bool.or(K.hasNat(withdrawn, nid), K.hasNote(notes, nid)) : Bool},
  hu: {K.uniqueNotes(notes) == True{} : Bool}
) -> {K.uniqueNotes(L.nightNotes(Bool.pick(K.Night, b,
        K.Night{notes, withdrawn, locks, bank},
        K.Night{K.snocNote(notes, K.Note{nid, dir}), withdrawn, locks, bank}))) == True{} : Bool}:
  match b:
    case True{}:
      hu
    case False{}:
      habs = or_elim_false_r(K.hasNat(withdrawn, nid), K.hasNote(notes, nid),
        Equal.sym(Bool, False{}, Bool.or(K.hasNat(withdrawn, nid), K.hasNote(notes, nid)), eb))
      unique_snoc(notes, nid, dir, hu, habs)

def unique_step_heard(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +note: K.Note,
  eu: {K.uniqueNotes(notes) == True{} : Bool}
) -> {K.uniqueNotes(L.nightNotes(K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{note}))) == True{} : Bool}:
  match note:
    case K.Note{nid, dir}:
      step_heard_unique_aux(notes, withdrawn, locks, bank, nid, dir,
        Bool.or(K.hasNat(withdrawn, nid), K.hasNote(notes, nid)), {==}, eu)

def unique_step(
  +s: K.Night, +e: K.NightEvent,
  eu: {K.uniqueNotes(L.nightNotes(s)) == True{} : Bool}
) -> {K.uniqueNotes(L.nightNotes(K.step(s, e))) == True{} : Bool}:
  match s e:
    case K.Night{notes, withdrawn, locks, bank} K.Heard{note}:
      unique_step_heard(notes, withdrawn, locks, bank, note, eu)
    case K.Night{notes, withdrawn, locks, bank} K.Withdrawn{wid}:
      unique_remove(notes, wid, eu)
    case K.Night{notes, withdrawn, locks, bank} K.Replaced{old, by}:
      step_replaced_unique_aux(notes, withdrawn, locks, bank, old,
        K.canReplaceNote(notes, old, by), eu)
    case K.Night{notes, withdrawn, locks, bank} K.Locked{sec}:
      eu
    case K.Night{notes, withdrawn, locks, bank} K.Ran{kind, paper, given, answered, kl, gp}:
      +s1 = K.step(K.Night{notes, withdrawn, locks, bank}, K.Ran{kind, paper, given, answered, kl, gp})
      eq_n = step_ran_keeps_notes_aux(notes, withdrawn, locks, bank, paper, given, answered,
        K.canReplace(notes, bank, given, answered, kl, gp))
      subst_sym(K.NoteList, xs => {K.uniqueNotes(xs) == True{} : Bool}, L.nightNotes(s1), notes, eq_n, eu)

def no_double_unique_trace(
  +es: K.NightEventList, +s: K.Night,
  eu: {K.uniqueNotes(L.nightNotes(s)) == True{} : Bool}
) -> {K.uniqueNotes(L.nightNotes(K.runTrace(es, s))) == True{} : Bool}:
  match es:
    case K.ENil{}:
      eu
    case K.ECon{head, tail}:
      no_double_unique_trace(tail, K.step(s, head), unique_step(s, head, eu))

def L.no_double_unique(s, es, eu):
  no_double_unique_trace(es, s, eu)

# ---------------------------------------------------------------------------
# 7. order_kept
# ---------------------------------------------------------------------------

def step_heard_keeps_order_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +n: K.Note, +a: Nat, +b: Nat, +bg: Bool,
  h: {K.comesBefore(notes, a, b) == True{} : Bool}
) -> {K.comesBefore(L.nightNotes(Bool.pick(K.Night, bg,
        K.Night{notes, withdrawn, locks, bank},
        K.Night{K.snocNote(notes, n), withdrawn, locks, bank})), a, b) == True{} : Bool}:
  match bg:
    case True{}:
      h
    case False{}:
      comesBefore_snoc_keep(notes, n, a, b, h)

def order_step_heard(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +note: K.Note, +a: Nat, +b: Nat,
  hcb: {K.comesBefore(notes, a, b) == True{} : Bool}
) -> {K.comesBefore(L.nightNotes(K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{note})), a, b) == True{} : Bool}:
  match note:
    case K.Note{nid, dir}:
      step_heard_keeps_order_aux(notes, withdrawn, locks, bank, K.Note{nid, dir}, a, b,
        Bool.or(K.hasNat(withdrawn, nid), K.hasNote(notes, nid)), hcb)

def order_step(
  +s: K.Night, +e: K.NightEvent, +a: Nat, +b: Nat,
  hcb: {K.comesBefore(L.nightNotes(s), a, b) == True{} : Bool},
  ewa: {K.notRemoved(K.ECon{e, K.ENil{}}, a) == True{} : Bool},
  ewb: {K.notRemoved(K.ECon{e, K.ENil{}}, b) == True{} : Bool}
) -> {K.comesBefore(L.nightNotes(K.step(s, e)), a, b) == True{} : Bool}:
  match s e:
    case K.Night{notes, withdrawn, locks, bank} K.Heard{note}:
      order_step_heard(notes, withdrawn, locks, bank, note, a, b, hcb)
    case K.Night{notes, withdrawn, locks, bank} K.Withdrawn{wid}:
      hnea = not_true_is_false(Nat.is_eq(wid, a), and_elim_l(Bool.not(Nat.is_eq(wid, a)), True{}, ewa))
      hneb = not_true_is_false(Nat.is_eq(wid, b), and_elim_l(Bool.not(Nat.is_eq(wid, b)), True{}, ewb))
      comesBefore_remove_other(notes, wid, a, b, hcb, hnea, hneb)
    case K.Night{notes, withdrawn, locks, bank} K.Replaced{old, by}:
      hnea = not_true_is_false(Nat.is_eq(old, a), and_elim_l(Bool.not(Nat.is_eq(old, a)), True{}, ewa))
      hneb = not_true_is_false(Nat.is_eq(old, b), and_elim_l(Bool.not(Nat.is_eq(old, b)), True{}, ewb))
      step_replaced_keeps_order_aux(notes, withdrawn, locks, bank, old, a, b,
        K.canReplaceNote(notes, old, by), hcb, hnea, hneb)
    case K.Night{notes, withdrawn, locks, bank} K.Locked{sec}:
      hcb
    case K.Night{notes, withdrawn, locks, bank} K.Ran{kind, paper, given, answered, kl, gp}:
      +s1 = K.step(K.Night{notes, withdrawn, locks, bank}, K.Ran{kind, paper, given, answered, kl, gp})
      eq_n = step_ran_keeps_notes_aux(notes, withdrawn, locks, bank, paper, given, answered,
        K.canReplace(notes, bank, given, answered, kl, gp))
      subst_sym(K.NoteList, xs => {K.comesBefore(xs, a, b) == True{} : Bool}, L.nightNotes(s1), notes, eq_n, hcb)

def order_kept_trace(
  +es: K.NightEventList, +s: K.Night, +a: Nat, +b: Nat,
  hcb: {K.comesBefore(L.nightNotes(s), a, b) == True{} : Bool},
  ewa: {K.notRemoved(es, a) == True{} : Bool},
  ewb: {K.notRemoved(es, b) == True{} : Bool}
) -> {K.comesBefore(L.nightNotes(K.runTrace(es, s)), a, b) == True{} : Bool}:
  match es:
    case K.ENil{}:
      hcb
    case K.ECon{head, tail}:
      notRemoved_split(head, tail, a, ewa,
        {K.comesBefore(L.nightNotes(K.runTrace(tail, K.step(s, head))), a, b) == True{} : Bool},
        ewa_h => ewa_t => notRemoved_split(head, tail, b, ewb,
          {K.comesBefore(L.nightNotes(K.runTrace(tail, K.step(s, head))), a, b) == True{} : Bool},
          ewb_h => ewb_t => order_kept_trace(tail, K.step(s, head), a, b,
            order_step(s, head, a, b, hcb, ewa_h, ewb_h), ewa_t, ewb_t)))

def order_kept_night_go(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +a: Nat, +b: Nat, +db: String, +es: K.NightEventList,
  ea: {K.hasNote(notes, a) == True{} : Bool},
  eb1: {K.hasNote(notes, b) == False{} : Bool},
  eb2: {K.hasNote(notes, b) == False{} : Bool},
  eb_open: {K.hasNat(withdrawn, b) == False{} : Bool},
  ewa: {K.notRemoved(es, a) == True{} : Bool},
  ewb: {K.notRemoved(es, b) == True{} : Bool}
) -> {K.comesBefore(L.nightNotes(K.runTrace(es, K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{K.Note{b, db}}))), a, b) == True{} : Bool}:
  or_f = or_false_l(K.hasNat(withdrawn, b), K.hasNote(notes, b), eb_open, eb1)
  eq_step = step_heard_fresh_eq(notes, withdrawn, locks, bank, b, db, or_f)
  hcb1 = subst_sym(K.Night, st => {K.comesBefore(L.nightNotes(st), a, b) == True{} : Bool},
    K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{K.Note{b, db}}),
    K.Night{K.snocNote(notes, K.Note{b, db}), withdrawn, locks, bank}, eq_step,
    comesBefore_snoc_new(notes, a, b, db, ea, eb2))
  order_kept_trace(es, K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{K.Note{b, db}}), a, b, hcb1, ewa, ewb)

def order_kept_night(
  +s: K.Night, +a: Nat, +b: Nat, +db: String, +es: K.NightEventList,
  ea: {K.hasNote(L.nightNotes(s), a) == True{} : Bool},
  eb_absent: {K.hasNote(L.nightNotes(s), b) == False{} : Bool},
  eb_open: {K.hasNat(L.nightWithdrawn(s), b) == False{} : Bool},
  ewa: {K.notRemoved(es, a) == True{} : Bool},
  ewb: {K.notRemoved(es, b) == True{} : Bool}
) -> {K.comesBefore(L.nightNotes(K.runTrace(es, K.step(s, K.Heard{K.Note{b, db}}))), a, b) == True{} : Bool}:
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      dup_bool_eq(K.hasNote(notes, b), False{}, eb_absent,
        {K.comesBefore(L.nightNotes(K.runTrace(es, K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{K.Note{b, db}}))), a, b) == True{} : Bool},
        eb1 => eb2 => order_kept_night_go(notes, withdrawn, locks, bank, a, b, db, es, ea, eb1, eb2, eb_open, ewa, ewb))

def order_kept_go(
  +s: K.Night, +a: Nat, +b: Nat, +db: String, +es: K.NightEventList,
  ea: {K.hasNote(L.nightNotes(s), a) == True{} : Bool},
  eb_absent: {K.hasNote(L.nightNotes(s), b) == False{} : Bool},
  eb_open: {K.hasNat(L.nightWithdrawn(s), b) == False{} : Bool},
  ewa: {K.notRemoved(es, a) == True{} : Bool},
  ewb: {K.notRemoved(es, b) == True{} : Bool}
) -> {K.comesBefore(L.briefNotes(K.brief(K.runTrace(es, K.step(s, K.Heard{K.Note{b, db}})), K.Redraft{})), a, b) == True{} : Bool}:
  +s1 = K.step(s, K.Heard{K.Note{b, db}})
  +sf = K.runTrace(es, s1)
  %Equal.sym(K.NoteList, L.briefNotes(K.brief(sf, K.Redraft{})), L.nightNotes(sf), briefNotes_eq_nightNotes(sf, K.Redraft{}))
    : {K.comesBefore(_, a, b) == True{} : Bool}
  order_kept_night(s, a, b, db, es, ea, eb_absent, eb_open, ewa, ewb)

def L.order_kept(s, a, b, db, es, ea, eb_absent, eb_open, eneq, ewa, ewb):
  order_kept_go(s, a, b, db, es, ea, eb_absent, eb_open, ewa, ewb)

# ---------------------------------------------------------------------------
# 8a-8d. Replaced{old, by} laws (newest_word_can_win & replaced_needs_a_later_word)
# ---------------------------------------------------------------------------

def step_replaced_valid_eq(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +old: Nat, +by: Nat,
  ec: {K.canReplaceNote(notes, old, by) == True{} : Bool}
) -> {K.step(K.Night{notes, withdrawn, locks, bank}, K.Replaced{old, by})
      == K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, bank} : K.Night}:
  %Equal.sym(Bool, K.canReplaceNote(notes, old, by), True{}, ec)
    : {Bool.pick(K.Night, _,
        K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, bank},
        K.Night{notes, withdrawn, locks, bank})
      == K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, bank} : K.Night}
  {==}

def newest_word_old_hasNote_false(
  +s: K.Night, +old: Nat, +by: Nat, +es: K.NightEventList,
  ec: {K.canReplaceNote(L.nightNotes(s), old, by) == True{} : Bool}
) -> {K.hasNote(L.nightNotes(K.runTrace(es, K.step(s, K.Replaced{old, by}))), old) == False{} : Bool}:
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      eq_step = step_replaced_valid_eq(notes, withdrawn, locks, bank, old, by, ec)
      subst_sym(K.Night, st => {K.hasNote(L.nightNotes(K.runTrace(es, st)), old) == False{} : Bool},
        K.step(K.Night{notes, withdrawn, locks, bank}, K.Replaced{old, by}),
        K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, bank}, eq_step,
        withdrawn_trace(es, K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, bank}, old,
          hasNat_addNat_self(withdrawn, old), hasNote_remove_self(notes, old)))

def newest_word_can_win_old_out_go(
  +s: K.Night, +old: Nat, +by: Nat, +es: K.NightEventList, +k: K.RunKind,
  ec: {K.canReplaceNote(L.nightNotes(s), old, by) == True{} : Bool}
) -> {K.lookup(L.briefNotes(K.brief(K.runTrace(es, K.step(s, K.Replaced{old, by})), k)), old) == K.SNone{} : K.MaybeString}:
  +s1 = K.step(s, K.Replaced{old, by})
  +sf = K.runTrace(es, s1)
  %Equal.sym(K.NoteList, L.briefNotes(K.brief(sf, k)), L.nightNotes(sf), briefNotes_eq_nightNotes(sf, k))
    : {K.lookup(_, old) == K.SNone{} : K.MaybeString}
  lookup_of_hasNote_false(L.nightNotes(sf), old, newest_word_old_hasNote_false(s, old, by, es, ec))

def L.newest_word_can_win_old_out(s, old, by, es, k, ec):
  newest_word_can_win_old_out_go(s, old, by, es, k, ec)

def newest_word_by_stays_night(
  +s: K.Night, +old: Nat, +by: Nat, +db: String, +es: K.NightEventList,
  ec: {K.canReplaceNote(L.nightNotes(s), old, by) == True{} : Bool},
  eb: {K.lookup(L.nightNotes(s), by) == K.SSome{db} : K.MaybeString},
  ew: {K.notRemoved(es, by) == True{} : Bool}
) -> {K.lookup(L.nightNotes(K.runTrace(es, K.step(s, K.Replaced{old, by}))), by) == K.SSome{db} : K.MaybeString}:
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      dup_bool_eq(K.canReplaceNote(notes, old, by), True{}, ec,
        {K.lookup(L.nightNotes(K.runTrace(es, K.step(K.Night{notes, withdrawn, locks, bank}, K.Replaced{old, by}))), by) == K.SSome{db} : K.MaybeString},
        ec1 => ec2 => lookup_trace(es, K.step(K.Night{notes, withdrawn, locks, bank}, K.Replaced{old, by}), by, db,
          step_replaced_keeps_lookup_aux(notes, withdrawn, locks, bank, old, by, db,
            K.canReplaceNote(notes, old, by), eb,
            not_true_is_false(Nat.is_eq(old, by),
              and_elim_l(Bool.not(Nat.is_eq(old, by)), K.comesBefore(notes, old, by), ec1))),
          ew))

def newest_word_can_win_by_stays_go(
  +s: K.Night, +old: Nat, +by: Nat, +db: String, +es: K.NightEventList, +k: K.RunKind,
  ec: {K.canReplaceNote(L.nightNotes(s), old, by) == True{} : Bool},
  eb: {K.lookup(L.nightNotes(s), by) == K.SSome{db} : K.MaybeString},
  ew: {K.notRemoved(es, by) == True{} : Bool}
) -> {K.lookup(L.briefNotes(K.brief(K.runTrace(es, K.step(s, K.Replaced{old, by})), k)), by) == K.SSome{db} : K.MaybeString}:
  +s1 = K.step(s, K.Replaced{old, by})
  +sf = K.runTrace(es, s1)
  %Equal.sym(K.NoteList, L.briefNotes(K.brief(sf, k)), L.nightNotes(sf), briefNotes_eq_nightNotes(sf, k))
    : {K.lookup(_, by) == K.SSome{db} : K.MaybeString}
  newest_word_by_stays_night(s, old, by, db, es, ec, eb, ew)

def L.newest_word_can_win_by_stays(s, old, by, db, es, k, ec, eb, ew):
  newest_word_can_win_by_stays_go(s, old, by, db, es, k, ec, eb, ew)

def newest_word_replaces_bank_step(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList,
  +old: Nat, +by: Nat, +p0: Nat, +p1: Nat, +k: K.RunKind
) -> {L.nightBank(
        K.step(
          K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, K.Banked{p0, K.NCon{old, K.NNil{}}}},
          K.Ran{k, p1, K.NCon{by, K.NNil{}}, K.NCon{by, K.NNil{}}, True{}, True{}}))
      == K.Banked{p1, K.NCon{by, K.NNil{}}} : K.Bank}:
  %Equal.sym(Bool, Nat.is_eq(by, by), True{}, nat_eq_refl(by))
    : {L.nightBank(Bool.pick(K.Night,
        Bool.and(Bool.and(Bool.or(_, False{}), True{}),
          Bool.and(K.implies(K.hasNote(K.removeNote(notes, old), old), Bool.or(Nat.is_eq(by, old), False{})), True{})),
        K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks,
          K.Banked{p1, Bool.pick(K.NatList, Bool.or(Bool.or(_, False{}), Bool.or(Nat.is_eq(old, by), False{})), K.NCon{by, K.NNil{}}, K.NNil{})}},
        K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, K.Banked{p0, K.NCon{old, K.NNil{}}}}))
      == K.Banked{p1, K.NCon{by, K.NNil{}}} : K.Bank}
  %Equal.sym(Bool, K.hasNote(K.removeNote(notes, old), old), False{}, hasNote_remove_self(notes, old))
    : {L.nightBank(Bool.pick(K.Night,
        Bool.and(K.implies(_, Bool.or(Nat.is_eq(by, old), False{})), True{}),
        K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, K.Banked{p1, K.NCon{by, K.NNil{}}}},
        K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, K.Banked{p0, K.NCon{old, K.NNil{}}}}))
      == K.Banked{p1, K.NCon{by, K.NNil{}}} : K.Bank}
  {==}

def newest_word_replaces_bank_go(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList,
  +old: Nat, +by: Nat, +p0: Nat, +p1: Nat, +k: K.RunKind,
  ec: {K.canReplaceNote(notes, old, by) == True{} : Bool}
) -> {L.nightBank(
        K.step(
          K.step(K.Night{notes, withdrawn, locks, K.Banked{p0, K.NCon{old, K.NNil{}}}}, K.Replaced{old, by}),
          K.Ran{k, p1, K.NCon{by, K.NNil{}}, K.NCon{by, K.NNil{}}, True{}, True{}}))
      == K.Banked{p1, K.NCon{by, K.NNil{}}} : K.Bank}:
  eq_step = step_replaced_valid_eq(notes, withdrawn, locks, K.Banked{p0, K.NCon{old, K.NNil{}}}, old, by, ec)
  subst_sym(K.Night,
    st => {L.nightBank(K.step(st, K.Ran{k, p1, K.NCon{by, K.NNil{}}, K.NCon{by, K.NNil{}}, True{}, True{}}))
           == K.Banked{p1, K.NCon{by, K.NNil{}}} : K.Bank},
    K.step(K.Night{notes, withdrawn, locks, K.Banked{p0, K.NCon{old, K.NNil{}}}}, K.Replaced{old, by}),
    K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, K.Banked{p0, K.NCon{old, K.NNil{}}}},
    eq_step,
    newest_word_replaces_bank_step(notes, withdrawn, locks, old, by, p0, p1, k))

def L.newest_word_replaces_bank(notes, withdrawn, locks, old, by, p0, p1, k, ec):
  newest_word_replaces_bank_go(notes, withdrawn, locks, old, by, p0, p1, k, ec)

def replaced_needs_a_later_word_go(
  +s: K.Night, +old: Nat, +by: Nat,
  ec: {K.canReplaceNote(L.nightNotes(s), old, by) == False{} : Bool}
) -> {K.step(s, K.Replaced{old, by}) == s : K.Night}:
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      %Equal.sym(Bool, K.canReplaceNote(notes, old, by), False{}, ec)
        : {Bool.pick(K.Night, _,
            K.Night{K.removeNote(notes, old), K.addNat(withdrawn, old), locks, bank},
            K.Night{notes, withdrawn, locks, bank})
          == K.Night{notes, withdrawn, locks, bank} : K.Night}
      {==}

def L.replaced_needs_a_later_word(s, old, by, ec):
  replaced_needs_a_later_word_go(s, old, by, ec)

# ---------------------------------------------------------------------------
# 9a-9e. bank_guard
# ---------------------------------------------------------------------------

def L.bank_guard_gates(s, k, p, g, a, kl):
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      {==}

def L.bank_guard_locks(s, k, p, g, a, gp):
  match s gp:
    case K.Night{notes, withdrawn, locks, bank} False{}:
      {==}
    case K.Night{notes, withdrawn, locks, bank} True{}:
      {==}

def bank_guard_given_go(
  +s: K.Night, +k: K.RunKind, +p: Nat, +g: K.NatList, +a: K.NatList, +kl: Bool, +gp: Bool,
  eg: {K.allIn(g, a) == False{} : Bool}
) -> {L.nightBank(K.step(s, K.Ran{k, p, g, a, kl, gp})) == L.nightBank(s) : K.Bank}:
  match s kl gp:
    case K.Night{notes, withdrawn, locks, bank} _ False{}:
      {==}
    case K.Night{notes, withdrawn, locks, bank} False{} True{}:
      {==}
    case K.Night{notes, withdrawn, locks, bank} True{} True{}:
      %Equal.sym(Bool, K.allIn(g, a), False{}, eg)
        : {L.nightBank(Bool.pick(K.Night, Bool.and(_, K.preservesBankWord(notes, bank, a)),
            K.Night{notes, withdrawn, locks, K.Banked{p, K.keepAnswered(a, g, bank)}},
            K.Night{notes, withdrawn, locks, bank})) == bank : K.Bank}
      {==}

def L.bank_guard_given(s, k, p, g, a, kl, gp, eg):
  bank_guard_given_go(s, k, p, g, a, kl, gp, eg)

def bank_guard_refused_go(
  +s: K.Night, +k: K.RunKind, +p: Nat, +g: K.NatList, +a: K.NatList, +kl: Bool, +gp: Bool,
  er: {K.canReplace(L.nightNotes(s), L.nightBank(s), g, a, kl, gp) == False{} : Bool}
) -> {L.nightBank(K.step(s, K.Ran{k, p, g, a, kl, gp})) == L.nightBank(s) : K.Bank}:
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      %Equal.sym(Bool, K.canReplace(notes, bank, g, a, kl, gp), False{}, er)
        : {L.nightBank(Bool.pick(K.Night, _,
            K.Night{notes, withdrawn, locks, K.Banked{p, K.keepAnswered(a, g, bank)}},
            K.Night{notes, withdrawn, locks, bank})) == bank : K.Bank}
      {==}

def L.bank_guard_refused(s, k, p, g, a, kl, gp, er):
  bank_guard_refused_go(s, k, p, g, a, kl, gp, er)

def implies_and4_prefix(+a: Bool, +b: Bool, +c: Bool, +d: Bool)
  -> {K.implies(Bool.and(a, Bool.and(b, Bool.and(c, d))), Bool.and(a, Bool.and(b, c))) == True{} : Bool}:
  match a b c d:
    case False{} _ _ _:
      {==}
    case True{} False{} _ _:
      {==}
    case True{} True{} False{} _:
      {==}
    case True{} True{} True{} False{}:
      {==}
    case True{} True{} True{} True{}:
      {==}

def bank_guard_only_if_go(+notes: K.NoteList, +bank: K.Bank, +g: K.NatList, +a: K.NatList, +kl: Bool, +gp: Bool)
  -> {K.implies(K.canReplace(notes, bank, g, a, kl, gp), Bool.and(gp, Bool.and(kl, K.allIn(g, a)))) == True{} : Bool}:
  implies_and4_prefix(gp, kl, K.allIn(g, a), K.preservesBankWord(notes, bank, a))

def L.bank_guard_only_if(notes, bank, g, a, kl, gp):
  bank_guard_only_if_go(notes, bank, g, a, kl, gp)

# ---------------------------------------------------------------------------
# 10. bank_keeps_word (premise: neither withdrawn nor replaced)
# ---------------------------------------------------------------------------

def step_ran_keeps_word_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +paper: Nat, +given: K.NatList, +answered: K.NatList, +kl: Bool, +gp: Bool, +id: Nat,
  +b: Bool, eb: {b == K.canReplace(notes, bank, given, answered, kl, gp) : Bool},
  en: {K.hasNote(notes, id) == True{} : Bool},
  ebank: {K.bankAnswers(bank, id) == True{} : Bool}
) -> {K.bankAnswers(L.nightBank(Bool.pick(K.Night, b,
        K.Night{notes, withdrawn, locks, K.Banked{paper, K.keepAnswered(answered, given, bank)}},
        K.Night{notes, withdrawn, locks, bank})), id) == True{} : Bool}:
  match b:
    case False{}:
      ebank
    case True{}:
      hcan = Equal.sym(Bool, True{}, K.canReplace(notes, bank, given, answered, kl, gp), eb)
      h1 = and_elim_r(gp, Bool.and(kl, Bool.and(K.allIn(given, answered), K.preservesBankWord(notes, bank, answered))), hcan)
      h2 = and_elim_r(kl, Bool.and(K.allIn(given, answered), K.preservesBankWord(notes, bank, answered)), h1)
      hp = and_elim_r(K.allIn(given, answered), K.preservesBankWord(notes, bank, answered), h2)
      dup_bool_eq(K.bankAnswers(bank, id), True{}, ebank,
        {K.hasNat(K.keepAnswered(answered, given, bank), id) == True{} : Bool},
        eb1 => eb2 => keepAnswered_has(answered, given, bank, id,
          preservesBankWord_lookup(notes, bank, answered, id, hp, eb1, en), eb2))

def bank_step_heard(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +note: K.Note, +id: Nat,
  eb: {K.bankAnswers(bank, id) == True{} : Bool}
) -> {K.bankAnswers(L.nightBank(K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{note})), id) == True{} : Bool}:
  match note:
    case K.Note{nid, dir}:
      +s1 = K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{K.Note{nid, dir}})
      eq_b = step_heard_keeps_bank_aux(notes, withdrawn, locks, bank, K.Note{nid, dir},
        Bool.or(K.hasNat(withdrawn, nid), K.hasNote(notes, nid)))
      subst_sym(K.Bank, bk => {K.bankAnswers(bk, id) == True{} : Bool}, L.nightBank(s1), bank, eq_b, eb)

def bank_keeps_word_step(
  +s: K.Night, +e: K.NightEvent, +id: Nat,
  en: {K.hasNote(L.nightNotes(s), id) == True{} : Bool},
  eb: {K.bankAnswers(L.nightBank(s), id) == True{} : Bool}
) -> {K.bankAnswers(L.nightBank(K.step(s, e)), id) == True{} : Bool}:
  match s e:
    case K.Night{notes, withdrawn, locks, bank} K.Heard{note}:
      bank_step_heard(notes, withdrawn, locks, bank, note, id, eb)
    case K.Night{notes, withdrawn, locks, bank} K.Withdrawn{wid}:
      eb
    case K.Night{notes, withdrawn, locks, bank} K.Replaced{old, by}:
      +s1 = K.step(K.Night{notes, withdrawn, locks, bank}, K.Replaced{old, by})
      eq_b = step_replaced_keeps_bank_aux(notes, withdrawn, locks, bank, old,
        K.canReplaceNote(notes, old, by))
      subst_sym(K.Bank, bk => {K.bankAnswers(bk, id) == True{} : Bool}, L.nightBank(s1), bank, eq_b, eb)
    case K.Night{notes, withdrawn, locks, bank} K.Locked{sec}:
      eb
    case K.Night{notes, withdrawn, locks, bank} K.Ran{kind, paper, given, answered, kl, gp}:
      step_ran_keeps_word_aux(notes, withdrawn, locks, bank, paper, given, answered, kl, gp, id,
        K.canReplace(notes, bank, given, answered, kl, gp), {==}, en, eb)

def bank_keeps_word_trace(
  +es: K.NightEventList, +s: K.Night, +id: Nat,
  en: {K.hasNote(L.nightNotes(s), id) == True{} : Bool},
  eb: {K.bankAnswers(L.nightBank(s), id) == True{} : Bool},
  ew: {K.notRemoved(es, id) == True{} : Bool}
) -> {K.bankAnswers(L.nightBank(K.runTrace(es, s)), id) == True{} : Bool}:
  match es:
    case K.ENil{}:
      eb
    case K.ECon{head, tail}:
      dup_bool_eq(K.hasNote(L.nightNotes(s), id), True{}, en,
        {K.bankAnswers(L.nightBank(K.runTrace(tail, K.step(s, head))), id) == True{} : Bool},
        en_a => en_b => notRemoved_split(head, tail, id, ew,
          {K.bankAnswers(L.nightBank(K.runTrace(tail, K.step(s, head))), id) == True{} : Bool},
          ew_h => ew_t => bank_keeps_word_trace(tail, K.step(s, head), id,
            hasNote_step(s, head, id, en_a, ew_h),
            bank_keeps_word_step(s, head, id, en_b, eb), ew_t)))

def L.bank_keeps_word(s, id, es, en, eb, ew):
  bank_keeps_word_trace(es, s, id, en, eb, ew)

# ---------------------------------------------------------------------------
# 11a. late_word_not_answered & 11b. late_word_stays_due
# ---------------------------------------------------------------------------

def step_ran_absent_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +paper: Nat, +given: K.NatList, +answered: K.NatList, +id: Nat, +b: Bool,
  eb: {K.bankAnswers(bank, id) == False{} : Bool},
  eg: {K.hasNat(given, id) == False{} : Bool}
) -> {K.bankAnswers(L.nightBank(Bool.pick(K.Night, b,
        K.Night{notes, withdrawn, locks, K.Banked{paper, K.keepAnswered(answered, given, bank)}},
        K.Night{notes, withdrawn, locks, bank})), id) == False{} : Bool}:
  match b:
    case False{}:
      eb
    case True{}:
      keepAnswered_absent(answered, given, bank, id, eg, eb)

def late_word_after_heard(
  +s1: K.Night, +id: Nat, +k: K.RunKind, +p: Nat, +g: K.NatList, +a: K.NatList, +kl: Bool, +gp: Bool,
  eb: {K.bankAnswers(L.nightBank(s1), id) == False{} : Bool},
  eg: {K.hasNat(g, id) == False{} : Bool}
) -> {K.bankAnswers(L.nightBank(K.step(s1, K.Ran{k, p, g, a, kl, gp})), id) == False{} : Bool}:
  match s1:
    case K.Night{notes, withdrawn, locks, bank}:
      step_ran_absent_aux(notes, withdrawn, locks, bank, p, g, a, id,
        K.canReplace(notes, bank, g, a, kl, gp), eb, eg)

def late_word_not_answered_go(
  +s: K.Night, +id: Nat, +d: String, +k: K.RunKind, +p: Nat, +g: K.NatList, +a: K.NatList, +kl: Bool, +gp: Bool,
  eb: {K.bankAnswers(L.nightBank(s), id) == False{} : Bool},
  eg: {K.hasNat(g, id) == False{} : Bool}
) -> {K.bankAnswers(L.nightBank(K.step(K.step(s, K.Heard{K.Note{id, d}}), K.Ran{k, p, g, a, kl, gp})), id) == False{} : Bool}:
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      +s1 = K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{K.Note{id, d}})
      eq_b = step_heard_keeps_bank_aux(notes, withdrawn, locks, bank, K.Note{id, d},
        Bool.or(K.hasNat(withdrawn, id), K.hasNote(notes, id)))
      eb1 = subst_sym(K.Bank, bk => {K.bankAnswers(bk, id) == False{} : Bool}, L.nightBank(s1), bank, eq_b, eb)
      late_word_after_heard(s1, id, k, p, g, a, kl, gp, eb1, eg)

def L.late_word_not_answered(s, id, d, k, p, g, a, kl, gp, eb, eg):
  late_word_not_answered_go(s, id, d, k, p, g, a, kl, gp, eb, eg)

def isDue_intro(
  +s: K.Night, +id: Nat,
  en: {K.hasNote(L.nightNotes(s), id) == True{} : Bool},
  eb: {K.bankAnswers(L.nightBank(s), id) == False{} : Bool}
) -> {K.isDue(s, id) == True{} : Bool}:
  match s:
    case K.Night{notes, withdrawn, locks, bank}:
      %Equal.sym(Bool, K.hasNote(notes, id), True{}, en)
        : {Bool.and(_, Bool.not(K.bankAnswers(bank, id))) == True{} : Bool}
      %Equal.sym(Bool, K.bankAnswers(bank, id), False{}, eb)
        : {Bool.not(_) == True{} : Bool}
      {==}

def late_word_stays_due_go(
  +s: K.Night, +id: Nat, +d: String, +k: K.RunKind, +p: Nat, +g: K.NatList, +a: K.NatList, +kl: Bool, +gp: Bool,
  ew: {K.hasNat(L.nightWithdrawn(s), id) == False{} : Bool},
  eb: {K.bankAnswers(L.nightBank(s), id) == False{} : Bool},
  eg: {K.hasNat(g, id) == False{} : Bool}
) -> {K.isDue(K.step(K.step(s, K.Heard{K.Note{id, d}}), K.Ran{k, p, g, a, kl, gp}), id) == True{} : Bool}:
  +s1 = K.step(s, K.Heard{K.Note{id, d}})
  +s2 = K.step(s1, K.Ran{k, p, g, a, kl, gp})
  en1 = step_heard_has_self(s, id, d, ew)
  en2 = hasNote_trace(K.ECon{K.Ran{k, p, g, a, kl, gp}, K.ENil{}}, s1, id, en1, {==})
  eb2 = L.late_word_not_answered(s, id, d, k, p, g, a, kl, gp, eb, eg)
  isDue_intro(s2, id, en2, eb2)

def L.late_word_stays_due(s, id, d, k, p, g, a, kl, gp, ew, eb, eg):
  late_word_stays_due_go(s, id, d, k, p, g, a, kl, gp, ew, eb, eg)

# ---------------------------------------------------------------------------
# 12a & 12b. never_paperless
# ---------------------------------------------------------------------------

def never_paperless_refused_go(
  +s: K.Night, +k: K.RunKind, +p: Nat, +g: K.NatList, +a: K.NatList, +kl: Bool, +gp: Bool,
  hb: {K.hasBank(L.nightBank(s)) == True{} : Bool},
  er: {K.canReplace(L.nightNotes(s), L.nightBank(s), g, a, kl, gp) == False{} : Bool}
) -> {K.hasBank(L.nightBank(K.step(s, K.Ran{k, p, g, a, kl, gp}))) == True{} : Bool}:
  eq_b = L.bank_guard_refused(s, k, p, g, a, kl, gp, er)
  %Equal.sym(K.Bank, L.nightBank(K.step(s, K.Ran{k, p, g, a, kl, gp})), L.nightBank(s), eq_b)
    : {K.hasBank(_) == True{} : Bool}
  hb

def L.never_paperless_refused(s, k, p, g, a, kl, gp, hb, er):
  never_paperless_refused_go(s, k, p, g, a, kl, gp, hb, er)

def step_ran_keeps_hasBank_aux(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +paper: Nat, +given: K.NatList, +answered: K.NatList, +b: Bool,
  hb: {K.hasBank(bank) == True{} : Bool}
) -> {K.hasBank(L.nightBank(Bool.pick(K.Night, b,
        K.Night{notes, withdrawn, locks, K.Banked{paper, K.keepAnswered(answered, given, bank)}},
        K.Night{notes, withdrawn, locks, bank}))) == True{} : Bool}:
  match b:
    case True{}:
      {==}
    case False{}:
      hb

def hasBank_step_heard(
  +notes: K.NoteList, +withdrawn: K.NatList, +locks: K.NatList, +bank: K.Bank,
  +note: K.Note,
  hb: {K.hasBank(bank) == True{} : Bool}
) -> {K.hasBank(L.nightBank(K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{note}))) == True{} : Bool}:
  match note:
    case K.Note{nid, dir}:
      +s1 = K.step(K.Night{notes, withdrawn, locks, bank}, K.Heard{K.Note{nid, dir}})
      eq_b = step_heard_keeps_bank_aux(notes, withdrawn, locks, bank, K.Note{nid, dir},
        Bool.or(K.hasNat(withdrawn, nid), K.hasNote(notes, nid)))
      subst_sym(K.Bank, bk => {K.hasBank(bk) == True{} : Bool}, L.nightBank(s1), bank, eq_b, hb)

def hasBank_step(
  +s: K.Night, +e: K.NightEvent,
  hb: {K.hasBank(L.nightBank(s)) == True{} : Bool}
) -> {K.hasBank(L.nightBank(K.step(s, e))) == True{} : Bool}:
  match s e:
    case K.Night{notes, withdrawn, locks, bank} K.Heard{note}:
      hasBank_step_heard(notes, withdrawn, locks, bank, note, hb)
    case K.Night{notes, withdrawn, locks, bank} K.Withdrawn{wid}:
      hb
    case K.Night{notes, withdrawn, locks, bank} K.Replaced{old, by}:
      +s1 = K.step(K.Night{notes, withdrawn, locks, bank}, K.Replaced{old, by})
      eq_b = step_replaced_keeps_bank_aux(notes, withdrawn, locks, bank, old,
        K.canReplaceNote(notes, old, by))
      subst_sym(K.Bank, bk => {K.hasBank(bk) == True{} : Bool}, L.nightBank(s1), bank, eq_b, hb)
    case K.Night{notes, withdrawn, locks, bank} K.Locked{sec}:
      hb
    case K.Night{notes, withdrawn, locks, bank} K.Ran{kind, paper, given, answered, kl, gp}:
      step_ran_keeps_hasBank_aux(notes, withdrawn, locks, bank, paper, given, answered,
        K.canReplace(notes, bank, given, answered, kl, gp), hb)

def never_paperless_go(
  +es: K.NightEventList, +s: K.Night,
  hb: {K.hasBank(L.nightBank(s)) == True{} : Bool}
) -> {K.hasBank(L.nightBank(K.runTrace(es, s))) == True{} : Bool}:
  match es:
    case K.ENil{}:
      hb
    case K.ECon{head, tail}:
      never_paperless_go(tail, K.step(s, head), hasBank_step(s, head, hb))

def L.never_paperless_trace(s, es, hb):
  never_paperless_go(es, s, hb)

# ---------------------------------------------------------------------------
# 13-15. empty_night_empty_brief, quiet_night_first_draft, bank_decision_matches_can_replace
# ---------------------------------------------------------------------------

def L.empty_night_empty_brief(k):
  {==}

def L.quiet_night_first_draft(p):
  {==}

def bank_decision_bool(+hb: Bool, +gp: Bool, +kl: Bool, +ag: Bool, +kp: Bool)
  -> {String.eq(K.bankDecision(hb, gp, kl, ag, kp), "replace")
      == Bool.and(gp, Bool.and(kl, Bool.and(ag, Bool.or(Bool.not(hb), kp)))) : Bool}:
  match hb gp kl ag kp:
    case _ False{} _ _ _:
      {==}
    case _ True{} False{} _ _:
      {==}
    case _ True{} True{} False{} _:
      {==}
    case False{} True{} True{} True{} _:
      {==}
    case True{} True{} True{} True{} False{}:
      {==}
    case True{} True{} True{} True{} True{}:
      {==}

def bank_decision_matches_go(+notes: K.NoteList, +bank: K.Bank, +g: K.NatList, +a: K.NatList, +kl: Bool, +gp: Bool)
  -> {String.eq(K.bankDecision(K.hasBank(bank), gp, kl, K.allIn(g, a), K.preservesBankWord(notes, bank, a)), "replace")
      == K.canReplace(notes, bank, g, a, kl, gp) : Bool}:
  match bank:
    case K.NoBank{}:
      bank_decision_bool(False{}, gp, kl, K.allIn(g, a), True{})
    case K.Banked{paper, answered}:
      bank_decision_bool(True{}, gp, kl, K.allIn(g, a), K.preservesIds(answered, notes, a))

def L.bank_decision_matches_can_replace(notes, bank, g, a, kl, gp):
  bank_decision_matches_go(notes, bank, g, a, kl, gp)
