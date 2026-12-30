// Peças reutilizáveis dos Turmis. Unidades: ~2,65 de altura; Z para cima; frente = -Y; chão em Z=0.
const n = v => (Math.abs(v) < 5e-5 ? 0 : +v.toFixed(4));
export const V = p => `(${p.map(n).join(',')})`;
const L = ps => `[${ps.map(V).join(',')}]`;
const rgb = h => [1, 3, 5].map(i => n(parseInt(h.slice(i, i + 2), 16) / 255));
// acabamento -> rugosidade (texturas entram em montar.mjs pelo prefixo do material)
const RUG = { pele: .55, pelo: .95, trico: .95, pano: .9, jeans: .92, borracha: .6, liso: .35, olho: .12, brilho: .3, cabelo: .62, blush: .6, metal: .3 };

const espaca = (ps, d) => { const o = [ps[0]]; for (const q of ps.slice(1, -1)) if (Math.hypot(...q.map((x, i) => x - o.at(-1)[i])) >= d && Math.hypot(...q.map((x, i) => x - ps.at(-1)[i])) >= d) o.push(q); o.push(ps.at(-1)); return o; };
export class Turmi {
  constructor() { this.l = []; this.k = 0; this.t = []; this.junta = 'raiz'; this.pivos = {}; }
  em(junta, pivo, f) { const a = this.junta; this.junta = junta; if (pivo) this.pivos[junta] = pivo; f(); this.junta = a; return this; }
  com(transf, f) { this.t.unshift(transf); f(); this.t.shift(); return this; }
  p(expr, tipo, cor, tr = '') {
    const c = rgb(cor), nome = `${tipo}_${cor.slice(1)}`;
    const extra = tipo === 'brilho' ? `,emissive=(${c.map(x => n(x * .55)).join(',')})` : tipo === 'metal' ? ',metallic=0.8' : '';
    const piv = this.pivos[this.junta], g = `group("${this.junta}"${piv ? `, pivot=${V(piv)}` : ''})`;
    this.l.push(`p${++this.k} = ${expr}${[tr, ...this.t].filter(Boolean).map(x => ' | ' + x).join('')} | smooth(60) | mat("${nome}",color=(${c}),roughness=${RUG[tipo] ?? .6}${extra}) | ${g}`);
  }
  elip(c, r, tipo, cor, rot, segs = 24) { this.p(`sphere(1,segs=${segs}) | scale${V(r)}${rot ? ` | rot${V(rot)}` : ''} | move${V(c)}`, tipo, cor); }
  tubo(ps, r, tipo, cor, k = 1.5) { ps = espaca(ps, r * k); this.p(`tube(${L(ps)}, r=${n(r)})`, tipo, cor); }
  // tubo com pontas redondas
  salsicha(ps, r, tipo, cor, k) { this.tubo(ps, r, tipo, cor, k); for (const q of [ps[0], ps.at(-1)]) this.elip(q, [r, r, r], tipo, cor, null, 16); }
  torno(perfil, tipo, cor, tr = '', segs = 48) { this.p(`revolve([${perfil.map(q => `(${n(q[0])},${n(q[1])})`).join(',')}], segs=${segs})`, tipo, cor, tr); }
  toro(R, r, tipo, cor, tr, segs = 48) { this.p(`torus(${n(R)},${n(r)},segs=${segs},rings=14)`, tipo, cor, tr); }
  folha(g, t, tipo, cor) { this.p(`sheet([${g.map(L).join(',')}], t=${n(t)})`, tipo, cor); }
  texto() { return 'units("m")\n' + this.l.join('\n') + '\n'; }
}
export const mix = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);
export const curva = (P, N = 12) => { // Catmull-Rom
  const o = []; for (let i = 0; i < P.length - 1; i++) { const [a, b, c, d] = [P[i - 1] ?? P[i], P[i], P[i + 1], P[i + 2] ?? P[i + 1]];
    for (let j = 0; j < N; j++) { const t = j / N; o.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); } }
  o.push(P.at(-1)); return o; };

/* ---------- rosto ---------- */
export const ROSTO = { c: [0, -.2, 1.73], r: [.585, .5, .4] };
export const noRosto = (x, z, f = 1) => { const { c, r } = ROSTO, k = Math.max(0, f * f - (x / r[0]) ** 2 - (z / r[2]) ** 2); return [c[0] + x, c[1] - r[1] * Math.sqrt(k), c[2] + z]; };
const giro = (x, z) => { const { r } = ROSTO, p = noRosto(x, z), m = [p[0] / r[0] ** 2, (p[1] - ROSTO.c[1]) / r[1] ** 2, z / r[2] ** 2], h = Math.hypot(...m); return [-Math.asin(m[2] / h) * 180 / Math.PI, 0, Math.atan2(m[0], -m[1]) * 180 / Math.PI]; };
// disco apoiado no rosto
export const disco = (T, x, z, rx, rz, alt, tipo, cor, rolo = 0) => { const g = giro(x, z), c = noRosto(x, z); T.p(`sphere(1,segs=32) | scale${V([rx, alt, rz])}${rolo ? ` | rot(0,${rolo},0)` : ''} | rot${V(g)} | move${V(c)}`, tipo, cor); };
export const risco = (T, pts, r, tipo, cor, f = 1.012) => T.salsicha(curva(pts, 6).map(([x, z]) => noRosto(x, z, f)), r, tipo, cor);

export function cabeca(T, o) {
  T.elip([0, .02, 1.8], [.7, .62, .56], o.tipo ?? 'pelo', o.capuz, null, 36);
  T.elip(ROSTO.c, ROSTO.r, 'pele', o.pele, null, 36);
  if (o.bochecha) for (const s of [-1, 1]) T.folha(Array.from({ length: 9 }, (_, i) => Array.from({ length: 11 }, (_, j) => noRosto(s * .365 + (j / 5 - 1) * .13, -.13 + (i / 4 - 1) * .095, 1.006))), .002, 'blush', o.bochecha);
}
export function olhos(T, o) {
  for (const [s, L_] of [[-1, 'E'], [1, 'D']]) {
    const x = s * o.x, z = o.z, P = noRosto(x, z);
    T.em(`raiz/boneco/corpo/cabeca/olho_${L_}`, P, () => {
      if (o.modo === 'meia') { // metade de baixo de um disco + pálpebra
        const g = giro(x, z);
        T.p(`sphere(1,segs=40) | scale${V([o.r, .03, o.r * 1.02])} | intersect(box(1,1,1,at=(0,0,-0.5))) | rot${V(g)} | move${V(noRosto(x, z, 1.004))}`, 'olho', '#15131a');
        risco(T, [[x - o.r * 1.2, z + s * .012], [x, z + .008], [x + o.r * 1.2, z + s * -.0 + .004]], .0115, 'olho', '#15131a', 1.03);
        const bx = x + o.r * .5, b = noRosto(bx, z - .036, 1.068); T.p(`sphere(1,segs=16) | scale(.025,.009,.025) | rot${V(giro(bx, z))} | move${V(b)}`, 'brilho', '#ffffff');
      } else {
        disco(T, x, z, o.r, o.r * 1.3, .03, 'olho', '#15131a');
        const b = noRosto(x + o.r * .3, z + o.r * .5, 1.09); T.elip(b, [.025, .009, .028], 'brilho', '#ffffff', null, 16);
      }
    });
  }
}
/* ---------- corpo ---------- */
export const TRONCO = [[0, .66], [.36, .66], [.43, .7], [.465, .8], [.455, .95], [.4, 1.13], [.31, 1.28], [.2, 1.36], [0, 1.38]];
const ACH = .84; // achatamento frente/trás
export const noTronco = (ang, z, f = 1) => { let R = .4; for (let i = 1; i < TRONCO.length; i++) { const [a, b] = [TRONCO[i - 1], TRONCO[i]]; if (z >= a[1] && z <= b[1] && b[1] > a[1]) R = a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); } R *= f; return [R * Math.sin(ang), -R * ACH * Math.cos(ang), z]; };
export const suave = perfil => curva(perfil, 4);
export function moletom(T, o) {
  const c = o.cor, e = o.escuro;
  T.torno([[0, .66], ...suave(TRONCO.slice(1, -1)), [0, 1.38]], 'pano', c, `scale(1,${ACH},1)`);
  for (let i = 0; i < 64; i++) { const a = i / 64 * 2 * Math.PI, q = z => [.445 * Math.sin(a), -.445 * ACH * Math.cos(a), z]; T.p(`tube(${L([q(.645), q(.735)])}, r=.019)`, 'pano', e); }
  // capuz caído: gola grossa e bolsa nas costas
  T.p(`torus(.33,.105,segs=48,rings=16) | scale(1.12,1,1) | rot(-14,0,0) | move(0,.03,1.335)`, 'pano', c);
  T.elip([0, .3, 1.2], [.34, .17, .22], 'pano', c, [-12, 0, 0]);
  // bolso canguru com costura
  const g = []; for (let i = 0; i <= 6; i++) { const z = .79 + i * .037, w = i < 3 ? .62 : .62 - (i - 2) * .075; g.push(Array.from({ length: 13 }, (_, j) => noTronco((j / 6 - 1) * w, z, 1.055))); }
  T.folha(g, .02, 'pano', c);
  const cost = (P) => P.forEach((q, i) => { if (i % 2 === 0 && P[i + 1]) T.p(`tube(${L([q, P[i + 1]])}, r=.0045)`, 'pano', o.linha); });
  for (const s of [-1, 1]) cost(Array.from({ length: 12 }, (_, i) => noTronco(s * (.585 - i * .024), .872 + i * .0125, 1.09)));
  cost(Array.from({ length: 24 }, (_, i) => noTronco((i / 23 * 2 - 1) * .3, 1.002, 1.09)));
  for (const s of [-1, 1]) { // ilhós e cordão
    const P = [noTronco(s * .27, 1.24, 1.3), noTronco(s * .27, 1.17, 1.24), noTronco(s * .25, 1.08, 1.14), noTronco(s * .24, 1.0, 1.13)];
    T.tubo(curva(P, 5), .017, 'pano', o.cordao); T.elip(P[3], [.028, .028, .034], 'pano', o.cordao, null, 16);
    T.p(`torus(.026,.009,segs=20,rings=8) | rot(80,0,${s * 14}) | move${V(noTronco(s * .27, 1.255, 1.335))}`, 'metal', '#b9ad98');
  }
}
export const OMBRO = .37, ALT = 1.17;
export function bracos(T, o) {
  for (const [s, L_] of [[-1, 'E'], [1, 'D']]) {
    const A = [s * OMBRO, 0, ALT], B = [s * .565, -.01, .99], C = [s * .665, -.05, .845], j = `raiz/boneco/corpo/braco_${L_}`;
    T.em(j, A, () => { T.elip(A, [.17, .165, .165], 'pano', o.manga); T.tubo(curva([A, mix(A, B, .5), B], 4), .158, 'pano', o.manga); T.elip(B, [.158, .158, .158], 'pano', o.manga); });
    T.em(`${j}/ante_${L_}`, B, () => {
      T.tubo([B, C], .155, 'pano', o.manga); T.elip(C, [.152, .15, .13], 'pano', o.manga, [0, s * 35, 0]);
      const W = [s * .705, -.062, .79], d = [s * .32, -.09, -.94]; // punho
      T.p(`cyl(.1,.09,segs=32) | rot(0,${-s * 35},0) | move${V(W)}`, 'pano', o.punho);
      for (let i = 0; i < 22; i++) { const a = i / 22 * 6.2832; T.p(`cyl(.0125,.085,segs=8) | move${V([.1 * Math.cos(a), .1 * Math.sin(a), 0])} | rot(0,${-s * 35},0) | move${V(W)}`, 'pano', o.punho); }
      T.em(`${j}/ante_${L_}/mao_${L_}`, W, () => {
        T.elip([s * .75, -.075, .705], [.088, .1, .108], 'pele', o.pele, [0, -s * 28, 0]);
        T.salsicha([[s * .725, -.13, .735], [s * .705, -.175, .69]], .036, 'pele', o.pele);
      });
    });
  }
}
export function pernas(T, o) {
  T.elip([0, 0, .64], [.4, .335, .16], 'jeans', o.calca);
  for (const [s, L_] of [[-1, 'E'], [1, 'D']]) T.em(`raiz/boneco/perna_${L_}`, [s * .2, 0, .62], () => {
    const X = s * .215;
    T.torno([[0, .43], [.2, .43], [.212, .445], [.212, .475], [.205, .49], [.2, .6], [.17, .7], [0, .74]], 'jeans', o.calca, `move(${n(X)},0,0)`, 40);
    for (let i = 0; i < 30; i++) { const a = i / 30 * 6.2832, q = b => [X + .213 * Math.cos(b), .213 * Math.sin(b), .487]; T.p(`tube(${L([q(a), q(a + .11)])}, r=.0045)`, 'pano', o.linha ?? '#c9c2b4'); }
    T.p(`cyl(.115,.24,segs=28) | move(${n(X)},0,.38)`, 'pele', o.pele);
    T.em(`raiz/boneco/perna_${L_}/pe_${L_}`, [X, .02, .3], () => tenis(T, X + s * .035, o));
  });
}
export function tenis(T, X, o) {
  T.com(`rot(0,0,${n(X * 20)}) | move(${n(X)},-.09,0)`, () => {
    // sola: contorno alongado com quina macia
    const ov = (w, a, b) => Array.from({ length: 36 }, (_, i) => { const t = i / 36 * 6.2832, c = Math.cos(t), s = Math.sin(t), e = .78; return [w * Math.sign(c) * Math.abs(c) ** e, (s > 0 ? a : b) * Math.sign(s) * Math.abs(s) ** e]; });
    const anel = (z, k) => `(${z},[${ov(.225 * k, .33 * k, .37 * k).map(V).join(',')}])`;
    T.p(`loft([${anel(0, .95)},${anel(.02, .99)},${anel(.055, 1)},${anel(.115, 1)},${anel(.14, .985)},${anel(.15, .95)}])`, 'borracha', o.sola);
    for (const a of [-.5, -.2, .2, .5]) T.p(`box(.008,.02,.07) | move(${n(a * .33)},${n(-.368 + a * a * .23)},.05)`, 'borracha', o.solaEsc ?? '#cdbda0');
    const corta = '| intersect(box(2,2,1,at=(0,0,.64)))';
    T.p(`sphere(1,segs=36) | scale(.208,.345,.2) | move(0,0,.13) ${corta}`, 'liso', o.tenis);
    T.elip([0, .1, .26], [.178, .2, .14], 'liso', o.tenis);
    T.p(`sphere(1,segs=32) | scale(.158,.19,.222) | move(0,-.105,.13) ${corta}`, 'liso', o.biqueira);
    T.p(`sphere(1,segs=28) | scale(.105,.2,.1) | rot(24,0,0) | move(0,-.03,.262)`, 'pano', o.biqueira); // língua
    T.p(`torus(.122,.034,segs=32,rings=12) | rot(-6,0,0) | move(0,.075,.355)`, 'pano', o.biqueira);
    for (const s of [-1, 1]) T.p(`sphere(1,segs=24) | scale(.03,.12,.055) | rot(0,0,${s * -7}) | move(${s * .188},.09,.215)`, 'liso', o.biqueira);
    for (const [y, z] of [[-.135, .357], [-.07, .372], [-.005, .392]]) T.salsicha(curva([[-.14, y + .04, z - .072], [-.065, y, z], [.065, y, z], [.14, y + .04, z - .072]], 4), .021, 'pano', o.cadarco);
    for (const [x, y, z] of [[-.045, -.205, .322], [0, -.212, .327], [.045, -.205, .322], [-.026, -.25, .29], [.026, -.25, .29]]) T.elip([x, y - .0, z], [.009, .009, .009], 'borracha', '#a8977c', null, 8);
  });
}
export function faisca(T) {
  T.em('raiz/boneco/faisca', [0, 0, 2.86], () => {
    const P = curva([[-.14, 0, 2.82], [-.05, 0, 2.795], [.055, 0, 2.84], [.11, 0, 2.96]], 6);
    T.salsicha(P, .075, 'brilho', '#ff7a12', .4);
  });
}
