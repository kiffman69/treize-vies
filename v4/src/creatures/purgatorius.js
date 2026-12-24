// Purgatorius — petit mammifère arboricole façon toupaye, −65,9 Ma. Longueur ≈ 1.5 unité (queue comprise). Fourrure rousse, grands yeux, queue en plumeau.
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), cl = x => x < 0 ? 0 : x > 1 ? 1 : x, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export default {
  id: 'purgatorius', skin: 'fur', col: '#94735a', rough: .7, res: 118, k: .045, bump: .6, rim: .7,
  fur: { len: .10, density: 420, droop: .6 },
  anim: { stride: 1.9, bob: .16, gallop: true, crouch: .05, jawOpen: .5, lunge: .3, tailSway: .10, legSway: .10, lift: .34, lean: .04, roll: .02, breath: 5, lookK: .9, stance: .95 },
  fine: { min: [-.13, .25, .20], max: [.13, .52, .56], k: 3 },
  preview: { faceD: .24, faceZ: .10, face: [.62, .12, .78] },
  build(c) {
    c.bone('root', null, [0, .27, -.16]);
    c.tube([[0, .262, -.22, .100, .92], [0, .302, -.07, .116, .90], [0, .288, .09, .102, .92], [0, .285, .19, .082, .96]], { bones: ['spine', 'chest'], at: [0, 2], parent: 'root', seg: 4, fur: .24 });
    c.tube([[0, .285, .17, .080, .98], [0, .325, .245, .068, 1], [0, .350, .30, .066, 1.02]], { bones: ['neck1'], parent: 'chest', seg: 3, fur: .24 });
    c.bone('head', 'neck1', [0, .345, .275]);
    // crâne rond, museau pointu
    c.ell([0, .368, .335], [.077, .070, .088], { bone: 'head', k: .04, fur: .15 });
    c.tube([[0, .358, .375, .050, 1.0], [0, .341, .44, .029, 1.0], [0, .328, .508, .0125, 1.05]], { bone: 'head', k: .035, seg: 3, fur: .06 });
    c.ell([.034, .340, .385], [.036, .030, .046], { bone: 'head', m: true, k: .03, fur: .15 });
    c.ell([.016, .327, .487], [.0095, .009, .018], { bone: 'head', m: true, k: .012, fur: .03, col: '#e6cba4' });
    c.ell([0, .332, .521], [.0088, .0074, .0075], { bone: 'head', k: .004, col: '#3a2420', mat: 'flesh', fur: 0, rough: .2 });
    c.bone('jaw', 'head', [0, .318, .385]); c.tube([[0, .316, .38, .026, 1.1], [0, .309, .44, .017, 1.15], [0, .309, .488, .009, 1.2]], { bone: 'jaw', g: 'jaw', gk: .014, seg: 3, k: .02, fur: .08, col: '#ecd9bb' });
    c.ell([0, .3165, .470], [.016, .0025, .038], { sub: true, k: .003, bone: 'jaw', col: '#7c3a34', mat: 'flesh', fur: 0 });
    // yeux (os dédiés → clignement)
    c.bone('eyeL', 'head', [.056, .386, .372], true); c.eye([.0565, .3855, .3745], .0300, { bone: 'eyeL', iris: '#4a240c', look: [.80, .16, .58] });
    // oreilles arrondies
    c.bone('earL', 'head', [.050, .420, .305], true);
    c.ell([.071, .450, .292], [.037, .046, .0125], { bone: 'earL', m: true, k: .016, fur: .12, rot: [-.12, .62, -.42], col: '#8f5a3a' }); c.ell([.0765, .452, .3035], [.026, .034, .0085], { bone: 'earL', m: true, sub: true, k: .010, fur: 0, rot: [-.12, .62, -.42], col: '#d99a86', mat: 'flesh' });
    for (let i = 0; i < 9; i++) { const a = -.55 + i * .16, s = i % 3; c.spike([.017, .326 + s * .005, .492 - (i % 3) * .008], [.017 + .125 * Math.cos(a), .322 + s * .010 + .075 * Math.sin(a), .492 - .015 - (i % 2) * .03], .0010, { bone: 'head', m: true, col: '#f3e6cf', bend: [0, .012, .022], rs: 4, seg: 4 }); }
    // queue en plumeau
    c.tube([[0, .278, -.27, .046, 1], [0, .285, -.38, .028, 1], [0, .285, -.53, .024, 1], [0, .290, -.69, .023, 1], [0, .305, -.85, .019, 1], [0, .330, -.98, .006, 1]], { bones: ['t0', 't1', 't2', 't3', 't4'], parent: 'root', seg: 3, fur: 1, cols: ['#94735a', '#906d54', '#97745a', '#8a664d', '#6b4d39', '#453226'] });
    const foot = { n: 5, r: .0072, spread: 1.35, claw: .013, clawR: .0032, col: '#c98d78', clawCol: '#54382c' };
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.054, .235, .135, .044], [.074, .140, .085, .027], [.070, .038, .135, .0145], [.074, .011, .180, .010]], gk: .05, k: .022, fur: .11, toes: { ...foot, len: .054, lens: [.72, .98, 1.08, .98, .75] } });
    c.leg({ name: 'H', parent: 'root', pts: [[.062, .240, -.185, .076], [.098, .150, -.080, .046], [.088, .048, -.205, .0165], [.092, .011, -.10, .011]], gk: .06, k: .024, fur: .18, toes: { ...foot, len: .092, spread: .8, lens: [.70, .96, 1.05, .98, .8] } });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3', 't4']; c.neck = ['neck1', 'head'];
  },
  paint(p, n, c, w) {
    if (w.mat) return c; const [x, y, z] = p, ax = Math.abs(x); let o = c;
    if (z < -.30 && w.fur > .4) { const T = cl((-.30 - z) / .62), nz = Math.sin(z * 61 + x * 90) * Math.sin(y * 83 + z * 37) * Math.sin(z * 143 + y * 50); w.fur = (.30 + .70 * Math.sin(Math.PI * Math.pow(T, .75) * .86 + .15)) * (.80 + .42 * nz); return mix(o, [.80, .60, .40], cl(-n[1] * .8) * .5); }
    if (z > -.32 && w.fur > .1) { // ventre crème, dos sombre, joues claires, cerne clair autour de l'œil
      const v = cl((-n[1] + .10) * 1.25) * (y < .345 ? 1 : 0); o = mix(o, [.93, .82, .66], v * .85); o = mix(o, [.44, .28, .18], cl((n[1] - .55) * 2) * cl(1 - ax * 26) * .45);
      if (z > .3) { const d = Math.hypot(ax - .056, y - .384, z - .378); w.fur *= .25 + .75 * cl((d - .030) / .03); o = mix(o, [.97, .87, .72], cl(1.75 - d / .031) * .85); o = mix(o, [.95, .84, .67], cl((.345 - y) * 28) * .9); o = mix(o, [.36, .19, .11], cl((z - .40) * 9) * cl((y - .335) * 30) * .55); }
    }
    return o; },
  animate(c, dt, st) {
    const { B, t, sp, rx, ry, rz, act } = st, A = c.spec.anim, m = c._m ??= { up: 0, hide: 0, idle: 0, bl: 2 }, gr = st.mode === 'ground';
    const h = act('hide'); m.hide = damp(m.hide, h >= 0 && h < .94 ? 1 : 0, 10, dt); m.idle = sp < .25 && m.hide < .1 && act('bite') < 0 && act('hit') < 0 ? m.idle + dt : 0; m.up = damp(m.up, gr && m.idle > .9 && !st.noSit ? 1 : 0, m.idle > 0 ? 5 : 14, dt);
    A.crouch = .05 + .42 * m.hide; const u = m.up, k = m.hide, fast = cl(sp / (c.obj.scale.x * 3.2)), cy = c.cycle * 6.2832;
    // assis, mains jointes, il hume l'air
    if (u > .01) { rx(B.spine, -.62 * u); rx(B.chest, -.38 * u); rx(B.neck1, .42 * u); rx(B.head, .42 * u + .05 * u * Math.sin(t * 9)); for (const s of ['L', 'R']) { const q = s === 'L' ? 1 : -1; rx(B[`F${s}_0`], (.55 + .06 * Math.sin(t * 11 + q)) * u); rx(B[`F${s}_1`], -1.25 * u); rz(B[`F${s}_1`], -q * .35 * u); rx(B[`F${s}_2`], .8 * u); } }
    // queue : portée haute, en S au repos, traîne au galop, enroulée quand il se tapit
    const T = ['t0', 't1', 't2', 't3', 't4'], up = [.34, .42, .16, -.42, -.62]; T.forEach((n, i) => { rx(B[n], (up[i] * (.55 + .65 * u) * (1 - fast * .85) * (1 - k)) + fast * .13 * Math.sin(cy - .8 - i * .7)); ry(B[n], k * (.52 - i * .02)); if (u) ry(B[n], u * .10 * Math.sin(t * 1.7 - i * .8)); });
    // oreilles, clignement, museau qui frémit
    const e = .5 * k + .35 * fast; for (const s of ['L', 'R']) { const q = s === 'L' ? 1 : -1; rx(B['ear' + s], -e + .10 * Math.max(0, Math.sin(t * 1.3 + q * 1.7)) ** 8); rz(B['ear' + s], -q * (.55 * k + .1 * Math.max(0, Math.sin(t * .9 + q)) ** 10)); }
    m.bl -= dt; if (m.bl < -.13) m.bl = 1.4 + Math.random() * 3; const bl = m.bl < 0 ? Math.max(.08, Math.abs(m.bl / .065 + 1)) : 1; B.eyeL.scale.y = B.eyeR.scale.y = Math.min(bl, 1 - .35 * k); if (k > .01) { rx(B.neck1, .30 * k); rx(B.head, -.16 * k); } rz(B.head, .02 * Math.sin(t * 13) * (1 - fast));
  }
};
