// Animation procédurale : ondulation de nage, marche/trot/galop avec pieds plantés au sol (IK), souffle, regard, actions.
import * as THREE from '../../vendor/three.module.js';
import { clamp, lerp, smooth, damp } from './noise.js';

const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
const a1 = v(), a2 = v(), a3 = v(), a4 = v(), a5 = v(), a6 = v(), hip = v(), kn = v(), an = v(), neu = v(), rr = v(), q1 = q(), q2 = q(), q3 = q(), bodyQ = q(), yawQ = q(), invB = q();
const PI = Math.PI, TAU = PI * 2, frac = x => x - Math.floor(x);
export const rx = (b, a) => b && b.quaternion.multiply(q1.setFromAxisAngle(X, a));
export const ry = (b, a) => b && b.quaternion.multiply(q1.setFromAxisAngle(UP, a));
export const rz = (b, a) => b && b.quaternion.multiply(q1.setFromAxisAngle(Z, a));
const setWorldQ = (b, w) => { b.parent.getWorldQuaternion(q2); b.quaternion.copy(q2.invert().multiply(w)); };
/** oriente un os (repos restDir en espace modèle) vers une direction monde */
function aim(b, restDir, dirW, ref) { a5.copy(dirW).applyQuaternion(q3.copy(ref).invert()); q1.setFromUnitVectors(a6.copy(restDir).normalize(), a5.normalize()); setWorldQ(b, q3.copy(ref).multiply(q1)); b.updateMatrixWorld(true); }

const GAITS = { biped: [0, .5], walk: { HL: 0, FL: .75, HR: .5, FR: .25 } /* mammifères : la main du même côté suit le pied (gauche derrière, gauche devant, droite derrière, droite devant) */, croise: { HL: 0, FL: .25, HR: .5, FR: .75 } /* corps bas aux pattes écartées */, trot: { HL: 0, FR: .02, HR: .5, FL: .52 }, gallop: { HL: 0, HR: .12, FL: .48, FR: .62 } };

export function animate(c, dt, s) {
  const S = c.spec, B = c.B, P = c.P, A = S.anim || {}, sc = c.obj.scale.x, t = c.t, vel = s.vel, spd = vel ? Math.hypot(vel.x, vel.z) : 0, mode = s.mode || (P.legs.length ? 'ground' : 'swim'), ground = s.ground || (() => 0);
  c.speedS = damp(c.speedS, spd, 8, dt); c.turnS = damp(c.turnS, clamp(s.yawRate || 0, s.lookMax ? -2.2 : -4, s.lookMax ? 2.2 : 4), 6, dt); const sp = c.speedS, body = P.ext * sc;
  for (const b of c.list) { b.quaternion.identity(); b.position.copy(b.rest); }
  for (let i = c.acts.length - 1; i >= 0; i--) { c.acts[i].t += dt; if (c.acts[i].t >= c.acts[i].dur) c.acts.splice(i, 1); }
  const root = c.list[0], act = n => c.actT(n), swim = mode === 'swim', eff = s.effort ?? clamp(sp / (body * 1.2));
  c.modeS = damp(c.modeS ?? (swim ? 1 : 0), swim ? 1 : 0, 5, dt);
  // --- ondulation (poissons, reptiles nageurs, serpents, loutre)
  const W = { amp: .22, freq: 2.2, lag: .75, headAmp: .25, axis: 'y', ground: 0, ...(A.wave || {}) }, wk = lerp(W.ground, 1, c.modeS);
  if ((A.wave || swim) && wk > .01) {
    c.wp = (c.wp || 0) + dt * TAU * (W.freq * (.35 + .75 * clamp(eff, 0, 1.6))) ; const am = W.amp * (.35 + .8 * clamp(eff, 0, 1.3)) * wk, r = W.axis === 'x' ? rx : ry;
    P.back.forEach((n, i) => { const k = (i + 1) / P.back.length; r(B[n], am * (.35 + 1.0 * k) * Math.sin(c.wp - (i + 1) * W.lag)); if (W.axis === 'y') ry(B[n], c.turnS * .10 * k); });
    P.front.forEach((n, i) => { const k = (i + 1) / P.front.length; r(B[n], (W.axis === 'x' ? 1 : -1) * am * W.headAmp * Math.sin(c.wp + (i + 1) * W.lag * .6)); if (W.axis === 'y') ry(B[n], c.turnS * .07); });
    r(root, am * W.headAmp * .8 * Math.sin(c.wp + .5)); root.position.x += W.axis === 'y' ? Math.sin(c.wp - .3) * am * P.ext * .035 : 0; if (W.axis === 'x') root.position.y += Math.sin(c.wp) * am * P.ext * .05;
  }
  const g = 1 - c.modeS;
  // --- souffle + port de tête
  const br = Math.sin(t * (A.breath ?? 1.6)) * .5 + .5; if (B.chest && !A.noBreath) { B.chest.scale.setScalar(1 + br * .018); }
  // --- queue libre au sol
  if (g > .05 && !A.wave?.ground) P.back.forEach((n, i) => { const k = (i + 1) / P.back.length; ry(B[n], g * ((A.tailSway ?? .06) * Math.sin(t * 1.3 - i * .55) * (1 + sp * .1) + (A.legSway ?? .05) * Math.sin(c.cycle * TAU - i * .4) * clamp(sp) - c.turnS * .07)); rx(B[n], g * .025 * Math.sin(t * .9 - i * .5) * k); });
  if (g > .05) P.front.forEach((n, i) => ry(B[n], g * c.turnS * .05));
  // --- regard
  let ly = 0, lp = 0; if (s.look) { a1.copy(s.look); c.obj.worldToLocal(a1); const h = (B.head?.restW) || a2.set(0, 0, 0); a1.sub(h); const my = s.lookMax ?? 1.1, mp = Math.min(.7, my * .6), az = Math.atan2(a1.x, a1.z); ly = clamp(az, -my, my); lp = clamp(-Math.atan2(a1.y, Math.hypot(a1.x, a1.z)), -mp, mp); if (Math.abs(az) > (s.lookMax ? 1.2 : 2)) ly = lp = 0; } else if (sp < .3) { ly = Math.sin(t * .37) * Math.sin(t * .21 + 1) * .5; lp = Math.sin(t * .29) * .08; }
  c.lookY = damp(c.lookY, ly, 4, dt); c.lookP = damp(c.lookP, lp, 4, dt); const nk = P.neck.length ? P.neck : (B.head ? ['head'] : []); nk.forEach(n => { ry(B[n], c.lookY / nk.length * (A.lookK ?? .8)); rx(B[n], c.lookP / nk.length * (A.lookK ?? .8)); });
  // --- actions génériques
  let jaw = (A.jawIdle ?? .02) * (1 + br); const bi = act('bite'), ro = act('roar'), ea = act('eat'), hi = act('hit'), di = act('die');
  if (bi >= 0) { const o = bi < .45 ? smooth(0, .45, bi) : 1 - smooth(.45, .62, bi), l = Math.sin(clamp(bi * 1.2) * PI); jaw = Math.max(jaw, o); nk.forEach(n => rx(B[n], l * (A.lunge ?? .35) / nk.length)); root.position.z += l * P.ext * (A.lungeZ ?? .05); }
  if (ro >= 0) { const o = smooth(0, .18, ro) * (1 - smooth(.8, 1, ro)); jaw = Math.max(jaw, o * (1 + .06 * Math.sin(t * 40))); nk.forEach(n => { rx(B[n], -o * (A.roarUp ?? .35) / nk.length); ry(B[n], o * Math.sin(t * 7) * .1 / nk.length); }); }
  if (ea >= 0) { const o = smooth(0, .25, ea) * (1 - smooth(.8, 1, ea)); jaw = Math.max(jaw, o * (.3 + .3 * Math.sin(t * 16))); nk.forEach(n => rx(B[n], o * (A.eatDown ?? .5) / nk.length)); }
  if (hi >= 0) { const o = Math.sin(hi * PI) * (1 - hi); rz(root, o * .35 * Math.sin(hi * 18)); }
  c.jaw = damp(c.jaw, jaw, 26, dt); if (B.jaw) rx(B.jaw, c.jaw * (A.jawOpen ?? .6)); if (B.skull) rx(B.skull, -c.jaw * (A.skullOpen ?? .18));
  // --- pattes
  if (P.legs.length) legs(c, dt, s, sp, mode, ground, sc);
  if (P.arms.length) arms(c, sp, mode);
  if (di >= 0) { const o = smooth(0, .6, di); rz(root, o * (A.dieRoll ?? 1.45)); root.position.y -= o * (A.dieSink ?? .25) * P.ext * .5; }
  S.animate?.(c, dt, { ...s, sp, mode, eff, turn: c.turnS, B, t, act, rx, ry, rz });
}

function arms(c, sp, mode) { const A = c.spec.anim || {}, sw = clamp(sp / (c.legLen || 1) * .35) * (A.armSwing ?? .7); for (const L of c.arms) { const ph = Math.sin(c.cycle * TAU + (L.side > 0 ? 0 : PI)); rx(L.b[0], ph * sw); rz(L.b[0], L.side * (A.armOut ?? 0)); if (L.b[1]) rx(L.b[1], -(A.elbow ?? .25) - Math.max(0, -ph) * sw * .7); } }

function legs(c, dt, s, sp, mode, ground, sc) {
  const A = c.spec.anim || {}, P = c.P, obj = c.obj, root = c.list[0], L0 = c.legs[0]; if (!c.legLen) { c.legLen = Math.max(...c.legs.map(l => Math.max(l.rest[0][1], Math.hypot(...[0, 1, 2].map(i => l.rest[0][i] - l.rest[l.rest.length - 1][i])) * .8))) || .5; }
  const LL = c.legLen * sc, n = c.legs.length, froude = sp / Math.sqrt(9 * LL + 1e-3), bip = n === 2, many = n > 4, run = clamp((froude - .55) / .9);
  const stride = LL * (A.stride ?? (many ? 1.3 : bip ? 1.9 : 1.6)) * (1 + (bip ? .9 : 1.0) * Math.min(froude, 2.2)), duty = clamp(lerp(.66, bip ? .36 : .34, run), .3, .75), T = stride / Math.max(sp, .01);
  bodyQ.copy(obj.quaternion); const yaw = Math.atan2(2 * (bodyQ.w * bodyQ.y + bodyQ.x * bodyQ.z), 1 - 2 * (bodyQ.y * bodyQ.y + bodyQ.x * bodyQ.x)); yawQ.setFromAxisAngle(UP, yaw);
  if (mode !== 'ground') { // nage / air : pattes repliées ou pagaie
    const pd = A.paddle ?? .35, tk = A.tuck ?? .7, sw = mode === 'swim'; for (const L of c.legs) { L.init = false; L.phaseR ??= c.legs.indexOf(L) * 1.7; const ph = Math.sin(c.t * 7 * (.4 + clamp(sp / LL * .2)) + L.phaseR + L.side); rx(L.b[0], (sw ? tk + pd * ph : (L.front ? -.7 : .8))); if (L.b[1]) rx(L.b[1], sw ? -.25 + pd * .6 * Math.cos(c.t * 6 + L.side) : (L.front ? .5 : -.4)); if (L.b[2]) rx(L.b[2], .35); if (A.splay) rz(L.b[0], L.side * A.splay); }
    if (mode === 'air') root.position.y += 0; return; }
  // décalages de phase selon l'allure
  const gal = A.gallop === false ? 0 : smooth(1.15, 1.6, froude), tr = smooth(.45, .75, froude);
  c.legs.forEach((L, i) => { L.phaseR ??= i * 1.7; let o; if (L.phase !== null) o = L.phase; else if (bip) o = i % 2 * .5; else if (many) o = ((L.idx % 2) ^ (L.side > 0 ? 1 : 0)) * .5 + L.idx * .04; else { const k = (L.front ? 'F' : 'H') + (L.side > 0 ? 'L' : 'R'), wrap = (a, b, t) => { let d = b - a; d -= Math.round(d); return a + d * t; }; o = wrap((A.croise ? GAITS.croise : GAITS.walk)[k], GAITS.trot[k], tr); o = wrap(o, GAITS.gallop[k], gal); } L.off = o; });
  // besoin de repas à l'arrêt ?
  let need = 0; const contact = L => L.rest[L.type === 'digi' ? L.rest.length - 2 : L.type === 'planti' ? 2 : L.rest.length - 1];
  for (const L of c.legs) { const r = contact(L); neu.set(r[0] * (A.stance ?? 1), 0, r[2]).multiplyScalar(sc).applyQuaternion(yawQ).add(obj.position); L.nx = neu.x; L.nz = neu.z; if (L.init) need = Math.max(need, Math.hypot(L.plant.x - neu.x, L.plant.z - neu.z) / LL); }
  const f = sp > .12 * LL ? 1 / T : need > .3 ? 1.6 : 0; c.cycle = frac(c.cycle + f * dt);
  // corps : rebond, tangage, roulis
  const bobA = c.legLen * (A.bob ?? .045) * clamp(sp / LL * .8), cy = c.cycle * TAU; root.position.y += bobA * (bip ? -Math.cos(cy * 2 + .6) : lerp(Math.sin(cy * 2), Math.sin(cy) * 1.8, gal)) - c.legLen * (A.crouch ?? .03) - run * c.legLen * .05;
  rz(root, Math.sin(cy) * (A.roll ?? (bip ? .035 : .02)) * clamp(sp / LL)); ry(root, Math.sin(cy) * (A.hipYaw ?? .05) * clamp(sp / LL)); if (gal > 0) { rx(root, Math.sin(cy - .6) * .09 * gal); P.front.slice(0, 2).forEach(nm => rx(c.B[nm], -Math.sin(cy - .2) * .10 * gal)); } rx(root, run * (A.lean ?? .05)); rz(root, -c.turnS * .035 * clamp(sp / LL));
  if (P.neck.length) P.neck.forEach(nm => rx(c.B[nm], Math.sin(cy * 2 + 1) * .03 * clamp(sp / LL)));
  obj.updateMatrixWorld(true);
  const lift = LL * (A.lift ?? .16) * (1 + run * .8);
  for (const L of c.legs) {
    const ph = frac(c.cycle + L.off), gy = ground(L.nx, L.nz); if (!L.init) { L.plant.set(L.nx, gy, L.nz); L.pos.copy(L.plant); L.init = true; L.stance = true; }
    let heel = 0; const err = Math.hypot(L.plant.x - L.nx, L.plant.z - L.nz) / LL;
    if (f === 0 || (ph < duty)) { if (!L.stance) { L.plant.copy(L.pos); L.plant.y = ground(L.pos.x, L.pos.z); L.stance = true; c.onStep?.(L, L.plant); } if (err > 2.2) { L.plant.set(L.nx, gy, L.nz); } L.pos.copy(L.plant); const u = f ? ph / duty : .4; heel = smooth(.6, 1, u) * (.5 + run * .4); }
    else { if (L.stance) { L.stance = false; L.from.copy(L.plant); } const u = (ph - duty) / (1 - duty), e = u * u * (3 - 2 * u), ah = duty * T * .5; L.to.set(L.nx + (s.vel ? s.vel.x : 0) * (f && sp > .12 * LL ? ah : 0), 0, L.nz + (s.vel ? s.vel.z : 0) * (f && sp > .12 * LL ? ah : 0)); L.pos.lerpVectors(L.from, L.to, e); L.pos.y = Math.max(ground(L.pos.x, L.pos.z), lerp(L.from.y, ground(L.to.x, L.to.z), e)) + Math.sin(u * PI) * lift; heel = lerp(.5 + run * .5, -.25, smooth(0, .9, u)); }
    L.heel = heel; solve(L, sc, heel, A);
  }
}

function solve(L, sc, heel, A) {
  const R = L.rest, b = L.b, nb = b.length, digi = L.type === 'digi', pl = L.type === 'planti'; const rv = (i, j, o) => o.set(R[j][0] - R[i][0], R[j][1] - R[i][1], R[j][2] - R[i][2]);
  // cible de la cheville
  const ankleI = digi || pl ? 2 : R.length - 1; an.copy(L.pos);
  if (digi) { const nR = R.length; rv(nR - 2, 2, a1); a1.applyQuaternion(q1.setFromAxisAngle(X, heel * .9)).applyQuaternion(yawQ).multiplyScalar(sc); an.add(a1); an.y += R[nR - 2][1] * sc; }
  else if (pl) { a1.set(0, R[2][1] * sc, 0); an.add(a1); an.y += Math.max(0, heel) * Math.hypot(R[3][0] - R[2][0], R[3][2] - R[2][2]) * sc * .55; } else an.y += R[ankleI][1] * sc;
  b[0].getWorldPosition(hip); rv(0, 1, a1); const l1 = a1.length() * sc; rv(1, ankleI, a2); const l2 = a2.length() * sc;
  a3.copy(an).sub(hip); let d = a3.length(); const mx = (l1 + l2) * .998, mn = Math.abs(l1 - l2) * 1.05 + .001; if (d > mx) { a3.multiplyScalar(mx / d); an.copy(hip).add(a3); d = mx; } else if (d < mn) { a3.multiplyScalar(mn / d); an.copy(hip).add(a3); d = mn; }
  a3.normalize(); // direction hanche→cheville
  // pôle : décalage du genou au repos, tourné avec le corps
  rv(0, ankleI, a4); const rl = a4.length(); a4.normalize(); rv(0, 1, a5); a5.addScaledVector(a4, -a5.dot(a4)); if (a5.lengthSq() < 1e-6 * rl) a5.set(0, 0, L.front ? -1 : 1); a5.applyQuaternion(bodyQ); a5.addScaledVector(a3, -a5.dot(a3)).normalize(); if (!isFinite(a5.x)) a5.set(0, 0, 1);
  const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca); kn.copy(hip).addScaledVector(a3, ca * l1).addScaledVector(a5, sa * l1);
  rr.copy(kn).sub(hip); rv(0, 1, a2); aim(b[0], a2, rr, bodyQ); rr.copy(an).sub(kn); rv(1, ankleI, a2); aim(b[1], a2, rr, bodyQ);
  if (digi) { setWorldQ(b[2], q3.copy(yawQ).multiply(q1.setFromAxisAngle(X, heel * .9))); b[2].updateMatrixWorld(true); if (b[3]) { setWorldQ(b[3], q3.copy(yawQ).multiply(q1.setFromAxisAngle(X, L.stance ? 0 : .5 * Math.max(0, heel)))); b[3].updateMatrixWorld(true); } }
  else if (pl && b[2]) { setWorldQ(b[2], q3.copy(yawQ).multiply(q1.setFromAxisAngle(X, heel * .8))); b[2].updateMatrixWorld(true); }
}
