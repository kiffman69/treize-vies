// Humain (Homo sapiens) — un seul corps paramétré : chasseur, chasseuse, passants d'aujourd'hui. Unités : mètres, hauteur ≈ 1,75.
import * as THREE from '../../vendor/three.module.js';
import { rx, ry, rz } from '../core/anim.js';
import { clamp, lerp, smooth, damp, noise3 } from '../core/noise.js';
const TAU = Math.PI * 2, SK = .56, HA = .36, LE = .80, CO = .95; // codes de matière portés par la rugosité : peau, cheveux, cuir, tissu
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), Q = () => new THREE.Quaternion(), qa = Q(), qb = Q(), qw = Q(), qr = Q(), qt = Q();
const rot = (o, z, y, x) => o.setFromAxisAngle(Z, z).multiply(qt.setFromAxisAngle(Y, y)).multiply(qt.setFromAxisAngle(X, x));
const toward = (b, k, z, y, x) => { if (b && k > .001) b.quaternion.slerp(rot(qa, z, y, x), k); };
const glc = h => { const c = new THREE.Color(h); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };

/** Géométries fusionnées à la main pour la sagaie (hampe, ligature, pointe de silex), axe +Z, poing à l'origine */
export function sagaieGeo(L = 2.1, r = .0105) {
  const h = new THREE.CylinderGeometry(r * .8, r, L, 8, 6).rotateX(Math.PI / 2); { const p = h.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.sin(p.getZ(i) * 2.6) * .006); }
  const l = new THREE.CylinderGeometry(r * 1.25, r * 1.35, .10, 8, 5).rotateX(Math.PI / 2).translate(0, 0, L / 2 - .02), s = new THREE.OctahedronGeometry(1, 1); { const p = s.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), k = z > 0 ? 1 - z * .15 : 1; p.setXYZ(i, p.getX(i) * .024 * k, p.getY(i) * .007, z * .085 + L / 2 + .09); } s.computeVertexNormals(); }
  return { hampe: h, lien: l, silex: s };
}

/** o : id, f (femme), k (carrure), skin, iris, hair, coif, barbe, tenue:'peaux'|'ville'|'manteau', couleurs…, sagaie */
function humain(o) {
  const vb = o.tenue === 'ville' ? (k => [k.r, k.g, k.b])(new THREE.Color(o.c.bas).convertLinearToSRGB()) : null;
  let Fd = null; // champ SDF courant (couleurs nettes entre vêtements)
  const F = o.f ? 1 : 0, K = o.k ?? 1, peaux = o.tenue === 'peaux', mant = o.tenue === 'manteau', C = o.c, sh = (F ? .152 : .168) * (.5 + .5 * K), hipW = F ? .098 : .090, skinHead = { bone: 'head', g: 'tete', gk: .012, col: o.skin, rough: SK, fur: 0, k: .02 };
  const hairO = { bone: 'head', g: 'cheveux', gk: .004, k: .022, col: o.hair, rough: HA, fur: o.hf ?? .5 };
  return {
    id: o.id, file: 'humain', skin: 'human', col: C.haut, rough: LE, res: o.res ?? 120, k: .03, bump: .8, detail: .5, rim: .35, aoLen: .07,
    fur: { len: .030, density: 620, droop: .55 },
    anim: { stride: 1.32, bob: .028, lift: .13, crouch: .015, stance: .82, hipYaw: 0, roll: .02, lean: .06, lookK: .75, lunge: .12, lungeZ: .01, eatDown: .25, roarUp: .1, dieRoll: 1.5, dieSink: .92, armSwing: 0, elbow: 0, breath: 1.3, tailSway: 0, legSway: 0 },
    fine: [{ min: [-.105, 1.488, -.13], max: [.105, 1.80, .16], k: 3.8 }, { min: [.31, .67, -.05], max: [.46, .915, .14], k: 3 }, { min: [-.46, .67, -.05], max: [-.31, .915, .14], k: 3 }],
    preview: { face: [.42, .02, .9], faceD: .24, faceZ: .06 }, sagaie: !!o.sagaie,
    build(c) {
      c.def.fur = 0; Fd = c.F; c.bone('root', null, [0, .95, -.01]);
      // ——— tronc (sous le vêtement)
      const e = peaux ? .009 : mant ? .020 : .012, hr = o.h2 ?? C.haut, top = { rough: peaux ? LE : CO, col: C.haut, k: .035 }, legC = { col: C.bas, rough: peaux ? LE : CO };
      c.tube([[0, .90, -.012, .098 + e * .6, 1.55 + F * .12], [0, 1.00, -.004, .096 + e, 1.46], [0, 1.10, .004, .089 * K + e, (F ? 1.30 : 1.42)], [0, 1.23, .004, .102 * K + e, (F ? 1.33 : 1.46)], [0, 1.335, -.006, .101 * K + e, (F ? 1.34 : 1.48)], [0, 1.415, -.022, .062 * K + e, (F ? 1.7 : 1.9)]], { bones: ['spine', 'chest'], at: [0, 2], parent: 'root', seg: 3, ...top });
      if (peaux) c.ell([0, .905, -.040], [.128, .095, .088], { bone: 'root', ...top, k: .05 }); else c.ell([.066, .905, -.062], [.078, .080, .068], { bone: 'root', m: true, k: .05, ...(mant ? top : legC) });
      if (!F) c.ell([.068, 1.325, .070], [.080, .055, .040 * K], { bone: 'chest', m: true, ...top, k: .05 }); else c.ell([.068, 1.285, .078], [.056, .054, .050], { bone: 'chest', m: true, ...top, k: .045 });
      c.ell([.085, 1.36, -.075], [.075, .085, .040], { bone: 'chest', m: true, ...top, k: .05 }); // omoplates
      c.tube([[.028, 1.492, -.024, .026], [.085, 1.450, -.024, .028], [sh - .02, 1.408, -.018, .034 * K]], { bone: 'chest', m: true, ...top, k: .04 }); // trapèzes
      // ——— cou + tête
      c.tube([[0, 1.43, -.022, .062 - F * .008], [0, 1.50, -.008, .0555 - F * .009, .96], [0, 1.575, .006, .054 - F * .008, .94]], { bones: ['neck1'], parent: 'chest', seg: 3, g: 'tete', gk: .012, col: o.skin, rough: SK, k: .02, rootBlend: 1 });
      c.tube([[.052, 1.590, -.018, .012], [.034, 1.52, .022, .011], [.012, 1.455, .038, .010]], { bone: 'neck1', m: true, g: 'tete', col: o.skin, rough: SK, k: .02 });
      c.bone('head', 'neck1', [0, 1.560, .004]); const H = skinHead;
      c.ell([0, 1.668, .014], [.0755, .080, .0945], { ...H, k: .03 }); c.ell([0, 1.686, .056], [.060, .046, .052], { ...H, k: .03 });
      c.ell([0, 1.606, .050], [.054, .068, .050], { ...H, k: .03 });
      c.tube([[.0465 - F * .004, 1.578, .010, .013], [.0415 - F * .005, 1.554, .030, .013], [.024, 1.531, .070, .0130], [0, 1.5265, .087, .0135]], { ...H, m: true, k: .028 }); // mandibule
      c.ell([0, 1.5265, .0935], [.0175 - F * .003, .0125, .0115], { ...H, k: .016 }); // menton
      c.ell([.0455, 1.6090, .0690], [.0170, .0120, .0170], { ...H, m: true, k: .030 }); // pommettes
      c.ell([.036, 1.578, .076], [.018, .020, .014], { ...H, m: true, k: .024 }); // joues
      c.tube([[.007, 1.6540, .1010, .0058], [.028, 1.6595, .0985, .0066 - F * .0014], [.050, 1.6535, .0800, .0062]], { ...H, m: true, k: .018 }); // arcades
      c.tube([[0, 1.6520, .0990, .0050], [0, 1.6330, .1040, .0046], [0, 1.6130, .1130, .0056], [0, 1.6010, .1180, .0074 - F * .0008]], { ...H, k: .010, seg: 3 }); // nez
      c.ell([.0098 + (o.nez ?? 0), 1.5945, .1065], [.0068, .0058, .0090], { ...H, m: true, k: .006 }); // ailes
      c.ell([0, 1.562, .088], [.027, .021, .0205], { ...H, k: .018 }); // museau
      const lip = { ...H, k: .0045 }; c.tube([[0, 1.5660, .1085, .0046], [.010, 1.5668, .1055, .0043], [.0235, 1.5615, .0935, .0022]], { ...lip, m: true }); c.tube([[0, 1.5545, .1070, .0056], [.010, 1.5550, .1045, .0050], [.0225, 1.5600, .0935, .0022]], { ...lip, m: true });
      const su = { bone: 'head', sub: true, col: o.skin, rough: SK, det: .6 }; c.tube([[0, 1.5606, .1185, .0016], [.012, 1.5612, .1135, .0015], [.0245, 1.5612, .0985, .0010]], { ...su, k: .003, m: true, col: '#3a1a16' });
      c.ell([.0056, 1.5895, .1125], [.0028, .0028, .0046], { ...su, m: true, k: .003, col: '#2a1410' }); // narines
      const ey = [.0318, 1.6345, .0800]; c.ell(ey, [.0175, .0135, .0150], { ...H, m: true, k: .010 }); c.ell([ey[0] + .0002, ey[1] - .0003, .0975], [.0142, .0050 + F * .0006, .0120], { ...su, m: true, k: .0022, rot: [0, .25, -.05] });
      c.eye(ey, .0124, { bone: 'head', iris: o.iris ?? '#4a2a14', look: [.035, .03, 1], sclera: true });
      c.ell([.0765, 1.6160, .0060], [.0070, .0305, .0175], { ...H, m: true, k: .008, rot: [-.18, -.38, .10] }); c.ell([.0830, 1.6180, .0095], [.0050, .0200, .0100], { ...su, m: true, k: .004, rot: [-.18, -.38, .10] }); c.ell([.0745, 1.5895, .0100], [.0060, .0080, .0070], { ...H, m: true, k: .006 });
      coiffure(c, o, hairO, H);
      // ——— bras
      const sl = peaux ? .010 : mant ? .013 : .010, ac = { col: C.manche ?? C.haut, rough: peaux ? LE : CO };
      c.arm({ name: 'A', parent: 'chest', front: true, pts: [[sh, 1.388, -.016, .042 * K + sl], [sh + .125, 1.125, -.026, .032 * K + sl], [sh + .222, .900, .012, .0225 + sl * .9], [sh + .226, .862, .022, .017]], bulge: [1.06, 1.12, 1], gk: .040, k: .018, seg: 3, s: 1, cols: [ac.col, ac.col, ac.col, o.gant ?? o.skin], rough: ac.rough, fur: 0 });
      c.ell([sh + .014, 1.372, -.016], [.044 * K + sl * .5, .066, .049 * K + sl * .4], { bone: 'AL_0', m: true, rot: [0, 0, .42], k: .035, g: 'legAL', ...ac });
      const wx = sh + .222, skh = { col: o.gant ?? o.skin, rough: o.gant ? LE : SK, fur: 0 }; for (const s of [1, -1]) main(c, s, wx, skh, s < 0 && o.sagaie); 
      if (peaux) c.tube([[wx - .015, .934, .007, .036], [wx - .003, .906, .011, .037]], { bone: 'AL_1', m: true, g: 'poignet', gk: .004, k: .01, col: C.poil, rough: LE, fur: .55 }); else c.tube([[wx - .015, .934, .007, .0350 + sl * .4], [wx - .004, .908, .011, .0345 + sl * .4]], { bone: 'AL_1', m: true, g: 'poignet', gk: .005, k: .008, col: C.col ?? C.haut, rough: CO, fur: 0 });
      // ——— jambes + pieds
      const jl = o.ample ?? (peaux ? .010 : .012); c.leg({ name: 'H', parent: 'root', pts: [[hipW, .915, -.012, .082 + jl * .6], [hipW + .006, .500, .008, .050 + jl], [hipW + .008, .092, -.022, .033 + jl * .9], [hipW + .020, .032, .125, .012]], bulge: [1.05, 1.16, .8], gk: .05, k: .022, seg: 3, ...legC, cols: mant ? [C.haut, C.bas, C.bas, C.bas] : undefined, fur: 0 });
      c.ell([hipW + .008, .345, -.030], [.040 + jl, .100, .042 + jl], { bone: 'HL_1', m: true, g: 'legHL', k: .04, ...legC }); c.ell([hipW + .005, .510, .028], [.036 + jl, .048, .032 + jl], { bone: 'HL_1', m: true, g: 'legHL', k: .035, ...legC });
      pieds(c, o, hipW, C, peaux);
      vetements(c, o, { F, K, sh, hipW, e, top, C });
      if (o.sagaie) { const G = [-(wx - .017), .820, .030]; c.bone('sagaie', 'AR_2', G); const S = sagaieGeo(); for (const [k, col, m, r] of [['hampe', '#8a6a44', 'hard', .7], ['lien', '#3b2a1c', 'cloth', .9], ['silex', '#6d6a66', 'hard', .3]]) c.part(S[k].translate(...G), { bone: 'sagaie', col, mat: m, rough: r }); }
      c.front = ['spine', 'chest']; c.back = []; c.neck = ['neck1', 'head'];
    },
    comb: ([x, y, z]) => y > 1.47 && Math.abs(x) < .11 ? (z > .03 && y < 1.60 ? [x * 3, -1, .25] : z > .02 && y > 1.655 ? [x * 9, .9, -1] : [x * 5, -.75, y > 1.70 ? -1 : -.45]) : [0, -1, -.12],
    displace: (x, y, z) => { const ax = Math.abs(x); if (y > 1.43 || y < .13 || ax > .30 && y < .945) return 0; const arm = ax > sh + .02 + Math.max(0, 1.25 - y) * .3 ? 1 : 0, G = (c, w) => { const d = (y - c) / w; return d * d > 9 ? 0 : Math.exp(-d * d); }; const kn = G(.50, .085) + G(.19, .07) * 1.2, el = arm * G(1.125, .07) * 1.3, wa = (1 - arm) * G(1.05, .07), an = x * 17 + z * 21 + (x < 0 ? 2.4 : 0), n = Math.sin(y * 71 + 2.6 * Math.sin(an) + z * 24) * Math.sin(an * .7 + y * 13 + 1.7), m = Math.sin(x * 23 + y * 11 + 1) * Math.sin(z * 19 - y * 15); return smooth(1.43, 1.37, y) * (n * .0042 * (.22 + kn + el + wa) + m * .0026) * (o.plis ?? 1); },
    // couleur/matière nettes : on reprend la primitive la plus proche au lieu du fondu large du moteur
    paint(p, n, c, w) { const L = Fd.p, D = Fd.D; let dm = 9, W = 0, rg = 0, fu = 0, r0 = 0, r1 = 0, r2 = 0, cav = null; for (let i = 0; i < L.length; i++) if (!L[i].sub && D[i] < dm) dm = D[i]; for (let i = 0; i < L.length; i++) { const P = L[i]; if (P.sub) { if (D[i] < .0022) cav = P; continue; } if (D[i] - dm > .02) continue; const k = Math.exp((dm - D[i]) / .0024), t = P.ca ? lerp(P.t0, P.t1, P.t) : 0; W += k; rg += P.rough * k; fu += P.fur * k; r0 += (P.ca ? lerp(P.ca[0], P.cb[0], t) : P.col[0]) * k; r1 += (P.ca ? lerp(P.ca[1], P.cb[1], t) : P.col[1]) * k; r2 += (P.ca ? lerp(P.ca[2], P.cb[2], t) : P.col[2]) * k; } D.fill(9); if (cav) { w.rough = cav.rough; w.fur = 0; return cav.col; } w.rough = rg / W; w.fur = fu / W; if (vb && w.rough > .9 && p[1] < .908 && p[1] > .6 && Math.abs(p[0]) < .25) return vb; const t = w.rough > .7 ? .82 + .18 * smooth(-.6, .5, n[1]) : 1; return [r0 / W * t, r1 / W * t, r2 / W * t]; },
    glsl: peauGlsl(o, peaux),
    glslLight: `if(mid==0.&&vMat.y<.66&&vMat.y>.5){ vec3 Lq=normalize((viewMatrix*vec4(uSunDir,0.)).xyz); float wr=saturate((dot(normal,Lq)+.35)/1.35)-saturate(dot(normal,Lq)); reflectedLight.directDiffuse+=gAlb*vec3(1.,.42,.26)*uSunCol*wr*.55; }`,
    animate: bouge
  };
}

/** Main à 5 doigts ; poing fermé autour de la hampe si `poing` */
function main(c, s, wx, m, poing) {
  const b = s > 0 ? 'AL_2' : 'AR_2', g = s > 0 ? 'mainL' : 'mainR', f = p => [p[0] * s, p[1], p[2], p[3]], O = { bone: b, g, gk: .014, k: .007, seg: 2, ...m };
  c.ell([(wx + .003) * s, .850, .028], [.0135, .040, .034], { ...O, k: .012 }); c.ell([(wx - .004) * s, .865, .050], [.0125, .024, .015], { ...O, k: .012, rot: [.5, 0, 0] });
  const zs = [.053, .036, .0185, .002], ls = [.92, 1, .94, .76], y0 = .824;
  if (poing) { zs.forEach((z, i) => { const l = ls[i]; c.tube([[wx + .004, y0 + .004, z, .0092], [wx + .002, y0 - .024 * l, z, .0090], [wx - .018, y0 - .033 * l, z, .0084], [wx - .034, y0 - .020 * l, z, .0080], [wx - .034, y0 + .002, z, .0070]].map(f), O); }); c.tube([[wx - .004, .869, .058, .0115], [wx - .018, .849, .070, .0100], [wx - .032, .833, .062, .0085], [wx - .036, .823, .048, .0070]].map(f), O); return; }
  zs.forEach((z, i) => { const l = ls[i] * .92; c.tube([[wx + .004, y0 + .006, z, .0092], [wx + .002, y0 - .032 * l, z + .002 - i * .0008, .0084], [wx - .008, y0 - .060 * l, z + .003 - i * .001, .0074], [wx - .021, y0 - .080 * l, z + .003 - i * .001, .0062]].map(f), O); });
  c.tube([[wx - .002, .875, .050, .0125], [wx - .009, .849, .070, .0108], [wx - .016, .823, .079, .0092], [wx - .022, .803, .080, .0072]].map(f), O);
}

function pieds(c, o, hx, C, peaux) {
  const g = 'legHL', b = 'HL_2', x = hx + .010, bo = { bone: b, m: true, g, k: .022, col: C.pied, rough: LE, fur: 0 };
  c.ell([x, .046, -.040], [.036, .040, .038], bo); c.ell([x + .005, .050, .038], [.037, .043, .072], bo); c.ell([x + .012, .034, .118], [.043, .029, .058], bo);
  c.ell([x, .110, -.020], [.044, .046, .046], { ...bo, k: .03 });
  if (peaux) { c.tube([[hx + .007, .110, -.020, .047], [hx + .007, .22, -.022, .056], [hx + .007, .335, -.022, .062]], { bone: 'HL_1', m: true, g: 'botte', gk: .004, k: .02, col: C.poil2 ?? C.poil, rough: LE, fur: .75 }); }
  else { const so = { ...bo, col: C.semelle ?? '#e9e6de', rough: CO, g: 'semelle', gk: .003, k: .02 }; c.tube([[x, .016, -.050, .0165, 2.35], [x + .004, .015, .040, .0160, 2.45], [x + .013, .015, .135, .0155, 2.55]], so); if (o.basket) { c.tube([[x + .030, .060, .000, .006], [x + .044, .045, .050, .005], [x + .046, .052, .085, .004]], { ...so, col: o.basket, g: 'bande', k: .004 }); for (let i = 0; i < 3; i++) c.tube([[x - .016, .083 - i * .010, .040 + i * .022, .0036], [x + .024, .083 - i * .010, .040 + i * .022, .0036]], { ...so, g: 'lacets', k: .003, col: '#f4f1ea' }); } }
}

function coiffure(c, o, H, S) {
  const cap = (d = 0) => { c.ell([0, 1.680, .000], [.0835 + d, .0840 + d, .1000 + d], H); c.ell([0, 1.640, -.030], [.0775 + d, .072, .0720 + d], H); };
  const long = (pts, x = {}) => c.tube(pts, { ...H, g: 'meche', gk: .004, bone: undefined, bones: ['meche1', 'meche2'], at: [0, Math.min(2, pts.length - 2)], parent: 'head', seg: 3, ...x });
  if (o.coif === 'longs') { cap(.004); c.tube([[.066, 1.672, .030, .022], [.078, 1.625, -.014, .021], [.076, 1.560, -.036, .021], [.070, 1.495, -.044, .015], [.066, 1.445, -.046, .007]], { ...H, m: true, seg: 2, k: .02 }); long([[0, 1.655, -.066, .050, 1.22], [0, 1.575, -.078, .046, 1.28], [0, 1.490, -.094, .037, 1.40], [.006, 1.405, -.114, .026, 1.35], [.010, 1.340, -.118, .007, 1.3]]); c.tube([[.020, 1.752, -.020, .010], [.035, 1.742, .040, .011], [.050, 1.716, .076, .008]], { ...H, m: true }); c.part(new THREE.CylinderGeometry(.0045, .003, .16, 7).rotateZ(1.35).translate(.0, 1.722, -.105), { bone: 'head', col: '#e4d8bd', rough: .45 }); c.ell([0, 1.722, -.098], [.030, .026, .028], H); }
  else if (o.coif === 'tresse') { cap(.003); c.tube([[.050, 1.728, .062, .013], [.076, 1.690, .030, .015], [.080, 1.640, -.006, .015], [.066, 1.590, -.040, .016]], { ...H, m: true, seg: 2, k: .016 }); const P = [...Array(9)].map((_, i) => { const t = i / 8; return [Math.sin(i * 0) * .0, 1.600 - t * .30, -.082 - Math.sin(t * 2.2) * .050, (i % 2 ? .0175 : .0245) * (1 - t * .35), 1.15]; }); long(P, { at: [0, 4], k: .008, seg: 2 }); c.tube([[0, 1.312, -.120, .015], [0, 1.300, -.121, .015]], { bone: 'meche2', g: 'lien', gk: .002, col: '#b8452c', rough: LE, fur: 0 }); }
  else if (o.coif === 'court') { cap(-.004); c.ell([0, 1.718, .036], [.060, .030, .060], { ...H, k: .03 }); for (let i = 0; i < 9; i++) { const a = -.9 + i * .22, z = .062 - (i % 3) * .034; c.tube([[Math.sin(a) * .050, 1.744 - Math.abs(a) * .012, z - .02, .010], [Math.sin(a + .15) * .052, 1.752 - Math.abs(a) * .016, z, .009], [Math.sin(a + .35) * .054, 1.746 - Math.abs(a) * .018, z + .022, .004]], { ...H, k: .008, seg: 2 }); } c.ell([.0735, 1.650, .018], [.006, .032, .030], { ...H, m: true, fur: .2 }); }
  else if (o.coif === 'carre') { cap(.003); c.tube([[.012, 1.756, .052, .012], [.062, 1.712, .060, .015], [.077, 1.640, .036, .016], [.076, 1.575, .026, .017], [.066, 1.532, .030, .009]], { ...H, m: true, seg: 3 }); c.tube([[0, 1.66, -.075, .046, 1.6], [0, 1.590, -.075, .044, 1.75], [0, 1.535, -.066, .026, 2.3]], { ...H, k: .03 }); }
  else if (o.coif === 'degarni') { c.ell([0, 1.640, -.018], [.0815, .062, .0860], { ...H, k: .015, fur: .3 }); c.ell([.0735, 1.640, .012], [.006, .026, .026], { ...H, m: true, fur: .2 }); }
  if (o.barbe) { const b = { ...H, g: 'barbe', gk: .003, k: .016, fur: o.barbe, col: o.barbeC ?? o.hair }; c.tube([[.058, 1.612, .012, .0125], [.0535, 1.562, .026, .0150], [.034, 1.528, .070, .0165], [0, 1.5170, .0905, .0175]], { ...b, m: true }); c.ell([0, 1.5320, .0960], [.0190, .0140, .0100], b); c.tube([[0, 1.5745, .1085, .0040], [.014, 1.5715, .1050, .0052], [.029, 1.5560, .0900, .0060], [.032, 1.5390, .0820, .0070]], { ...b, m: true, k: .008, fur: o.barbe * .45 }); }
}

function vetements(c, o, { F, K, sh, hipW, e, top, C }) {
  const ring = (y, z, a, b, r, x = {}, tilt = 0) => c.tube([...Array(13)].map((_, i) => { const t = i / 12 * TAU; return [Math.sin(t) * a, y - Math.cos(t) * tilt, z + Math.cos(t) * b, r]; }), { seg: 1, k: .006, ...x });
  const jupe = (y1, ra, rb, col, rough, kb = .55) => { const go = s => { const L = s > 0 ? 'HL_0' : 'HR_0', bi = c.bi, n = 3; for (let i = 0; i < n; i++) { const f = t => [s * lerp(.050, hipW * (o.tenue === 'peaux' ? .74 : .86), t), lerp(.97, y1, t), lerp(-.006, -.004, t), lerp(ra, rb, t)], A = f(i / n), Bp = f((i + 1) / n); c._prim({ kind: 0, a: A.slice(0, 3), b: Bp.slice(0, 3), ra: A[3], rb: Bp[3], flat: true, sa: .78, sb: .80, n: [1, 0, 0], w: v => { const u = (i + v) / n, x = kb * u; return [bi.root, 1 - x, bi[L], x]; } }, { col, rough, k: .05, fur: 0 }); } }; go(1); go(-1); };
  if (o.tenue === 'peaux') {
    c.bone('HL_0', 'root', [hipW, .915, -.012], true); jupe(.655, .120, .158, C.haut, LE, .62);
    { const P = [], N = [], U = [], I = [], bs = [], n = 58; for (let i = 0; i < n; i++) { const t = i / n * TAU + (i % 3) * .02, l = .055 + ((i * 7) % 5) * .008, X0 = Math.sin(t) * .176, Z0 = -.006 + Math.cos(t) * .148, dx = Math.cos(t) * .0048, dz = -Math.sin(t) * .0048; for (const f of [1, -1]) { const b = P.length / 3; for (const [k, y, w] of [[1, .645, 1], [1.05, .645 - l * .5, .9], [1.06, .645 - l, .45]]) for (const q of [-1, 1]) { P.push(X0 * k + dx * q * w, y, Z0 * k + dz * q * w); N.push(Math.sin(t) * f, .15, Math.cos(t) * f); bs.push([X0, .66, Z0]); } for (const o2 of [0, 2]) f > 0 ? I.push(b + o2, b + o2 + 2, b + o2 + 1, b + o2 + 1, b + o2 + 2, b + o2 + 3) : I.push(b + o2, b + o2 + 1, b + o2 + 2, b + o2 + 1, b + o2 + 3, b + o2 + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const k = new THREE.Color(C.frange ?? '#5c3d26').convertLinearToSRGB(); c.parts.push({ g, auto: true, base: i => bs[i], col: [k.r, k.g, k.b], mat: 4, rough: .85, det: 1, emi: 0 }); }
    ring(1.030, .000, .143 * (.5 + .5 * K), .110, .0135, { bone: 'spine', g: 'ceinture', gk: .004, col: C.ceint, rough: LE, fur: 0 });
    c.ell([-.166, .945, .062], [.040, .056, .040], { bone: 'root', g: 'sac', gk: .004, k: .012, col: C.sac, rough: LE, fur: 0, rot: [0, .9, 0] });
    // pèlerine de fourrure
    const fu = { bone: 'chest', g: 'pele', gk: .006, k: .035, col: C.poil, rough: LE, fur: 1 }; c.tube([[0, 1.450, -.088, .030], [.070, 1.455, -.070, .031], [.092, 1.450, -.012, .028], [.070, 1.428, .050, .025], [.030, 1.385, .094, .021], [.012, 1.340, .112, .013]], { ...fu, m: true, k: .02, seg: 2 });
    c.ell([0, 1.365, -.100], [.145 * K, .095, .036], fu); c.ell([sh - .040, 1.405, -.028], [.078, .034, .074], { ...fu, m: true, rot: [0, 0, -.50] }); c.ell([0, 1.280, -.098], [.090 * K, .080, .026], { ...fu, col: C.poil2 ?? C.poil });
    // carquois de sagaies en travers du dos
    if (o.carquois) { const d = [.50, .86, .02], p0 = [-.115, 1.13, -.165], at = t => p0.map((v, i) => v + d[i] * t); c.tube([[...at(-.10), .034], [...at(.06), .038], [...at(.24), .040]], { bone: 'chest', g: 'carq', gk: .004, k: .01, col: C.sac, rough: LE, fur: 0 }); for (const [a, b2, L] of [[0, .008, .56], [.016, -.010, .50], [-.014, -.008, .60]]) { const A = at(.18), B = at(L); c.part(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(A[0] + a, A[1], A[2] + b2), new THREE.Vector3(B[0] + a * 1.6, B[1], B[2] + b2 * 1.6)), 2, .0062, 6), { bone: 'chest', col: '#8a6a44', rough: .7 }); const T = at(L + .10); c.spike([B[0] + a * 1.6, B[1], B[2] + b2 * 1.6], [T[0] + a * 1.8, T[1], T[2] + b2 * 1.8], .013, { bone: 'chest', flat: .35, col: '#77736c', prof: t => Math.sin(Math.PI * (.22 + .78 * t)) }); } }
    // collier de dents
    for (let i = 0; i < 7; i++) { const a = (i - 3) * .27, x = Math.sin(a) * .074, y = 1.368 + Math.pow(Math.abs(i - 3) / 3, 1.6) * .052, z = .128 - Math.pow(Math.abs(i - 3) / 3, 2) * .036; c.spike([x, y, z], [x * 1.04, y - (i === 3 ? .034 : .025), z + .004], .0046, { bone: 'chest', col: '#e9dfc6' }); }
  } else if (o.tenue === 'manteau') {
    c.bone('HL_0', 'root', [hipW, .915, -.012], true); jupe(o.long ?? .60, .120, .152, C.haut, CO, .72);
    c.tube([[.004, 1.36, .118, .011], [.045, 1.42, .095, .015], [.080, 1.468, .030, .018], [.060, 1.485, -.050, .018], [0, 1.482, -.076, .018]], { bone: 'chest', m: true, g: 'col', gk: .004, k: .012, col: C.haut, rough: CO, fur: 0 });
    if (C.echarpe) { ring(1.482, -.004, .074, .074, .025, { bone: 'neck1', g: 'echarpe', gk: .003, col: C.echarpe, rough: CO, fur: .10 }, .014); c.tube([[.030, 1.462, .078, .024, 1.3], [.042, 1.38, .128, .021, 1.6], [.046, 1.27, .138, .019, 1.8], [.048, 1.18, .134, .016, 1.8]], { bone: 'chest', g: 'echarpe', col: C.echarpe, rough: CO, k: .01, fur: .1, seg: 2 }); }
    for (let i = 0; i < 4; i++) c.part(new THREE.SphereGeometry(.0085, 8, 6).scale(1, 1, .5).translate(.012, 1.30 - i * .095, .137 - i * .006), { bone: i < 2 ? 'chest' : 'spine', col: '#2b2622', rough: .4 });
    if (o.sacBand) { c.tube([[-.075, 1.462, -.02, .011], [-.03, 1.36, .132, .011], [.04, 1.22, .140, .011], [.11, 1.08, .115, .011], [.178, .97, .03, .011]], { bone: 'chest', g: 'bandou', gk: .003, k: .006, col: o.sacBand, rough: LE, fur: 0 }); c.ell([.198, .915, .010], [.034, .076, .098], { bone: 'root', g: 'sac', gk: .003, col: o.sacBand, rough: LE, fur: 0 }); }
  } else { // blouson à capuche + sac à dos
    ring(.932, -.008, .166, .126, .0190, { bone: 'root', g: 'cote', gk: .006, col: C.cote ?? C.haut, rough: CO, fur: 0 });
    c.tube([[0, 1.452, -.095, .036, 1.5], [.055, 1.468, -.080, .032], [.088, 1.474, -.022, .023], [.062, 1.462, .042, .017], [.018, 1.428, .084, .013]], { bone: 'chest', m: true, g: 'capuche', gk: .005, k: .014, seg: 2, col: C.col ?? C.haut, rough: CO, fur: 0 }); c.ell([0, 1.405, -.110], [.090, .066, .036], { bone: 'chest', g: 'capuche', k: .03, col: C.col ?? C.haut, rough: CO, fur: 0 });
    for (const s of [1, -1]) c.part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.020, 1.425, .098], [.024, 1.36, .121], [.022, 1.30, .126], [.023, 1.265, .126]].map(p => new THREE.Vector3(p[0] * s, p[1], p[2]))), 8, .0026, 5), { bone: 'chest', col: '#efe9dc', mat: 'cloth', rough: .9 });
    if (o.sacDos) { const s = { bone: 'chest', g: 'sacdos', gk: .004, k: .045, col: o.sacDos, rough: CO, fur: 0 }; c.ell([0, 1.29, -.175], [.128, .115, .070], s); c.ell([0, 1.16, -.172], [.136, .120, .080], s); c.ell([0, 1.115, -.235], [.098, .072, .034], { ...s, k: .015 }); c.tube([[.075, 1.40, -.135, .016], [.100, 1.468, -.050, .017], [.105, 1.425, .055, .017], [.115, 1.30, .108, .015], [.140, 1.17, .070, .013], [.135, 1.08, -.09, .012]], { bone: 'chest', m: true, g: 'bretelle', gk: .003, k: .008, seg: 2, col: o.sacDos2 ?? o.sacDos, rough: CO, fur: 0 }); }
  }
}

/** Détails de surface : sourcils, cils, lèvres, rougeurs, coutures, perles, tissage, mèches */
function peauGlsl(o, peaux) {
  const F = o.f ? 1 : 0; return /* glsl */`if(mid==0.){ vec3 q=P*uExt; float rg=vMat.y, cl=smoothstep(.66,.72,rg), hr=1.-smoothstep(.42,.50,rg), sk=clamp(1.-cl-hr,0.,1.); float ax=abs(q.x);
   if(hr>.01){ vec3 d=q.y>1.70?vec3(70.,26.,16.):vec3(80.,13.,60.); float a=texture(uN3,q*d*.5).a, b=texture(uN3,q*d*1.3+.3).r; base=mix(base,base*(.35+1.15*a*b*1.6)+${glc(o.hair)}*.10*b,hr); rgh=mix(rgh,.40,hr); float hh=a; gHd+=vec2(dFdx(hh),dFdy(hh))*2.2*hr; }
   if(sk>.01){ float n=texture(uN3,q*9.).r, m=texture(uN3,q*70.).a, fz=smoothstep(.030,.062,q.z)*step(1.5,q.y); vec3 HC=${glc(o.sourcil ?? o.hair)}*.75;
     float red=0.; red+=.9*exp(-dot(q-vec3(0.,1.598,.124),q-vec3(0.,1.598,.124))/.00016); red+=.55*exp(-(pow(ax-.046,2.)+pow(q.y-1.598,2.))/.00030)*fz; red+=.8*smoothstep(.074,.080,ax)*step(1.58,q.y); red+=.55*step(q.y,.80)*smoothstep(.05,.0,abs(q.y-.735)); base*=mix(vec3(1.),vec3(1.10,.80,.74),clamp(red,0.,1.)*sk);
     base*=.90+.20*n; rgh=mix(rgh,.50-.10*exp(-ax*ax/.0012)*fz,sk);
     if(q.y>1.49){
       float bx=(ax-.0095)/.0410, cb=clamp(bx,0.,1.), by=1.6535+.0080*sin(cb*2.35), th=mix(${F ? '.0024' : '.0036'},.0014,cb); float br=smoothstep(th*1.5,th*.45,abs(q.y-by+(m-.5)*.0022))*smoothstep(-.04,.10,bx+(m-.5)*.1)*smoothstep(1.06,.86,bx)*fz; base=mix(base,HC,br*(.62+.38*m)*sk);
       vec2 e=vec2((ax-.0320)/.0146,(q.y-1.6343+(ax-.032)*.05)/.0060); float er=length(e); float lid=smoothstep(1.45,1.02,er)*fz; base*=1.-lid*(e.y>0.?.80:.30)*sk; base=mix(base,base*vec3(.82,.72,.70),smoothstep(2.9,1.3,length(e*vec2(.8,.62)))*fz*.32);
       float ly=q.y-1.5606-ax*ax*1.2, lw=1.-pow(ax/.0255,2.); float up=smoothstep(.0076,.0056,ly+(.0014*smoothstep(.006,0.,ax)))*step(0.,ly), dn=smoothstep(-.0098,-.0076,ly)*step(ly,0.); float lp=(up+dn)*smoothstep(0.,.25,lw)*step(0.,lw)*smoothstep(.07,.09,q.z); base=mix(base,${glc(o.levres ?? '#8a4a3c')}*(.85+.3*m),lp*.72); rgh=mix(rgh,.36,lp); base*=1.-.72*smoothstep(.0013,.0002,abs(ly))*step(0.,lw)*step(.08,q.z);
       ${o.ombre ? `float bb=smoothstep(1.585,1.560,q.y+(n-.5)*.02+smoothstep(.03,.06,ax)*-.02)*smoothstep(-.01,.03,q.z)*(1.-lp)*smoothstep(1.492,1.51,q.y); base=mix(base,HC*1.2,bb*${o.ombre.toFixed(2)}*(.6+.5*m));` : ''}
       ${o.ocre ? `float st=max(smoothstep(.0032,.0020,abs(q.y-1.6055+ax*.10)),smoothstep(.0032,.0020,abs(q.y-1.5945+ax*.10)))*smoothstep(.026,.032,ax)*smoothstep(.062,.054,ax)*fz*step(.02,q.z); base=mix(base,vec3(.46,.09,.035),st*(.55+.45*n));` : ''}
     }
   }
   if(cl>.01){ float a=texture(uN3,q*3.1).r, b=texture(uN3,q*12.).r, d=texture(uN3,q*42.).a;
     ${peaux ? `base*=.66+.50*a+.22*b; float wear=smoothstep(.55,.75,b)*.18; base=mix(base,base*1.5+.02,wear); rgh=mix(rgh,.92-.18*a,cl); float h=b*1.2+d*.22; gHd+=vec2(dFdx(h),dFdy(h))*.8*cl;
     { float bt=step(.12,q.y)*step(q.y,.345)*step(ax,.24); float an2=atan(q.x-sign(q.x)*.097,q.z+.021); float l1=abs(fract((q.y-.12)*11.+an2*.159)-.5), l2=abs(fract((q.y-.12)*11.-an2*.159)-.5); float lc=smoothstep(.10,.06,min(l1,l2)); base=mix(base,vec3(.030,.018,.012),bt*lc*.85*cl); gHd+=vec2(dFdx(lc),dFdy(lc))*4.*bt; }
     float tun=step(.63,q.y)*step(q.y,1.46)*step(ax,.17); float seam=min(abs(ax-.118-.02*sin(q.y*9.)),q.z<0.&&q.y>1.05?ax:9.); float da=step(.42,fract(q.y*46.)); base*=1.-.55*tun*smoothstep(.0052,.0022,seam)*cl; base=mix(base,vec3(.42,.30,.17),tun*smoothstep(.0085,.0060,abs(seam-.0035))*da*cl*.55);
     float rw=0.; for(int i=0;i<3;i++){ float y0=.700+float(i)*.024; float an=atan(q.x,q.z)*22.; vec2 g=vec2(fract(an)-.5,(q.y-y0)*56.); rw=max(rw,smoothstep(.30,.20,length(g))); } base=mix(base,vec3(.72,.64,.48),rw*step(q.y,.77)*step(.67,q.y)*step(ax,.21)*cl); rgh=mix(rgh,.35,rw*step(q.y,.77)*step(.67,q.y)*step(ax,.21)*cl);`
      : `float aa=1.-smoothstep(.2,.7,fwidth(q.y*420.)); float jean=step(q.y,.90)*step(.075,q.y)*step(ax,.24); float tw=sin((q.x+q.z)*900.+q.y*900.)*.5+.5; base*=.82+.22*a+.16*b; base*=mix(1.,.86+.22*tw,aa*jean); ${o.jean ? `float zp=step(q.y,1.40)*step(.93,q.y)*step(0.,q.z); base=mix(base,vec3(.62,.60,.55)*(.6+.5*step(.5,fract(q.y*160.))),zp*smoothstep(.0052,.0036,ax)); base*=1.-.5*zp*smoothstep(.0025,.0,abs(ax-.0085)); base=mix(base,base*1.75+vec3(.012,.016,.022),jean*(.55*smoothstep(.10,.0,abs(q.x>0.?q.x-.10:q.x+.10)-.0)*smoothstep(.02,.06,q.z)*smoothstep(.30,.55,q.y)*b+.18*b)); float sm=smoothstep(.004,.002,abs(ax-.172+(.9-q.y)*.05)); base=mix(base,vec3(.35,.20,.07),0.*sm*jean);` : ''} rgh=mix(rgh,.93,cl); float h=b*1.1+d*.18+tw*.10*aa; gHd+=vec2(dFdx(h),dFdy(h))*.7*cl;`} }
  }`;
}

/** Marche, course, lancer, repos : bras, épaules, sagaie, cheveux. c.assis (0..1) = accroupi près du feu */
function bouge(c, dt, s) {
  const B = c.B, sc = c.obj.scale.x, LL = (c.legLen || .9) * sc, sp = s.sp, w = clamp(sp / (LL * 1.1)), run = smooth(.75, 1.5, sp / Math.sqrt(9 * LL + .001)), cy = c.cycle * TAU, cs = Math.cos(cy - .25), t = c.t, lance = !!c.spec.sagaie, thr = s.act('throw'), bi = s.act('bite'), hi = s.act('hit'), di = s.act('die'), ch = s.act('cheer');
  c.wS = damp(c.wS ?? 0, w, 7, dt); const W = c.wS, idle = 1 - W;
  ry(B.chest, cs * (.09 + .10 * run) * W); ry(B.spine, -Math.sin(cy) * .03 * W); rx(B.spine, .02 + run * .10 + idle * .012 * Math.sin(t * 1.3)); rz(B.spine, idle * .022 * Math.sin(t * .45)); ry(B.neck1, -cs * (.07 + .08 * run) * W); rx(B.head, -run * .12);
  const amp = lerp(.40, .72, run) * W, eb = lerp(lerp(.16, .28, W), 1.45, run);
  for (const L of c.arms) { const sd = L.side, ph = cs * sd, [a, b, h] = L.b, sg = lance && sd < 0, k = sg ? .42 : 1; a.quaternion.identity(); b.quaternion.identity(); h.quaternion.identity();
    rz(a, sd * (-.36 + .05 * run + idle * .015 * Math.sin(t * 1.3))); rz(h, sd * .36); rx(a, ph * amp * k + .02 - (sg ? .10 * W : 0) + run * .12); rx(b, -(sg ? lerp(1.32, lerp(.42, .85, run), W) : eb + Math.max(0, -ph) * amp * .55)); if (sg) { rz(a, sd * .10 * idle); rx(h, .10); } else rx(h, -.05 - .1 * run); }
  let tilt = lerp(1.52, lerp(.30, .16, run) + .03 * Math.sin(cy * 2) * W, smooth(.05, .5, W)), hide = 1;
  if (thr >= 0) { const a = smooth(0, .24, thr) * (1 - smooth(.34, .46, thr)), r = smooth(.34, .46, thr) * (1 - smooth(.62, 1, thr)); ry(B.chest, -.62 * a + .55 * r); rx(B.spine, -.16 * a + .30 * r); ry(B.spine, -.18 * a + .2 * r); rz(B.spine, -.10 * a + .06 * r);
    toward(B.AR_0, a, -1.45, -1.25, 0); toward(B.AR_1, a, 0, 0, -1.75); toward(B.AR_0, r, -.45, -.2, -1.55); toward(B.AR_1, r, 0, 0, -.18); toward(B.AL_0, a, .25, 0, -1.45); toward(B.AL_1, a, 0, 0, -.12); toward(B.AL_0, r, .55, 0, .35); tilt = lerp(tilt, .06, Math.max(a, r)); if (lance && thr > .42) { c.vide = .55; } }
  if (bi >= 0) { const k = Math.sin(Math.PI * clamp(bi)); rx(B.spine, .42 * k); toward(B.AL_0, k, .10, 0, -1.25); toward(B.AL_1, k, 0, 0, -.55); }
  if (hi >= 0) { const k = Math.sin(Math.PI * hi); rx(B.spine, -.25 * k); toward(B.AL_0, k * .8, .9, 0, -.8); toward(B.AR_0, k * .5, -.7, 0, -.5); }
  if (ch >= 0) { const k = smooth(0, .2, ch) * (1 - smooth(.8, 1, ch)); toward(B.AR_0, k, -.35, 0, -2.75 + .15 * Math.sin(t * 11)); toward(B.AR_1, k, 0, 0, -.35); rx(B.head, -.2 * k); tilt = lerp(tilt, 1.35, k); }
  if (di >= 0) { const k = smooth(0, .6, di); toward(B.AL_0, k, .9, 0, -.5); toward(B.AR_0, k, -.6, 0, -.9); }
  if (c.assis > .01) { const k = c.assis; c.list[0].position.y -= .60 * k; for (const n of ['L', 'R']) { const d = n === 'L' ? 1 : -1; toward(B[`H${n}_0`], k, d * .10, 0, -1.98); toward(B[`H${n}_1`], k, 0, 0, 2.30); toward(B[`H${n}_2`], k, 0, 0, -.30); toward(B[`A${n}_0`], k, d * .12, 0, -.85 + .05 * Math.sin(t * .8 + d)); toward(B[`A${n}_1`], k, 0, 0, -.85); } rx(B.spine, .26 * k); rx(B.neck1, -.12 * k); }
  // sagaie : garde sa direction dans le monde, disparaît le temps d'en reprendre une
  if (B.sagaie) { if (c.vide > 0) { c.vide -= dt; hide = .001; } c.hideS = c.vide > 0 ? 0 : damp(c.hideS ?? 1, 1, 14, dt); const z = Math.max(.001, c.hideS) * (c.sansArme ? .001 : 1); B.sagaie.scale.setScalar(z); c.tiltS = damp(c.tiltS ?? tilt, tilt, thr >= 0 ? 30 : 9, dt); c.obj.getWorldQuaternion(qw); B.sagaie.parent.getWorldQuaternion(qb).invert(); B.sagaie.quaternion.copy(qb).multiply(qw).multiply(qr.setFromAxisAngle(X, -c.tiltS)); }
  // cheveux longs : retard et balancement
  if (B.meche1) { const v = clamp(sp / 5) * .5; c.mS = damp(c.mS ?? 0, v, 4, dt); rx(B.meche1, c.mS * .55 + Math.sin(cy * 2) * .06 * W); ry(B.meche1, -c.turnS * .05); rz(B.meche1, Math.sin(cy) * .10 * W); if (B.meche2) { rx(B.meche2, c.mS * .5 + Math.sin(cy * 2 - .9) * .10 * W); rz(B.meche2, Math.sin(cy - .8) * .16 * W); } }
}

const PEAUX = { haut: '#a3906f', bas: '#4e3b2b', pied: '#4a3324', poil: '#86643f', poil2: '#5c432c', ceint: '#33241a', sac: '#6e4326', frange: '#5a3a22' };
export const sapiens = humain({ id: 'sapiens', tenue: 'peaux', skin: '#80563f', hair: '#2b1d15', iris: '#3b2212', levres: '#7a4034', coif: 'longs', barbe: .30, sagaie: true, carquois: true, ocre: true, k: 1.03, c: PEAUX });
export const chasseuse = humain({ id: 'chasseuse', tenue: 'peaux', f: 1, k: .92, skin: '#7f5237', hair: '#1c120c', iris: '#3b2212', levres: '#80433a', coif: 'tresse', sagaie: true, ocre: true, c: { ...PEAUX, haut: '#8b7a62', bas: '#44352a', poil: '#7a5d42', poil2: '#b79d78', sac: '#4f3320' } });
export const moderne = humain({ id: 'moderne', tenue: 'ville', skin: '#d9a98a', hair: '#3a2416', iris: '#5a7a66', levres: '#b06a5c', coif: 'court', hf: .22, ombre: .20, basket: '#1f6f82', jean: true, sacDos: '#2c3238', sacDos2: '#22272c', c: { haut: '#1c7384', bas: '#39465c', pied: '#f0ede6', semelle: '#f3efe6', col: '#e6dfd0', cote: '#175f6e' } });
export const passante = humain({ id: 'passante', tenue: 'manteau', f: 1, k: .92, skin: '#e2b495', hair: '#7a4526', iris: '#5b4630', levres: '#b4524c', coif: 'carre', hf: .22, sacBand: '#6a3a22', c: { haut: '#c08f56', bas: '#25262c', pied: '#2b2220', semelle: '#1c1816', col: '#c08f56', echarpe: '#b03a34' } });
export const passant = humain({ id: 'passant', tenue: 'manteau', k: 1.10, skin: '#c99676', hair: '#8f8a84', sourcil: '#6b645c', iris: '#5b6b7a', levres: '#a8665a', coif: 'degarni', hf: .2, barbe: .22, nez: .001, long: .70, c: { haut: '#2c3950', bas: '#6d6250', pied: '#3a261a', semelle: '#1c1816', col: '#2c3950', echarpe: '#7c6a55' } });
export default sapiens;
/** Main ouverte (paume contre la paroi, doigts vers le haut) + son tracé 2D pour le pochoir : [a, b, ra, rb] */
export const MAIN2D = [[[.034, -.022], [.084, .034], .0125, .0095], [[.029, .040], [.046, .124], .0098, .0078], [[.008, .046], [.013, .142], .0100, .0080], [[-.013, .044], [-.022, .130], .0096, .0076], [[-.031, .032], [-.056, .100], .0086, .0066], [[0, -.045], [-.004, -.20], .029, .038]];
export const mainOuverte = {
  id: 'mainOuverte', file: 'humain', skin: 'human', col: '#80563f', rough: SK, res: 70, k: .014, bump: .8, detail: .5, rim: .3, aoLen: .02, anim: { noBreath: true },
  build(c) { c.bone('root', null, [0, 0, 0]); c.ell([0, -.002, .012], [.043, .051, .0145], { bone: 'root', k: .02 }); c.ell([.026, -.018, .013], [.018, .034, .014], { bone: 'root', k: .016, rot: [0, 0, -.5] }); for (const [a, b, ra, rb] of MAIN2D) { const m = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * .02, (a[1] + b[1]) / 2, .0125, (ra + rb) / 2 * 1.04]; c.tube([[a[0], a[1], .012, ra], m, [b[0], b[1], .0085, rb]], { bone: 'root', k: .008, seg: 3 }); } c.tube([[-.004, -.19, .016, .040], [-.004, -.30, .030, .048], [-.004, -.42, .055, .054]], { bone: 'root', k: .02, g: 'manche', gk: .004, col: '#7e6143', rough: LE }); },
  glsl: `if(mid==0.){ vec3 q=P*uExt; float n=texture(uN3,q*7.).r, m=texture(uN3,q*34.).r; base*=.75+.5*n; float o=smoothstep(.42,.60,m+(q.y+.03)*1.6)*step(vMat.y,.7); base=mix(base,vec3(.40,.085,.03),o*.65); float pli=smoothstep(.0016,.0,abs(fract(q.y*24.+.2)-.5)/24.)*step(.05,q.y); base*=1.-.35*pli; }`
};
