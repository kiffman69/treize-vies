// Toumaï (Sahelanthropus tchadensis, −7 Ma) — grand singe velu au visage plat et à l'arcade massive. Hauteur ≈ 1.2 unité, pose de repos debout.
// c.up (0 = à quatre pattes, appuyé sur les mains → 1 = debout) est piloté par l'étape ; c.wob = déséquilibre des premiers pas ; actions : throw, manger, cri.
// Poses tenues par l'étape (0..1) : c.assis (sur une branche ; c.auSol = 1 : par terre), c.grimpe (le long d'un tronc), c.pend (accroché par les bras au point monde c.prise), c.tend (la main gauche vers le point monde c.main).
import * as THREE from '../../vendor/three.module.js';
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), H = V(), T = V(), K = V(), D = V(), E = V(), F = V(), P0 = V(), N = V(), S = V(), Z = V(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), yq = Q(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), frac = x => x - Math.floor(x);
const pre = (b, a) => b && b.quaternion.premultiply(q1.setFromAxisAngle(X, a));

/** IK du bras vers le point monde G, coude vers le pôle monde pl, dosage w */
function reach(L, G, pl, w, sc) {
  const [b0, b1] = L.b, R = L.rest; E.set(R[1][0] - R[0][0], R[1][1] - R[0][1], R[1][2] - R[0][2]); F.set(R[2][0] - R[1][0], R[2][1] - R[1][1], R[2][2] - R[1][2]); const l1 = E.length() * sc, l2 = F.length() * sc;
  b0.getWorldPosition(H); D.copy(G).sub(H); const d = clamp(D.length(), Math.abs(l1 - l2) * 1.1 + .001, (l1 + l2) * .997); D.normalize(); N.copy(pl).addScaledVector(D, -pl.dot(D)).normalize(); const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
  K.copy(D).multiplyScalar(ca * l1).addScaledVector(N, sa * l1); D.multiplyScalar(d).sub(K).normalize(); K.normalize();
  b0.parent.getWorldQuaternion(q2); q3.setFromUnitVectors(E.normalize(), K.applyQuaternion(q4.copy(q2).invert())); b0.quaternion.slerp(q3, w); q2.multiply(b0.quaternion); q3.setFromUnitVectors(F.normalize(), D.applyQuaternion(q4.copy(q2).invert())); b1.quaternion.slerp(q3, w); }
/** oriente la main (repère monde) */
const palm = (L, w, dq) => { const b = L.b[2]; b.parent.getWorldQuaternion(q2); b.quaternion.slerp(q2.invert().multiply(dq), w); };

function animate(c, dt, s) {
  if (!c.own) { c.own = true; c.spec = { ...c.spec, anim: { ...c.spec.anim } }; }
  const { B, sp, act, rx, ry, rz } = s, A = c.spec.anim, sc = c.obj.scale.x, t = c.t, cy = c.cycle * TAU, th = act('throw'), ma = act('manger'), cri = act('cri'), dead = act('die') >= 0, ground = s.ground || (() => 0);
  c.upS = damp(c.upS ?? c.up ?? 1, Math.max(c.up ?? 1, th >= 0 ? .66 : 0), th >= 0 ? 13 : c.upK ?? 4, dt); const u = c.upS, e = smooth(0, 1, u), hw = dead ? 0 : 1 - smooth(.30, .60, u), run = clamp((sp / Math.sqrt(9 * .54 * sc) - .55) / .9), mv = clamp(sp / (.54 * sc));
  // le bassin bascule autour des hanches ; les jambes gardent leur appui
  const bend = ma >= 0 ? Math.sin(clamp(ma * 2.2) * Math.PI) * lerp(.12, .55, e) : 0, th0 = lerp(1.06, .07, e) + run * .17 * e + bend + Math.sin(t * 1.1) * .012 + (c.tend || 0) * .82; A.crouch = lerp(.15, .035, e) + bend * .32; A.stride = lerp(1.15, 1.35, e); A.lift = lerp(.13, .17, e); A.stance = lerp(1.12, .92, e); A.roll = lerp(.05, .035, e); A.bob = lerp(.03, .05, e);
  rx(B.root, th0); for (const L of c.legs) pre(L.b[0], -th0);
  const sway = Math.sin(cy) * mv; rx(B.spine, lerp(-.10, .02, e)); rx(B.chest, lerp(.16, -.03, e)); ry(B.spine, -sway * .10); ry(B.chest, -sway * lerp(.05, .13, e)); rz(B.spine, sway * .04);
  const tc = th0 + lerp(.06, -.01, e); pre(B.neck, -tc * lerp(.50, .35, e)); pre(B.head, -tc * lerp(.44, .55, e) + bend * .3);
  if (c.wob > 0) { c.wob = Math.max(0, c.wob - dt * .38); rz(B.root, Math.sin(t * 5.1) * .10 * c.wob); rx(B.spine, Math.sin(t * 3.7) * .09 * c.wob); }
  // clignement
  c.bl = (c.bl ?? 2) - dt; if (c.bl < 0) c.bl = 1.2 + Math.random() * 3.6; const bk = c.bl < .16 ? Math.sin(c.bl / .16 * Math.PI) : 0, lid = Math.max(bk, dead ? 1 : 0); rx(B.lidL, lid * .95); rx(B.lidR, lid * .95);
  if (cri >= 0) { const o = smooth(0, .15, cri) * (1 - smooth(.8, 1, cri)); rx(B.jaw, o * .42); pre(B.head, -o * .22); }
  if (ma >= .42) rx(B.jaw, .11 * (1 + Math.sin(t * 21)) * (1 - smooth(.85, 1, ma)));
  // bras : balancier debout ↔ appui sur les mains
  c.obj.getWorldQuaternion(yq); Z.set(0, 0, 1).applyQuaternion(yq); Z.y = 0; Z.normalize(); yq.setFromUnitVectors(Z.clone().set(0, 0, 1), Z); if (Z.z < -.999) yq.setFromAxisAngle(Y, Math.PI); S.crossVectors(Y, Z); c.obj.updateMatrixWorld(true);
  const f = dt > 0 ? frac(c.cycle - (c.cy0 ?? c.cycle) + 1) / dt : 0; c.cy0 = c.cycle; const moving = f > .05 && sp > .12 * .54 * sc, duty = lerp(.66, .42, run), of = lerp(.27, .5, smooth(.4, .9, run));
  for (const L of c.arms) {
    const sd = L.side, [b0, b1, b2] = L.b, fg = B[sd > 0 ? 'fingL' : 'fingR'], ph = Math.cos(cy + (sd > 0 ? 0 : Math.PI)), w = c.wob || 0; b0.quaternion.identity(); b1.quaternion.identity(); b2.quaternion.identity();
    const am = mv * lerp(.42, .72, run); rx(b0, -tc * .92 + ph * am + .04 - run * .1); rz(b0, sd * (-.17 + w * (.95 + .25 * Math.sin(t * 6 + sd)))); rx(b1, -(.26 + run * .95 * e + Math.max(0, -ph) * am * .5 - w * .1)); ry(b2, sd * .9 * e); let curl = .42;
    if (hw > .01) { // appui
      const h = L.h ??= { p: V(), a: V(), b: V(), k: 1, on: false }; b0.getWorldPosition(P0); P0.addScaledVector(Z, (.085 - .02 * run) * sc).addScaledVector(S, sd * .015 * sc); P0.y = ground(P0.x, P0.z); if (!h.on) { h.on = true; h.p.copy(P0); h.a.copy(P0); h.k = 1; }
      const pf = frac(c.cycle + of + (sd > 0 ? 0 : .5)), er = Math.hypot(h.a.x - P0.x, h.a.z - P0.z) / sc; let up = 0;
      if (moving) { if (pf < duty) { if (h.k < 1) { h.a.copy(h.p); h.k = 1; } if (er > .5) h.a.copy(P0); h.p.copy(h.a); } else { if (h.k >= 1) { h.b.copy(h.a); h.k = 0; } const k = (pf - duty) / (1 - duty), a = duty / f * .5; T.copy(P0).addScaledVector(Z, sp * a); T.y = ground(T.x, T.z); h.p.lerpVectors(h.b, T, k * k * (3 - 2 * k)); up = Math.sin(k * Math.PI); h.a.copy(h.p); } }
      else { const o = c.arms.find(x => x !== L).h; if (h.k >= 1 && er > .13 && !(o && o.k < 1)) { h.k = 0; h.b.copy(h.a); } if (h.k < 1) { h.k = Math.min(1, h.k + dt * 3.6); h.p.lerpVectors(h.b, P0, smooth(0, 1, h.k)); up = Math.sin(h.k * Math.PI) * .6; h.a.copy(h.p); } else h.p.copy(h.a); }
      T.copy(h.p); T.y += (.034 + up * .095) * sc; const free = (th >= 0 && sd < 0) || (ma >= 0 && sd > 0) ? 0 : 1, ww = hw * free; D.set(0, 0, 0).addScaledVector(Z, -1).addScaledVector(S, sd * .55); N.copy(D); reach(L, T, N.clone(), ww, sc); palm(L, ww, q3.copy(yq).multiply(q4.setFromAxisAngle(Y, -sd * .18)).multiply(q1.setFromAxisAngle(X, -1.38 + up * .95))); curl = lerp(curl, .10 + up * .5, ww);
    } else if (L.h) L.h.on = false;
    if (th >= 0 && sd < 0) { // lancer : armé, fouetté, accompagné
      const w = smooth(0, .16, th) * (1 - smooth(.78, 1, th)), k1 = smooth(.08, .38, th), k2 = smooth(.38, .54, th), k3 = smooth(.54, .8, th); b0.getWorldPosition(P0); const z = lerp(lerp(.12, -.30, k1), lerp(.46, .30, k3), k2), y = lerp(lerp(-.2, .26, k1), lerp(.20, -.38, k3), k2), x = lerp(-.20, lerp(.02, .26, k3), k2); T.copy(P0).addScaledVector(Z, z * sc).addScaledVector(S, x * sc); T.y += y * sc; N.set(0, -.5, 0).addScaledVector(S, -1).addScaledVector(Z, -.3); reach(L, T, N.clone(), w, sc); curl = lerp(1.15, .1, k2);
      ry(B.chest, (-.55 * k1 * (1 - k2) + .45 * k2 * (1 - k3)) * w); }
    else if (sd < 0 && c.stone) curl = 1.1;
    if (ma >= 0 && sd > 0) { const w = smooth(0, .14, ma) * (1 - smooth(.72, 1, ma)), k = smooth(.24, .5, ma); B.head.getWorldPosition(P0); b0.getWorldPosition(T); T.addScaledVector(Z, .30 * sc).addScaledVector(S, -.10 * sc); T.y = Math.max(ground(T.x, T.z) + .12 * sc, T.y - .55 * sc); P0.addScaledVector(Z, .185 * sc).addScaledVector(S, .03 * sc); P0.y -= .085 * sc; T.lerp(P0, k); N.set(0, -.8, 0).addScaledVector(S, 1); reach(L, T, N.clone(), w, sc); rx(b2, .9 * w * k); curl = .9; }
    if (fg) rx(fg, curl);
  }
  if (!dead && (c.assis > .01 || c.grimpe > .01 || c.pend > .01 || c.tend > .01)) poses(c, dt, B, sc, t);
}
const vers = (b, ax, az, k) => { if (b) { q3.setFromAxisAngle(X, ax).multiply(q4.setFromAxisAngle(ZZ, az)); b.quaternion.slerp(q3, k); } }, ZZ = new THREE.Vector3(0, 0, 1), rx = (b, a) => b.quaternion.multiply(q1.setFromAxisAngle(X, a));
/** les tenues hors du sol : jambes d'abord, bras ensuite (ils visent des points du monde) */
function poses(c, dt, B, sc, t) {
  const A = smooth(0, 1, c.assis || 0), G = smooth(0, 1, c.grimpe || 0), P = smooth(0, 1, c.pend || 0), H_ = smooth(0, 1, c.tend || 0), sol = c.auSol || 0; c.gp = (c.gp || 0) + dt * 9.5; B.root.position.y -= .435 * A * (1 - G); B.root.position.z -= .05 * A;
  for (const L of c.legs) { const s = L.side, b = L.b, ph = c.gp + (s > 0 ? Math.PI : 0); if (A > .01) { vers(b[0], lerp(-1.36, -2.02, sol) + Math.sin(t * .8 + s) * .05, s * lerp(.10, .22, sol), A); vers(b[1], lerp(1.22, 1.62, sol) + Math.sin(t * 1.15 + s * 1.3) * .14 * (1 - sol), 0, A); vers(b[2], lerp(.18, .42, sol), 0, A); } if (G > .01) { vers(b[0], -1.15 + Math.sin(ph) * .55, s * .42, G); vers(b[1], 1.5 - Math.sin(ph) * .35, 0, G); vers(b[2], -.35, 0, G); } if (P > .01) { vers(b[0], -.55 + Math.sin(t * 9 + s * 1.6) * .5, s * .10, P); vers(b[1], .75 + Math.sin(t * 9 + s * 1.6 + 1) * .5, 0, P); } }
  c.obj.updateMatrixWorld(true); for (const L of c.arms) { const sd = L.side, b0 = L.b[0], fg = B[sd > 0 ? 'fingL' : 'fingR']; b0.getWorldPosition(P0);
    if (A > .01 && !(c.actT('manger') >= 0 && sd > 0) && !(c.actT('throw') >= 0 && sd < 0) && !(H_ > .01 && sd > 0)) { T.copy(P0).addScaledVector(S, sd * .055 * sc).addScaledVector(Z, lerp(-.02, .20, sol) * sc); T.y -= lerp(.525, .30, sol) * sc; N.set(0, -.2, 0).addScaledVector(Z, -1).addScaledVector(S, sd * .4); reach(L, T, N.clone(), A * .92, sc); }
    if (G > .01) { T.copy(P0).addScaledVector(Z, .23 * sc).addScaledVector(S, -sd * .05 * sc); T.y += (.16 + Math.sin(c.gp + (sd > 0 ? 0 : Math.PI)) * .20) * sc; N.set(0, -.6, 0).addScaledVector(S, sd); reach(L, T, N.clone(), G, sc); if (fg) rx(fg, .5 * G); }
    if (P > .01 && c.prise) { T.copy(c.prise).addScaledVector(S, sd * .07 * sc); N.set(0, -1, 0).addScaledVector(S, sd * .7); reach(L, T, N.clone(), P, sc); if (fg) rx(fg, .9 * P); }
    if (H_ > .01 && sd > 0 && c.main) { N.set(0, 0, 0).addScaledVector(Z, -.4).addScaledVector(S, 1); reach(L, c.main, N.clone(), H_, sc); if (fg) rx(fg, -.35 * H_); } }
}

/** corps commun ; o = {fur, dark, face, nu, big, sein} */
const corps = o => c => {
  const dk = o.dark, fa = o.face, nu = o.nu, g = o.big ?? 1; const sk = { fur: 0, det: .35, rough: .56 }, mu = (o.mut && c.mut) || {}, MU = mu.muscles || 0, MA = mu.machoire || 0, PE = mu.peau || 0, SE = mu.sens || 0, ME = mu.metabo || 0, cu = 1 + (MU ? .22 + .07 * MU : 0), oe = 1 + (SE ? .55 + .28 * SE : 0), ye = 1 + (SE ? .14 + .07 * SE : 0);
  c.bone('root', null, [0, .54, -.02]);
  c.tube([[0, .485, -.028, .083, 1.3], [0, .595, -.016, .080 * g, 1.22], [0, .735, -.018, .102 * g, 1.24], [0, .850, -.026, .090 * g, 1.46], [0, .915, -.024, .052, 1.35]], { bones: ['spine', 'chest'], at: [0, 2], parent: 'root', seg: 4, k: .05 });
  c.ell([0, .630, .026], [.074, .088, .058], { bone: 'spine', k: .06, fur: .5, col: o.ventre }); c.ell([.054, .822, .044], [.054, .038, .028], { bone: 'chest', m: true, k: .035, fur: .5, col: o.ventre, rot: [0, 0, .25] });
  c.ell([.062, .50, -.068], [.062, .068, .052], { bone: 'root', m: true, k: .05, fur: .8 }); c.ell([.070, .855, -.068], [.058, .088, .036], { bone: 'chest', m: true, k: .06 });
  c.ell([.128, .888, -.026], [.058, .046, .050], { bone: 'chest', m: true, k: .05 }); c.ell([.058, .925, -.036], [.060, .026, .036], { bone: 'chest', m: true, k: .045, rot: [0, 0, -.35] }); // épaules, trapèzes
  // bonus choisis : muscles, toison, réserves
  if (MU) { const d = .021 + .007 * MU; c.ell([.140, .885, -.026], [.062 + d, .056 + d, .056 + d], { bone: 'chest', m: true, k: .05 }); c.ell([.062, .925, -.062], [.070 + d, .040 + d, .046 + d * .6], { bone: 'chest', m: true, k: .05, rot: [0, 0, -.3] }); c.ell([.060, .815, .046], [.058 + d * .6, .046 + d * .5, .034 + d], { bone: 'chest', m: true, k: .03, fur: .4, col: o.ventre, rot: [0, 0, .2] }); }
  if (PE) { const d = .010 + .009 * PE; c.ell([0, .910, -.075], [.120 + d, .085 + d, .058 + d], { bone: 'chest', k: .05, fur: 1.9, col: '#d2bd94' }); c.ell([.112, .905, -.040], [.070 + d, .050 + d, .060 + d], { bone: 'chest', m: true, k: .05, fur: 1.9, col: '#c4ae86' }); c.ell([0, .975, -.045], [.066 + d, .050, .050 + d], { bone: 'neck', k: .04, fur: 1.7, col: '#d2bd94' }); }
  if (ME) { const d = .012 + .013 * ME; c.ell([0, .655, .034 + d * .8], [.098 + d, .118 + d, .066 + d], { bone: 'spine', k: .085, fur: .55 }); c.ell([.070, .515, -.078 - d * .5], [.070 + d, .070 + d, .062 + d], { bone: 'root', m: true, k: .05, fur: .7 }); }
  if (o.sein) c.ell([.050, .785, .062], [.030, .040, .028], { bone: 'chest', m: true, k: .03, fur: .12, col: nu });
  c.tube([[0, .895, -.030, .062, 1.1], [0, .960, -.016, .049, 1.05], [0, 1.035, -.004, .045, 1.05]], { bones: ['neck'], parent: 'chest', seg: 3, k: .05 });
  // tête : crâne bas et long, visage court et plat, bourrelet au-dessus des yeux
  c.bone('head', 'neck', [0, 1.012, .006]);
  c.ell([0, 1.082, -.018], [.0655, .0535, .083], { bone: 'head', k: .03, fur: .6 }); c.ell([0, 1.052, -.058], [.055, .044, .044], { bone: 'head', k: .04, fur: .7 });
  if (MA) { const h = .008 + .008 * MA; c.ell([0, 1.112, -.040], [.010, .020 + h * .7, .078], { bone: 'head', k: .022, fur: .7, col: '#2e221a' }); c.ell([.056, 1.090, -.004], [.018 + h * .5, .034, .034], { bone: 'head', m: true, k: .02, fur: .6 }); c.ell([.052, 1.005, .040], [.020 + h, .034 + h * .4, .030], { bone: 'head', m: true, k: .018, col: fa, ...sk, fur: .12 }); } // crête et muscles de la mâchoire
  c.ell([0, 1.050, .046], [.055, .056, .042], { bone: 'head', k: .025, col: fa, ...sk });
  c.ell([.033, 1.0885, .0745], [.035, .0118, .0165], { bone: 'head', m: true, k: .016, col: dk, ...sk, rot: [.1, .24, -.06] }); c.ell([0, 1.0860, .0815], [.024, .0095, .0125], { bone: 'head', k: .016, col: dk, ...sk }); // torus sus-orbitaire
  c.ell([.044, 1.044, .062], [.022, .017, .022], { bone: 'head', m: true, k: .022, col: fa, ...sk }); // pommettes
  c.ell([0, 1.004, .076], [.043, .032, .034], { bone: 'head', k: .025, col: fa, ...sk }); c.ell([0, 1.0085, .101], [.031, .0135, .0125], { bone: 'head', k: .013, col: fa, ...sk }); // museau court, lèvre
  c.ell([0, 1.060, .089], [.0085, .024, .0085], { bone: 'head', k: .012, col: fa, ...sk }); c.ell([0, 1.0345, .1035], [.0115, .0075, .009], { bone: 'head', k: .009, col: dk, ...sk }); c.ell([.0115, 1.0325, .0985], [.0085, .0065, .0085], { bone: 'head', m: true, k: .006, col: dk, ...sk });
  c.ell([.0068, 1.0285, .1105], [.0042, .0032, .007], { sub: true, m: true, bone: 'head', k: .003, col: '#160d09', ...sk });
  c.ell([.031, 1.0690, .0995], [.021, .0125, .0125], { sub: true, m: true, bone: 'head', k: .012, col: dk, ...sk }); c.ell([.0305, 1.0675, .082], [.0112 * ye, .0068 * ye, .016], { sub: true, m: true, bone: 'head', k: .003, col: '#2a1c15', ...sk, rot: [0, 0, .12] }); // orbites, paupières
  c.bone('jaw', 'head', [0, 1.012, .018]);
  c.tube([[.040, .998, .022, .015], [.033, .980, .060, .016], [.012, .976, .088, .0165], [0, .976, .091, .0165]], { bone: 'jaw', m: true, g: 'jaw', gk: .022, seg: 3, k: .012, col: fa, ...sk, fur: .10 }); c.ell([0, .990, .096], [.027, .0085, .0125], { bone: 'jaw', g: 'jaw', gk: .022, k: .010, col: fa, ...sk }); c.ell([0, .968, .040], [.034, .014, .040], { bone: 'jaw', g: 'jaw', k: .015, fur: .35 });
  if (!o.loin) c.ell([0, .9985, .104], [.0290, .0014, .020], { sub: true, k: .003, bone: 'jaw', col: '#3a201a', det: .2, rough: .5, fur: 0 });
  c.eye([.0300, 1.0675, .0715], .0125 * (1 + (ye - 1) * .5), { bone: 'head', iris: SE ? '#b8701e' : '#432611', look: [.10, -.05, 1] });
  for (const [b, x] of [['lidL', .0300], ['lidR', -.0300]]) { c.bone(b, 'head', [x, 1.0675, .0715]); c.part(new THREE.SphereGeometry(.0133 * (1 + (ye - 1) * .5), 18, 8, 0, TAU, 0, SE ? 1.02 : 1.24).rotateX(.16).translate(x, 1.0675, .0715), { bone: b, col: dk, mat: 'skin', rough: .55, det: .2 }); c.part(new THREE.SphereGeometry(.0131 * (1 + (ye - 1) * .5), 18, 8, 0, TAU, 2.05, 1.09).rotateX(.05).translate(x, 1.0675, .0715), { bone: 'head', col: fa, mat: 'skin', rough: .55, det: .2 }); }
  c.ell([.0755 + .012 * (oe - 1), 1.058 + .006 * (oe - 1), -.006], [.0065, .0235 * oe, .0165 * oe], { bone: 'head', m: true, k: .008, col: fa, ...sk, rot: [0, -.45, -.12] }); c.ell([.0815 + .012 * (oe - 1), 1.058 + .006 * (oe - 1), .001], [.0045, .015 * oe, .0095 * oe], { sub: true, bone: 'head', m: true, k: .005, col: dk, ...sk, rot: [0, -.45, -.12] });
  c.ell([.058, 1.020, .022], [.018, .036, .020], { bone: 'head', m: true, k: .02, fur: .8 }); // favoris
  // jambes fléchies, pied à gros orteil encore un peu écarté
  c.leg({ name: 'H', parent: 'root', pts: [[.070, .54, -.02, .078 * g], [.086, .300, .018, .046], [.084, .062, -.030, .0265], [.092, .020, .078, .021]], bulge: [1.10, 1.14, 1], gk: .085, k: .03, toes: { n: 4, len: .150, r: .0108, spread: .34, lens: [1, 1.02, .97, .86], col: nu } });
  c.ell([.083, .024, -.052], [.021, .023, .026], { bone: 'HL_2', m: true, g: 'legHL', k: .02, col: nu, ...sk }); c.ell([.089, .023, .030], [.031, .017, .062], { bone: 'HL_2', m: true, g: 'legHL', k: .02, col: nu, ...sk, fur: .15 }); c.tube([[.072, .022, .012, .0150], [.050, .016, .062, .0135], [.045, .0135, .090, .0125]], { bone: 'HL_2', m: true, g: 'legHL', k: .012, col: nu, ...sk, seg: 2 });
  if (MU) { const d = .013 + .006 * MU; c.ell([.098, .420, .006], [.052 + d, .095, .058 + d], { bone: 'HL_0', m: true, g: 'legHL', k: .04 }); c.ell([.087, .205, -.022], [.036 + d, .066, .038 + d], { bone: 'HL_1', m: true, g: 'legHL', k: .03 }); } if (MA) c.spike([.0225, .999, .098], [.0235, .984 - .004 * MA, .101], .0034, { bone: 'head', m: true, col: '#efe4c8' });
  // bras très longs
  c.arm({ name: 'A', parent: 'chest', front: true, pts: [[.150, .893, -.022, .050 * g * cu], [.228, .645, -.046, .0375 * cu], [.290, .400, -.018, .0225 * (1 + (cu - 1) * .5)], [.303, .345, -.012, .024]], bulge: [1.16, 1.24, 1], gk: .06, k: .025 });
  const hg = { bone: 'AL_2', m: true, g: 'legAL', col: nu, ...sk }; c.ell([.300, .352, -.016], [.0305, .044, .0135], { ...hg, k: .014, rot: [0, 0, .2] }); c.bone('fingL', 'AL_2', [.308, .318, -.014], true);
  for (let i = 0; i < 4; i++) { const x = .2885 + i * .0148, l = [.066, .076, .072, .058][i]; c.tube([[x, .326, -.015, .0096], [x + .004 + i * .001, .326 - l * .5, -.0165, .0088], [x + .007 + i * .002, .326 - l, -.022, .0072]], { ...hg, bone: 'fingL', k: .0045, seg: 2 }); }
  c.tube([[.276, .368, -.018, .0115], [.262, .342, -.026, .0100], [.258, .316, -.032, .0080]], { ...hg, k: .008, seg: 2 });
  c.front = []; c.back = []; c.neck = ['neck', 'head'];
};
/** poils plaqués vers le bas, épars sur le ventre et le visage ; dos plus clair d'usure */
const poil = (p, w) => { const [x, y, z] = p, ax = Math.abs(x); // zones nues : visage, mains, pieds
  if (y > .94 && z > .02) { const e = Math.hypot(ax / lerp(.054, .069, smooth(1.0, 1.07, y)), (y - 1.034) / (y > 1.034 ? .064 : .058)); w.vis = Math.max(smooth(.86, 1.12, e), 1 - smooth(.022, .048, z)); w.fur *= smooth(.1, 1, w.vis); } w.fur *= .55 + .45 * Math.max(smooth(.70, .84, y) * smooth(1.02, .95, y), smooth(.17, .22, ax) * smooth(.38, .5, y)); if (y < .10) w.fur *= smooth(.045, .10, y); if (ax > .235 && y < .42) w.fur *= smooth(.375, .42, y); };
/** à la lisière du poil, les coques rases assombrissent : on compense pour fondre peau et pelage */
const lisere = f => f > .04 ? lerp(1.32, 1, smooth(.08, .5, f)) : 1;
const paint = o => (p, n, c, w) => { if (w.mat) return c; poil(p, w); const f = w.fur, dos = clamp(-n[2]) * smooth(.45, .8, p[1]), k = w.vis ? smooth(.0, .8, w.vis) : 0; return c.map((v, i) => lerp(v, o[i], k * .85) * (1 + dos * [.30, .22, .14][i] * f) * lisere(f)); };
const base = { skin: 'fur', rough: .78, k: .05, bump: .55, rim: .8, fur: { len: .050, density: 290, droop: .76 }, anim: { stride: 1.8, bob: .05, lift: .17, crouch: .035, lookK: .8, jawOpen: .34, lunge: .10, lungeZ: 0, armSwing: .6, dieRoll: 1.35, dieSink: .5, breath: 2 },
  fine: [{ min: [-.10, .945, -.115], max: [.10, 1.17, .135], k: 2.9 }, { min: [.24, .235, -.065], max: [.35, .40, .03], k: 1.6 }, { min: [-.35, .235, -.065], max: [-.24, .40, .03], k: 1.6 }], glsl: 'if(mid==0.){ float z_=texture(uN3,P*vec3(7.,1.3,7.)).r; base*=.62+.8*z_; base=mix(base,base*vec3(1.35,1.12,.86),smoothstep(.5,.72,texture(uN3,P*1.9+.37).r)*.6); }', preview: { faceD: .16, faceZ: .06, face: [.45, .22, 1] }, comb: (p, n) => p[1] > 1.03 ? [p[0] * 4, -.3, -1] : Math.abs(p[0]) > .15 && p[1] > .4 ? [.25 * Math.sign(p[0]), -1, -.25] : [0, -1, -.22], animate };
const glB = base.glsl;
export const toumai = { ...base, id: 'toumai', file: 'toumai', res: 100, col: '#74634f',
  traits: { muscles: { nom: 'Épaules et cuisses massives', effet: 'Tu cours plus vite' }, machoire: { nom: 'Crête et grosse mâchoire', effet: 'Tu attrapes de plus loin' }, peau: { nom: 'Toison d’épaules', effet: 'Une blessure de plus avant de mourir' }, sens: { nom: 'Grandes oreilles', effet: 'Tu repères fruits et proies' }, camouflage: { nom: 'Pelage d’herbe sèche', effet: 'Le félin te voit de moins loin' }, metabo: { nom: 'Ventre et réserves', effet: 'Chaque repas te fait grossir davantage' } },
  variante(m) { const o = {}; if (m.peau) o.fur = { len: .056 + .010 * m.peau, density: 280, droop: .74 };
    if (m.camouflage) o.glsl = glB + `if(mid==0.){ float r_=texture(uN3,P*vec3(5.5,.9,5.5)+.21).r; float k_=smoothstep(.40,.62,r_); base=mix(base,mix(vec3(.56,.41,.20),vec3(.27,.185,.095),k_),${(.62 + .10 * m.camouflage).toFixed(2)}*(1.-smoothstep(.93,.96,P.y)*smoothstep(.005,.03,P.z))*smoothstep(.07,.13,P.y)*(1.-smoothstep(.225,.25,abs(P.x))*smoothstep(.43,.39,P.y))); }`; return o; },
  build: corps({ mut: 1, dark: '#5a493d', face: '#8a6f5a', nu: '#6a574a', ventre: '#77614c' }), paint: paint([.47, .405, .335]) };
/** compagnons : une femelle plus claire, un vieux mâle plus large et grisonnant */
/** vus de loin : bouche peinte plutôt que creusée (trop fine pour leur maillage) */
const levres = f => (p, n, c, w) => { const q = f(p, n, c, w), k = w.mat ? 0 : smooth(.008, .003, Math.abs(p[1] - .9985)) * smooth(.082, .095, p[2]) * smooth(.032, .024, Math.abs(p[0])); return k ? q.map(v => v * (1 - .72 * k)) : q; };
const loin = { fine: { min: [-.10, .945, -.115], max: [.10, 1.17, .135], k: 2.2 }, res: 60 };
export const compagnon = { ...base, ...loin, id: 'compagnon', file: 'toumai', col: '#7d6248', build: corps({ dark: '#5b493d', face: '#8a705b', nu: '#675548', ventre: '#93785c', big: .92, loin: 1, sein: true }), paint: levres(paint([.49, .385, .285])) };
export const ancien = { ...base, ...loin, id: 'ancien', file: 'toumai', col: '#50443b', build: corps({ dark: '#40362f', face: '#5d4c40', nu: '#4a3f38', ventre: '#6f6358', big: 1.10, loin: 1 }), paint: levres((p, n, c, w) => { if (w.mat) return c; poil(p, w); const k = clamp(-n[2] + .2) * smooth(.45, .75, p[1]) * w.fur * .65; return c.map((v, i) => lerp(v, [.64, .60, .55][i], k) * lisere(w.fur)); }) };
/** le petit du groupe (0,95 m) : le même corps, tête plus grosse, bras plus courts. On dilate la tête autour du cou et on raccourcit les bras depuis l'épaule */
const TET = 1.30, BRA = .80, NQ = [0, .985, 0], EP = [.150, .893, -.022], autour = (p, o, k) => [o[0] + (p[0] - o[0]) * k, o[1] + (p[1] - o[1]) * k, o[2] + (p[2] - o[2]) * k, ...p.slice(3).map((x, i) => i ? x : x * k)];
const enfant = o => c => {
  const zone = b => /^(head|jaw|lid)/.test(b ?? '') ? 1 : /^(AL_|fing)/.test(b ?? '') ? 2 : 0, w = (p, z) => z === 1 ? autour(p, NQ, TET) : z === 2 ? autour(p, EP, BRA) : p, kz = z => z === 1 ? TET : z === 2 ? BRA : 1, ko = (q, z) => ({ ...q, ...(q?.k ? { k: q.k * kz(z) } : {}), ...(q?.gk ? { gk: q.gk * kz(z) } : {}) });
  const p = Object.create(c); Object.assign(p, { bone: (n, a, q, m) => c.bone(n, a, w(q, zone(n)), m), tube: (L, q = {}) => { const z = zone(q.bone); c.tube(L.map(x => w(x, z)), ko(q, z)); return p; }, ell: (a, r, q = {}) => { const z = zone(q.bone); c.ell(w(a, z), r.map(x => x * kz(z)), ko(q, z)); return p; }, eye: (a, r, q = {}) => { c.eye(w(a, 1), r * TET, q); return p; },
    part: (g, q = {}) => { const z = zone(q.bone); if (z === 1) g.translate(-NQ[0], -NQ[1], -NQ[2]).scale(TET, TET, TET).translate(...NQ); c.part(g, q); return p; }, spike: () => p, leg: q => { c.leg(q); return p; }, arm: q => { c.arm({ ...q, pts: q.pts.map(x => { const y = w(x, 2); y[3] = x[3] * .94; return y; }) }); return p; } });
  corps(o)(p); c.front = p.front; c.back = p.back; c.neck = p.neck; };
const defait = p => p[1] > .985 && Math.abs(p[0]) < .13 ? [0, 1, 2].map(i => NQ[i] + (p[i] - NQ[i]) / TET) : Math.abs(p[0]) > .16 ? [0, 1, 2].map(i => (i ? 1 : Math.sign(p[0])) * EP[i] + (p[i] - (i ? 1 : Math.sign(p[0])) * EP[i]) / BRA) : p, pelageP = levres(paint([.52, .43, .33]));
export const petit = { ...base, id: 'petit', file: 'toumai', res: 60, col: '#6d5138', fur: { len: .040, density: 290, droop: .74 }, fine: { min: [-.14, .94, -.16], max: [.14, 1.24, .18], k: 2.2 }, build: enfant({ dark: '#6a5445', face: '#a08468', nu: '#7d6655', ventre: '#8d7055', big: .96, loin: 1 }), paint: (p, n, c, w) => pelageP(defait(p), n, c, w) };
export default toumai;
