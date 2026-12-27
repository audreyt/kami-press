import { describe, expect, test } from "bun:test";

import { KERNELS } from "../bend-kernel";
import {
  SUPPORT,
  gradeKernel,
  judgeProve,
  overallVerdict,
  parseReadBack,
  type ProveReport,
  type ReadBack,
} from "../scripts/b2r-check";

const ROUNDTRIP =
  "ROUNDTRIP functions=79 equations=207 confirmed=207 core=79 reader=0 laws=118 core_laws=118 reader_laws=0 outside=0 unread=0";
const EMITTED = "Bend2Rattle EMITTED crate=press_kernel files=16 adts=16 defs=79 laws=118";
// Historical 0.3.0 partial report. These names are not exceptions in the live checker.
const OPEN = [
  "a_record_bears_out_its_author",
  "a_safe_version_always_brings_one_paper",
  "style_never_costs_the_family_its_paper",
];
const CORE: ReadBack = { status: "core", detail: "" };
const REFUSED: ReadBack = { status: "refused", detail: "" };

function report(open: readonly string[], over: Partial<ProveReport> = {}): ProveReport {
  return {
    exitCode: open.length === 0 ? 0 : 1,
    spec: { ok: true, declarations: 110, verdict: "accepted" },
    laws: [
      { name: "a_program_never_leads_over_family_news", status: "proved" },
      ...open.map((name) => ({ name, status: "not found" })),
    ],
    trust: { nativeExtensions: ["nat"], cacheUsed: false, axioms: [], holes: 0 },
    source: { checkedSpec: true, checkedLaws: open.length === 0, summary: "" },
    ...over,
  };
}

describe("b2r read-back result", () => {
  test("every function and law confirmed by the Bend core is core", () => {
    expect(parseReadBack(0, `${ROUNDTRIP}\n${EMITTED}\n`, "", 118).status).toBe("core");
  });

  test("anything confirmed only by b2r's own reader is not core", () => {
    const mixed = ROUNDTRIP.replace("core=79 reader=0", "core=70 reader=9");
    expect(parseReadBack(0, `${mixed}\n${EMITTED}\n`, "", 118).status).toBe("reader");
  });

  test("a law translated without being compared is an error, not a confirmation", () => {
    const uncompared = ROUNDTRIP.replace("laws=118 core_laws=118", "laws=117 core_laws=117");
    expect(parseReadBack(0, `${uncompared}\n${EMITTED}\n`, "", 118).status).toBe("error");
    expect(parseReadBack(0, `${ROUNDTRIP}\n${EMITTED}\n`, "", 119).status).toBe("error");
    expect(parseReadBack(0, `${ROUNDTRIP.replace("confirmed=207", "confirmed=206")}\n${EMITTED}\n`, "", 118).status).toBe("error");
    expect(parseReadBack(0, `${EMITTED}\n`, "", 118).status).toBe("error");
  });

  test("a refusal is told apart from a crash", () => {
    const refusal = "--read-back wrote nothing. Bend did not confirm:\n  core: Error: - expected : run_go(";
    expect(parseReadBack(1, "", refusal, 118).status).toBe("refused");
    expect(parseReadBack(1, "", "Pinned Bend compiler missing", 118)).toEqual({
      status: "error",
      detail: "Pinned Bend compiler missing",
    });
  });
});

describe("b2r AnTT result against the known limits", () => {
  test("a run that matches the declaration, open laws included, has no problem", () => {
    expect(judgeProve(report(OPEN), 1, 4, OPEN)).toEqual([]);
    expect(judgeProve(report([]), 0, 1, [])).toEqual([]);
  });

  test("a prover that exits nonzero is a problem even when its report shows every law proved", () => {
    expect(judgeProve(report([]), 1, 1, [])).toEqual(["b2r prove exited 1 and reported 0, where 0 is expected"]);
    expect(judgeProve(report([], { exitCode: 3 }), 3, 1, [])).toEqual([
      "b2r prove exited 3 and reported 3, where 0 is expected",
    ]);
    expect(judgeProve(report(OPEN), 0, 4, OPEN)).toEqual(["b2r prove exited 0 and reported 1, where 1 is expected"]);
  });

  test("a refuted law fails whatever is declared", () => {
    const refuted = report(OPEN);
    refuted.laws[0] = { name: refuted.laws[0].name, status: "refuted" };
    expect(judgeProve(refuted, 1, 4, OPEN)).toEqual(["AnTT refuted: a_program_never_leads_over_family_news"]);
  });

  test("an open law that is not a known limit fails, and so does a limit that went stale", () => {
    expect(judgeProve(report([...OPEN, "a_new_gap"]), 1, 5, OPEN)).toEqual([
      "not proved and not a known limit: a_new_gap (not found)",
    ]);
    expect(judgeProve(report(OPEN.slice(1)), 1, 3, OPEN)).toEqual([
      `declared as not found, yet no longer open: ${OPEN[0]}`,
    ]);
    const unproved = report(OPEN);
    unproved.laws[1] = { name: OPEN[0], status: "unproved" };
    expect(judgeProve(unproved, 1, 4, OPEN)).toEqual([`not proved and not a known limit: ${OPEN[0]} (unproved)`]);
  });

  test("a cached answer, an axiom, a hole, a wider native set and a missed law each fail", () => {
    const trust = report([]).trust;
    expect(judgeProve(report([], { trust: { ...trust, cacheUsed: true } }), 0, 1, [])).toEqual(["AnTT answered from its cache"]);
    expect(judgeProve(report([], { trust: { ...trust, axioms: ["funext"] } }), 0, 1, [])).toEqual(["AnTT rests on axioms: funext"]);
    expect(judgeProve(report([], { trust: { ...trust, holes: 1 } }), 0, 1, [])).toEqual(["AnTT left 1 hole(s)"]);
    expect(judgeProve(report([], { trust: { ...trust, nativeExtensions: ["nat", "string"] } }), 0, 1, [])).toEqual([
      "native extensions are [nat, string], not nat alone",
    ]);
    expect(judgeProve(report([]), 0, 2, [])).toEqual(["AnTT saw 1 laws; the source has 2"]);
  });

  test("a specification that AnTT rejects, or that was not compared with the kernel, fails", () => {
    const rejected = report([], { spec: { ok: false, declarations: 0, verdict: "error", error: "specification mismatch" } });
    expect(judgeProve(rejected, 0, 1, [])).toEqual(["AnTT did not accept the specification: specification mismatch"]);
    const uncompared = report([], { source: { checkedSpec: false, checkedLaws: true, summary: "" } });
    expect(judgeProve(uncompared, 0, 1, [])).toEqual(["specs/Lib.antt was not compared with the kernel source"]);
  });
});

describe("a limitation is never a pass", () => {
  test("FULL needs a core read-back, a prover that exits 0 and every law proved", () => {
    expect(gradeKernel([], CORE, 0, report([]))).toBe("FULL");
    expect(gradeKernel([], { status: "reader", detail: "" }, 0, report([]))).toBe("PARTIAL");
    expect(gradeKernel([], CORE, 1, report([]))).toBe("PARTIAL");
    expect(gradeKernel([], CORE, 0, report(OPEN))).toBe("PARTIAL");
    expect(gradeKernel([], CORE, undefined, undefined)).toBe("PARTIAL");
  });

  test("a refused read-back and open laws that match the known limits are PARTIAL, and any problem is FAIL", () => {
    expect(gradeKernel(judgeProve(report(OPEN), 1, 4, OPEN), REFUSED, 1, report(OPEN))).toBe("PARTIAL");
    expect(gradeKernel([], REFUSED, 0, report([]))).toBe("PARTIAL");
    expect(gradeKernel(["AnTT refuted: a_law"], CORE, 0, report([]))).toBe("FAIL");
  });

  test("only two FULL kernels exit 0; known limits exit 3; a failure exits 1", () => {
    expect(overallVerdict(["FULL", "FULL"])).toEqual({ verdict: "FULL", exitCode: 0 });
    expect(overallVerdict(["FULL", "PARTIAL"])).toEqual({ verdict: "INCOMPLETE", exitCode: 3 });
    expect(overallVerdict(["PARTIAL", "PARTIAL"])).toEqual({ verdict: "INCOMPLETE", exitCode: 3 });
    expect(overallVerdict(["PARTIAL", "FAIL"])).toEqual({ verdict: "FAIL", exitCode: 1 });
    expect(overallVerdict([])).toEqual({ verdict: "FAIL", exitCode: 1 });
    expect(overallVerdict(["FULL"])).toEqual({ verdict: "FAIL", exitCode: 1 });
  });
});

describe("declared support", () => {
  test("names every proved kernel and a laws file among its pinned inputs", () => {
    expect(Object.keys(SUPPORT)).toEqual(KERNELS.map((source) => source.kernel));
    for (const source of KERNELS) expect(source.inputs).toContain(SUPPORT[source.kernel].laws);
  });
});
