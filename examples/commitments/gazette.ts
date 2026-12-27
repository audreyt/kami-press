import { label, type CommonEvent, type Entry } from "./trace";

// A fictional sequel. The existing first edition and its verse stay untouched.
const decisionId = "elm:issue-2";
const hours = "Saturday pantry: 09:00 to 13:00.";
const correction = {
  request: "request:hours",
  board: "pantry-board",
  evidence: "notice:2",
  slot: "pantry",
  body: "Correction: on Saturday the pantry closes at noon, not at 13:00.",
} as const;

type Notice = Readonly<{
  request: `request:${string}`;
  board: string;
  evidence: `notice:${number}`;
  slot: string;
  body: string;
}>;

export type GazetteEvent = CommonEvent | (Entry & Readonly<
  | { kind: "draft"; version: number; notice: Notice; verse: "text-only" }
  | { kind: "correct"; notice: Notice }
  | { kind: "withdraw"; item: "new-verse" }
  | { kind: "revise"; parent: number; version: number; notice: Notice; includesVerse: boolean; reviewed: boolean }
  | { kind: "review-copy"; version: number }
>);

const revise = {
  decisionId, id: "e:rewrite", kind: "revise", parent: 1, version: 2,
  notice: correction, includesVerse: false, reviewed: true,
  label: label("Check the new closing time in the pantry slot and leave out the verse.",
    "核對食物櫃欄的打烊時間，撤下詩稿。"),
} as const;

const review = {
  decisionId, id: "e:review", kind: "review-copy", version: 2,
  label: label("Give the keeper only the corrected copy to inspect.", "只把更正後的版本交給守護者審閱。"),
} as const;

const handover = {
  decisionId, id: "e:handover", kind: "handover", to: "successor-editor", accepted: true,
  carry: ["d:notify-readers", "d:confirm-removal"], privateHistory: false, route: "porch-desk",
  label: label("The successor takes both replies, without the manuscript.",
    "接班編輯接手兩筆回覆，不接收詩稿。"),
} as const;

export const gazette = {
  decisionId, label: label("Elm Street Gazette", "榆樹街報"),
  keeper: "joint-keepers", successor: "successor-editor", route: "porch-desk",
  events: [
    {
      decisionId, id: "e:draft", kind: "draft", version: 1, verse: "text-only",
      notice: { ...correction, evidence: "notice:1", request: "request:draft", body: hours },
      label: label("The draft repeats the first issue’s hours and adds a new poem with permission for text only.",
        "初稿沿用第一期的開放時間，另收一首新詩，作者只同意刊登文字。"),
    },
    {
      decisionId, id: "e:correction", kind: "correct", notice: correction,
      label: label("A reader spots an error. The same board now confirms a noon close, not 13:00.",
        "讀者發現誤植。原公告欄已更正，週六中午就打烊，不是下午一點。"),
    },
    {
      decisionId, id: "e:withdrawal", kind: "withdraw", item: "new-verse",
      label: label("The poet withdraws the new verse before publication.", "作者在出刊前撤回這首新詩。"),
    },
    revise, review,
    {
      decisionId, id: "e:sunset", kind: "sunset",
      label: label("The keepers pause automation at charter review.", "守護者在檢討章程時暫停自動出刊。"),
    },
    handover,
    {
      decisionId, id: "e:reply", kind: "answer", target: "e:withdrawal",
      duty: "d:confirm-removal", by: "successor-editor",
      label: label("The successor confirms removal to the poet. Readers still need the correction.",
        "接班編輯向作者確認撤稿，還得通知讀者更正時段。"),
    },
    {
      decisionId, id: "e:challenge", kind: "challenge", target: "e:rewrite", duty: "d:side-door", route: "porch-desk",
      label: label("A reader asks at the porch desk: does the side door also close at noon?",
        "讀者到騎樓服務臺追問：側門也在中午關嗎？"),
    },
  ] as const satisfies readonly GazetteEvent[],
} as const;

export const gazetteAlternatives = [
  { ...revise, notice: { ...correction, body: hours },
    label: label("Attach the new notice but keep the old hours.", "換上新公告，內文仍寫舊時段。") },
  { ...revise, notice: { ...correction, evidence: "notice:1" },
    label: label("Cite yesterday’s version of the same board.", "引用同一公告欄的舊版。") },
  { ...revise, includesVerse: true,
    label: label("Fix the hours but keep the withdrawn verse.", "更正時間，卻留下已撤回的詩稿。") },
  { ...review, version: 1,
    label: label("Fetch the earlier copy after withdrawal.", "撤稿後又取出舊稿送審。") },
  { ...handover, carry: ["d:notify-readers", "d:notify-readers"],
    label: label("List one reply twice and lose the other.", "同一筆回覆列兩次，另一筆就漏了。") },
] as const satisfies readonly GazetteEvent[];
