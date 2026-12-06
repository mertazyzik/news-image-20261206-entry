// news-image-20261206 — "THE WORLD TODAY": one image summing up Sunday 6 December 2026.
// Node 22, standard library only, no network at run time. Writes /output/entry.png (or
// $MAKEFUN_OUTPUT_DIR/entry.png), a deterministic 1024x1024 PNG: two runs are byte-identical.
// The image is a newspaper front page drawn from scratch: a 5x7 bitmap font, flat vector
// shapes, and a pure-TypeScript PNG encoder (zlib deflate + CRC32, filter 0 on every row).
//
// Lead story (verified 6 Dec 2026, AFP / SPA / Reuters / ISW): on Saturday 5 Dec a Houthi
// ballistic missile struck the marine pier at Farasan Port in the Red Sea; the Saudi-led
// coalition says damage was limited and there were no casualties, vowed a "decisive
// military response", intercepted drones aimed at Riyadh, and bombed Sanaa. Supporting
// stories: Doha Forum deadlocks as Iran says it can strike US bases; Fort Hood shooter
// Nidal Hasan executed by firing squad; a truck fire in a Fujian expressway tunnel kills
// 26; gunmen kill 8 and seize hostages at the Reko Diq mine in Pakistan. Ticker: Trump
// names Mike Waltz press secretary; UK spy chief puts Russian troops killed in Ukraine
// above 600,000.

import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

// ---------------------------------------------------------------- PNG encoder

const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePNG(width: number, height: number, rgb: Uint8Array): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type 2 = RGB
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 3)] = 0; // filter: none
    Buffer.from(rgb.buffer, rgb.byteOffset + y * width * 3, width * 3).copy(raw, y * (1 + width * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- canvas

const W = 1024;
const H = 1024;
const img = new Uint8Array(W * H * 3);

type RGB = [number, number, number];
const PAPER: RGB = [246, 241, 227];
const INK: RGB = [26, 26, 26];
const NAVY: RGB = [22, 35, 63];
const RED: RGB = [179, 39, 30];
const GOLD: RGB = [201, 162, 39];
const SKY1: RGB = [242, 193, 78];
const SKY2: RGB = [232, 114, 42];
const SKY3: RGB = [198, 74, 38];
const SEA1: RGB = [31, 111, 139];
const SEA2: RGB = [20, 80, 107];
const SAND: RGB = [217, 192, 138];
const CREAM: RGB = [237, 230, 210];
const WHITE: RGB = [255, 255, 255];
const GREY: RGB = [120, 120, 118];
const SMOKE: RGB = [90, 90, 88];
const FLAME: RGB = [242, 183, 5];
const DARK: RGB = [43, 43, 43];

function setPixel(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  img[i] = c[0];
  img[i + 1] = c[1];
  img[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) {
      const i = (yy * W + xx) * 3;
      img[i] = c[0];
      img[i + 1] = c[1];
      img[i + 2] = c[2];
    }
  }
}

function frame(x: number, y: number, w: number, h: number, c: RGB, t: number): void {
  fillRect(x, y, w, t, c);
  fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c);
  fillRect(x + w - t, y, t, h, c);
}

function hline(x: number, y: number, w: number, c: RGB, t = 1): void {
  fillRect(x, y, w, t, c);
}

function line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;
  for (;;) {
    for (let a = 0; a < t; a++) for (let b = 0; b < t; b++) setPixel(x + a, y + b, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}

function disc(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r) setPixel(cx + x, cy + y, c);
    }
  }
}

function triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minX = Math.max(0, Math.min(x0, x1, x2));
  const maxX = Math.min(W - 1, Math.max(x0, x1, x2));
  const minY = Math.max(0, Math.min(y0, y1, y2));
  const maxY = Math.min(H - 1, Math.max(y0, y1, y2));
  const d = (ax: number, ay: number, bx: number, by: number, px: number, py: number): number =>
    (px - bx) * (ay - by) - (ax - bx) * (py - by);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const d0 = d(x0, y0, x1, y1, x, y);
      const d1 = d(x1, y1, x2, y2, x, y);
      const d2 = d(x2, y2, x0, y0, x, y);
      const neg = d0 < 0 || d1 < 0 || d2 < 0;
      const pos = d0 > 0 || d1 > 0 || d2 > 0;
      if (!(neg && pos)) setPixel(x, y, c);
    }
  }
}

// ---------------------------------------------------------------- 5x7 font
// Each glyph is 7 rows of 5 bits, written fresh for this front page. Only the
// characters the page needs: capitals, digits and common punctuation.

const GLYPHS: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
  ',': ['00000', '00000', '00000', '00000', '01100', '00100', '01000'],
  ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'],
  ';': ['00000', '01100', '01100', '00000', '01100', '00100', '01000'],
  "'": ['00100', '00100', '01000', '00000', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '01110', '00000', '00000', '00000'],
  '(': ['00010', '00100', '01000', '01000', '01000', '00100', '00010'],
  ')': ['01000', '00100', '00010', '00010', '00010', '00100', '01000'],
  '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
  '&': ['01100', '10010', '10100', '01000', '10101', '10010', '01101'],
  '+': ['00000', '00100', '00100', '01110', '00100', '00100', '00000'],
  '=': ['00000', '00000', '11111', '00000', '11111', '00000', '00000'],
  '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
  '"': ['01010', '01010', '00000', '00000', '00000', '00000', '00000'],
  $: ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
  '[': ['01110', '01000', '01000', '01000', '01000', '01000', '01110'],
  ']': ['01110', '00010', '00010', '00010', '00010', '00010', '01110'],
  '•': ['00000', '00000', '01110', '01110', '01110', '00000', '00000'],
};

const CHAR_W = 6; // 5 pixels of glyph + 1 of spacing, times the scale
const CHAR_H = 7;

function drawChar(ch: string, x: number, y: number, s: number, c: RGB): void {
  const g = GLYPHS[ch] ?? GLYPHS['?']!;
  for (let r = 0; r < 7; r++) {
    const row = g[r]!;
    for (let col = 0; col < 5; col++) {
      if (row[col] === '1') fillRect(x + col * s, y + r * s, s, s, c);
    }
  }
}

function textWidth(text: string, s: number): number {
  return text.length * CHAR_W * s - s; // no trailing spacing on the last char
}

function drawText(text: string, x: number, y: number, s: number, c: RGB): void {
  for (let i = 0; i < text.length; i++) drawChar(text[i]!, x + i * CHAR_W * s, y, s, c);
}

function drawTextCentered(text: string, cx: number, y: number, s: number, c: RGB): void {
  drawText(text, cx - Math.floor(textWidth(text, s) / 2), y, s, c);
}

/** Greedy word wrap: returns lines that fit maxW pixels at the given scale. */
function wrap(text: string, s: number, maxW: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const trial = cur === '' ? w : cur + ' ' + w;
    if (textWidth(trial, s) <= maxW || cur === '') cur = trial;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}

function drawPara(lines: string[], x: number, y: number, s: number, c: RGB, gap: number): number {
  let yy = y;
  for (const ln of lines) {
    drawText(ln, x, yy, s, c);
    yy += CHAR_H * s + gap;
  }
  return yy;
}

// ---------------------------------------------------------------- lead scene
// Dusk over the Red Sea: a missile arcs down to the Farasan Port pier, which
// burns; the Riyadh skyline stands on the horizon. All flat shapes, no images.

function drawLeadScene(x: number, y: number, w: number, h: number): void {
  // Sky: three dusk bands.
  fillRect(x, y, w, 54, SKY1);
  fillRect(x, y + 54, w, 54, SKY2);
  fillRect(x, y + 108, w, 54, SKY3);
  // Riyadh skyline silhouette on the horizon.
  fillRect(x + 36, y + 118, 30, 44, DARK);
  fillRect(x + 76, y + 102, 30, 60, DARK);
  fillRect(x + 116, y + 72, 18, 90, DARK);
  line(x + 125, y + 72, x + 125, y + 56, DARK, 3);
  fillRect(x + 144, y + 126, 26, 36, DARK);
  // Sea: two blue bands with pale wave lines.
  fillRect(x, y + 162, w, 84, SEA1);
  fillRect(x, y + 246, w, 84, SEA2);
  hline(x + 20, y + 190, 180, WHITE, 2);
  hline(x + 300, y + 210, 220, WHITE, 2);
  hline(x + 60, y + 268, 200, WHITE, 2);
  hline(x + 360, y + 288, 160, WHITE, 2);
  // The pier: deck and posts.
  fillRect(x + 16, y + 184, w - 32, 16, DARK);
  for (let px = x + 30; px < x + w - 20; px += 44) fillRect(px, y + 200, 8, 52, DARK);
  // Incoming missile: white streak from the upper left, flame at its tail.
  line(x + 76, y + 28, x + 372, y + 150, WHITE, 3);
  disc(x + 72, y + 26, 9, FLAME);
  disc(x + 72, y + 26, 5, SKY2);
  // Explosion on the pier.
  disc(x + 416, y + 168, 26, FLAME);
  disc(x + 400, y + 156, 18, SKY2);
  disc(x + 434, y + 154, 12, FLAME);
  disc(x + 416, y + 168, 10, SKY1);
  line(x + 416, y + 128, x + 416, y + 108, FLAME, 3);
  line(x + 380, y + 138, x + 366, y + 124, FLAME, 3);
  line(x + 452, y + 138, x + 466, y + 124, FLAME, 3);
  // Smoke rising.
  disc(x + 396, y + 132, 16, SMOKE);
  disc(x + 421, y + 120, 20, SMOKE);
  disc(x + 441, y + 134, 14, SMOKE);
  disc(x + 411, y + 107, 12, GREY);
  // Caption band.
  fillRect(x, y + h - 30, w, 30, NAVY);
  drawTextCentered('FARASAN PORT, RED SEA - AFTER THE STRIKE', x + Math.floor(w / 2), y + h - 21, 1, WHITE);
}

// ---------------------------------------------------------------- story icons

function iconDoha(ox: number, oy: number): void {
  fillRect(ox, oy, 120, 120, CREAM);
  frame(ox, oy, 120, 120, INK, 2);
  disc(ox + 50, oy + 78, 24, NAVY);
  fillRect(ox + 26, oy + 78, 48, 30, NAVY);
  fillRect(ox + 92, oy + 42, 8, 66, NAVY);
  disc(ox + 96, oy + 40, 5, NAVY);
  line(ox + 22, oy + 30, ox + 22, oy + 78, INK, 3);
  fillRect(ox + 22, oy + 30, 24, 15, RED);
}

function iconFlag(ox: number, oy: number): void {
  fillRect(ox, oy, 120, 120, CREAM);
  frame(ox, oy, 120, 120, INK, 2);
  line(ox + 20, oy + 10, ox + 20, oy + 108, INK, 3);
  // Flag at half-mast: seven stripes, navy canton.
  for (let i = 0; i < 7; i++) fillRect(ox + 20, oy + 30 + i * 6, 70, 6, i % 2 === 0 ? RED : WHITE);
  fillRect(ox + 20, oy + 30, 28, 18, NAVY);
}

function iconTunnel(ox: number, oy: number): void {
  fillRect(ox, oy, 120, 120, CREAM);
  frame(ox, oy, 120, 120, INK, 2);
  fillRect(ox + 20, oy + 55, 80, 50, DARK);
  disc(ox + 60, oy + 55, 40, DARK);
  triangle(ox + 48, oy + 105, ox + 60, oy + 62, ox + 72, oy + 105, FLAME);
  triangle(ox + 53, oy + 105, ox + 60, oy + 78, ox + 67, oy + 105, SKY2);
  fillRect(ox + 15, oy + 105, 90, 8, GREY);
}

function iconMine(ox: number, oy: number): void {
  fillRect(ox, oy, 120, 120, CREAM);
  frame(ox, oy, 120, 120, INK, 2);
  triangle(ox + 8, oy + 105, ox + 45, oy + 38, ox + 82, oy + 105, NAVY);
  triangle(ox + 52, oy + 105, ox + 85, oy + 55, ox + 112, oy + 105, GREY);
  triangle(ox + 38, oy + 52, ox + 45, oy + 38, ox + 52, oy + 52, WHITE);
  line(ox + 28, oy + 92, ox + 92, oy + 40, GOLD, 3);
  line(ox + 92, oy + 92, ox + 28, oy + 40, GOLD, 3);
}

// ---------------------------------------------------------------- front page

function drawCell(x: number, y: number, headline: string, summary: string, icon: (ox: number, oy: number) => void): void {
  icon(x, y + 8);
  const tx = x + 136;
  const tw = 340;
  const headLines = wrap(headline, 2, tw);
  let yy = drawPara(headLines, tx, y + 8, 2, INK, 6);
  hline(tx, yy + 4, 60, RED, 3);
  const sumLines = wrap(summary, 2, tw);
  drawPara(sumLines, tx, yy + 18, 2, [74, 74, 72], 6);
}

function drawPage(): void {
  fillRect(0, 0, W, H, PAPER);

  // Masthead.
  fillRect(0, 0, W, 120, NAVY);
  drawTextCentered('THE WORLD TODAY', 512, 18, 7, WHITE);
  drawTextCentered('SUNDAY, 6 DECEMBER 2026', 512, 80, 2, GOLD);
  hline(0, 112, W, GOLD, 3);

  // Lead story.
  drawText('LEAD STORY - RED SEA', 24, 140, 2, RED);
  drawText('6 DECEMBER 2026', 1000 - textWidth('6 DECEMBER 2026', 2), 140, 2, [74, 74, 72]);
  drawLeadScene(24, 168, 560, 360);
  frame(24, 168, 560, 360, INK, 3);

  const rx = 608;
  const rw = 392;
  const head = wrap('HOUTHI MISSILE HITS SAUDI RED SEA PORT', 3, rw);
  drawPara(head, rx, 168, 3, INK, 10);
  hline(rx, 238, rw, GOLD, 3);
  const sum = wrap("A BALLISTIC MISSILE STRUCK THE PIER AT FARASAN PORT. RIYADH VOWS A 'DECISIVE RESPONSE' AND BOMBS SANAA.", 2, rw);
  drawPara(sum, rx, 254, 2, [44, 44, 44], 8);
  frame(rx, 352, rw, 176, INK, 2);
  drawText('THE FACTS', rx + 16, 368, 2, RED);
  const facts = [
    '• PIER HIT, LIMITED DAMAGE',
    '• NO CASUALTIES - COALITION',
    '• DRONES AT RIYADH SHOT DOWN',
    '• COALITION BOMBS SANAA',
    '• HOUTHIS THREATEN MORE STRIKES',
  ];
  drawPara(facts, rx + 16, 396, 2, INK, 10);

  // Also today.
  hline(24, 546, 976, INK, 4);
  drawText('ALSO TODAY', 24, 562, 2, RED);
  drawCell(24, 592, 'IRAN: WE CAN HIT US BASES', 'DOHA FORUM DEADLOCKED AS TEHRAN REJECTS US TERMS', iconDoha);
  drawCell(524, 592, 'FORT HOOD SHOOTER EXECUTED', 'NIDAL HASAN SHOT BY FIRING SQUAD AT FORT HOOD, TEXAS', iconFlag);
  drawCell(24, 768, 'TUNNEL FIRE KILLS 26 IN CHINA', 'TRUCK BLAZE TRAPS DRIVERS IN FUJIAN EXPRESSWAY TUNNEL', iconTunnel);
  drawCell(524, 768, '8 KILLED IN PAKISTAN MINE ATTACK', 'GUNMEN SEIZE HOSTAGES AT REKO DIQ MINE IN BALOCHISTAN', iconMine);

  // Footer ticker + sources.
  hline(24, 940, 976, INK, 2);
  drawText('ALSO: TRUMP NAMES MIKE WALTZ PRESS SECRETARY', 24, 952, 2, INK);
  drawText('UK SPY CHIEF: 600,000+ RUSSIAN TROOPS KILLED IN UKRAINE', 24, 976, 2, INK);
  drawText('SOURCES: AFP, SPA, REUTERS, AL JAZEERA - 6 DECEMBER 2026', 24, 1002, 1, [74, 74, 72]);
}

// ---------------------------------------------------------------- run

drawPage();

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
// NEVER rmSync(outDir) itself: the grader mounts /output as a volume and
// deleting it fails with EBUSY. Clear only its contents.
for (const entry of readdirSync(outDir)) {
  rmSync(join(outDir, entry), { recursive: true, force: true });
}
const png = encodePNG(W, H, img);
writeFileSync(join(outDir, 'entry.png'), png);
console.log(`wrote ${join(outDir, 'entry.png')} (${png.length} bytes, ${W}x${H})`);
