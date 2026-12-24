import { getHobbyTheme } from "./hobby-theme";
import type { BossMilestone } from "./types";

function formatChipDate(iso: string | null): string {
  if (!iso) return "COMPLETED";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso.toUpperCase();
  return parsed
    .toLocaleDateString("en-GB", {
      month: "short",
      year: "numeric",
    })
    .toUpperCase();
}

/**
 * Returns raw SVG paths for each hobby glyph in a 32x32 coordinate space
 * (exact match to HobbyGlyph.tsx so poker chips mirror the live Skill Tree).
 */
function getGlyphSvgMarkup(hobbyName: string, color: string): string {
  const key = hobbyName.trim().toLowerCase();

  if (key === "research") {
    return `
      <path d="M 4 18 Q 16 9 28 18 Q 16 27 4 18 Z" />
      <polygon points="16,13 20.5,18 16,23 11.5,18" fill="${color}" fill-opacity="0.2" />
      <polygon points="16,15.5 18,18 16,20.5 14,18" fill="${color}" stroke="none" />
      <path d="M 16 5 L 16 9" />
      <path d="M 10 7.5 L 11.8 10.5" />
      <path d="M 22 7.5 L 20.2 10.5" />
    `;
  }
  if (key === "software") {
    return `
      <polyline points="11,9 4.5,16 11,23" />
      <polyline points="21,9 27.5,16 21,23" />
      <polygon points="16,10 21,16 16,22 11,16" fill="${color}" fill-opacity="0.18" />
      <line x1="16" y1="6" x2="16" y2="10" />
      <line x1="16" y1="22" x2="16" y2="26" />
    `;
  }
  if (key === "robotics") {
    return `
      <polygon points="16,6 24.5,11 24.5,21 16,26 7.5,21 7.5,11" fill="${color}" fill-opacity="0.16" />
      <polygon points="16,11 20.5,16 16,21 11.5,16" />
      <line x1="16" y1="3" x2="16" y2="6" />
      <line x1="16" y1="26" x2="16" y2="29" />
      <line x1="3.5" y1="16" x2="7.5" y2="16" />
      <line x1="24.5" y1="16" x2="28.5" y2="16" />
    `;
  }
  if (key === "boot.dev" || key === "devops") {
    return `
      <polygon points="16,4 26,10 26,22 16,28 6,22 6,10" />
      <polyline points="11,13 15,16.5 11,20" />
      <line x1="16.5" y1="20" x2="21.5" y2="20" />
    `;
  }
  if (key === "alexvschin") {
    return `
      <line x1="7" y1="7" x2="25" y2="25" />
      <line x1="25" y1="7" x2="7" y2="25" />
      <polyline points="7,12 7,7 12,7" />
      <polyline points="20,7 25,7 25,12" />
      <polygon points="16,11.5 20.5,16 16,20.5 11.5,16" fill="${color}" fill-opacity="0.24" />
      <line x1="10" y1="22" x2="13" y2="25" />
      <line x1="22" y1="22" x2="19" y2="25" />
    `;
  }
  if (key === "youtube") {
    return `
      <polygon points="16,4 28,16 16,28 4,16" fill="${color}" fill-opacity="0.14" />
      <polygon points="13.5,11.5 21.5,16 13.5,20.5" fill="${color}" fill-opacity="0.32" />
      <line x1="16" y1="1.5" x2="16" y2="4" />
      <line x1="16" y1="28" x2="16" y2="30.5" />
    `;
  }
  if (key === "podcast") {
    return `
      <line x1="16" y1="6" x2="16" y2="26" />
      <line x1="11" y1="10" x2="11" y2="22" />
      <line x1="21" y1="10" x2="21" y2="22" />
      <line x1="6.5" y1="13.5" x2="6.5" y2="18.5" />
      <line x1="25.5" y1="13.5" x2="25.5" y2="18.5" />
      <polygon points="16,4 18,6 16,8 14,6" fill="${color}" stroke="none" />
      <polygon points="16,24 18,26 16,28 14,26" fill="${color}" stroke="none" />
    `;
  }
  if (key === "vlog") {
    return `
      <polygon points="16,6 26,16 16,26 6,16" fill="${color}" fill-opacity="0.14" />
      <circle cx="16" cy="16" r="4.2" />
      <circle cx="16" cy="16" r="1.4" fill="${color}" stroke="none" />
      <polyline points="5,9 5,5 9,5" />
      <polyline points="23,5 27,5 27,9" />
      <polyline points="5,23 5,27 9,27" />
      <polyline points="23,27 27,27 27,23" />
    `;
  }
  if (key === "gym") {
    return `
      <line x1="6" y1="16" x2="26" y2="16" />
      <rect x="4" y="11" width="3.2" height="10" fill="${color}" fill-opacity="0.22" />
      <rect x="8.5" y="9" width="3" height="14" fill="${color}" fill-opacity="0.16" />
      <rect x="20.5" y="9" width="3" height="14" fill="${color}" fill-opacity="0.16" />
      <rect x="24.8" y="11" width="3.2" height="10" fill="${color}" fill-opacity="0.22" />
      <polygon points="16,12 19.5,16 16,20 12.5,16" fill="${color}" fill-opacity="0.28" />
    `;
  }
  if (key === "reading") {
    return `
      <path d="M 16 10 L 6 8 L 6 23 L 16 25 L 26 23 L 26 8 L 16 10 Z" fill="${color}" fill-opacity="0.16" />
      <line x1="16" y1="10" x2="16" y2="25" />
      <line x1="9" y1="13" x2="13.5" y2="14" />
      <line x1="9" y1="17.5" x2="13.5" y2="18.5" />
      <line x1="23" y1="13" x2="18.5" y2="14" />
      <line x1="23" y1="17.5" x2="18.5" y2="18.5" />
      <polygon points="16,4.5 18.2,7 16,9.5 13.8,7" fill="${color}" stroke="none" />
    `;
  }
  return `
    <polygon points="16,4 19.5,12.5 28,16 19.5,19.5 16,28 12.5,19.5 4,16 12.5,12.5" fill="${color}" fill-opacity="0.2" />
    <polygon points="16,13 19,16 16,19 13,16" fill="${color}" stroke="none" />
  `;
}

function buildRimTicks(): string {
  const ticks: string[] = [];
  for (let i = 0; i < 36; i++) {
    const angle = (i * 10 * Math.PI) / 180;
    const isMajor = i % 3 === 0;
    const r1 = isMajor ? 464 : 472;
    const r2 = 492;
    const x1 = 512 + Math.cos(angle) * r1;
    const y1 = 512 + Math.sin(angle) * r1;
    const x2 = 512 + Math.cos(angle) * r2;
    const y2 = 512 + Math.sin(angle) * r2;
    ticks.push(
      `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${isMajor ? "#e0bc64" : "#6b5a33"}" stroke-width="${isMajor ? 4 : 2.2}" />`
    );
  }
  return ticks.join("\n    ");
}

function buildCoinBaseSvg(accentHex: string, extraInner = ""): string {
  const ticks = buildRimTicks();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <radialGradient id="coin-bg" cx="50%" cy="46%" r="54%">
      <stop offset="0%" stop-color="#171c26" />
      <stop offset="68%" stop-color="#0b0e14" />
      <stop offset="100%" stop-color="#05070b" />
    </radialGradient>
    <radialGradient id="box-bg" cx="50%" cy="46%" r="68%">
      <stop offset="0%" stop-color="${accentHex}" stop-opacity="0.54" />
      <stop offset="65%" stop-color="${accentHex}" stop-opacity="0.22" />
      <stop offset="100%" stop-color="#080b11" stop-opacity="0.96" />
    </radialGradient>
    <linearGradient id="gold-rim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f7e2a0" />
      <stop offset="50%" stop-color="#cfa54a" />
      <stop offset="100%" stop-color="#8a6c2b" />
    </linearGradient>
    <clipPath id="coin-clip">
      <circle cx="512" cy="512" r="500" />
    </clipPath>
  </defs>

  <g clip-path="url(#coin-clip)">
    <circle cx="512" cy="512" r="500" fill="url(#coin-bg)" />
    <circle cx="512" cy="512" r="370" fill="${accentHex}" fill-opacity="0.1" />
    <circle cx="512" cy="512" r="494" fill="none" stroke="url(#gold-rim)" stroke-width="8" />
    <circle cx="512" cy="512" r="452" fill="none" stroke="#8f7230" stroke-width="3" />
    <circle cx="512" cy="512" r="434" fill="none" stroke="#2c3545" stroke-width="2" />
    ${ticks}
    ${extraInner}
  </g>
</svg>`;
}

/**
 * Chip Front (1024x1024, 300 DPI at ~40mm): full-size gilded Witcher box + branch glyph.
 */
export function buildBossChipFrontSvg(milestone: BossMilestone): string {
  const theme = getHobbyTheme(milestone.hobbyName, milestone.side);
  const glyphMarkup = getGlyphSvgMarkup(milestone.hobbyName, "#f5f0df");

  const sq = 468;
  const sx = 512 - sq / 2;
  const sy = 512 - sq / 2;
  const b = 34;
  const arm = 84;

  const inner = `
    <rect x="${sx}" y="${sy}" width="${sq}" height="${sq}" fill="url(#box-bg)" />
    <rect x="${sx - 16}" y="${sy - 16}" width="${sq + 32}" height="${sq + 32}" fill="none" stroke="#e0bc64" stroke-width="3.5" opacity="0.55" />
    <rect x="${sx}" y="${sy}" width="${sq}" height="${sq}" fill="none" stroke="#e0bc64" stroke-width="9" />
    <rect x="${sx + 26}" y="${sy + 26}" width="${sq - 52}" height="${sq - 52}" fill="none" stroke="#8f7230" stroke-width="4.5" />

    <polyline points="${sx - b},${sy - b + arm} ${sx - b},${sy - b} ${sx - b + arm},${sy - b}" fill="none" stroke="#f5dc93" stroke-width="8.5" />
    <polyline points="${sx + sq + b - arm},${sy - b} ${sx + sq + b},${sy - b} ${sx + sq + b},${sy - b + arm}" fill="none" stroke="#f5dc93" stroke-width="8.5" />
    <polyline points="${sx - b},${sy + sq + b - arm} ${sx - b},${sy + sq + b} ${sx - b + arm},${sy + sq + b}" fill="none" stroke="#f5dc93" stroke-width="8.5" />
    <polyline points="${sx + sq + b - arm},${sy + sq + b} ${sx + sq + b},${sy + sq + b} ${sx + sq + b},${sy + sq + b - arm}" fill="none" stroke="#f5dc93" stroke-width="8.5" />

    <g transform="translate(336, 336) scale(11)" fill="none" stroke="#f5f0df" stroke-width="1.45" stroke-linecap="square" stroke-linejoin="miter">
      ${glyphMarkup}
    </g>
  `;

  return buildCoinBaseSvg(theme.accentHex, inner);
}

/**
 * Draws text with explicit letter-spacing on Canvas 2D using the live page's Barlow Condensed font
 * so downloaded PNGs match the exact Skill Tree branch typography (SVG img blobs strip web fonts).
 */
function drawTrackedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  letterSpacing: number
): void {
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) +
    Math.max(0, chars.length - 1) * letterSpacing;

  let cursorX = cx - totalWidth / 2;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";

  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, cy);
    cursorX += widths[i] + letterSpacing;
  }
}

async function svgToCanvas(
  svgMarkup: string,
  width: number,
  height: number
): Promise<HTMLCanvasElement> {
  const svgBlob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Failed to render chip graphic"));
      image.src = url;
    });

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D unavailable");

    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function triggerCanvasDownload(canvas: HTMLCanvasElement, filename: string): void {
  const pngUrl = canvas.toDataURL("image/png");
  const link = document.createElement("a");
  link.href = pngUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function downloadBossChipFrontPng(milestone: BossMilestone): Promise<void> {
  const slug = milestone.hobbyName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const datePart = (milestone.completedDate ?? "completed").replace(/[^0-9a-z-]+/gi, "");
  const canvas = await svgToCanvas(buildBossChipFrontSvg(milestone), 1024, 1024);
  triggerCanvasDownload(canvas, `chip-front-${slug}-${datePart}.png`);
}

/**
 * Chip Back (1024x1024, 300 DPI at ~40mm): renders rim via SVG and overlays
 * authentic Barlow Condensed text on Canvas 2D — branch name dead centre,
 * no divider line, date positioned lower below.
 */
export async function downloadBossChipBackPng(milestone: BossMilestone): Promise<void> {
  if (typeof document !== "undefined" && document.fonts) {
    await document.fonts.ready;
  }

  const theme = getHobbyTheme(milestone.hobbyName, milestone.side);
  const label = milestone.hobbyName.toUpperCase();
  const dateText = formatChipDate(milestone.completedDate);

  const canvas = await svgToCanvas(buildCoinBaseSvg(theme.accentHex), 1024, 1024);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");

  // Branch name dead centre in Barlow Condensed (exact Skill Tree font)
  const titleSize = label.length > 9 ? 112 : 132;
  ctx.fillStyle = theme.borderOuter;
  ctx.font = `600 ${titleSize}px "Barlow Condensed", sans-serif`;
  drawTrackedCenteredText(ctx, label, 512, 512, 16);

  // Date lower down, no hairline divider
  ctx.fillStyle = "#d9c078";
  ctx.font = `500 54px "Barlow Condensed", sans-serif`;
  drawTrackedCenteredText(ctx, dateText, 512, 742, 11);

  const slug = milestone.hobbyName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const datePart = (milestone.completedDate ?? "completed").replace(/[^0-9a-z-]+/gi, "");
  triggerCanvasDownload(canvas, `chip-back-${slug}-${datePart}.png`);
}
