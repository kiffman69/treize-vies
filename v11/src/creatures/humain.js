// Humain (Homo sapiens) — un seul corps paramétré : chasseur, chasseuse, passants d'aujourd'hui. Unités : mètres, hauteur ≈ 1,75.
import * as THREE from '../../vendor/three.module.js';
import { rx, ry, rz } from '../core/anim.js';
import { clamp, lerp, smooth, damp, noise3 } from '../core/noise.js';
const HAN = .915; // hauteur de hanche du corps standard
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
  const JB = 1 + (o.jambes ?? 0), DH = HAN * (JB - 1), haut = (x, y) => Math.abs(x) < .28 && y < HAN ? y * JB : y + DH, bas = (x, y) => Math.abs(x) < .28 && y < HAN * JB ? y / JB : y - DH; // jambes allongées : corps écrit ↔ corps réel
  let Fd = null; // champ SDF courant (couleurs nettes entre vêtements)
  const F = o.f ? 1 : 0, K = o.k ?? 1, peaux = o.tenue === 'peaux', mant = o.tenue === 'manteau', C = o.c, sh = (F ? .152 : .168) * (.5 + .5 * K), hipW = (F ? .098 : .090) + .009 * (o.ventre ?? 0), VE = o.ventre ?? 0, BR = 1 + .07 * (o.bras ?? 0) + .03 * VE, skinHead = { bone: 'head', g: 'tete', gk: .012, col: o.skin, rough: SK, fur: 0, k: .02, det: .45 };
  const hairO = { bone: 'head', g: 'cheveux', gk: .004, k: .022, col: o.hair, rough: HA, fur: o.hf ?? .5 };
  return {
    id: o.id, file: 'humain', skin: 'human', col: C.haut, rough: LE, res: o.res ?? 120, k: .03, bump: .8, detail: .5, rim: .35, aoLen: .05, jambes: JB,
    fur: { len: .030 + .005 * (o.pelisse ?? 0), density: 620, droop: .55 },
    anim: { stride: 1.32, bob: .028, lift: .13, crouch: .015, stance: .82, hipYaw: 0, roll: .02, lean: .06, lookK: .75, lunge: .12, lungeZ: .01, eatDown: .25, roarUp: .1, dieRoll: 1.5, dieSink: .92, armSwing: 0, elbow: 0, breath: 1.3, tailSway: 0, legSway: 0 },
    fine: [{ min: [-.105, 1.488, -.135], max: [.105, 1.80, .042], k: 3 }, { min: [-.105, 1.488, .042], max: [.105, 1.80, .16], k: 5.4 }, { min: [-.24, 1.29, -.26], max: [.24, 1.488, .18], k: 1.9 }, { min: [.31 , .67, -.05], max: [.50, .915, .14], k: 3 }, { min: [-.50, .67, -.05], max: [-.31, .915, .14], k: 3 }].map(b => ({ ...b, min: [b.min[0], b.min[1] + DH, b.min[2]], max: [b.max[0], b.max[1] + DH, b.max[2]] })),
    preview: { face: [.42, .02, .9], faceD: .24, faceZ: .06 }, sagaie: !!o.sagaie,
    build(c) {
      // le miroir du moteur range le côté droit dans un autre groupe (pli net au milieu) : pour ce qui est d'un seul tenant, on pose les deux côtés dans le même
      { const un = new Set(['tete', 'cheveux', 'barbe', 'pele', 'capuche', 'col']), E = c.ell.bind(c), T = c.tube.bind(c), mi = p => [-p[0], ...p.slice(1)]; c.ell = (p, r, q = {}) => { if (!q.m || !un.has(q.g)) return E(p, r, q); const k = { ...q, m: false }, t = q.rot || [0, 0, 0]; E(p, r, k); return E(mi(p), r, { ...k, rot: [t[0], -t[1], -t[2]] }); }; c.tube = (P, q = {}) => { if (!q.m || !un.has(q.g) || q.bones) return T(P, q); const k = { ...q, m: false }; T(P, k); return T(P.map(mi), k); }; }
      { const F0 = c.F, d0 = F0.dist; F0.dist = function (P, x, y, z) { const d = d0.call(this, P, x, y, z); return P.ourlet && y < P.ourlet ? Math.max(d, P.ourlet - y) : d; }; } // tunique et manteau coupés net à l'ourlet
      c.def.fur = 0; Fd = c.F; c.bone('root', null, [0, .95, -.01]);
      // ——— tronc (sous le vêtement)
      const e = peaux ? .009 : mant ? .020 : .012, hr = o.h2 ?? C.haut, top = { rough: peaux ? LE : CO, col: C.haut, k: .035 }, legC = { col: C.bas, rough: peaux ? LE : CO };
      c.tube([[0, .90, -.012, .098 + e * .6, 1.55 + F * .12], [0, 1.00, -.004, .096 + e, 1.46], [0, 1.10, .004, .089 * K + e, (F ? 1.30 : 1.42)], [0, 1.23, .004, .102 * K + e, (F ? 1.33 : 1.46)], [0, 1.335, -.006, .101 * K + e, (F ? 1.34 : 1.48)], [0, 1.415, -.022, .062 * K + e, (F ? 1.7 : 1.9)]], { bones: ['spine', 'chest'], at: [0, 2], parent: 'root', seg: 3, ...top });
      if (VE) { c.ell([0, 1.050, .034 + .017 * VE], [.128 + .019 * VE, .112 + .008 * VE, .092 + .017 * VE], { bone: 'spine', ...top, k: .07 }); c.ell([.100, .985, -.012], [.066 + .015 * VE, .090, .082 + .012 * VE], { bone: 'spine', m: true, ...top, k: .06 }); }
      if (peaux) c.ell([0, .905, -.040], [.128, .095, .088], { bone: 'root', ...top, k: .05 }); else c.ell([.066, .905, -.062], [.078, .080, .068], { bone: 'root', m: true, k: .05, ...(mant ? top : legC) });
      if (!F) c.ell([.068, 1.325, .070], [.080, .055, .040 * K], { bone: 'chest', m: true, ...top, k: .05 }); else c.ell([.068, 1.285, .078], [.056, .054, .050], { bone: 'chest', m: true, ...top, k: .045 });
      c.ell([.085, 1.36, -.075], [.075, .085, .040], { bone: 'chest', m: true, ...top, k: .05 }); // omoplates
      c.tube([[.028, 1.492, -.024, .026], [.085, 1.450, -.024, .028], [sh - .02, 1.408, -.018, .034 * K]], { bone: 'chest', m: true, ...top, k: .04 }); // trapèzes
      // ——— cou + tête
      c.tube([[0, 1.43, -.022, .062 - F * .008], [0, 1.50, -.008, .0555 - F * .009, .96], [0, 1.575, .006, .054 - F * .008, .94]], { bones: ['neck1'], parent: 'chest', seg: 3, g: 'tete', gk: .012, col: o.skin, rough: SK, k: .02, rootBlend: 1 });
      c.tube([[.052, 1.590, -.018, .012], [.034, 1.52, .022, .011], [.012, 1.455, .038, .010]], { bone: 'neck1', m: true, g: 'tete', col: o.skin, rough: SK, k: .02 });
      c.bone('head', 'neck1', [0, 1.560, .004]); const H = skinHead;
      c.ell([0, 1.668, .012], [.0755, .080, .0945], { ...H, k: .03 }); c.ell([0, 1.684, .053], [.060, .048, .0525], { ...H, k: .035 }); // crâne, front
      c.ell([0, 1.606, .043], [.050 - F * .001, .064, .049], { ...H, k: .035 }); // massif facial
      const JO = .0014 + .0022 * F + .0035 * VE; c.ell([.0425, 1.586, .034], [.0100 + JO, .028, .025], { ...H, m: true, k: .030 }); // masséters
      c.tube([[.0450 - F * .004, 1.584, .008, .0095], [.0410 - F * .005, 1.558, .020, .0085], [.0240 - F * .003, 1.5345, .062, .0085], [0, 1.5290, .0810, .0105]], { ...H, m: true, k: .024 }); // mandibule
      c.ell([0, 1.5270, .0900], [.0140 - F * .004, .0110, .0100], { ...H, k: .016 }); // menton
      c.ell([.0480, 1.6100, .0610], [.0135, .0095, .0180], { ...H, m: true, k: .028 }); // pommettes
      c.ell([.0300, 1.5950, .0765], [.0170 + JO, .0190 + JO, .0140 + JO], { ...H, m: true, k: .026 }); // joues
      if (VE) c.ell([0, 1.514, .045], [.034, .012 + .003 * VE, .034], { ...H, k: .03 }); // menton rond
      c.tube([[.006, 1.6500, .0985, .0056], [.026, 1.6555, .0968, .0062 - F * .0018], [.048, 1.6490, .0785, .0060]], { ...H, m: true, k: .020 }); // arcades
      c.tube([[0, 1.6480, .0960, .0066], [0, 1.6320, .0985, .0058], [0, 1.6140, .1050, .0068], [0, 1.5995, .1115, .0082 - F * .0010]], { ...H, k: .012, seg: 3 }); // arête du nez
      c.ell([0, 1.5945, .1130], [.0102 - F * .0010, .0082, .0090], { ...H, k: .009 }); c.ell([.0118 + (o.nez ?? 0), 1.5920, .1045], [.0066, .0066, .0092], { ...H, m: true, k: .006 }); c.ell([0, 1.5870, .1085], [.0040, .0050, .0080], { ...H, k: .006 }); // bout, ailes, cloison
      c.ell([0, 1.560, .084], [.030, .024, .0215], { ...H, k: .020 }); // arcade dentaire
      const LV = F * .0007, lip = { ...H, k: .0042 }; c.tube([[0, 1.5650, .1050, .0040 + LV], [.0085, 1.5662, .1030, .0041 + LV], [.0250, 1.5612, .0885, .0018]], { ...lip, m: true }); c.tube([[0, 1.5530, .1036, .0050 + LV], [.010, 1.5534, .1012, .0046 + LV], [.0235, 1.5600, .0890, .0018]], { ...lip, m: true });
      const su = { bone: 'head', sub: true, col: o.skin, rough: SK, det: .5 }; c.tube([[0, 1.5598, .1125, .0010], [.012, 1.5604, .1080, .0010], [.0250, 1.5608, .0930, .0008]], { ...su, k: .0035, m: true, col: '#5a2a22' });
      c.ell([.0058, 1.5862, .1110], [.0030, .0026, .0052], { ...su, m: true, k: .003, col: '#3a1c14' }); // narines
      const OE = 1 + .05 * (o.oeil ?? 0), ey = [.0320, 1.6310, .0815], op = (.0052 + F * .0005) * OE; c.ell([ey[0], ey[1] + .0008, ey[2] + .0002], [.0170, .0142, .0147], { ...H, m: true, k: .008 }); c.ell([ey[0] + .0002, ey[1], .0980], [.0144 * OE, op, .0125], { ...su, m: true, k: .0018, rot: [0, .28, -.06] });
      c.eye(ey, .0125, { bone: 'head', iris: o.iris ?? '#4a2a14', look: [.04, .01, 1], sclera: true });
      c.tube([[.0730, 1.6370, .0100, .0040], [.0800, 1.6440, .0010, .0042], [.0850, 1.6330, -.0085, .0040], [.0820, 1.6130, -.0060, .0038], [.0750, 1.5960, .0060, .0048]], { ...H, m: true, k: .006, seg: 3 }); c.ell([.0765, 1.6190, .0020], [.0050, .0230, .0110], { ...H, m: true, k: .006, rot: [-.18, -.42, .08] }); c.ell([.0812, 1.6170, .0050], [.0030, .0110, .0060], { ...su, m: true, k: .003, rot: [-.18, -.42, .08] }); // oreilles : ourlet, conque
      if (!F) c.ell([0, 1.492, .040], [.009, .014, .010], { bone: 'neck1', g: 'tete', col: o.skin, rough: SK, det: .45, k: .015 });
      coiffure(c, o, hairO, H);
      // ——— bras
      const sl = peaux ? .010 : mant ? .013 : .010, ac = { col: C.manche ?? C.haut, rough: peaux ? LE : CO };
      c.arm({ name: 'A', parent: 'chest', front: true, pts: [[sh, 1.388, -.016, .042 * K * BR + sl], [sh + .125, 1.125, -.026, .032 * K * BR + sl], [sh + .222, .900, .012, .0225 * BR + sl * .9], [sh + .226, .862, .022, .017]], bulge: [1.06 + .05 * (o.bras ?? 0), 1.12, 1], gk: .040, k: .018, seg: 3, s: 1, cols: [ac.col, ac.col, ac.col, o.gant ?? o.skin], rough: ac.rough, fur: 0 });
      c.ell([sh + .014, 1.372, -.016], [.044 * K + sl * .5, .066, .049 * K + sl * .4], { bone: 'AL_0', m: true, rot: [0, 0, .42], k: .035, g: 'legAL', ...ac });
      const wx = sh + .222, skh = { col: o.gant ?? o.skin, rough: o.gant ? LE : SK, fur: 0 }; for (const s of [1, -1]) main(c, s, wx, skh, s < 0 && o.sagaie); 
      if (peaux) c.tube([[wx - .015, .934, .007, .036], [wx - .003, .906, .011, .037]], { bone: 'AL_1', m: true, g: 'poignet', gk: .004, k: .01, col: C.poil, rough: LE, fur: .55 }); else c.tube([[wx - .015, .934, .007, .0350 + sl * .4], [wx - .004, .908, .011, .0345 + sl * .4]], { bone: 'AL_1', m: true, g: 'poignet', gk: .005, k: .008, col: C.col ?? C.haut, rough: CO, fur: 0 });
      // ——— jambes + pieds
      const jl = o.ample ?? (peaux ? .010 : .012); c.leg({ name: 'H', parent: 'root', pts: [[hipW, .915, -.012, .082 + jl * .6 + .007 * VE], [hipW + .006, .500, .008, .050 + jl + .003 * VE], [hipW + .008, .092, -.022, .033 + jl * .9], [hipW + .020, .032, .125, .012]], bulge: [1.05, 1.16, .8], gk: .05, k: .022, seg: 3, ...legC, cols: mant ? [C.haut, C.bas, C.bas, C.bas] : undefined, fur: 0 });
      c.ell([hipW + .008, .345, -.030], [.040 + jl + (o.jambes ?? 0) * .05, .100, .042 + jl + (o.jambes ?? 0) * .07], { bone: 'HL_1', m: true, g: 'legHL', k: .04, ...legC }); c.ell([hipW + .005, .510, .028], [.036 + jl, .048, .032 + jl], { bone: 'HL_1', m: true, g: 'legHL', k: .035, ...legC });
      pieds(c, o, hipW, C, peaux);
      vetements(c, o, { F, K, sh, hipW, e, top, C, VE, haut });
      if (o.sagaie) { const G = [-(wx - .017), .820, .030]; c.bone('sagaie', 'AR_2', G); const S = sagaieGeo(); for (const [k, col, m, r] of [['hampe', '#8a6a44', 'hard', .7], ['lien', '#3b2a1c', 'cloth', .9], ['silex', '#6d6a66', 'hard', .3]]) c.part(S[k].translate(...G), { bone: 'sagaie', col, mat: m, rough: r }); }
      c.front = ['spine', 'chest']; c.back = []; c.neck = ['neck1', 'head'];
      if (DH) { const w = p => { p[1] = haut(p[0], p[1]); }; for (const P of c.F.p) { P.a = P.a.slice(); w(P.a); if (P.b) { P.b = P.b.slice(); w(P.b); P.L2 = [0, 1, 2].reduce((q, i) => q + (P.b[i] - P.a[i]) ** 2, 0); } } for (const b of c.bones) w(b.pos); for (const l of [...c.legs, ...c.arms]) l.rest.forEach(w); for (const P of c.parts) { if (P._w) continue; P._w = 1; const a = P.g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, haut(a.getX(i), a.getY(i))); if (P.base) { const f = P.base; P.base = i => { const q = f(i).slice(); w(q); return q; }; } } }
    },
    comb: ([x, y0, z]) => (y => o.coif === 'court' && y > 1.70 ? [.55, .35, 1] : y > 1.47 && Math.abs(x) < .11 ? (z > .03 && y < 1.60 ? [x * 3, -1, .25] : z > -.06 && y > 1.655 ? [x > .012 ? 1 : -1, -.25, -.55] : [x * 5, -.75, y > 1.70 ? -1 : -.45]) : [0, -1, -.12])(y0 - DH),
    displace: (x, y, z) => { y = bas(x, y); const ax = Math.abs(x); if (y > 1.43 || y < .13 || ax > .30 && y < .945) return 0; const arm = ax > sh + .02 + Math.max(0, 1.25 - y) * .3 ? 1 : 0, G = (c, w) => { const d = (y - c) / w; return d * d > 9 ? 0 : Math.exp(-d * d); }; const kn = G(.50, .085) + G(.19, .07) * 1.2, el = arm * G(1.125, .07) * 1.3, wa = (1 - arm) * G(1.05, .07), an = x * 17 + z * 21 + (x < 0 ? 2.4 : 0), n = Math.sin(y * 71 + 2.6 * Math.sin(an) + z * 24) * Math.sin(an * .7 + y * 13 + 1.7), m = Math.sin(x * 23 + y * 11 + 1) * Math.sin(z * 19 - y * 15); return smooth(1.43, 1.37, y) * (n * (peaux ? .0042 : .0026) * ((y < .9 && !arm ? .10 : .20) + kn * (peaux ? 1 : .7) + el + wa) + m * .0026) * (o.plis ?? 1); },
    // couleur/matière nettes : on reprend la primitive la plus proche au lieu du fondu large du moteur
    paint(p, n, c, w) { const L = Fd.p, D = Fd.D; const py = bas(p[0], p[1]); let dm = 9, W = 0, WF = 0, rg = 0, fu = 0, r0 = 0, r1 = 0, r2 = 0, cav = null; for (let i = 0; i < L.length; i++) if (!L[i].sub && D[i] < dm) dm = D[i]; for (let i = 0; i < L.length; i++) { const P = L[i]; if (P.sub) { if (D[i] < .0022) cav = P; continue; } if (D[i] - dm > .02) continue; const k = Math.exp((dm - D[i]) / .0024), t = P.ca ? lerp(P.t0, P.t1, P.t) : 0; const kf = Math.exp((dm - D[i]) / (py > 1.5 ? .0032 : .0065)); W += k; WF += kf; rg += P.rough * k; fu += P.fur * kf; r0 += (P.ca ? lerp(P.ca[0], P.cb[0], t) : P.col[0]) * k; r1 += (P.ca ? lerp(P.ca[1], P.cb[1], t) : P.col[1]) * k; r2 += (P.ca ? lerp(P.ca[2], P.cb[2], t) : P.col[2]) * k; } D.fill(9); if (cav) { w.rough = cav.rough; w.fur = 0; return cav.col; } w.rough = rg / W; w.fur = fu / WF; if (vb && w.rough > .9 && py < .908 && py > .6 && Math.abs(p[0]) < .25) return vb; const t = w.rough > .7 ? .82 + .18 * smooth(-.6, .5, n[1]) : 1; return [r0 / W * t, r1 / W * t, r2 / W * t]; },
    glsl: peauGlsl(o, peaux),
    glslLight: `if(mid==0.&&vMat.y<.66&&vMat.y>.5){ vec3 Lq=normalize((viewMatrix*vec4(uSunDir,0.)).xyz); float wr=saturate((dot(normal,Lq)+.45)/1.45)-saturate(dot(normal,Lq)); reflectedLight.directDiffuse+=gAlb*vec3(1.,.50,.36)*uSunCol*wr*.55; }`,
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
  const cap = (d = 0) => { c.ell([0, 1.680, -.004], [.0835 + d, .0845 + d, .0985 + d], H); c.ell([0, 1.640, -.030], [.0775 + d, .072, .0720 + d], H); };
  const long = (pts, x = {}) => c.tube(pts, { ...H, g: 'meche', gk: .004, bone: undefined, bones: ['meche1', 'meche2'], at: [0, Math.min(2, pts.length - 2)], parent: 'head', seg: 3, ...x });
  if (o.coif === 'longs') { cap(.002); // masse, puis mèches séparées de longueurs inégales
    c.tube([[.064, 1.680, .032, .017], [.0775, 1.630, -.008, .018], [.077, 1.565, -.030, .017], [.071, 1.500, -.040, .013], [.070, 1.440, -.040, .005]], { ...H, m: true, seg: 2, k: .018 }); long([[0, 1.655, -.062, .046, 1.30], [0, 1.575, -.072, .040, 1.45], [0, 1.490, -.084, .030, 1.65], [.004, 1.420, -.100, .015, 1.9]]);
    for (const [x, l, a, r] of [[-.062, .235, 1, .0155], [-.040, .300, 2.4, .0175], [-.016, .345, 4, .0180], [.012, .325, 5.2, .0180], [.036, .290, .6, .0170], [.060, .245, 3.2, .0150]]) long([0, .25, .5, .75, 1].map(t => [x * (1 + .10 * t) + .010 * Math.sin(a + t * 7), 1.640 - .335 * t * l / .32, -.074 - .062 * Math.sin(t * 2.0) + .010 * Math.sin(a * 2 + t * 6) - (1 - Math.abs(x) / .07) * .020, r * (1.05 - .82 * t * t)]), { k: .007, seg: 2, at: [0, 2] });
    for (const [x, z] of [[.016, .040], [.040, .044], [.058, .026]]) c.tube([[x * .55, 1.758, -.028, .009], [x, 1.752 - x * .22, z - .012, .010], [x * 1.22, 1.716 - x * .12, z + .026, .006]], { ...H, m: true, k: .010, seg: 2 });
    c.part(new THREE.CylinderGeometry(.0040, .0022, .15, 7).rotateZ(1.35).translate(.0, 1.722, -.112), { bone: 'head', col: '#cdbf9f', rough: .5 }); c.ell([0, 1.722, -.100], [.028, .023, .026], H); }
  else if (o.coif === 'tresse') { cap(.003); c.tube([[.050, 1.728, .062, .013], [.076, 1.690, .030, .015], [.080, 1.640, -.006, .015], [.066, 1.590, -.040, .016]], { ...H, m: true, seg: 2, k: .016 }); const P = [...Array(9)].map((_, i) => { const t = i / 8; return [Math.sin(i * 0) * .0, 1.600 - t * .30, -.082 - Math.sin(t * 2.2) * .050, (i % 2 ? .0175 : .0245) * (1 - t * .35), 1.15]; }); long(P, { at: [0, 4], k: .008, seg: 2 }); c.tube([[0, 1.312, -.120, .015], [0, 1.300, -.121, .015]], { bone: 'meche2', g: 'lien', gk: .002, col: '#b8452c', rough: LE, fur: 0 }); }
  else if (o.coif === 'court') { cap(-.004); c.ell([0, 1.716, .030], [.0615, .036, .062], { ...H, k: .03 }); c.ell([.012, 1.735, .044], [.046, .022, .044], { ...H, k: .02, fur: 1 }); for (let i = 0; i < 9; i++) { const x = -.050 + i * .0125; c.tube([[x * .9 - .006, 1.750 - x * x * 5, .040, .0085], [x + .002, 1.750 - x * x * 6, .058, .0075], [x * 1.04 + .008, 1.733 - x * x * 6, .080, .0035]], { ...H, k: .010, seg: 2, fur: .8 }); } c.ell([.0722, 1.652, .012], [.005, .026, .022], { ...H, m: true, fur: .12 }); }
  else if (o.coif === 'carre') { cap(.002); c.tube([[0, 1.66, -.070, .044, 1.6], [0, 1.590, -.070, .038, 1.75], [0, 1.545, -.062, .018, 2.4]], { ...H, k: .02 }); // carré : mèches superposées, pointes inégales
    for (const [x, z, y, r] of [[.066, .044, 1.548, .0105], [.075, .024, 1.528, .0130], [.078, -.004, 1.520, .0140], [.074, -.034, 1.526, .0145], [.056, -.062, 1.519, .0150], [.030, -.080, 1.524, .0150]]) c.tube([[x * .45 + .006, 1.752 - (.08 - x) * .02, z * .5, .010], [x * .98, 1.700, z * .95, r], [x * 1.07, 1.625, z * 1.03 - .002, r * 1.05], [x * 1.05 - .002, (1.600 + y) / 2, z + .002, r * .95], [x * .92, y, z * .92 + .006, r * .30]], { ...H, m: true, seg: 2, k: .006 }); }
  else if (o.coif === 'degarni') { c.ell([0, 1.640, -.018], [.0815, .062, .0860], { ...H, k: .015, fur: .3 }); c.ell([.0735, 1.640, .012], [.006, .026, .026], { ...H, m: true, fur: .2 }); }
  if (o.barbe) { const b = { ...H, g: 'barbe', gk: .003, k: .016, fur: o.barbe, col: o.barbeC ?? o.hair }; c.tube([[.058, 1.612, .012, .0125], [.0535, 1.562, .026, .0150], [.034, 1.528, .070, .0165], [0, 1.5170, .0905, .0175]], { ...b, m: true }); c.ell([0, 1.5320, .0960], [.0190, .0140, .0100], b); c.tube([[0, 1.5745, .1085, .0040], [.014, 1.5715, .1050, .0052], [.029, 1.5560, .0900, .0060], [.032, 1.5390, .0820, .0070]], { ...b, m: true, k: .008, fur: o.barbe * .45 }); }
}

function vetements(c, o, { F, K, sh, hipW, e, top, C, VE, haut }) {
  const ring = (y, z, a, b, r, x = {}, tilt = 0) => c.tube([...Array(13)].map((_, i) => { const t = i / 12 * TAU; return [Math.sin(t) * a, y - Math.cos(t) * tilt, z + Math.cos(t) * b, r]; }), { seg: 1, k: .006, ...x });
  const jupe = (y1, ra, rb, col, rough, kb = .55) => { const go = s => { const L = s > 0 ? 'HL_0' : 'HR_0', bi = c.bi, n = 3; for (let i = 0; i < n; i++) { const f = t => [s * lerp(.050, hipW * (o.tenue === 'peaux' ? .74 : .86), t), lerp(.97, y1, t), lerp(-.006, -.004, t), lerp(ra, rb, t)], A = f(i / n), Bp = f((i + 1) / n); c._prim({ kind: 0, ourlet: haut(0, y1 - .003), a: A.slice(0, 3), b: Bp.slice(0, 3), ra: A[3], rb: Bp[3], flat: true, sa: .78, sb: .80, n: [1, 0, 0], w: v => { const u = (i + v) / n, x = kb * u; return [bi.root, 1 - x, bi[L], x]; } }, { col, rough, k: .05, fur: 0 }); } }; go(1); go(-1); };
  if (o.tenue === 'peaux') {
    c.bone('HL_0', 'root', [hipW, .915, -.012], true); jupe(.655, .120 + .018 * VE, .158 + .014 * VE, C.haut, LE, .62);
    { const P = [], N = [], U = [], I = [], bs = [], n = 58; for (let i = 0; i < n; i++) { const t = i / n * TAU + (i % 3) * .02, l = .055 + ((i * 7) % 5) * .008, X0 = Math.sin(t) * .176, Z0 = -.006 + Math.cos(t) * .148, dx = Math.cos(t) * .0048, dz = -Math.sin(t) * .0048; for (const f of [1, -1]) { const b = P.length / 3; for (const [k, y, w] of [[1, .645, 1], [1.05, .645 - l * .5, .9], [1.06, .645 - l, .45]]) for (const q of [-1, 1]) { P.push(X0 * k + dx * q * w, y, Z0 * k + dz * q * w); N.push(Math.sin(t) * f, .15, Math.cos(t) * f); bs.push([X0, .66, Z0]); } for (const o2 of [0, 2]) f > 0 ? I.push(b + o2, b + o2 + 2, b + o2 + 1, b + o2 + 1, b + o2 + 2, b + o2 + 3) : I.push(b + o2, b + o2 + 1, b + o2 + 2, b + o2 + 1, b + o2 + 3, b + o2 + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); const k = new THREE.Color(C.frange ?? '#5c3d26').convertLinearToSRGB(); c.parts.push({ g, auto: true, base: i => bs[i], col: [k.r, k.g, k.b], mat: 4, rough: .85, det: 1, emi: 0 }); }
    ring(1.030 - .020 * VE, .003 * VE, .143 * (.5 + .5 * K) + .026 * VE, .110 + .033 * VE, .0135, { bone: 'spine', g: 'ceinture', gk: .004, col: C.ceint, rough: LE, fur: 0 });
    c.ell([-.166, .945, .062], [.040, .056, .040], { bone: 'root', g: 'sac', gk: .004, k: .012, col: C.sac, rough: LE, fur: 0, rot: [0, .9, 0] });
    // pèlerine de fourrure
    const kz = (K - 1.03) * .115, kx = .6 + .4 * K; const fu = { bone: 'chest', g: 'pele', gk: .006, k: .035, col: C.poil, rough: LE, fur: 1 }; c.tube([[0, 1.450, -.088 - kz, .030], [.070 * kx, 1.455, -.070 - kz, .031], [.092 * kx, 1.450 + kz * .3, -.012, .028], [.070 * kx, 1.428, .050 + kz, .025], [.030, 1.385, .094 + kz, .021], [.012, 1.340, .112 + kz, .013]], { ...fu, m: true, k: .02, seg: 2 });
    c.ell([0, 1.365, -.100 - kz], [.145 * K, .095, .036], fu); c.ell([sh - .040, 1.405, -.028], [.078, .034, .074], { ...fu, m: true, rot: [0, 0, -.50] }); c.ell([0, 1.280, -.098 - kz], [.090 * K, .080, .026], { ...fu, col: C.poil2 ?? C.poil });
    if (o.pelisse) { // peau d'ours jetée sur les épaules, plus longue à chaque niveau
      const n = o.pelisse, yb = 1.12 - .13 * n, pb = { ...fu, col: '#80604a', k: .03 }; c.ell([sh - .010, 1.402, -.026], [.088 + .008 * n, .046 + .006 * n, .088 + .006 * n], { ...pb, m: true, rot: [0, 0, -.42] }); c.ell([.075 * K, 1.345, -.108 - kz], [.098 * K, .110, .040], { ...pb, m: true });
      for (const x of [-.115, -.040, .040, .115]) c.tube([[x * K, 1.34, -.128 - kz, .046, 1.3], [x * 1.12 * K, (1.34 + yb) / 2, -.142 - kz, .042, 1.35], [x * 1.22 * K, yb + .02 * Math.abs(x) * 10, -.150 - kz, .022, 1.5]], { ...pb, bone: undefined, bones: ['cape1', 'cape2'], at: [0, 1], parent: 'chest', seg: 2 }); }
    if (o.plumes) for (let i = 0; i < 1 + o.plumes; i++) { const a = -.55 - .42 * i, l = .215 - .014 * i, p = [-.026, 1.716 - .006 * i, -.094], d = [Math.sin(a), Math.cos(a), -.40 + .05 * i]; c.spike(p, p.map((v, k) => v + d[k] * l), .0215, { bone: 'head', flat: .08, flatAxis: [.12, .30, .94], col: '#f3e8d2', col2: '#33251b', rough: .95, seg: 10, rs: 8, bend: [-.012, .016, .004], prof: t => (t < .14 ? .11 : .11 + .89 * Math.pow(Math.sin(Math.PI * Math.pow((t - .14) / .86, .62)), .7)) }); }
    if (o.ventre) for (let i = 0; i < 9; i++) for (let r = 0; r < Math.min(2, o.ventre); r++) { const a = (i - 4) * .25, R = .100 + .022 * r; c.part(new THREE.SphereGeometry(.0078, 7, 5).scale(1, .8, .7).translate(Math.sin(a) * R, 1.345 - .030 * r + Math.pow(Math.abs(i - 4) / 4, 1.7) * .070, .124 + .012 * r - Math.pow(Math.abs(i - 4) / 4, 2) * .050), { bone: 'chest', col: i % 3 ? '#ddd0b4' : '#b5654a', rough: .35 }); } // coquillages percés
    // carquois de sagaies en travers du dos
    if (o.carquois) { const d = [.50, .86, .02], p0 = [-.115, 1.13, -.165 - kz - .026 * VE - .030 * (o.pelisse ? 1 : 0)], at = t => p0.map((v, i) => v + d[i] * t); c.tube([[...at(-.10), .034], [...at(.06), .038], [...at(.24), .040]], { bone: 'chest', g: 'carq', gk: .004, k: .01, col: C.sac, rough: LE, fur: 0 }); for (const [a, b2, L] of [[0, .008, .56], [.016, -.010, .50], [-.014, -.008, .60]]) { const A = at(.18), B = at(L); c.part(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(A[0] + a, A[1], A[2] + b2), new THREE.Vector3(B[0] + a * 1.6, B[1], B[2] + b2 * 1.6)), 2, .0062, 6), { bone: 'chest', col: '#8a6a44', rough: .7 }); const T = at(L + .10); c.spike([B[0] + a * 1.6, B[1], B[2] + b2 * 1.6], [T[0] + a * 1.8, T[1], T[2] + b2 * 1.8], .013, { bone: 'chest', flat: .35, col: '#77736c', prof: t => Math.sin(Math.PI * (.22 + .78 * t)) }); } }
    // collier de dents
    for (let i = 0; i < 7; i++) { const a = (i - 3) * .27, x = Math.sin(a) * .074, y = 1.368 + Math.pow(Math.abs(i - 3) / 3, 1.6) * .052, z = .128 - Math.pow(Math.abs(i - 3) / 3, 2) * .036; c.spike([x, y, z], [x * 1.04, y - (i === 3 ? .034 : .025), z + .004], .0046, { bone: 'chest', col: '#e9dfc6' }); }
  } else if (o.tenue === 'manteau') {
    c.bone('HL_0', 'root', [hipW, .915, -.012], true); jupe(o.long ?? .60, .120, .152, C.haut, CO, .72);
    c.tube([[.004, 1.36, .118, .011], [.045, 1.42, .095, .015], [.080, 1.468, .030, .018], [.060, 1.485, -.050, .018], [0, 1.482, -.076, .018]], { bone: 'chest', m: true, g: 'col', gk: .004, k: .012, col: C.haut, rough: CO, fur: 0 });
    if (C.echarpe) { ring(1.482, -.004, .074, .074, .025, { bone: 'neck1', g: 'echarpe', gk: .003, col: C.echarpe, rough: CO, fur: .10 }, .014); c.tube([[.030, 1.462, .078, .024, 1.3], [.042, 1.38, .128, .021, 1.6], [.046, 1.27, .138, .019, 1.8], [.048, 1.18, .134, .016, 1.8]], { bone: 'chest', g: 'echarpe', col: C.echarpe, rough: CO, k: .01, fur: .1, seg: 2 }); }
    for (let i = 0; i < 4; i++) c.part(new THREE.SphereGeometry(.0085, 8, 6).scale(1, 1, .5).translate(.012, 1.30 - i * .095, .137 - i * .006), { bone: i < 2 ? 'chest' : 'spine', col: '#2b2622', rough: .4 });
    if (o.sacBand) { c.tube([[-.075, 1.462, -.02, .011], [-.03, 1.36, .132, .011], [.04, 1.22, .140, .011], [.11, 1.08, .115, .011], [.178, .97, .03, .011]], { bone: 'chest', g: 'bandou', gk: .003, k: .006, col: o.sacBand, rough: LE, fur: 0 }); c.ell([.198, .915, .010], [.034, .076, .098], { bone: 'root', g: 'sac', gk: .003, col: o.sacBand, rough: LE, fur: 0 }); }
  } else { // blouson à capuche + sac à dos
    if (o.epais) { const q = { bone: 'chest', ...top, k: .02 }; for (let i = 0; i < 5; i++) ring(1.375 - i * .078, .002, (.128 + .010 * Math.min(2, i)) * (.5 + .5 * K) + .012 * (i > 0), .092 + .006 * Math.min(2, i), .028 + .004 * o.epais, { ...q, bone: i < 3 ? 'chest' : 'spine', k: .012 }); ring(1.470, -.012, .072, .070, .024, { bone: 'chest', g: 'capuche', gk: .005, col: C.col ?? C.haut, rough: CO, fur: 0 }, .016); }
    if (o.plumes) c.spike([.075, 1.225, -.255], [.082, 1.115, -.262], .013, { bone: 'chest', flat: .12, flatAxis: [0, 0, 1], col: '#e6dfce', col2: '#1d1712', rough: .7, seg: 8, prof: t => (t < .12 ? .16 : .16 + .84 * Math.sin(Math.PI * Math.pow((t - .12) / .88, .75))) }); // une plume accrochée au sac
    ring(.932, -.008, .166, .126, .0190, { bone: 'root', g: 'cote', gk: .006, col: C.cote ?? C.haut, rough: CO, fur: 0 });
    c.tube([[0, 1.452, -.095, .036, 1.5], [.055, 1.468, -.080, .032], [.088, 1.474, -.022, .023], [.062, 1.462, .042, .017], [.018, 1.428, .084, .013]], { bone: 'chest', m: true, g: 'capuche', gk: .005, k: .014, seg: 2, col: C.col ?? C.haut, rough: CO, fur: 0 }); c.ell([0, 1.405, -.110], [.090, .066, .036], { bone: 'chest', g: 'capuche', k: .03, col: C.col ?? C.haut, rough: CO, fur: 0 });
    for (const s of [1, -1]) c.part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.020, 1.425, .098], [.024, 1.36, .121], [.022, 1.30, .126], [.023, 1.265, .126]].map(p => new THREE.Vector3(p[0] * s, p[1], p[2]))), 8, .0026, 5), { bone: 'chest', col: '#efe9dc', mat: 'cloth', rough: .9 });
    if (o.sacDos) { const s = { bone: 'chest', g: 'sacdos', gk: .004, k: .045, col: o.sacDos, rough: CO, fur: 0 }; c.ell([0, 1.29, -.175], [.128, .115, .070], s); c.ell([0, 1.16, -.172], [.136, .120, .080], s); c.ell([0, 1.115, -.235], [.098, .072, .034], { ...s, k: .015 }); c.tube([[.075, 1.40, -.135, .016], [.100, 1.468, -.050, .017], [.105, 1.425, .055, .017], [.115, 1.30, .108, .015], [.140, 1.17, .070, .013], [.135, 1.08, -.09, .012]], { bone: 'chest', m: true, g: 'bretelle', gk: .003, k: .008, seg: 2, col: o.sacDos2 ?? o.sacDos, rough: CO, fur: 0 }); }
  }
}

/** Détails de surface, au pixel : racine des cheveux, sourcils, paupières, lèvres, rougeurs, cicatrices, peintures, peaux cousues, tissage */
function peauGlsl(o, peaux) {
  const F = o.f ? 1 : 0, JB = 1 + (o.jambes ?? 0), DH = HAN * (JB - 1), PT = o.peint ?? 0, CI = o.cicatrices ?? 0, f4 = x => (+x).toFixed(4); return /* glsl */`if(mid==1.){ if(vEx.w>.5){ float rr=length(vEx.xy); base*=mix(1.15,.62,smoothstep(.55,.95,rr)); base=mix(base,base*vec3(1.05,.80,.76),smoothstep(.62,.95,abs(vEx.x))*.6); } }
  if(mid==0.){ vec3 q=P*uExt; q.y=${DH ? `(abs(q.x)<.28&&q.y<${f4(HAN * JB)})?q.y/${f4(JB)}:q.y-${f4(DH)}` : 'q.y'}; float ax=abs(q.x), gr=texture(uN3,q*vec3(26.,7.,26.)).a; float rg=vMat.y, cl=smoothstep(.64,.70,rg+(gr-.5)*.05), hr=(1.-smoothstep(.40,.53,rg+(gr-.5)*.13))*step(1.30,q.y), sk=clamp(1.-cl-hr,0.,1.);
   vec3 HA=${glc(o.hair)}, SKc=${glc(o.skin)};
   if(cl<.02&&q.y>1.49) { float nn=length(vec2((ax-.0060)/.0034,(q.y-1.5862)/.0028)); base=mix(SKc*(.90+.20*nA.r)*(1.-.8*smoothstep(1.25,.6,nn)*step(.09,q.z)),HA,hr)*mix(.34,1.,ao); }
   if(hr>.01){ vec3 d=q.y>1.70?vec3(70.,26.,16.):vec3(80.,13.,60.); float a=texture(uN3,q*d*.5).a, b=texture(uN3,q*d*1.3+.3).r, m2=texture(uN3,q*vec3(38.,5.,38.)).r; vec3 hc=base*(.75+1.7*a*b*1.5)*(.40+1.2*m2);
     vec3 Nw=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz), Vw=normalize(cameraPosition-vWPos), Tw=vec3(0.,-1.,0.)+(vec3(a,b,m2)-.5)*.35; Tw=normalize(Tw-Nw*dot(Tw,Nw)+1e-4); float th=dot(Tw,normalize(Vw+uSunDir)), tv=dot(Tw,normalize(Vw+vec3(0.,1.,0.))); hc+=(mix(HA,vec3(dot(HA,vec3(.33))),.45)*1.5+.016)*(pow(max(0.,1.-th*th),24.)*.9*max(0.,dot(Nw,uSunDir)+.3)+pow(max(0.,1.-tv*tv),10.)*1.1)*(.35+1.1*a);
     ${o.coif === 'court' || o.coif === 'degarni' ? '' : `hc=mix(hc,SKc*.34,smoothstep(.0034,.0008,abs(q.x-.012+(gr-.5)*.003))*step(1.69,q.y)*smoothstep(-.075,-.045,q.z)*.8);`}
     base=mix(base,hc,hr); rgh=mix(rgh,.46,hr); gHd=mix(gHd,vec2(dFdx(a),dFdy(a))*2.2,hr); }
   if(sk>.01){ float n=texture(uN3,q*9.).r, m=texture(uN3,q*70.).a, po=texture(uN3,q*31.).a, fz=smoothstep(.030,.062,q.z)*step(1.5,q.y); vec3 HC=${glc(o.sourcil ?? o.hair)}*.75;
     gHd=mix(gHd,gHd*.16+vec2(dFdx(po),dFdy(po))*.10,sk);
     float red=0.; red+=.8*exp(-dot(q-vec3(0.,1.594,.124),q-vec3(0.,1.594,.124))/.00020); red+=.55*exp(-(pow(ax-.043,2.)+pow(q.y-1.598,2.))/.00042)*fz; red+=.7*smoothstep(.074,.082,ax)*step(1.57,q.y)*step(q.y,1.66); red+=.55*step(q.y,.80)*smoothstep(.05,.0,abs(q.y-.735)); red+=.35*step(q.y,.90)*step(.25,ax)*smoothstep(.45,.65,n); base*=mix(vec3(1.),vec3(1.10,.82,.76),clamp(red,0.,1.)*sk);
     base*=.93+.14*n; base*=mix(1.,.94+.12*po,sk); rgh=mix(rgh,.56-.13*exp(-ax*ax/.0010)*fz+.10*(po-.5),sk);
     if(q.y<.90&&ax>.25){ float ph=smoothstep(.0016,.0,abs(fract(q.y*38.+.3)-.5)/38.); base*=1.-.16*ph*sk; } // plis des doigts
     if(q.y>1.49){
       float bx=(ax-.0100)/.0400, cb=clamp(bx,0.,1.), by=1.6515+.0072*sin(cb*2.35), th=mix(${F ? '.0024' : '.0036'},.0013,cb); float br=smoothstep(th*1.6,th*.35,abs(q.y-by+(m-.5)*.0030))*smoothstep(-.04,.12,bx+(m-.5)*.12)*smoothstep(1.06,.80,bx)*fz; base=mix(base,HC,br*(.45+.55*m)*sk);
       vec2 e=vec2((ax-.0322)/.0146,(q.y-1.6310+(ax-.032)*.06)/.0062); float er=length(e); float lid=smoothstep(1.32,1.02,er)*fz; base*=1.-lid*(e.y>0.?.72:.18)*sk; float pli=smoothstep(.0011,.0002,abs(length(e*vec2(.86,.60))-1.02)*.0062)*step(.15,e.y)*fz; base*=1.-.30*pli; base=mix(base,base*vec3(.90,.80,.78),smoothstep(2.7,1.3,length(e*vec2(.8,.62)))*fz*.45);
       float cr=length(vec2((ax-.0325)/.017,(q.y-1.6185)/.0035)); base*=1.-.10*smoothstep(1.2,.6,cr)*fz; // cernes
       float sil=smoothstep(.0045,.0,abs(ax-(.0165+(1.594-q.y)*.42)))*smoothstep(1.558,1.575,q.y)*smoothstep(1.597,1.588,q.y)*fz; base*=1.-${F ? '.07' : '.15'}*sil; float phi=smoothstep(.0040,.0010,ax)*smoothstep(1.5695,1.573,q.y)*smoothstep(1.586,1.582,q.y)*fz; base*=1.-.08*phi;
       float ly=q.y-1.5600-ax*ax*1.3, lw=1.-pow(ax/.0262,2.); float up=smoothstep(.0084,.0060,ly+.0016*smoothstep(.006,0.,ax)+.0034*(1.-lw))*step(0.,ly), dn=smoothstep(-.0112,-.0085,ly-.0042*(1.-lw))*step(ly,0.); float lp=(up+dn)*smoothstep(0.,.3,lw)*step(0.,lw)*smoothstep(.07,.088,q.z); base=mix(base,${glc(o.levres ?? '#8a4a3c')}*(.82+.36*m)*(ly>0.?.88:1.),lp*.70*sk); rgh=mix(rgh,.42,lp*sk); base*=1.-.60*smoothstep(.0012,.0002,abs(ly))*step(0.,lw)*step(.08,q.z);
       ${o.ombre ? `float bb=smoothstep(1.590,1.560,q.y+(n-.5)*.02+smoothstep(.03,.06,ax)*-.02)*smoothstep(-.01,.03,q.z)*(1.-lp)*smoothstep(1.488,1.51,q.y); base=mix(base,HC*1.2,bb*${o.ombre.toFixed(2)}*(.35+.9*m)*sk);` : ''}
       ${F ? '' : `float rd=0.; for(int i=0;i<2;i++) rd=max(rd,smoothstep(.0010,.0002,abs(q.y-1.676-float(i)*.013-.003*sin(ax*60.)+(n-.5)*.006))); base*=1.-.10*rd*smoothstep(.045,.025,ax)*fz;`}
       ${CI ? `{ float L=0.; for(int i=0;i<${peaux ? Math.min(3, 1 + CI) : 1};i++){ vec2 a=vec2(.058-float(i)*.0115,1.672-float(i)*.004), b=vec2(.036-float(i)*.0105,1.570+float(i)*.003), p2=vec2(q.x,q.y)-a, d2=b-a; float t=clamp(dot(p2,d2)/dot(d2,d2),0.,1.); float w=.0019*sin(3.14*(.08+.84*t))*(.75+.6*n); L=max(L,smoothstep(w,w*.35,length(p2-d2*t+vec2((n-.5)*.004,0.)))); } L*=fz*step(1.35,er); base=mix(base,base*vec3(1.55,1.18,1.12)+vec3(.05,.015,.012),L*.75*sk); gHd+=vec2(dFdx(L),dFdy(L))*.22; rgh=mix(rgh,.36,L*sk); }` : ''}
       ${o.ocre && !PT ? `float st=max(smoothstep(.0030,.0014,abs(q.y-1.6055+ax*.10)),smoothstep(.0030,.0014,abs(q.y-1.5955+ax*.10)))*smoothstep(.028,.034,ax)*smoothstep(.060,.052,ax)*fz*step(.02,q.z); base=mix(base,vec3(.30,.060,.026),st*(.25+.60*n*step(.36,m))*sk);` : ''}
       ${PT && peaux ? `{ float v=q.y+(n-.5)*.008; float bd=smoothstep(1.606,1.610,v)*smoothstep(1.650,1.645,v)*smoothstep(-.01,.01,q.z); base=mix(base,vec3(.27,.052,.022),bd*(.45+.45*n)*sk); float ra=smoothstep(.0030,.0014,abs(fract(ax*62.+.25+(n-.5)*.12)-.5)/62.)*smoothstep(1.604,1.600,v)*smoothstep(${(1.572 - .012 * PT).toFixed(3)},1.590,v)*fz*step(.014,ax); base=mix(base,vec3(.012,.011,.010),ra*.8*sk); }` : ''}
     }
     ${PT && !peaux ? '' : ''}
   }
   if(cl>.01){ float a=texture(uN3,q*3.1).r, b=texture(uN3,q*12.).r, d=texture(uN3,q*42.).a;
     ${peaux ? `float pil=smoothstep(.10,.45,vEx.w); // là où c'est de la fourrure, pas de coutures
     float tun=step(.63,q.y)*step(q.y,1.47)*(1.-pil), arm=smoothstep(.20,.24,ax)*step(.9,q.y)*(1.-pil); float jx=ax-.118-.012*sin(q.y*9.), jd=q.z<0.&&q.y>1.05?ax:9., jy=abs(q.y-1.262-.014*cos(q.x*14.)); float seam=min(min(abs(jx),jd),arm>.5?9.:jy+.0014); if(arm>.5) seam=min(abs(q.z+.018),abs(q.y-1.205));
     float pan=fract(sin(dot(vec3(step(0.,jx),step(1.262,q.y)+2.*step(0.,q.z),floor(q.x*2.+.5)),vec3(12.9,41.7,7.3)))*437.5); base*=mix(1.,.80+.34*pan,tun);
     base*=.60+.46*a+.34*b; float use=smoothstep(.46,.72,b*.55+a*.5); base=mix(base,base*vec3(1.42,1.36,1.26)+.012,use*.30*(1.-pil)); float cras=smoothstep(.80,.64,q.y+(a-.5)*.10)*step(.6,q.y)+smoothstep(1.02,.93,q.y+(a-.5)*.08)*step(.27,ax)+.7*exp(-pow((q.y-1.03)/.035,2.)); base*=mix(vec3(1.),vec3(.58,.50,.42),clamp(cras,0.,1.)*.75*(1.-pil)); rgh=mix(rgh,.96-.14*a,cl);
     float gn=texture(uN3,q*95.).a, pl=texture(uN3,q*vec3(16.,5.5,16.)).r, h=b*.8+d*.28+gn*.18+pl*1.5*(1.-pil); gHd+=vec2(dFdx(h),dFdy(h))*.85*cl;
     { float bt=step(.12,q.y)*step(q.y,.345)*step(ax,.24); float an2=atan(q.x-sign(q.x)*.097,q.z+.021); float l1=abs(fract((q.y-.12)*11.+an2*.159)-.5), l2=abs(fract((q.y-.12)*11.-an2*.159)-.5); float lc=smoothstep(.09,.05,min(l1,l2)); base=mix(base,vec3(.040,.024,.015),bt*lc*.85*cl); gHd+=vec2(dFdx(lc),dFdy(lc))*.8*bt; }
     float bo=smoothstep(.0085,.0,seam)*tun; gHd+=vec2(dFdx(bo),dFdy(bo))*.45; base*=1.-.62*tun*smoothstep(.0030,.0008,seam)*cl; float dg=step(.50,fract((q.y+q.x*.7+q.z*.7)*82.+seam*45.)); base=mix(base,vec3(.27,.21,.13),tun*smoothstep(.0062,.0048,seam)*dg*cl*.55);
     ${PT ? `{ float w=q.y*${(30 + 6 * PT).toFixed(1)}+ax*9.+(a-.5)*5.+(b-.5)*1.6; float s1=smoothstep(.15,.45,sin(w)), s2=smoothstep(.35,.62,sin(w*.5+2.)); vec3 oc=mix(vec3(.030,.024,.020),vec3(.25,.055,.022),s2); base=mix(base,oc*(.6+.8*b),s1*smoothstep(.28,.52,b+.25)*${(.66 + .08 * PT).toFixed(2)}*(1.-pil*.7)*step(.12,q.y)*cl); }` : ''}
     float rw=0.; for(int i=0;i<${2 + Math.min(2, o.ventre ?? 0)};i++){ float y0=.690+float(i)*.019; float an=atan(q.x,q.z)*31.; vec2 g=vec2(fract(an)-.5,(q.y-y0)*74.); rw=max(rw,smoothstep(.36,.22,length(g))); } float rz_=step(q.y,.770)*step(.665,q.y)*step(ax,.24)*(1.-pil); base=mix(base,vec3(.60,.52,.38)*(.8+.4*b),rw*rz_*cl); rgh=mix(rgh,.38,rw*rz_*cl);`
      : `float aa=1.-smoothstep(.2,.7,fwidth(q.y*420.)); float jean=step(q.y,.90)*step(.075,q.y)*step(ax,.24); float tw=sin((q.x+q.z)*900.+q.y*900.)*.5+.5; base*=.84+.18*a+.16*b; base*=mix(1.,.86+.22*tw,aa*jean);
     float co=1.-jean, cm=step(.09,q.y)*co; float cj=1e3; cj=min(cj,ax>.20?abs(q.z+.016):abs(ax-.128)); cj=min(cj,abs(q.y-1.300-.02*cos(q.x*12.))+step(.2,ax)); base*=1.-.38*smoothstep(.0028,.0006,cj)*cm*cl; float bj=smoothstep(.009,.0,cj)*cm; gHd+=vec2(dFdx(bj),dFdy(bj))*.3*cl;
     ${o.jean ? `float zp=step(q.y,1.40)*step(.93,q.y)*step(0.,q.z); base=mix(base,vec3(.55,.53,.49)*(.6+.5*step(.5,fract(q.y*160.))),zp*smoothstep(.0045,.0032,ax)); base*=1.-.5*zp*smoothstep(.0025,.0,abs(ax-.0080)); base=mix(base,base*1.75+vec3(.012,.016,.022),jean*(.55*smoothstep(.10,.0,abs(ax-.10))*smoothstep(.02,.06,q.z)*smoothstep(.30,.55,q.y)*b+.18*b)); float sm=smoothstep(.0022,.0010,abs(abs(q.z+.004)-.0045))*step(.13,ax)*step(.5,fract(q.y*150.)); base=mix(base,vec3(.30,.18,.07),sm*jean*.6);` : ''} rgh=mix(rgh,.93,cl); float pl=texture(uN3,q*vec3(13.,6.,13.)).r, h=b*.5+d*.18+tw*.10*aa+pl*.7; gHd+=vec2(dFdx(h),dFdy(h))*.75*cl;`} }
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
  if (c.assis > .01) { const k = c.assis; c.list[0].position.y -= .60 * k * (c.spec.jambes ?? 1); for (const n of ['L', 'R']) { const d = n === 'L' ? 1 : -1; toward(B[`H${n}_0`], k, d * .10, 0, -1.98); toward(B[`H${n}_1`], k, 0, 0, 2.30); toward(B[`H${n}_2`], k, 0, 0, -.30); toward(B[`A${n}_0`], k, d * .12, 0, -.85 + .05 * Math.sin(t * .8 + d)); toward(B[`A${n}_1`], k, 0, 0, -.85); } rx(B.spine, .26 * k); rx(B.neck1, -.12 * k); }
  // sagaie : garde sa direction dans le monde, disparaît le temps d'en reprendre une
  if (B.sagaie) { if (c.vide > 0) { c.vide -= dt; hide = .001; } c.hideS = c.vide > 0 ? 0 : damp(c.hideS ?? 1, 1, 14, dt); const z = Math.max(.001, c.hideS) * (c.sansArme ? .001 : 1); B.sagaie.scale.setScalar(z); c.tiltS = damp(c.tiltS ?? tilt, tilt, thr >= 0 ? 30 : 9, dt); c.obj.getWorldQuaternion(qw); B.sagaie.parent.getWorldQuaternion(qb).invert(); B.sagaie.quaternion.copy(qb).multiply(qw).multiply(qr.setFromAxisAngle(X, -c.tiltS)); }
  if (B.cape1) { c.kS = damp(c.kS ?? 0, clamp(sp / 5) * .5, 4, dt); rx(B.cape1, c.kS * .5 + Math.sin(cy * 2) * .04 * W); rx(B.cape2, c.kS * .7 + Math.sin(cy * 2 - .8) * .09 * W); rz(B.cape2, Math.sin(cy) * .05 * W); }
  // cheveux longs : retard et balancement
  if (B.meche1) { const v = clamp(sp / 5) * .5; c.mS = damp(c.mS ?? 0, v, 4, dt); rx(B.meche1, c.mS * .55 + Math.sin(cy * 2) * .06 * W); ry(B.meche1, -c.turnS * .05); rz(B.meche1, Math.sin(cy) * .10 * W); if (B.meche2) { rx(B.meche2, c.mS * .5 + Math.sin(cy * 2 - .9) * .10 * W); rz(B.meche2, Math.sin(cy - .8) * .16 * W); } }
}

const PEAUX = { haut: '#a3906f', bas: '#4e3b2b', pied: '#4a3324', poil: '#86643f', poil2: '#5c432c', ceint: '#33241a', sac: '#5e3c24', frange: '#5a3a22' };
const mel = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
/** les bonus choisis redessinent le corps : même homme, autre vie */
function corpsDe(o, m) {
  const M = k => m[k] || 0, V = o.tenue === 'ville' ? .75 : 1, p = { ...o, c: { ...o.c } }; // V : plus discret sur l'humain d'aujourd'hui
  if (M('muscles')) { p.jambes = [0, .14, .20, .25][M('muscles')] * V; }
  if (M('machoire')) { p.k = o.k + [0, .15, .23, .30][M('machoire')] * V; p.bras = M('machoire') * V; }
  if (M('metabo')) p.ventre = M('metabo') * V;
  if (M('peau')) { p.cicatrices = M('peau'); if (V === 1) p.pelisse = M('peau'); else p.epais = M('peau'); }
  if (M('sens')) { p.iris = o.tenue === 'ville' ? '#7fb0b4' : '#b8822c'; p.oeil = M('sens'); p.plumes = M('sens'); }
  if (M('camouflage')) { p.peint = M('camouflage'); if (V < 1) { const g = .55 + .15 * M('camouflage'); Object.assign(p.c, { haut: mel(o.c.haut, '#4c4f43', g), cote: mel(o.c.cote, '#3f4238', g), col: mel(o.c.col, '#7c7a6a', g), bas: mel(o.c.bas, '#33352f', g) }); p.basket = '#4a4d44'; } }
  return p;
}
const evolue = (o, traits) => ({ ...humain(o), traits, variante(m) { const { id, file, ...v } = humain(corpsDe(o, m)); return v; } });
export const sapiens = evolue({ id: 'sapiens', tenue: 'peaux', skin: '#7d5844', hair: '#49342a', iris: '#3b2212', levres: '#7a4a40', coif: 'longs', barbe: .30, sagaie: true, carquois: true, ocre: true, k: 1.03, c: PEAUX }, { muscles: { nom: 'Longues jambes', effet: 'Tu cours plus vite' }, machoire: { nom: 'Carrure de lanceur', effet: 'Tu attrapes de plus loin' }, peau: { nom: 'Pelisse et cicatrices', effet: 'Une blessure de plus avant de mourir' }, sens: { nom: 'Œil d’aigle', effet: 'Tu repères tes proies' }, camouflage: { nom: 'Peintures d’ocre', effet: 'Les chasseurs te voient de moins loin' }, metabo: { nom: 'Corps bien nourri', effet: 'Chaque repas te fait grandir davantage' } });
export const chasseuse = humain({ id: 'chasseuse', tenue: 'peaux', f: 1, k: .92, skin: '#79543f', hair: '#3a2a20', iris: '#3b2212', levres: '#80473e', coif: 'tresse', sagaie: true, ocre: true, c: { ...PEAUX, haut: '#8b7a62', bas: '#44352a', poil: '#7a5d42', poil2: '#b79d78', sac: '#4f3320' } });
export const moderne = evolue({ id: 'moderne', tenue: 'ville', skin: '#d2a78b', hair: '#553b28', iris: '#4c6456', levres: '#b06a5c', coif: 'court', hf: .30, ombre: .20, k: 1, basket: '#1f6f82', jean: true, sacDos: '#2c3238', sacDos2: '#22272c', c: { haut: '#2a6672', bas: '#39465c', pied: '#e4e0d6', semelle: '#ece8de', col: '#2c6975', cote: '#235661' } }, { muscles: { nom: 'Longues jambes', effet: 'Tu marches plus vite' }, machoire: { nom: 'Épaules larges', effet: 'Tu attrapes de plus loin' }, peau: { nom: 'Cicatrice et gros manteau', effet: 'Tu as déjà survécu à pire' }, sens: { nom: 'Regard clair', effet: 'Tu repères ton repas de loin' }, camouflage: { nom: 'Tenue passe-partout', effet: 'Personne ne te remarque' }, metabo: { nom: 'Bon vivant', effet: 'Chaque repas compte davantage' } });
export const passante = humain({ id: 'passante', tenue: 'manteau', f: 1, k: .92, skin: '#e2b495', hair: '#654836', iris: '#5b4630', levres: '#b4524c', coif: 'carre', hf: .22, sacBand: '#6a3a22', c: { haut: '#c08f56', bas: '#25262c', pied: '#2b2220', semelle: '#1c1816', col: '#c08f56', echarpe: '#b03a34' } });
export const passant = humain({ id: 'passant', tenue: 'manteau', k: 1.10, skin: '#c99676', hair: '#8f8a84', sourcil: '#6b645c', iris: '#5b6b7a', levres: '#a8665a', coif: 'degarni', hf: .2, barbe: .22, nez: .001, long: .70, c: { haut: '#2c3950', bas: '#6d6250', pied: '#3a261a', semelle: '#1c1816', col: '#2c3950', echarpe: '#7c6a55' } });
export default sapiens;
/** Main ouverte (paume contre la paroi, doigts vers le haut) + son tracé 2D pour le pochoir : [a, b, ra, rb] */
export const MAIN2D = [[[.034, -.022], [.084, .034], .0125, .0095], [[.029, .040], [.046, .124], .0098, .0078], [[.008, .046], [.013, .142], .0100, .0080], [[-.013, .044], [-.022, .130], .0096, .0076], [[-.031, .032], [-.056, .100], .0086, .0066], [[0, -.045], [-.004, -.20], .029, .038]];
export const mainOuverte = {
  id: 'mainOuverte', file: 'humain', skin: 'human', col: '#80563f', rough: SK, res: 70, k: .014, bump: .8, detail: .5, rim: .3, aoLen: .02, anim: { noBreath: true },
  build(c) { c.bone('root', null, [0, 0, 0]); c.ell([0, -.002, .012], [.043, .051, .0145], { bone: 'root', k: .02 }); c.ell([.026, -.018, .013], [.018, .034, .014], { bone: 'root', k: .016, rot: [0, 0, -.5] }); for (const [a, b, ra, rb] of MAIN2D) { const m = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * .02, (a[1] + b[1]) / 2, .0125, (ra + rb) / 2 * 1.04]; c.tube([[a[0], a[1], .012, ra], m, [b[0], b[1], .0085, rb]], { bone: 'root', k: .008, seg: 3 }); } c.tube([[-.004, -.19, .016, .040], [-.004, -.30, .030, .048], [-.004, -.42, .055, .054]], { bone: 'root', k: .02, g: 'manche', gk: .004, col: '#7e6143', rough: LE }); },
  glsl: `if(mid==0.){ vec3 q=P*uExt; float n=texture(uN3,q*7.).r, m=texture(uN3,q*34.).r; base*=.75+.5*n; float o=smoothstep(.42,.60,m+(q.y+.03)*1.6)*step(vMat.y,.7); base=mix(base,vec3(.40,.085,.03),o*.65); float pli=smoothstep(.0016,.0,abs(fract(q.y*24.+.2)-.5)/24.)*step(.05,q.y); base*=1.-.35*pli; }`
};
