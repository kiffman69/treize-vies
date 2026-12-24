// Ekembo (ex-Proconsul de Rusinga, −18 Ma) : grand singe sans queue qui marche à plat sur les paumes, au-dessus des branches. Longueur nez-croupe ≈ 1 unité.
// Faune de la même île (formation Hiwegi) : Calumma (caméléon), Paraphiomys (rongeur), Dorcatherium (chevrotain aquatique), Kichechia (petit carnivore), Anasinopa (hyénodonte).
import * as THREE from '../../vendor/three.module.js';
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
const QX = new THREE.Quaternion(), AX = new THREE.Vector3(1, 0, 0), pre = (b, a) => b && b.quaternion.premultiply(QX.setFromAxisAngle(AX, a));
const F = 'ekembo', PEAU = { fur: 0, det: .4, rough: .55 };

export const ekembo = {
  id: 'ekembo', file: F, skin: 'fur', col: '#6f5a43', rough: .72, res: 112, k: .045, bump: .55, rim: .75,
  fur: { len: .027, density: 360, droop: .78 },
  anim: { stride: 1.55, bob: .05, lift: .20, crouch: .06, stance: 1.05, jawOpen: .42, lunge: .22, lungeZ: .05, lookK: .9, gallop: true, lean: .03, roll: .035, breath: 2.2, dieRoll: 1.35, dieSink: .4 },
  fine: [{ min: [-.13, .54, .32], max: [.13, .86, .60], k: 2.9 }, { min: [-.21, -.01, -.40], max: [.21, .070, .36], k: 1.6 }],
  preview: { faceD: .24, faceZ: .06, face: [.55, .10, .9] },
  comb: (p, n) => p[1] < .34 && Math.abs(p[0]) > .05 ? [0, -1, -.25] : p[2] > .30 && p[1] > .6 ? [p[0] * 3, .1, -1] : [0, -.32, -1],
  traits: { muscles: { nom: 'Longs bras de grimpeur', effet: 'Tu cours et bondis plus vite' }, machoire: { nom: 'Grandes canines', effet: 'Tu attrapes de plus loin' }, peau: { nom: 'Crinière épaisse', effet: 'Une blessure de plus avant de mourir' }, sens: { nom: 'Très grands yeux', effet: 'Tu repères fruits et proies' }, camouflage: { nom: 'Pelage moucheté', effet: 'Les chasseurs te voient de moins loin' }, metabo: { nom: 'Ventre et joues pleines', effet: 'Chaque repas te fait grossir davantage' } },
  variante(m) { const o = {}; if (m.peau) o.fur = { len: .036 + .007 * m.peau, density: 320, droop: .80 };
    // taches claires sur fond sombre : de la lumière qui passe entre les feuilles
    if (m.camouflage) o.glsl = `if(mid==0.){ vec3 q=P*13.+(texture(uN3,P*2.3).rgb-.5)*.35; vec3 i0=floor(q); float d=9.; for(int k=0;k<8;k++){ vec3 g=i0+vec3(float(k&1),float((k>>1)&1),float((k>>2)&1)); vec3 h=fract(sin(vec3(dot(g,vec3(127.1,311.7,74.7)),dot(g,vec3(269.5,183.3,246.1)),dot(g,vec3(113.5,271.9,124.6))))*43758.5453); d=min(d,length(q-g-(h-.5)*.45)); } float up=smoothstep(-.35,.25,vRestN.y)*smoothstep(.32,.24,P.z); base*=mix(1.,.46,up*${(.72 + .06 * m.camouflage).toFixed(2)}); base=mix(base,vec3(.62,.49,.29),smoothstep(.33,.24,d)*up*.85); }`; return o; },
  build(c) {
    const m = c.mut, M = m.muscles || 0, D = m.machoire || 0, A = m.peau || 0, Y = m.sens || 0, G = m.metabo || 0, hb = M ? .018 + .016 * M : 0, br = 1 + (M ? .14 + .08 * M : 0), ve = G ? .34 + .20 * G : 0, NU = '#4a3a32', FA = '#735948', SO = '#4c3a30';
    c.bone('root', null, [0, .475, -.27]);
    // tronc long et souple, croupe ronde sans queue
    c.tube([[0, .470, -.345, .070, 1.04], [0, .490, -.22, .084, .98], [0, .482, -.03, .086 * (1 + .2 * ve), .94], [0, .500 + hb, .13, .097 * (1 + .05 * M), .88], [0, .525 + hb, .235, .066, .98]], { bones: ['spine', 'chest'], at: [1, 2], parent: 'root', seg: 4, k: .05 });
    c.ell([0, .445 - .035 * ve, -.05], [.074 * (1 + ve * .7), .062 * (1 + ve * .95), .140], { bone: 'spine', k: .06, fur: .6, col: '#9c8465' });
    c.ell([.046, .492, -.310], [.050 * (1 + .3 * ve), .058, .058], { bone: 'root', m: true, k: .05 }); c.ell([.024, .432, -.385], [.021, .023, .012], { bone: 'root', m: true, k: .02, col: '#6d5348', ...PEAU }); // fesses
    c.ell([.070, .525 + hb, .115], [.036 * br, .078, .062], { bone: 'chest', m: true, k: .05, rot: [.25, 0, .25] }); // omoplates
    c.tube([[0, .535 + hb, .20, .068, 1], [0, .600 + hb * .8, .285, .052, 1], [0, .650 + hb * .7, .345, .048, 1.02]], { bones: ['neck1'], parent: 'chest', seg: 3, k: .04 });
    if (A) { c.ell([0, .600 + hb, .215], [.104 + .014 * A, .100 + .012 * A, .092], { bone: 'chest', k: .06, fur: 2.0, col: '#8f7a5e' }); c.ell([0, .640 + hb * .7, .300], [.078 + .010 * A, .078 + .008 * A, .050], { bone: 'neck1', k: .06, fur: 1.9, col: '#9a8262' }); }
    // tête : crâne rond et lisse, pas de bourrelet au-dessus des yeux, museau court mais avancé
    const Hy = .046 + hb * .7, H = (x, y, z) => [x, y + Hy, z], hd = 1 + .07 * D; c.bone('head', 'neck1', H(0, .605, .345));
    c.ell(H(0, .655, .378), [.067, .064, .076], { bone: 'head', k: .03, fur: .55 });
    c.ell(H(0, .630, .428), [.054, .052, .034], { bone: 'head', k: .025, col: FA, ...PEAU });
    c.ell(H(.027, .6665, .4470), [.030, .0085, .012], { bone: 'head', m: true, k: .014, col: SO, ...PEAU, rot: [.1, .28, -.05] });
    c.ell(H(.043, .622, .434), [.019, .016, .020], { bone: 'head', m: true, k: .02, col: FA, ...PEAU });
    c.tube([[...H(0, .598, .440), .037 * hd, 1.10], [...H(0, .588, .474 + .006 * D), .029 * hd, 1.16], [...H(0, .585, .494 + .011 * D), .021 * hd, 1.32]], { bone: 'head', seg: 3, k: .022, col: FA, ...PEAU });
    c.tube([[...H(0, .652, .462), .0085, 1], [...H(0, .628, .482), .0088, 1.1], [...H(0, .612, .498 + .008 * D), .0098, 1.45]], { bone: 'head', seg: 2, k: .013, col: SO, ...PEAU }); // nez long et étroit
    c.ell(H(.0078, .6085, .5068 + .008 * D), [.0040, .0032, .0060], { sub: true, m: true, bone: 'head', k: .003, col: '#160d09', ...PEAU });
    const ey = 1 + (Y ? .30 + .16 * Y : 0), ex = .0265 + .0036 * Y, ez = .4600 - .0005 * Y, eyY = .6470 + .001 * Y; c.ell(H(ex, eyY, ez + .008), [.0158 * ey, .0100 * ey, .0135 * ey], { sub: true, m: true, bone: 'head', k: .005, col: Y ? '#dcc09a' : SO, ...PEAU });
    const eR = .0138 * ey, eP = H(ex, eyY, .4625 - eR); c.eye(eP, eR, { bone: 'head', iris: Y ? '#c9781a' : '#5a3114', look: [.14, -.02, 1] });
    for (const sx of [1, -1]) { c.bone(sx > 0 ? 'lidL' : 'lidR', 'head', [eP[0] * sx, eP[1], eP[2]]); c.part(new THREE.SphereGeometry(eR * 1.07, 18, 8, 0, 6.2832, 0, 1.12).rotateX(.22).translate(eP[0] * sx, eP[1], eP[2]), { bone: sx > 0 ? 'lidL' : 'lidR', col: Y ? '#c9a47c' : '#7a5d4b', mat: 'skin', rough: .55, det: .2 }); c.part(new THREE.SphereGeometry(eR * 1.05, 18, 8, 0, 6.2832, 2.10, 1.04).rotateX(.05).translate(eP[0] * sx, eP[1], eP[2]), { bone: 'head', col: '#7a5d4b', mat: 'skin', rough: .55, det: .2 }); }
    c.ell(H(.069 + .004 * Y, .645, .380), [.0080, .0250 * (1 + .30 * Y), .0185 * (1 + .24 * Y)], { bone: 'head', m: true, k: .009, col: FA, ...PEAU, rot: [0, -.62, -.14] }); c.ell(H(.0755 + .005 * Y, .645, .387), [.0045, .0160 * (1 + .30 * Y), .0110 * (1 + .24 * Y)], { sub: true, m: true, bone: 'head', k: .005, col: NU, ...PEAU, rot: [0, -.62, -.14] });
    c.bone('jaw', 'head', H(0, .592, .400));
    c.tube([[...H(.038, .582, .402), .0145], [...H(.031, .563, .440), .0150 * hd], [...H(.014, .558, .478 + .010 * D), .0148 * hd], [...H(0, .558, .486 + .010 * D), .0148 * hd]], { bone: 'jaw', m: true, g: 'jaw', gk: .02, seg: 3, k: .010, col: FA, ...PEAU }); c.ell(H(0, .565, .43), [.034, .014, .042], { bone: 'jaw', g: 'jaw', k: .012, fur: .3, col: '#9a7f62' });
    c.ell(H(0, .5715, .478 + .011 * D), [.044 * hd, .0026, .046], { sub: true, k: .0025, bone: 'jaw', col: '#33160f', fur: 0, det: .1, rough: .5 });
    { const L = D ? .022 + .010 * D : .009, r = D ? .0056 + .0008 * D : .0030, z = .492 + .012 * D; c.spike(H(.0215 * hd, .582, z), H(.0235 * hd, .578 - L, z + .004), r, { bone: 'head', m: true, col: '#f3e8cc', bend: [.002, 0, .004], prof: t => Math.pow(1 - t, .6) + .02 }); if (D) c.spike(H(.0165, .562, z + .005), H(.0175, .562 + L * .6, z + .010), r * .8, { bone: 'jaw', m: true, col: '#f3e8cc' }); }
    if (G) c.ell(H(.050 + .003 * G, .590, .422), [.017 + .008 * G, .023 + .006 * G, .028 + .004 * G], { bone: 'head', m: true, k: .016, col: '#a88a6a', fur: .22, det: .5 }); // abajoues
    // membres : devant et derrière de même longueur, appui sur les paumes
    const n = '#4d3c33', dx = .016 * M, doigts = { n: 4, len: .092, r: .0088, spread: .60, lens: [.90, 1.02, 1, .86], col: n };
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.092, .490 + hb, .130, .050 * br], [.126 + dx, .262 + hb * .55, .062 - .010 * M, .0315 * br], [.116 + dx, .042, .140, .0168 * (1 + .10 * M)], [.120 + dx, .015, .212, .0150]], bulge: [1.18, 1.26 + .06 * M, 1], gk: .055, k: .02, type: 'planti', toes: doigts });
    c.leg({ name: 'H', parent: 'root', pts: [[.076, .485, -.275, .068 * (1 + .06 * M)], [.128, .278, -.135, .0370], [.106, .046, -.262, .0190], [.114, .016, -.160, .0165]], bulge: [1.14, 1.22, 1], gk: .065, k: .022, type: 'planti', toes: { ...doigts, len: .118 } });
    const pf = { bone: 'FL_2', g: 'legFL', m: true, k: .012, col: n, ...PEAU }, ph = { ...pf, bone: 'HL_2', g: 'legHL' };
    c.ell([.118 + dx, .020, .170], [.024, .0120, .040], pf); c.tube([[.102 + dx, .021, .155, .0110], [.074 + dx, .014, .178, .0098], [.062 + dx, .011, .204, .0078]], { ...pf, k: .007, seg: 2 }); // pouce
    c.ell([.106, .023, -.284], [.019, .020, .024], ph); c.ell([.111, .020, -.200], [.027, .0135, .058], ph); c.tube([[.094, .021, -.232, .0135], [.061, .015, -.195, .0118], [.050, .012, -.163, .0098]], { ...ph, k: .009, seg: 2 }); // gros orteil opposable
    c.front = ['chest']; c.back = []; c.neck = ['neck1', 'head'];
  },
  paint(p, n, c, w) {
    if (w.mat) return c; const [x, y, z] = p, ax = Math.abs(x), h = this.mut?.muscles ? (.018 + .016 * this.mut.muscles) * .7 : 0; let o = c;
    if (z > .40 && y > .55) { const e = Math.hypot(ax / .056, (y - .662 - h) / .062); w.fur *= smooth(.95, 1.25, e); }
    if (y < .075) w.fur *= smooth(.03, .075, y); if (w.fur < .06) return o;
    o = mix(o, [.27, .20, .15], cl((n[1] - .2) * 1.1) * .62); o = mix(o, [.74, .62, .47], cl(-n[1] * 1.2) * (y > .28 ? .75 : .2)); o = mix(o, [.60, .44, .27], smooth(.30, .10, y) * .30);
    if (this.mut?.peau && z > .10 && y > .42) o = mix(o, [.80, .70, .54], smooth(.10, .28, z) * .62); return o; },
  animate(c, dt, st) {
    if (!c.own) { c.own = true; c.spec = { ...c.spec, anim: { ...c.spec.anim } }; } const { B, t, sp, rx, ry, rz, act } = st, q = c._e ??= { sit: 0, idle: 0, saut: 0, bl: 2 }, gr = st.mode === 'ground', cy = c.cycle * 6.2832;
    // bond : bras tendus vers la prise, jambes repliées (c.saut = 0..1 posé par l'étape)
    q.saut = damp(q.saut, c.saut || 0, 14, dt); const j = q.saut; if (j > .01) { rx(B.root, -.42 * j); rx(B.chest, -.15 * j); rx(B.neck1, .22 * j); for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1; rx(B[`F${s}_0`], -1.35 * j); rx(B[`F${s}_1`], .55 * j); rx(B[`F${s}_2`], .4 * j); rz(B[`F${s}_0`], k * .28 * j); rx(B[`H${s}_0`], .55 * j); rx(B[`H${s}_1`], .35 * j); } }
    // à l'arrêt il s'assoit et porte la main à la bouche
    const ea = act('manger'); q.idle = gr && sp < .25 && j < .05 && act('bite') < 0 ? q.idle + dt : 0; q.sit = damp(q.sit, q.idle > .8 && !st.noSit ? 1 : 0, q.idle > 0 ? 4 : 12, dt); const u = q.sit;
    c.spec.anim.crouch = .06 + .50 * u; if (u > .01) { rx(B.root, -.92 * u); rx(B.spine, .16 * u); rx(B.neck1, .36 * u); rx(B.head, .40 * u); for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1; pre(B[`H${s}_0`], .92 * u); pre(B[`F${s}_0`], .62 * u); rx(B[`F${s}_1`], -.30 * u); rx(B[`F${s}_2`], .35 * u); rz(B[`F${s}_0`], -k * .06 * u); } }
    if (ea >= 0) { const k = Math.sin(cl(ea * 1.25) * Math.PI); rx(B.FR_0, -.65 * k); rx(B.FR_1, -1.25 * k); rz(B.FR_0, -.30 * k); rx(B.jaw, .14 * (1 + Math.sin(t * 20)) * smooth(.4, .6, ea)); }
    q.bl -= dt; if (q.bl < -.14) q.bl = 1.4 + Math.random() * 3; const li = q.bl < 0 ? Math.sin(-q.bl / .14 * Math.PI) : 0; rx(B.lidL, li); rx(B.lidR, li);
    ry(B.chest, -Math.sin(cy) * .05 * cl(sp)); rz(B.head, .03 * Math.sin(t * .8));
  }
};

/** Calumma benovskyi : le plus vieux caméléon de son genre, trouvé à Rusinga. Longueur ≈ 1 (queue enroulée). */
export const calumma = {
  id: 'calumma', file: F, skin: 'scales', scale: 26, col: '#5d7a3c', rough: .66, res: 84, k: .03, bump: .8, rim: .5,
  anim: { stride: 1.2, bob: .02, lift: .16, crouch: .02, tailSway: 0, legSway: 0, jawOpen: .5, lookK: .2, gallop: false, stance: 1 },
  fine: { min: [-.1, .18, .2], max: [.1, .46, .55], k: 2.0 }, preview: { faceD: .26, faceZ: .06 },
  build(c) {
    c.bone('root', null, [0, .225, -.06]); c.tube([[0, .205, -.20, .046, .72], [0, .235, -.06, .082, .52], [0, .235, .10, .080, .52], [0, .225, .20, .050, .7]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 4 });
    c.bone('head', 'chest', [0, .235, .215]); c.ell([0, .255, .285], [.044, .046, .070], { bone: 'head', k: .03, col: '#76a03a' }); c.tube([[0, .300, .235, .030, .5], [0, .270, .31, .030, .8], [0, .242, .370, .019, 1.2]], { bone: 'head', seg: 3, k: .02, col: '#76a03a' }); c.ell([0, .325, .205], [.013, .040, .045], { bone: 'head', k: .02, col: '#8aa83c', rot: [-.6, 0, 0] });
    c.ell([.040, .268, .300], [.025, .026, .026], { bone: 'head', m: true, k: .010, col: '#8fb04a' }); c.eye([.058, .269, .304], .0095, { bone: 'head', iris: '#2a1a08', look: [.95, .05, .3] });
    c.bone('jaw', 'head', [0, .232, .255]); c.tube([[0, .222, .25, .028, 1.2], [0, .222, .355, .014, 1.3]], { bone: 'jaw', g: 'j', gk: .012, seg: 2, k: .02, col: '#a9bf62' });
    for (let i = 0; i < 13; i++) { const z = .16 - i * .028, y = .315 - Math.abs(z - .02) * .22; c.spike([0, y - .012, z], [0, y + .013, z - .006], .0065, { bone: z > .05 ? 'chest' : 'spine', col: '#c9c26a', seg: 2, rs: 5 }); }
    const T = [[0, .205, -.22, .038, .8]]; for (let i = 1; i <= 13; i++) { const a = -.3 + i * .62, r = .098 * (1 - i * .058); T.push([0, .155 + Math.cos(a) * r - .01, -.355 - Math.sin(a) * r, .030 * (1 - i * .058), .85]); } c.tube(T, { bones: ['t0', 't1'], at: [0, 3], parent: 'root', seg: 2, k: .008 });
    const l = { gk: .02, k: .010, type: 'point', bulge: [1, 1], toes: { n: 2, len: .034, r: .0095, spread: 1.6, col: '#8aa848' } }; c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.040, .205, .13, .024], [.100, .135, .10, .0165], [.075, .018, .125, .0125]], ...l }); c.leg({ name: 'H', parent: 'root', pts: [[.040, .195, -.15, .026], [.105, .130, -.10, .0175], [.075, .018, -.14, .0125]], ...l });
    c.front = []; c.back = []; c.neck = ['head'];
  },
  paint(p, n, c, w) { if (w.mat) return c; const s = smooth(.35, .8, Math.sin(p[2] * 34 + p[1] * 9)), b = smooth(.022, .010, Math.abs(p[1] - .245)) * (p[2] < .2 ? 1 : 0); let o = mix(c, [.20, .30, .14], s * .7 * (p[2] < .2 ? 1 : .3)); return mix(o, [.80, .78, .56], b * .7); },
  animate(c, dt, { B, t, rx, rz, sp }) { rx(B.root, Math.sin(t * 2.6) * .05); rz(B.root, Math.sin(t * 1.9) * .06 * (1 + cl(sp))); rx(B.t1, Math.sin(t * .7) * .1); }
};

const bete = { skin: 'fur', file: F, rough: .74, bump: .5, rim: .6 };
/** Paraphiomys : gros rongeur, parent des aulacodes d'Afrique. */
export const paraphiomys = { ...bete, id: 'paraphiomys', col: '#7a5c3c', res: 72, k: .06, fur: { len: .026, density: 320, droop: .85 },
  anim: { stride: 1.8, bob: .10, lift: .3, crouch: .1, gallop: true, tailSway: .2, eatDown: .3, jawOpen: .3 }, fine: { min: [-.11, .10, .24], max: [.11, .36, .56], k: 2 }, preview: { faceD: .26, faceZ: .07 },
  build(c) { c.bone('root', null, [0, .20, -.16]); c.tube([[0, .185, -.26, .105, 1], [0, .225, -.12, .150, .92], [0, .215, .08, .132, .92], [0, .215, .20, .098, .95]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 4 });
    c.bone('head', 'chest', [0, .23, .24]); c.ell([0, .245, .305], [.076, .076, .095], { bone: 'head', k: .05, fur: .6 }); c.tube([[0, .235, .35, .060, 1], [0, .215, .425, .042, 1.1]], { bone: 'head', seg: 2, k: .03, fur: .35 }); c.ell([0, .228, .468], [.015, .011, .009], { bone: 'head', k: .008, col: '#2a1a16', fur: 0 });
    c.eye([.0635, .278, .360], .0165, { bone: 'head', iris: '#1d0e07', look: [.85, .25, .45] }); c.ell([.066, .315, .285], [.030, .031, .010], { bone: 'head', m: true, k: .012, fur: .1, col: '#a07a62', rot: [-.1, .55, -.4] });
    c.bone('jaw', 'head', [0, .20, .33]); c.tube([[0, .188, .33, .036, 1.1], [0, .180, .415, .020, 1.2]], { bone: 'jaw', g: 'j', gk: .015, seg: 2, k: .02, fur: .3, col: '#b89c78' }); c.spike([.008, .197, .452], [.008, .165, .456], .0070, { bone: 'head', m: true, col: '#e8b04a', prof: t => 1 - t * .4 });
    c.tube([[0, .185, -.33, .030], [0, .10, -.47, .018], [0, .055, -.62, .008]], { bones: ['t0', 't1'], parent: 'root', seg: 3, fur: .15, col: '#6b5342' });
    const t = { n: 4, len: .05, r: .0085, spread: .9, claw: .012, col: '#7a5c4a' }; c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.070, .17, .13, .050], [.090, .10, .09, .028], [.082, .030, .14, .015], [.084, .011, .17, .011]], gk: .05, k: .02, toes: t }); c.leg({ name: 'H', parent: 'root', pts: [[.080, .18, -.18, .085], [.105, .10, -.08, .040], [.092, .030, -.20, .016], [.094, .011, -.13, .012]], gk: .06, k: .02, toes: { ...t, len: .08 } }); c.front = ['chest']; c.back = ['t0', 't1']; c.neck = ['head']; },
  paint(p, n, c, w) { if (w.mat) return c; w.fur *= smooth(.018, .034, Math.hypot(Math.abs(p[0]) - .064, p[1] - .278, p[2] - .360)); const g = Math.sin(p[2] * 90 + p[0] * 60) * Math.sin(p[1] * 85) * .10; return mix(c, [.82, .72, .56], cl(-n[1] * 1.3) * .8).map(v => v * (1 + g)); } };

/** Dorcatherium : chevrotain aquatique, tout petit ruminant sans cornes, à canines longues et robe tachetée. */
export const chevrotain = { ...bete, id: 'chevrotain', col: '#6b4a33', res: 78, k: .05, fur: { len: .013, density: 330, droop: .75 },
  anim: { stride: 1.7, bob: .06, lift: .22, crouch: .03, gallop: true, tailSway: .3, eatDown: 1.2, lunge: .3, lookK: .7 }, fine: { min: [-.09, .46, .28], max: [.09, .70, .62], k: 2.2 }, preview: { faceD: .24, faceZ: .06 },
  build(c) { c.bone('root', null, [0, .44, -.24]); c.tube([[0, .425, -.33, .115, .78], [0, .445, -.16, .138, .80], [0, .400, .06, .130, .82], [0, .385, .19, .092, .82]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 4 });
    c.tube([[0, .415, .17, .078, .85], [0, .49, .265, .056, .9], [0, .555, .325, .048, .95]], { bones: ['neck1'], parent: 'chest', seg: 3 }); c.bone('head', 'neck1', [0, .56, .33]); c.ell([0, .583, .375], [.048, .047, .062], { bone: 'head', k: .03 }); c.tube([[0, .573, .41, .038, .95], [0, .545, .49, .025, .95], [0, .530, .535, .018, 1.1]], { bone: 'head', seg: 3, k: .02 }); c.ell([0, .537, .552], [.014, .010, .008], { bone: 'head', k: .005, col: '#1b1210', fur: 0, rough: .25 });
    c.bone('jaw', 'head', [0, .55, .40]); c.tube([[0, .545, .41, .020, 1.1], [0, .519, .525, .012, 1.2]], { bone: 'jaw', g: 'j', gk: .012, seg: 2, k: .01, col: '#e4d2b4' }); c.spike([.015, .532, .505], [.017, .500, .500], .0042, { bone: 'head', m: true, col: '#f2e8d0' });
    c.eye([.043, .590, .412], .0165, { bone: 'head', iris: '#170b06', look: [.92, .10, .35] }); c.fin([[.028, .615, .352], [.040, .607, .340], [.046, .590, .332]], [[.066, .672, .330], [.085, .660, .318], [.084, .632, .312]], { bone: 'head', m: true, nu: 6, nv: 5, col: '#7c4d2c', col2: '#5b3a26', mat: 'skin', bulge: [.014, .006, -.016], flutter: 0 });
    c.tube([[0, .46, -.42, .026], [0, .39, -.475, .021], [0, .32, -.48, .010]], { bones: ['t0', 't1'], parent: 'root', seg: 2, cols: ['#7c4d2c', '#f0e6d2', '#f0e6d2'] });
    const lg = { gk: .06, k: .012, bulge: [1.1, 1, 1, 1], toes: { n: 2, len: .036, r: .0092, spread: .4, y: .010, col: '#1f1612' } }; c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.056, .36, .14, .060, .8], [.066, .245, .10, .028], [.062, .130, .135, .0145], [.062, .040, .135, .0115], [.062, .013, .158, .0125]], ...lg }); c.leg({ name: 'H', parent: 'root', pts: [[.062, .42, -.27, .100, .66], [.076, .275, -.17, .044, .8], [.068, .165, -.30, .0155], [.068, .042, -.275, .0115], [.068, .013, -.250, .0125]], ...lg }); c.front = ['spine', 'chest']; c.back = ['t0', 't1']; c.neck = ['neck1', 'head']; },
  paint(p, n, c, w) { if (w.mat) return c; const [x, y, z] = p; let o = mix(c, [.93, .88, .78], smooth(-.1, -.6, n[1]) * (y > .28 ? .9 : .3)); if (y > .34 && z < .2 && Math.abs(x) > .03) { const l = Math.abs(((y - .30) * 23) % 1 - .5), k = Math.sin(z * 66 + Math.floor((y - .30) * 23) * 2.1); o = mix(o, [.95, .90, .78], smooth(.26, .12, l) * smooth(-.05, .5, k) * smooth(-.55, -.2, n[1]) * .62); } return o; } };

/** carnivore bas sur pattes : o = {col, tete (allonge du museau), h, queue, bande} */
const fauve = o => c => { const h = o.h, L = o.tete; c.bone('root', null, [0, h, -.30]);
  c.tube([[0, h - .005, -.38, .088 * o.g, .86], [0, h + .015, -.18, .100 * o.g, .84], [0, h, .06, .104 * o.g, .84], [0, h + .03, .22, .092 * o.g, .82]], { bones: ['spine', 'chest'], at: [0, 2], parent: 'root', seg: 4 });
  c.tube([[0, h + .03, .19, .088 * o.g, .86], [0, h + .085, .31, .068 * o.g, .92], [0, h + .110, .39, .062 * o.g, 1]], { bones: ['neck1'], parent: 'chest', seg: 3 }); const y = h + .115; c.bone('head', 'neck1', [0, y, .39]);
  const s = o.th, P = (x, a, b) => [x * s, y + a * s, .39 + b * s]; c.ell(P(0, .014, .055), [.062 * s, .056 * s, .078 * s], { bone: 'head', k: .03, fur: .5 }); c.tube([[...P(0, .006, .10), .046 * s, 1], [...P(0, -.006, .10 + .09 * L), .034 * s, 1.02], [...P(0, -.010, .10 + .155 * L), .025 * s, 1.1]], { bone: 'head', seg: 3, k: .025, fur: .25 });
  c.ell(P(0, .006, .112 + .165 * L), [.0155 * s, .0115 * s, .010 * s], { bone: 'head', k: .006, col: '#1c1210', fur: 0, rough: .3 }); c.eye(P(.0405, .028, .122), .0135 * s, { bone: 'head', iris: o.iris, look: [.62, .10, .75], shine: .03 }); c.ell(P(.047, .062, .030), [.024 * s, .027 * s, .010 * s], { bone: 'head', m: true, k: .012, fur: .2, col: o.or ?? o.col, rot: [-.2, .4, -.35] }); c.ell(P(.048, .062, .037), [.015 * s, .017 * s, .007 * s], { sub: true, m: true, bone: 'head', k: .006, fur: 0, col: '#4a322a', rot: [-.2, .4, -.35] });
  c.bone('jaw', 'head', P(0, -.030, .055)); c.tube([[...P(0, -.042, .06), .034 * s, 1.1], [...P(0, -.045, .10 + .07 * L), .023 * s, 1.15], [...P(0, -.042, .10 + .135 * L), .015 * s, 1.2]], { bone: 'jaw', g: 'j', gk: .014, seg: 3, k: .02, fur: .25, col: o.ventre }); c.ell(P(0, -.031, .10 + .09 * L), [.050 * s, .0045 * s, .10 * s * L], { sub: true, k: .003, bone: 'jaw', col: '#4a1f1b', fur: 0, det: .2 });
  c.spike(P(.019, -.022, .10 + .135 * L), P(.020, -.062, .10 + .137 * L), .0065 * s, { bone: 'head', m: true, col: '#f0e6cc', bend: [0, 0, .004] }); c.spike(P(.014, -.038, .10 + .145 * L), P(.015, -.008, .10 + .150 * L), .005 * s, { bone: 'jaw', m: true, col: '#f0e6cc' }); c.teeth([P(.026, -.024, .10 + .02 * L), P(.021, -.024, .10 + .11 * L)], { bone: 'head', n: 5, len: .013 * s, r: .004 * s });
  c.tube([[0, h + .01, -.42, .044 * o.g], [0, h - .05, -.58, .032 * o.qg], [0, h - .10, -.76, .028 * o.qg], [0, h - .11, -.96, .010 * o.qg]].slice(0, 4), { bones: ['t0', 't1', 't2'], parent: 'root', seg: 3, fur: o.qf });
  const t = { n: 4, len: .055, r: .0125, spread: .85, claw: .014, clawR: .0048, clawCol: '#cbb994', col: o.pied ?? o.col }; c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.066, h - .01, .16, .066 * o.g], [.080, h * .60, .10, .036 * o.g], [.074, h * .24, .150, .022 * o.g], [.074, .030, .160, .020], [.075, .018, .200, .016]], gk: .07, k: .024, toes: t }); c.leg({ name: 'H', parent: 'root', pts: [[.060, h, -.31, .082 * o.g, .76], [.080, h * .62, -.20, .044 * o.g], [.074, h * .34, -.36, .020 * o.g], [.074, .030, -.32, .018], [.075, .018, -.28, .015]], gk: .08, k: .024, toes: t }); c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2']; c.neck = ['neck1', 'head']; };
const animF = { stride: 1.8, bob: .06, lift: .18, crouch: .05, jawOpen: .85, lunge: .35, lungeZ: .07, roarUp: .2, tailSway: .14, legSway: .06, gallop: true, lookK: .8, dieRoll: 1.4, dieSink: .4 };
/** Anasinopa leakeyi : hyénodonte de la taille d'un grand chien, longue tête étroite. */
export const anasinopa = { ...bete, id: 'anasinopa', col: '#7d6445', res: 82, k: .055, fur: { len: .026, density: 310, droop: .8 }, anim: animF, fine: { min: [-.12, .53, .36], max: [.12, .82, .82], k: 2.4 }, preview: { faceD: .36, faceZ: .12 },
  build: fauve({ h: .53, g: 1.08, th: 1.28, tete: 1.35, col: '#7d6445', ventre: '#b89f7a', iris: '#d8a42e', qg: 1, qf: .7, pied: '#4a382a' }),
  paint(p, n, c, w) { if (w.mat) return c; const [x, y, z] = p; let o = mix(c, [.78, .68, .52], smooth(0, -.7, n[1]) * (y > .3 ? .8 : .2)); const s = smooth(.25, .75, Math.sin(z * 33 + Math.sin(y * 14 + x * 5) * .9)) * smooth(.32, .44, y) * smooth(.26, .10, z) * smooth(-.55, 0, n[1]); o = mix(o, [.17, .11, .08], s * .82); if (z > .55) o = mix(o, [.20, .14, .10], smooth(.62, .74, z) * .6); return z < -.6 ? mix(o, [.15, .10, .08], smooth(-.6, -.85, z)) : o; } };
/** Kichechia zamanae : petit carnivore au corps de mangouste. */
export const kichechia = { ...bete, id: 'kichechia', col: '#6b6156', res: 76, k: .045, fur: { len: .022, density: 330, droop: .85 }, anim: { ...animF, bob: .10 }, fine: { min: [-.1, .30, .38], max: [.1, .52, .62], k: 2.4 }, preview: { faceD: .26, faceZ: .08 },
  build: fauve({ h: .27, g: .82, th: .92, tete: .85, col: '#6b6156', ventre: '#a08e78', iris: '#c9702a', qg: 1.25, qf: 1.1, pied: '#2e2520' }),
  paint(p, n, c, w) { if (w.mat) return c; const [x, y, z] = p; w.fur *= smooth(.014, .030, Math.hypot(Math.abs(x) - .037, y - .411, z - .502)); const g = Math.sin(z * 120) * Math.sin(y * 95 + x * 40) * .13; let o = c.map(v => v * (1 + g)); if (z > .30) o = mix(o, [.86, .78, .66], smooth(.022, .008, Math.abs(Math.abs(x) - .040 - (z - .3) * .02)) * smooth(-.3, .3, n[1]) * .6); if (y < .17) o = mix(o, [.16, .12, .10], smooth(.17, .08, y) * .8); return z < -.5 ? mix(o, z < -.86 ? [.12, .09, .08] : [.36, .30, .25], .6 * (.5 + .5 * Math.sin(z * 30))) : o; } };
export default ekembo;
