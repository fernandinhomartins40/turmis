import { cabeca, olhos, risco, moletom, bracos, pernas, faisca, noRosto, curva, V } from '../kit.mjs';
const PELE = '#f6c3a0', ROXO = '#7a70bd', LILAS = '#c9bce6', VERM = '#cc3032', VESC = '#a8262a', CAB = 'raiz/boneco/corpo/cabeca';
export default function (T) {
  T.em('raiz/boneco/corpo', [0, 0, .66], () => {
    moletom(T, { cor: '#a0a955', escuro: '#929b4a', linha: '#c3cf86', cordao: '#ecdcc0' });
    T.em(CAB, [0, 0, 1.38], () => {
      cabeca(T, { capuz: ROXO, pele: PELE, bochecha: '#f08a72' });
      olhos(T, { modo: 'meia', x: .27, z: .005, r: .118 });
      for (const s of [-1, 1]) risco(T, [[s * .27 - .055, .1 + s * -.008], [s * .27, .117], [s * .27 + .055, .1 + s * .008]], .0095, 'olho', '#15131a');
      risco(T, [[.0, -.115], [.028, -.108], [.034, -.135], [.012, -.158]], .0095, 'olho', '#4a2420');
      // franja reta em quatro mechas
      for (const [a, b, z] of [[-.47, -.27, .14], [-.262, -.1, .18], [-.092, .2, .165], [.208, .46, .16]]) {
        const g = []; for (let i = 0; i <= 5; i++) g.push(Array.from({ length: 7 }, (_, j) => { const x = a + (b - a) * j / 6, zz = z + .27 * i / 5, r = [.64, .57, .62], h = Math.max(.05, 1 - (x / r[0]) ** 2 - (zz / r[2]) ** 2); return [x, -.2 - r[1] * Math.sqrt(h), 1.73 + zz]; }));
        T.folha(g, .045, 'cabelo', '#2a2529');
      }
      // gorro canelado, inclinado para trás
      T.com('rot(-13,0,0) | scale(.9,.92,1) | move(0,.03,2.02)', () => {
        const R = .79, H = .62, q = (a, u, f = 1) => { const t = u * Math.PI / 2, r = R * Math.cos(t) ** .8 * f; return [r * Math.sin(a), -r * .93 * Math.cos(a), H * Math.sin(t) * f + .06]; };
        T.torno([[0, .0], [R * .95, .0], ...Array.from({ length: 11 }, (_, i) => { const t = i / 11 * Math.PI / 2; return [R * .97 * Math.cos(t) ** .8, H * .97 * Math.sin(t) + .06]; }), [0, H * .97 + .06]], 'trico', VESC, 'scale(1,.93,1)');
        for (let i = 0; i < 52; i++) { const a = i / 52 * 6.2832; T.tubo(Array.from({ length: 10 }, (_, k) => q(a, k / 9 * (i % 2 ? .8 : .93), .985)), .036, 'trico', VERM); }
        T.elip([0, 0, H + .045], [.1, .1, .04], 'trico', VERM);
        T.p('torus(.8,.085,segs=64,rings=14) | scale(1,.94,1.25) | move(0,0,.03)', 'trico', VESC);
        for (let i = 0; i < 60; i++) { const a = i / 60 * 6.2832, d = (r, z) => [r * Math.sin(a), -r * .94 * Math.cos(a), z]; T.tubo([d(.83, -.09), d(.875, -.04), d(.893, .03), d(.875, .1), d(.82, .145)], .037, 'trico', VERM); }
      });
      // orelhas caídas
      for (const [s, L] of [[-1, 'E'], [1, 'D']]) T.em(`${CAB}/orelha_${L}`, [s * .62, .05, 1.98], () => {
        T.p(`sphere(1,segs=36) | scale(.115,.2,.36) | rot(0,${-s * 34},0) | rot(0,0,${s * 12}) | move(${s * .79},.02,1.72)`, 'pelo', ROXO);
        T.p(`sphere(1,segs=32) | scale(.05,.13,.25) | rot(0,${-s * 34},0) | rot(0,0,${s * 12}) | move(${s * .81},-.085,1.655)`, 'pelo', LILAS);
      });
    });
    bracos(T, { manga: '#a0a955', punho: '#929b4a', pele: PELE });
    // cauda listrada em três juntas
    const P = curva([[-.06, .24, .66], [-.16, .5, .58], [-.24, .74, .62], [-.28, .9, .78], [-.27, .93, .97]], 4), N = P.length - 1;
    const J = i => { const k = Math.min(2, Math.floor(i / N * 3)); return ['raiz/boneco/corpo/cauda1', 'raiz/boneco/corpo/cauda1/cauda2', 'raiz/boneco/corpo/cauda1/cauda2/cauda3'][k]; };
    const ini = k => P[Math.ceil(k * N / 3)];
    for (let i = 0; i < N; i++) T.em(J(i), ini(Math.min(2, Math.floor(i / N * 3))), () => { const c = Math.floor(i / 2) % 2 ? LILAS : ROXO, r = .1 + .04 * Math.min(1, i / 8); T.tubo([P[i], P[i + 1]], r, 'pelo', c); T.elip(P[i + 1], [r, r, r], 'pelo', i === N - 1 ? ROXO : c, null, 24); });
  });
  T.em('raiz/boneco', null, () => pernas(T, { calca: '#3d393f', pele: PELE, tenis: '#ee6f1e', biqueira: '#f1e2c8', sola: '#f3e6cf', cadarco: '#f8eeda' }));
  faisca(T);
  // skate, sentido X
  T.em('raiz/skate', [0, 0, .13], () => {
    const g = []; for (let i = 0; i <= 28; i++) { const u = i / 14 - 1, x = u * .82, w = .235 * Math.sqrt(Math.max(.05, 1 - Math.abs(u) ** 7)), z = .215 + Math.max(0, Math.abs(u) - .68) ** 2 * 1.3; g.push([-1, -.5, 0, .5, 1].map(v => [x, v * w - .06, z + Math.abs(v) ** 3 * .012])); }
    T.folha(g, .04, 'liso', '#6c46b4');
    for (const [s, k] of [[-1, 1], [1, 2]]) {
      T.p(`box(.16,.12,.05) | bevel(all,.01) | move(${s * .5},-.06,.18)`, 'metal', '#a9adb5'); T.p(`cyl(.022,.4,segs=16,axis=y) | move(${s * .5},-.06,.1)`, 'metal', '#a9adb5');
      T.em(`raiz/skate/rodas_${k}`, [s * .5, -.06, .1], () => { for (const y of [-.24, .12]) { T.p(`cyl(.1,.09,segs=32,axis=y) | bevel(all,.02,segs=2) | move(${s * .5},${y},.1)`, 'borracha', '#f58a1f'); T.p(`cyl(.045,.1,segs=20,axis=y) | move(${s * .5},${y},.1)`, 'metal', '#c9ccd2'); for (const q of [0, 1, 2]) T.elip([s * .5 + .066 * Math.cos(q * 2.09), y, .1 + .066 * Math.sin(q * 2.09)], [.009, .048, .009], 'borracha', '#fff1d8', null, 8); } });
    }
  });
}
export const clipes = ['Repouso', 'Aceno', 'Pulo', 'Andar', 'Skate'];
