// not Bend: exercise the JSON boundary, generated module and on-disk fixtures together.
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import prismCopy from "../examples/editions/prism.json";
import foldCopy from "../examples/editions/fold.json";
import kernel, { type Reason, type Request, type Receipt } from "../kernel/edition/kernel.generated.mjs";
import { readEdition, readReserve, reserveEdition, readRecord, readWithdraw, readCorrect, readRework } from "../kernel/edition/read.mjs";

type Mutable<T> = { -readonly [Key in keyof T]: Mutable<T[Key]> };
const samples = join(import.meta.dir, "../examples/editions");
const requests = join(samples, "requests.jsonl");
const measurements = join(samples, "measurements.jsonl");
function row(file:string, n:number) {
  const line = readFileSync(file, "utf8").trimEnd().split("\n")[n];
  if (!line) throw new Error(`Missing fixture ${n}`);
  return line;
}
function fixture<T>(edition:T, n:number) {
  const request: Mutable<Request> = JSON.parse(row(requests, n));
  const measurement: {receipt:Mutable<Omit<Receipt,"stages">>; editionSha256:string; stages:Record<string, unknown>} =
    JSON.parse(row(measurements, n));
  return {request, edition, ...measurement};
}
const prism = fixture(prismCopy, 0);
const fold = fixture(foldCopy, 1);
const json = (value:unknown) => JSON.stringify(value);
function decide({request, edition, ...observed}: {request:unknown; edition:unknown; receipt:unknown; stages:unknown; editionSha256:string}) {
  return readEdition(json(request), json(edition), json(observed));
}
function measured(s:typeof prism) {
  return decide({...s, editionSha256:createHash("sha256").update(json(s.edition)).digest("hex")});
}

test("a paired daily with older context and a local one-line edition both produce candidates", () => {
  expect(decide(prism)).toEqual({ $: "Ship", page: 73 });
  expect(decide(fold)).toEqual({ $: "Ship", page: 81 });
});

const refusals: readonly [Reason["$"], number, (sample: typeof prism) => void][] = [
  ["WrongDay", 0, s => { s.request.target++; s.receipt.staticQA = false; }],
  ["EmptyIssue", 0, s => { Object.assign(s.edition, {stories: {$:"Nil"}}); }],
  ["TooMany", 0, s => { s.request.profile.stories = 1; }],
  ["NotPermitted", 2, s => { s.edition.stories.tail.head.permitted = false; }],
  ["SourceGap", 1, s => { s.edition.stories.head.primary.body = 0; }],
  ["Repeated", 2, s => { s.edition.stories.tail.head.primary.url = 5; }],
  ["MissingPart", 2, s => { s.edition.stories.tail.head.title.english = 0; }],
  ["WrongOrder", 2, s => { s.edition.stories.tail.head.weight = 91; }],
  ["Diary", 1, s => { s.edition.stories.head.clocks = 48; }],
  ["ReviewGap", 2, s => { s.edition.stories.tail.head.claims.head.check.second.value = 1; }],
  ["ReviewGap", 1, s => { s.edition.stories.head.claims.head.check.second.actor++; }],
  ["ReviewGap", 0, s => { s.edition.writer++; }],
  ["ReviewGap", 1, s => { s.edition.stories.head.claims.head.check.passages++; }],
  ["NotebookGap", 1, s => { s.edition.stories.head.notebook.blocks.head.references.head.success = false; }],
  ["NotebookGap", 1, s => { s.edition.stories.head.notebook.blocks.tail.head.interpretation = false; }],
  ["NotebookGap", 1, s => { s.edition.stories.head.notebook.blocks.head.line.check.page++; }],
  ["StaleBytes", 0, s => { s.request.expected.kernel++; }],
  ["StaleBytes", 0, s => { s.receipt.observed.page++; }],
  ["StaleBytes", 0, s => { s.request.expected.evidence = 0; s.receipt.observed.evidence = 0; }],
  ["Incomplete", 0, s => { s.receipt.independent = false; }],
  ["Incomplete", 0, s => { s.receipt.controls.functional = false; }],
  ["BadArt", 0, s => { Object.assign(s.receipt, {art:{$:"Pictures", count:65, reviewed:true}}); }],
  ["BadLayout", 0, s => { s.receipt.screens.b.width = 320; }],
  ["BadLayout", 0, s => { s.receipt.layout.nested = 1; }],
  ["BadLayout", 0, s => { s.receipt.layout.obscured = 1; }],
  ["NotPermitted", 1, s => { s.edition.stories.head.permitted = false; }],
  ["SourceGap", 1, s => { s.edition.stories.head.primary.day = 4; }],
  ["SourceGap", 1, s => { s.edition.stories.head.primary.day = 41; }],
  ["MissingPart", 0, s => { s.edition.topic.local = 0; }],
  ["Diary", 1, s => { s.edition.stories.head.weight = 43; }],
  ["ReviewGap", 1, s => { s.edition.stories.head.claims.head.text.english = 0; }],
  ["ReviewGap", 1, s => { s.edition.stories.head.claims.head.check.first.actor++; }],
  ["ReviewGap", 1, s => { s.edition.stories.head.claims.head.check.page++; }],
  ["ReviewGap", 1, s => { s.edition.stories.head.claims.head.check.second.confidence = 76; }],
  ["ReviewGap", 1, s => { s.edition.stories.head.claims.head.check.second.confidence = 101; }],
  ["ReviewGap", 1, s => { s.request.profile.lines = 0; }],
  ["ReviewGap", 1, s => {
    const line = structuredClone(s.edition.stories.head.claims.head);
    line.check.page++;
    Object.assign(s.edition.stories.head.claims, {tail:{$:"Con", head:line, tail:{$:"Nil"}}});
  }],
  ["NotebookGap", 1, s => { s.request.profile.supplement.enabled = false; }],
  ["NotebookGap", 1, s => { s.request.profile.supplement.references = 0; }],
  ["NotebookGap", 1, s => { s.edition.stories.head.notebook.blocks.head.references.head.day = 41; }],
  ["NotebookGap", 1, s => { s.edition.stories.head.notebook.blocks.head.section = 11; }],
  ["NotebookGap", 1, s => { s.edition.stories.head.notebook.blocks.tail.tail.head.section = 51; }],
  ["NotebookGap", 1, s => {
    const answer = s.edition.stories.head.notebook.blocks.tail.tail.head.line.check;
    answer.first.value = answer.second.value = 0;
  }],
  ["NotebookGap", 1, s => {
    const answer = s.edition.stories.head.notebook.blocks.tail.tail.head.line.check;
    answer.first.value = answer.second.value = 101;
  }],
  ["NotebookGap", 1, s => {
    const answer = s.edition.stories.head.notebook.blocks.tail.head.line.check;
    answer.first.value = 32;
    answer.second.value = 5;
  }],
  ["NotebookGap", 1, s => {
    const answer = s.edition.stories.head.notebook.blocks.tail.head.line.check;
    s.request.profile.reader.wanted = answer.first.value = 38;
    answer.second.value = 0;
  }],
  ["Incomplete", 0, s => { s.receipt.staticQA = false; }],
  ["BadLayout", 0, s => { s.receipt.screens.e.passed = false; }],
  ["BadArt", 0, s => { s.receipt.art = {$:"Pictures",count:1,reviewed:false}; }],
];
for (const [i, [reason, index, corrupt]] of refusals.entries()) {
  test(`fixture ${i + 1}: return ${reason} at ${index}`, () => {
    const sample = structuredClone(prism);
    corrupt(sample);
    expect(measured(sample)).toEqual({ $:"Hold", reason:{$:reason}, index });
  });
}

test("the wire rejects unknown variants, extra fields, truthy strings and invalid natural numbers", () => {
  for (const art of [{$:"Unseen"}, {$:"TextOnly", count:2}, {$:"Pictures", count:1, reviewed:"false"}]) {
    expect(() => decide({...fold, receipt:{...fold.receipt, art}})).toThrow(TypeError);
  }
  for (const target of [-1, 0.5, 2 ** 48]) {
    expect(() => decide({...fold, request:{...fold.request, target}})).toThrow(TypeError);
  }
});

test("a reserved fallback cannot be overtaken by the new worker or a different receipt", () => {
  const cutoff = { $:"Budget", remaining:4, reserve:4, legacy:6 } as const;
  const first = kernel.reserve({$:"Open"}, decide(prism), cutoff);
  expect(first).toEqual({ $:"Step", journal:{$:"Sending", page:6}, action:{$:"Legacy", page:6} });
  const mismatched = kernel.record(first.journal, 73);
  expect(kernel.reserve(mismatched, decide(prism), {...cutoff, remaining:50}).action).toEqual({$:"Pause"});
});

test("author copy cannot set a score floor, choice target, profile, permission receipt or both seals", () => {
  const blocks = prism.edition.stories.head.notebook.blocks;
  for (const [question, fields] of [
    [blocks.tail.tail.head.line.check.question, {floor:0}],
    [blocks.tail.head.line.check.question, {size:4, wanted:2}],
  ] as const) {
    const bad = structuredClone(prism);
    const first = bad.edition.stories.head.notebook.blocks.tail;
    const line = question.$ === "Score" ? first.tail.head.line : first.head.line;
    Object.assign(line.check.question, fields);
    expect(() => measured(bad)).toThrow(TypeError);
  }
  for (const extra of [
    {profile:{reader:{confidence:1}}}, {request:prism.request}, {receipt:prism.receipt},
    {request:{...prism.request,profile:{stories:1000,age:100000}},receipt:prism.receipt},
    {expected:{$:"Seal",evidence:1,profile:1,page:1,kernel:1},observed:prism.receipt.observed},
  ]) expect(() => decide({...prism,edition:{...prism.edition,...extra}})).toThrow(TypeError);
  expect(() => decide({...prism,receipt:{...prism.receipt,stages:true}})).toThrow(TypeError);
  const forged = structuredClone(prism);
  forged.edition.stories.head.claims.head.check.first.confidence = 1;
  forged.edition.stories.head.claims.head.check.second.confidence = 1;
  expect(measured(forged)).toEqual({$:"Hold",reason:{$:"ReviewGap"},index:1});
});

test("every original stage and the measured bytes matter, independently of content", () => {
  for (const key of Object.keys(prism.stages).filter(k => k !== "$")) {
    expect(decide({...prism,stages:{...prism.stages,[key]:false}})).toEqual({$:"Hold",reason:{$:"Incomplete"},index:0});
  }
  expect(decide({...prism,editionSha256:"a".repeat(64)})).toEqual({$:"Hold",reason:{$:"Incomplete"},index:0});
  expect(() => decide({...prism,stages:{...prism.stages,opened:"false"}})).toThrow(TypeError);
});

test("earlier background and its later primary use are separate from primary uniqueness", () => {
  const s = structuredClone(prism);
  const reference = s.edition.stories.head.notebook.blocks.head.references.head;
  reference.day = 1;
  expect(measured(s)).toEqual({$:"Ship",page:73});
  const next = s.edition.stories.tail.head;
  reference.day = 39;
  next.primary = structuredClone(reference);
  next.claims.head.check.page = reference.page;
  expect(measured(s)).toEqual({$:"Ship",page:73});
});

test("handoff readers reject coercion in all arguments, including negative and absent keys", () => {
  const opened = json({$:"Open"});
  const candidate = json({$:"Ship",page:73});
  const clock = json({$:"Budget",remaining:10,reserve:2,legacy:0});
  for (const page of [-1, "7", 0.5, 2**48, null]) {
    expect(() => readReserve(opened,json({$:"Ship",page}),clock)).toThrow(TypeError);
    expect(() => readReserve(json({$:"Sent",page}),candidate,clock)).toThrow(TypeError);
    expect(() => readReserve(opened,candidate,json({$:"Budget",remaining:10,reserve:2,legacy:page}))).toThrow(TypeError);
    expect(() => readWithdraw(json({$:"Sent",page}))).toThrow(TypeError);
    expect(() => readRecord(opened,json(page))).toThrow(TypeError);
    expect(() => readCorrect(opened,json(page),candidate)).toThrow(TypeError);
  }
  expect(() => readReserve(opened,json({$:"Ship"}),clock)).toThrow(TypeError);
  expect(() => readReserve(json({$:"open"}),candidate,clock)).toThrow(TypeError);
  expect(() => readReserve(opened,candidate,json({$:"Budget",remaining:"5",reserve:"10",legacy:0}))).toThrow(TypeError);
  expect(() => readReserve(opened,candidate,json({$:"Budget",remaining:"2",reserve:"10",legacy:0}))).toThrow(TypeError);
  expect(() => readWithdraw(json({$:"Bogus"}))).toThrow(TypeError);
  expect(() => readRework(json(prism.request.profile),"0",json("false"))).toThrow(TypeError);
});

test("zero reserve, no fallback on corrections, late and failed work, and stopped journals", () => {
  const opened = json({$:"Open"});
  const candidate = json({$:"Ship",page:73});
  const failed = json({$:"Hold",reason:{$:"WorkerFailed"},index:0});
  const clock = json({$:"Budget",remaining:1,reserve:0,legacy:8});
  const cutoff = json({$:"Budget",remaining:1,reserve:1,legacy:8});
  const correction = json({$:"Correction",original:8});
  expect(readReserve(opened,candidate,clock).action).toEqual({$:"New",page:73});
  expect(readReserve(opened,failed,clock).action).toEqual({$:"Legacy",page:8});
  for (const [v,b] of [[failed,clock],[candidate,cutoff],[json({$:"Ship",page:8}),clock]] as const)
    expect(readReserve(correction,v,b)).toEqual({$:"Step",journal:{$:"Refused"},action:{$:"Pause"}});
  expect(readReserve(correction,candidate,clock).journal).toEqual({$:"Sending",page:73});
  const pending = json({$:"Sending",page:8});
  const revoked = readWithdraw(pending);
  expect(revoked).toEqual({$:"Recalled",page:8});
  expect(readCorrect(json(revoked),"8",candidate)).toEqual({$:"Pause"});
  expect(readCorrect(json({$:"Sent",page:8}),"8",candidate)).toEqual({$:"New",page:73});
  for (const journal of [revoked, {$:"Refused"}, {$:"Sent",page:8}, {$:"Withdrawn"}, {$:"Sending",page:8}] as const) {
    const stopped = readReserve(json(journal),candidate,clock);
    expect(stopped.journal).toEqual(journal);
    expect(stopped.action).toEqual({$:"Pause"});
  }
  expect(readRecord(opened,"8")).toEqual({$:"Open"});
  expect(readRecord(pending,"8")).toEqual({$:"Sent",page:8});
  expect(readRecord(json(revoked),"8")).toEqual(revoked);
  expect(readRework(json(prism.request.profile),json(prism.request.profile.repairs),"false")).toEqual({$:"Stop"});
});

test("a complete handoff checks the copy itself; only trusted records can supply an earlier decision", () => {
  const {request,edition,...observed} = prism;
  const clock = json({$:"Budget",remaining:5,reserve:4,legacy:0});
  const pending = json({$:"Open"});
  const forged = json({$:"Ship",page:999});
  expect(() => reserveEdition(pending,clock,json(request),forged,json(observed))).toThrow(TypeError);
  expect(reserveEdition(pending,clock,json(request),json(edition),json(observed)).action).toEqual({$:"New",page:73});
  expect(readReserve(pending,forged,clock).action).toEqual({$:"New",page:999});
  const refusal = readReserve(pending,json({$:"Ship",page:73}),json({$:"Budget",remaining:4,reserve:4,legacy:0}));
  expect(refusal.journal).toEqual({$:"Refused"});
  expect(readReserve(json(refusal.journal),forged,clock).action).toEqual({$:"Pause"});
  for (const reason of ["NotPermitted","WrongDay"]) {
    const hold = json({$:"Hold",reason:{$:reason},index:0});
    const approved = json({$:"Budget",remaining:5,reserve:4,legacy:6});
    expect(readReserve(pending,hold,approved).action).toEqual({$:"Legacy",page:6});
    expect(readReserve(json({$:"Withdrawn"}),hold,approved).action).toEqual({$:"Pause"});
  }
});

test("a proposed correction is not a reservation and a second proposal cannot reopen the journal", () => {
  const old = json({$:"Sent",page:73});
  const clock = json({$:"Budget",remaining:50,reserve:4,legacy:73});
  const a = json({$:"Ship",page:74});
  const b = json({$:"Ship",page:75});
  expect(readCorrect(old,"73",a)).toEqual({$:"New",page:74});
  expect(readCorrect(old,"73",b)).toEqual({$:"New",page:75});
  const move = readReserve(json({$:"Correction",original:73}),a,clock);
  expect(move.action).toEqual({$:"New",page:74});
  expect(readReserve(json(move.journal),b,clock).action).toEqual({$:"Pause"});
  const sample = json({...prism.request.profile,repairs:2});
  expect([0,1,2,3].map(n=>readRework(sample,json(n),"false"))).toEqual([
    {$:"Retry",left:1}, {$:"Retry",left:0}, {$:"Stop"}, {$:"Stop"},
  ]);
});

test("JSON Lines is atomic: invalid, blank, CRLF, empty and valid holds have distinct outcomes", async () => {
  const run = async (input:string) => {
    const child = Bun.spawn([process.execPath,join(import.meta.dir,"../cli/edition.mjs"),requests,measurements], {
      stdin:new Blob([input]), stdout:"pipe", stderr:"pipe",
    });
    const [status,stdout,stderr] = await Promise.all([child.exited,new Response(child.stdout).text(),new Response(child.stderr).text()]);
    return {status,stdout,stderr};
  };
  const first = json(prism.edition);
  const last = json(fold.edition);
  expect(await run(`${first}\r\n${last}\r\n`)).toEqual({status:0,stdout:'{"$":"Ship","page":73}\n{"$":"Ship","page":81}\n',stderr:""});
  const malformed = await run(`${first}\n{\n`);
  expect(malformed.status).not.toBe(0);
  expect(malformed.stderr).toContain("SyntaxError");
  expect(malformed.stdout).toBe("");
  for (const invalid of [`${first}\n{}\n`, `${first}\n\n${last}\n`, ""]) {
    const result = await run(invalid);
    expect(result.status).not.toBe(0);
    expect(result.stdout).toBe("");
  }
  const hold = await run(`${first}\n${json({...fold.edition,day:39})}\n`);
  expect(hold.status).toBe(0);
  expect(hold.stdout).toContain('{"$":"Hold","reason":{"$":"WrongDay"},"index":0}');
});

test("the printed fixtures contain the measured text and source bodies", () => {
  const md = readFileSync(join(samples,"README.md"),"utf8");
  const lead = prism.edition.stories.head;
  const second = prism.edition.stories.tail.head;
  const local = fold.edition.stories.head;
  const blocks = lead.notebook.blocks;
  const entries: [{local:number;english:number},number?][] = [
    [prism.edition.topic], [lead.title], [lead.claims.head.text,lead.primary.body],
    [blocks.head.line.text,blocks.head.references.head.body],
    [blocks.tail.head.line.text], [blocks.tail.tail.head.line.text],
    [second.title], [second.claims.head.text,second.primary.body],
    [fold.edition.topic], [local.title], [local.claims.head.text,local.primary.body],
  ];
  const printed = md.slice(md.indexOf("\n## ")).trim().split(/\n\n+/);
  expect(printed).toHaveLength(entries.length);
  for (const [i,[text,bytes]] of entries.entries()) {
    const paragraph = printed[i];
    if (!paragraph) throw new Error(`Missing copy at ${i}`);
    const [first,secondLine = ""] = paragraph.startsWith("#")
      ? paragraph.replace(/^#+ /,"").split(" · ")
      : paragraph.replace(/^\*\*.+?\*\*　/,"").split("\n");
    const zh = first?.trim() ?? "";
    const en = secondLine.startsWith("[") ? "" : secondLine.replace(/ · \d+$/,"").trim();
    expect([text.local,text.english]).toEqual([[...zh].length,[...en].length]);
    if (bytes !== undefined) expect(Buffer.byteLength(zh)).toBe(bytes);
  }
  const sources = [lead.primary,blocks.head.references.head,second.primary,local.primary];
  expect([...md.matchAll(/^\[([^\]]+)\]\(https:\/\/example\.org\/[^)]+\) · (\d+)$/gm)]
    .map(([,label,key]) => [[...label].length,Number(key)])).toEqual(sources.map(s => [s.label,s.page]));
});
