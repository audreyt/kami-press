// not Bend: bun:test integration suite exercising buildStructure duplicate source_id rejection against engine/source-uniqueness/kernel.bend.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { buildStructure, StructureError } from "../engine/structure";
import type { EvidenceBundle, EvidenceItem, PressConfig } from "../engine/types";

const BASE_CONFIG: PressConfig = JSON.parse(
  readFileSync(join(import.meta.dir, "..", "examples", "elm-street-gazette", "press.json"), "utf8"),
) as PressConfig;

function makeItem(source_id: string, overrides?: Partial<EvidenceItem>, omitTitle = false): EvidenceItem {
  const item: EvidenceItem = {
    source_id,
    author_id: "m1",
    kind: "message",
    arrived_at_ms: Date.parse("2026-12-01T01:00:00Z"),
    consent_scope: "circle",
    fresh: true,
    printable: true,
    verbatim_submission: false,
    text: "Community garden work day starts at nine.",
    ...(omitTitle ? {} : { title: "Neighborhood notice" }),
    ...overrides,
  };
  return item;
}

function makeBundle(items: EvidenceItem[]): EvidenceBundle {
  return {
    schema_version: 1,
    issue: 2,
    target_date: "2026-12-01",
    cutoff_ms: Date.parse("2026-12-01T04:30:00Z"),
    frozen_at: "2026-12-01T04:30:00Z",
    items,
    alerts: [],
  };
}

describe("buildStructure duplicate source_id rejection", () => {
  test("rejects two printable items sharing the same source_id instead of leaving lead empty", () => {
    const dupBundle = makeBundle([
      makeItem("Y", { title: "First story", text: "First message body." }),
      makeItem("Y", { title: "Second story", text: "Second message body." }),
    ]);
    expect(() => buildStructure(BASE_CONFIG, dupBundle)).toThrow(StructureError);
    expect(() => buildStructure(BASE_CONFIG, dupBundle)).toThrow(/duplicate source_id.*Y/);
  });

  test("rejects duplicate source_id even when one item is held or titles are omitted", () => {
    const dupHeldBundle = makeBundle([
      makeItem("Y", {}, true),
      makeItem("Y", { fresh: false }, true),
    ]);
    expect(() => buildStructure(BASE_CONFIG, dupHeldBundle)).toThrow(/duplicate source_id.*Y/);
  });

  test("seats distinct source_ids with identical content into lead and second without dropping either", () => {
    const distinctBundle = makeBundle([
      makeItem("Y", { title: "Same title", text: "Identical text." }),
      makeItem("Z", { title: "Same title", text: "Identical text." }),
    ]);
    const structure = buildStructure(BASE_CONFIG, distinctBundle);
    expect(structure.seats.lead).toEqual(["Y"]);
    expect(structure.seats.second).toEqual(["Z"]);
    expect(structure.gaps).not.toContain("no-lead");
  });
});
