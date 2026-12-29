// not Bend: CSS block parsing, sRGB/OKLab floating-point luminance math, and HTML color extraction; token cascade target, multi-theme contrast gate, and rotation verdicts live in engine/color-policy/kernel.bend.
import ColorPolicy from "./color-policy/kernel.mjs";
import type { DesignConfig, GateCheck, PaletteEntry } from "./types";

export type Rgb = readonly [number, number, number];
export type Oklab = readonly [number, number, number];

export function hexToRgb(hex: string): Rgb | null {
  const clean = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    const r = Number.parseInt(clean[0]! + clean[0]!, 16);
    const g = Number.parseInt(clean[1]! + clean[1]!, 16);
    const b = Number.parseInt(clean[2]! + clean[2]!, 16);
    return [r, g, b];
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    const r = Number.parseInt(clean.slice(0, 2), 16);
    const g = Number.parseInt(clean.slice(2, 4), 16);
    const b = Number.parseInt(clean.slice(4, 6), 16);
    return [r, g, b];
  }
  return null;
}

export function rgbToHex([r, g, b]: Rgb): string {
  const h = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0").toUpperCase();
  return `#${h(r)}${h(g)}${h(b)}`;
}

function srgbToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(rgb: Rgb): number {
  const r = srgbToLinear(rgb[0]);
  const g = srgbToLinear(rgb[1]);
  const b = srgbToLinear(rgb[2]);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const light = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (light + 0.05) / (dark + 0.05);
}

export function rgbToOklab([r8, g8, b8]: Rgb): Oklab {
  const r = srgbToLinear(r8);
  const g = srgbToLinear(g8);
  const b = srgbToLinear(b8);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

export function oklabDeltaE(a: Rgb, b: Rgb): number {
  const [L1, a1, b1] = rgbToOklab(a);
  const [L2, a2, b2] = rgbToOklab(b);
  return Math.hypot(L1 - L2, a1 - a2, b1 - b2);
}

export function parseColorToken(value: string): Rgb | null {
  const hex = hexToRgb(value);
  if (hex) return hex;
  const rgbMatch = /^rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})/i.exec(value.trim());
  if (!rgbMatch) return null;
  const r = Number(rgbMatch[1]);
  const g = Number(rgbMatch[2]);
  const b = Number(rgbMatch[3]);
  if (r > 255 || g > 255 || b > 255) return null;
  return [r, g, b];
}

function collectDeclarations(
  css: string,
  inDarkMedia: boolean,
  base: Record<string, string>,
  darkOverrides: Record<string, string>,
): void {
  const n = css.length;
  let i = 0;
  let preludeStart = 0;

  while (i < n) {
    const ch = css[i]!;
    if (ch === "'" || ch === '"') {
      const quote = ch;
      i += 1;
      while (i < n) {
        if (css[i] === "\\") {
          i += 2;
          continue;
        }
        if (css[i] === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }
    if (ch === ";") {
      preludeStart = i + 1;
      i += 1;
      continue;
    }
    if (ch === "{") {
      const prelude = css.slice(preludeStart, i).trim();
      let depth = 1;
      const bodyStart = i + 1;
      i += 1;
      while (i < n && depth > 0) {
        const c = css[i]!;
        if (c === "'" || c === '"') {
          const quote = c;
          i += 1;
          while (i < n) {
            if (css[i] === "\\") {
              i += 2;
              continue;
            }
            if (css[i] === quote) {
              i += 1;
              break;
            }
            i += 1;
          }
          continue;
        }
        if (c === "{") depth += 1;
        else if (c === "}") depth -= 1;
        i += 1;
      }
      const body = css.slice(bodyStart, depth === 0 ? i - 1 : i);
      const nestedDark = inDarkMedia || /@media\b[\s\S]*prefers-color-scheme\s*:\s*dark\b/iu.test(prelude);
      if (prelude.startsWith("@") && body.includes("{")) {
        collectDeclarations(body, nestedDark, base, darkOverrides);
      } else {
        for (const decl of body.matchAll(/--([a-z0-9-]+)\s*:\s*([^;{}]+?)(?:;|$)/giu)) {
          const name = decl[1]!;
          const value = decl[2]!.trim();
          const alreadySet = nestedDark ? name in darkOverrides : name in base;
          const action = ColorPolicy.token_write_action(nestedDark, alreadySet);
          if (action.$ === "TwWriteBase") {
            base[name] = value;
          } else if (action.$ === "TwWriteDark") {
            darkOverrides[name] = value;
          }
        }
      }
      preludeStart = i;
      continue;
    }
    i += 1;
  }
}

export function extractCssThemeTokens(html: string): {
  base: Record<string, string>;
  dark: Record<string, string> | null;
} {
  const base: Record<string, string> = {};
  const darkOverrides: Record<string, string> = {};
  for (const styleMatch of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/giu)) {
    const css = styleMatch[1]!.replace(/\/\*[\s\S]*?\*\//gu, "");
    collectDeclarations(css, false, base, darkOverrides);
  }
  const hasDarkColorOverride = ["paper", "accent", "accent-deep"].some((key) => key in darkOverrides);
  return {
    base,
    dark: hasDarkColorOverride ? { ...base, ...darkOverrides } : null,
  };
}

export function extractCssTokens(html: string): Record<string, string> {
  return extractCssThemeTokens(html).base;
}

export function extractColorTriples(html: string): Set<string> {
  const cleaned = html
    .replace(/data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=\s]+/giu, "")
    .replace(/https?:\/\/[^\s"'<>)]+/giu, "");
  const out = new Set<string>();
  for (const m of cleaned.matchAll(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/gu)) {
    const rgb = hexToRgb(m[0]);
    if (rgb) out.add(rgbToHex(rgb));
  }
  for (const m of cleaned.matchAll(/rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})(?:\s*[,/][^)]*)?\)/giu)) {
    const r = Number(m[1]);
    const g = Number(m[2]);
    const b = Number(m[3]);
    if (r <= 255 && g <= 255 && b <= 255) {
      out.add(rgbToHex([r, g, b]));
    }
  }
  return out;
}

export function accentHexOf(html: string): string | null {
  const tokens = extractCssTokens(html);
  const rgb = tokens["accent"] ? parseColorToken(tokens["accent"]) : null;
  return rgb ? rgbToHex(rgb) : null;
}

function deepOrAccentHexOf(html: string): string[] {
  const tokens = extractCssTokens(html);
  const out: string[] = [];
  for (const key of ["accent", "accent-deep"]) {
    const rgb = tokens[key] ? parseColorToken(tokens[key]!) : null;
    if (rgb) out.push(rgbToHex(rgb));
  }
  return out;
}

function resolveThemeColors(
  tokens: Record<string, string>,
  defaultPaperHex: string,
): { paperRgb: Rgb; accentRgb: Rgb; accentDeepRgb: Rgb } | null {
  const paperRgb = parseColorToken(tokens["paper"] ?? defaultPaperHex);
  const accentRgb = tokens["accent"] ? parseColorToken(tokens["accent"]) : null;
  const accentDeepRgb = tokens["accent-deep"] ? parseColorToken(tokens["accent-deep"]) : accentRgb;
  if (!paperRgb || !accentRgb || !accentDeepRgb) return null;
  return { paperRgb, accentRgb, accentDeepRgb };
}

export function checkAccentPolicy(
  html: string,
  priorHtmls: readonly string[],
  design: DesignConfig,
): GateCheck[] {
  const checks: GateCheck[] = [];
  const { base: tokens, dark: darkTokens } = extractCssThemeTokens(html);
  const baseResolved = resolveThemeColors(tokens, design.paper_hex);
  const hasDark = darkTokens !== null;
  const darkResolved = hasDark ? resolveThemeColors(darkTokens, design.paper_hex) : null;

  const baseRatio = baseResolved ? contrastRatio(baseResolved.accentDeepRgb, baseResolved.paperRgb) : 0;
  const darkRatio = darkResolved ? contrastRatio(darkResolved.accentDeepRgb, darkResolved.paperRgb) : 0;
  const cv = ColorPolicy.contrast_verdict(
    baseResolved !== null,
    hasDark,
    darkResolved !== null,
    baseResolved !== null && baseRatio >= design.min_contrast_ratio,
    darkResolved !== null && darkRatio >= design.min_contrast_ratio,
  );

  if (cv.$ === "CvMissingTokens") {
    checks.push({
      passed: false,
      name: "accent token contrast against paper stock",
      detail: "missing --paper, --accent, or --accent-deep token in stylesheet",
    });
    return checks;
  }

  const contrastDetail = hasDark
    ? `contrast base ${baseRatio.toFixed(2)}, dark ${darkRatio.toFixed(2)} (min ${design.min_contrast_ratio.toFixed(1)})`
    : `contrast ${baseRatio.toFixed(2)} (min ${design.min_contrast_ratio.toFixed(1)})`;

  checks.push({
    passed: ColorPolicy.contrast_passed(cv),
    name: "accent token contrast against paper stock",
    detail: contrastDetail,
  });

  const accentRgb = baseResolved!.accentRgb;
  if (priorHtmls.length === 0) {
    const rvFirst = ColorPolicy.rotation_verdict(false, false, false, true);
    checks.push({
      passed: ColorPolicy.rotation_passed(rvFirst),
      name: "accent rotation and zero prior-accent residue",
      detail: `${rgbToHex(accentRgb)} (first issue)`,
    });
    return checks;
  }

  const allThemeDecls = [
    ...Object.entries(tokens),
    ...(darkTokens ? Object.entries(darkTokens) : []),
  ];
  const mineSet = new Set(extractColorTriples(`<style>${allThemeDecls.map(([k, v]) => `--${k}:${v};`).join("")}</style>`));
  const windowHtmls = priorHtmls.slice(-design.reuse_after_issues);
  const priorAccentHexes: string[] = [];
  const priorOnlyTriples = new Set<string>();

  for (const prev of windowHtmls) {
    const acc = accentHexOf(prev);
    if (acc) priorAccentHexes.push(acc);
    for (const h of deepOrAccentHexOf(prev)) {
      if (!mineSet.has(h)) priorOnlyTriples.add(h);
    }
  }

  const mineHex = rgbToHex(accentRgb);
  const horizonViolations = priorAccentHexes.filter((h) => h === mineHex);
  const recentPrevHex = priorAccentHexes[priorAccentHexes.length - 1];
  let distanceOk = true;
  let distanceDetail = "clean";
  if (recentPrevHex) {
    const recentRgb = hexToRgb(recentPrevHex)!;
    const dE = oklabDeltaE(accentRgb, recentRgb);
    if (dE < design.min_delta_e_recent) {
      distanceOk = false;
      distanceDetail = `OKLab deltaE ${dE.toFixed(3)} < ${design.min_delta_e_recent} vs ${recentPrevHex}`;
    } else {
      distanceDetail = `OKLab deltaE ${dE.toFixed(3)} vs ${recentPrevHex}`;
    }
  }

  const pageTriples = extractColorTriples(html);
  const residue = [...priorOnlyTriples].filter((h) => pageTriples.has(h));
  const rv = ColorPolicy.rotation_verdict(true, horizonViolations.length > 0, residue.length > 0, distanceOk);

  checks.push({
    passed: ColorPolicy.rotation_passed(rv),
    name: "accent rotation and zero prior-accent residue",
    detail:
      rv.$ === "RvFailReused"
        ? `accent ${mineHex} reused within ${design.reuse_after_issues} issues`
        : rv.$ === "RvFailResidue"
          ? `prior accent residue found: ${residue.join(", ")}`
          : distanceDetail,
  });

  return checks;
}

export function proposeNextAccent(priorHtmls: readonly string[], design: DesignConfig): PaletteEntry | null {
  const windowAccents = new Set(
    priorHtmls
      .slice(-design.reuse_after_issues)
      .map((doc) => accentHexOf(doc))
      .filter((x): x is string => x !== null),
  );
  const prevHex = priorHtmls.length > 0 ? accentHexOf(priorHtmls[priorHtmls.length - 1]!) : null;
  const prevRgb = prevHex ? hexToRgb(prevHex) : null;

  for (const entry of design.palette) {
    const rgb = hexToRgb(entry.accent);
    if (!rgb) continue;
    const hex = rgbToHex(rgb);
    if (windowAccents.has(hex)) continue;
    if (prevRgb && oklabDeltaE(rgb, prevRgb) < design.min_delta_e_recent) continue;
    return entry;
  }
  return null;
}
