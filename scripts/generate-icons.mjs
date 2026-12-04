import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const OUT_DIR = path.join(process.cwd(), "public", "icons");
fs.mkdirSync(OUT_DIR, { recursive: true });

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const idat = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    sig,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", idat),
    makeChunk("IEND", Buffer.alloc(0)),
  ]);
}

function blendPixel(rgba, size, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= size || y >= size || a <= 0) return;
  const idx = (y * size + x) * 4;
  const alpha = Math.min(1, Math.max(0, a));
  const inv = 1 - alpha;
  rgba[idx] = Math.round(r * alpha + rgba[idx] * inv);
  rgba[idx + 1] = Math.round(g * alpha + rgba[idx + 1] * inv);
  rgba[idx + 2] = Math.round(b * alpha + rgba[idx + 2] * inv);
  rgba[idx + 3] = 255;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const lenSq = vx * vx + vy * vy;
  const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, (wx * vx + wy * vy) / lenSq));
  const cx = ax + t * vx;
  const cy = ay + t * vy;
  return Math.hypot(px - cx, py - cy);
}

// 5x7 crisp uppercase bitmap font for circular "JOÃO" and "BARBERSHOP" ring text
const FONT_5X7 = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  Ã: ["01101", "00000", "01110", "10001", "11111", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

function drawArcText(rgba, size, cx, cy, radius, text, { startAngle, endAngle, flip = false, charHeight }) {
  if (size < 96) return; // skip tiny favicon arc text for maximum clarity
  const chars = Array.from(text);
  const count = chars.length;
  const charWidth = charHeight * 0.72;
  const pxStep = Math.max(0.75, charHeight / 8);

  for (let i = 0; i < count; i++) {
    const ch = chars[i];
    const glyph = FONT_5X7[ch];
    if (!glyph) continue;
    const t = count === 1 ? 0.5 : i / (count - 1);
    const angle = startAngle + (endAngle - startAngle) * t;

    // Tangent direction
    const tangentX = flip ? Math.sin(angle) : -Math.sin(angle);
    const tangentY = flip ? -Math.cos(angle) : Math.cos(angle);
    // Outward radial direction
    const radialX = Math.cos(angle);
    const radialY = Math.sin(angle);

    const anchorX = cx + radialX * radius;
    const anchorY = cy + radialY * radius;

    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] !== "1") continue;
        const u = ((col - 2) / 4) * charWidth;
        const v = flip ? ((row - 3) / 6) * charHeight : ((3 - row) / 6) * charHeight;

        const px = anchorX + tangentX * u + radialX * v;
        const py = anchorY + tangentY * u + radialY * v;
        const rad = pxStep * 0.85;

        const x0 = Math.floor(px - rad - 1);
        const x1 = Math.ceil(px + rad + 1);
        const y0 = Math.floor(py - rad - 1);
        const y1 = Math.ceil(py + rad + 1);

        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const d = Math.hypot(x - px, y - py);
            if (d < rad + 0.6) {
              const a = Math.min(1, Math.max(0, rad + 0.5 - d));
              blendPixel(rgba, size, x, y, 245, 245, 245, a * 0.94);
            }
          }
        }
      }
    }
  }
}

function renderIcon(size, { maskable = false } = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const emblemR = (size / 2) * (maskable ? 0.76 : 0.92);

  // Fill deep obsidian emblem background (#121212)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      rgba[idx] = 18;
      rgba[idx + 1] = 18;
      rgba[idx + 2] = 18;
      rgba[idx + 3] = 255;
    }
  }

  // Outer crisp ring + inner ring
  const outerRingR = emblemR * 0.95;
  const outerThick = Math.max(1.5, size * 0.018);
  const innerRingR = emblemR * 0.61;
  const innerThick = Math.max(1, size * 0.009);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - cx, y - cy);

      const dOuter = Math.abs(d - outerRingR);
      if (dOuter < outerThick / 2 + 1) {
        const a = Math.min(1, Math.max(0, outerThick / 2 + 0.5 - dOuter));
        blendPixel(rgba, size, x, y, 245, 184, 0, a * 0.95); // #F5B800
      }

      const dInner = Math.abs(d - innerRingR);
      if (dInner < innerThick / 2 + 1) {
        const a = Math.min(1, Math.max(0, innerThick / 2 + 0.5 - dInner));
        blendPixel(rgba, size, x, y, 255, 255, 255, a * 0.25);
      }
    }
  }

  // Side accent dots in yellow-gold (#F5B800) at 9 o'clock and 3 o'clock
  const dotOffsetR = emblemR * 0.78;
  const dotRad = Math.max(2, size * 0.025);
  for (const angle of [0, Math.PI]) {
    const dx = cx + Math.cos(angle) * dotOffsetR;
    const dy = cy + Math.sin(angle) * dotOffsetR;
    for (let y = Math.floor(dy - dotRad - 2); y <= Math.ceil(dy + dotRad + 2); y++) {
      for (let x = Math.floor(dx - dotRad - 2); x <= Math.ceil(dx + dotRad + 2); x++) {
        const d = Math.hypot(x - dx, y - dy);
        if (d < dotRad + 0.8) {
          const a = Math.min(1, Math.max(0, dotRad + 0.5 - d));
          blendPixel(rgba, size, x, y, 245, 184, 0, a);
        }
      }
    }
  }

  // Circular text: "JOÃO" on top, "BARBERSHOP" on bottom
  const textR = emblemR * 0.785;
  const charH = emblemR * 0.145;
  drawArcText(rgba, size, cx, cy, textR, "JOÃO", {
    startAngle: -Math.PI * 0.68,
    endAngle: -Math.PI * 0.32,
    flip: false,
    charHeight: charH,
  });
  drawArcText(rgba, size, cx, cy, textR, "BARBERSHOP", {
    startAngle: Math.PI * 0.84,
    endAngle: Math.PI * 0.16,
    flip: true,
    charHeight: charH * 0.88,
  });

  // Central stylized J-shaped straight razor (white handle + #F5B800 gold blade)
  const R = emblemR * 0.52;
  const strokeHandle = Math.max(2.6, R * 0.2);

  // 1. Gold razor blade (angled upper-left to upper-right bevel)
  const bladeAx = cx - R * 0.52;
  const bladeAy = cy - R * 0.36;
  const bladeBx = cx + R * 0.42;
  const bladeBy = cy - R * 0.58;

  // Draw tapered blade polygon using signed distance to segment + perpendicular offset
  const bx = bladeBx - bladeAx;
  const by = bladeBy - bladeAy;
  const bLen = Math.hypot(bx, by);
  const ux = bx / bLen;
  const uy = by / bLen;
  const nx = -uy;
  const ny = ux;
  const bladeHalfW = R * 0.145;

  for (let y = Math.floor(cy - R * 0.9); y <= Math.ceil(cy + R * 0.9); y++) {
    for (let x = Math.floor(cx - R * 0.9); x <= Math.ceil(cx + R * 0.9); x++) {
      // Check gold blade region
      const rx = x - bladeAx;
      const ry = y - bladeAy;
      const proj = rx * ux + ry * uy;
      const perp = rx * nx + ry * ny;

      if (proj >= -1 && proj <= bLen + 1) {
        const t = Math.max(0, Math.min(1, proj / bLen));
        const topEdge = -bladeHalfW * (0.65 + 0.35 * (1 - t));
        const botEdge = bladeHalfW * (0.95 - 0.15 * t);
        if (perp >= topEdge - 1 && perp <= botEdge + 1) {
          const edgeAlpha = Math.min(
            1,
            Math.max(0, Math.min(proj + 0.5, bLen - proj + 0.5, perp - topEdge + 0.5, botEdge - perp + 0.5))
          );
          if (edgeAlpha > 0) {
            // Subtle metallic gold highlight along cutting edge
            const shimmer = perp > 0 ? 1 : 0.88;
            blendPixel(
              rgba,
              size,
              x,
              y,
              Math.round(245 * shimmer),
              Math.round(184 * shimmer),
              Math.round(10 * shimmer),
              edgeAlpha
            );
          }
        }
      }

      // 2. White J-handle: vertical stem on right + smooth rounded bottom J-hook
      const stemX = cx + R * 0.18;
      const stemTopY = cy - R * 0.48;
      const stemBotY = cy + R * 0.24;
      const dStem = distToSegment(x, y, stemX, stemTopY, stemX, stemBotY);

      // J-hook arc centered at (cx - R*0.12, cy + R*0.24) with radius R*0.30, angles [0, PI]
      const hookCx = cx - R * 0.12;
      const hookCy = cy + R * 0.24;
      const hookR = R * 0.3;
      const ang = Math.atan2(y - hookCy, x - hookCx);
      let dHook = Infinity;
      if (ang >= -0.05 && ang <= Math.PI + 0.05) {
        dHook = Math.abs(Math.hypot(x - hookCx, y - hookCy) - hookR);
      } else {
        dHook = Math.min(
          Math.hypot(x - (hookCx + hookR), y - hookCy),
          Math.hypot(x - (hookCx - hookR), y - hookCy)
        );
      }

      const dHandle = Math.min(dStem, dHook);
      if (dHandle < strokeHandle / 2 + 1) {
        const a = Math.min(1, Math.max(0, strokeHandle / 2 + 0.5 - dHandle));
        blendPixel(rgba, size, x, y, 255, 255, 255, a);
      }
    }
  }

  // Hinge pivot dot (#121212 outer + #F5B800 center) where blade meets J-handle
  const pivotX = cx + R * 0.18;
  const pivotY = cy - R * 0.45;
  const pivotOuter = Math.max(2, R * 0.11);
  const pivotInner = Math.max(1.2, R * 0.06);
  for (let y = Math.floor(pivotY - pivotOuter - 2); y <= Math.ceil(pivotY + pivotOuter + 2); y++) {
    for (let x = Math.floor(pivotX - pivotOuter - 2); x <= Math.ceil(pivotX + pivotOuter + 2); x++) {
      const d = Math.hypot(x - pivotX, y - pivotY);
      if (d < pivotOuter + 0.6) {
        const a = Math.min(1, Math.max(0, pivotOuter + 0.5 - d));
        blendPixel(rgba, size, x, y, 18, 18, 18, a);
      }
      if (d < pivotInner + 0.6) {
        const a = Math.min(1, Math.max(0, pivotInner + 0.5 - d));
        blendPixel(rgba, size, x, y, 245, 184, 0, a);
      }
    }
  }

  return encodePng(size, size, rgba);
}

const targets = [
  { name: "icon-192x192.png", size: 192, maskable: false },
  { name: "icon-512x512.png", size: 512, maskable: false },
  { name: "icon-maskable-512x512.png", size: 512, maskable: true },
  { name: "apple-touch-icon.png", size: 180, maskable: false },
  { name: "favicon-32x32.png", size: 32, maskable: false },
];

for (const t of targets) {
  const png = renderIcon(t.size, { maskable: t.maskable });
  const dest = path.join(OUT_DIR, t.name);
  fs.writeFileSync(dest, png);
  console.log(`Generated ${dest} (${png.length} bytes)`);
}
