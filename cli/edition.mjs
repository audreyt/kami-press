// not Bend: separate trusted file inputs and stdin. Write nothing until the whole batch parses.
import { readFileSync } from "node:fs";
import { readEdition } from "../kernel/edition/read.mjs";

const paths = process.argv.slice(2);
if (paths.length !== 2) throw new TypeError("usage: node cli/edition.mjs REQUESTS.jsonl MEASUREMENTS.jsonl < EDITIONS.jsonl");
function lines(path) {
  const rows = readFileSync(path, "utf8").split(/\r?\n/);
  if (rows.at(-1) === "") rows.pop();
  return rows;
}
const requests = lines(paths[0]);
const measurements = lines(paths[1]);
const editions = lines(0);
if (!editions.length || editions.length !== requests.length || measurements.length !== editions.length)
  throw new TypeError("Mismatched input streams");
const output = editions.map((line, i) => JSON.stringify(readEdition(requests[i], line, measurements[i])));
process.stdout.write(output.join("\n") + "\n");
