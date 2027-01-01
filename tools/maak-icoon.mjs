// Tekent het app-icoon (flipcard met ster) als pixelart-PNG.
import { deflateSync, crc32 } from 'node:zlib'; import { writeFileSync } from 'node:fs';
const P = { r: [200, 16, 46], d: [29, 36, 51], w: [255, 253, 245], b: [31, 95, 191], g: [255, 203, 46], o: [196, 138, 12] };
const A = ['rrrrrrrrrrrrrrrr', 'rrrrrrrrrrrrrrrr', 'rrrrrrrrrrrrrrrr', 'rrrddddddddddrrr', 'rrrdbbwwwwrrdrrr', 'rrrdbbwwwwrrdrrr', 'rrrdbbwggwrrdrrr', 'rrrdbbwggwrrdrrr', 'rrrdbggggggrdrrr', 'rrrdbbggggrrdrrr', 'rrrdbbgoogrrdrrr', 'rrrdbbowworrdrrr', 'rrrddddddddddrrr', 'rrrrrrrrrrrrrrrr', 'rrrrrrrrrrrrrrrr', 'rrrrrrrrrrrrrrrr'];
const blok = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), u = Buffer.alloc(8 + b.length); u.writeUInt32BE(d.length); b.copy(u, 4); u.writeUInt32BE(crc32(b), 4 + b.length); return u; };
for (const n of [192, 512]) {
  const s = n / 16, rijen = [];
  for (let y = 0; y < n; y++) { const r = Buffer.alloc(1 + n * 3); for (let x = 0; x < n; x++) r.set(P[A[y / s | 0][x / s | 0]], 1 + x * 3); rijen.push(r); }
  const h = Buffer.alloc(13); h.writeUInt32BE(n); h.writeUInt32BE(n, 4); h[8] = 8; h[9] = 2;
  writeFileSync(`img/icoon-${n}.png`, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), blok('IHDR', h), blok('IDAT', deflateSync(Buffer.concat(rijen))), blok('IEND', Buffer.alloc(0))]));
}
