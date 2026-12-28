// not Bend: JSON transport for Node and Bun. Read record shapes from the Bend source.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import press from "../press_kernel.generated.mjs";
import kernel from "./kernel.generated.mjs";

const shapes = new Map();
const source = readFileSync(new URL("./kernel.bend", import.meta.url), "utf8");
for (const definition of source.split("\ntype ").slice(1)) {
  const [header, ...lines] = definition.split("\n");
  const variants = new Map();
  for (const line of lines) {
    if (!line.startsWith("  ")) break;
    const [name, body] = line.trim().slice(0, -1).split("{");
    const fields = body.replaceAll("List<&2, ", "List<");
    variants.set(name, fields ? fields.split(", ").map(field => field.split(": ")) : []);
  }
  shapes.set(header.split(" ")[0], variants);
}

function check(type, value) {
  if (type === "Nat") {
    if (!Number.isSafeInteger(value) || value < 0 || value >= 2 ** 48) throw new TypeError("Expected a portable Nat");
    return;
  }
  if (type === "Bool") {
    if (typeof value !== "boolean") throw new TypeError("Expected a Bool");
    return;
  }
  if (type.startsWith("List<")) {
    let cursor = value;
    while (cursor?.$ === "Con") {
      if (Object.keys(cursor).length !== 3) throw new TypeError("Malformed Con");
      check(type.slice(5, -1), cursor.head);
      cursor = cursor.tail;
    }
    if (cursor?.$ !== "Nil" || Object.keys(cursor).length !== 1) throw new TypeError("Malformed list");
    return;
  }
  const fields = shapes.get(type)?.get(value?.$);
  if (!fields || Object.keys(value).length !== fields.length + 1) throw new TypeError(`Malformed ${type}`);
  for (const [name, field] of fields) {
    if (!Object.hasOwn(value, name)) throw new TypeError(`Missing ${type}.${name}`);
    check(field, value[name]);
  }
}

function parse(type, json) {
  if (typeof json !== "string") throw new TypeError(`Missing ${type} input`);
  const value = JSON.parse(json);
  check(type, value);
  return value;
}

// A separate operator supplies the frozen request. The measurement worker
// supplies observations and a digest of the exact edition JSON it inspected.
// Neither is taken from the edition line. No combined envelope or defaults.
export function readEdition(requestJSON, editionJSON, measurementJSON) {
  const request = parse("Request", requestJSON);
  const edition = parse("Edition", editionJSON);
  const measurement = JSON.parse(measurementJSON);
  if (!measurement || typeof measurement !== "object" || Object.keys(measurement).length !== 3 ||
      !Object.hasOwn(measurement, "receipt") || !Object.hasOwn(measurement, "stages") ||
      !Object.hasOwn(measurement, "editionSha256") || typeof measurement.editionSha256 !== "string" ||
      !/^[0-9a-f]{64}$/.test(measurement.editionSha256)) throw new TypeError("Malformed measurement");
  const {stages, editionSha256, receipt} = measurement;
  if (!stages || stages.$ !== "Stages" || Object.keys(stages).length !== 9 ||
      !receipt || typeof receipt !== "object" || Object.hasOwn(receipt, "stages"))
    throw new TypeError("Expected measured stages, not a verdict");
  for (const name of ["opened", "gathered", "drafted", "preflighted", "reviewed", "arted", "qaPassed", "finalReviewed"]) {
    check("Bool", stages[name]);
  }
  const digest = createHash("sha256").update(editionJSON).digest("hex");
  const qa = {...receipt, stages:press.mayFinalize(stages, editionSha256, digest)};
  check("Receipt", qa);
  return kernel.decide(request, edition, qa);
}

export function readReserve(journal, verdict, budget) {
  return kernel.reserve(parse("Journal", journal), parse("Verdict", verdict), parse("Budget", budget));
}
// Preferred live boundary: there is no caller-supplied decision.
export function reserveEdition(journal, budget, requestJSON, editionJSON, measurementJSON) {
  return kernel.reserve(parse("Journal", journal), readEdition(requestJSON, editionJSON, measurementJSON), parse("Budget", budget));
}
export function readRecord(journal, receiptPage) {
  return kernel.record(parse("Journal", journal), parse("Nat", receiptPage));
}
export function readWithdraw(journal) {
  return kernel.withdraw(parse("Journal", journal));
}
export function readCorrect(journal, original, verdict) {
  return kernel.correct(parse("Journal", journal), parse("Nat", original), parse("Verdict", verdict));
}
export function readRework(profile, used, repeat) {
  return kernel.rework(parse("Profile", profile), parse("Nat", used), parse("Bool", repeat));
}
