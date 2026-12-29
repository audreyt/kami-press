/**
 * Compiler ABI for kernel.generated.mjs (Bend 2.0.41): the desk check.
 *
 * Bool is native; Nat is a number from 0 to 2^53; datatypes are tagged
 * `{ $: "Ctor", field: value }`; List is `{ $: "Nil" }` / `{ $: "Con", head, tail }`.
 * not Bend: declare the native JS types used by the desk and HTML adapters.
 */

export type BendList<T> =
  | { readonly $: "Nil" }
  | { readonly $: "Con"; readonly head: T; readonly tail: BendList<T> };

export type SortName = "Household" | "Work" | "Program" | "Season";
export type ActName = "Wrote" | "Opened" | "Merged" | "Spoke" | "Moved";
export type ReasonName =
  | "ProgramLeads"
  | "TooManyPrograms"
  | "ProgramsTooLong"
  | "ClockChain"
  | "OverQuoted"
  | "NoPlainSentence"
  | "ToldTwice"
  | "StrayPhoto"
  | "Padded"
  | "Unsourced"
  | "Miscredit"
  | "Misattributed"
  | "Relation";

export interface BendLimits {
  readonly $: "Limits";
  readonly programs: number;
  readonly program_chars: number;
  readonly chain: number;
  readonly quote: number;
  readonly twice: number;
  readonly stretch: number;
  readonly small: number;
  readonly again: number;
  readonly times: number;
}

export interface BendDeed {
  readonly $: "Deed";
  readonly who: number;
  readonly act: { readonly $: ActName };
}

export interface BendPaper {
  readonly $: "Paper";
  readonly lead: { readonly $: SortName };
  readonly news: number;
  readonly items: BendList<{
    readonly $: "Item";
    readonly who: number;
    readonly kind: { readonly $: SortName };
    readonly clock: boolean;
    readonly chars: number;
    readonly sourced: boolean;
  }>;
  readonly notices: BendList<{
    readonly $: "Notice";
    readonly quoted: number;
    readonly whole: boolean;
    readonly plain: boolean;
  }>;
  readonly twice: number;
  readonly stray: number;
  readonly miscredit: number;
  readonly relation: number;
  readonly stories: BendList<{
    readonly $: "Story";
    readonly told: number;
    readonly source: number;
    readonly retold: number;
    readonly clocks: number;
  }>;
  readonly tellings: BendList<{
    readonly $: "Telling";
    readonly who: number;
    readonly act: { readonly $: ActName };
    readonly records: BendList<BendDeed>;
  }>;
}

export type BendVerdict =
  | { readonly $: "Release" }
  | { readonly $: "Refuse"; readonly reasons: BendList<{ readonly $: ReasonName }> };

export interface BendTry {
  readonly $: "Try";
  readonly safe: boolean;
  readonly verdict: BendVerdict;
}

export type BendOutcome =
  | { readonly $: "Sent"; readonly nth: number; readonly marked: boolean }
  | { readonly $: "Held" };

declare const kernel: {
  implicit_year: (year: number, issueMonth: number, month: number) => number;
  print_year: (inferred: number, event: number) => boolean;
  judge: (limits: BendLimits, paper: BendPaper) => BendVerdict;
  settle: (tries: BendList<BendTry>, tries_allowed: number) => BendOutcome;
};
export default kernel;
