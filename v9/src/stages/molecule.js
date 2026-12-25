// Étape 1 — brin d'ARN : on s'allonge base par base, on vole les grappes au bord des geysers, le brin se copie… puis on défait les brins rivaux pour leurs bases.
import * as THREE from '../../vendor/three.module.js';
import world from '../worlds/cheminee.js';
import { debut, aider, festin, semer } from './nage.js';
import { arn, Brin, Halos, verre, nucleotideGeo, grappeGeo, BASES, COL, COMP } from '../creatures/micro.js';
const rnd = (a, b) => a + (b - a) * Math.random(), V = () => new THREE.Vector3(), v = V(), pick = a => a[Math.random() * a.length | 0], N0 = 9, N1 = 30, noms = { A: 'adénine', U: 'uracile', G: 'guanine', C: 'cytosine' };
let mat = null; const vm = () => mat ??= verre({ vc: true, glow: .42, rim: .5, irid: .12, key: 'v' });
const mesh = (g, s) => { const m = new THREE.Mesh(g, vm()); m.scale.setScalar(s); m.rotation.set(rnd(0, 6), rnd(0, 6), 0); return m; };
const nuc = b => ({ id: 'n' + b, role: 'item', base: b, n: 1, r: .5, color: COL[b], float: true, bob: .3, band: 1.3, drift: .3, spin: .7, near: 9, far: 34, respawn: 18, until: .36, make: () => mesh(nucleotideGeo(b), 1.5) });
const grappe = { id: 'grappe', role: 'item', n: 3, r: .85, color: '#ffe9b8', float: true, bob: .2, band: .6, drift: 0, spin: .5, near: 14, far: 60, respawn: 20, make: () => mesh(grappeGeo(), 1.25),
  placed(b, g) { const G = g.world.geysers.L.filter(p => !p.mob && !g.beasts.some(o => o.d === grappe && o !== b && Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < 5)).sort((a, c) => Math.hypot(a.x - b.pos.x, a.z - b.pos.z) - Math.hypot(c.x - b.pos.x, c.z - b.pos.z))[0]; if (G) { b.pos.x = G.x; b.pos.z = G.z; b.gey = G; } }, tick(b, dt) { if (b.gey && b.vel.lengthSq() < .5) { b.a = (b.a ?? rnd(0, 6)) + dt * .5; const r = b.gey.r * .75; b.pos.x += (b.gey.x + Math.cos(b.a) * r - b.pos.x) * Math.min(1, dt); b.pos.z += (b.gey.z + Math.sin(b.a) * r - b.pos.z) * Math.min(1, dt); } else b.gey = null; } };
const libre = b => ({ ...nuc(b), id: 'e' + b, n: 0, keep: 60 }), LIB = BASES.map(libre);
/** les brins rivaux ramassent les mêmes bases que toi ; devenu plus long, tu les défais et tu gardes leurs bases */
const rival = { id: 'rival', role: 'neutral', n: 2, from: .22, len: 3.2, speed: 3.2, walk: 1.5, sense: 6, stamina: 1.4, zig: .5, turn: 1.8, acc: 2.4, band: 1, color: '#ffd9a0', near: 16, far: 40, respawn: 20, factory: () => new Brin({ seq: Array.from({ length: 13 }, () => pick(BASES)).join(''), nohead: true, max: 16 }),
  think(b, dt, g) { b.cq = (b.cq ?? rnd(1, 3)) - dt; const o = b.cq < 0 && g.beasts.find(o => o.d.base && !o.eaten && o.dist > 8 && Math.hypot(o.pos.x - b.pos.x, o.pos.z - b.pos.z) < 9); b.force = o ? { yaw: Math.atan2(o.pos.x - b.pos.x, o.pos.z - b.pos.z), sp: 2.4 } : null; if (o) b.ty = o.pos.y; if (o && Math.hypot(o.pos.x - b.pos.x, o.pos.z - b.pos.z) < 1.8) { b.cq = rnd(4, 7); o.dead = true; b.c.avale(o.d.base); } },
  onEat(b, g) { for (const q of b.c.nt) if (q.w) g.fx.burst(q.w, { n: 3, color: COL[q.b], speed: 2.2, size: .14, life: .8 }); g.fx.ring(b.pos, { r: 6, color: '#ffe2a8', dur: .8 }); } };
/** double : brin complémentaire, collé au modèle puis libre */
const copie = { id: 'copie', role: 'ally', n: 0, len: 1, speed: 9, turn: 3.2, acc: 3, band: 1.2, factory: (g, d) => new Brin({ seq: '', k: .86, off: 2.75 }) };

export default {
  world,
  player: { factory: () => new Brin({ seq: 'GAUCGAAUC', shadow: true }), morph: arn, mode: 'swim', len: [2.5, 5.6], speed: 6.6, turn: 4.6, acc: 4.6, hp: 3, reach: .34, clear: .22, drift: .8, cam: { dist: 2.3, h: .30, pitch: .30, fov: 58, follow: .8, introK: 1.7, clear: .7 }, ability: { type: 'magnet', r: 9, dur: 1.6, cd: 4.6, pull: 32 } },
  spawn: [...BASES.map(nuc), grappe, rival],
  setup(g) {
    const G = g.world.geysers; this.h = new Halos(56); g.scene.add(this.h.o); this.sig = 0; this.nG = 0; this.t1 = false; this.libre = g.t + 27; debut(g); G.k = 1; G.cible = (p, g) => { const P = g.player; if (!P || g.state !== 'play' || g.growth < .4 || this.libre > g.t) return null; const x = P.pos.x + P.vel.x * 2.1 + rnd(-2, 2), z = P.pos.z + P.vel.z * 2.1 + rnd(-2, 2); return Math.hypot(x, z) < 80 && Math.hypot(x, z - 20) > 11 ? { x, z } : null; };
    G.onErupt = p => { if (p.d < 40) g.sfx('fire', { size: 1 }); }; G.onEnd = p => { if (p.d < 45 && g.state === 'play' && g.beasts.filter(b => b.role === 'item').length < 12) for (let i = 0; i < 1; i++) { const a = rnd(0, 6.28), d = pick(LIB), b = g.add(d, p.x + Math.cos(a) * p.r, p.z + Math.sin(a) * p.r, p.y + 5); b.vel.set(Math.cos(a) * 7, 0, Math.sin(a) * 7); } };
    for (const b of [...g.beasts]) if (Math.hypot(b.pos.x + 4, b.pos.z + 58) < 13) b.dead = true;
    // première image : au ras de la faille, face à la Cathédrale, puis la caméra remonte se poser derrière le brin
    if (!g.camFn && g.state !== 'title') { let t = 0; const A = V(), B = V(), LA = V(), LB = V(), e = x => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); }; const f = (C, dt) => { const p = g.player; if (!p) return; t += dt; const k = e((t - 1.6) / 5.2), cd = p.def.cam, L = p.len, y = p.yaw, d = L * cd.dist, hx = p.pos.x, hz = p.pos.z; B.set(hx + Math.sin(y) * L * .4, p.pos.y + L * cd.h, hz + Math.cos(y) * L * .4); LB.copy(B); B.x -= Math.sin(y) * Math.cos(cd.pitch) * d; B.y += Math.sin(cd.pitch) * d; B.z -= Math.cos(y) * Math.cos(cd.pitch) * d; const s = t * .35; A.set(-4.6 + s * .5, 4.4 + s * .2, -60 + s * 1.2); LA.set(7.5, 14.5 - s * .4, 4); A.y = Math.max(A.y, g.world.hAt(A.x, A.z) + .8); C.position.lerpVectors(A, B, k); LA.lerp(LB, k); C.fov = 50 + (cd.fov - 50) * k; C.near = .08; C.updateProjectionMatrix(); C.lookAt(LA); g.cam.pos.copy(C.position); g.cam.look.copy(LA); g.cam.yaw = y; g.cam.len = L; g.introT = 1; if (t > 6.9 || g.state !== 'intro') { g.camFn = null; g.cam.init = true; } }; g.after(0, () => { if (g.state === 'intro' && !g.camFn) g.camFn = f; }); }
    // premiers nucléotides droit devant
    const P = g.player, f = g.world.startYaw; [[4.5, .1, 'A'], [6, -.22, 'G'], [7.5, .28, 'C'], [9.5, -.05, 'U'], [12.5, -.12, 'C'], [15, .25, 'A'], [18, -.1, 'G'], [21, .1, 'U']].forEach(([r, a, b]) => g.add(LIB[BASES.indexOf(b)], P.pos.x + Math.sin(f + a) * r, P.pos.z + Math.cos(f + a) * r, 5.3));
  },
  exit(g) { this.h?.o.removeFromParent(); this.h?.o.geometry.dispose(); this.h = null; mat?.dispose(); mat = null; },
  /** une copie de M s'assemble base par base sur son modèle, puis se détache */
  copier(g, M, wait = 0) {
    const b = g.add(copie, M.pos.x, M.pos.z, M.pos.y), c = b.c; c.lie = M.c; b.yaw = M.yaw; b.gluT = 0; b.free = false; const seq = M.c.nt.map(q => COMP[q.b]), faux = seq.length >> 1; if (seq.length > 3) { seq[faux] = M.c.nt[faux].b; b.faux = faux; b.eclair = 0; } /* une lettre mal copiée : une des quatre, à la mauvaise place */ b.d = { ...copie, think: (b, dt, g) => {
      if (b.free) return; b.gluT += dt; b.force = { yaw: M.yaw, sp: 0 }; b.pos.copy(M.pos); const want = Math.min(seq.length, Math.max(0, (b.gluT - wait) / 1.9 * seq.length | 0)); while (c.n < want) { c.push(seq[c.n]); const q = M.c.nt[c.n - 1]; if (q) { q.hot = 1; c.nt[c.n - 1].p.copy(q.p); if (c.n - 1 === b.faux) { b.eclair = 1; g.sfx('magnet'); if (g.fx && q.w) { g.fx.burst(q.w, { n: 26, color: '#ffffff', speed: 3.2, size: .16, life: .8 }); g.fx.ring?.(q.w, { r: 2.6, color: '#ffffff', dur: .7 }); } } else if (g.fx && q.w) g.fx.burst(q.w, { n: 3, color: COL[seq[c.n - 1]], speed: 1.4, size: .12, life: .5 }); } }
      if (b.gluT > wait + 2.7 || M.dead) { b.free = true; b.force = null; c.lie = null; c.hk = 1.2; b.off = [rnd(.45, 1) * (Math.random() < .5 ? -1 : 1), rnd(-.4, .8)]; b.yaw = M.yaw; b.sp = 4; c.act('hit', .7); M.c.act('hit', .7); g.fx.ring(b.pos, { r: 7, color: '#ffe2a8', dur: 1.1 }); g.fx.burst(b.pos, { n: 40, color: '#ffe2a8', speed: 4, size: .14, life: 1.1, spread: 2 }); g.sfx('birth'); } } };
  },
  tick(g, dt, S) {
    const P = g.player; if (!P) return; const c = P.c; const want = Math.round(N0 + (N1 - N0) * g.growth), have = c.n + c.pulses.filter(p => p.add).length;
    if (have < want) c.avale(this.file?.shift() ?? pick(BASES)); else if (have > want + 1 && c.n > 5) { const q = c.pop(); g.fx.burst(q.p, { n: 5, color: COL[q.b], speed: 1.5, size: .12 }); }
    c.amp = .32 + .16 * g.growth; // halos : nourriture + tête
    const L = []; for (const b of g.beasts) if (b.role === 'item' && !b.eaten && b.dist < 60) L.push({ pos: b.pos, col: b.d.color, size: b.d === grappe ? 4.4 : 2.7, i: (b.d === grappe ? .5 : .36) + .15 * Math.sin(g.t * 3 + b.ph) }); for (const b of g.beasts) if (b.eclair > .02) { const q = b.c.nt?.[b.faux]; if (q?.w) { q.hot = Math.max(q.hot, b.eclair); L.push({ pos: q.w, col: '#ffffff', size: 2 + 4 * b.eclair, i: 1.4 * b.eclair }); } b.eclair *= Math.exp(-dt * .9); } L.sort((a, b) => a.pos.distanceToSquared(P.pos) - b.pos.distanceToSquared(P.pos)); if (c.hd) L.unshift({ pos: c.hd, col: '#ffb648', size: 2.6, i: .55 }); this.h?.set(L);
    // les doubles t'aident : ils poussent vers toi ce qui passe près d'eux
    if (S === 'play') { for (const a of g.beasts) if (a.d.id === 'copie' && a.free) { a.cd2 = (a.cd2 ?? rnd(0, 2)) - dt; if (a.cd2 <= 0) { a.cd2 = rnd(1.6, 2.6); const q = g.near(b => b.role === 'item' && !b.eaten && b.d !== grappe && b.dist < 15, 15); if (q) { v.copy(P.pos).sub(q.pos).normalize(); q.vel.addScaledVector(v, 9); a.c.act('magnet', .8); } } } if (!this.t1 && g.near(b => b.d === grappe, 15)) { this.t1 = true; g.ui.hint?.('Une boucle de cinq bases flotte au bord du jet. Attire-la entre deux éruptions.'); }
      g.world.geysers.k = 1 + .35 * Math.max(0, g.growth - .5); }
    festin(g, dt, LIB, [grappe, rival]); aider(g, dt);
  },
  on: {
    eat(g, b) { const s = g.stage; (s.file ??= []).push(...(b.d === rival ? b.c.nt.slice(0, 3).map(q => q.b) : b.d === grappe ? [...BASES, 'A'] : [b.d.base ?? 'A'])); if (s.file.length > 6) s.file.splice(0, s.file.length - 6); },
    beat(g, k) { const s = g.stage; if (k < .5 && s.sig < 1) { s.sig = 1; g.slowmo(.55, 1.6); s.copier(g, g.player); } else if (k > .5 && s.sig < 2) { s.sig = 2; g.kick(.5); s.copier(g, g.player); g.beasts.filter(b => b.d.id === 'copie' && b.free).slice(0, 2).forEach((b, i) => s.copier(g, b, .5 + i * .4)); } },
    mort(g) { g.stage.libre = g.t + 6; for (const b of g.beasts) if (b.d.id === 'copie') b.pos.copy(g.player.pos); }
  }
};
