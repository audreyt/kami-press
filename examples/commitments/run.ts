import { floodAlternatives } from "./flood";
import { gazetteAlternatives } from "./gazette";
import { counterfactual, replay, type Example } from "./replay";
import { label, type Event } from "./trace";

function demonstrate(example: Example, alternatives: readonly Event[]) {
  return {
    ...replay(example),
    counterfactuals: alternatives.map(attempt => counterfactual(example, attempt)),
  };
}

export function demonstration() {
  return {
    format: "kami-commitment-traces-v1",
    scope: label("Synthetic exercises. No kernel proof or field audit.",
      "虛構演練。這份輸出不是核心證明，也不是現場稽核結果。"),
    flood: demonstrate("flood", floodAlternatives),
    gazette: demonstrate("gazette", gazetteAlternatives),
  } as const;
}

if (import.meta.main) {
  const report = demonstration();
  console.log(JSON.stringify(report, null, 2));
  for (const example of [report.flood, report.gazette]) {
    if (!example.complete || example.counterfactuals.some(c => c.stoppedAt !== c.replacement.id)) {
      process.exitCode = 1;
    }
  }
}
