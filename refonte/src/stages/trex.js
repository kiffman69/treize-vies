// Tyrannosaure (refonte) — tu ne perds rien, rien ne te résiste, et tu ne cours pas. Un verbe : GRONDER. Une seule règle, la distance :
// assez près, tout se fige ; de trop loin, tout s'enfuit ; et pour un rival qui charge, c'est pareil. Puis quelque chose, là-haut, n'écoute pas.
import * as THREE from '../../vendor/three.module.js';
import world from '../worlds/cretace.js'; import trex, { rival } from '../creatures/trex.js'; import purgatorius from '../creatures/purgatorius.js'; import { ornithomimus, edmontosaurus, triceratops, quetzalcoatlus, pachy } from '../creatures/cretace.js';
import { tree, forest, leafMat, barkMat } from '../core/flora.js'; import { clamp, lerp, damp, smooth, angDiff } from '../core/noise.js'; import { OR, dore } from './fil.js';
const v = new THREE.Vector3(), v2 = new THREE.Vector3(), Q = new THREE.Quaternion(), rnd = (a, b) => a + (b - a) * Math.random(), PI = Math.PI, vers = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), loin = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const PORTEE = 14; // jusqu'où ton grondement fige
const poussiere = (g, p, n = 6, s = 1) => g.fx.burst(v2.copy(p).setY(p.y + .1), { n, color: '#98937c', speed: 1.3 * s, up: .7, size: .5 * s, life: 1.1, add: false, alpha: .24, growS: 1.8, spread: .6 * s });

/** proie : elle broute, lève la tête quand tu es à portée de grondement, détale si tu insistes */
function proie(b, dt, g) {
  const p = g.player, R = g.r2; if (!R || b.state === 'corpse' || b.eaten) return; b.fig = Math.max(0, (b.fig ?? 0) - dt); b.fuit = Math.max(0, (b.fuit ?? 0) - dt); const etoile = R.ph === 'etoile' || R.ph === 'fin';
  if (etoile) { b.stun = 0; b.force = { yaw: Math.atan2(world_.x, world_.z), sp: 0 }; if (!b.vuE) { b.vuE = true; b.c.act?.('hit', .6); } return; } // elles ne te regardent plus : elles regardent le ciel
  if (b.fig > 0) { b.force = { yaw: b.yaw, sp: 0 }; b.obj.position.x += Math.sin(g.t * 61 + b.phase) * .012; if (b.fig - dt <= 0) detale(b, 3, p, g); return; }
  if (b.fuit > 0) { b.force = { yaw: b.cap + .35 * Math.sin(g.t * 1.7 + b.phase), sp: b.d.speed * smooth(0, .5, b.fuit) }; b.alerte = 0; return; }
  const bruit = clamp(p.sp / 4); if (b.dist < 9 + 2.5 * bruit) { panique(g, b); return; }
  if (b.dist < PORTEE - .6) { if (!b.alerte) { b.alerte = .01; b.c.act?.('hit', .45); g.son('call', b.pos, { size: .7, vol: .6 }); } b.alerte += dt; b.force = { yaw: vers(b.pos, p.pos), sp: 0 }; } else { b.alerte = 0; b.force = null; }
}
const detale = (b, t, p, g) => { b.fig = 0; b.fuit = t; b.cap = vers(p.pos, b.pos) + rnd(-.5, .5); if (Math.hypot(b.pos.x, b.pos.z) > 58) b.cap = Math.atan2(-b.pos.x, -b.pos.z) + rnd(-.7, .7); };
const panique = (g, b) => { for (const o of g.beasts) if (o.d.think === proie && !(o.fig > 0) && !(o.fuit > 0) && (o === b || loin(o.pos, b.pos) < 12)) g.after(o === b ? 0 : rnd(.05, .4), () => detale(o, rnd(2.2, 3), g.player, g)); if (!g.r2.rate) { g.r2.rate = 1; } else g.r2.rate++; };
const world_ = new THREE.Vector3(...[Math.sin(2.34), 0, Math.cos(2.34)]); // vers l'étoile

/** Quetzalcoatlus : cercles lents très haut */
function plane(b, dt, g) {
  if (!b.cx) { b.cx = b.pos.x; b.cz = b.pos.z; b.haut = 15 + 6 * (b.phase % 1); b.sens = b.phase % 2 > 1 ? 1 : -1; b.ray = rnd(17, 30); const pl = b.place; b.y3 = b.haut; b.place = t => pl.call(b, t, { y: b.y3 }); }
  const P = g.player.pos, k = 1 - Math.exp(-.05 * dt); b.cx += (P.x - b.cx) * k; b.cz += (P.z - b.cz) * k; const a = Math.atan2(b.pos.x - b.cx, b.pos.z - b.cz), d = Math.hypot(b.pos.x - b.cx, b.pos.z - b.cz); b.force = { yaw: a + b.sens * (PI / 2 + clamp((d - b.ray) * .05, -.7, .7)), sp: b.d.walk }; b.y3 = damp(b.y3, Math.max(b.haut + 1.5 * Math.sin(g.t * .23 + b.phase), g.world.hAt(b.pos.x, b.pos.z) + 9), .6, dt);
}
/** ta vraie famille traverse entre tes griffes, l'or de la lignée sur le dos */
function famille(b, dt, g) {
  const p = g.player; b.tt = (b.tt ?? 0) + dt; b.hal ??= dore(b.c, 1); b.hal.h.scale.setScalar(2 * (b.c.P?.ext ?? 1) / b.len); const k = smooth(0, .4, b.tt); b.c.tint.value.set(OR); b.c.fx.value.y = .9 * k; b.hal.regle(1.05 * k, .3 * k);
  const pause = b.tt > 1.1 && b.tt < 2.5, sp = pause ? 0 : 5.4; b.yaw = pause ? damp(b.yaw, b.capF + .9, 6, dt) : b.capF; b.vel.set(Math.sin(b.yaw) * sp, 0, Math.cos(b.yaw) * sp); b.pos.addScaledVector(b.vel, dt); b.pos.y = g.world.hAt(b.pos.x, b.pos.z); b.mode = 'ground'; b.dist = loin(b.pos, p.pos); if (b.tt > 6) b.dead = true;
}

/** les jeunes arbres : tu passes, ils tombent */
let PROTO; function arbres(g) {
  const w = g.world, L = []; PROTO ??= { t: [tree({ shape: 'araucaria', h: 7.5, r: .17, seed: 31, density: .8 }), tree({ shape: 'conifer', h: 6.5, r: .15, seed: 12, density: .7 })].map(t => { t.wood.userData.keep = true; if (t.leaves) t.leaves.userData.keep = true; return t; }) };
  const b = barkMat({ color: '#6b5642', mossK: .35, tour: 2, long: 2 }), f = leafMat({ tex: 'needle', color: '#5b7a33', color2: '#8d9a4a', wind: .1, h: 7 }), yaw = g.player.yaw; let k = 0;
  for (let i = 0; i < 90 && L.length < 15; i++) { const a = yaw + (i % 3 ? rnd(-.55, .55) : rnd(-PI, PI)), r = 9 + i * .55 + rnd(0, 5), x = g.player.pos.x + Math.sin(a) * r, z = g.player.pos.z + Math.cos(a) * r; if (!(w.spawnOK?.(x, z) ?? true) || w.hAt(x, z) < .2 || L.some(o => Math.hypot(o.x - x, o.z - z) < 5)) continue; const o = new THREE.Group(); o.add(forest([PROTO.t[k++ % 2]], [{ x: 0, y: 0, z: 0, ry: rnd(0, 6), s: rnd(.75, 1.15), r: Math.random() }], b, f)); o.traverse(m => { m.userData.noReflect = true; m.frustumCulled = false; }); o.position.set(x, w.hAt(x, z), z); w.add(o); L.push({ o, x, z, t: -1 }); } return L;
}
function chute(g, dt) {
  const p = g.player, R = g.r2; for (const A of R.arb) { if (A.t < 0) { const d = Math.hypot(A.x - p.pos.x, A.z - p.pos.z); if (d < p.len * .30 && p.sp > .4) { A.t = 0; const a = p.yaw + clamp(angDiff(p.yaw, vers(p.pos, A)), -1, 1) * .7; A.ax = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)); g.son('crack', A.o.position, { size: 2.4 }); p.sp *= .82; R.nA = (R.nA || 0) + 1; poussiere(g, A.o.position, 10, 1); } } else if (A.t < 1.6) { const t0 = A.t; A.t += dt; const u = Math.min(1, A.t / 1.25), k = u * u * (1 + .06 * Math.sin(Math.max(0, A.t - 1.25) * 24) * (A.t > 1.25 ? 1 : 0)); A.o.quaternion.setFromAxisAngle(A.ax, 1.46 * k); if (t0 < 1.25 && A.t >= 1.25) { g.son('fall', A.o.position, { size: 3 }); g.kick(.25); v.copy(A.o.position); for (let i = 1; i < 4; i++) { v2.set(A.ax.z * -1, 0, A.ax.x).multiplyScalar(-i * 1.9).add(v); poussiere(g, v2.clone(), 7, 1); } } } }
}

/** le vieux mâle : il charge. Gronde quand il est tout près, pas avant */
function duel(b, dt, g) {
  const R = g.r2, p = g.player, D = R.d; D.t += dt; const a = vers(b.pos, p.pos), d = loin(b.pos, p.pos); let y = a, sp = 0, turn = 2; const va = e => { D.e = e; D.t = 0; };
  if (D.e === 'vient') { sp = d > 21 ? 4.4 : 0; if (d <= 21.5) va('crie'); }
  else if (D.e === 'crie') { if (!D.cri && D.t > .3) { D.cri = true; b.c.act('roar', 1.5); g.son('roar', b.pos, { size: 1.5, pres: 30 }); } if (D.t > 2.1) { D.cri = false; va('charge'); D.vit = [7.2, 8.6, 9.4][D.n]; g.son('growl', b.pos, { size: 5, vol: 1.3, pres: 30 }); } }
  else if (D.e === 'charge') { sp = D.vit * smooth(0, .5, D.t); if (D.n === 1 && !D.f && d < 13) { D.f = true; va('feinte'); } else if (d < 5.0) { va('heurte'); b.c.act('bite', .5); p.c.act?.('hit', 1); g.sfx('hurt'); g.kick(1); g.R.look.hurt = .7; R.pousse = { x: Math.sin(a) * 9, z: Math.cos(a) * 9, t: .5 }; D.rate = (D.rate || 0) + 1; if (D.rate < 4) g.ui.say?.(D.tot ? 'Trop tôt. Attends qu’il soit tout près.' : 'Gronde quand il est tout près.', 4); D.tot = false; } if (Math.random() < dt * 14) poussiere(g, b.pos, 2, 1.2); }
  else if (D.e === 'feinte') { sp = 3 * smooth(.6, 0, D.t); if (D.t > 1.1) va('charge'); }
  else if (D.e === 'pile') { sp = 0; if (D.t > .9) va('recule'); }
  else if (D.e === 'recule' || D.e === 'heurte') { sp = -4.2 * smooth(0, .5, D.t); if (d > (D.n >= 3 ? 9 : 19) || D.t > 4.5) { if (D.n >= 3) { va('part'); R.gagne = true; } else { va('crie'); D.t = D.n ? .3 : 0; } } }
  else if (D.e === 'part') { y = a + PI; sp = 5.6; turn = 2.6; }
  b.yaw += clamp(angDiff(b.yaw, y) * 5, -turn, turn) * dt; b.vel.set(Math.sin(b.yaw) * sp, 0, Math.cos(b.yaw) * sp); b.pos.addScaledVector(b.vel, dt); b.pos.y = g.world.hAt(b.pos.x, b.pos.z); b.mode = 'ground'; b.dist = d; if (D.e === 'part' && d > 42) b.dead = true;
}

/** caméra : au sol, à hauteur de proie. Elle lève les yeux quand l'étoile paraît */
function cam(C, dt, g) {
  const f = g.camFn; g.camFn = null; g.camUpdate(dt); g.camFn = f; const p = g.player, R = g.r2, S = g.state; if (!p || !R || S === 'evolve') return; const E = R.ph === 'etoile' || R.ph === 'fin'; R.ce = damp(R.ce ?? 0, E ? 1 : 0, .9, dt); R.cr = damp(R.cr ?? 0, R.ph === 'rival' ? 1 : 0, 1.4, dt); const L = v.copy(g.cam.look), l = p.len, k = R.ce;
  if (k > .01) { const A = g.world.aster.dir, h = Math.hypot(A[0], A[2]), x = A[0] / h, z = A[2] / h, r = (R.regard = Math.max(0, (R.regard ?? 0) - dt)); const w = smooth(0, .7, r) * smooth(3.0, 2.3, r); if (w > 0) { v2.set(p.pos.x - x * l * 1.7 - z * l * .45, 0, p.pos.z - z * l * 1.7 + x * l * .45); v2.y = Math.max(p.pos.y + l * .2, g.world.hAt(v2.x, v2.z) + .6); C.position.lerp(v2, w); L.lerp(v2.set(C.position.x + A[0] * 12, C.position.y + A[1] * .8 * 12, C.position.z + A[2] * 12), w); } }
  if (R.cr > .01) { const s = .22 * l * R.cr; C.position.x += Math.cos(g.cam.yaw) * s * 1.6; C.position.z -= Math.sin(g.cam.yaw) * s * 1.6; } // de côté : tu vois venir le rival
  C.position.y = Math.max(C.position.y, g.world.hAt(C.position.x, C.position.z) + .5); C.lookAt(L);
}

export default {
  world, regle: true,
  player: { spec: trex, res: 106, shells: 12, mode: 'ground', len: [7.4, 7.4], speed: 4.3, turn: 1.7, acc: 2.6, hp: 9, reach: .24, mouthZ: .40, mouthY: .34, cam: { dist: 1.22, h: .36, pitch: -.02, fov: 62, follow: .8, clear: .7, introK: 1.5 }, ability: { type: 'geste' } },
  spawn: [
    { id: 'ornithomimus', spec: ornithomimus, res: 60, shells: 4, role: 'prey', n: 0, len: [2.4, 2.8], speed: 11.5, walk: .9, sense: 0, zone: 'land', herd: true, herdR: 6, turn: 5, acc: 9, rest: .6, keep: 300, think: proie, color: '#ffd9a0' },
    { id: 'pachy', spec: pachy, res: 62, role: 'prey', n: 0, len: [3.1, 3.6], speed: 9.5, walk: .8, sense: 0, zone: 'land', herd: true, herdR: 7, turn: 3.6, acc: 7, rest: .6, keep: 300, think: proie, color: '#ffd0a0' },
    { id: 'edmontosaurus', spec: edmontosaurus, res: 68, role: 'prey', n: 0, len: [5.0, 5.8], speed: 7.8, walk: .8, sense: 0, zone: 'land', herd: true, herdR: 9, turn: 2, acc: 4, rest: .7, keep: 300, think: proie, color: '#ffc890' },
    { id: 'triceratops', spec: triceratops, res: 78, role: 'neutral', n: 0, len: 5.4, speed: 3, walk: .7, zone: 'land', turn: 1, acc: 2, keep: 300, edible: false, think: proie_ },
    { id: 'rival', spec: rival, res: 80, role: 'neutral', n: 0, len: 7.7, speed: 8, zone: 'land', keep: 300, edible: false },
    { id: 'quetzalcoatlus', spec: quetzalcoatlus, res: 84, role: 'neutral', n: 2, len: [5.6, 6.6], speed: 7, walk: 6.2, mode: 'air', alt: 16, turn: .8, near: 18, far: 50, respawn: 60, keep: 260, noAim: true, edible: false, think: plane },
    { id: 'ancetre', spec: purgatorius, res: 40, shells: 3, role: 'neutral', n: 0, len: .7, speed: 6, zone: 'land', turn: 9, acc: 16, keep: 60, noAim: true, edible: false }
  ],
  depart() { return { start: [-62, 28], yaw: 1.95 }; },
  setup(g) {
    const p = g.player, w = g.world, S = this.spawn, R = g.r2 = { ph: 'marche', t: 0, repas: 0, ond: [], arb: arbres(g), S }; g.camFn = cam; g.growth = 0; g.nappe(0, 1, .3);
    const pose = (d, x0, z0, n, e = 3.5) => { for (let i = 0; i < n; i++) for (let k = 0; k < 14; k++) { const x = x0 + rnd(-e, e), z = z0 + rnd(-e, e); if (w.spawnOK(x, z)) { const b = g.add(d, x, z); b.yaw = b.want = rnd(0, 6.28); break; } } };
    pose(S[0], -34, 15, 4); pose(S[1], -26, -8, 3); pose(S[2], -10, 22, 3, 5); pose(S[0], -44, -24, 3); pose(S[2], -30, 46, 2, 5); pose(S[3], -18, 6, 1, 1); pose(S[3], -46, 44, 1, 1);
    p.c.onStep = (L, q) => { const k = clamp(p.sp / p.maxSp), wet = w.hAt(q.x, q.z) < world.atmos.waterY; if (k < .05) return; g.sfx('step', { size: 3.4 + k }); if (wet) { g.sfx('splash', { size: 1 }); g.fx.burst(v2.copy(q).setY(world.atmos.waterY), { n: 16, color: '#dfeee6', speed: 2.4, up: 3, grav: 9, size: .16, life: .7, add: false }); } else { poussiere(g, q, 5 + 4 * k | 0, .9); g.fx.burst(v2.copy(q).setY(q.y + .2), { n: 5, color: '#6f8a3c', speed: 1.6, up: 2.2, grav: 5, size: .13, life: 1, add: false, spread: .8 }); } };
  },
  phase(g, n) { g.r2.ph = n; g.r2.t = 0; },
  tick(g, dt, S) {
    for (const b of g.beasts) if (b.c?.fur) b.c.fur.userData.noReflect = true; const p = g.player, R = g.r2; if (!p || !R || S === 'evolve') return; if (S === 'play' && !g.camFn) g.camFn = cam; if (S !== 'play') return; R.t += dt; const P = p.pos, ph = n => this.phase(g, n); chute(g, dt);
    for (const b of g.beasts) if (b.len > 4 && b.mode === 'ground' && !b.eaten && !b.scene && b.dist > .01 && b.fig <= 0) { const m = p.len * .22 + b.len * .28 - b.dist; if (m > 0) { b.pos.x -= (P.x - b.pos.x) / b.dist * m; b.pos.z -= (P.z - b.pos.z) / b.dist * m; } }
    const lw = g.R.look; lw.wave = damp(lw.wave || 0, 0, 1.8, dt); if (R.pousse) { const q = R.pousse; q.t -= dt; P.x += q.x * dt * Math.max(0, q.t) * 2; P.z += q.z * dt * Math.max(0, q.t) * 2; if (q.t <= 0) R.pousse = null; }
    if (R.ph === 'marche') { g.growth = .03; let m = 99; for (const b of g.beasts) if (b.d.think === proie) m = Math.min(m, b.dist); if (R.rate >= 1 && !R.vb) { R.vb = true; g.ui.verbe?.('gronder'); g.ui.montre?.('pouvoir'); g.ui.nomPv?.('Gronder'); } if (m < PORTEE && R.t > 3 && !R.vb && !R.vu) { R.vu = true; g.after(.5, () => { if (!R.vb) { R.vb = true; g.ui.verbe?.('gronder'); g.ui.montre?.('pouvoir'); g.ui.nomPv?.('Gronder'); } }); } if (R.rate >= 2 && !R.d1) { R.d1 = true; g.ui.say?.('Trop lourd pour courir. Quand elle lève la tête, gronde.', 5); } if (R.repas >= 1) { ph('chasse'); g.nappe(1, 1, 2.5); } }
    else if (R.ph === 'chasse') { g.growth = Math.max(g.growth, .1 * R.repas); if (R.repas >= 3) { ph('vient'); g.ui.signes?.(); } }
    else if (R.ph === 'vient') { if (R.t > 2.5 && !R.b) { let x, z; let m = 9; for (let k = 0; k < 24; k++) { const a = g.cam.yaw + (k % 2 ? -1 : 1) * k * .13, X = P.x + Math.sin(a) * 36, Z = P.z + Math.cos(a) * 36; let sec = 0; for (let q = 1; q < 10; q++) if (!g.world.spawnOK(lerp(P.x, X, q / 9), lerp(P.z, Z, q / 9))) sec++; if (Math.hypot(X, Z) > 90) sec += 5; if (sec < m) { m = sec; x = X; z = Z; } if (!sec) break; } const b = R.b = g.add(this.spawn[4], x, z); b.yaw = vers(b.pos, P); R.d = { e: 'vient', t: 0, n: 0 }; b.scene = duel; g.nappe(.3, .8, 1.5); g.son('gronde', b.pos, { vol: 1.4, pres: 40 }); } if (R.b && loin(R.b.pos, P) < 24) { ph('rival'); p.def.turn = 2.4; for (const b of g.beasts) if (b.d.think === proie) detale(b, 3.5, p, g); } }
    else if (R.ph === 'rival') { g.cam.yaw += angDiff(g.cam.yaw, vers(P, R.b.pos)) * Math.min(1, dt * 2.6); if (p.sp < .8) p.yaw += angDiff(p.yaw, vers(P, R.b.pos) - .3) * Math.min(1, dt * 2.2); g.growth = .32 + .06 * R.d.n; if (R.gagne) { ph('silence'); p.def.turn = 1.7; g.ui.say?.('Au-dessus de toi, il n’y a plus personne.', 4.5); g.nappe(0, 1, 2); g.goal = { pos: { x: 3, y: 1, z: 3 } }; } }
    else if (R.ph === 'silence') { g.growth = .5; if (R.t > 4 && !R.sil) { R.sil = true; g.nappe(0, .06, .9); } if (R.t > 7.2 && (loin(P, { x: 3, z: 3 }) < 13 || R.t > 45)) { g.goal = null; ph('etoile'); R.gr = 0; g.growth = .605; R.regard = 3.0; g.sfx('bell'); this.rassemble(g); } }
    else if (R.ph === 'etoile') { g.growth = Math.max(g.growth, damp(g.growth, .62 + .11 * R.gr, 1.4, dt)); if (R.t > 4.2 && !R.fam) { R.fam = true; const a = g.cam.yaw + PI / 2, b = g.add(this.spawn[6], P.x - Math.sin(a) * 6 + Math.sin(g.cam.yaw) * 3.4, P.z - Math.cos(a) * 6 + Math.cos(g.cam.yaw) * 3.4); b.setLen(.85); b.capF = a; b.yaw = a; b.scene = famille; g.sfx('perle'); g.after(1.1, () => g.ui.say?.('Ta vraie famille. Elle a un trou où se cacher.', 4.5)); } if (R.t > 9 && R.gr < 1) g.ui.verbe?.('gronder'); if (R.gr >= 3) { ph('fin'); } }
    else if (R.ph === 'fin') { g.cam.yaw += angDiff(g.cam.yaw, 2.34) * Math.min(1, dt * 1.4); g.growth = damp(g.growth, .985, .7, dt); if (R.t > 2 && !R.dit) { R.dit = true; g.ui.say?.('Tout ce qui t’entend se fige. Pas elle.', 5); } if (R.t > 6.2) { g.nappe(1, 1, 2); g.growth = 1; } }
  },
  /** sous l'étoile, les bêtes se tiennent là, immobiles, la tête vers le ciel */
  rassemble(g) { const p = g.player, w = g.world, S = this.spawn, dir = Math.atan2(world_.x, world_.z); for (const b of g.beasts) if (b.d.think === proie && b.dist < 45) { b.fuit = b.fig = 0; } let k = 0; for (const [d, x, z] of [[2, -11, -16], [1, -15, -23], [0, 14, 4], [0, 17, 7], [3, -20, -10], [2, 34, -46], [2, 42, -37], [3, 50, -28], [0, 30, -52]]) { if (!w.spawnOK(x, z) || Math.hypot(x - p.pos.x, z - p.pos.z) < 6) continue; const b = g.beasts.find(b => b.d === S[d] && b.dist > 34 && !b.placee) ?? (k++ < 5 ? g.add(S[d], x, z) : null); if (!b) continue; b.placee = true; b.pos.set(x, w.hAt(x, z), z); b.yaw = dir + rnd(-.25, .25); } },
  geste(g, p) {
    const R = g.r2; if (!R || p.ab.cd > 0) return; const fort = ['etoile', 'fin'].includes(R.ph) || R.ph === 'rival' && R.d.n >= 2; p.ab.t = fort ? 1.5 : .8; p.ab.cd = fort ? 2.4 : 1.7; p.elanK = fort ? .15 : .7; p.c.act?.('roar', fort ? 1.6 : .75); g.sfx(fort ? 'roar' : 'growl', { size: fort ? 1.2 : 5, vol: fort ? 1 : 1.35 }); g.sfx('gronde', { vol: 1.2 }); g.R.look.wave = fort ? .7 : .4; g.cam.shake = Math.max(g.cam.shake, fort ? .8 : .5); const r = PORTEE; g.fx.ring(v.copy(p.pos).setY(p.pos.y + .3), { r: r * (fort ? 2 : 1), color: '#fff3d8', dur: fort ? 1.2 : .55, alpha: .16 }); poussiere(g, p.pos, fort ? 26 : 12, 1.6);
    if (R.ph === 'etoile') { R.gr++; g.ui.verbe?.(); g.after(.7, () => { g.sfx('bell', { vol: .5 + .25 * R.gr }); }); return; } if (R.ph === 'fin') return;
    let n = 0; for (const b of g.beasts) if (b.d.think === proie && b.state !== 'corpse' && !b.eaten) { if (b.dist < r + 1) { n++; g.after(b.dist / 45, () => { b.fig = 3.6; b.fuit = 0; b.c.act?.('hit', .6); }); } else if (b.dist < 46 && !(b.fuit > 0)) g.after(b.dist / 45 + rnd(0, .3), () => detale(b, 2.8, p, g)); }
    if (n) { R.ok = (R.ok || 0) + 1; if (R.ok >= 2) g.ui.verbe?.(); g.slowmo(.55, .3); }
    if (R.ph === 'rival') { const D = R.d, d = loin(R.b.pos, p.pos); if (['charge', 'feinte'].includes(D.e)) { if (d < 11.5 && D.e === 'charge') { D.n++; g.ui.verbe?.(); D.e = 'pile'; D.t = 0; D.tot = false; R.b.c.act('hit', .9); g.slowmo(.3, .5); g.sfx('beat'); g.kick(.5); poussiere(g, R.b.pos, 24, 1.8); } else D.tot = true; } }
  },
  on: { eat(g, b) { const R = g.r2; if (!R || b.d.think !== proie) return; R.repas++; for (const o of g.beasts) if (o !== b && o.d.think === proie && o.dist < 26) g.after(rnd(.1, .5), () => detale(o, rnd(2.4, 3.2), g.player, g)); g.kick(.6); poussiere(g, b.pos, 18, 1.4); g.slowmo(.45, .3); if (R.repas <= 3) g.ui.signes?.('proie', R.repas, 3); } },
  cible: g => ['marche', 'chasse'].includes(g.r2?.ph) ? g.proche(b => b.d.think === proie) : null,
  bot(g) {
    const R = g.r2, p = g.player, P = p.pos; if (R.ph === 'rival') { const D = R.d, d = loin(R.b.pos, P); return { yaw: vers(P, R.b.pos), go: 0, press: D.e === 'charge' && d < 10 }; } if (R.ph === 'silence') return { yaw: vers(P, { x: 3, z: 3 }), go: 1 }; if (R.ph === 'vient' || R.ph === 'fin') return { yaw: g.cam.yaw, go: .4 }; if (R.ph === 'etoile') return { yaw: 2.34, go: R.t > 9 ? 0 : .3, press: R.t > 10 && p.ab.cd <= 0 };
    let B = null, m = 1e9; for (const b of g.beasts) if (b.d.think === proie && !b.eaten) { const s = b.dist - (b.fig > 0 ? 40 : 0); if (s < m) { m = s; B = b; } } if (!B) return { go: 1 }; return { yaw: vers(P, B.pos), go: 1, press: !(B.fig > 0) && B.dist < 13 && p.ab.cd <= 0 };
  },
  exit(g) { const A = g.world?.aster; if (A) A.mesh.material.depthTest = true; g.R.look.wave = 0; this.player.turn = 1.7; g.ui.signes?.(); g.ui.verbe?.(); g.nappe(1, 1, .5); g.camFn = null; g.goal = null; g.r2 = null; },
  evolve: { already: true }
};
/** les tricératops ne te craignent pas : ils te font face, sans plus */
function proie_(b, dt, g) { const E = ['etoile', 'fin'].includes(g.r2?.ph), pres = b.dist < 16; b.c.menace = pres && !E ? 1 : 0; b.force = E ? { yaw: Math.atan2(world_.x, world_.z), sp: 0 } : pres ? { yaw: vers(b.pos, g.player.pos), sp: 0 } : null; b.fig = 0; }
