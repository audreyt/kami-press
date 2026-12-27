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

export function extractCssTokens(html: string): Record<string, string> {
  const tokens: Record<string, string> = {};
  for (const styleMatch of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/giu)) {
    const css = styleMatch[1]!.replace(/\/\*[\s\S]*?\*\//gu, "");
    for (const decl of css.matchAll(/--([a-z0-9-]+)\s*:\s*([^;{}]+);/giu)) {
      const name = decl[1]!;
      if (!(name in tokens)) {
        tokens[name] = decl[2]!.trim();
      }
    }
  }
  return tokens;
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

export function checkAccentPolicy(
  html: string,
  priorHtmls: readonly string[],
  design: DesignConfig,
): GateCheck[] {
  const checks: GateCheck[] = [];
  const tokens = extractCssTokens(html);
  const paperRgb = parseColorToken(tokens["paper"] ?? design.paper_hex);
  const accentRgb = tokens["accent"] ? parseColorToken(tokens["accent"]) : null;
  const accentDeepRgb = tokens["accent-deep"] ? parseColorToken(tokens["accent-deep"]) : accentRgb;

  if (!paperRgb || !accentRgb || !accentDeepRgb) {
    checks.push({
      passed: false,
      name: "accent token contrast against paper stock",
      detail: "missing --paper, --accent, or --accent-deep token in stylesheet",
    });
    return checks;
  }

  const ratio = contrastRatio(accentDeepRgb, paperRgb);
  checks.push({
    passed: ratio >= design.min_contrast_ratio,
    name: "accent token contrast against paper stock",
    detail: `contrast ${ratio.toFixed(2)} (min ${design.min_contrast_ratio.toFixed(1)})`,
  });

  if (priorHtmls.length === 0) {
    checks.push({
      passed: true,
      name: "accent rotation and zero prior-accent residue",
      detail: `${rgbToHex(accentRgb)} (first issue)`,
    });
    return checks;
  }

  const mineSet = new Set(extractColorTriples(`<style>${Object.entries(tokens).map(([k, v]) => `--${k}:${v};`).join("")}</style>`));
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

  checks.push({
    passed: horizonViolations.length === 0 && distanceOk && residue.length === 0,
    name: "accent rotation and zero prior-accent residue",
    detail:
      horizonViolations.length > 0
        ? `accent ${mineHex} reused within ${design.reuse_after_issues} issues`
        : residue.length > 0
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
