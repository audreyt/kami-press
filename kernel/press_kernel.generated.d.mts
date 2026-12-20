/**
 * Compiler ABI for press_kernel.generated.mjs (Bend 2.0.16).
 *
 * Bool/String are native; Nat is bigint; datatypes are tagged
 * `{ $: "Ctor", field: value }`; List is `{ $: "Nil" }` /
 * `{ $: "Con", head, tail }`; PressStages is `{ $: "Stages", ... }`.
 * Dotted def names are flat keys on the default export (`"Route.read"`).
 * Declare only what the adapter calls.
 */

export type Route =
  | { readonly $: "RPass" }
  | { readonly $: "RRewrite" }
  | { readonly $: "RRepair" }
  | { readonly $: "RStop" }
  | { readonly $: "RRevise" }
  | { readonly $: "RUnknown" };

export type ReviewStep =
  | { readonly $: "RSAccept" }
  | { readonly $: "RSAdvisory" }
  | { readonly $: "RSRepair" }
  | { readonly $: "RSFail" };

export type RepairMode =
  | { readonly $: "RMDeterministic" }
  | { readonly $: "RMModel" }
  | { readonly $: "RMRefuse" };

export type Verdict =
  | { readonly $: "VPass" }
  | { readonly $: "VOther" };

export type FVerdict =
  | { readonly $: "FVPass" }
  | { readonly $: "FVFail" }
  | { readonly $: "FVOther" };

export type FReview =
  | { readonly $: "FRFinish" }
  | { readonly $: "FRFail" };

export type LoopStatus =
  | { readonly $: "LSProgress" }
  | { readonly $: "LSNoProgress" }
  | { readonly $: "LSOscillation" };

export type QaAction =
  | { readonly $: "QASanitize" }
  | { readonly $: "QAOther" };

export type QaStep =
  | { readonly $: "QSPass" }
  | { readonly $: "QSFail" }
  | { readonly $: "QSSanitize" }
  | { readonly $: "QSRepair" };

export type FinalCheck =
  | { readonly $: "FCRun" }
  | { readonly $: "FCPass" }
  | { readonly $: "FCFail" };

export type Material =
  | { readonly $: "MCopy" }
  | { readonly $: "MVerbatim" }
  | { readonly $: "MCalendar" }
  | { readonly $: "MHold" };

export type Seat =
  | { readonly $: "SLead" }
  | { readonly $: "SSecond" }
  | { readonly $: "SBrief" }
  | { readonly $: "SVerbatim" }
  | { readonly $: "SCalendar" }
  | { readonly $: "SHold" };

export type BendList<T> =
  | { readonly $: "Nil" }
  | { readonly $: "Con"; readonly head: T; readonly tail: BendList<T> };

export type BendStages = {
  readonly $: "Stages";
  readonly opened: boolean;
  readonly gathered: boolean;
  readonly drafted: boolean;
  readonly preflighted: boolean;
  readonly reviewed: boolean;
  readonly arted: boolean;
  readonly qaPassed: boolean;
  readonly finalReviewed: boolean;
};

export interface PressKernelGenerated {
  QA_ROUNDS: () => bigint;
  isKnownRoute: (route: string) => boolean;
  attemptsExhausted: (attempt: bigint, maxAttempts: bigint) => boolean;
  decideReviewStep: (
    route: Route,
    failsafe: boolean,
    integrityVerdict: Verdict,
    integrityBlockers: bigint,
    attempt: bigint,
    maxAttempts: bigint,
    hardBlockers: bigint,
  ) => ReviewStep;
  hardBlockerCount: (hardDimensionFailed: boolean, blockers: bigint) => bigint;
  decideRepairMode: (
    seenCount: bigint,
    hasDeterministicFix: boolean,
    attemptsLeft: bigint,
  ) => RepairMode;
  repairPathUsable: (
    pathPresent: boolean,
    diagnosticRevision: bigint,
    candidateRevision: bigint,
  ) => boolean;
  repairLoopStatus: (seen: BendList<string>, current: string) => LoopStatus;
  decideQaRound: (
    passed: boolean,
    status: LoopStatus,
    sanitizeChanged: boolean,
    round: bigint,
    maxRounds: bigint,
  ) => QaStep;
  decideFinalCheck: (
    loopCompleted: boolean,
    lastAction: QaAction,
    qaCalls: bigint,
    maxRounds: bigint,
  ) => FinalCheck;
  decideFinalReview: (verdict: FVerdict) => FReview;
  qualityEvidenceComplete: (
    expected: bigint,
    checked: bigint,
    unresolved: bigint,
  ) => boolean;
  visionEvidenceComplete: (
    expected: bigint,
    checked: bigint,
    conformance: boolean,
  ) => boolean;
  identityMatches: (expected: string, actual: string) => boolean;
  mayFinalize: (
    stages: BendStages,
    expectedIdentity: string,
    attestedIdentity: string,
  ) => boolean;
  classify: (kind: string, printable: boolean, fresh: boolean, verbatim: boolean) => Material;
  seat: (material: Material, ordinal: bigint) => Seat;
  "Material.read": (s: string) => Material;
  "Route.read": (s: string) => Route;
  "Verdict.read": (s: string) => Verdict;
  "FVerdict.read": (s: string) => FVerdict;
  "QaAction.read": (s: string) => QaAction;
  "ReviewStep.text": (s: ReviewStep) => string;
  "RepairMode.text": (m: RepairMode) => string;
  "LoopStatus.text": (s: LoopStatus) => string;
  "QaStep.text": (s: QaStep) => string;
  "FinalCheck.text": (c: FinalCheck) => string;
  "FReview.text": (r: FReview) => string;
  "Material.text": (m: Material) => string;
  "Seat.text": (s: Seat) => string;
}

declare const kernel: PressKernelGenerated;
export default kernel;
