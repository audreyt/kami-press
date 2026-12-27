import { unreachable, type CommonEvent, type Event, type Verdict } from "./trace";
import { floodRegister } from "./flood";

function percentage(n: number) {
  return Number.isFinite(n) && n >= 0 && n <= 100;
}

function plain(text: string) {
  return text.trim().replace(/\s+/gu, " ");
}

/** Decisions for these two exercises only. The input events are synthetic observations. */
export function decide(event: Exclude<Event, CommonEvent>, history: readonly Event[]): Verdict {
  switch (event.kind) {
    case "listen": {
      const { roster, positions } = event;
      const voices = new Set(positions.map(p => p.group));
      if (!roster.length || new Set(roster).size !== roster.length || voices.size !== positions.length ||
          positions.some(p => !roster.includes(p.group))) return { blocked: "invalid-roster" };
      if (event.rollVersion !== floodRegister.version) return { blocked: "different-roster-version" };
      if (roster.length !== floodRegister.groups.length || floodRegister.groups.some(g => !roster.includes(g))) {
        return { blocked: "changed-frozen-roster" };
      }
      const missing = roster.filter(group => !voices.has(group));
      const dissent = positions.filter(p => p.vote === "object").map(p => p.group);
      if (event.claimUnanimity && (missing.length || dissent.length)) return { blocked: "false-unanimity" };
      return {
        outcome: "receipt", open: ["d:human-review"],
        facts: { missing, dissent, priority: event.highNeed && event.sparseRecords, decidesEligibility: false },
      };
    }
    case "incident": {
      const { desks, funded, authorised, escrow, elapsedHours, denialPct, appealsPct } = event;
      if (!Number.isSafeInteger(event.ruleVersion) || event.ruleVersion <= 0) return { blocked: "missing-rule-version" };
      if (![desks, funded, authorised].every(Number.isSafeInteger) || desks <= 0 ||
          desks > funded || desks > authorised || !escrow) return { blocked: "unbacked-promise" };
      if (!percentage(denialPct) || !percentage(appealsPct)) return { blocked: "invalid-rate" };
      if (!Number.isFinite(elapsedHours) || elapsedHours < 0 || elapsedHours > 48) {
        return { blocked: "outside-decision-window" };
      }
      return {
        outcome: "provisional-relief", open: ["d:remedy"],
        facts: { pauseDistrict: denialPct > 25, rollbackForAppeals: appealsPct > 20, oldRuleRetired: true },
      };
    }
    case "shadow":
      if (event.action !== "recommend") return { blocked: "shadow-cannot-pay" };
      if (event.days !== 7) return { blocked: "shadow-period" };
      return { outcome: "recommend-only" };
    case "canary": {
      if (event.sharePct !== 10 || !event.stratified) return { blocked: "trial-scope" };
      if (!percentage(event.appealsPct)) return { blocked: "invalid-rate" };
      if (event.appealsPct > 15 && event.continueTrial) return { blocked: "trial-must-roll-back" };
      return { outcome: event.continueTrial ? "limited-trial" : "rolled-back" };
    }
    case "translation-failure": {
      const denial = history.find(e => e.id === event.target);
      if (denial?.kind !== "incident") return { blocked: "wrong-denial" };
      if (event.appliedRule !== denial.ruleVersion) return { blocked: "wrong-applied-rule" };
      if (!plain(event.regression)) return { blocked: "missing-regression" };
      if (!event.paidReview) return { blocked: "unpaid-community-review" };
      return { outcome: "pause-for-translation", open: ["d:retest"] };
    }
    case "repair": {
      const appeal = history.find(e => e.id === event.target);
      if (appeal?.kind !== "translation-failure" || event.regression !== appeal.regression) {
        return { blocked: "wrong-appeal-regression" };
      }
      if (!Number.isSafeInteger(event.candidateRule) || event.candidateRule <= 0 ||
          event.testedRule !== event.candidateRule) return { blocked: "wrong-tested-rule" };
      if (!event.bilingual || event.autoDeny) return { blocked: "human-review-required" };
      if (!event.permanentGate || !event.retestPassed) return { blocked: "regression-gate-required" };
      return {
        outcome: "human-confirmation", close: ["d:human-review", "d:retest"],
        open: ["d:ask-claimant"], facts: { trust: "not-measured" },
      };
    }
    case "redress":
      if (!history.some(e => e.kind === "incident" && e.id === event.target)) return { blocked: "wrong-denial" };
      if (!event.fundedSameDay || !event.supplementPaid || !event.apology || !event.expedited) {
        return { blocked: "incomplete-redress" };
      }
      return { outcome: "remedy-recorded", close: ["d:remedy"] };
    case "coalition": {
      const record = history.find(e => e.kind === "listen");
      const groups = new Set(event.endorsements);
      if (!record || !groups.has("renters") || !groups.has("homeowners") ||
          event.endorsements.some(group => !record.positions.some(p => p.group === group))) {
        return { blocked: "missing-cross-group-support" };
      }
      if (event.sharesContact || !event.discountsSuspectLinks) return { blocked: "unsafe-sharing" };
      return { outcome: "shared-remedy", facts: { distinctGroups: groups.size, scope: "bilingual-review" } };
    }
    case "drill":
      if (!event.continuityTested || !Number.isSafeInteger(event.retentionDays) ||
          event.retentionDays < 0 || event.retentionDays > 90) return { blocked: "exit-not-ready" };
      return { outcome: "continuity-rehearsed" };
    case "draft":
      if (event.version !== 1 || !plain(event.notice.body)) return { blocked: "invalid-draft" };
      return { outcome: "draft-only" };
    case "correct": {
      const draft = history.find(e => e.kind === "draft");
      const notice = event.notice;
      if (!draft || notice.slot !== draft.notice.slot || notice.board !== draft.notice.board ||
          notice.evidence === draft.notice.evidence || !plain(notice.body) ||
          plain(notice.body) === plain(draft.notice.body)) return { blocked: "missing-correction" };
      return { outcome: "correction-requested", open: ["d:correct-hours", "d:notify-readers"] };
    }
    case "withdraw":
      return { outcome: "withdrawn", open: ["d:remove-verse", "d:confirm-removal"] };
    case "revise": {
      const draft = history.find(e => e.kind === "draft");
      const request = history.find(e => e.kind === "correct")?.notice;
      const { notice, version, parent } = event;
      if (!draft || parent !== draft.version || version !== parent + 1) return { blocked: "wrong-parent" };
      if (!request || notice.request !== request.request || notice.slot !== request.slot ||
          notice.board !== request.board || notice.evidence !== request.evidence) {
        return { blocked: "wrong-revision-evidence" };
      }
      if (plain(notice.body) !== plain(request.body)) return { blocked: "correction-not-in-copy" };
      if (event.includesVerse) return { blocked: "withdrawn-material" };
      if (!event.reviewed) return { blocked: "unreviewed-revision" };
      return { outcome: "revised", close: ["d:correct-hours", "d:remove-verse"] };
    }
    case "review-copy": {
      const revision = history.find(e => e.kind === "revise");
      if (!revision || revision.version !== event.version) return { blocked: "stale-copy" };
      return { outcome: "keeper-review-only", facts: { sendApproved: false } };
    }
    default:
      return unreachable(event);
  }
}
