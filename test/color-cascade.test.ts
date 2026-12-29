// not Bend: bun:test integration suite exercising CSS token cascade and dark-mode contrast checks against engine/color-policy/kernel.bend.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { checkAccentPolicy, extractCssThemeTokens, extractCssTokens } from "../engine/color";
import type { PressConfig } from "../engine/types";

const BASE_CONFIG: PressConfig = JSON.parse(
  readFileSync(join(import.meta.dir, "..", "examples", "elm-street-gazette", "press.json"), "utf8"),
) as PressConfig;

const DESIGN = { ...BASE_CONFIG.design, min_contrast_ratio: 4.5 };

describe("CSS cascade and dark-mode paper contrast checks", () => {
  test("respects later --paper declaration inside the same :root block and across rules", () => {
    const whiteThenBlack = `<style>:root{--paper:#ffffff;--paper:#000000;--accent:#0000ff;--accent-deep:#0000ff;}</style>`;
    expect(extractCssTokens(whiteThenBlack)["paper"]).toBe("#000000");
    const failCheck = checkAccentPolicy(whiteThenBlack, [], DESIGN)[0]!;
    expect(failCheck.passed).toBe(false);
    expect(failCheck.detail).toContain("2.44");

    const blackThenWhite = `<style>:root{--paper:#000000;--paper:#ffffff;--accent:#0000ff;--accent-deep:#0000ff;}</style>`;
    expect(extractCssTokens(blackThenWhite)["paper"]).toBe("#ffffff");
    const passCheck = checkAccentPolicy(blackThenWhite, [], DESIGN)[0]!;
    expect(passCheck.passed).toBe(true);
    expect(passCheck.detail).toContain("8.59");

    const laterRuleOverride = `<style>:root{--paper:#ffffff;--accent:#0000ff;--accent-deep:#0000ff;}:root{--paper:#000000}</style>`;
    expect(checkAccentPolicy(laterRuleOverride, [], DESIGN)[0]!.passed).toBe(false);
  });

  test("checks @media (prefers-color-scheme: dark) paper and accent overrides independently of base", () => {
    const darkFails = `<style>
      :root { --paper: #ffffff; --accent: #0000ff; --accent-deep: #0000ff; }
      @media (prefers-color-scheme: dark) { :root { --paper: #000000; } }
    </style>`;
    const themesFail = extractCssThemeTokens(darkFails);
    expect(themesFail.base["paper"]).toBe("#ffffff");
    expect(themesFail.dark?.["paper"]).toBe("#000000");
    const darkFailCheck = checkAccentPolicy(darkFails, [], DESIGN)[0]!;
    expect(darkFailCheck.passed).toBe(false);
    expect(darkFailCheck.detail).toContain("base 8.59");
    expect(darkFailCheck.detail).toContain("dark 2.44");

    const darkPasses = `<style>
      :root { --paper: #ffffff; --accent: #0000ff; --accent-deep: #0000ff; }
      @media (prefers-color-scheme: dark) { :root { --paper: #000000; --accent: #8AB4F8; --accent-deep: #A8C7FA; } }
    </style>`;
    const darkPassCheck = checkAccentPolicy(darkPasses, [], DESIGN)[0]!;
    expect(darkPassCheck.passed).toBe(true);
    expect(darkPassCheck.detail).toContain("base 8.59");
  });

  test("fails closed when dark override produces an unparseable paper color token", () => {
    const brokenDark = `<style>
      :root { --paper: #ffffff; --accent: #0000ff; --accent-deep: #0000ff; }
      @media (prefers-color-scheme: dark) { :root { --paper: not-a-color; } }
    </style>`;
    const check = checkAccentPolicy(brokenDark, [], DESIGN)[0]!;
    expect(check.passed).toBe(false);
    expect(check.detail).toContain("missing --paper");
  });
});
