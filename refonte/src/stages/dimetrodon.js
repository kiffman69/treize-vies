// Dimetrodon (refonte) — un seul verbe : S'ORIENTER. La voile de profil prend le soleil ; de profil encore, elle fait reculer un rival ;
// puis le vent se lève, et de profil, elle te renverse. Le même geste, trois fois, et la troisième il faut faire l'inverse.
// On ne perd qu'une chose : la chaleur. Elle se voit sur la voile, et c'est elle qui donne la vitesse.
import * as THREE from '../../vendor/three.module.js';
import world, { oriente } from '../worlds/permien.js'; import dimetrodon, { dimetrodonMorph } from '../creatures/dimetrodon.js'; import { rival, captorhinus, edaphosaurus } from '../creatures/permien.js';
import { std } from '../core/shade.js'; import { clamp, lerp, damp, smooth, angDiff } from '../core/noise.js';
const UP = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), v2 = new THREE.Vector3(), rnd = (a, b) => a + (b - a) * Math.random(), PI = Math.PI;
const vers = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), loin = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), SOL = Math.atan2(.46, .82), DEPART = [51, 5];
/** 0 = le nez dessus, 1 = de profil */
const profil = (yaw, dir) => Math.abs(Math.sin(yaw - dir));

/** le point est-il à l'ombre d'une butte ou d'une dune ? */
function ombre(w, x, z, haut) { const h = w.hAt(x, z) + .9, l = Math.hypot(.46, haut, .82); for (let k = 1; k < 22; k++) { const d = k * k * .22; if (w.hAt(x + .46 / l * d, z + .82 / l * d) > h + haut / l * d) return true; } return false; }

/** proie au soleil : elle ne bouge pas, elle te laisse venir… puis elle file */
function dormeur(b, dt, g) {
  const p = g.player, R = g.r2; b.tf = (b.tf ?? 0) - dt; if (b.tf <= 0 && b.dist < 4.6 + p.sp * .32 && !(b.las > 0)) { b.tf = 2.3; b.cote = Math.random() < .5 ? -1 : 1; b.sens = vers(p.pos, b.pos); g.son('hiss', b.pos, { size: .5, vol: .5 }); for (const o of g.beasts) if (o !== b && o.d === b.d && loin(o.pos, b.pos) < 3.5) o.tf = o.tf > 0 ? o.tf : -.0001; }
  if (b.tf > 0) { const u = 2.3 - b.tf, crochet = u > .9 && u < 1.25 ? b.cote * 1.5 : u > 1.7 ? -b.cote * .9 : b.cote * .25; let y = vers(p.pos, b.pos) + crochet; if (Math.hypot(b.pos.x, b.pos.z) > 50) y = Math.atan2(-b.pos.x, -b.pos.z); b.force = { yaw: y, sp: 6.1 * smooth(2.3, 2.05, b.tf) * (b.tf < .6 ? .45 : 1) }; if (b.tf - dt <= 0) b.las = 2.6; }
  else { b.las = Math.max(0, (b.las ?? 0) - dt); b.force = { yaw: SOL + PI / 2, sp: 0 }; }
}

let mOeuf, gOeuf; const oeuf = () => { gOeuf ??= (() => { const q = new THREE.SphereGeometry(.17, 18, 14).scale(1, 1.32, 1); q.userData.keep = true; return q; })(); mOeuf ??= std({ color: '#e9dcc0', roughness: .62 }, { key: 'oeufD', fColor: 'diffuseColor.rgb*=.86+.22*texture2D(uN2,vWPos.xz*2.3+vWPos.y).r;' }); const m = new THREE.Mesh(gOeuf, mOeuf); m.castShadow = true; return m; };

/** caméra : celle du moteur, décalée de trois quarts pour que la voile se lise */
function cam(C, dt, g) {
  const f = g.camFn; g.camFn = null; g.camUpdate(dt); g.camFn = f; const p = g.player, R = g.r2, S = g.state; if (!p || !R || S === 'evolve') return; const duel = R.ph === 'rival', immobile = p.sp < .6 && !duel;
  R.a = damp(R.a, S === 'intro' ? .3 : duel ? .2 : R.ph === 'ponte' ? 1.15 : immobile ? .62 : .34, 1.8, dt); R.z = damp(R.z, duel ? 1.12 : R.ph === 'ponte' ? .72 : immobile ? .88 : 1, 1.6, dt);
  let a = R.a, up = 0; if (R.regard > 0) { R.regard -= dt; const k = smooth(0, .8, R.regard) * smooth(3.4, 2.6, R.regard); a = lerp(a, angDiff(g.cam.yaw, R.ry) , k); up = k; }
  const L = v2.copy(g.cam.look); const pq = clamp(Math.abs(a)) * .8; C.position.x += (p.pos.x - L.x) * pq; C.position.z += (p.pos.z - L.z) * pq; L.x += (p.pos.x - L.x) * pq; L.z += (p.pos.z - L.z) * pq;
  v.copy(C.position).sub(L).applyAxisAngle(UP, a).multiplyScalar(lerp(R.z, 1.25, up) * (C.aspect < 1 ? lerp(1.5, 1, C.aspect) : 1)); v.y *= lerp(1, .6, up); C.position.copy(L).add(v); C.position.y = Math.max(C.position.y, g.world.hAt(C.position.x, C.position.z) + .4); L.y += up * p.len * .3; C.lookAt(L);
}

/** le vent : une direction de base, des rafales qui tournent. Elles s'entendent et se voient une seconde avant de frapper */
const BASE = Math.atan2(50, 14); // d'où il souffle vers où : du refuge vers toi
const RAFALES = [[1.4, .15], [5.0, .95], [8.6, -.85], [12.0, 1.15], [15.2, -1.1], [18.4, .9], [21.6, -.9], [24.8, 1.1], [28, -1]];
function tempete(g, dt) {
  const R = g.r2, w = g.world, p = g.player; R.vt += dt; const t = R.vt, k = smooth(1.5, 5, t) * (R.fin ? 1 - smooth(0, 5, t - R.fin) : 1); w.storm.k = k * .82; w.mur.visible = !R.fin && t < 6; if (w.mur.visible) { const d = lerp(150, -30, clamp(t / 6)); w.mur.rotation.y = BASE; w.mur.position.set(p.pos.x - Math.sin(BASE) * d, -1, p.pos.z - Math.cos(BASE) * d); w.mur.children.forEach(c => c.material.uniforms.uAl.value = smooth(0, .8, t) * (1 - smooth(4, 5.6, t))); }
  g.R.look.tint.setRGB(1, lerp(1, .90, k), lerp(1, .77, k)); g.scene.environmentIntensity = lerp(world.env, .55, k); R.vent = 0; if (R.fin || R.ph !== 'tempete') return;
  const u = t - 4; let i = -1; for (let n = 0; n < RAFALES.length; n++) if (u >= RAFALES[n][0]) i = n; if (i < 0 || p.scene) return; const [q0, off] = RAFALES[i], q = u - q0, dir = BASE + off; R.dir = dir;
  if (R.nR !== i) { R.nR = i; v.set(p.pos.x - Math.sin(dir) * 14, p.pos.y, p.pos.z - Math.cos(dir) * 14); g.son('wind', v, { size: 1.6, vol: 1.3, pres: 20 }); R.pris = false; R.mauvais = 0; }
  oriente(w, dir, smooth(0, .9, q) * (1 - smooth(2.2, 2.9, q)), dt); if (q < 1.0 || q > 2.3) { return; } // une seconde d'annonce, puis elle frappe
  const e = profil(p.yaw, dir), f = smooth(1.0, 1.25, q) * (1 - smooth(1.95, 2.3, q)), P = smooth(.42, .9, e) * f; R.vent = f; p.pos.x += Math.sin(dir) * P * 7.5 * dt; p.pos.z += Math.cos(dir) * P * 7.5 * dt; R.ch = Math.max(0, R.ch - P * .22 * dt); g.cam.shake = Math.max(g.cam.shake, .25 * f + .5 * P); p.elanV = lerp(1, .35, f);
  if (P > .55 && !R.pris) { R.pris = true; p.c.act?.('hit', .9); g.sfx('hurt', { vol: .5 }); g.kick(.6); R.ratV = (R.ratV || 0) + 1; if (R.ratV === 1) g.ui.say?.('Le vent la prend comme une voile. Mets-lui le nez dedans.', 4.5); }
}

/** le rival. Il se montre, il menace, il bondit. De profil, tu le fais reculer */
function duel(b, dt, g) {
  const R = g.r2, p = g.player, D = R.d; D.t += dt; const a = vers(b.pos, p.pos), d = loin(b.pos, p.pos); let y = a, sp = 0, turn = 3; const va = (n) => { D.e = n; D.t = 0; };
  if (D.e === 'vient') { sp = d > 7 ? 3.2 : 0; if (d <= 7) { va('montre'); g.son('call', b.pos, { size: 1.4 }); } }
  else if (D.e === 'montre') { y = a + D.s * PI / 2; if (D.t > (D.n ? 1.0 : 1.6)) va('menace'); }
  else if (D.e === 'menace') { const feinte = D.n === 1 && !D.f; if (D.t > .25 && !D.cri) { D.cri = true; b.c.act('roar', 1.0); g.son('growl', b.pos, { size: 2.2, vol: 1.3 }); } if (D.t > 1.05) { D.cri = false; if (feinte) { D.f = true; D.s *= -1; va('tourne'); } else { va('bond'); g.son('dash', b.pos, { size: 1.4 }); D.p0 = b.pos.clone(); } } }
  else if (D.e === 'tourne') { const A = Math.atan2(b.pos.x - p.pos.x, b.pos.z - p.pos.z) + D.s * dt * .95, r = lerp(d, 6.6, 1 - Math.exp(-3 * dt)); b.pos.x = p.pos.x + Math.sin(A) * r; b.pos.z = p.pos.z + Math.cos(A) * r; y = A + D.s * PI / 2; sp = -1; if (D.t > 1.5) va('menace'); }
  else if (D.e === 'bond') { sp = 11; const ok = profil(p.yaw, a) > .74; if (d < 3.3 || D.t > .8) { if (ok) { va('recule'); D.n++; b.c.act('hit', .7); g.sfx('beat'); g.kick(.35); g.slowmo(.35, .35); g.fx.burst(v.copy(b.pos).setY(b.pos.y + .2), { n: 26, color: '#b4694a', speed: 2.6, up: 1, size: .4, life: .9, add: false, alpha: .5, growS: 1.6 }); R.bout = Math.min(1, R.bout + .34); } else { va('mord'); b.c.act('bite', .5); g.hurt(.99, b); R.ch = Math.max(.12, R.ch - .16); D.rate = (D.rate || 0) + 1; if (D.rate < 3) g.ui.say?.(D.rate === 1 ? 'De face, tu n’as l’air de rien. De profil, tu es immense.' : 'Tourne-toi. Montre-lui toute ta voile.', 4.5); } } }
  else if (D.e === 'recule' || D.e === 'mord') { sp = -3.4 * smooth(1.1, .2, D.t); if (D.t > 1.25) { if (D.n >= 3) { va('part'); g.son('call', b.pos, { size: .8 }); R.gagne = true; } else { D.s *= -1; va(D.n === 2 ? 'tourne' : 'montre'); } } }
  else if (D.e === 'part') { y = a + PI; sp = 5.2; turn = 4; }
  if (sp >= 0 || D.e !== 'tourne') { b.yaw += clamp(angDiff(b.yaw, y) * 6, -turn, turn) * dt; const q = D.e === 'recule' || D.e === 'mord' ? b.yaw : D.e === 'bond' ? a : b.yaw; b.vel.set(Math.sin(q) * sp, 0, Math.cos(q) * sp); b.pos.addScaledVector(b.vel, dt); } else { b.yaw = y; b.vel.set(Math.sin(y) * 3, 0, Math.cos(y) * 3); }
  b.pos.y = g.world.hAt(b.pos.x, b.pos.z); b.mode = 'ground'; b.dist = d; b.c.heat = damp(b.c.heat ?? .3, D.e === 'montre' ? 1 : D.e === 'recule' ? .1 : .55, 3, dt); if (D.e === 'part' && d > 34) b.dead = true;
}

export default {
  world, regle: true,
  player: { spec: dimetrodon, morph: dimetrodonMorph, res: 112, mode: 'ground', len: [3.4, 3.4], speed: 5, turn: 3.6, acc: 5, hp: 3, reach: .19, mouthZ: .33, mouthY: .16, cam: { dist: 1.95, h: .30, pitch: .24, fov: 54, follow: .7, clear: .4 }, ability: { type: 'geste', jauge: true } },
  spawn: [{ id: 'captorhinus', spec: captorhinus, res: 66, role: 'prey', n: 0, keep: 200, len: [.9, 1.1], speed: 6.4, sense: 0, zone: 'land', turn: 8, acc: 12, think: dormeur, color: '#e8d6a0' },
    { id: 'rival', spec: rival, res: 78, role: 'neutral', n: 0, keep: 300, len: 4.1, speed: 6, edible: false, zone: 'land' },
    { id: 'edaphosaure', spec: edaphosaurus, res: 72, role: 'neutral', n: 0, keep: 300, len: [2.7, 3.1], speed: 2.2, walk: .5, edible: false, zone: 'land', herd: true, herdR: 9, turn: .8, noAim: true }],
  depart() { return { start: DEPART, yaw: -PI / 2 - .12 }; },
  setup(g) {
    const R = g.r2 = { ph: 'froid', t: 0, ch: .04, soleil: .125, a: .3, z: 1, regard: 0, vt: 0, bout: 0, repas: 0, D: this.spawn, oeufs: [], vent: 0 }; g.camFn = cam; g.player.c.heat = 0; g.world.soleil = .125; oriente(g.world, BASE, 0, 1); g.player.elanV = 1;
    const [capt, , eda] = this.spawn; for (const [x, z] of [[24, -9], [22.4, -7.6], [25.6, -10.6], [9, -13], [7.4, -11.8], [10.4, -14.6]]) { const b = g.add(capt, x, z); b.yaw = SOL + PI / 2; } for (const [x, z] of [[-6, 6], [-10, 9], [-3, 11]]) g.add(eda, x, z);
    g.player.c.onStep = (L, q) => { const p = g.player, wet = g.world.hAt(q.x, q.z) < g.world.mare.y; if (p.sp < 1.2 && !wet) return; g.fx.burst(v.copy(q).setY(wet ? g.world.mare.y : q.y + .04), wet ? { n: 5, color: '#c8fff4', speed: 1.1, up: 1.5, grav: 7, size: .07, life: .5, add: false } : { n: 2, color: '#b48a6c', speed: .6, up: .5, size: .20, life: .8, add: false, alpha: .28, growS: 1.8 }); g.sfx(wet ? 'splash' : 'step', { size: .3 }); };
  },
  phase(g, n) { const R = g.r2; R.ph = n; R.t = 0; },
  tick(g, dt, S) {
    const p = g.player, R = g.r2, w = g.world; if (!p || !R || S === 'evolve') return; if (S === 'play' && !g.camFn) g.camFn = cam; const jeu = S === 'play'; if (jeu) R.t += dt;
    // la chaleur : elle entre par le flanc, elle sort par l'effort
    if ((R.tO = (R.tO || 0) - dt) <= 0) { R.tO = .15; R.omb = ombre(w, p.pos.x, p.pos.z, w.soleil); } const couvert = w.storm.k > .3, fl = profil(p.yaw, SOL), soleil = !R.omb && !couvert ? fl * fl : 0, dans = (R.sol = damp(R.sol || 0, soleil, 5, dt)); if (jeu) { R.ch = clamp(R.ch + dt * (dans * (p.sp < 1.4 ? .27 : .07) - (couvert ? .008 : .004) - .030 * clamp(p.sp / 6) ** 2)); if (R.ph === 'rival') R.ch = Math.max(R.ch, .3); }
    p.ab.charge = R.ch; p.c.heat = clamp(R.ch + R.bout * .4); R.bout = damp(R.bout, 0, .5, dt); p.def.speed = R.ph === 'rival' ? 1.3 : R.ph === 'ponte' ? .01 : lerp(1.9, 7.4, smooth(0, .85, R.ch)) * (p.elanV ?? 1) * (R.lourd = damp(R.lourd ?? 1, R.ph === 'calme' ? .42 : R.ph === 'tempete' ? .36 : 1, 2, dt)); p.elanV = damp(p.elanV ?? 1, 1, 6, dt);
    if (jeu && dans > .2 && R.ch < .99 && p.sp < 2) { const n = dans * R.ch; if (Math.random() < dt * (8 + 22 * dans)) { const u = rnd(-.2, .2) * p.len; g.fx.burst(v.set(p.pos.x + Math.sin(p.yaw) * u, p.pos.y + p.len * rnd(.24, .44), p.pos.z + Math.cos(p.yaw) * u), { n: 1, color: '#ff8a34', speed: .25, up: .8, size: .09, life: .8, spread: .15, drag: 1 }); } const q = Math.floor(R.ch * 6); if (q > (R.q ?? 0)) { R.q = q; g.sfx('perle', { vol: .5 }); } }
    w.soleil = damp(w.soleil, { froid: .125, soleil: .2, chasse: .34, rival: .42, calme: .46 }[R.ph] ?? .5, .25, dt); const L = g.R.look, froid = R.ph === 'froid' || R.ph === 'soleil' ? 1 - smooth(.05, .6, R.ch) : 0; R.fr = damp(R.fr ?? 1, froid, 1.5, dt); if (R.vt <= 0) { L.tint.setRGB(lerp(1, .80, R.fr), lerp(1, .92, R.fr), lerp(1, 1.12, R.fr)); L.sat = lerp(world.look.sat, .72, R.fr); }
    if (!jeu) { if (S !== 'dead' && R.vt > 0) tempete(g, dt); return; }
    const P = p.pos, ph = n => this.phase(g, n); if (R.vt > 0) tempete(g, dt);
    if (R.ph === 'froid') { g.growth = .04; if (!R.omb) { ph('soleil'); g.sfx('choir', { vol: .6 }); } else if (R.t > 7 && !R.d1) { R.d1 = true; g.ui.hint?.('Trop froid pour courir. Va au soleil.', 5); } }
    else if (R.ph === 'soleil') { g.growth = Math.max(g.growth, .06 + .12 * R.ch); if (R.t > 2.6 && R.ch < .45 && !R.d2) { R.d2 = true; g.ui.say?.('Arrête-toi, et tourne-lui ta voile.', 4.5); } if (R.ch > .82) { ph('chasse'); g.sfx('beat'); g.fx.ring(v.copy(P).setY(P.y + .15), { r: p.len * 1.2, color: '#ff9a4a', dur: .8, alpha: .45 }); g.ui.montre?.('pouvoir'); g.ui.nomPv?.('Bondir'); g.ui.signes?.('proie', 0, 2); } }
    else if (R.ph === 'chasse') { if (!R.saut && R.t > .8) g.ui.verbe?.('bondir'); if (R.ch < .16 && !R.d3) { R.d3 = true; g.ui.hint?.('Voile froide. Retourne-la vers le soleil.', 4.5); } if (R.repas >= 2) { ph('vient'); g.ui.verbe?.(); g.ui.signes?.(); } }
    else if (R.ph === 'vient') { if (R.t > 2.2 && !R.b) { const a = g.cam.yaw + .15; let x = P.x + Math.sin(a) * 26, z = P.z + Math.cos(a) * 26; const l = Math.hypot(x, z); if (l > 58) { x *= 58 / l; z *= 58 / l; } const b = R.b = g.add(this.spawn[1], x, z); R.d = { e: 'vient', t: 0, n: 0, s: 1 }; b.scene = duel; b.yaw = vers(b.pos, P); g.son('roar', b.pos, { size: 1.6, vol: .8, pres: 30 }); } if (R.b && loin(R.b.pos, P) < 12) { ph('rival'); g.ui.nomPv?.(''); p.def.turn = 4.4; } }
    else if (R.ph === 'rival') { g.cam.yaw += angDiff(g.cam.yaw, vers(P, R.b.pos)) * Math.min(1, dt * 5); g.cam.po = damp(g.cam.po || 0, .16, 4, dt); g.growth = .45 + .07 * R.d.n; if (R.gagne) { ph('calme'); p.def.turn = 3.6; g.sfx('victoire'); g.player.hp = g.player.hpMax; } }
    else if (R.ph === 'calme') { /* cinq secondes sans rien : on souffle, et l'horizon se lève */ g.growth = .68; if (R.t > 2.2 && !R.vu) { R.vu = true; g.ui.say?.('Tu portes des œufs. Il leur faut du sable, et un abri.', 5); g.goal = { pos: { x: w.arche.x, y: 6, z: w.arche.z } }; } if (R.t > 4.8 && !R.leve) { R.leve = true; R.regard = 3.4; R.ry = BASE + PI; g.sfx('thunder', { size: 1 }); } if (R.t > 6) { ph('tempete'); R.vt = .01; R.nR = -1; for (const b of g.beasts) if (b.d.role === 'neutral') b.d.speed = 3.5; } }
    else if (R.ph === 'tempete') { const d = loin(P, w.arche); R.d0 ??= d; g.growth = Math.max(g.growth, .68 + .2 * clamp(1 - d / R.d0)); if (d < 6.5) { ph('abri'); R.fin = R.vt; g.goal = null; g.sfx('choir'); oriente(w, BASE, 0, 1); } }
    else if (R.ph === 'abri') { g.growth = .9; if (R.t > 1.6) { ph('ponte'); g.ui.nomPv?.('Pondre'); g.ui.verbe?.('pondre'); g.ui.signes?.('oeuf', 0, 5); R.nid = v.copy(P).addScaledVector(v2.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)), -p.len * .42).clone(); R.nid.y = w.hAt(R.nid.x, R.nid.z); g.fx.burst(R.nid, { n: 30, color: '#b4694a', speed: 1.6, up: 1.6, grav: 6, size: .16, life: .9, add: false, spread: .8 }); } }
    else if (R.ph === 'ponte') { for (const o of R.oeufs) { o.t += dt; const k = clamp(o.t / .35); o.m.scale.setScalar(k * (1 + .25 * Math.sin(k * PI))); } if (R.oeufs.length >= 5 && !R.sorti && R.oeufs.at(-1).t > 1.1) { R.sorti = true; g.ui.say?.('Toi, tu ne changeras plus. Eux, un peu.', 4.2); } if (R.sorti && (R.tf = (R.tf || 0) + dt) > 3.4) g.growth = 1; else g.growth = .9 + .015 * R.oeufs.length; }
  },
  /** le bouton : bondir quand on est chaud, puis pondre */
  geste(g, p) {
    const R = g.r2; if (R.ph === 'ponte') { if (R.oeufs.length >= 5) return; const i = R.oeufs.length, m = oeuf(), a = i * 2.4, r = i ? .30 : 0; m.position.set(R.nid.x + Math.sin(a) * r, R.nid.y + .14, R.nid.z + Math.cos(a) * r); m.rotation.set(1.2 + .3 * Math.sin(i * 3), a, 0); m.scale.setScalar(.01); g.world.add(m); R.oeufs.push({ m, t: 0 }); g.sfx('ponte'); p.c.act?.('hit', .4); p.ab.cd = .42; g.ui.signes?.('oeuf', i + 1, 5); if (i >= 1) g.ui.verbe?.(); return; }
    if (!['chasse', 'vient', 'calme', 'tempete'].includes(R.ph)) return; if (R.ch < .14) { g.sfx('no'); return; } R.saut = (R.saut || 0) + 1; if (R.saut >= 2) g.ui.verbe?.(); R.ch = Math.max(0, R.ch - .13); p.elanK = 2.15; p.ab.t = .42; p.ab.cd = .75; p.c.act?.('bite', .5); g.sfx('dash', { size: 1.2 }); g.fx.burst(v.copy(p.pos), { n: 12, color: '#b4694a', speed: 1.5, up: .6, size: .3, life: .7, add: false, alpha: .45, growS: 1.4, spread: .8 });
  },
  on: { eat(g, b) { const R = g.r2; if (b.d.id !== 'captorhinus') return; R.repas++; g.growth = .18 + .13 * R.repas; g.ui.signes?.('proie', Math.min(2, R.repas), 2); } },
  cause: (g, by) => by?.d?.id === 'rival' ? 'Le rival t’a pris de face.' : null,
  reprise(g, p) { const R = g.r2; if (R.b && R.ph === 'rival') { R.d = { e: 'tourne', t: 0, n: Math.max(0, R.d.n - 1), s: 1, f: true }; R.ch = .6; const a = vers(p.pos, R.b.pos); R.b.pos.set(p.pos.x + Math.sin(a) * 9, 0, p.pos.z + Math.cos(a) * 9); g.cam.yaw = a; p.yaw = a; } },
  cible: g => g.r2?.ph === 'chasse' ? g.proche(b => b.d.id === 'captorhinus') : null,
  /** la main d'essai (dev/r2/joue.mjs) */
  bot(g) {
    const R = g.r2, p = g.player, P = p.pos, W = g.world, cale = (dir) => { const a = angDiff(p.yaw, dir + PI / 2), b = angDiff(p.yaw, dir - PI / 2); return Math.abs(a) < Math.abs(b) ? dir + PI / 2 : dir - PI / 2; };
    if (R.ph === 'froid') return { yaw: -PI / 2, go: 1 }; if (R.ph === 'soleil' || R.ph === 'chasse' && (R.ch < .3 || R.recharge)) { R.recharge = R.ph === 'chasse' && R.ch < .8; const y = cale(SOL), e = Math.abs(angDiff(p.yaw, y)); return { yaw: y, go: e > .25 ? .3 : 0 }; }
    if (R.ph === 'chasse') { let B = null, d = 1e9; for (const b of g.beasts) if (b.d.id === 'captorhinus' && !b.eaten && b.dist < d) { d = b.dist; B = b; } return B ? { yaw: vers(P, B.pos), go: 1, press: d < 5 && p.ab.cd <= 0 } : { go: 1, yaw: 0 }; }
    if (R.ph === 'vient') return { yaw: g.cam.yaw, go: 0 }; if (R.ph === 'rival') { const a = vers(P, R.b.pos), e = angDiff(p.yaw, cale(a)); return Math.abs(e) > .3 ? { x: angDiff(a, cale(a)) < 0 ? 1 : -1, go: 0 } : { go: 0 }; }
    if (R.ph === 'calme') return { yaw: vers(P, W.arche), go: 1 }; if (R.ph === 'tempete') { const u = R.vt - 4, q = R.nR >= 0 ? u - RAFALES[R.nR][0] : 9; return q > .35 && q < 2.3 ? { yaw: R.dir + PI, go: .4 } : { yaw: vers(P, W.arche), go: 1 }; } return { go: 0, press: R.ph === 'ponte' };
  },
  exit(g) { const w = g.world; if (w?.storm) { w.storm.k = 0; w.mur.visible = w.sable.visible = false; w.soleil = null; } this.player.speed = 5; this.player.turn = 3.6; g.R.look.tint.set('#fff'); g.scene.environmentIntensity = world.env; g.ui.signes?.(); g.ui.verbe?.(); g.goal = null; g.camFn = null; g.r2 = null; }
};
