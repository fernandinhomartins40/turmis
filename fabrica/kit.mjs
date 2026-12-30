// Kit dos Turmis. Unidades: ~2,65 de altura; Z para cima; frente = -Y; chão em Z=0.
// O Sculta gera cada peça; `forma` reesculpe uma esfera ou anel do Sculta por função (feito em montar.mjs).
export const { sin, cos, PI, abs, min, max, hypot, atan2, sqrt } = Math, TAU = 2 * PI;
const n = v => (abs(v) < 5e-5 ? 0 : +v.toFixed(4));
export const V = p => `(${p.map(n).join(',')})`;
const L = ps => `[${ps.map(V).join(',')}]`, rgb = h => [1, 3, 5].map(i => n(parseInt(h.slice(i, i + 2), 16) / 255));
const RUG = { pele: .52, pelo: .95, trico: .95, malha: .95, punho: .95, jeans: .9, couro: .62, corda: .9, liso: .4, olho: .38, brilho: .3, gel: .12, cabelo: .5, metal: .35, blush: .6 };
const espaca = (ps, d) => { const o = [ps[0]]; for (const q of ps.slice(1, -1)) if (hypot(...q.map((x, i) => x - o.at(-1)[i])) >= d && hypot(...q.map((x, i) => x - ps.at(-1)[i])) >= d) o.push(q); o.push(ps.at(-1)); return o; };
export const mix = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u), lerp = (a, b, u) => a + (b - a) * u;
export const sm = (a, b, x) => { const u = min(1, max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
export const pot = (x, e) => Math.sign(x) * abs(x) ** e;
export const curva = (P, N = 12) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const [a, b, c, d] = [P[i - 1] ?? P[i], P[i], P[i + 1], P[i + 2] ?? P[i + 1]]; for (let j = 0; j < N; j++) { const t = j / N; o.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); } } o.push(P.at(-1)); return o; };
// curva densa percorrida por comprimento: trilho(P)(u) -> ponto
export const trilho = P => { const C = curva(P, 24), S = [0]; for (let i = 1; i < C.length; i++) S.push(S[i - 1] + hypot(...C[i].map((x, k) => x - C[i - 1][k]))); return u => { const d = min(1, max(0, u)) * S.at(-1); let i = 1; while (i < S.length - 1 && S[i] < d) i++; return mix(C[i - 1], C[i], (d - S[i - 1]) / (S[i] - S[i - 1] || 1)); }; };
const sub = (a, b) => a.map((x, i) => x - b[i]), soma = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), vet = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uni = a => { const h = hypot(...a) || 1; return a.map(x => x / h); }, esc = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export { sub, soma, vet, uni, esc };
export const gira = (p, [ax, ay, az], c = [0, 0, 0]) => { let [x, y, z] = sub(p, c); const g = PI / 180; [y, z] = [y * cos(ax * g) - z * sin(ax * g), y * sin(ax * g) + z * cos(ax * g)]; [x, z] = [x * cos(ay * g) + z * sin(ay * g), -x * sin(ay * g) + z * cos(ay * g)]; [x, y] = [x * cos(az * g) - y * sin(az * g), x * sin(az * g) + y * cos(az * g)]; return soma([x, y, z], c); };

export class Turmi {
  constructor() { this.l = []; this.k = 0; this.t = []; this.junta = 'raiz'; this.pivos = {}; this.formas = {}; }
  em(junta, pivo, f) { const a = this.junta; this.junta = junta; if (pivo) this.pivos[junta] = pivo; f(); this.junta = a; }
  com(transf, f) { this.t.unshift(transf); f(); this.t.shift(); }
  p(expr, tipo, cor, tr = '', tag = '') {
    const c = rgb(cor), piv = this.pivos[this.junta], extra = tipo === 'brilho' ? `,emissive=(${c.map(x => n(x * .5)).join(',')})` : tipo === 'metal' ? ',metallic=0.8' : '';
    this.l.push(`p${++this.k} = ${expr}${[tr, ...this.t].filter(Boolean).map(x => ' | ' + x).join('')} | smooth(60) | mat("${tipo}_${cor.slice(1)}${tag}",color=(${c}),roughness=${RUG[tipo] ?? .6}${extra}) | group("${this.junta}"${piv ? `, pivot=${V(piv)}` : ''})`);
  }
  // f(a,u): a = ângulo (0 = frente, + = direita da tela), u = 0..1 de baixo para cima; no anel, u = ângulo da seção
  forma(tipo, cor, f, { segs = 48, rings = 24, anel = false, uv, tinta } = {}) { const tag = `t${this.k}`; this.formas[tag] = { f, uv, tinta, anel }; const t = this.t; this.t = []; this.p(anel ? `torus(1,0.35,segs=${segs},rings=${rings})` : `sphere(1,segs=${segs},rings=${rings})`, tipo, cor, '', '_' + tag); this.t = t; }
  // tubo esculpido: raio(u,a) ao longo de um trilho, pontas fechadas
  braco3(P, raio, tipo, cor, o = {}) { const C = trilho(P), ref = o.ref ?? [0, -1, 0]; this.forma(tipo, cor, (a, u) => { const w = u, p0 = o.p0 ?? .06, p1 = o.p1 ?? .06, c = C(w), t = uni(sub(C(min(1, w + .02)), C(max(0, w - .02)))), b = uni(vet(t, ref)), d = vet(b, t), k = u < p0 ? sqrt(max(0, 1 - (1 - u / p0) ** 2)) : u > 1 - p1 ? sqrt(max(0, 1 - ((u - 1 + p1) / p1) ** 2)) : 1, r = raio(w, a) * k; return c.map((x, i) => x + r * ((o.larg ?? 1) * sin(a) * b[i] + cos(a) * d[i])); }, o); }
  // placa almofadada sobre a superfície S(p,q): contorno(ang) -> [p,q]
  placa(S, cont, esp, tipo, cor, { dentro = [0, 0, 0], base = 0, quina = .4, ...o } = {}) { const c = [0, 0]; for (let i = 0; i < 32; i++) { const q = cont(i / 32 * TAU); c[0] += q[0] / 32; c[1] += q[1] / 32; } this.forma(tipo, cor, (a, u) => { const t = PI * u, r = sin(t) ** .8, q = mix(c, cont(a), r), P = S(...q), N = normal(S, q, dentro); return soma(P, N, base + (cos(t) < 0 ? 1 : -1) * esp * abs(cos(t)) ** quina); }, { segs: 56, rings: 14, ...o }); }
  costura(S, pts, alt, cor, { dentro = [0, 0, 0], r = .0055, passo = .036, tipo = 'corda' } = {}) { const Q = pts.map(q => soma(S(...q), normal(S, q, dentro), alt)); let d = 0, a = Q[0]; const T_ = trilho3(Q), N = max(1, Math.round(T_.total / passo)); for (let i = 0; i < N; i++) this.p(`tube(${L([T_.em((i + .2) / N), T_.em((i + .78) / N)])}, r=${r})`, tipo, cor); }
  elip(c, r, tipo, cor, rot, segs = 24) { this.p(`sphere(1,segs=${segs}) | scale${V(r)}${rot ? ` | rot${V(rot)}` : ''} | move${V(c)}`, tipo, cor); }
  tubo(ps, r, tipo, cor, k = 1.5) { this.p(`tube(${L(espaca(ps, r * k))}, r=${n(r)})`, tipo, cor); }
  salsicha(ps, r, tipo, cor, k) { this.tubo(ps, r, tipo, cor, k); for (const q of [ps[0], ps.at(-1)]) this.elip(q, [r, r, r], tipo, cor, null, 12); }
  folha(g, t, tipo, cor) { this.p(`sheet([${g.map(L).join(',')}], t=${n(t)})`, tipo, cor); }
  texto() { return 'units("m")\n' + this.l.join('\n') + '\n'; }
}
const trilho3 = Q => { const S = [0]; for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + hypot(...sub(Q[i], Q[i - 1]))); return { total: S.at(-1), em: u => { const d = u * S.at(-1); let i = 1; while (i < S.length - 1 && S[i] < d) i++; return mix(Q[i - 1], Q[i], (d - S[i - 1]) / (S[i] - S[i - 1] || 1)); } }; };
export const normal = (S, [p, q], dentro) => { const e = 1e-3, A = sub(S(p + e, q), S(p - e, q)), B = sub(S(p, q + e), S(p, q - e)), N = uni(vet(A, B)); return esc(N, sub(S(p, q), dentro)) < 0 ? N.map(x => -x) : N; };
export const ret = (p0, p1, q0, q1, e = .35) => a => [(p0 + p1) / 2 + (p1 - p0) / 2 * pot(cos(a), e), (q0 + q1) / 2 + (q1 - q0) / 2 * pot(sin(a), e)];
export const poli = P => { const t = trilho3([...P, P[0]]); return a => t.em(((a / TAU) % 1 + 1) % 1); };

/* ---------- rosto ---------- */
export const ROSTO = { c: [0, -.2, 1.73], r: [.6, .5, .42] };
export const noRosto = (x, z, f = 1) => { const { c, r } = ROSTO, k = max(0, f * f - (abs(x) / r[0]) ** 2.25 - (abs(z) / r[2]) ** 2.25); return [c[0] + x, c[1] - r[1] * k ** (1 / 2.25), c[2] + z]; };
const giro = (x, z) => { const m = normal((a, b) => noRosto(a, b), [x, z], [0, 0, 1.73]); return [-Math.asin(m[2]) * 180 / PI, 0, atan2(m[0], -m[1]) * 180 / PI]; };
export const disco = (T, x, z, rx, rz, alt, tipo, cor, f = 1) => T.p(`sphere(1,segs=32) | scale${V([rx, alt, rz])} | rot${V(giro(x, z))} | move${V(noRosto(x, z, f))}`, tipo, cor);
export const risco = (T, pts, r, tipo, cor, f = 1.008) => T.salsicha(curva(pts, 6).map(([x, z]) => noRosto(x, z, f)), r, tipo, cor, .9);
const noDisco = (a, u) => { const t = PI * u; return [sin(t) * sin(a), -sin(t) * cos(a), -cos(t)]; };
export function cabeca(T, o) {
  T.elip([0, .03, 1.8], [.7, .62, .56], 'pelo', o.capuz, null, 48);
  const { c, r } = ROSTO; T.forma('pele', o.pele, (a, u) => { const q = noDisco(a, u), h = (abs(q[0]) ** 2.25 + abs(q[1]) ** 2.25 + abs(q[2]) ** 2.25) ** (-1 / 2.25); return q.map((x, i) => c[i] + x * h * r[i]); }, { segs: 56, rings: 32 });
  if (o.bochecha) for (const s of [-1, 1]) T.folha(Array.from({ length: 11 }, (_, i) => Array.from({ length: 13 }, (_, j) => noRosto(s * .375 + (j / 6 - 1) * .15, -.15 + (i / 5 - 1) * .115, 1.008))), .002, 'blush', o.bochecha);
}
export function olhos(T, o) {
  const PRETO = '#1b181c';
  for (const [s, L_] of [[-1, 'E'], [1, 'D']]) { const x = s * o.x, z = o.z, P = noRosto(x, z);
    T.em(`raiz/boneco/corpo/cabeca/olho_${L_}`, P, () => {
      if (o.modo === 'meia') {
        T.placa((p, q) => noRosto(x + p, z + q), a => [o.r * cos(a), sin(a) > 0 ? .004 * sin(a) : o.r * 1.02 * sin(a)], .017, 'olho', PRETO, { dentro: [0, 0, 1.73], quina: .5, segs: 64 });
        risco(T, [[x - o.r * 1.16, z + .004], [x, z + .007], [x + o.r * 1.16, z + .004]], .0125, 'olho', PRETO, 1.022);
        T.placa((p, q) => noRosto(x + p, z + q), a => [o.r * .5 + .026 * cos(a), -.036 + .028 * sin(a)], .008, 'brilho', '#fbf6ee', { dentro: [0, 0, 1.73], base: .014, segs: 24, rings: 8 });
      } else { disco(T, x, z, o.r, o.r * 1.3, .03, 'olho', PRETO); disco(T, x + o.r * .3, z + o.r * .5, .026, .03, .01, 'brilho', '#fbf6ee', 1.055); }
    }); }
}
/* ---------- moletom ---------- */
const ACH = .86;
const PERF = trilho([[.3, .6], [.41, .68], [.475, .76], [.478, .86], [.45, 1.0], [.4, 1.13], [.33, 1.24], [.2, 1.34]].map(q => [q[0], q[1], 0]));
const raioT = z => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; PERF(m)[1] < z ? a = m : b = m; } return PERF(a)[0]; };
const RT = Float32Array.from({ length: 201 }, (_, i) => raioT(.6 + i / 200 * .74));
const dobra = (a, z, L_) => L_.reduce((d, [a0, z0, a1, z1, w, h]) => { const vx = a1 - a0, vz = (z1 - z0) * 2.2, px = a - a0, pz = (z - z0) * 2.2, t = min(1, max(0, (px * vx + pz * vz) / (vx * vx + vz * vz))), q = hypot(px - vx * t, pz - vz * t) / w; return d + h * Math.exp(-q * q) * (.4 + .6 * sin(PI * (.1 + .8 * t))); }, 0);
const DOB = [[.75, 1.12, .5, .86, .09, .02], [.95, 1.0, 1.25, .84, .1, .024], [1.3, .92, 1.8, .82, .1, .022], [2.0, 1.05, 2.5, .84, .13, .024], [2.7, .95, 3.14, .82, .15, .02], [.35, .8, 1.0, .765, .07, .014], [1.5, .77, 2.4, .79, .07, .016]];
export const noTronco = (a, z) => { const i = min(199.99, max(0, (z - .6) / .74 * 200)), k = Math.floor(i), R = lerp(RT[k], RT[k + 1], i - k), b = abs(atan2(sin(a), cos(a))), d = dobra(b, z, DOB) + dobra(b, z, DOB.map(q => [q[0] + .22, q[1] - .02, q[2] + .24, q[3] - .02, q[4], -q[5] * .8])); return [(R + d) * sin(a), -(R + d) * ACH * cos(a), z]; };
const DENTRO = [0, 0, .95];
export function moletom(T, o) {
  const c = o.cor;
  T.forma('malha', c, (a, u) => { const topo = lerp(1.13, 1.33, sm(0, 1.2, abs(a))); if (u > .93) { const k = (1 - u) / .07, p = noTronco(a, topo); return [p[0] * k, p[1] * k, lerp(1.2, topo, k)]; } if (u < .07) { const k = u / .07, p = noTronco(a, .69); return [p[0] * k * .9, p[1] * k * .9, .69]; } return noTronco(a, lerp(.69, topo, (u - .07) / .86)); }, { segs: 96, rings: 40 });
  // barra canelada
  T.forma('punho', c, (a, b) => { const e = .6, R = .424 + .03 * pot(cos(b), e), z = .665 + .058 * pot(sin(b), e); return [R * sin(a), -R * ACH * cos(a), z]; }, { anel: true, segs: 72, rings: 14, uv: (a, b) => [a / TAU * 11, b / TAU * .5] });
  // gola grossa em V: contorna o pescoço e cai na frente
  T.elip([0, .0, 1.25], [.3, .285, .14], 'pelo', o.pescoco ?? c, null, 32);
  const gola = (a, b) => {
    const k = abs(a), f = sm(0, 1.25, k), X = .405 * pot(sin(a), .82), Y = -(k < PI / 2 ? .375 : .36) * pot(cos(a), .9) + .02, Z = lerp(1.13, 1.325, sm(-.35, 1.15, k) * 1.18 - .18) - .02 * sm(2, 3.1, k), r = lerp(.05, .092, sm(0, .8, k)) + .04 * sm(1.7, 3.1, k), fora = uni([sin(a), -cos(a), 0]), h = r * (1.08 + .15 * sm(1.8, 3.1, k));
    const rg = r * (1 + .06 * sin(b * 2 + k * 5)); return [X + fora[0] * rg * cos(b), Y + fora[1] * rg * cos(b), Z + h * sin(b) - .35 * r * cos(b)];
  };
  T.forma('malha', c, gola, { anel: true, segs: 96, rings: 24 });
  // capuz caído nas costas
  T.forma('malha', c, (a, u) => { const t = PI * u, w = sin(t), bico = max(0, -cos(a)), z = 1.19 - .235 * cos(t); return [.36 * pot(w, .8) * sin(a) * (1 - .15 * sm(1.2, .95, z)), .27 + (cos(a) > 0 ? -.12 : .2) * abs(cos(a)) * pot(w, .75) + .02 * sin(z * 34 + abs(a)) * bico * w, z - .03 * bico]; }, { segs: 56, rings: 28 });
  T.costura(noTronco, Array.from({ length: 21 }, (_, i) => { const x = i / 10 - 1; return [x * .9, 1.09 + .06 * x * x]; }), .003, o.linha, { dentro: DENTRO, r: .0045 });
  // bolso canguru
  const B = [[-.68, .765], [-.68, .84], [-.62, .9], [-.5, .965], [-.37, 1.035], [-.3, 1.05], [.3, 1.05], [.37, 1.035], [.5, .965], [.62, .9], [.68, .84], [.68, .765], [.3, .755], [-.3, .755]].reverse();
  T.placa(noTronco, poli(B), .026, 'malha', c, { dentro: DENTRO, base: .012, quina: .3, segs: 96, rings: 20 });
  const m = k => q => [q[0] * k, .9 + (q[1] - .9) * (k - .02)];
  for (const s of [-1, 1]) T.costura(noTronco, [[.68, .84], [.62, .9], [.5, .965], [.37, 1.035]].map(m(.93)).map(q => [s * q[0], q[1]]), .036, o.linha, { dentro: DENTRO });
  T.costura(noTronco, [[-.29, 1.03], [0, 1.03], [.29, 1.03]], .036, o.linha, { dentro: DENTRO });
  // ilhós, cordões e nós
  for (const s of [-1, 1]) {
    const E = gola(s * .36, -.1), E0 = [E[0], E[1] - .008, E[2]];
    T.p(`torus(.031,.0105,segs=28,rings=10) | rot(72,0,${s * 16}) | move${V(E0)}`, 'liso', '#a9a189'); T.elip(E, [.024, .012, .024], 'liso', '#4d5228', [-10, 0, s * 16], 12);
    const N_ = (x, z, d) => { const q = noTronco(x, z); return [q[0], q[1] - d, z]; }, P = [E, [E[0], E[1] - .032, E[2] - .025], N_(s * .47, E[2] - .1, .052), N_(s * .45, 1.0, .05), N_(s * .43, .925, .064)];
    T.braco3(P, u => .021 + .0015 * sin(u * 60), 'corda', o.cordao, { segs: 14, rings: 40, uv: (a, u) => [a / TAU * 1, u * 2.6] });
    const K = P.at(-1); T.forma('corda', o.cordao, (a, b) => [K[0] + (.021 + .016 * cos(b)) * sin(a), K[1] - (.021 + .016 * cos(b)) * cos(a), K[2] + .004 + .019 * sin(b) + .009 * sin(a)], { anel: true, segs: 20, rings: 10 });
    T.elip([K[0], K[1], K[2] - .033], [.024, .024, .02], 'corda', o.cordao, null, 14);
  }
}
/* ---------- braços ---------- */
export const OMBRO = .35, ALT = 1.19;
export function bracos(T, o) {
  for (const [s, L_] of [[-1, 'E'], [1, 'D']]) {
    const A = [s * OMBRO, .01, ALT], B = [s * .565, .0, 1.0], C = [s * .672, -.05, .85], j = `raiz/boneco/corpo/braco_${L_}`, rug = (u, a, f) => .008 * sin(u * f + 2.4 * sin(a * .5 + s) + s) * sm(0, .25, u);
    T.em(j, A, () => T.braco3([[s * .25, .01, 1.215], A, mix(A, B, .55), B, mix(B, C, .3)], (u, a) => lerp(.13, .162, sm(0, .45, u)) + rug(u, a, 14), 'malha', o.manga, { segs: 40, rings: 34, p0: .2, p1: .22 }));
    T.em(`${j}/ante_${L_}`, B, () => {
      T.braco3([mix(A, B, .86), B, mix(B, C, .6), C, [s * .7, -.063, .8]], (u, a) => .164 + .016 * sin(PI * min(1, u * 1.15)) - .05 * sm(.8, 1, u) + rug(u, a, 17), 'malha', o.manga, { segs: 40, rings: 40, p0: .26, p1: .16 });
      const W = [s * .702, -.062, .8], W2 = [s * .738, -.074, .705];
      T.braco3([W, mix(W, W2, .5), W2], () => .106, 'punho', o.punho ?? o.manga, { segs: 32, rings: 18, p0: .1, p1: .12, uv: (a, u) => [a / TAU * 3, u * .5] });
      T.em(`${j}/ante_${L_}/mao_${L_}`, W2, () => {
        const M = [s * .762, -.08, .645];
        T.forma('pele', o.pele, (a, u) => { const q = noDisco(a, u), p = [q[0] * .084, q[1] * .098 * (1 - .12 * q[2]), q[2] * .118], dd = .0045 * (q[2] < 0 ? Math.cos(q[1] * 9.5) ** 8 : 0) * -q[2]; return soma(gira([p[0] * (1 - dd * 8), p[1], p[2] + dd], [0, -s * 16, 0]), M); }, { segs: 36, rings: 24 });
        T.braco3([[s * .735, -.135, .69], [s * .722, -.178, .66], [s * .72, -.19, .62]], u => .036 - .005 * u, 'pele', o.pele, { segs: 18, rings: 18, ref: [1, 0, 0], p0: .35, p1: .35 });
      });
    });
  }
}
/* ---------- pernas ---------- */
export function pernas(T, o) {
  T.elip([0, 0, .645], [.405, .345, .15], 'jeans', o.calca, null, 40);
  for (const [s, L_] of [[-1, 'E'], [1, 'D']]) { const X = s * .213; T.em(`raiz/boneco/perna_${L_}`, [s * .2, 0, .62], () => {
      const S = (a, z) => { const R = lerp(.226, .18, sm(.44, .72, z)) + .008 * sin(z * 40 + 2 * sin(a + s)) * sm(.72, .5, z); return [X + R * sin(a), -R * 1.03 * cos(a), z]; };
      T.forma('jeans', o.calca, (a, u) => { if (u < .2) { const k = u / .2, q = S(a, .395 + .02 * (1 - k)); return mix([X, 0, .47], q, .8 + .2 * k).map((v, i) => i === 2 ? lerp(.47, .395, min(1, k * 1.6)) : v); } const q = S(a, lerp(.395, .74, (u - .2) / .8)); return u > .9 ? mix(q, [X, 0, q[2]], (u - .9) / .1) : q; }, { segs: 48, rings: 28, uv: (a, u) => [a / TAU * 2.4, u * .9] });
      T.costura(S, Array.from({ length: 41 }, (_, i) => [i / 40 * TAU, .445]), .003, o.linha ?? '#a9a29a', { dentro: [X, 0, .5], r: .0042, passo: .034 });
      T.p(`cyl(.112,.26,segs=28) | move(${n(X)},0,.39)`, 'pele', o.pele);
      T.em(`raiz/boneco/perna_${L_}/pe_${L_}`, [X, .02, .3], () => tenis(T, X + s * .03, s, o));
    }); }
}
const ovo = (a, w, f, t, e = .8) => [w * pot(sin(a), e), -(cos(a) > 0 ? f : t) * pot(cos(a), e)];
export function tenis(T, X, s, o) {
  const G = p => { const q = gira([p[0], p[1], p[2]], [0, 0, s * 5]); return [q[0] + X, q[1] - .1, q[2]]; }, dentro = G([0, -.02, .15]);
  // sola alta com quina macia e frisos
  T.forma('couro', o.sola, (a, u) => { const t = u * 3, k = u < .12 ? u / .12 : u > .88 ? (1 - u) / .12 : 1, w = min(1, max(0, (u - .12) / .76)), inc = 1.035 - .045 * w - .035 * (1 - sm(0, .12, w)) - .03 * sm(.86, 1, w), q = ovo(a, .232 * inc, .362 * inc, .345 * inc); return G([q[0] * k ** .6, q[1] * k ** .6, .172 * w]); }, { segs: 72, rings: 22 });
  for (const a of [-1.12, -.66, -.22, .22, .66, 1.12]) T.salsicha([.022, .05, .085].map(z => { const q = ovo(a, .24, .3735, .35); return G([q[0] * .992, q[1] * .992, z]); }), .0045, 'couro', o.frisos ?? '#b79c74');
  // cabedal
  const S = (a, v) => { const t = min(1, max(0, v)) * PI / 2, r = max(1e-4, cos(t)) ** .62, q = ovo(a, .208 * r, .335 * r, .3 * r, .88), y = q[1] + .035 * v, h = lerp(.185, .29, sm(-.2, .1, y)); return G([q[0], y, .165 + h * sin(t)]); }, C1 = o.tenis, C2 = o.biqueira, lin = o.costura ?? '#ffab63';
  T.forma('couro', C1, (a, u) => u < .12 ? mix(G([0, 0, .165]), S(a, 0), u / .12) : S(a, (u - .12) / .88), { segs: 56, rings: 30 });
  const plac = (P, esp, cor, base = 0, o2 = {}) => T.placa(S, P, esp, 'couro', cor, { dentro, base, quina: .3, ...o2 });
  // faixa laranja da frente, biqueira creme, laterais
  plac(ret(-1.32, 1.32, .02, .2, .3), .013, C1, .002, { segs: 80 });
  const biq = a => { const c = cos(a), q = sin(a); return [1.03 * pot(c, .75), .235 + (q > 0 ? .33 * pot(q, .8) * (1 - .25 * abs(c)) : 0)]; };
  plac(biq, .012, C2, .002, { segs: 72, rings: 18 });
  T.costura(S, Array.from({ length: 21 }, (_, i) => [(i / 10 - 1) * 1.12, .175]), .0165, lin, { dentro, r: .004, passo: .028 });
  for (const [x, y] of [[-.42, .43], [-.14, .46], [.14, .46], [.42, .43], [-.27, .36], [.02, .37], [.3, .36]]) { const q = [x * 1.15, y], N = normal(S, q, dentro); T.elip(soma(S(...q), N, .0125), [.0085, .0085, .006], 'liso', '#8d7a60', null, 8); }
  for (const k of [-1, 1]) {
    const pan = poli([[1.6, .1], [2.25, .1], [2.72, .16], [2.76, .34], [2.45, .47], [2.0, .36], [1.72, .3]].map(q => [q[0] * k, q[1]])); plac(pan, .008, C2, .002, { segs: 48 });
    plac(poli([[1.2, .04], [1.52, .04], [1.62, .35], [2.0, .55], [1.7, .68], [1.35, .6], [1.16, .35]].map(q => [q[0] * k, q[1]])), .013, C1, .002, { segs: 48 });
    T.costura(S, [[1.27, .08], [1.25, .35], [1.42, .57], [1.68, .63]].map(q => [q[0] * k, q[1]]), .016, lin, { dentro, r: .004, passo: .028 });
    T.costura(S, [[2.72, .13], [2.2, .07], [1.62, .07]].map(q => [q[0] * k, q[1]]), .004, lin, { dentro, r: .0038, passo: .028 });
  }
  // língua, gola e cadarços
  T.elip(G([0, -.02, .425]), [.1, .1, .055], 'couro', C1, [38, 0, s * 5], 24);
  T.forma('couro', C1, (a, b) => G([(.128 + .034 * cos(b)) * sin(a), .085 - (.13 + .034 * cos(b)) * cos(a), .43 + .036 * sin(b) - .035 * cos(a)]), { anel: true, segs: 40, rings: 14 });
  for (const [y, z, w] of [[-.148, .372, .125], [-.075, .425, .12]]) T.braco3([[-w, y + .05, z - .066], [-w * .75, y + .012, z - .012], [0, y - .004, z + .012], [w * .75, y + .012, z - .012], [w, y + .05, z - .066]].map(G), () => .0215, 'corda', o.cadarco, { segs: 16, rings: 34, larg: 1.35, uv: (a, u) => [a / TAU, u * 2.2] });
}
/* ---------- Faísca: feijãozinho de gelatina ---------- */
export function faisca(T) {
  T.em('raiz/boneco/faisca', [0, 0, 2.87], () => T.braco3([[-.15, 0, 2.835], [-.06, 0, 2.8], [.045, 0, 2.835], [.1, 0, 2.93], [.115, 0, 3.0]], u => .076 + .012 * cos(TAU * u), 'gel', '#ffffff', { segs: 36, rings: 48, p0: .27, p1: .27, tinta: p => { const v = sm(2.72, 2.86, p[2]); return [1, lerp(.55, .1, v), lerp(.01, .002, v)]; } }));
}
