/**
 * .what = draws the phone's slack app icon: a 💧 on a water-blue tile, 512x512 png
 * .why = slack's manifest can not carry an icon, so the setup guide links this file for the human
 *        to upload; it is our own art (no emoji font licence) and it is rebuilt from this file alone
 *
 * usage: node src/domain.roles/dispatcher/assets/genPhoneSlackIcon.mjs
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const SIZE = 512;
const SAMPLES = 4; // 4x4 supersample per pixel, for smooth edges

// the tile, the drop, and its highlight
const TILE = [0x1d, 0x6f, 0xa5];
const DROP_TOP = [0x9b, 0xdc, 0xff];
const DROP_BOTTOM = [0x1f, 0x8f, 0xe8];
const SHINE = [0xff, 0xff, 0xff];
const CIRCLE = { x: 256, y: 312, r: 136 };
const TIP = { x: 256, y: 58 };
const HALF_ANGLE = Math.asin(CIRCLE.r / (CIRCLE.y - TIP.y));
// the cone meets the circle at its tangent points; below them, the circle alone is the drop
const TANGENT_Y = TIP.y + (CIRCLE.y - TIP.y) * Math.cos(HALF_ANGLE) ** 2;

// a point is in the drop if it is in the circle, or in the cone from the tip down to the circle
const isInDrop = (x, y) => {
  const dx = x - CIRCLE.x;
  const dy = y - CIRCLE.y;
  if (dx * dx + dy * dy <= CIRCLE.r * CIRCLE.r) return true;
  if (y < TIP.y || y > TANGENT_Y) return false;
  const angle = Math.atan2(Math.abs(x - TIP.x), y - TIP.y);
  return angle <= HALF_ANGLE;
};

// the shine: a tilted ellipse on the upper left of the bulb
const isInShine = (x, y) => {
  const cx = 196;
  const cy = 292;
  const tilt = (25 * Math.PI) / 180;
  const u = (x - cx) * Math.cos(tilt) + (y - cy) * Math.sin(tilt);
  const v = -(x - cx) * Math.sin(tilt) + (y - cy) * Math.cos(tilt);
  return (u * u) / (24 * 24) + (v * v) / (56 * 56) <= 1;
};

// a color a fraction t of the way from a to b
const mix = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

// one pixel: the mean of its supersamples
const asPixel = (px, py) => {
  const sum = [0, 0, 0];
  for (let sy = 0; sy < SAMPLES; sy++) {
    for (let sx = 0; sx < SAMPLES; sx++) {
      const x = px + (sx + 0.5) / SAMPLES;
      const y = py + (sy + 0.5) / SAMPLES;
      const shade = (y - TIP.y) / (CIRCLE.y + CIRCLE.r - TIP.y);
      const drop = mix(DROP_TOP, DROP_BOTTOM, Math.min(1, Math.max(0, shade)));
      const isDrop = isInDrop(x, y);
      const base = isDrop ? drop : TILE;
      const color = isDrop && isInShine(x, y) ? mix(base, SHINE, 0.7) : base;
      sum[0] += color[0];
      sum[1] += color[1];
      sum[2] += color[2];
    }
  }
  const n = SAMPLES * SAMPLES;
  return [Math.round(sum[0] / n), Math.round(sum[1] / n), Math.round(sum[2] / n)];
};

// png chunks need a crc32 of their type and data
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const asCrc32 = (bytes) => {
  let c = 0xffffffff;
  for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const asChunk = (type, data) => {
  const head = Buffer.alloc(4);
  head.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(asCrc32(body));
  return Buffer.concat([head, body, tail]);
};

// each scanline of rgb is led by filter byte 0
const raw = Buffer.alloc(SIZE * (1 + SIZE * 3));
for (let py = 0; py < SIZE; py++) {
  const offset = py * (1 + SIZE * 3);
  raw[offset] = 0;
  for (let px = 0; px < SIZE; px++) {
    const [r, g, b] = asPixel(px, py);
    raw[offset + 1 + px * 3] = r;
    raw[offset + 2 + px * 3] = g;
    raw[offset + 3 + px * 3] = b;
  }
}

const header = Buffer.alloc(13);
header.writeUInt32BE(SIZE, 0);
header.writeUInt32BE(SIZE, 4);
header[8] = 8; // bit depth
header[9] = 2; // color type: rgb
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  asChunk('IHDR', header),
  asChunk('IDAT', deflateSync(raw, { level: 9 })),
  asChunk('IEND', Buffer.alloc(0)),
]);

const target = join(dirname(fileURLToPath(import.meta.url)), 'phone.slack.icon.png');
writeFileSync(target, png);
console.log(`wrote ${target} (${SIZE}x${SIZE}, ${png.length} bytes)`);
