import type { FloodEvent } from "./flood";
import type { GazetteEvent } from "./gazette";

export function label(en: string, zhTW: string) {
  return { en, "zh-TW": zhTW } as const;
}

export type Entry = Readonly<{
  decisionId: `flood:${string}` | `elm:${string}`;
  id: `e:${string}`;
  label: ReturnType<typeof label>;
  pack?: 1 | 2 | 3 | 4 | 5 | 6;
}>;

type DutyId = `d:${string}`;
export type CommonEvent = Entry & Readonly<
  | { kind: "challenge"; target: Entry["id"]; duty: DutyId; route: string }
  | { kind: "sunset"; day?: number }
  | { kind: "handover"; to: string; accepted: boolean; route: string;
      carry: readonly DutyId[]; privateHistory: boolean }
  | { kind: "answer"; duty: DutyId; by: string; target: Entry["id"] }
>;
export type Event = FloodEvent | GazetteEvent;
export type Scenario = Readonly<{
  decisionId: Entry["decisionId"];
  label: Entry["label"];
  keeper: string;
  successor: string;
  route: string;
  events: readonly Event[];
}>;

export type Duty = Readonly<{ id: DutyId; origin: Entry["id"]; owner: string }>;
export type Ledger = Readonly<{
  authority: "in-term" | "expired";
  owner: string;
  open: readonly Duty[];
  closed: readonly DutyId[];
}>;

export type Verdict =
  | Readonly<{ blocked: string }>
  | Readonly<{
      outcome: string;
      open?: readonly DutyId[];
      close?: readonly DutyId[];
      facts?: Readonly<Record<string, string | boolean | number | readonly string[]>>;
    }>;

export function unreachable(event: never): never {
  throw new TypeError(`Unknown fixture event: ${JSON.stringify(event)}`);
}
