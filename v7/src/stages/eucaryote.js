// Étape 3 — premier eucaryote : une amibe qui avale les bactéries tout entières, jusqu'à celle qui ne sera jamais digérée.
import * as THREE from '../../vendor/three.module.js';
import { debut, aider, festin, semer } from './nage.js';
import { bonusDe } from '../creatures/parures.js';
import world, { foret } from '../worlds/mer_microbes.js';
import { eucaryote, Amibe, Chapelet, Batonnet, Spiro, Mito, Cilie } from '../creatures/cellules.js';
import { angDiff, clamp, smooth, lerp, damp } from '../core/noise.js';

const v = new THREE.Vector3(), w = new THREE.Vector3(), KIND = { chapelet: Chapelet, baton: Batonnet, spiro: Spiro };

/** le cilié aspire : tout ce qui est devant sa bouche glisse vers lui */
function aspire(b, dt, g) {
  if (b.eaten) return;
  const P = g.player, c = b.c, on = b.state === 'chase' && b.dist < 15; c.suck = on; if (g.state !== 'play') return;
  const mx = b.pos.x + Math.sin(b.yaw) * b.len * .45, mz = b.pos.z + Math.cos(b.yaw) * b.len * .45, dx = mx - P.pos.x, dz = mz - P.pos.z, d = Math.hypot(dx, dz) || 1, a = Math.abs(angDiff(b.yaw, Math.atan2(-dx, -dz)));
  if (on && a < 1 && d < 9 && P.inv <= 0) { const k = 2.5 * (1 - d / 9) * (1 - a * .6) * dt; P.pos.x += dx / d * k; P.pos.z += dz / d * k; if (Math.random() < dt * 9) g.fx.burst(v.copy(P.pos), { n: 1, color: '#ffd0b0', speed: .6, size: .09, life: .5, spread: P.len }); }
  // les petites bactéries aussi sont aspirées
  for (const o of g.beasts) if (o.role === 'prey' && !o.eaten && !o.d.once) { const ox = mx - o.pos.x, oz = mz - o.pos.z, q = Math.hypot(ox, oz); if (q < 5) { const k = (5 - q) * .5 * dt; o.pos.x += ox / (q || 1) * k; o.pos.z += oz / (q || 1) * k; if (q < .7) { o.dead = true; c.act('bite', .5); } } }
  // il renonce si tu te glisses dans la forêt
  if (b.was === 'chase' && b.state !== 'chase' && foret(P.pos.x, P.pos.z) > .45 && !g.euc.refuge) { g.euc.refuge = true; g.ui.hint?.('Trop gros pour passer entre les filaments. Ici, tu es à l’abri.'); } b.was = b.state;
}
/** la dorée vient vers toi, tourne un moment autour, puis se jette d'elle-même contre ta membrane : on ne peut pas la rater */
function doree(b, dt, g) {
  const P = g.player, toP = Math.atan2(P.pos.x - b.pos.x, P.pos.z - b.pos.z); b.age = (b.age ?? 0) + dt; const pres = 3.5 + P.len, offre = b.age > 7; b.force = offre ? { yaw: toP, sp: Math.min(3 + b.age * .45, P.maxSp * 1.25) } : b.dist > pres ? { yaw: toP + Math.sin(g.t * .7) * .3, sp: b.dist > 14 ? 5 : 3 } : { yaw: toP + 1.5, sp: 1.2 };
  b.ty = lerp(b.ty ?? P.pos.y, P.pos.y + .3, Math.min(1, dt)); if (Math.random() < dt * 12) g.fx.burst(b.pos, { n: 1, color: '#ffcf6a', speed: .3, up: .5, size: .10, life: 1.4, spread: b.len * .7 });
}
/** moment signature : elle brille dans ton corps, et ne s'éteint plus */
function symbiose(b, g) {
  const p = g.player, L = g.R.look, e = g.euc; e.mito = true; e.tm = g.t; p.c.addMito(true); p.inv = 5; p.hp = p.hpMax; g.sfx('choir'); g.sfx('bell'); g.kick(.35); L.flash = .28; g.slowmo(.4, 1.1);
  for (const o of g.beasts) if (o.role === 'predator') { o.state = 'wander'; o.cd = 9; o.fear = 3; }
  g.ui.say?.('Elle ne se laisse pas digérer. Elle respire l’oxygène, et te donne l’énergie.', 6); let t = 0; const y0 = g.cam.yaw, C0 = g.camera.position.clone(), F0 = g.camera.fov, l0 = g.cam.look.clone();
  g.camFn = (C, dt) => { t += dt; const k = smooth(0, .7, t) * (1 - smooth(2.0, 2.7, t)), a = y0 + k * 1.1, d = p.len * 1.75; v.set(p.pos.x - Math.sin(a) * d, p.pos.y + p.len * 1.0, p.pos.z - Math.cos(a) * d); const c = g.cam, cd = p.def.cam, ln = p.len, D = ln * cd.dist, by = c.yaw; w.set(p.pos.x + Math.sin(by) * ln * .4 - Math.sin(by) * Math.cos(cd.pitch) * D, p.pos.y + ln * cd.h + Math.sin(cd.pitch) * D, p.pos.z + Math.cos(by) * ln * .4 - Math.cos(by) * Math.cos(cd.pitch) * D); if (t < .7) w.lerpVectors(C0, w, smooth(0, .7, t)); C.position.lerpVectors(w, v, k); c.pos.copy(w); c.look.set(p.pos.x + Math.sin(by) * ln * .4, p.pos.y + ln * cd.h, p.pos.z + Math.cos(by) * ln * .4); w.copy(c.look).lerp(l0, 1 - smooth(0, .5, t)); C.lookAt(w.lerp(p.pos, k)); C.fov = lerp(F0, 46, k); C.updateProjectionMatrix(); L.focus = C.position.distanceTo(p.pos); if (Math.random() < dt * 40) g.fx.burst(p.pos, { n: 1, color: '#ffc65a', speed: 1.2, up: .4, size: .12, life: 1.1, spread: p.len * .6 }); if (t > 2.7) g.camFn = null; };
  g.after(.15, () => g.fx.ring(p.pos, { r: 10, color: '#ffd27a', dur: 1.5, alpha: .16 })); const d = p.def; p.def = { ...d, speed: d.speed * 1.3, acc: 7, turn: d.turn * 1.15, ability: { ...d.ability, cd: 1.5 } };
  g.after(5.6, () => g.stage.id === 'eucaryote' && g.ui.hint?.('Énergie nouvelle : tu vas un tiers plus vite.'));
}
const mange = (K, col) => (b, g) => { g.player.c.addFood(new K()); g.fx.burst(g.mouth(v), { n: 10, color: col, speed: 1.1, size: .12, life: .8, spread: .5 }); };
const DOREE = { id: 'doree', factory: () => new Mito({ halo: 2.7, haloK: 1.1 }), role: 'prey', n: 0, once: true, len: 1.25, speed: 3.0, walk: 1.1, sense: 3.2, stamina: 1.5, zig: .5, value: 12, turn: 2.2, color: '#ffc65a', band: .6, think: doree, onEat: symbiose };

export default {
  id: 'eucaryote', world, sansDoree: true, // la bactérie dorée joue déjà ce rôle
  player: { factory: g => new Amibe(bonusDe(g, 2)), morph: eucaryote, mode: 'swim', len: [2.0, 3.1], speed: 5.9, turn: 4.4, acc: 5, hp: 3, reach: .27, stealth: .85, clear: .3, drift: .35, cam: { dist: 2.5, h: .02, pitch: .29, fov: 54, follow: .9, clear: 1.1, introK: 1.5 }, ability: { type: 'engulf', r: 3.4, ang: 1.25, dur: .75, cd: 2.2 } },
  spawn: [
    { id: 'chapelet', factory: () => new Chapelet(), role: 'prey', n: 3, len: [.85, 1.2], speed: 1.8, walk: .5, sense: 2.4, stamina: 1, zig: .4, turn: 1.6, near: 5, far: 26, respawn: 15, until: .36, color: '#8fe2ff', band: 1.1, onEat: mange(Chapelet, '#8fe2ff') },
    { id: 'baton', factory: () => new Batonnet(), role: 'prey', n: 2, len: [.7, .95], speed: 2.8, walk: 1, sense: 2.8, stamina: 1.1, zig: .8, turn: 4, until: .36, near: 7, far: 28, respawn: 16, color: '#ffb070', band: 1.4, onEat: mange(Batonnet, '#ffb070') },
    { id: 'spiro', factory: () => new Spiro(), role: 'prey', n: 2, len: [2.4, 2.9], speed: 4.6, walk: 2.4, sense: 4.5, stamina: 1.4, zig: .6, turn: 4, rest: .1, from: .08, respawn: 18, color: '#f0a0ff', band: 1.4, onEat: mange(Spiro, '#f0a0ff') },
    // le petit cilié broute sans te voir ; le grand te chasse… jusqu'au jour où tu le dépasses
    { id: 'cilie2', factory: () => new Cilie({ col: '#c9a05c', col2: '#4a3218' }), role: 'neutral', n: 2, len: [3.2, 3.7], speed: 4.2, walk: 1.5, sense: 5, stamina: 1.6, zig: .5, turn: 2, acc: 3, from: .10, near: 16, respawn: 19, band: 1, color: '#e0b878', onEat: mange(Cilie, '#e0b878') },
    { id: 'cilie', factory: () => new Cilie(), role: 'predator', n: 1, len: [4.7, 5.1], speed: 5.0, walk: 1.5, sense: 13, stamina: 4.5, zig: .4, dmg: .7, turn: 1.2, acc: 2, from: .14, near: 20, respawn: 18, band: .8, color: '#e08a70', think: aspire, onEat: mange(Cilie, '#e08a70') }
  ],
  setup(g) {
    debut(g); const S0 = this.spawn; [[0, 2, 4.8, .1], [1, 2, 8, -.25], [0, 2, 11.5, .2], [1, 2, 15, -.05], [0, 2, 19, .15]].forEach(([d, n, r, a]) => semer(g, S0[d], n, r, a, { doux: false, ecart: 1.7 }));
    // un exemplaire minuscule de chaque cellule compile les shaders pendant le fondu d'entrée, puis reste en réserve
    const chaud = [new Chapelet(), new Batonnet(), new Spiro(), new Mito(), new Cilie()]; for (const c of chaud) { c.update(.01, {}); if (c.jet) c.jet.visible = true; c.obj.scale.setScalar(1e-4); c.obj.position.copy(g.player.pos); g.scene.add(c.obj); } g.after(.8, () => chaud.forEach(c => c.obj.removeFromParent()));
    g.euc = { chaud, mito: false, div: [.76, .84, .92], refuge: false, cil: false }; g.botTarget = () => { const m = g.beasts.find(b => b.d === DOREE && !b.eaten); return m && m.pos; }; },
  tick(g, dt, S) {
    if (g.eau) { festin(g, dt, this.spawn.slice(0, 2), [this.spawn[2], this.spawn[3]], { rythme: 5 }); aider(g, dt); }
    const p = g.player, e = g.euc, L = g.R.look; if (!p || !e) return; if (S === 'play' || S === 'dead') L.flash = damp(L.flash, 0, 2.2, dt);
    // l'élan d'engloutissement projette la cellule vers l'avant : attaque et esquive
    const a = p.ab.t > 0; if (a && !e.a) { const f = g.nearFood, y = f && f.dist < 6 && Math.abs(angDiff(p.yaw, Math.atan2(f.pos.x - p.pos.x, f.pos.z - p.pos.z))) < 1.3 && !g.danger ? Math.atan2(f.pos.x - p.pos.x, f.pos.z - p.pos.z) : p.wantYaw ?? p.yaw; p.push = new THREE.Vector3(Math.sin(y), 0, Math.cos(y)).multiplyScalar(p.maxSp * (g.danger ? 2.3 : 1.35)); g.fx.burst(p.pos, { n: 14, color: e.mito ? '#ffe0a0' : '#d8f6ff', speed: 1.5, size: .10, life: .7, spread: p.len * .7 }); } e.a = a;
    if (S !== 'play') return; for (const b of g.beasts) if (b.vaincu && b.c.suck) b.c.suck = false;
    // la dorée (si le moteur l'a retirée, elle revient : l'étape ne peut pas se bloquer)
    if (e.dor && !e.mito && !g.beasts.some(b => b.d === DOREE)) e.dor = false;
    if (!e.mito && g.growth >= .55 && !e.dor) { e.dor = true; for (let k = 0; k < 40; k++) { const q = p.yaw + (Math.random() - .5) * (1 + k * .1), d = 12 + Math.random() * 3, x = p.pos.x + Math.sin(q) * d, z = p.pos.z + Math.cos(q) * d; if (Math.hypot(x, z) < g.world.R * .9 && g.world.spawnOK(x, z, DOREE)) { g.add(DOREE, x, z, p.pos.y + .4); break; } if (k === 39) g.add(DOREE, p.pos.x * .7, p.pos.z * .7, p.pos.y + .4); } g.sfx('bell'); }
    // elle se divise à mesure que tu grandis
    if (e.mito && e.div.length && g.growth >= e.div[0] && g.t - e.tm > 8.5) { e.tm = g.t - 6.5; e.div.shift(); p.c.addMito(); g.sfx('bubble'); if (e.div.length === 2) g.ui.hint?.('Elle s’est divisée. Tu en portes deux.'); }
    if (g.danger && !e.cil) { e.cil = true; g.ui.hint?.('Un cilié t’aspire. Pars de côté, ou file entre les filaments.'); }
  },
  onFull(g) { if (g.euc.mito) return true; g.growth = .97; if (!g.euc.rappel) { g.euc.rappel = true; g.ui.hint?.('Il te manque la bactérie dorée.'); g.after(9, () => g.euc && (g.euc.rappel = false)); } return false; },
  exit(g) { g.euc?.chaud.forEach(c => c.dispose()); g.euc = null; g.camFn = null; g.R.look.flash = 0; delete g.botTarget; }
};
