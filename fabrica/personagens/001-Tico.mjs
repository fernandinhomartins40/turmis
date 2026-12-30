import { cabeca, olhos, risco, moletom, bracos, pernas, faisca, curva, trilho, mix, lerp, sm, pot, sin, cos, PI, TAU, abs, max, min, sqrt, uni, vet, sub, soma, gira, poli } from '../kit.mjs';
const PELE = '#f7c6a6', ROXO = '#504e9c', LILAS = '#c6b4ee', VERM = '#cb3034', VERDE = '#99a45c', CAB = 'raiz/boneco/corpo/cabeca';
export default function (T) {
  T.em('raiz/boneco/corpo', [0, 0, .66], () => {
    moletom(T, { cor: VERDE, linha: '#c5cc84', cordao: '#f0e2c9', pescoco: ROXO });
    T.em(CAB, [0, 0, 1.36], () => {
      cabeca(T, { capuz: ROXO, pele: PELE, bochecha: '#f07f66' });
      olhos(T, { modo: 'meia', x: .275, z: .005, r: .124 });
      for (const s of [-1, 1]) risco(T, [[s * .3 - .048, .118 - s * .006], [s * .3 + .048, .118 + s * .006]], .0105, 'olho', '#1b181c');
      risco(T, [[-.004, -.112], [.022, -.104], [.036, -.122], [.03, -.146], [.012, -.156]], .0092, 'olho', '#2a1a1c');
      // franja reta em quatro blocos grossos
      const F = (x, z) => { const r = [.665, .575 - .1 * sm(.16, .42, z), .64], h = max(.02, 1 - (x / r[0]) ** 2 - (z / r[2]) ** 2); return [x, -.2 - r[1] * sqrt(h), 1.73 + z]; };
      for (const [a, b, z, i, e] of [[-.53, -.3, .135, .05, .0], [-.29, -.135, .19, .02, .012], [-.14, .215, .15, .0, .02], [.225, .5, .165, -.05, .0]]) T.placa(F, poli([[a, z + .01], [(a + b) / 2, z], [b, z + .004], [b + i * .4, z + .2], [b + i, z + .36], [a + i, z + .36], [a + i * .4, z + .2]]), .03, 'cabelo', '#2b262a', { dentro: [0, 0, 1.73], base: e, quina: .22, segs: 72, rings: 18, uv: undefined });
      // gorro: um perfil único com barra dobrada, canelado e pontos de tricô
      const G = trilho([[.0, .16], [.6, .06], [.705, -.075], [.752, -.1], [.795, -.055], [.8, .06], [.775, .17], [.735, .225], [.69, .2], [.685, .215], [.665, .3], [.585, .43], [.44, .545], [.24, .615], [.0, .635]].map(q => [q[0], 0, q[1]])), RIB = 68;
      T.forma('trico', VERM, (a, u) => { const [r, , z] = G(u), f = sm(.2, .3, u) * sm(1, .8, u), k = 1 + .042 * cos(a * RIB) * f / max(.3, r) * .75, flop = 1 + .012 * sin(a * 3 + 1) * sm(.6, .75, u); const p = [r * k * flop * sin(a), -r * k * .93 * cos(a), z + .012 * sin(2 * a + .6) * sm(.3, .5, u)]; return soma(gira(p, [-16, 0, 0]), [0, .02, 2.03]); }, { segs: RIB * 4, rings: 48, uv: (a, u) => [a / TAU * RIB / 4 + .125, u * 5] });
      // orelhas grandes, curvadas, com forro
      for (const [s, L] of [[-1, 'E'], [1, 'D']]) T.em(`${CAB}/orelha_${L}`, [s * .6, .04, 2.02], () => {
        const E = trilho([[s * .5, .04, 2.12], [s * .7, .03, 1.95], [s * .89, .0, 1.68], [s * .95, -.05, 1.34]]), W = uni([s * .72, -.62, .22]);
        const orelha = (tipo, cor, l0, l1, larg, esp, off, lado = 0) => T.forma(tipo, cor, (a, u) => { const t = PI * u, l = lerp(l0, l1, .5 + .5 * cos(t)), c = E(l), d = uni(sub(E(min(1, l + .03)), E(max(0, l - .03)))), N = uni(vet(W, d)).map(x => x * s), k = pot(sin(t), .72), wl = larg * lerp(.7, 1.12, sm(0, .8, l)) * k, x = sin(a), y = cos(a); return c.map((q, i) => q + W[i] * (wl * x + lado) + N[i] * (-esp * k * y + off - .16 * x * x * wl)); }, { segs: 44, rings: 32 });
        orelha('pelo', ROXO, 0, 1, .25, .068, 0); orelha('pelo', LILAS, .5, .96, .15, .034, -.054, -.066);
      });
    });
    bracos(T, { manga: VERDE, pele: PELE });
    // cauda listrada em três juntas
    const C = trilho([[-.04, .22, .66], [-.15, .46, .57], [-.24, .7, .6], [-.29, .87, .76], [-.28, .9, .98]]), N = 9;
    const J = k => 'raiz/boneco/corpo/' + ['cauda1', 'cauda1/cauda2', 'cauda1/cauda2/cauda3'][k];
    for (let i = 0; i < N; i++) { const k = min(2, Math.floor(i / 3)); T.em(J(k), C(k / 3), () => { const P = [0, .33, .66, 1].map(q => C((i + q * 1.12 - .06) / N)); T.braco3(P, u => .135 * lerp(.72, 1.05, sm(0, 5, i + u)), 'pelo', i % 2 ? LILAS : ROXO, { segs: 30, rings: 16, ref: [1, 0, 0], p0: .1, p1: i === N - 1 ? .75 : .1 }); }); }
    T.em(J(2), null, () => T.elip(C(.985), [.139, .139, .139], 'pelo', ROXO, null, 28));
  });
  T.em('raiz/boneco', null, () => pernas(T, { calca: '#57525a', pele: PELE, tenis: '#f0701f', biqueira: '#f4e5cd', sola: '#efdcbd', cadarco: '#f8ecd6' }));
  faisca(T);
  T.em('raiz/skate', [0, 0, .13], () => {
    const S = (p, q) => { const x = p, y = q - .09, u = abs(p) / .62; return [x, y, .215 + max(0, u - .55) ** 2 * .8 + (q / .24) ** 2 * .014]; };
    T.placa(S, a => [.62 * pot(cos(a), .62), .24 * pot(sin(a), .72)], .024, 'couro', '#7350bd', { dentro: [0, 0, -3], quina: .45, segs: 96, rings: 24 });
    for (const [s, k] of [[-1, 1], [1, 2]]) {
      T.p(`box(.2,.13,.035) | bevel(all,.01) | move(${s * .34},-.09,.183)`, 'metal', '#a9adb5'); T.p(`box(.09,.2,.07) | bevel(all,.018,segs=2) | move(${s * .34},-.09,.135)`, 'metal', '#9a9ea8'); T.p(`cyl(.024,.42,segs=16,axis=y) | move(${s * .34},-.09,.1)`, 'metal', '#b4b8c0');
      T.em(`raiz/skate/rodas_${k}`, [s * .34, -.09, .1], () => { for (const y of [-.27, .09]) { T.forma('couro', '#f68c1f', (a, b) => [s * .34 + (.068 + .034 * pot(cos(b), .55)) * sin(a), y + .052 * pot(sin(b), .55), .1 + (.068 + .034 * pot(cos(b), .55)) * cos(a)], { anel: true, segs: 36, rings: 14 }); T.p(`cyl(.04,.085,segs=20,axis=y) | move(${s * .34},${y},.1)`, 'metal', '#c9ccd2'); T.elip([s * .34, y + Math.sign(y) * .045, .1], [.017, .012, .017], 'metal', '#8d9199', null, 10); } });
    }
  });
}
export const clipes = ['Repouso', 'Estilo', 'Aceno', 'Pulo', 'Andar', 'Skate'];
