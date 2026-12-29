// not Bend: bun:test integration suite exercising CAP 1.2 XML parsing and alert formatting against engine/cap-area/kernel.bend.
import { describe, expect, test } from "bun:test";

import { formatAlertSentence, parseCapWarning } from "../engine/cap_alerts";
import type { CapFeedConfig, EvidenceAlert } from "../engine/types";

const REGIONAL_FEED: CapFeedConfig = {
  code: "RAIN",
  url: "https://cap.example.org/rss/rain",
  regional: true,
  multi: false,
  core: true,
  home_area_pattern: "Elm District|Metro North",
};

const NATIONAL_FEED: CapFeedConfig = {
  code: "WIND",
  url: "https://cap.example.org/rss/wind",
  regional: false,
  multi: false,
  core: true,
};

const CUTOFF = new Date("2026-12-01T04:30:00Z");

describe("CAP structured area preservation and non-inferred exclusion", () => {
  test("does not claim home is outside when areaDesc lists home even if description omits it", () => {
    const xml = `<?xml version="1.0"?><alert><status>Actual</status><msgType>Alert</msgType><info><event>Heavy Rain Advisory</event><severity>Moderate</severity><effective>2026-12-01T04:20:00Z</effective><expires>2026-12-01T12:00:00Z</expires><headline>Heavy Rain Advisory</headline><description>Localized downpours expected through noon.</description><area><areaDesc>Elm District</areaDesc></area></info></alert>`;
    const parsed = parseCapWarning(xml, REGIONAL_FEED, CUTOFF);
    expect(parsed).not.toBeNull();
    expect(parsed!.areas).toEqual(["Elm District"]);

    const en = formatAlertSentence(parsed!, { homeLabel: "Elm District", language: "en" });
    expect(en).toBe('Heavy Rain Advisory: "Localized downpours expected through noon."');
    expect(en).not.toContain("outside");

    const zh = formatAlertSentence(parsed!, { homeLabel: "Elm District", language: "zh-TW" });
    expect(zh).toBe("Heavy Rain Advisory：「Localized downpours expected through noon.」");
    expect(zh).not.toContain("不在這次");
  });

  test("marks home outside only when structured areas explicitly list other districts and omit home", () => {
    const advisoryXml = `<?xml version="1.0"?><alert><status>Actual</status><msgType>Alert</msgType><info><event>Wind Advisory</event><severity>Moderate</severity><effective>2026-12-01T04:20:00Z</effective><expires>2026-12-01T12:00:00Z</expires><headline>Wind Advisory</headline><description>Strong gusts near the harbor.</description><area><areaDesc>Harbor County</areaDesc></area></info></alert>`;
    const advisory = parseCapWarning(advisoryXml, NATIONAL_FEED, CUTOFF)!;
    expect(advisory.areas).toEqual(["Harbor County"]);
    expect(formatAlertSentence(advisory, { homeLabel: "Elm District", language: "en" })).toContain(
      "Elm District is outside this advisory area.",
    );
    expect(formatAlertSentence(advisory, { homeLabel: "Elm District", language: "zh-TW" })).toContain(
      "Elm District不在這次黃色燈號名單內。",
    );

    const elevatedXml = advisoryXml.replace("<severity>Moderate</severity>", "<severity>Severe</severity>");
    const elevated = parseCapWarning(elevatedXml, NATIONAL_FEED, CUTOFF)!;
    expect(formatAlertSentence(elevated, { homeLabel: "Elm District", language: "en" })).toContain(
      "Elm District is outside the listed alert areas.",
    );
    expect(formatAlertSentence(elevated, { homeLabel: "Elm District", language: "zh-TW" })).toContain(
      "Elm District不在這次燈號名單內。",
    );
  });

  test("does not infer exclusion when alert has no structured areas and description omits home", () => {
    const noAreaXml = `<?xml version="1.0"?><alert><status>Actual</status><msgType>Alert</msgType><info><event>Cold Surge Notice</event><severity>Moderate</severity><effective>2026-12-01T04:20:00Z</effective><expires>2026-12-01T12:00:00Z</expires><headline>Cold Surge Notice</headline><description>Temperatures drop overnight.</description></info></alert>`;
    const parsed = parseCapWarning(noAreaXml, NATIONAL_FEED, CUTOFF)!;
    expect(parsed.areas).toBeUndefined();

    const en = formatAlertSentence(parsed, { homeLabel: "Elm District", language: "en" });
    expect(en).toBe('Cold Surge Notice: "Temperatures drop overnight."');
    expect(en).not.toContain("outside");

    const manualUnknown: EvidenceAlert = {
      code: "COLD",
      title: "Cold Notice",
      issued: "2026-12-01T04:20:00.000Z",
      validto: "",
      overview: "Temperatures drop overnight.",
      severity_tiers: ["Moderate"],
    };
    expect(formatAlertSentence(manualUnknown, { homeLabel: "Elm District", language: "zh-TW" })).toBe(
      "Cold Notice：「Temperatures drop overnight.」",
    );
  });
});
