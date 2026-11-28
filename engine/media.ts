import type { GateCheck } from "./types";

const BASE64_IMAGE_RE = /data:image\/([a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)/giu;
const SENSITIVE_TEXT_TAGS = ["Exif", "Photoshop", "IPTC", "http://ns.adobe.com"] as const;

export function jpegForbiddenMarkers(blob: Uint8Array): string[] {
  if (blob.length < 4 || blob[0] !== 0xff || blob[1] !== 0xd8) {
    return ["invalid-jpeg-header"];
  }
  const banned: string[] = [];
  let pos = 2;
  while (pos + 1 < blob.length) {
    if (blob[pos] !== 0xff) {
      pos += 1;
      continue;
    }
    while (pos < blob.length && blob[pos] === 0xff) pos += 1;
    if (pos >= blob.length) break;
    const marker = blob[pos]!;
    pos += 1;
    if (marker === 0xd9 || marker === 0xda) break; // EOI or SOS
    if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (pos + 2 > blob.length) {
      banned.push("truncated-segment");
      break;
    }
    const segLen = (blob[pos]! << 8) | blob[pos + 1]!;
    if ((marker >= 0xe1 && marker <= 0xef) || marker === 0xfe) {
      banned.push(`0x${marker.toString(16).toUpperCase().padStart(2, "0")}`);
    }
    pos += segLen;
  }
  return banned;
}

export function webpForbiddenChunks(blob: Uint8Array): string[] {
  if (
    blob.length < 12 ||
    String.fromCharCode(...blob.subarray(0, 4)) !== "RIFF" ||
    String.fromCharCode(...blob.subarray(8, 12)) !== "WEBP"
  ) {
    return ["invalid-webp-header"];
  }
  const banned: string[] = [];
  let pos = 12;
  while (pos + 8 <= blob.length) {
    const fourcc = String.fromCharCode(...blob.subarray(pos, pos + 4));
    const size =
      (blob[pos + 4]! |
        (blob[pos + 5]! << 8) |
        (blob[pos + 6]! << 16) |
        (blob[pos + 7]! << 24)) >>>
      0;
    if (fourcc === "EXIF" || fourcc === "XMP " || fourcc === "ICCP") {
      banned.push(fourcc);
    }
    if (fourcc === "VP8X" && pos + 9 <= blob.length) {
      const flags = blob[pos + 8]!;
      if ((flags & 0x0c) !== 0) banned.push("VP8X-metadata-flag");
    }
    pos += 8 + size + (size % 2);
  }
  return banned;
}

export function inspectEmbeddedImages(html: string): GateCheck[] {
  const jpegs: string[] = [];
  const webps: string[] = [];
  const unsupported: string[] = [];
  let total = 0;

  for (const m of html.matchAll(BASE64_IMAGE_RE)) {
    total += 1;
    const fmt = m[1]!.toLowerCase();
    const raw = Buffer.from(m[2]!.replace(/\s+/gu, ""), "base64");
    const latinText = raw.toString("latin1");
    const leakedStrings = SENSITIVE_TEXT_TAGS.filter((tag) => latinText.includes(tag));

    if (fmt === "jpeg" || fmt === "jpg") {
      const markers = jpegForbiddenMarkers(raw);
      if (markers.length > 0 || leakedStrings.length > 0) {
        jpegs.push(`image #${total}: ${[...markers, ...leakedStrings].join(",")}`);
      }
    } else if (fmt === "webp") {
      const chunks = webpForbiddenChunks(raw);
      if (chunks.length > 0 || leakedStrings.length > 0) {
        webps.push(`image #${total}: ${[...chunks, ...leakedStrings].join(",")}`);
      }
    } else {
      unsupported.push(`image/${fmt}`);
    }
  }

  const lazyInsideDetails: string[] = [];
  for (const d of html.matchAll(/<details\b[\s\S]*?<\/details\s*>/giu)) {
    for (const img of d[0].matchAll(/<img\b([^>]*)>/giu)) {
      if (/\bloading\s*=\s*["']lazy["']/iu.test(img[1] ?? "")) {
        lazyInsideDetails.push("lazy img inside <details>");
      }
    }
  }

  return [
    {
      passed: jpegs.length === 0 && webps.length === 0 && unsupported.length === 0,
      name: `embedded rasters scrubbed and format-checked (${total} assets)`,
      detail: [...jpegs, ...webps, ...unsupported].join("; ") || "clean",
    },
    {
      passed: lazyInsideDetails.length === 0,
      name: "no lazy-loaded images inside folded details",
      detail: lazyInsideDetails[0] ?? "clean",
    },
  ];
}
