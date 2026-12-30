import zlib from 'zlib';
const N = 256;
const crc = (() => { const t = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }); return b => { let c = ~0; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; }; })();
const bloco = (tp, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(tp, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
function png(px, C = 3) { const h = Buffer.alloc(13); h.writeUInt32BE(N, 0); h.writeUInt32BE(N, 4); h[8] = 8; h[9] = C === 4 ? 6 : 2; const raw = Buffer.alloc(N * (N * C + 1)); for (let y = 0; y < N; y++) px.copy(raw, y * (N * C + 1) + 1, y * N * C, (y + 1) * N * C); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco('IHDR', h), bloco('IDAT', zlib.deflateSync(raw, { level: 9 })), bloco('IEND', Buffer.alloc(0))]); }
let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
const ruido = (nx, ny) => { const g = Array.from({ length: nx * ny }, rnd), S = t => t * t * (3 - 2 * t); return (x, y) => { const u = x / N * nx, v = y / N * ny, i = Math.floor(u), j = Math.floor(v), a = S(u - i), b = S(v - j), q = (p, r) => g[((r % ny) + ny) % ny * nx + ((p % nx) + nx) % nx]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
const mod = (a, b) => ((a % b) + b) % b;
function alturas() {
  const a = ruido(90, 14), b = ruido(48, 9), c = ruido(6, 6), d = ruido(128, 128), e = ruido(20, 20), w = 2 * Math.PI / N;
  return {
    pelo: [(x, y) => { const k = x + 9 * Math.sin(y * w * 2 + 3 * c(x, y)); return .55 * a(k, y) + .35 * b(k, y) + .1 * d(x, y); }, 5, .5],
    cabelo: [(x, y) => .6 * a(x + 3 * Math.sin(y * w), y / 4) + .4 * b(x, y / 4), 3, .35],
    pano: [(x, y) => .5 + .22 * Math.sin(x * w * 32) * Math.sin(y * w * 32 + (Math.floor(x / 4) % 2) * Math.PI) + .3 * (d(x, y) - .5) + .25 * (e(x, y) - .5), 1.6, .22],
    jeans: [(x, y) => .5 + .28 * Math.sin((x + y) * w * 40) + .3 * (d(x, y) - .5), 1.8, .4],
    trico: [(x, y) => { const L = 32, H = 16, u = mod(x, L) / L * 2 - 1, v = mod(y + Math.abs(u) * -10, H) / H; return .35 + .5 * Math.sin(Math.PI * v) * (1 - Math.abs(Math.abs(u) - .5)) + .2 * (d(x, y) - .5); }, 3.2, .45],
  };
}
export function texturas() {
  const o = {};
  for (const [k, [h, f, v]] of Object.entries(alturas())) {
    const m = new Float32Array(N * N); let md = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) md += m[y * N + x] = h(x, y); md /= N * N;
    const nor = Buffer.alloc(N * N * 3), cor = Buffer.alloc(N * N * 3), q = (x, y) => m[mod(y, N) * N + mod(x, N)];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const n = [(q(x - 1, y) - q(x + 1, y)) * f, (q(x, y + 1) - q(x, y - 1)) * f, 1], l = Math.hypot(...n), i = (y * N + x) * 3; for (let j = 0; j < 3; j++) nor[i + j] = Math.round((n[j] / l * .5 + .5) * 255); cor.fill(Math.max(120, Math.min(255, Math.round(238 + (q(x, y) - md) * v * 255))), i, i + 3); }
    o[k] = { normal: png(nor), cor: png(cor) };
  }
  const b = Buffer.alloc(N * N * 4, 255); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = Math.min(1, Math.hypot(x / N * 2 - 1, y / N * 2 - 1)); b[(y * N + x) * 4 + 3] = Math.round(215 * (1 - r * r) ** 1.6); }
  o.blush = { cor: png(b, 4) }; return o;
}
