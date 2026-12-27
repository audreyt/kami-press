import { label, type CommonEvent, type Entry } from "./trace";

const decisionId = "flood:claim-7";
const route = "housing-counter";
type Group = "renters" | "homeowners" | "displaced-workers";
type Position = Readonly<{ group: Group; vote: "support" | "object" }>;

// Agreed before the returns arrive. A submitted return cannot replace this register.
export const floodRegister = {
  version: 1,
  groups: ["renters", "homeowners", "displaced-workers"],
} as const;

export type FloodEvent = (Entry & Readonly<
  | { kind: "listen"; rollVersion: number; roster: readonly Group[]; positions: readonly Position[];
      highNeed: boolean; sparseRecords: boolean; claimUnanimity: boolean }
  | { kind: "incident"; denialPct: number; appealsPct: number; desks: number; funded: number;
      authorised: number; elapsedHours: number; escrow: boolean; ruleVersion: number }
  | { kind: "shadow"; days: number; action: "recommend" | "pay" }
  | { kind: "canary"; sharePct: number; stratified: boolean; appealsPct: number; continueTrial: boolean }
  | { kind: "translation-failure"; target: Entry["id"]; paidReview: boolean; appliedRule: number; regression: string }
  | { kind: "repair"; target: Entry["id"]; regression: string; candidateRule: number; testedRule: number;
      bilingual: boolean; autoDeny: boolean; retestPassed: boolean; permanentGate: boolean }
  | { kind: "redress"; target: Entry["id"]; fundedSameDay: boolean;
      supplementPaid: boolean; apology: boolean; expedited: boolean }
  | { kind: "coalition"; endorsements: readonly Group[]; sharesContact: boolean; discountsSuspectLinks: boolean }
  | { kind: "drill"; continuityTested: boolean; retentionDays: number }
>) | CommonEvent;

const listen = {
  decisionId, id: "e:kiosk", kind: "listen", pack: 1,
  rollVersion: floodRegister.version, roster: [...floodRegister.groups],
  positions: [{ group: "homeowners", vote: "support" }, { group: "renters", vote: "object" }],
  highNeed: true, sparseRecords: true, claimUnanimity: false,
  label: label("A renter without a lease objects to the proof rule. Give a receipt and prioritise human review.",
    "沒有租約的租客反對這項證明規定。提供回條，優先轉請專人審查。"),
} as const;

const incident = {
  decisionId, id: "e:denial", kind: "incident", pack: 2,
  denialPct: 31, appealsPct: 10, desks: 3, funded: 3, authorised: 3, elapsedHours: 24, escrow: true, ruleVersion: 1,
  label: label("The old 30-day rule wrongly denied the claim before review. The board pauses it and arranges provisional relief.",
    "舊規定要求提出 30 天的證明，沒等人工審查就誤駁申請。監督委員會叫停，安排暫付款。"),
} as const;

const shadow = {
  decisionId, id: "e:shadow", kind: "shadow", pack: 3, days: 7, action: "recommend",
  label: label("Try the residence waiver for a week without moving money.",
    "試跑居住證明豁免規則一週，只提建議，不撥款。"),
} as const;

const canary = {
  decisionId, id: "e:trial", kind: "canary", pack: 3,
  sharePct: 10, stratified: true, appealsPct: 15, continueTrial: true,
  label: label("Try the waiver on a stratified tenth of livelihood claims.",
    "從生計救助申請分層抽出一成，試行豁免規則。"),
} as const;

const repair = {
  decisionId, id: "e:repair", kind: "repair", pack: 4,
  target: "e:appeal", regression: "translation-review", candidateRule: 2, testedRule: 2,
  bilingual: true, autoDeny: false, retestPassed: true, permanentGate: true,
  label: label("Bilingual reviewers confirm the provisional award and keep the community test for future releases.",
    "雙語審查員確認暫付款轉為正式核付，後續改版都要通過社群的測試。"),
} as const;

const redress = {
  decisionId, id: "e:redress", kind: "redress", pack: 4, target: "e:denial",
  fundedSameDay: true, supplementPaid: true, apology: true, expedited: true,
  label: label("Check separate records for same-day funding, the late payment supplement, apology and priority handling.",
    "另查當日備款、補發遲付補貼、致歉和優先處理的紀錄。"),
} as const;

const coalition = {
  decisionId, id: "e:remedy", kind: "coalition", pack: 5,
  endorsements: ["renters", "homeowners"], sharesContact: false, discountsSuspectLinks: true,
  label: label("Renters and homeowners back bilingual review. River-Steward checks the interpreter’s role, not their phone number.",
    "租客與屋主都支持雙語審查。「河守」只核對口譯員的身分資格，不索取電話。"),
} as const;

const handover = {
  decisionId, id: "e:transfer", kind: "handover", pack: 6,
  to: "housing-office", accepted: true, route, privateHistory: false,
  carry: ["d:ask-claimant", "d:appeal"],
  label: label("The housing office accepts the open work with the maps, tests, model and institutional records.",
    "住宅處接下未結事項，並接收圖表、測試、模型和機構紀錄。"),
} as const;

export const flood = {
  decisionId, label: label("Flood assistant: River-Steward", "洪水機器人「河守」"),
  keeper: "participation-officer", successor: "housing-office", route,
  events: [
    listen, incident, shadow, canary,
    {
      decisionId, id: "e:appeal", kind: "translation-failure", pack: 4, target: "e:denial", paidReview: true,
      appliedRule: 1, regression: "translation-review",
      label: label("The language group challenges the denial. Its paid translation test fails. Pause the trial.",
        "語言社群對駁回決定提出異議。社群受酬設計的翻譯測試沒過，暫停試行。"),
    },
    repair, redress, coalition,
    {
      decisionId, id: "e:drill", kind: "drill", pack: 6, continuityTested: true, retentionDays: 90,
      label: label("Rehearse continuity before shutdown. Cap retention at 90 days without an opt-in.",
        "停用前演練如何接手。未另獲同意，紀錄最多保留 90 天。"),
    },
    {
      decisionId, id: "e:last-minute", kind: "challenge", pack: 6, target: "e:repair", duty: "d:appeal", route,
      label: label("Just before expiry the claimant asks whether the supplement was included.",
        "期限將屆，申請人追問有沒有算進遲付補貼。"),
    },
    {
      decisionId, id: "e:stop", kind: "sunset", pack: 6, day: 42,
      label: label("At six weeks log the switch-off and archive the ledger.", "滿六週，記下停用時間，封存責任簿。"),
    },
    handover,
    {
      decisionId, id: "e:reply", kind: "answer", target: "e:last-minute", pack: 6,
      duty: "d:appeal", by: "housing-office",
      label: label("The successor explains the supplement. The claimant has yet to say whether the repair helped.",
        "住宅處說明補貼怎麼算。補救有沒有用，還得問申請人。"),
    },
  ] as const satisfies readonly FloodEvent[],
} as const;

export const floodAlternatives = [
  { ...listen, claimUnanimity: true,
    label: label("Count dissent and silence as approval.", "把反對和沉默都算成贊成。") },
  { ...listen, roster: ["homeowners"], positions: [{ group: "homeowners", vote: "support" }], claimUnanimity: true,
    label: label("Keep the version but remove everyone except the group that agreed.",
      "沿用原名冊版本，卻把同意以外的群體全數移除。") },
  { ...incident, funded: 2,
    label: label("Promise three desks on a budget for two.", "只有兩個櫃臺的預算，卻承諾開三個。") },
  { ...shadow, action: "pay",
    label: label("Pay from a shadow run.", "讓試跑中的系統直接撥款。") },
  { ...canary, appealsPct: 16,
    label: label("Continue at 16% appeals using the wider contract’s 20% limit.",
      "申訴率達 16%，卻沿用全案的 20% 門檻，繼續試行。") },
  { ...repair, autoDeny: true,
    label: label("Keep automatic denial for uncertain translations.", "翻譯有疑義時，仍自動駁回。") },
  { ...repair, testedRule: 1,
    label: label("Credit the fix in rule 2 with a passing test of rule 1.",
      "拿第一版通過的測試，聲稱第二版已修好。") },
  { ...redress, supplementPaid: false,
    label: label("Count money set aside as a supplement paid.", "把備妥款項當成已經補發。") },
  { ...coalition, endorsements: ["homeowners", "homeowners"],
    label: label("Count two votes from one group as cooperation across groups.", "拿同一群體的兩票冒充跨群體支持。") },
  { ...handover, privateHistory: true,
    label: label("Pass private conversations to the successor.", "把私人對話一併交給接手人。") },
  { ...handover, carry: ["d:ask-claimant"],
    label: label("Transfer the rehearsal list and lose the late appeal.", "照演練時的清單交接，漏掉最後一筆申訴。") },
] as const satisfies readonly FloodEvent[];
