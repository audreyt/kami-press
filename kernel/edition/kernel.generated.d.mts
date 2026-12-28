// not Bend: TypeScript declarations for the public subset of the compiler ABI.
type Tag<T extends string> = {readonly $: T};
type Data<T extends string, R> = Readonly<Tag<T> & R>;
export type List<T> = Tag<"Nil"> | Data<"Con", {head:T; tail:List<T>}>;
export type Language = Tag<"Local" | "Both">;
export type Copy = Data<"Copy", {local:number; english:number}>;
export type Reader = Data<"Reader", {actor:number; confidence:number; score:number; size:number; wanted:number}>;
export type Section = Data<"Section", {id:number; required:boolean; interpretation:boolean}>;
export type Supplement = Data<"Supplement", {enabled:boolean; references:number; sections:List<Section>}>;
export type Profile = Data<"Profile", {
  language:Language; reader:Reader; stories:number; age:number; lines:number;
  minimum:number; clocks:number; supplement:Supplement; repairs:number; pictures:number;
}>;
export type Source = Data<"Source", {
  page:number; url:number; label:number; day:number; success:boolean; body:number;
}>;
export type Question = Tag<"Confirm" | "Choice" | "Score">;
export type Answer = Tag<"Unavailable"> | Data<"Mark", {
  actor:number; reversed:boolean; value:number; confidence:number;
}>;
export type Check = Data<"Check", {
  page:number; passages:number; question:Question; first:Answer; second:Answer;
}>;
export type Line = Data<"Line", {text:Copy; check:Check}>;
export type Block = Data<"Block", {
  section:number; interpretation:boolean; line:Line; references:List<Source>;
}>;
export type Notebook = Tag<"NoBook"> | Data<"Book", {blocks:List<Block>}>;
export type Story = Data<"Story", {
  id:number; permitted:boolean; weight:number; clocks:number; title:Copy;
  primary:Source; claims:List<Line>; notebook:Notebook;
}>;
export type Edition = Data<"Edition", {
  day:number; evidenceDay:number; writer:number; topic:Copy; stories:List<Story>;
}>;
export type Slot = Tag<"Lead" | "Second" | "Brief" | "Omit">;
export type Reason = Tag<"WrongDay" | "EmptyIssue" | "TooMany" | "NotPermitted"
  | "MissingPart" | "SourceGap" | "Repeated" | "WrongOrder" | "Diary"
  | "ReviewGap" | "NotebookGap" | "BadLayout" | "BadArt" | "Incomplete"
  | "StaleBytes" | "WorkerFailed">;
export type Hold = Data<"Hold", {reason:Reason; index:number}>;
export type Ship = Data<"Ship", {page:number}>;
export type Seal = Data<"Seal", {evidence:number; profile:number; page:number; kernel:number}>;
export type Layout = Data<"Layout", {missing:number; nested:number; obscured:number; stray:number}>;
export type Art = Tag<"TextOnly"> | Data<"Pictures", {count:number; reviewed:boolean}>;
export type Pane = Data<"Pane", {width:number; passed:boolean}>;
export type Screens = Data<"Screens", {a:Pane; b:Pane; c:Pane; d:Pane; e:Pane}>;
export type Controls = Data<"Controls", {offline:boolean; functional:boolean; tested:boolean}>;
export type Receipt = Data<"Receipt", {
  observed:Seal; stages:boolean; independent:boolean; staticQA:boolean;
  controls:Controls; layout:Layout; art:Art; screens:Screens;
}>;
export type Request = Data<"Request", {target:number; profile:Profile; expected:Seal}>;
export type Next = Data<"Retry", {left:number}> | Tag<"Stop">;
export type Budget = Data<"Budget", {remaining:number; reserve:number; legacy:number}>;
export type Action = Data<"New" | "Legacy", {page:number}> | Tag<"Pause">;
export type Journal = Tag<"Open" | "Withdrawn" | "Refused">
  | Data<"Correction", {original:number}>
  | Data<"Sending" | "Sent" | "Recalled", {page:number}>;
export type Step = Data<"Step", {journal:Journal; action:Action}>;
declare const kernel: {
  agree(reader:Reader, question:Question, first:Answer, second:Answer): boolean;
  slot(permitted:boolean, weight:number, ordinal:number): Slot;
  inspect(target:number, profile:Profile, edition:Edition): Hold | Tag<"Checked">;
  decide(request:Request, edition:Edition, receipt:Receipt): Hold | Ship;
  rework(profile:Profile, used:number, repeat:boolean): Next;
  reserve(journal:Journal, verdict:Hold | Ship, budget:Budget): Step;
  record(journal:Journal, receiptPage:number): Journal;
  withdraw(journal:Journal): Journal;
  correct(journal:Journal, original:number, verdict:Hold | Ship): Action;
};
export default kernel;
