// Purgatorius — cousin des tout premiers primates, −65,9 Ma. Petit grimpeur : corps long et bas, museau pointu, longue queue fine à poil ras, mains qui agrippent. Longueur ≈ 1,75 unité, queue comprise.
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), cl = x => x < 0 ? 0 : x > 1 ? 1 : x, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export default {
  id: 'purgatorius', skin: 'fur', col: '#8b8071', rough: .74, res: 96, k: .042, bump: .6, rim: .6,
  fur: { len: .070, density: 440, droop: .70 },
  anim: { stride: 1.75, bob: .09, gallop: true, crouch: .12, jawOpen: .55, lunge: .3, tailSway: .13, legSway: .12, lift: .30, lean: .02, roll: .035, breath: 5, lookK: .9, stance: 1.08 },
  fine: { min: [-.19, .15, .24], max: [.19, .54, .72], k: 2.4 },
  preview: { faceD: .24, faceZ: .10, face: [.62, .12, .78] },
  traits: { muscles: { nom: 'Pattes de sauteur', effet: 'Tu cours et bondis plus vite' }, machoire: { nom: 'Canines en aiguille', effet: 'Tu attrapes de plus loin' }, peau: { nom: 'Fourrure d’hiver', effet: 'Une blessure de plus avant de mourir' }, sens: { nom: 'Yeux de nuit géants', effet: 'Tu repères tes proies' }, camouflage: { nom: 'Robe d’écorce', effet: 'Les chasseurs te voient de moins loin' }, metabo: { nom: 'Queue pleine de réserves', effet: 'Chaque repas te fait grossir davantage' } },
  variante(m) { const o = {}; if (m.peau) o.fur = { len: .085 + .022 * m.peau, density: 400, droop: .75 };
    // robe d'écorce : plaques de lichen gris et taches sombres sans ordre, comme un tronc brûlé
    if (m.camouflage) o.glsl = `if(mid==0.){ vec3 q=vRest*uExt; float n1=texture(uN3,q*vec3(2.1,2.1,1.5)+.17).r, n2=texture(uN3,q*vec3(4.8,4.8,3.4)+.6).r, h=n1*.68+n2*.32, up=smoothstep(-.35,.25,vRestN.y); float cl_=smoothstep(.535,.575,h), so=smoothstep(.475,.435,h); base=mix(base,vec3(.40,.415,.36),cl_*up*${(.78 + .07 * m.camouflage).toFixed(2)}); base=mix(base,vec3(.020,.018,.016),so*up*${(.80 + .06 * m.camouflage).toFixed(2)}); float r=smoothstep(.012,.0,abs(h-.555))*up; base=mix(base,vec3(.16,.17,.12),r*.7); }`; return o; },
  build(c) {
    const m = c.mut, M = m.muscles || 0, D = m.machoire || 0, A = m.peau || 0, Y = m.sens || 0, G = m.metabo || 0, hr = M ? .026 + .020 * M : 0, hd = D ? 1.04 + .05 * D : 1, HP = [0, .292, .345], kq = G ? .034 + .020 * G : 0;
    c.bone('root', null, [0, .215, -.17]);
    // tronc long et fin, porté bas
    c.tube([[0, .205 + hr, -.27, .076 * (1 + .06 * M), .94], [0, .238 + hr * .7, -.12, .088 * (1 + .05 * G), .94], [0, .240, .05, .083 * (1 + .04 * G), .92], [0, .236, .17, .072, .96], [0, .240, .235, .062, .98]], { bones: ['spine', 'chest'], at: [0, 2], parent: 'root', seg: 3, fur: .30 });
    c.tube([[0, .240, .215, .062, .98], [0, .268, .295, .052, 1], [0, .290, .350, .050, 1.02]], { bones: ['neck1'], parent: 'chest', seg: 3, fur: .30 });
    c.bone('head', 'neck1', HP);
    // tête allongée : crâne bas, long museau pointu
    const H = p => [HP[0] + (p[0] - HP[0]) * hd, HP[1] + (p[1] - HP[1]) * hd, HP[2] + (p[2] - HP[2]) * hd, ...p.slice(3).map((v, i) => i ? v : v * hd)], K = r => r.map(v => v * hd);
    c.ell(H([0, .310, .392]), K([.061, .056, .076]), { bone: 'head', k: .035, fur: .16 });
    c.tube([[0, .302, .428, .044, 1.0], [0, .288, .488, .0280 + .003 * D, 1.0], [0, .275, .545, .0170 + .002 * D, 1.0], [0, .268, .584, .0095, 1.05]].map(H), { bone: 'head', k: .030, seg: 3, fur: .11 });
    c.ell(H([.026 + .006 * D, .284, .432]), K([.027 + .005 * D, .024 + .003 * D, .046]), { bone: 'head', m: true, k: .025, fur: .15 });
    c.ell(H([.0105, .269, .562]), K([.0070, .0066, .018]), { bone: 'head', m: true, k: .010, fur: .10, col: '#a5947b' });
    c.spike(H([0, .2690, .5835]), H([0, .2715, .6040]), .0105 * hd, { bone: 'head', col: '#2b1f1e', rough: .2, seg: 6, rs: 9, prof: t => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) * (1 - .12 * t) });
    c.bone('jaw', 'head', H([0, .262, .425])); c.tube([[0, .259, .425, .023, 1.1], [0, .253, .488, .0145 + .003 * D, 1.15], [0, .2535, .552, .0070 + .002 * D, 1.2]].map(H), { bone: 'jaw', g: 'jaw', gk: .012, seg: 3, k: .018, fur: .10, col: '#b3a58c' });
    c.ell(H([0, .2620, .515]), K([.017, .0026, .056]), { sub: true, k: .003, bone: 'jaw', col: '#6b322c', fur: 0, det: .15, rough: .4 });
    // canines fines, en retrait du nez (pas d'incisives de rongeur)
    { const L = D ? .020 + .013 * D : .0085, R = D ? .0036 + .0010 * D : .0022, col = '#ece5d2'; c.spike(H([.0135, .2620, .538]), H([.0150, .2620 - L, .544]), R, { bone: 'head', m: true, col, bend: [.001, 0, .003 + .002 * D] }); c.spike(H([.0100, .2550, .548]), H([.0110, .2550 + L * .6, .554]), R * .85, { bone: 'jaw', m: true, col }); }
    // yeux : grands, un peu tournés vers l'avant (os dédiés → clignement)
    const ey = 1 + (Y ? .24 + .13 * Y : 0), er = 1 + (Y ? .22 + .18 * Y : 0); c.bone('eyeL', 'head', H([.043, .317, .430]), true); c.eye(H([.0445 + .003 * Y, .3200 + .004 * Y, .4300]), .0225 * hd * ey, { bone: 'eyeL', iris: Y ? '#c98a24' : '#2c1a10', look: [.74, .20, .64] });
    // petites oreilles fines, plaquées sur les côtés
    c.bone('earL', 'head', H([.044, .330, .352]), true); const oc = H([.062 + .010 * (er - 1), .343 + .024 * (er - 1), .338]), oi = H([.0665 + .011 * (er - 1), .3435 + .024 * (er - 1), .3465]);
    c.ell(oc, [.0200 * er, .0300 * er, .0115], { bone: 'earL', m: true, k: .010, fur: 0, rot: [-.30, .95, -.72], col: '#6d574e', rough: .65 }); c.ell(oi, [.0125 * er, .0205 * er, .0050], { bone: 'earL', m: true, k: .004, fur: 0, rot: [-.30, .95, -.72], col: '#a07c70', rough: .6, det: .2 });
    for (let i = 0; i < 8; i++) { const a = -.5 + i * .16, s = i % 3, l = 1 + .25 * Y; c.spike(H([.012, .270 + s * .004, .556 - (i % 3) * .010]), H([.012 + .100 * Math.cos(a) * l, .267 + s * .008 + .060 * Math.sin(a) * l, .530 - (i % 2) * .03]), .0007, { bone: 'head', m: true, col: '#d8cdb8', bend: [0, .010, .022], rs: 3, seg: 4 }); }
    if (A) c.tube([[0, .238, .205, .074 + .010 * A, 1], [0, .272, .300, .062 + .010 * A, 1.04]], { bone: 'neck1', seg: 2, k: .05, fur: 1, col: '#a39a8a' });
    // longue queue fine, à poil ras ; les réserves gonflent sa première moitié (comme chez certains lémuriens)
    const q = (y, z, r, g) => [0, y + hr * Math.max(0, 1 + (z + .30) * 2), z, r + kq * g, 1];
    c.tube([q(.208, -.31, .040, .55), q(.200, -.42, .0215, 1), q(.194, -.57, .0165, .98), q(.192, -.74, .0140, .62), q(.198, -.91, .0118, .24), q(.212, -1.06, .0082, .06)], { bones: ['t0', 't1', 't2', 't3', 't4'], parent: 'root', seg: 3, fur: .30, cols: ['#8b8071', '#7d7264', '#6f6457', '#61574c', '#524942', '#433b36'] });
    // mains et pieds longs, pouce écarté : ils agrippent
    const doigts = (os, [x, y, z], a0, l, e, r) => l.forEach((L, i) => { const a = a0 + (i / 4 - .5) * e, X = x + Math.sin(a) * L, Z = z + Math.cos(a) * L; c.spike([x + Math.sin(a) * .008, y, z + Math.cos(a) * .008], [X, .0055, Z], r, { bone: os, m: true, mat: 'skin', col: '#a5877b', rough: .6, bend: [0, .012, 0], seg: 4, rs: 6, prof: t => 1.05 - .30 * t + .18 * Math.max(0, t - .7) * 3 * (1 - t) * 3 }); c.spike([X, .007, Z], [X + Math.sin(a) * .013, .001, Z + Math.cos(a) * .013], .0034, { bone: os, m: true, col: '#3b2d27', seg: 2, rs: 5, bend: [0, .003, 0] }); });
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.048, .205, .170, .035], [.092, .128, .118, .0215], [.092, .034, .178, .0125], [.097, .011, .222, .0088]], gk: .045, k: .020, fur: .14 }); doigts('FL_2', [.094, .016, .200], .11, [.052, .070, .076, .070, .058], 2.05, .0082);
    c.leg({ name: 'H', parent: 'root', pts: [[.056, .190 + hr, -.215, .057 * (1 + .14 * M)], [.116 + .008 * M, .130 + hr * .9, -.125 + .016 * M, .034 * (1 + .16 * M)], [.106 + .004 * M, .042 + hr * .25, -.245 - .020 * M, .0140 + .0015 * M], [.110 + .004 * M, .011, -.165 + .012 * M, .0098]], gk: .055, k: .022, fur: .20 }); { const kM = 1 + (M ? .15 + .20 * M : 0); doigts('HL_2', [.108 + .004 * M, .015, -.190 + .006 * M], .05, [.062, .090, .098, .092, .076].map(l => l * kM), 1.65, .0088); }
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3', 't4']; c.neck = ['neck1', 'head'];
  },
  paint(p, n, c, w) {
    if (w.mat || (w.fur < .02 && w.det < .4)) return c; const [x, y, z] = p, H_ = this.mut?.peau || 0, Q_ = this.mut?.metabo || 0, ax = Math.abs(x); let o = c;
    if (z < -.36 && w.fur > .1) { o = mix(o, [.60, .55, .47], cl(-n[1] * .9) * .45); if (Q_) o = mix(o, [.52, .46, .38], cl((z + .80) * 4) * .5); return o; } // queue
    if (w.fur > .1) { // ventre gris clair, échine sombre, gorge pâle
      const v = cl((-n[1] + .02) * 1.3); o = mix(o, [.72, .67, .58], v * .8); o = mix(o, [.23, .20, .175], cl((n[1] - .30) * 1.7) * cl(1 - ax * 13) * .55);
      if (z > .34) { const d = Math.hypot(ax - .043, y - .316, z - .432); w.fur *= .52 + .48 * cl((d - .022) / .03); o = mix(o, [.17, .14, .125], cl(1.9 - d / .024) * .85); o = mix(o, [.76, .71, .62], cl((.283 - y) * 34) * .85); o = mix(o, [.60, .55, .47], cl((z - .47) * 9) * cl(1 - ax * 70) * cl(n[1]) * .7); }
    }
    if (H_ && w.fur > .08) { o = mix(o, [.74, .72, .68], (.24 + .08 * H_) * cl(n[1] + .6)); if (z < .31 && z > .15) o = mix(o, [.80, .77, .70], .4); }
    return o; },
  animate(c, dt, st) {
    const { B, t, sp, rx, ry, rz, act } = st, A = c.spec.anim, m = c._m ??= { up: 0, hide: 0, idle: 0, bl: 2 }, gr = st.mode === 'ground';
    const h = act('hide'); m.hide = damp(m.hide, h >= 0 && h < .94 ? 1 : 0, 10, dt); m.idle = sp < .25 && m.hide < .1 && act('bite') < 0 && act('hit') < 0 ? m.idle + dt : 0; m.up = damp(m.up, gr && m.idle > .9 && !st.noSit ? 1 : 0, m.idle > 0 ? 4 : 14, dt);
    A.crouch = .12 + .38 * m.hide; const u = m.up, k = m.hide, fast = cl(sp / (c.obj.scale.x * 3.2)), cy = c.cycle * 6.2832;
    // à l'arrêt : il reste à quatre pattes, tend le cou, flaire, une main levée prête à saisir
    if (u > .01) { rx(B.chest, -.16 * u); rx(B.neck1, (-.20 + .05 * Math.sin(t * 1.9)) * u); rx(B.head, (.22 + .05 * Math.sin(t * 7)) * u); ry(B.neck1, .30 * Math.sin(t * .8) * u); const g = Math.sin(t * .45) > 0 ? 'L' : 'R', a = u * cl(Math.abs(Math.sin(t * .45)) * 3 - .6); rx(B[`F${g}_0`], -.55 * a); rx(B[`F${g}_1`], -.50 * a); rx(B[`F${g}_2`], .85 * a); }
    // queue : longue courbe basse, relevée au bout, contrepoids au galop, enroulée quand il se tapit
    const T = ['t0', 't1', 't2', 't3', 't4'], up = [-.10, .10, .20, .24, .22]; T.forEach((n, i) => { rx(B[n], up[i] * (.6 + .5 * u) * (1 - fast * .55) * (1 - k) + fast * .11 * Math.sin(cy - .8 - i * .7)); ry(B[n], k * (.52 - i * .02) + (1 - k) * .10 * Math.sin(t * 1.1 - i * .9)); });
    // oreilles, clignement, museau qui flaire
    const e = .35 * k + .25 * fast; for (const s of ['L', 'R']) { const q = s === 'L' ? 1 : -1; rx(B['ear' + s], -e + .12 * Math.max(0, Math.sin(t * 1.3 + q * 1.7)) ** 8); rz(B['ear' + s], -q * (.35 * k + .1 * Math.max(0, Math.sin(t * .9 + q)) ** 10)); }
    m.bl -= dt; if (m.bl < -.13) m.bl = 1.4 + Math.random() * 3; const bl = m.bl < 0 ? Math.max(.08, Math.abs(m.bl / .065 + 1)) : 1; B.eyeL.scale.y = B.eyeR.scale.y = Math.min(bl, 1 - .35 * k); if (k > .01) { rx(B.neck1, .30 * k); rx(B.head, -.16 * k); } rz(B.head, .02 * Math.sin(t * 13) * (1 - fast));
  }
};
