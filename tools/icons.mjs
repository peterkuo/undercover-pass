// Original Undercover Pass artwork: midnight card frame, amber keyhole/eye & crimson spy dot.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function lerp(a, b, t) {
  return Math.round(a + (b - a) * Math.max(0, Math.min(1, t)));
}

function drawRoundedRectMask(px, py, cx, cy, hw, hh, r) {
  const dx = Math.max(Math.abs(px - cx) - hw + r, 0);
  const dy = Math.max(Math.abs(py - cy) - hh + r, 0);
  return Math.hypot(dx, dy) - r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const raw = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    raw[y * (n * 3 + 1)] = 0;
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;

      // Deep midnight tavern gradient with subtle warm top glow
      let r = lerp(19, 34, v * 0.8 + Math.abs(u - 0.5) * 0.3);
      let g = lerp(17, 24, v * 0.7);
      let b = lerp(28, 52, v * 0.85);

      const topGlow = Math.max(0, 1 - Math.hypot(u - 0.5, v - 0.25) / 0.55);
      r = Math.min(255, r + Math.round(topGlow * 38));
      g = Math.min(255, g + Math.round(topGlow * 22));

      // Secret card rounded rectangle outline in amber gold
      const dCard = drawRoundedRectMask(u, v, 0.5, 0.52, 0.26, 0.33, 0.08);
      if (dCard < 0) {
        r = lerp(39, 23, v);
        g = lerp(33, 19, v);
        b = lerp(59, 36, v);
      }
      if (dCard >= -0.028 && dCard <= 0.008) {
        r = 245; g = 158; b = 11;
      }

      // Stylized spy eye (two intersecting arcs forming an almond lens)
      const ey = (v - 0.48) * 1.15;
      const ex = u - 0.5;
      const upper = Math.hypot(ex, ey + 0.16);
      const lower = Math.hypot(ex, ey - 0.16);
      const inEye = upper < 0.24 && lower < 0.24;
      const onRim = inEye && (upper > 0.205 || lower > 0.205);
      if (onRim) {
        r = 251; g = 191; b = 36;
      }

      // Iris / spy lens
      const iris = Math.hypot(ex, v - 0.48);
      if (iris < 0.068 && iris > 0.032) {
        r = 251; g = 191; b = 36;
      } else if (iris <= 0.032) {
        r = 244; g = 63; b = 94; // crimson undercover dot
      }

      // Corner badge dot (secret alert)
      const badge = Math.hypot(u - 0.72, v - 0.24);
      if (badge < 0.065) {
        r = 244; g = 63; b = 94;
      } else if (badge < 0.082) {
        r = 19; g = 17; b = 28;
      }

      const idx = y * (n * 3 + 1) + 1 + x * 3;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated Undercover Pass icons (180, 192, 512)');
