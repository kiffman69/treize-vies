// Purgatorius — petit mammifère arboricole façon toupaye, −65,9 Ma. Longueur ≈ 1.5 unité (queue comprise). Fourrure rousse, grands yeux, queue en plumeau.
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), cl = x => x < 0 ? 0 : x > 1 ? 1 : x, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export default {
  id: 'purgatorius', skin: 'fur', col: '#8a745e', rough: .7, res: 118, k: .045, bump: .6, rim: .7,
  fur: { len: .10, density: 420, droop: .6 },
  anim: { stride: 1.9, bob: .16, gallop: true, crouch: .05, jawOpen: .5, lunge: .3, tailSway: .10, legSway: .10, lift: .34, lean: .04, roll: .02, breath: 5, lookK: .9, stance: .95 },
  fine: { min: [-.21, .22, .20], max: [.21, .66, .62], k: 3 },
  preview: { faceD: .24, faceZ: .10, face: [.62, .12, .78] },
  traits: { muscles: { nom: 'Pattes de sauteur', effet: 'Tu cours et bondis plus vite' }, machoire: { nom: 'Grandes incisives', effet: 'Tu attrapes de plus loin' }, peau: { nom: 'Fourrure d’hiver', effet: 'Une blessure de plus avant de mourir' }, sens: { nom: 'Yeux et oreilles géants', effet: 'Tu repères tes proies' }, camouflage: { nom: 'Rayures de tamia', effet: 'Les chasseurs te voient de moins loin' }, metabo: { nom: 'Queue pleine de réserves', effet: 'Chaque repas te fait grossir davantage' } },
  variante(m) { const o = {}; if (m.peau) o.fur = { len: .125 + .025 * m.peau, density: 380, droop: .72 };
    // tamia : bandes sombres et crème le long du dos, du nez à la croupe
    if (m.camouflage) o.glsl = `if(mid==0.){ float ax=abs(P.x)*1.52+(texture(uN3,P*7.).r-.5)*.012, zz=P.z*1.52, up=smoothstep(-.05,.35,vRestN.y)*smoothstep(-.40,-.28,zz)*smoothstep(.44,.36,zz); float n=smoothstep(.013,.006,abs(ax))+smoothstep(.010,.004,abs(ax-.037))+smoothstep(.010,.004,abs(ax-.070)); float b=smoothstep(.0095,.004,abs(ax-.053)); base=mix(base,vec3(.018,.012,.009),clamp(n,0.,1.)*up*${(.80 + .08 * m.camouflage).toFixed(2)}); base=mix(base,vec3(.86,.74,.52),b*up*.92); float q=sin(zz*44.+(texture(uN3,P*5.).r-.5)*3.); base=mix(base,base*vec3(.14,.12,.11),smoothstep(.1,.5,q)*smoothstep(-.36,-.44,zz)*.9); }`; return o; },
  build(c) {
    const m = c.mut, M = m.muscles || 0, D = m.machoire || 0, A = m.peau || 0, Y = m.sens || 0, G = m.metabo || 0, hr = M ? .030 + .024 * M : 0, hd = D ? 1.05 + .06 * D : 1, HP = [0, .345, .275], kq = G ? 1.35 + .45 * G : 1;
    c.bone('root', null, [0, .27, -.16]);
    c.tube([[0, .262 + hr, -.22, .100 * (1 + .05 * M), .92], [0, .302 + hr * .6, -.07, .116 * (1 + .04 * G), .90], [0, .288, .09, .102, .92], [0, .285, .19, .082, .96]], { bones: ['spine', 'chest'], at: [0, 2], parent: 'root', seg: 4, fur: .24 });
    c.tube([[0, .285, .17, .080, .98], [0, .325, .245, .068, 1], [0, .350, .30, .066, 1.02]], { bones: ['neck1'], parent: 'chest', seg: 3, fur: .24 });
    c.bone('head', 'neck1', [0, .345, .275]);
    // crâne rond, museau pointu (agrandi autour de la nuque par le bonus mâchoire)
    const H = p => [HP[0] + (p[0] - HP[0]) * hd, HP[1] + (p[1] - HP[1]) * hd, HP[2] + (p[2] - HP[2]) * hd, ...p.slice(3).map((v, i) => i ? v : v * hd)], S = r => r.map(v => v * hd);
    c.ell(H([0, .368, .335]), S([.077, .070, .088]), { bone: 'head', k: .04, fur: .15 });
    c.tube([[0, .358, .375, .050, 1.0], [0, .341, .44, .029 + .004 * D, 1.0], [0, .328, .508, .0125 + .003 * D, 1.05]].map(H), { bone: 'head', k: .035, seg: 3, fur: .06 });
    c.ell(H([.034 + .008 * D, .340, .385]), S([.036 + .006 * D, .030 + .004 * D, .046]), { bone: 'head', m: true, k: .03, fur: .15 });
    c.ell(H([.016, .327, .487]), S([.0095, .009, .018]), { bone: 'head', m: true, k: .012, fur: .075, col: '#e6cba4' });
    c.ell(H([0, .332, .521 + .003 * D]), S([.0092, .0078, .0078]), { bone: 'head', k: .004, col: '#2e1b18', fur: 0, rough: .22, det: .15 });
    c.bone('jaw', 'head', H([0, .318, .385])); c.tube([[0, .316, .38, .026, 1.1], [0, .309, .44, .017 + .004 * D, 1.15], [0, .309, .488, .009 + .003 * D, 1.2]].map(H), { bone: 'jaw', g: 'jaw', gk: .014, seg: 3, k: .02, fur: .08, col: '#ecd9bb' });
    c.ell(H([0, .3165, .470]), S([.022, .0032, .046]), { sub: true, k: .003, bone: 'jaw', col: '#6b322c', fur: 0, det: .15, rough: .4 });
    { const L = .013 + .017 * D, R = .0036 + .0014 * D, col = D ? '#f0b45a' : '#efe6cf'; c.spike(H([.0052, .321, .511]), H([.0055, .321 - L, .513 + .003 * D]), R, { bone: 'head', m: true, col, bend: [0, 0, .004 + .003 * D], prof: t => 1 - .55 * t * t }); c.spike(H([.0045, .310, .492]), H([.0045, .310 + L * .6, .503]), R * .85, { bone: 'jaw', m: true, col, bend: [0, 0, .003], prof: t => 1 - .55 * t * t }); }
    // yeux (os dédiés → clignement)
    const ey = 1 + (Y ? .18 + .09 * Y : 0), er = 1 + (Y ? .30 + .28 * Y : 0); c.bone('eyeL', 'head', H([.056, .386, .372]), true); c.eye(H([.0565 + .003 * Y, .3855 + .004 * Y, .3745]), .0300 * hd * ey, { bone: 'eyeL', iris: Y ? '#c8791e' : '#3a1c0b', look: [.80, .16, .58] });
    // oreilles arrondies
    c.bone('earL', 'head', H([.050, .420, .305]), true); const oc = H([.071 + .012 * (er - 1), .450 + .036 * (er - 1), .292]), oi = H([.0765 + .012 * (er - 1), .452 + .036 * (er - 1), .3035]);
    c.ell(oc, [.037 * er, .046 * er, .0125], { bone: 'earL', m: true, k: .016, fur: .10, rot: [-.12, .62, -.42], col: '#8f5a3a' }); c.ell(oi, [.027 * er, .035 * er, .0085], { bone: 'earL', m: true, sub: true, k: .010, fur: 0, rot: [-.12, .62, -.42], col: '#c98a78', rough: .6, det: .2 });
    for (let i = 0; i < 9; i++) { const a = -.55 + i * .16, s = i % 3, l = 1 + .25 * Y; c.spike(H([.017, .326 + s * .005, .492 - (i % 3) * .008]), H([.017 + .125 * Math.cos(a) * l, .322 + s * .010 + .075 * Math.sin(a) * l, .492 - .015 - (i % 2) * .03]), .0009, { bone: 'head', m: true, col: '#f3e6cf', bend: [0, .012, .022], rs: 4, seg: 4 }); }
    // queue en plumeau
    if (A) c.tube([[0, .29, .20, .092 + .008 * A, 1], [0, .33, .262, .084 + .008 * A, 1.04]], { bone: 'neck1', seg: 2, k: .05, fur: 1, col: '#c9ab86' });
    c.tube([[0, .278 + hr, -.27, .046 * (1 + .18 * G), 1], [0, .285 + hr, -.38, .028 * kq, 1], [0, .285 + hr, -.53, .024 * kq, 1], [0, .290 + hr, -.69, .023 * kq * .92, 1], [0, .305 + hr, -.85, .019 * kq * .85, 1], [0, .330 + hr, -.98, .006 * kq, 1]], { bones: ['t0', 't1', 't2', 't3', 't4'], parent: 'root', seg: 3, fur: 1, cols: ['#8a745e', '#85694f', '#8b6e55', '#7c604a', '#5c4637', '#382b22'] });
    const foot = { n: 5, r: .0072, spread: 1.35, claw: .013, clawR: .0032, col: '#c98d78', clawCol: '#54382c' };
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.054, .235, .135, .044], [.074, .140, .085, .027], [.070, .038, .135, .0145], [.074, .011, .180, .010]], gk: .05, k: .022, fur: .11, toes: { ...foot, len: .054, lens: [.72, .98, 1.08, .98, .75] } });
    c.leg({ name: 'H', parent: 'root', pts: [[.062, .240 + hr, -.185, .076 * (1 + .10 * M)], [.098 + .008 * M, .150 + hr * .9, -.080 + .018 * M, .046 * (1 + .14 * M)], [.090 + .004 * M, .048 + hr * .25, -.205 - .022 * M, .0165 + .0015 * M], [.092 + .004 * M, .011, -.10 + .012 * M, .011]], gk: .06, k: .024, fur: .18, toes: { ...foot, len: .092 * (1 + (M ? .15 + .22 * M : 0)), spread: .8, lens: [.70, .96, 1.05, .98, .8] } });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3', 't4']; c.neck = ['neck1', 'head'];
  },
  paint(p, n, c, w) {
    if (w.mat || (w.fur < .02 && w.det < .4)) return c; const [x, y, z] = p, H_ = this.mut?.peau || 0, Q_ = this.mut?.metabo || 0, ax = Math.abs(x); let o = c;
    if (z < -.30 && w.fur > .4) { const T = cl((-.30 - z) / .62), nz = Math.sin(z * 61 + x * 90) * Math.sin(y * 83 + z * 37) * Math.sin(z * 143 + y * 50); w.fur = (.34 + .66 * Math.sin(Math.PI * Math.pow(T, .75) * .86 + .15)) * (.92 + .10 * nz); o = mix(o, [.80, .60, .40], cl(-n[1] * .8) * .5); if (Q_) o = mix(o, T > .86 ? [.95, .88, .76] : [.30, .17, .10], cl((T - .55) * 5) * .8); return o; }
    if (z > -.32 && w.fur > .1) { // ventre crème, dos sombre, joues claires, cerne clair autour de l'œil
      const v = cl((-n[1] + .10) * 1.25) * (y < .345 ? 1 : 0); o = mix(o, [.93, .82, .66], v * .85); o = mix(o, [.30, .22, .16], cl((n[1] - .35) * 1.8) * cl(1 - ax * 14) * .6);
      if (z > .3) { const d = Math.hypot(ax - .056, y - .384, z - .378); w.fur *= .25 + .75 * cl((d - .030) / .03); o = mix(o, [.97, .87, .72], cl(1.75 - d / .031) * .85); o = mix(o, [.95, .84, .67], cl((.345 - y) * 28) * .9); o = mix(o, [.36, .19, .11], cl((z - .40) * 9) * cl((y - .335) * 30) * .55); }
    }
    if (H_ && w.fur > .08) { o = mix(o, [.80, .74, .66], (.22 + .08 * H_) * cl(n[1] + .6)); if (z < .27 && z > .08) o = mix(o, [.93, .85, .72], .45); }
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
