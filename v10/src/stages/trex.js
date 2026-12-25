// Étape 8 — Tyrannosaure : le sommet. On sent le poids, on gronde, tout se fige. Et dès 60 %, un point brille en plein jour.
import * as THREE from '../../vendor/three.module.js';
import world from '../worlds/cretace.js'; import trex, { rival } from '../creatures/trex.js'; import purgatorius from '../creatures/purgatorius.js'; import { ornithomimus, edmontosaurus, triceratops, quetzalcoatlus, pachy, ankylo } from '../creatures/cretace.js';
import { clamp, lerp, damp, smooth, angDiff } from '../core/noise.js'; import { garnir, degager } from './terre.js'; import { SCENES } from '../story.js'; import { OR, dore, regardeBete } from './fil.js';
const v = new THREE.Vector3(), v2 = new THREE.Vector3(), rnd = (a, b) => a + (b - a) * Math.random(), vers = (b, p) => Math.atan2(p.x - b.pos.x, p.z - b.pos.z);
/** angle entre le regard de la bête et le joueur : 0 = de face, π = de dos */
const cote = (b, g) => Math.abs(angDiff(b.yaw, vers(b, g.player.pos)));
const poussiere = (g, p, n = 6, s = 1) => g.fx.burst(v2.copy(p).setY(p.y + .1), { n, color: '#98937c', speed: 1.3 * s, up: .7, size: .5 * s, life: 1.1, add: false, alpha: .24, growS: 1.8, spread: .6 * s });

/** Tricératops : te fait face, gratte le sol, puis charge. Cornes devant, viande derrière. */
function garde(b, dt, g) {
  const P = g.player, c = b.c; b.force = null; if (b.state === 'corpse' || b.eaten) { c.menace = 0; return; } if (b.stun > 0) { c.menace = 0; c.gratte = 0; b.wind = 0; b.vaCharger = false; return; }
  const a = cote(b, g), pres = b.dist < 15 + P.len * .4; c.menace = pres && a < 1.6 ? 1 : b.state === 'charge' ? 1 : 0;
  if (b.state === 'charge') { if (!b.vaCharger) { b.vaCharger = true; b.wind = lerp(1.0, .7, g.growth); b.t += b.wind; g.sfx('call', { size: 1.6 }); if (!g.rex.trike) { g.rex.trike = true; g.ui.hint?.('Il gratte le sol : écarte-toi, puis mords-le par derrière.'); } }
    if (b.wind > 0) { b.wind -= dt; c.gratte = 1; b.force = { yaw: vers(b, P.pos), sp: 0 }; if (Math.random() < dt * 9) poussiere(g, b.pos, 3); if (b.wind <= 0) { b.want = b.yaw; g.kick(.25); g.sfx('dash'); } } else { c.gratte = 0; if (Math.random() < dt * 14) poussiere(g, b.pos, 2, 1.2); } }
  else { b.vaCharger = false; c.gratte = 0; if (pres && P.hp > 0) b.force = { yaw: vers(b, P.pos), sp: 0 }; } // il pivote pour garder ses cornes entre vous
  if (g.state === 'play' && a < .8 && b.dist < P.len * .36 + b.len * .44) { g.hurt(1, b); if (b.state === 'charge') b.t = 0; }
}
/** Ankylosaure : ne charge pas, mais fouette de sa massue ce qui s'approche par derrière */
function massue(b, dt, g) {
  const P = g.player, c = b.c; b.mt = (b.mt ?? 0) - dt; if (b.state === 'corpse' || b.eaten || b.stun > 0) { c.massue = 0; return; }
  const pres = b.dist < b.len * .62 + P.len * .34; if (pres && b.mt <= 0 && g.state === 'play') { b.mt = 2.6; b.sw = .55; c.cote = angDiff(b.yaw, vers(b, P.pos)) > 0 ? 1 : -1; g.sfx('dash', { size: 1.4 }); if (!g.rex.anky) { g.rex.anky = true; g.ui.hint?.('Une massue de 50 kilos. Reviens plus gros.'); } }
  if (b.sw > 0) { b.sw -= dt; const k = 1 - b.sw / .55; c.massue = k; if (k > .35 && k < .7 && cote(b, g) > 1.1 && b.dist < b.len * .6 + P.len * .32) g.hurt(1, b); } else c.massue = 0; b.force = pres ? { sp: 0 } : null;
}
/** Quetzalcoatlus : cercles lents très haut, centre qui dérive avec le joueur */
function plane(b, dt, g) {
  if (!b.cx) { b.cx = b.pos.x; b.cz = b.pos.z; b.haut = 13 + 5 * (b.phase % 1) + (b.phase % 3 | 0) * 4; b.sens = b.phase % 2 > 1 ? 1 : -1; b.ray = rnd(17, 30); const pl = b.place; b.y3 = b.haut; b.place = t => pl.call(b, t, { y: b.y3 }); }
  const P = g.player.pos, k = 1 - Math.exp(-.05 * dt); b.cx += (P.x - b.cx) * k; b.cz += (P.z - b.cz) * k; const a = Math.atan2(b.pos.x - b.cx, b.pos.z - b.cz), d = Math.hypot(b.pos.x - b.cx, b.pos.z - b.cz); b.force = { yaw: a + b.sens * (Math.PI / 2 + clamp((d - b.ray) * .05, -.7, .7)), sp: b.d.walk };
  b.y3 = damp(b.y3, Math.max(b.haut + 1.5 * Math.sin(g.t * .23 + b.phase), g.world.hAt(b.pos.x, b.pos.z) + 9), .6, dt);
}
/** l'or de ta lignée sur la petite bête, posé après le liseré du moteur */
function luit(b, g) { const c = b.c; if (!c?.fx) return; b.hal ??= dore(c, 1); b.hal.h.scale.setScalar(2.0 * (c.P?.ext ?? 1) / b.len); const k = b.eaten ? 0 : smooth(30, 18, b.dist) * (.85 + .15 * Math.sin(g.t * 2.2 + b.phase)); c.tint.value.set(OR); c.fx.value.y = .8 * k; b.hal.regle(.95 * k, .22 * k); } /* un contour orange, comme dans les passages, pas une boule de lumière à ramasser */
/** ta vraie famille : elle file d'une fougère à l'autre, l'or de ta lignée sur le dos. La première fois que tu la vois, elle s'arrête et te regarde */
function file(b, dt, g) {
  if (b.fige > 0) { b.fige -= dt; b.force = { yaw: (b.prof ??= vers(b, g.camera.position) + (Math.random() < .5 ? 1.35 : -1.35)), sp: 0 }; b.court = false; b.pt = .1; return; } /* de profil : on reconnaît la bête */
  b.pt = (b.pt ?? rnd(0, 1)) - dt; if (b.pt <= 0) { b.court = !b.court || b.dist < 7; b.pt = b.court ? rnd(.5, 1.1) : rnd(.6, 2.2); b.cap = b.dist < 11 ? vers(b, g.player.pos) + Math.PI + rnd(-1.1, 1.1) : rnd(0, 6.28); }
  if (!b.court && b.dist < 4.5) b.pt = 0; b.force = { yaw: b.cap ?? b.yaw, sp: b.court ? b.d.speed : 0 };
}
/** dans le cadre, pas trop près des bords : on ne parle d'elle que si on la voit */
const w1 = (g, x, z) => (g.world.spawnOK?.(x, z, 1) ?? true) && g.world.hAt(x, z) > world.atmos.waterY + .1;
const enVue = (g, b) => { v.copy(b.pos).project(g.camera); return v.z < 1 && Math.abs(v.x) > .13 && Math.abs(v.x) < .7 && Math.abs(v.y) < .75; };
const fuir = (b, t) => { if (b.role !== 'prey' || b.state === 'corpse' || b.eaten) return; b.state = 'flee'; b.t = t; b.jit = 0; b.stam = Math.max(b.stam, .8); };
/** la chasse se répand dans la troupe */
const panique = (g, b) => { for (const o of g.beasts) if (o !== b && o.d === b.d && o.state !== 'flee' && o.stun <= 0 && Math.hypot(o.pos.x - b.pos.x, o.pos.z - b.pos.z) < 13) g.after(rnd(.05, .45), () => fuir(o, rnd(1.4, 2.4))); };

/** 60 % : la caméra lève les yeux vers la nouvelle étoile, toutes les bêtes aussi */
function regard(g) {
  const A = g.world.aster, p = g.player, M = A.mesh.material; let t = 0; M.depthTest = false; /* l'éclat traverse les feuillages le temps du regard */ const D = 3.0; g.slowmo(.4, D); g.sfx('choir', { size: .5 }); g.sfx('bell'); for (const b of g.beasts) if (b.role === 'prey') b.stun = Math.max(b.stun, 1.6); else if (b.role === 'neutral' && b.d.charge) { b.state = 'wander'; b.stun = 1.6; b.cd = 3; }
  const d = new THREE.Vector3(...A.dir), h = Math.hypot(d.x, d.z), hx = d.x / h, hz = d.z / h, L = new THREE.Vector3(), Q = new THREE.Vector3();
  g.camFn = (C, dt) => { const f = g.camFn; g.camFn = null; g.camUpdate(dt); if (g.state !== 'play' || g.player !== p) { M.depthTest = true; return; } g.camFn = f; t += dt; const k = smooth(0, .85, t) * smooth(D, D - .8, t), l = p.len, u = L.set(p.pos.x - hx * l * 1.75 - hz * l * .42, 0, p.pos.z - hz * l * 1.75 + hx * l * .42); u.y = Math.max(p.pos.y + l * .24, g.world.hAt(u.x, u.z) + .7); C.position.lerp(u, k); Q.copy(g.cam.look).sub(C.position).normalize().lerp(v.set(d.x, d.y * .78, d.z).normalize(), k).normalize(); C.lookAt(v.copy(C.position).addScaledVector(Q, 10)); if (t >= D) { g.camFn = null; M.depthTest = true; } };
}

export default {
  world,
  player: { spec: trex, res: 106, shells: 12, mode: 'ground', len: [5.2, 7.4], speed: 9.6, turn: 2.0, acc: 2.3, hp: 4, reach: .19, mouthZ: .40, mouthY: .34, cam: { dist: 1.42, h: .46, pitch: .17, fov: 57, follow: .8, clear: .9, introK: 2.0 }, ability: { type: 'roar', r: 22, stun: 2.6, cd: 6.5, dur: 1.2 } },
  spawn: [
    { id: 'bebe', spec: edmontosaurus, res: 40, role: 'prey', n: 3, until: .66, len: [1.15, 1.5], speed: 4.2, walk: .9, sense: 5, stamina: 1, zone: 'land', herd: true, herdR: 4, turn: 4, acc: 5, zig: .8, rest: .5, near: 12, far: 30, respawn: 16, keep: 56, color: '#ffe0a8' }, /* les jeunes tyrannosaures mangeaient des nouveau-nés : on l'a retrouvé dans leur ventre */
    { id: 'ornithomimus', spec: ornithomimus, res: 60, shells: 4, role: 'prey', n: 4, len: [2.2, 2.7], speed: 12, walk: 1.7, sense: 9, stamina: 1.5, value: 6.5, zone: 'land', herd: true, herdR: 6, turn: 5, acc: 8, zig: .95, near: 14, far: 30, respawn: 30, color: '#ffd9a0' },
    { id: 'pachy', spec: pachy, res: 62, role: 'prey', n: 3, len: [3.0, 3.6], speed: 8.6, walk: 1.5, sense: 7, stamina: 2.2, hp: 1, value: 9, zone: 'land', herd: true, herdR: 7, turn: 3.4, acc: 5, zig: .7, near: 16, far: 38, respawn: 30, color: '#ffd0a0' },
    { id: 'edmontosaurus', spec: edmontosaurus, res: 68, role: 'prey', n: 2, len: [4.7, 5.8], speed: 6.7, walk: 1.2, sense: 8, stamina: 4, hp: 2, value: 12, zone: 'land', herd: true, herdR: 9, turn: 1.5, acc: 2, zig: .35, rest: .5, near: 20, far: 44, respawn: 34, color: '#ffc890' },
    { id: 'triceratops', spec: triceratops, res: 78, role: 'neutral', n: 1, len: 5.1, speed: 10.5, walk: 1.0, charge: 10, dmg: 1, hp: 4, value: 17, zone: 'land', turn: 1.05, acc: 3.5, from: .10, near: 24, far: 44, respawn: 32, keep: 90, edible: (g, b) => cote(b, g) > 1.2, think: garde, color: '#ffb070' },
    { id: 'ankylo', spec: ankylo, res: 70, role: 'neutral', n: 1, len: [5.0, 5.6], speed: 3.4, walk: .9, hp: 4, value: 17, zone: 'land', turn: 1.1, acc: 2, near: 26, far: 46, respawn: 34, keep: 90, think: massue, color: '#e8d2a0' },
    { id: 'rival', spec: rival, res: 80, role: 'predator', n: 1, from: .16, len: 7.0, speed: 7.9, walk: 1.9, sense: 15, stamina: 3.2, hp: 3, value: 20, dmg: 1, zone: 'land', turn: 1.5, acc: 2.2, near: 30, far: 48, respawn: 34, keep: 90, color: '#ff9a70' },
    { id: 'quetzalcoatlus', spec: quetzalcoatlus, res: 84, role: 'neutral', n: 2, len: [5.6, 6.6], speed: 7, walk: 6.2, mode: 'air', alt: 16, turn: .8, near: 18, far: 50, respawn: 60, keep: 220, noAim: true, edible: false, think: plane },
    { id: 'ancetre', spec: purgatorius, res: 40, shells: 3, role: 'neutral', n: 3, len: [.58, .70], speed: 6.4, zone: 'land', turn: 9, acc: 16, near: 7, far: 18, respawn: 9, keep: 36, noAim: true, nom: 'Un petit mammifère', color: '#ffe0b0', think: file, onEat: (g, b) => { if (g.rex && !g.rex.oups) { g.rex.oups = true; g.ui.say?.(SCENES.croque, 4.5); } } }
  ],
  sansDoree: true,
  setup(g) {
    this.sansDoree = true; g.rex = { vus: 0, pas: 0 }; const p = g.player, w = g.world, o = this.spawn[0]; // premiers repas : une nichée de nouveau-nés, droit devant
    for (const [a, r] of [[-.16, 11], [.14, 12.5], [-.05, 15], [.26, 16]]) { const q = g.add(o, p.pos.x + Math.sin(p.yaw + a) * r, p.pos.z + Math.cos(p.yaw + a) * r); q.yaw = q.want = p.yaw + rnd(-1, 1); }
    const x = p.pos.x + Math.sin(p.yaw) * 13, z = p.pos.z + Math.cos(p.yaw) * 13, b = g.add(o, x, z); b.yaw = b.want = p.yaw + .9; b.stam = .4; b.rest = true; b.t = 9;
    p.c.onStep = (L, q) => { const k = clamp(p.sp / p.maxSp), l = p.len / 7.4, wet = w.hAt(q.x, q.z) < world.atmos.waterY; if (k < .05) return; g.cam.shake = Math.max(g.cam.shake, (.10 + .22 * k) * l); g.sfx('step', { size: .7 + .6 * k * l }); if (wet) { g.sfx('splash', { size: .6 }); g.fx.burst(v2.copy(q).setY(world.atmos.waterY), { n: 14, color: '#dfeee6', speed: 2.4, up: 3, grav: 9, size: .16, life: .7, add: false }); } else poussiere(g, q, 3 + 4 * k | 0, .6 + .4 * k); };
  },
  tick(g, dt, S) { for (const b of g.beasts) { if (b.c?.fur) b.c.fur.userData.noReflect = true; if (b.d.id === 'ancetre' || b.d.id === 'quetzalcoatlus') b.c.obj.userData.noReflect = true; if (b.d.id === 'ancetre') luit(b, g); } // poils et petites bêtes absents du reflet : coût divisé, invisible à l'œil
   
    const p = g.player, R = g.rex; if (!p || !R || S === 'evolve') return; const cam = this.player.cam, cz = smooth(.55, .85, g.growth); cam.pitch = lerp(.17, .035, cz); cam.fov = lerp(57, 61, cz); cam.dist = 1.42 * (g.camera.aspect < 1 ? lerp(1.75, 1, g.camera.aspect) : 1); // la caméra descend : l'étoile entre dans le champ
    if (S === 'play') for (const b of g.beasts) if (b.len > 4 && b.mode === 'ground' && !b.eaten && b.state !== 'corpse' && b.dist > .01) { const m = p.len * .24 + b.len * .30 - b.dist; if (m > 0) { const x = (p.pos.x - b.pos.x) / b.dist, z = (p.pos.z - b.pos.z) / b.dist; p.pos.x += x * m * .6; p.pos.z += z * m * .6; b.pos.x -= x * m * .4; b.pos.z -= z * m * .4; } } // deux masses ne se traversent pas
    const A = this.player.ability, t = p.ab.t;
    if (t > 0 && !(R.t > 0)) { // rugissement : le proche se fige, le lointain détale
      let n = 0; for (const b of g.beasts) { if (b.role === 'neutral' && b.d.charge && b.dist < A.r && b.state !== 'corpse') { b.stun = 3; b.state = 'wander'; b.cd = 3; b.c.act('hit', .6); } if (b.role === 'prey' && b.state !== 'corpse') { if (b.dist >= A.r && b.dist < 70) g.after((b.dist - A.r) / 60, () => fuir(b, 3)); else { n++; g.after(A.stun, () => fuir(b, 2)); } } }
      g.fx.ring(v.copy(p.pos).setY(p.pos.y + .3), { r: A.r * 1.6, color: '#ffe8c0', dur: 1.5, alpha: .25 }); poussiere(g, p.pos, 26, 1.8);
    }
    R.t = t; if (t > 0) { g.cam.shake = Math.max(g.cam.shake, .42 * smooth(0, .4, t)); g.R.look.wave = .5 * smooth(0, .5, t); } else if (g.R.look.wave > 0 && S === 'play') g.R.look.wave = Math.max(0, g.R.look.wave - dt * 2);
    this.sansDoree = !(R.vus && g.t - R.tv > 12); /* la proie dorée attend : ici, l'or désigne d'abord ta famille */
    const o = this.spawn[1], e = this.spawn.find(d => d.id === 'edmontosaurus'), tr = this.spawn.find(d => d.id === 'triceratops'), q = g.growth; o.stamina = lerp(1.2, 2.3, q); o.sense = lerp(8, 11, q); o.speed = lerp(11.6, 13.2, q); e.speed = lerp(6.4, 7.8, q); tr.n = q > .62 ? 2 : 1;
    { const s = this.spawn; garnir(g, dt, R.gm ??= [s[0]], R.gg ??= ['ornithomimus', 'pachy', 'edmontosaurus', 'ankylo'].map(q => s.find(d => d.id === q)), { min: 3, lot: [3, 5], de: 13, a: 22, deG: 18, aG: 30, R: 20, RG: 30, ecart: 4, pause: 2.4, max: 26, nuage: '#98937c' }); degager(g, dt); }
    if (S === 'play' && R.vus < 1 && q > .08 && !(g.rv && !g.rv.fait)) for (const b of g.beasts) if (b.d.id === 'ancetre' && !b.eaten && b.dist < 15 && !g.danger && !g.camFn && enVue(g, b)) { R.vus = 1; R.tv = g.t; b.fige = 3; if (regardeBete(g, b)) g.after(.12, () => g.ui.say?.(SCENES.feuilles, 3.4)); break; } // on la voit de près une fois, et c'est là qu'on dit qui c'est
    if (S === 'play' && R.vus < 1 && q > .08 && !g.danger && !(g.rv && !g.rv.fait) && (R.fam = (R.fam || 0) + dt) > 4) { R.fam = 2.8; /* personne ne l'a encore vue : l'une d'elles sort des fougères, devant toi */ const d = this.spawn.find(d => d.id === 'ancetre'), a = g.cam.yaw + rnd(.26, .44) * (Math.random() < .5 ? -1 : 1), r = rnd(10, 12.5), x = p.pos.x + Math.sin(a) * r, z = p.pos.z + Math.cos(a) * r; if (w1(g, x, z)) { const b = g.add(d, x, z); b.setLen(.8); b.fige = .5; } }
  },
  on: { revanche(g) { g.ui.say?.('Le vieux mâle est tombé. Plus rien ne te chasse, ici.', 4); }, flee: panique, chase(g, b) { if (b.d.id === 'rival') { g.sfx('roar', { size: 1.4 }); if (!g.rex.riv) { g.rex.riv = true; g.ui.hint?.('Un vieux mâle, bien plus lourd que toi. Fuis, ou gronde.'); } } }, beat(g, k) { if (k === .6) regard(g); }, kill(g, b) { g.kick(.7); poussiere(g, b.pos, 22, 1.7); g.slowmo(.45, .4); } },
  async onFull(g) { g.camFn = null; g.R.look.wave = 0; const m = await import('./asteroide.js').catch(e => (console.warn('cinématique absente', e), null)); if (m?.asteroide) await m.asteroide(g); else await new Promise(ok => { g.R.look.flash = 1; g.kick(1.5); g.sfx('impact'); g.after(1.5, ok); }); },
  exit(g) { g.rex = null; if (g.R.look) g.R.look.wave = 0; },
  evolve: { already: true }
};
