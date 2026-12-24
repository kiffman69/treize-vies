// Faune de la steppe à mammouths, −35 000 ans, vallée de la Saône. Unités : mètres.
import * as THREE from '../../vendor/three.module.js';
import { rx, ry, rz } from '../core/anim.js';
import { clamp, lerp, smooth, damp, rng } from '../core/noise.js';
const V = p => new THREE.Vector3(p[0], p[1], p[2]), mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), hx = h => { const c = new THREE.Color(h).convertLinearToSRGB(); return [c.r, c.g, c.b]; };
/** corne / défense / bois : tube effilé r(t) le long de pts, posé sur un os (miroir si m) */
function corne(c, pts, r, o = {}) {
  const go = s => { const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0] * s, p[1], p[2]))), n = o.seg ?? pts.length * 5, rs = o.rs ?? 9, fr = cv.computeFrenetFrames(n), P = [], N = [], I = [], q = new THREE.Vector3(), a = new THREE.Vector3(); for (let i = 0; i <= n; i++) { const t = i / n, R = r(t); cv.getPoint(t, a); for (let j = 0; j <= rs; j++) { const an = j / rs * Math.PI * 2; q.copy(fr.normals[i]).multiplyScalar(Math.cos(an)).addScaledVector(fr.binormals[i], Math.sin(an)); P.push(a.x + q.x * R, a.y + q.y * R, a.z + q.z * R); N.push(q.x, q.y, q.z); } } for (let i = 0; i < n; i++) for (let j = 0; j < rs; j++) { const k = i * (rs + 1) + j; I.push(k, k + 1, k + rs + 1, k + 1, k + rs + 2, k + rs + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); c.part(g, { bone: o.bone, col: o.col, col2: o.col2, axis: i => Math.floor(i / (rs + 1)) / n, rough: o.rough ?? .4 }); };
  go(1); if (o.m !== false) go(-1);
}
/** poils longs qui pendent : mèches effilées, L = [{p:[x,y,z], n:[nx,nz]}] ; poids d'os pris sur le corps */
function crins(c, L, len, w, col, o = {}) {
  const P = [], N = [], I = [], bs = [], C2 = [], r = rng(o.seed ?? 3), S = o.seg ?? 4; for (const { p, n } of L) { const l = len * (.65 + .6 * r()), a = r() * .7 - .35, dx = n[1] * w, dz = -n[0] * w, b0 = P.length / 3, fl = (o.flare ?? .12) * l; for (const f of [1, -1]) { const b = P.length / 3; for (let i = 0; i <= S; i++) { const t = i / S, k = (1 - t * t * .92), ox = n[0] * fl * Math.sin(t * 1.9) + a * dz * t * 2, oz = n[1] * fl * Math.sin(t * 1.9) - a * dx * t * 2 - t * t * l * .10; for (const q of [-1, 1]) { P.push(p[0] + dx * q * k + ox, p[1] - l * t, p[2] + dz * q * k + oz); N.push(n[0] * f, .35, n[1] * f); bs.push(p); C2.push(t); } } for (let i = 0; i < S; i++) { const k = b + i * 2; f > 0 ? I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) : I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); c.parts.push({ g, auto: !o.bone, bone: o.bone, base: i => bs[i], col: hx(col), col2: hx(o.tip ?? col), axis: i => C2[i], mat: 5, rough: .6, det: 1, emi: 0 });
}
/** peau rase autour de l'œil (sinon la fourrure le recouvre) */
const oeil = (p, w, e, R) => { const d = Math.hypot(Math.abs(p[0]) - e[0], p[1] - e[1], p[2] - e[2]); w.fur *= smooth(R * 1.1, R * 2.6, d); return smooth(R * 2.3, R * 1.2, d); };
const crinGlsl = `if(mid==5.){ base*=vec3(.62,.41,.27)*(.55+1.0*texture(uN3,P*vec3(26.,2.6,26.)).r); rgh=.96; }`;

/** Cheval de Solutré (type Przewalski) : robe isabelle, ventre pâle, crinière en brosse, membres sombres */
export const cheval = {
  id: 'cheval', file: 'glaciaire', skin: 'fur', col: '#a68255', rough: .75, res: 72, k: .10, bump: .5, fur: { len: .022, density: 420, droop: .75 },
  anim: { stride: 1.45, bob: .035, lift: .17, crouch: .02, tailSway: .12, legSway: .05, eatDown: 2.35, lunge: .3, lookK: .5, hipYaw: .02, dieRoll: 1.5, dieSink: .62 },
  fine: { min: [-.16, 1.10, .84], max: [.16, 1.80, 1.40], k: 2 }, preview: { faceD: .5, faceZ: .15, face: [.8, .15, .5] },
  build(c) {
    c.bone('root', null, [0, 1.05, -.30]); const D = '#33261c', J = '#5b4128';
    c.tube([[0, 1.055, -.62, .185, .92], [0, 1.050, -.36, .232, .92], [0, 1.025, -.04, .238, .94], [0, 1.035, .26, .254, .82], [0, 1.050, .46, .215, .74]], { bones: ['spine', 'chest'], at: [1, 2], parent: 'root', seg: 3 });
    c.ell([.085, 1.075, -.52], [.125, .185, .215], { bone: 'root', m: true, k: .12 }); c.ell([.105, 1.02, .36], [.095, .22, .15], { bone: 'chest', m: true, k: .12, rot: [.35, 0, 0] }); c.ell([0, 1.245, .33], [.055, .075, .22], { bone: 'chest', k: .1 });
    c.tube([[0, 1.10, .44, .220, .58], [0, 1.27, .64, .160, .56], [0, 1.44, .82, .118, .60], [0, 1.555, .935, .095, .66]], { bones: ['neck1', 'neck2'], at: [0, 1], parent: 'chest', seg: 3 });
    c.bone('head', 'neck2', [0, 1.555, .94]); const H = { bone: 'head', k: .05 };
    c.tube([[0, 1.575, .965, .090, .78], [0, 1.490, 1.055, .098, .66], [0, 1.375, 1.155, .070, .74], [0, 1.275, 1.240, .056, .88], [0, 1.225, 1.280, .047, 1.0]], { ...H, seg: 3 }); c.ell([.042, 1.455, 1.020], [.034, .090, .078], { ...H, m: true, rot: [-.6, 0, 0] }); c.ell([.052, 1.548, 1.070], [.022, .018, .034], { ...H, m: true, k: .03, rot: [.7, 0, 0] });
    c.ell([.030, 1.262, 1.300], [.018, .016, .014], { sub: true, m: true, bone: 'head', k: .012, col: '#241a14', fur: 0 }); c.bone('jaw', 'head', [0, 1.40, 1.03]); c.tube([[0, 1.36, 1.075, .036], [0, 1.245, 1.195, .032], [0, 1.200, 1.245, .032]], { bone: 'jaw', g: 'jaw', gk: .03, k: .02, col: '#cdb694' });
    c.eye([.0700, 1.520, 1.066], .0240, { bone: 'head', iris: '#1d120a', look: [.9, .12, .42] });
    c.tube([[.044, 1.640, .945, .026], [.056, 1.700, .955, .027], [.052, 1.772, .975, .007]], { bone: 'head', m: true, k: .02, g: 'or', gk: .02 });
    c.tube([[0, 1.345, .40, .040, .5], [0, 1.455, .56, .062, .42], [0, 1.585, .72, .068, .40], [0, 1.672, .86, .056, .45], [0, 1.690, .955, .030, .6]], { bones: ['neck1', 'neck2'], at: [0, 2], parent: 'chest', g: 'crin', gk: .015, k: .03, col: D, fur: 1.6, seg: 2 });
    c.tube([[0, 1.165, -.795, .040], [0, 1.050, -.880, .055], [0, .800, -.920, .058], [0, .500, -.905, .014]], { bones: ['t0', 't1', 't2'], parent: 'root', g: 'queue', gk: .03, col: D, fur: 1.6 });
    c.leg({ name: 'H', parent: 'root', pts: [[.115, 1.020, -.55, .155, .72], [.140, .760, -.405, .105, .8], [.120, .490, -.685, .042], [.120, .130, -.640, .028], [.122, .030, -.565, .037]], bulge: [1.05, 1.02, .82, 1], gk: .12, fur: .30, cols: ['#a9804f', '#9b7447', J, D, '#241c16'] });
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.120, .960, .380, .120, .75], [.130, .770, .300, .078], [.118, .440, .345, .039], [.118, .125, .345, .027], [.120, .030, .410, .036]], bulge: [1.05, 1.05, .82, 1], gk: .10, fur: .30, cols: ['#a9804f', '#9b7447', J, D, '#241c16'] });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2']; c.neck = ['neck1', 'neck2', 'head'];
  },
  comb: ([x, y, z]) => z > .5 && y > 1.2 && Math.abs(x) < .04 && y > 1.3 + (z - .4) * .55 ? [0, 1, -.2] : [0, -.45, -1],
  paint(p, n, c, w) { const cil = oeil(p, w, [.070, 1.520, 1.066], .024); if (w.mat || c[0] < .30) return c; const [x, y, z] = p, ax = Math.abs(x); let v = mixc(c, [.20, .14, .10], cil * .8); const bas = smooth(1.02, .78, y) * smooth(-.70, -.45, z) * (y > .62 ? 1 : 0) + clamp(-n[1] - .1) * .8 * (y > .62 ? 1 : 0); v = mixc(v, [.84, .74, .58], clamp(bas) * .8); if (z > 1.12) v = mixc(v, [.88, .81, .70], smooth(1.16, 1.27, z)); const dos = smooth(.030, .010, ax) * smooth(.4, .8, n[1]) * (z < .45 ? 1 : 0); v = mixc(v, [.30, .21, .14], dos * .55); return v; },
  animate(c, dt, s) { const f = smooth(2, 7, s.sp); c.B.neck1 && rx(c.B.neck1, f * .22); rx(c.B.t0, -f * .7); }
};

/** Renne : robe gris-brun, manteau pâle au cou, grands bois */
export const renne = {
  id: 'renne', file: 'glaciaire', skin: 'fur', col: '#7d6a55', rough: .8, res: 72, k: .09, bump: .5, fur: { len: .030, density: 380, droop: .7 },
  anim: { stride: 1.45, bob: .04, lift: .20, crouch: .02, tailSway: .1, eatDown: 1.9, lunge: .25, lookK: .5, hipYaw: .02, dieRoll: 1.5, dieSink: .62 },
  fine: { min: [-.14, .98, .72], max: [.14, 1.44, 1.20], k: 2 }, preview: { faceD: .55, faceZ: .12, face: [.8, .15, .5] },
  build(c) {
    c.bone('root', null, [0, .88, -.28]); const D = '#4b3c2f', P = '#d8cfbf';
    c.tube([[0, .895, -.58, .150, .92], [0, .885, -.34, .195, .95], [0, .850, -.04, .215, .95], [0, .865, .24, .218, .84], [0, .895, .40, .175, .78]], { bones: ['spine', 'chest'], at: [1, 2], parent: 'root', seg: 3 }); c.ell([.070, .915, -.48], [.100, .145, .170], { bone: 'root', m: true }); c.ell([.085, .870, .30], [.080, .175, .125], { bone: 'chest', m: true, rot: [.35, 0, 0] });
    c.tube([[0, .930, .38, .175, .68], [0, 1.020, .58, .138, .70], [0, 1.140, .74, .104, .74], [0, 1.225, .835, .080, .8]], { bones: ['neck1', 'neck2'], at: [0, 1], parent: 'chest', seg: 3, col: '#b9ad9b', fur: 1.4 }); c.tube([[0, .860, .47, .085, .5], [0, .930, .66, .075, .5], [0, 1.070, .80, .045, .6]], { bones: ['neck1', 'neck2'], parent: 'chest', col: P, fur: 2.4 });
    c.bone('head', 'neck2', [0, 1.24, .84]); const H = { bone: 'head', k: .04, fur: .5 };
    c.tube([[0, 1.262, .865, .074, .85], [0, 1.225, .950, .066, .76], [0, 1.165, 1.050, .043, .82], [0, 1.115, 1.135, .034, 1.0]], { ...H, seg: 3 }); c.ell([.030, 1.195, .930], [.030, .055, .060], { ...H, m: true }); c.ell([0, 1.110, 1.164], [.024, .020, .012], { bone: 'head', k: .012, col: '#2b221c', fur: 0 }); c.eye([.0575, 1.254, .950], .0205, { bone: 'head', iris: '#160e08', look: [.9, .12, .42] });
    c.tube([[.055, 1.300, .850, .020], [.120, 1.318, .825, .026], [.175, 1.315, .800, .006]], { bone: 'head', m: true, k: .015, g: 'or', gk: .015, fur: .5 });
    const B = { bone: 'head', col: '#6e573f', col2: '#cbb891', rough: .55 }, main = [[.035, 1.310, .860], [.110, 1.470, .730], [.235, 1.700, .640], [.310, 1.930, .720], [.290, 2.090, .880]]; corne(c, main, t => .021 * (1 - t * .7), B);
    for (const [a, m, b, r] of [[[.045, 1.345, .845], [.055, 1.400, .960], [.020, 1.390, 1.080], .014], [[.105, 1.460, .738], [.150, 1.560, .860], [.120, 1.690, .960], .013], [[.235, 1.700, .640], [.270, 1.790, .560], [.300, 1.900, .500], .010], [[.305, 1.920, .710], [.350, 2.060, .700], [.345, 2.170, .740], .011], [[.310, 2.010, .790], [.270, 2.170, .830], [.210, 2.260, .900], .010]]) corne(c, [a, m, b], t => r * (1 - t * .75), { ...B, seg: 8, rs: 6 });
    c.tube([[0, 1.000, -.715, .022], [0, .965, -.755, .026], [0, .900, -.775, .008]], { bones: ['t0'], parent: 'root', col: '#e6dfd2', fur: 1.4 });
    c.leg({ name: 'H', parent: 'root', pts: [[.095, .870, -.50, .120, .74], [.118, .640, -.375, .078, .85], [.100, .435, -.605, .031], [.100, .115, -.560, .021], [.104, .024, -.485, .031]], bulge: [1.05, 1, .85, 1], gk: .09, fur: .25, cols: ['#7d6a55', '#6a5846', D, D, '#1f1813'] });
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.098, .820, .330, .096, .78], [.108, .660, .260, .062], [.098, .385, .300, .029], [.098, .110, .300, .020], [.102, .024, .365, .031]], bulge: [1.05, 1.02, .85, 1], gk: .08, fur: .25, cols: ['#7d6a55', '#6a5846', D, D, '#1f1813'] });
    c.front = ['spine', 'chest']; c.back = ['t0']; c.neck = ['neck1', 'neck2', 'head'];
  },
  comb: ([x, y, z]) => z > .38 && y < 1.2 ? [0, -1, -.25] : [0, -.45, -1],
  paint(p, n, c, w) { const cil = oeil(p, w, [.0575, 1.254, .950], .0205); if (w.mat) return c; const [x, y, z] = p; let v = mixc(c, [.16, .12, .09], cil * .8); if (y > .6 && z < .3) { v = mixc(v, [.86, .82, .75], smooth(-.60, -.70, z) * .9); v = mixc(v, [.80, .75, .66], clamp(-n[1]) * .8); const fl = smooth(.06, .0, Math.abs(y - .80 + z * .05)) * smooth(.5, .9, Math.abs(n[0])); v = mixc(v, [.70, .63, .53], fl * .7); } return v; }
};

/** Mammouth laineux adulte : dôme crânien, bosse d'épaule, dos fuyant, défenses en spirale, laine jusqu'aux genoux */
export const mammouth = {
  id: 'mammouth', file: 'glaciaire', skin: 'fur', col: '#5a4028', rough: .85, res: 84, k: .28, bump: .9, rim: .7, fur: { len: .15, density: 300, droop: .85 },
  anim: { stride: 1.25, bob: .02, lift: .10, crouch: .015, tailSway: .12, legSway: .04, eatDown: .3, roarUp: .32, lunge: .35, lookK: .35, hipYaw: .03, roll: .025, gallop: false, dieRoll: 1.35, dieSink: .50, breath: .9 },
  fine: { min: [-.62, 1.35, 1.40], max: [.62, 3.35, 2.75], k: 1.8 }, preview: { faceD: 1.5, faceZ: .3, face: [.75, .05, .7] },
  build(c) {
    c.bone('root', null, [0, 1.85, -.55]);
    c.tube([[0, 1.76, -1.36, .52, .92], [0, 1.88, -.85, .69, .96], [0, 2.00, -.15, .78, .98], [0, 2.16, .52, .84, .92], [0, 2.18, 1.02, .68, .92]], { bones: ['spine', 'chest'], at: [1, 2], parent: 'root', seg: 3 }); c.ell([0, 2.84, .50], [.34, .32, .52], { bone: 'chest', k: .3 }); c.ell([.36, 1.78, -.98], [.38, .56, .48], { bone: 'root', m: true }); c.ell([.40, 1.95, .74], [.36, .72, .48], { bone: 'chest', m: true });
    c.tube([[0, 2.20, 1.05, .60, .90], [0, 2.36, 1.52, .46, .96]], { bones: ['neck1'], parent: 'chest', seg: 3 }); c.bone('head', 'neck1', [0, 2.42, 1.50]); const H = { bone: 'head', k: .16 };
    c.ell([0, 2.82, 1.72], [.385, .46, .37], H); c.ell([0, 3.10, 1.68], [.24, .22, .22], { ...H, fur: 1.5, col: '#3a2415' }); c.ell([0, 2.42, 1.96], [.36, .50, .33], H); c.ell([.24, 2.14, 1.98], [.17, .28, .22], { ...H, m: true }); c.ell([.29, 2.56, 2.10], [.09, .06, .14], { ...H, m: true, k: .1 });
    c.tube([[0, 2.32, 2.16, .270, 1.05], [0, 1.88, 2.42, .215], [0, 1.42, 2.52, .170], [0, .95, 2.52, .132], [0, .56, 2.60, .098], [0, .38, 2.78, .070]], { bones: ['tr0', 'tr1', 'tr2', 'tr3'], at: [0, 1, 2, 3], parent: 'head', g: 'trompe', gk: .16, k: .1, seg: 3, fur: .32, col: '#5e4128' });
    c.bone('jaw', 'head', [0, 2.05, 1.85]); c.tube([[0, 1.95, 1.90, .17], [0, 1.72, 2.12, .11], [0, 1.64, 2.24, .05]], { bone: 'jaw', g: 'jaw', gk: .08, k: .08, fur: .8 });
    c.eye([.352, 2.475, 2.160], .046, { bone: 'head', iris: '#5a3216', look: [.86, .05, .5] }); c.ell([.32, 2.475, 2.12], [.075, .062, .075], { bone: 'head', m: true, k: .05, fur: .12, col: '#3d2817' });
    c.ell([.475, 2.44, 1.56], [.045, .27, .19], { bone: 'head', m: true, k: .03, g: 'or', gk: .02, rot: [.15, .75, .30], fur: .4, col: '#402b1a' });
    corne(c, [[.205, 2.10, 2.16], [.300, 1.62, 2.50], [.500, 1.16, 2.94], [.690, 1.00, 3.46], [.740, 1.24, 3.92], [.580, 1.68, 4.14], [.350, 1.98, 4.04]], t => .118 * Math.pow(1 - t, .55) + .008, { bone: 'head', col: '#cdb98f', col2: '#f0e6cc', rough: .28, seg: 42, rs: 12 }); c.ell([.205, 2.08, 2.17], [.15, .19, .14], { bone: 'head', m: true, k: .1, fur: .5 });
    c.tube([[0, 2.02, -1.92, .10], [0, 1.62, -2.08, .075], [0, 1.18, -2.10, .06]], { bones: ['t0', 't1'], parent: 'root', g: 'queue', gk: .12, fur: .8 });
    const legC = { fur: .75, col: '#4a2f1b' }, toes = (x, z, b) => { for (let i = 0; i < 4; i++) { const a = (i - 1.5) * .5; c.ell([x + Math.sin(a) * .20, .055, z + Math.cos(a) * .20], [.055, .055, .035], { bone: b, m: true, g: 'ongle' , gk: .01, k: .01, col: '#8d7c62', fur: 0, rot: [0, a, 0] }); } };
    c.leg({ name: 'H', parent: 'root', pts: [[.42, 1.52, -1.02, .44, .82], [.47, .96, -.90, .29], [.46, .30, -1.10, .215], [.46, .10, -1.00, .205]], bulge: [1, .95, 1], gk: .3, k: .16, ...legC }); toes(.46, -1.02, 'HL_2');
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.44, 1.62, .86, .42, .82], [.49, 1.02, .78, .28], [.48, .30, .84, .215], [.48, .10, .92, .210]], bulge: [1, .95, 1], gk: .3, k: .16, ...legC }); toes(.48, .90, 'FL_2');
    // manteau de laine : rangs de mèches posés sur la vraie surface du corps (recherche sur le champ SDF)
    const R = rng(5), F = c.F.finalize(), rang = (y, ns, na) => { const L = [], cast = (oz, sx, sz) => { let d = .15; if (F.eval(0, y, oz, F.all) > 0) return; while (d < 1.6 && F.eval(sx * d, y, oz + sz * d, F.all) < 0) d += .035; L.push({ p: [sx * (d - .03), y + (R() - .5) * .16, oz + sz * (d - .03)], n: [sx, sz] }); }; for (let i = 0; i < ns; i++) for (const s of [1, -1]) cast(-1.15 + 1.95 * (i + R()) / ns, s, 0); for (let i = 0; i < na; i++) { const a = Math.PI * (i + R()) / na - Math.PI / 2; cast(-1.15, Math.sin(a), -Math.cos(a)); cast(.80, Math.sin(a), Math.cos(a)); } return L; };
    for (const [y, ns, na, len, col, tip, sd] of [[2.42, 24, 12, .60, '#4a3522', '#614831', 4], [2.12, 30, 14, .62, '#443020', '#5a412b', 1], [1.84, 34, 16, .64, '#3d2a1b', '#523a26', 2], [1.58, 34, 16, .66, '#352416', '#4a3421', 7], [1.42, 30, 14, .62, '#2d1e12', '#402c1b', 9]]) crins(c, rang(y, ns, na), len, .062, col, { tip, seed: sd, flare: .13 });
    const q = []; for (let i = 0; i < 14; i++) { const a = R() * 6.28; q.push({ p: [Math.sin(a) * .05, 1.25 + R() * .2, -2.10 + Math.cos(a) * .05], n: [Math.sin(a), Math.cos(a)] }); } crins(c, q, .55, .022, '#2e1c0f', { bone: 't1', seed: 8 });
    const f = []; for (let i = 0; i < 22; i++) { const a = -1.2 + 2.4 * R(); f.push({ p: [Math.sin(a) * .20, 3.24 + R() * .06, 1.68 + Math.cos(a) * .18], n: [Math.sin(a), Math.cos(a)] }); } crins(c, f, .42, .036, '#352010', { bone: 'head', tip: '#4a3421', seed: 9, flare: .35 });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1']; c.neck = ['neck1', 'head'];
  },
  comb: ([x, y, z]) => [x * .25, -1, z > 1.4 ? .15 : -.18],
  displace: (x, y, z) => { if (y < .4 || y > 2.9 || z > 1.5) return 0; const s = Math.sin(z * 17 + Math.sin(y * 3.1 + x * 4) * 1.6) * Math.sin(z * 7.3 + x * 5 + 1); return s * .010 * smooth(.4, .9, y); },
  paint(p, n, c, w) { const cil = oeil(p, w, [.352, 2.475, 2.160], .046); if (w.mat || w.fur < .05) return cil > .1 ? mixc(c, [.14, .10, .07], cil) : c; const [x, y, z] = p; let v = mixc(c, [.60, .46, .31], smooth(2.2, 3.2, y) * .45 * clamp(n[1] + .4)); v = mixc(v, [.17, .10, .06], smooth(1.6, .7, y) * .45); return v; },
  glslLight: 'if(mid==5.) reflectedLight.indirectSpecular*=.1;',
  glsl: `if(mid==0.){ float s=texture(uN3,P*vec3(9.,1.3,9.)).r, s2=texture(uN3,P*vec3(30.,3.4,30.)).r; base*=(.70+.62*s)*(.50+.95*s2); } ${crinGlsl}`,
  animate(c, dt, s) { const B = c.B, t = c.t, ro = s.act('roar'), ch = c.charge_ = damp(c.charge_ ?? 0, s.sp > 3.2 ? 1 : 0, 3, dt); ['tr0', 'tr1', 'tr2', 'tr3'].forEach((n, i) => { rx(B[n], .05 * Math.sin(t * 1.1 - i * .7) + (ro >= 0 ? -Math.sin(Math.PI * ro) * [.5, .5, .55, .6][i] : 0) - ch * [.12, .2, .25, .3][i]); rz(B[n], (.07 + .05 * i) * Math.sin(t * .8 - i * .6)); ry(B[n], c.turnS * .05); }); rx(B.head, ch * .16); }
};

/** Lion des cavernes : plus grand que l'actuel, sans crinière (peintures de Chauvet), robe pâle d'hiver */
export const lion = {
  id: 'lion', file: 'glaciaire', skin: 'fur', col: '#b59a72', rough: .75, res: 80, k: .08, bump: .5, fur: { len: .020, density: 400, droop: .7 },
  anim: { stride: 1.5, bob: .04, lift: .17, crouch: .04, tailSway: .16, legSway: .08, jawOpen: .75, skullOpen: .15, lunge: .45, roarUp: .1, lookK: .7, hipYaw: .03, dieRoll: 1.5, dieSink: .45 },
  fine: { min: [-.18, .76, .62], max: [.18, 1.24, 1.26], k: 2.4 }, preview: { faceD: .42, faceZ: .1, face: [.6, .1, .8] },
  build(c) {
    c.bone('root', null, [0, .80, -.38]); const P = '#d9c8a6';
    c.tube([[0, .800, -.64, .150, .86], [0, .820, -.38, .185, .84], [0, .790, -.04, .192, .84], [0, .800, .26, .222, .82], [0, .830, .48, .185, .84]], { bones: ['spine', 'chest'], at: [1, 2], parent: 'root', seg: 3 }); c.ell([.075, .800, -.54], [.095, .165, .175], { bone: 'root', m: true }); c.ell([.105, .820, .36], [.080, .195, .130], { bone: 'chest', m: true, rot: [.3, 0, 0] }); c.ell([0, .985, .30], [.060, .050, .15], { bone: 'chest' });
    c.tube([[0, .870, .46, .180, .86], [0, .950, .66, .150, .90], [0, 1.010, .80, .118, .98]], { bones: ['neck1'], parent: 'chest', seg: 3, fur: 1.5 });
    c.bone('head', 'neck1', [0, 1.02, .78]); const H = { bone: 'head', k: .04, fur: .6 };
    c.ell([0, 1.060, .865], [.108, .098, .125], H); c.tube([[0, 1.085, .930, .052, 1.1], [0, 1.050, 1.030, .046, 1.15], [0, 1.030, 1.105, .034, 1.35]], H); c.ell([.030, 1.005, 1.095], [.036, .034, .048], { ...H, m: true, k: .02, col: P }); c.ell([.075, 1.020, .940], [.040, .055, .060], { ...H, m: true }); c.ell([.050, 1.108, .985], [.026, .015, .030], { ...H, m: true, k: .02, rot: [.2, .3, -.25] });
    c.bone('jaw', 'head', [0, .985, .90]); c.tube([[0, .950, .900, .052, 1.25], [0, .940, 1.000, .040, 1.2], [0, .946, 1.085, .030, 1.2]], { bone: 'jaw', g: 'jaw', gk: .02, k: .02, col: P, fur: .5 }); c.ell([0, .9735, 1.040], [.058, .0050, .105], { sub: true, k: .008, bone: 'jaw', col: '#5a2622', mat: 'flesh', fur: 0 });
    c.ell([0, 1.036, 1.140], [.026, .017, .014], { bone: 'head', k: .008, col: '#4a2f2a', mat: 'flesh', fur: 0 }); c.eye([.0575, 1.081, 1.000], .0180, { bone: 'head', iris: '#e0a63a', look: [.50, .08, .86], shine: .05 });
    for (const [b, y, d, z, l, r] of [['head', .985, -1, 1.108, .034, .0080], ['jaw', .960, 1, 1.090, .024, .0065]]) c.spike([.030, y, z], [.029, y + d * l, z + .004], r, { bone: b, m: true, col: '#efe6d0', bend: [0, 0, .006] });
    c.ell([.088, 1.150, .840], [.036, .042, .018], { bone: 'head', m: true, k: .018, g: 'or', gk: .02, fur: .5, rot: [-.25, .45, -.35] }); c.ell([.091, 1.150, .856], [.022, .028, .012], { bone: 'head', m: true, sub: true, k: .01, fur: 0, col: '#6d5844', rot: [-.25, .45, -.35] });
    for (let i = 0; i < 6; i++) { const a = -.4 + i * .16; c.spike([.052, .998 + (i % 3) * .008, 1.118 - (i % 2) * .014], [.052 + .12 * Math.cos(a), .990 + .05 * Math.sin(a), 1.13 - i * .010], .0014, { bone: 'head', m: true, col: '#efe9dc', rs: 4, seg: 4, bend: [0, .012, .012] }); }
    c.tube([[0, .860, -.780, .046], [0, .720, -.960, .034], [0, .560, -1.100, .028], [0, .500, -1.280, .026], [0, .540, -1.420, .012]], { bones: ['t0', 't1', 't2', 't3'], parent: 'root', g: 'queue', gk: .06 }); c.ell([0, .530, -1.385], [.034, .034, .080], { bone: 't3', g: 'queue', col: '#54402c', fur: 1.5 });
    const toes = { n: 4, r: .026, spread: .85, len: .098, claw: .026, clawR: .007 };
    c.leg({ name: 'H', parent: 'root', pts: [[.100, .790, -.56, .135, .72], [.130, .545, -.400, .082, .82], [.122, .315, -.700, .038], [.122, .062, -.640, .038], [.126, .030, -.545, .036]], bulge: [1.05, 1.02, .9, 1], gk: .10, fur: .5, toes });
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.120, .770, .400, .108, .78], [.140, .555, .310, .072], [.132, .235, .385, .046], [.132, .066, .415, .044], [.136, .032, .510, .040]], bulge: [1.05, 1.08, 1, 1], gk: .09, fur: .5, toes });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3']; c.neck = ['neck1', 'head'];
  },
  comb: ([x, y, z]) => z > .5 && z < .85 && y < 1.05 ? [x, -1, -.3] : [0, -.35, -1],
  paint(p, n, c, w) { const cil = oeil(p, w, [.0585, 1.080, 1.002], .0165); if (w.mat || c[0] < .4) return c; const [x, y, z] = p, ax = Math.abs(x); let v = mixc(c, [.90, .84, .72], clamp(-n[1] * .9 + .1) * .75); if (z > .9) { v = mixc(v, [.16, .10, .07], cil * .75); v = mixc(v, [.93, .88, .78], smooth(.024, .010, Math.abs(y - 1.048)) * smooth(.03, .05, ax) * smooth(.95, 1.0, z) * .6); } return v; },
  glsl: `if(mid==0.){ float s=texture(uN3,vec3(P.x*1.1,P.y*1.6,P.z*5.5)).r; base=mix(base,base*vec3(.72,.66,.60),smoothstep(.56,.66,s)*.45*smoothstep(-.3,.4,vRestN.y+.3)); }`
};
export default cheval;
