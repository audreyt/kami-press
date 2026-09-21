# Bend checker idioms (paid for by this kernel)

## Proof discharge

- **`{==}`** discharges any goal that is definitional (reflexivity after reduction). Most proofs are `{==}` or `match` + `{==}`.
- **Defs must precede use** — order helpers inside-out (callee first). `law` declarations are claims, not callable; only `def`s are.
- **`match` cannot scrutinize a computed value** ("give it its own def"). To case-split on `f(x)`, make a typed helper taking the result as a parameter (`c: Bool`) and call `helper(f(x), …)`.
- **Linearity:** a param used twice (in a type AND a call, or twice in a body) errors "consumed more than once". Typed `def`s mark reusable params `+p: Type`. **Law-filling `def L.*` cannot use `+`** — wrap in a typed helper that takes `+p` and call it once.
- **Free vars in a helper's types must be explicit params** — `h: {String.eq(a, e) == False{} : Bool}` requires `a: String, e: String` params on the helper.
- **`%` rewrite:** `%Equal.sym(Bool, TERM, True{}, e) : {GOAL_WITH_ _ _AT_TERM : Type}` rewrites `TERM`→`True` in the goal using `e : TERM == True`. Use `sym` when `e` proves `TERM == True` (`%e` rewrites LHS→RHS of `e`; `%Equal.sym(...)` rewrites RHS→LHS). Template needs `_` where the term appears, then `{==}` body. Copy the checker's exact expected term (e.g. `List.contains~0(String, String.eq, seen, cur)` — tilde form, not `List.contains(...)`).
- **Catch-all `case _:` leaves scrutinees free** — `Nat.cmp`/`Bool.and`/`pick` stay stuck. Exhaust constructors (`0n`/`1n+_`, `True{}`/`False{}`, each data ctor). A case with an empty context (`b : Nat - Zero - Succ`) is dead: use `Empty.absurd(motive, absurd_bool(e))`.
- **`Bool.and`/`Bool.or`/`pick` reduce only on a concrete first arg** — order disjunctions concrete-first in law statements so `{==}` works.
- **Paren counting:** nested `Bool.pick`/`Or` chains — count closes; the error is "expected a term, observed ':'" at the next line.
- **Duplicate def** = "expected a fresh name" — stale edit left an old copy; delete it.

## Kernel authoring conventions

- Strings → datatypes (`Route`, `Verdict`, `FVerdict`, `QaAction`, `LoopStatus`, `ReviewStep`, `QaStep`, `FinalCheck`, `FReview`, `PressStages`) with `.text`/`.read` codecs and `is_*`/`is_decided` predicates. `RUnknown`/`VOther`/`QAOther` are values, not absences — totality laws are `is_decided(...) == True{}` = `{==}`.
- `Nat` is arbitrary-precision: a JS safe-integer bound is vacuous (`True{}`) in Bend; document it, don't fake the bound. Enforce the bound in the adapter instead.
- Decision order and the trust boundary live in Bend; the adapter follows. Same vocabulary — but Bend is upstream, the host language downstream.
- Conditional facts read best as `implies(p, q) == True` so no hypothesis needs discrimination; equality hypotheses arrive as `for e: {a == b : T}` where a rewrite is the proof.
