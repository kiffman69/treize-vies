// Toumaï (refonte) — un seul verbe : SE DRESSER. Debout, tu vois au-dessus des herbes, et les tiens viennent à toi. Le félin aussi.
// D'un bosquet à l'autre, jusqu'à l'arbre du soir. Ce qu'on peut perdre : les tiens. Et la dernière fois, il faut se montrer exprès, ailleurs.
import * as THREE from '../../vendor/three.module.js';
import world, { heure } from '../worlds/lisiere.js'; import { toumai, compagnon, ancien, petit } from '../creatures/toumai.js'; import { machairodus, anancus } from '../creatures/savane.js';
import { setAtmos } from '../core/shade.js'; import { clamp, lerp, damp, smooth, angDiff } from '../core/noise.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v = V3(), va = V3(), rnd = (a, b) => a + (b - a) * Math.random(), PI = Math.PI, vers = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), loin = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** les étapes du trajet : [x, z, rayon], puis l'arbre du soir */
const HALTES = [[-5.1, 9, 5], [21, 15, 7.5], [3, 36, 7.5], [18, 60, 7]].map(([x, z, r]) => ({ x, z, r })), OUIE = 19, VUE = 32;
const abri = (w, p, m = .3) => w.bosquet(p.x, p.z, m);
const marche = (b, yaw, sp, dt, w, turn = 6) => { b.yaw += clamp(angDiff(b.yaw, yaw), -turn * dt, turn * dt); b.vs = damp(b.vs ?? 0, sp * lerp(1, .35, clamp(Math.abs(angDiff(b.yaw, yaw)) / 1.6)), 6, dt); b.vel.set(Math.sin(b.yaw) * b.vs, 0, Math.cos(b.yaw) * b.vs); b.pos.x += b.vel.x * dt; b.pos.z += b.vel.z * dt; w.collide(b.pos, .30); b.pos.y = w.hAt(b.pos.x, b.pos.z); };

// ————— l'arbre du soir : monter le long du tronc, s'asseoir sur la branche
const surBranche = (q, u, f, y, o = V3()) => o.set(q.x + Math.cos(q.ry) * u + Math.sin(q.ry) * f, q.y + y, q.z - Math.sin(q.ry) * u + Math.cos(q.ry) * f);
function montee(c, pos, q, de, but, k, yaw, len, tronc) {
  const nx0 = de.x - q.ax, nz0 = de.z - q.az, n = Math.hypot(nx0, nz0) || 1, nx = nx0 / n, nz = nz0 / n, y1 = Math.max(1.2, but.y - q.y - (tronc ? 0 : .30)), h = smooth(.10, tronc ? 1 : .76, k) * y1, e = h / 3.4, r = lerp(.42, .24, e) + .11 * len, x = lerp(q.ax, q.x, e) + nx * r, z = lerp(q.az, q.z, e) + nz * r, a = smooth(0, .12, k), s = tronc ? 0 : smooth(.76, 1, k);
  pos.set(lerp(lerp(de.x, x, a), but.x, s), lerp(lerp(de.y, q.y, a) + h, but.y, s) + Math.sin(s * PI) * .22, lerp(lerp(de.z, z, a), but.z, s)); c.grimpe = smooth(.03, .14, k) * (tronc ? 1 : 1 - smooth(.74, .92, k)); c.assis = tronc ? 0 : smooth(.80, 1, k); const y0 = Math.atan2(-nx, -nz); return y0 + angDiff(y0, yaw) * (tronc ? 0 : smooth(.74, 1, k)); }
const PLACE = [{ u: .52, yaw: .12 }, { u: 2.12, yaw: -.12 }, { tronc: 2.45, u: -.42, f: -.10 }, { tronc: 3.75, u: -.20, f: -.26 }], PETIT = { u: 1.06, yaw: .1 }, TOI = 1.58;

/** un des tiens : il va où il t'a vu debout, puis il se tapit ; dans un bosquet, il mange */
function sien(b, dt, g) {
  const R = g.r2, w = g.world, p = g.player, c = b.c; if (!R) return; b.dist = loin(b.pos, p.pos); b.mode = 'ground'; b.pitch = b.roll = 0; c.stalk = 0;
  if (b.pris) { b.vel.set(0, 0, 0); b.vs = 0; b.pos.y = w.hAt(b.pos.x, b.pos.z); c.up = 0; return; }
  if (b.nid) return perche(b, dt, g);
  if (b.dos) { const l = p.len, s = Math.sin(p.yaw), k = Math.cos(p.yaw), u = p.c.upS ?? 0; b.pos.set(p.pos.x - s * l * lerp(.10, .15, u), p.pos.y + l * lerp(.36, .44, u), p.pos.z - k * l * lerp(.10, .15, u)); b.yaw = p.yaw; b.pitch = lerp(.5, 0, u); b.vel.set(0, 0, 0); b.vs = 0; c.assis = 1; c.auSol = 1; c.up = 1; return; }
  const A = abri(w, b.pos), T = b.but; c.assis = c.auSol = 0; let y = b.yaw, sp = 0; if (T) { b.att = Math.max(0, (b.att ?? 0) - dt); const dx = T.x - b.pos.x, dz = T.z - b.pos.z, d = Math.hypot(dx, dz); if (b.att <= 0 && d > .8) { y = Math.atan2(dx, dz); sp = clamp(d * 1.8, 1.6, 5.0); } else if (d <= .8) b.but = null; if ((b.age = (b.age || 0) + dt) > 14) b.but = null; }
  marche(b, y, sp, dt, w); c.up = damp(c.up ?? 0, sp > .5 ? .22 : A ? .75 : .05, 4, dt); c.upK = 5; if (A && sp < .3) { b.cue = (b.cue ?? rnd(.5, 4)) - dt; if (b.cue < 0) { b.cue = rnd(3, 8); c.act?.('manger', .95); } } b.bouge = sp > .8;
}
function perche(b, dt, g) {
  const N = b.nid, c = b.c, w = g.world, q = N.q; N.t += dt; b.vel.set(0, 0, 0); c.up = 1;
  if (N.ph === 'court') { if (N.t < 0) return; const d = Math.hypot(q.ax - b.pos.x, q.az - b.pos.z); if (d > .95 && N.t < 9) { c.up = .3; marche(b, Math.atan2(q.ax - b.pos.x, q.az - b.pos.z), Math.min(5, 1.5 + d * 2), dt, w, 8); return; } N.ph = 'monte'; N.t = 0; N.de = b.pos.clone(); }
  if (N.ph === 'monte') { const k = clamp(N.t / 1.25); b.yaw = montee(c, b.pos, q, N.de, N.but, k, N.yaw, b.len, !!N.place.tronc); if (k >= 1) { N.ph = 'haut'; g.r2.compte(b); } return; }
  b.pos.copy(N.but); if (N.place.tronc) { c.grimpe = 1; c.gpV = 0; } else { c.assis = 1; c.auSol = 0; } b.yaw += angDiff(b.yaw, N.yaw) * Math.min(1, dt * 4);
}
const percher = (b, q, place, t) => { b.but = null; b.dos = false; b.pitch = 0; b.nid = { q, place, ph: 'court', t: -t, but: place.tronc ? surBranche(q, place.u, place.f, place.tronc) : surBranche(q, place.u, 0, 3.4), yaw: q.ry + (place.yaw ?? 0) }; b.ground = () => b.pos.y; };

/** le félin. Il rôde, il doute, il va où il a vu quelque chose bouger. Il ne sait pas : il cherche */
function felin(b, dt, g) {
  const R = g.r2, w = g.world, p = g.player, F = R.F, c = b.c; F.t += dt; b.mode = 'ground'; b.dist = loin(b.pos, p.pos); const va_ = e => { F.e = e; F.t = 0; }, debout = R.debout > .35 && g.state === 'play'; let y = b.yaw, sp = 0, turn = 4, st = 0; const joueurAbri = abri(w, p.pos, -.5);
  // ce qu'il voit
  if (debout && !['doute', 'prend', 'fuit', 'charge'].includes(F.e) && b.dist < VUE * (R.leg ? 1 : .62) && !joueurAbri) { F.vu = V3().copy(p.pos); if (F.e !== 'va') { va_('doute'); c.act('hit', .4); g.son('growl', b.pos, { size: 1.3, vol: 1.1, pres: 14 }); } if (!R.d2) { R.d2 = true; g.after(.8, () => g.ui.say?.('Il t’a vu. Baisse-toi, et ne reste pas là.', 4.5)); } }
  let proie = null, m = 7.5; if (!['fuit', 'prend', 'charge', 'dort'].includes(F.e)) { for (const o of R.L) if (!o.pris && !o.nid && !o.dos && !abri(w, o.pos, 0)) { const d = loin(o.pos, b.pos) + (o.bouge ? 0 : 3.2); if (d < m) { m = d; proie = o; } } if (!joueurAbri && b.dist + (p.sp > 1 || debout ? 0 : 2.6) < Math.min(m, 6.5) && p.inv <= 0) proie = p; if (proie) { F.c = proie; va_('charge'); c.act('roar', .6); g.son('roar', b.pos, { size: 1.2, pres: 16 }); if (!g.calme) g.kick(.3); } }
  if (F.e === 'rode') { const Q = F.ronde[F.i % F.ronde.length]; y = vers(b.pos, Q); sp = 1.7; st = .5; if (loin(b.pos, Q) < 2) F.i++; }
  else if (F.e === 'garde') { const Q = F.ronde[0]; if (loin(b.pos, Q) > 1.5) { y = vers(b.pos, Q); sp = 2.6; } else { st = 1; y = b.yaw + Math.sin(g.t * .5) * .3 * dt; } }
  else if (F.e === 'doute') { y = vers(b.pos, F.vu); st = 1; if (F.t > 1.25) { va_('va'); g.son('grass', b.pos, {}); w.envol?.fly(g.t + .1, b.pos.x, b.pos.y + .4, b.pos.z, vers(b.pos, F.vu) + .4); } }
  else if (F.e === 'va') { y = vers(b.pos, F.vu); sp = 4.9; st = .6; if (loin(b.pos, F.vu) < 2.2 || F.t > 12) va_('cherche'); }
  else if (F.e === 'cherche') { y = b.yaw + Math.sin(F.t * 2.2) * 2; sp = 1.2; st = 1; if (F.t > 4.2) va_(F.poste ? 'garde' : 'rode'); }
  else if (F.e === 'charge') { const o = F.c; y = vers(b.pos, o.pos); sp = 8.4; turn = 5; const d = loin(b.pos, o.pos), sauf = abri(w, o.pos, 0); if (sauf || F.t > 4 || o.pris) { va_('cherche'); } else if (d < 1.9) { if (o === p) { c.act('bite', .4); g.hurt(1, b); va_('fuit'); F.dur = 5; } else { c.act('bite', .5); o.pris = true; o.c.act('cri', 1.2); g.son('call', o.pos, { size: .6, vol: 1.6 }); g.kick(.7); g.slowmo(.4, .5); va_('prend'); if (!R.d3) { R.d3 = true; } g.ui.say?.('Il en tient un ! Cours, et dresse-toi devant lui.', 4.5); } } }
  else if (F.e === 'prend') { const o = F.c; y = vers(p.pos, b.pos); sp = F.t > .8 ? 1.5 : 0; turn = 2; v.set(b.pos.x + Math.sin(b.yaw) * 1.5, 0, b.pos.z + Math.cos(b.yaw) * 1.5); o.pos.x = v.x; o.pos.z = v.z; o.yaw = b.yaw + 1.5; if (F.t > .4 && !F.cri && (F.cri = true)) g.after(1.3, () => { F.cri = false; if (o.pris) g.son('call', o.pos, { size: .6, vol: 1.4 }); }); g.goal = { pos: b.pos };
    if (debout && b.dist < 7.5) { o.pris = false; o.but = V3().copy(p.pos); o.age = 0; o.sauve = true; b.c.act('hit', .7); g.sfx('beat'); g.son('growl', b.pos, { size: 1.6 }); g.slowmo(.4, .4); va_('fuit'); F.dur = 9; g.goal = null; for (const q of R.L) q.c.act?.('cri', .8); }
    else if (F.t > 9) { R.perdus++; o.perdu = true; o.dead = true; R.L.splice(R.L.indexOf(o), 1); g.goal = null; g.sfx('death'); g.nappe(.1, .7, 1); g.after(4, () => g.nappe(1, 1, 3)); g.ui.signes?.('ami', 5 - R.perdus, 5, R.perdus); va_('fuit'); F.dur = 24; } }
  else if (F.e === 'fuit') { y = vers(p.pos, b.pos); if (Math.hypot(b.pos.x, b.pos.z) > 70 || w.bosquet(b.pos.x + Math.sin(y) * 6, b.pos.z + Math.cos(y) * 6, 1)) y += 1.2; sp = F.t < 3.5 ? 7.6 : 1; if (F.t > F.dur) va_(F.poste ? 'garde' : 'rode'); }
  // il contourne les bosquets
  if (sp > 0 && F.e !== 'prend') { for (let k = 0; k < 6; k++) { const a = y + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .55; if (!w.bosquet(b.pos.x + Math.sin(a) * 3, b.pos.z + Math.cos(a) * 3, .8) && b.pos.z + Math.cos(a) * 3 < w.rive(b.pos.x) - 2) { y = a; break; } } }
  c.stalk = damp(c.stalk ?? 0, st, 3, dt); marche(b, y, sp, dt, w, turn); const q = abri(w, b.pos, .2); if (q && F.e !== 'prend') { const a = Math.atan2(b.pos.x - q[0], b.pos.z - q[1]); b.pos.x = q[0] + Math.sin(a) * (q[2] + .2); b.pos.z = q[1] + Math.cos(a) * (q[2] + .2); }
  if ((F.s = (F.s ?? 2) - dt) < 0) { F.s = rnd(2.2, 4); if (b.dist < 24 && ['rode', 'va', 'cherche', 'garde'].includes(F.e)) g.son('growl', b.pos, { size: 1, vol: .55, pres: 5, loin: 26 }); }
}

const camD = { dist: 2.35, h: .42, pitch: .13, fov: 56, follow: .95, clear: .35, introK: 1.4 };
function monter(p, dt, dir, tap, g) { // toi, le long du tronc, puis assis au milieu des tiens
  const E = g.r2.per, q = E.q, c = p.c; E.t += dt; p.vel.set(0, 0, 0); const k = clamp(E.t / 1.2); if (k < 1) p.yaw = montee(c, p.pos, q, E.de, surBranche(q, TOI, 0, 3.4, va), k, q.ry, p.len, false); else { surBranche(q, TOI, 0, 3.4, p.pos); c.assis = 1; c.grimpe = 0; p.yaw += angDiff(p.yaw, q.ry) * Math.min(1, dt * 5); } c.up = 1; return { mode: 'ground', sp: 0, effort: 0 }; }
/** vue du soir : devant la branche, toute la famille dans l'image, le ciel derrière */
function vueSoir(C, dt, g) { const R = g.r2, E = R?.per; if (!E) { g.camFn = null; return; } E.k = Math.min(1, (E.k ?? 0) + dt / 2.4); const q = E.q, k = smooth(0, 1, E.k), po = C.aspect < 1 ? 1.75 : 1; E.a = (E.a ?? 0) + g.input.regard(dt)[0]; E.a = clamp(E.a, -.5, .5); const a = q.ry + .42 + E.a - .10 * smooth(0, 9, E.t), d = 3.6 * po; surBranche(q, 1.3, 0, 3.5, v); va.set(v.x + Math.sin(a) * d, v.y + .15, v.z + Math.cos(a) * d); va.y = Math.max(va.y, g.world.hAt(va.x, va.z) + .5); if (!E.p0) { E.p0 = C.position.clone(); E.l0 = g.cam.look.clone(); } C.position.lerpVectors(E.p0, va, k); C.fov = lerp(C.fov, 50, k); C.updateProjectionMatrix(); C.lookAt(v.lerpVectors(E.l0, v, k)); g.world.eclairci.value = 2.6 * k; }

export default {
  world, regle: true,
  player: { spec: toumai, res: 88, shells: 16, mode: 'ground', len: [1.62, 1.62], speed: 5.2, turn: 6, acc: 7, hp: 3, reach: .1, mouthZ: .34, mouthY: .16, cam: camD, ability: { type: 'geste' } },
  spawn: [{ id: 'sien', spec: compagnon, res: 60, shells: 3, role: 'neutral', n: 0, len: 1.55, speed: 5, keep: 999, edible: false, noAim: true, zone: 'land' }, { id: 'ancien', spec: ancien, res: 60, shells: 3, role: 'neutral', n: 0, len: 1.78, speed: 5, keep: 999, edible: false, noAim: true, zone: 'land' }, { id: 'petit', spec: petit, res: 60, shells: 3, role: 'neutral', n: 0, len: .95, speed: 5, keep: 999, edible: false, noAim: true, zone: 'land' },
    { id: 'machairodus', spec: machairodus, res: 66, shells: 4, role: 'neutral', n: 0, len: 3.7, speed: 8, keep: 999, edible: false, noAim: true, zone: 'land', nom: 'Le machairodus' },
    { id: 'anancus', spec: anancus, res: 42, shells: 0, role: 'neutral', n: 3, once: true, noAim: true, rive: true, edible: false, len: [6.2, 8], speed: 1.2, walk: .8, turn: .5, rest: .5, herd: true, herdR: 12, near: 50, far: 95, keep: 300, at: (x, z, g) => z > g.world.rive(x) - 18 && z < g.world.rive(x) - 5 && x < -8, think(b, dt, g) { b.force = b.pos.z < g.world.rive(b.pos.x) - 20 ? { yaw: 0, sp: .8 } : null; } }],
  depart() { return { start: [-4.2, 5.4], yaw: 1.35 }; },
  setup(g) {
    const S = this.spawn, w = g.world, H = HALTES[0], R = g.r2 = { ph: 'veille', t: 0, leg: 0, debout: 0, perdus: 0, L: [], F: null, n: 0, soir: 0 }; camD.dist = 2.35; w.eclairci.value = 0; g.nappe(.35, 1, 1);
    for (const [d, a, r] of [[S[0], 2.0, 2.6], [S[0], 3.6, 2.2], [S[1], 5.1, 2.7], [S[0], .7, 3.2], [S[2], 4.2, 1.5]]) { const b = g.add(d, H.x + Math.sin(a) * r, H.z + Math.cos(a) * r); b.scene = sien; b.yaw = rnd(0, 6); b.c.up = .7; R.L.push(b); if (d === S[2]) R.petit = b; }
    R.compte = b => { R.n++; g.ui.signes?.('ami', R.n, 5, R.perdus); g.sfx('perle', { vol: 1.3 }); }; const p = g.player; p.c.up = 0; p.c.upS = 0;
  },
  phase(g, n) { g.r2.ph = n; g.r2.t = 0; },
  tick(g, dt, S) {
    const p = g.player, R = g.r2, w = g.world; if (!p || !R || S === 'evolve') return; const jeu = S === 'play', P = p.pos;
    // se dresser : tant que tu tiens le bouton, et au moins un instant
    R.min = Math.max(0, (R.min ?? 0) - dt); const veut = !R.per && jeu && (R.min > 0 || g.input.held && R.leve); if (!veut) R.leve = false; R.debout = damp(R.debout, veut ? 1 : 0, veut ? 7 : 9, dt); const u = R.per ? 1 : Math.max(R.debout, abri(w, P, -1.5) && p.sp < .5 ? .3 : 0); p.c.up = u; p.c.upK = 9; p.def.speed = lerp(5.2, 1.7, smooth(.2, .8, R.debout)); if (!R.per) { camD.dist = lerp(2.3, 3.7, R.debout); camD.h = lerp(.42, 1.05, R.debout); camD.pitch = lerp(.12, .15, R.debout); camD.fov = lerp(56, 62, R.debout); w.eclairci.value = abri(w, P) ? .6 : 0; }
    // le soir vient avec la marche
    const k = R.ph === 'nuit' ? 1 : R.leg / 3 * .75; R.soir = damp(R.soir, k, R.ph === 'nuit' ? .5 : .25, dt); if (Math.abs(R.soir - (R.sP ?? -1)) > .004) { R.sP = R.soir; const A = heure(w.HEURES.JOUR, w.HEURES.SOIR, R.soir); setAtmos(A); }
    if (R.per) { R.lum = damp(R.lum ?? 1, 1.9, .8, dt); g.scene.environmentIntensity = world.env * R.lum; g.R.look.exposure = world.look.exposure * lerp(1, 1.22, (R.lum - 1) / .9); }
    if (!jeu) return; R.t += dt; const ph = n => this.phase(g, n), H = HALTES[R.leg + 1], L = R.L;
    if (R.debout > .6) { // il se dresse : ceux qui l'entendent viennent là où il est
      if (!R.appel) { R.appel = true; R.nA = (R.nA || 0) + 1; for (const b of L) if (!b.pris && !b.nid && !b.dos && b.dist < OUIE && !(b === R.petit && R.tetu)) { b.att = rnd(.15, .55); b.c.act?.('cri', .5); } } const fil = L.filter(b => !b.pris && !b.nid && !b.dos && b.dist < OUIE + 3 && !(b === R.petit && R.tetu)); fil.forEach((b, i) => { const a = g.cam.yaw + PI + (i - (fil.length - 1) / 2) * .5, r = 1.7 + (i % 2) * .9; (b.but ??= V3()).set(P.x + Math.sin(a) * r, 0, P.z + Math.cos(a) * r); b.age = 0; }); if (R.nA >= 2 && !R.vb2) { R.vb2 = true; g.ui.verbe?.(); }
    } else R.appel = false;
    if (R.petit?.dos && !R.petit.pris) R.petit.dead = false;
    if (R.ph === 'veille') { g.growth = .03; if (R.t > 1.2 && !R.vb) { R.vb = true; g.ui.verbe?.('te dresser'); g.ui.montre?.('pouvoir'); g.ui.nomPv?.('Te dresser'); g.ui.signes?.('ami', 5, 5); } if (R.nA >= 1 && !R.d1) { R.d1 = true; g.after(.8, () => g.ui.say?.('Debout, tu vois loin. Et les tiens viennent à toi.', 5)); ph('route'); this.poste(g); } }
    else if (R.ph === 'route') {
      const la = loin(P, H) < H.r + .5, tous = L.every(b => !b.pris && (b.dos || loin(b.pos, H) < H.r + 1.2)); const d0 = loin(HALTES[R.leg], H); g.growth = Math.max(g.growth, (R.leg + .9 * clamp(1 - loin(P, H) / d0)) * .29);
      if (R.tetu) { const b = R.petit; if ((R.pleure = (R.pleure ?? 1) - dt) < 0) { R.pleure = rnd(2.4, 3.6); b.c.act?.('cri', .8); g.son('call', b.pos, { size: .4, vol: .9, pres: 10, loin: 60 }); } if (!R.d4 && R.t > 2 && (R.nA > R.nA0 || R.t > 8)) { R.d4 = true; g.ui.say?.('Le petit a peur. Il ne viendra pas tout seul.', 4.5); } if (b.dist < 1.5 && R.t > 1 && !b.pris) { R.tetu = false; b.dos = true; b.but = null; g.sfx('perle'); g.ui.hint?.('Il s’accroche à ton dos.', 3); } }
      if (la && tous && L.length) { R.leg++; g.sfx('choir', { vol: .8 }); for (const b of L) if (b.c.act) g.after(rnd(.1, 1), () => b.c.act('cri', .6)); if (R.leg >= 3) { ph('arbre'); g.goal = null; R.F.e = 'fuit'; R.F.t = 0; R.F.dur = 99; this.arbre(g); } else { R.t = 0; this.poste(g); if (R.leg === 2) { R.tetu = true; R.nA0 = R.nA; R.petit.but = null; } } }
      else if (la && !tous && !R.d5 && R.t > 6 && L.some(b => !b.dos && loin(b.pos, H) > 14)) { R.d5 = true; g.ui.say?.('Il en manque. Retourne les chercher.', 4); }
      if (R.b?.pos && R.F.e === 'garde' && R.leg === 2 && !R.d6 && R.t > 5 && R.debout > .7 && !R.tetu && R.b.dist > VUE - 4) { R.d6 = true; g.ui.say?.('Il garde le passage. Montre-toi ailleurs : il ira voir.', 5.5); }
    }
    else if (R.ph === 'arbre') { g.growth = .92; const E = R.per; if (!E && (R.t > .6 && loin(P, { x: R.q.ax, z: R.q.az }) < 1.7 || R.t > 14)) { p.scene = monter; R.per = { q: R.q, t: 0, de: P.clone() }; p.ground = () => p.pos.y; g.camFn = vueSoir; g.nappe(.5, .8, 2); g.ui.nomPv?.(''); R.L.forEach((b, i) => percher(b, R.q, b === R.petit ? PETIT : PLACE[R.L.filter(x => x !== R.petit).indexOf(b)], 1.4 + i * 1.0)); R.nT = R.L.length; ph('compte'); } }
    else if (R.ph === 'compte') { g.growth = .95; if (R.n >= R.nT && !R.fin) { R.fin = R.t; ph('nuit'); R.fin = 1; } }
    else if (R.ph === 'nuit') { if (R.t > 1.6 && !R.dit) { R.dit = true; const n = R.nT; g.ui.say?.(n === 5 ? 'Cinq. Tout le monde est là.' : n > 1 ? `${['', '', 'Deux', 'Trois', 'Quatre'][n]}. Ce matin, vous étiez plus nombreux.` : 'Il ne reste que toi et lui.', 5.5); if (R.petit && !R.petit.perdu) { R.petit.c.act?.('cri', .9); g.sfx('call', { size: .4, vol: .5 }); } (g.faits ??= {}).toumai = { groupe: 1 + n, perche: true }; } if (R.t > 7.5) g.growth = 1; }
  },
  /** place le félin pour l'étape en cours */
  poste(g) { const R = g.r2, A = HALTES[R.leg], B = HALTES[R.leg + 1], n = R.leg, dx = B.x - A.x, dz = B.z - A.z, l = Math.hypot(dx, dz), px = -dz / l, pz = dx / l, pt = (t, c) => ({ x: A.x + dx * t + px * c, z: A.z + dz * t + pz * c }); g.goal = null; R.H = B;
    const F = R.F = [{ e: 'rode', ronde: [pt(.55, 24), pt(1.0, 17), pt(.4, 21)] }, { e: 'rode', ronde: [pt(.5, -13), pt(.52, 13), pt(.75, 9), pt(.4, -10)] }, { e: 'garde', poste: true, ronde: [pt(.56, 1.5)] }][n]; Object.assign(F, { t: 0, i: 0, s: 2 }); const Q = F.ronde[0]; let b = R.b; if (!b || b.dead) { b = R.b = g.add(this.spawn[3], Q.x, Q.z); b.scene = (b, dt, g) => g.r2 && felin(b, dt, g); } if (b.dist > 20 || !b.vuP) { b.pos.set(Q.x, g.world.hAt(Q.x, Q.z), Q.z); b.vuP = true; } },
  arbre(g) { const R = g.r2, H = HALTES[3], w = g.world; let q = null, m = 1e9; for (const o of w.perches) { const d = Math.hypot(o.ax - H.x, o.az - H.z); if (d < m) { m = d; q = o; } } R.q = q; g.goal = { pos: { x: q.ax, y: q.y + 1, z: q.az } }; g.ui.say?.('L’arbre du soir. Monte.', 4); g.ui.verbe?.(); },
  geste(g, p) { const R = g.r2; if (R.per) return; R.leve = true; R.min = 1.1; p.ab.cd = .15; g.sfx('hide', { vol: .5 }); g.sfx('call', { size: .8, vol: .45 }); },
  cible: g => { const R = g.r2; if (!R || !R.H || R.ph !== 'route') return null; if (R.tetu) return R.petit; return { pos: { x: R.H.x, y: 2, z: R.H.z } }; },
  on: {},
  cause: (g, by) => by?.d?.id === 'machairodus' ? 'Debout trop longtemps au même endroit.' : null,
  reprise(g, p) { const R = g.r2, H = HALTES[R.leg]; p.pos.set(H.x + 1, 0, H.z + 1); p.pos.y = g.world.hAt(p.pos.x, p.pos.z); for (const b of R.L) if (!b.dos) { b.pris = false; b.but = null; const a = rnd(0, 6.28); b.pos.set(H.x + Math.sin(a) * 2.6, 0, H.z + Math.cos(a) * 2.6); } this.poste(g); R.b.vuP = false; },
  /** la main d'essai : --eval="game.sansAppat=1" pour voir ce qui se passe quand on fonce */
  bot(g) {
    const R = g.r2, p = g.player, P = p.pos, B = g.bt ??= {}; if (R.ph === 'veille') { g.input.held = false; return { go: 0, press: R.t > 2 }; } if (R.ph === 'arbre') { g.input.held = false; return { yaw: vers(P, { x: R.q.ax, z: R.q.az }), go: loin(P, { x: R.q.ax, z: R.q.az }) > 1.4 ? 1 : 0 }; } if (R.ph !== 'route') return null;
    const H = R.H, F = R.F, b = R.b; if (R.tetu) return { yaw: vers(P, R.petit.pos), go: 1 }; if (F.e === 'prend') return b.dist < 6 ? { yaw: vers(P, b.pos), go: 0, press: true } : { yaw: vers(P, b.pos), go: 1 };
    const suite = R.L.filter(o => !o.dos), retard = suite.length ? Math.max(...suite.map(o => loin(o.pos, H))) : 0, moi = loin(P, H), traine = suite.length ? Math.max(...suite.map(o => o.dist)) : 0; if (B.leg !== R.leg) { B.leg = R.leg; B.appat = 0; B.h = 0; }
    if (R.leg === 2 && !B.appat && !g.sansAppat) { const Q = { x: -17, z: 46 }; if (loin(P, Q) > 3) return { yaw: vers(P, Q), go: 1 }; if (F.e === 'garde') { g.input.held = true; return { go: 0, press: p.ab.cd <= 0 }; } g.input.held = false; B.appat = 1; }
    if (R.leg === 2 && B.appat === 1) { g.input.held = false; const A = HALTES[2]; if (loin(P, A) > 9 && P.z > 30) return { yaw: vers(P, { x: 6, z: 32 }), go: 1 }; B.appat = 2; }
    g.input.held = false; const appelle = traine > 11 && traine < OUIE && suite.every(o => !o.but || o.dist > 8) && !(b.dist < 9); if (appelle) return { go: 0, press: true }; if (moi < H.r - 2) return { go: 0, press: retard > H.r && g.t % 3 < .3 }; if (traine > OUIE - 2) return { yaw: vers(P, suite.find(o => o.dist === traine).pos), go: 1 }; return { yaw: vers(P, H), go: 1 };
  },
  exit(g) { const w = g.world; if (w?.HEURES) w.def.atmos = w.HEURES.JOUR; if (w?.eclairci) w.eclairci.value = 0; g.scene.environmentIntensity = world.env; g.R.look.exposure = world.look.exposure; const p = g.player; if (p) { p.scene = null; for (const k of ['assis', 'grimpe', 'pend', 'tend']) p.c[k] = 0; } g.camFn = null; g.goal = null; g.ui.signes?.(); g.ui.verbe?.(); g.nappe(1, 1, .5); this.player.speed = 5.2; g.r2 = null; }
};
