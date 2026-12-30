// Le héros du premier niveau : une cellule à œil (comme les warnowiidés, qui ont vraiment un œil dans une seule cellule).
// Les niveaux suivants reprennent Pikaia et Eusthenopteron, dont le corps change déjà selon les choix.
const TAU = Math.PI * 2;
export const cellule = {
  id: 'cellule', file: 'heros', skin: 'gel', col: '#59c3a6', rough: .22, res: 96, k: .10, bump: .6, detail: .5, rim: 1.5, aquatic: true, axisY: 0,
  anim: { wave: { amp: .34, freq: 2.3, lag: .85, headAmp: .10 }, lunge: .05, lungeZ: .08 },
  traits: { machoire: { nom: 'Crochets' }, muscles: { nom: 'Grands flagelles' }, peau: { nom: 'Piquants' }, metabo: { nom: 'Gros ventre' } },
  variante() { return {}; },
  build(c) {
    const m = c.mut || {}, J = m.machoire || 0, F = m.muscles || 0, P = m.peau || 0, V = m.metabo || 0, g = 1 + .13 * V;
    c.bone('root', null, [0, 0, 0]);
    c.tube([[0, 0, .52, .36], [0, .03, .15, .50 * g], [0, 0, -.35, .47 * g], [0, 0, -.72, .27 * g]], { bone: 'root', seg: 3 });
    // bouche : une fente creuse, ourlée
    c.ell([0, -.02, .84], [.25, .13, .24], { bone: 'root', sub: true, k: .05, col: '#7a2436', mat: 'flesh' });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; c.ell([Math.cos(a) * .25, -.01 + Math.sin(a) * .16, .80], [.07, .07, .07], { bone: 'root', k: .05, col: '#f08a72' }); }
    // l'œil, sur le dessus, tourné vers l'avant
    c.ell([0, .40, .36], [.24, .19, .24], { bone: 'root', k: .08, col: '#8ce0c4' });
    c.eye([0, .50, .44], .185, { bone: 'root', m: false, iris: '#ff9a2e', look: [0, .72, .7], sclera: false });
    // noyau et réserves, en relief sous la membrane
    c.ell([.17, .33, -.22], [.22, .19, .22], { bone: 'root', k: .06, col: '#c25a86' }); c.ell([-.24, .30, -.05], [.13, .12, .13], { bone: 'root', k: .05, col: '#ffcf5a' }); c.ell([-.12, .34, -.45], [.10, .10, .10], { bone: 'root', k: .05, col: '#ffcf5a' });
    if (V) for (let i = 0; i < 4 + 4 * V; i++) { const a = i * 2.4, r = .14 + .05 * ((i * .618) % 1); c.ell([Math.cos(a) * .40 * g, .10 + Math.abs(Math.sin(a)) * .32 * g, -.12 - .45 * ((i * .382) % 1)], [r, r, r], { bone: 'root', k: .03, col: i % 3 ? '#ffb43c' : '#ff7f4a' }); }
    // cils : deux rangées de chaque côté
    for (let i = 0; i < 12; i++) { const z = .55 - i * .105, r = .50 * g * (1 - Math.pow(Math.abs(z + .08) / 1.05, 2.4)); for (const [y, k] of [[.04, 1], [-.16, .8]]) c.spike([r * .93, y, z], [r + .24 * k, y - .02, z - .20], .022, { bone: 'root', m: true, col: '#bff2dd', col2: '#f4fff6', mat: 'flesh', seg: 3, rs: 5, bend: [.05, 0, .04] }); }
    // flagelle(s)
    const L = 1.05 + .28 * F, n = 1 + F * 2; for (let f = 0; f < n; f++) { const x = (f - (n - 1) / 2) * .17, q = i => [x * (1 + i * .55), 0, -.68 - L * i / 4, .075 - .013 * i], b = [0, 1, 2, 3].map(i => 't' + f + i); c.tube([0, 1, 2, 3, 4].map(q), { bones: b, at: [0, 1, 2, 3], parent: 'root', seg: 3, k: .04, col: '#9fe8cf' }); if (f === (n - 1) / 2) c.back = b; }
    if (F) for (const s of [0]) c.fin([[.40, .02, .30], [.48 * g, .02, 0], [.44 * g, .02, -.32], [.26, .02, -.62]], [[.62 + .10 * F, .06, .20], [.86 + .16 * F, .02, -.12], [.80 + .16 * F, 0, -.52], [.42 + .06 * F, 0, -.90]], { bone: 'root', m: true, nu: 26, nv: 4, rays: 22, col: '#3fd0a8', col2: '#e8ffd8', flutter: .8, rough: .3 });
    if (J) { const l = .34 + .13 * J; c.spike([.24, -.02, .72], [.10, -.04, .80 + l], .085 + .014 * J, { bone: 'root', m: true, col: '#d9743a', col2: '#ffe9c0', bend: [.26, 0, .04], seg: 9, rs: 8, rough: .2 }); for (let i = 0; i < 5 + J; i++) { const a = -.5 + (Math.PI + 1) * i / (4 + J); c.spike([Math.cos(a) * .22, .02 + Math.sin(a) * .15, .80], [Math.cos(a) * .15, .02 + Math.sin(a) * .10, 1.00 + .05 * J], .034, { bone: 'root', col: '#ffe6b8', col2: '#fff8e8', seg: 4, rs: 6 }); } }
    if (P) for (let i = 0; i < 16 + 8 * P; i++) { const u = (i + .5) / (16 + 8 * P), a = i * 2.39996, z = .42 - u * 1.05, up = Math.abs(Math.sin(a)), x = Math.cos(a), r = .48 * g * (1 - Math.pow(Math.abs(z + .08) / 1.05, 2.4)), l = .24 + .09 * P; if (z > .1 && Math.abs(x) < .55) continue; c.spike([x * r * .94, up * r * .94, z], [x * (r + l), up * (r + l), z - .12], .050 + .006 * P, { bone: 'root', col: '#b03a5c', col2: '#ffd9b0', seg: 4, rs: 6, rough: .25 }); }
  },
  animate(c, dt, st) { const { ry, rx, B } = st, w = c.wp || 0; for (let f = 0; f < 7; f++) { if (!B['t' + f + 0] || c.P.back[0] === 't' + f + 0) continue; for (let i = 0; i < 4; i++) { ry(B['t' + f + i], .30 * (.4 + i * .3) * Math.sin(w - (i + 1) * .85 + f * 1.1)); rx(B['t' + f + i], .08 * Math.sin(w * .7 + f)); } } },
};
export default cellule;
