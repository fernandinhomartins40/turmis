import zlib from 'zlib'; import fs from 'fs'; import { createHash } from 'crypto';
const N = 512, { sin, cos, PI, abs, floor, min, max, hypot } = Math;
const crc = (() => { const t = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; }); return b => { let c = ~0; for (const x of b) c = t[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; }; })();
const bloco = (tp, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(tp, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
function png(px, C = 3, W = N) { const h = Buffer.alloc(13); h.writeUInt32BE(W, 0); h.writeUInt32BE(W, 4); h[8] = 8; h[9] = C === 4 ? 6 : 2; const raw = Buffer.alloc(W * (W * C + 1)); for (let y = 0; y < W; y++) px.copy(raw, y * (W * C + 1) + 1, y * W * C, (y + 1) * W * C); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco('IHDR', h), bloco('IDAT', zlib.deflateSync(raw, { level: 9 })), bloco('IEND', Buffer.alloc(0))]); }
let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, mod = (a, b) => ((a % b) + b) % b;
const ruido = (nx, ny) => { const g = Float32Array.from({ length: nx * ny }, rnd), S = t => t * t * (3 - 2 * t); return (x, y) => { const u = x / N * nx, v = y / N * ny, i = floor(u), j = floor(v), a = S(u - i), b = S(v - j), q = (p, r) => g[mod(r, ny) * nx + mod(p, nx)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
function alturas() {
  const fino = ruido(256, 256), med = ruido(90, 90), gr = ruido(14, 14), fio = ruido(230, 7), fio2 = ruido(110, 5), pl = ruido(150, 22), pl2 = ruido(70, 12), on = ruido(8, 8);
  const J = Float32Array.from({ length: 4096 }, rnd), jt = (i, j, k = 0) => J[mod(i * 73 + j * 151 + k * 997, 4096)];
  // laço de malha: elipse inclinada
  const laco = (x, y, cx, cy, rx, ry, inc) => { const dx = x - cx, dy = y - cy, c = cos(inc), q = sin(inc), u = (dx * c + dy * q) / rx, v = (-dx * q + dy * c) / ry; return max(0, 1 - u * u - v * v) ** .5; };
  // ponto de tricô em V: nr colunas por ladrilho, np pontos
  const tric = (nr, np, vale) => (x, y) => { const W = N / nr, H = N / np, col = floor(x / W), fx = mod(x, W) - W / 2, lado = fx < 0 ? -1 : 1; let h = 0; for (let k = -1; k <= 1; k++) { const j = floor(y / H) + k, cy = (j + .5) * H + (jt(col, mod(j, np)) - .5) * H * .22; h = max(h, laco(x, y, col * W + W / 2 + lado * W * .19, cy, W * .16, H * .78, lado * -.62 * 1)); } const t = abs(fx) / (W / 2), fib = .13 * fino(x, y + fx * 1.2) + .12 * med(x, y); return h * (1 - vale * t ** 3) * .8 + fib + .1 * (1 - t * t); };
  return { // [altura, força da normal, contraste de cor, cor média]
    pelo: [(x, y) => { const k = x + 14 * sin(y / N * 2 * PI * 2 + 3 * on(x, y)); return .6 * pl(k, y) + .4 * pl2(k, y); }, 5, .55, 235],
    malha: [(x, y) => { const n = 34, m = 30, W = N / n, H = N / m; let h = 0; for (let k = -1; k <= 1; k++) { const j = floor(y / H) + k, dx = mod(j, 2) * W / 2; for (let l = -1; l <= 1; l++) { const i = floor((x - dx) / W) + l, a = jt(mod(i, n), mod(j, m)); h = max(h, laco(x, y, (i + .5) * W + dx + (a - .5) * 4, (j + .5) * H + (jt(mod(i, n), mod(j, m), 1) - .5) * 4, W * .56, H * .4, .55 + (a - .5) * .7)); } } return .62 * h + .28 * fino(x, y) + .22 * med(x, y) + .2 * gr(x, y); }, 2.3, .26, 236],
    trico: [tric(4, 10, 1), 5, .7, 222],
    punho: [(x, y) => { const W = N / 8, t = abs(mod(x, W) / W * 2 - 1); return .75 * (1 - t ** 2.2) + .16 * sin(y / N * 2 * PI * 26 + t * 2.5) * (1 - t) + .2 * fino(x, y); }, 5.5, .42, 222],
    jeans: [(x, y) => { const d = mod(x * 1 + y * 1, N / 48) / (N / 48); return .5 * sin(PI * d) + .24 * sin(y / N * 2 * PI * 96) ** 2 * d + .35 * fino(x, y) + .3 * med(x, y); }, 3.4, .75, 205],
    cabelo: [(x, y) => .65 * fio(x + 2 * sin(y / N * 2 * PI), y) + .35 * fio2(x, y), 5, .8, 205],
    couro: [(x, y) => .5 * med(x, y) + .3 * fino(x, y) + .3 * gr(x, y), .8, .1, 248],
    corda: [(x, y) => { const p = N / 8, u = mod(x + y, p) / p, v = mod(x - y, p) / p; return max(sin(PI * u) * (mod(floor((x - y) / p), 2) ? 1 : .6), sin(PI * v) * (mod(floor((x + y) / p), 2) ? .6 : 1)) * .8 + .2 * fino(x, y); }, 5, .3, 232],
  };
}
// guarda o resultado em saida/ e só refaz quando este arquivo muda
export function texturas() { const arq = `saida/texturas-${createHash('md5').update(fs.readFileSync(new URL(import.meta.url))).digest('hex').slice(0, 8)}.json`; if (fs.existsSync(arq)) return JSON.parse(fs.readFileSync(arq), (k, v) => v?.type === 'Buffer' ? Buffer.from(v.b64, 'base64') : v); const o = gera(); fs.writeFileSync(arq, JSON.stringify(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([q, b]) => [q, { type: 'Buffer', b64: b.toString('base64') }]))])))); return o; }
function gera() {
  const o = {};
  for (const [k, [h, f, v, base]] of Object.entries(alturas())) {
    const m = new Float32Array(N * N); let md = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) md += m[y * N + x] = h(x, y); md /= N * N;
    const nor = Buffer.alloc(N * N * 3), cor = Buffer.alloc(N * N * 3), q = (x, y) => m[mod(y, N) * N + mod(x, N)];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const n = [(q(x - 1, y) - q(x + 1, y)) * f, (q(x, y + 1) - q(x, y - 1)) * f, 1], l = hypot(...n), i = (y * N + x) * 3; for (let j = 0; j < 3; j++) nor[i + j] = Math.round((n[j] / l * .5 + .5) * 63) * 4; cor.fill(max(70, min(255, Math.round((base + (q(x, y) - md) * v * 200) / 3) * 3)), i, i + 3); }
    o[k] = { normal: png(nor), cor: png(cor) };
  }
  const W = 128, b = Buffer.alloc(W * W * 4, 255); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const r = min(1, hypot(x / W * 2 - 1, y / W * 2 - 1)); b[(y * W + x) * 4 + 3] = Math.round(205 * (1 - r * r) ** 1.7); }
  o.blush = { cor: png(b, 4, W) }; return o;
}
