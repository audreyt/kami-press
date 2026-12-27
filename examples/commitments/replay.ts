import { flood } from "./flood";
import { gazette } from "./gazette";
import { decide } from "./rules";
import { type Event, type Ledger, type Scenario, type Verdict } from "./trace";

const scenarios = { flood, gazette } as const;
export type Example = keyof typeof scenarios;

type Context = Readonly<{ scenario: Scenario; history: readonly Event[]; ledger: Ledger }>;
type Row = Readonly<{ event: Event; result: Verdict; ledger: Ledger }>;

function evaluate(event: Event, context: Context): Verdict {
  const { scenario, history, ledger } = context;
  switch (event.kind) {
    case "challenge":
      if (!history.some(e => e.id === event.target)) return { blocked: "unknown-target" };
      if (event.route !== scenario.route) return { blocked: "unreachable-reviewer" };
      return { outcome: "challenge-open", open: [event.duty] };
    case "sunset":
      if (scenario === flood && event.day !== 42) return { blocked: "wrong-sunset" };
      return { outcome: "authority-ended" };
    case "handover": {
      if (ledger.authority !== "expired") return { blocked: "still-active" };
      if (event.privateHistory) return { blocked: "private-history" };
      if (!event.accepted || event.to !== scenario.successor || event.route !== scenario.route) {
        return { blocked: "no-accountable-successor" };
      }
      const carried = new Set(event.carry);
      if (carried.size !== event.carry.length || carried.size !== ledger.open.length ||
          ledger.open.some(d => !carried.has(d.id))) return { blocked: "duties-not-conserved" };
      return { outcome: "transferred" };
    }
    case "answer":
      if (event.by !== ledger.owner) return { blocked: "wrong-owner" };
      if (!ledger.open.some(d => d.id === event.duty && d.origin === event.target)) {
        return { blocked: "wrong-duty" };
      }
      return { outcome: "answered", close: [event.duty] };
    default:
      return decide(event, history);
  }
}

function advance(event: Event, context: Context): Row {
  const { history, ledger, scenario } = context;
  function stop(blocked: string): Row {
    return { event, result: { blocked }, ledger };
  }
  if (event.decisionId !== scenario.decisionId) return stop("wrong-decision");
  if (history.some(e => e.id === event.id)) return stop("duplicate-event");
  if (ledger.authority === "expired" && !["challenge", "answer", "handover"].includes(event.kind)) {
    return stop("authority-expired");
  }
  const result = evaluate(event, context);
  if ("blocked" in result) return { event, result, ledger };

  const { open = [], close = [] } = result;
  if (open.some(id => ledger.closed.includes(id) || ledger.open.some(d => d.id === id))) {
    return stop("duty-id-reused");
  }
  if (close.some(id => !ledger.open.some(d => d.id === id))) return stop("missing-duty");
  const owner = event.kind === "handover" ? event.to : ledger.owner;
  const retained = ledger.open.filter(d => !close.includes(d.id)).map(d => ({ ...d, owner }));
  return {
    event, result,
    ledger: {
      authority: event.kind === "sunset" ? "expired" : ledger.authority,
      owner, closed: [...ledger.closed, ...close],
      open: [...retained, ...open.map(id => ({ id, origin: event.id, owner }))],
    },
  };
}

/**
 * Replay a typed fixture, stopping at the first refusal. The example fixes the order
 * of its milestones. Additional challenges may arrive between them or after exit.
 */
export function replay(example: Example, inputs?: readonly Event[]) {
  const scenario: Scenario = scenarios[example];
  const history: Event[] = [];
  const steps: Row[] = [];
  let ledger: Ledger = { authority: "in-term", owner: scenario.keeper, open: [], closed: [] };
  let cursor = 0;
  for (const event of inputs ?? scenario.events) {
    const expected = scenario.events[cursor];
    const next = event.kind === expected?.kind && event.id === expected.id && event.pack === expected.pack;
    const extra = event.kind === "challenge" && !scenario.events.some(e => e.id === event.id);
    const row = advance(event, { scenario, history, ledger });
    if ("blocked" in row.result) {
      steps.push(row);
      break;
    }
    if (!next && !extra) {
      steps.push({ event, result: { blocked: "out-of-sequence" }, ledger });
      break;
    }
    if (next) cursor++;
    steps.push(row);
    history.push(event);
    ledger = row.ledger;
  }
  const last = steps.at(-1)?.result;
  const stopped = last && "blocked" in last ? last.blocked : null;
  return {
    decisionId: scenario.decisionId, label: scenario.label, challengeRoute: scenario.route,
    complete: stopped === null && cursor === scenario.events.length, stopped, steps, ledger,
  };
}

/** Change only one attempt. Report the event where the fork actually stopped. */
export function counterfactual(example: Example, replacement: Event) {
  const scenario: Scenario = scenarios[example];
  const events = scenario.events.map(e => e.id === replacement.id ? replacement : e);
  const result = replay(example, events);
  return {
    replacement, stoppedAt: result.stopped ? result.steps.at(-1)?.event.id : null,
    stopped: result.stopped, ledger: result.ledger,
  };
}
