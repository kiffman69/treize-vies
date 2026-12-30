// Loutre — rivière du Miocène. Toboggan de boue, bonds hors de l'eau, coquillages à la pierre, crocodile à l'affût, chien-ours sur la berge, et une amie qui joue.
import { THREE, std, clamp, lerp, smooth, rng } from '../core/env.js';
import { merge } from '../core/flora.js';
import world from '../worlds/riviere.js'; import loutre from '../creatures/loutre.js';
import { truite, ecrevisse, grenouille, crocodile, chienours, blonde } from '../creatures/riviere.js';

const v = new THREE.Vector3(), rnd = (a, b) => a + (b - a) * Math.random(), dmp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ang = (a, b) => { let d = (b - a) % 6.28319; return d > Math.PI ? d - 6.28319 : d < -Math.PI ? d + 6.28319 : d; };
const wy = 0;

// ——— gerbes d'eau
const gerbe = (g, p, k = 1) => { v.set(p.x, wy + .05, p.z); g.fx.burst(v, { n: 40 * k | 0, color: '#f4fbff', speed: 2.6 * k, up: 4.2 * k, grav: 11, size: .17, life: .95, add: false, spread: .8 * k }); g.fx.burst(v, { n: 16 * k | 0, color: '#e6f6f2', speed: 3.4 * k, up: 1.2, grav: 3, size: .5, life: .8, add: false, alpha: .35, growS: 1.6, spread: 1.2 * k }); g.fx.ring(v, { r: 5.5 * k, color: '#e8fbff', dur: 1.1, alpha: .20 }); g.fx.ring(v, { r: 3 * k, color: '#e8fbff', dur: .8, alpha: .22 }); g.sfx('splash', { size: k }); };
/** le plongeon assomme les poissons autour */
const sonne = (g, p, R = 7) => { let n = 0; for (const b of g.beasts) if (b.d.poisson && Math.hypot(b.pos.x - p.x, b.pos.z - p.z) < R) { b.stun = 2.6; b.c.act?.('hit', .7); n++; } return n; };

// ——— toboggan + vol plané : même code pour toi et pour l'amie
function lance(g, b, S, s0 = 0) { b.tob = { S, s: Math.max(0, s0), v: 4.2 + Math.max(0, b.sp) * .4 }; b.vol = null; if (b === g.player) { g.sfx('dash'); g.stage.nb = (g.stage.nb || 0) + 1; } }
function bond(g, b, vh, vy, yaw = b.yaw) { b.vol = { p: b.pos.clone(), vx: Math.sin(yaw) * vh, vz: Math.cos(yaw) * vh, vy, yaw, t: 0 }; b.tob = null; }
function glisse(g, b, dt) { // renvoie vrai si le corps est pris en charge
  const w = g.world; let on = false;
  if (b.tob) { on = true; const q = b.tob, S = q.S; q.v = Math.min(15.5, q.v + dt * 10.5); q.s += q.v * dt / S.L; const u = clamp(q.s), x = S.x0 + S.dx * u * S.L, z = S.z0 + S.dz * u * S.L, y = w.hAt(x, z) + .02, y2 = w.hAt(x + S.dx * .8, z + S.dz * .8); b.pos.set(x, y, z); b.yaw = S.yaw; b.sp = q.v; b.vel.set(S.dx * q.v, 0, S.dz * q.v); q.pi = dmp(q.pi ?? 0, -Math.atan2(y2 - y, .8), 9, dt); b.obj.rotation.set(q.pi, S.yaw, Math.sin(g.t * 7) * .09, 'YXZ'); if (Math.random() < .8) g.fx.burst(b.pos, { n: 3, color: '#5a3d22', speed: 2.2, up: 1.8, grav: 9, size: .13, life: .55, add: false, spread: .5 }); if (q.s >= 1) bond(g, b, q.v * .95, 5.4); }
  else if (b.vol) { on = true; const q = b.vol; q.t += dt; q.vy -= 13.5 * dt; q.p.x += q.vx * dt; q.p.z += q.vz * dt; q.p.y += q.vy * dt; const h = w.hAt(q.p.x, q.p.z); b.pos.copy(q.p); b.yaw = q.yaw; b.sp = Math.hypot(q.vx, q.vz); b.obj.rotation.set(-Math.atan2(q.vy, b.sp) * .9, q.yaw, 0, 'YXZ'); if (q.p.y < wy - b.len * .25 && q.vy < 0 || q.p.y < h) { const k = clamp(q.t * 1.05, .35, 1.25); b.vol = null; b.vy = q.vy * .45; b.pos.y = Math.max(q.p.y, h); if (h < wy) { gerbe(g, b.pos, k); if (b === g.player) { g.kick(.35 * k); if (q.t > .7) sonne(g, b.pos, 8); } else sonne(g, b.pos, 6); } } }
  b.c.glisse = dmp(b.c.glisse || 0, b.tob ? 1 : 0, 12, dt); return on;
}
/** toboggan sous les pattes ? */
const entree = (g, b) => { for (const S of g.world.slides) { const a = b.pos.x - S.x0, c = b.pos.z - S.z0, s = (a * S.dx + c * S.dz) / S.L, u = a * S.dz - c * S.dx; if (s > -.04 && s < .72 && Math.abs(u) < 1.25 && Math.cos(ang(b.yaw, S.yaw)) > .25) return [S, s]; } return null; };

// ——— profondeur de nage : on plonge vers la proie, on remonte respirer quand il n'y a rien
function swimAt(g, p, y, dt) {
  const f = g.nearFood, h = g.world.hAt(p.pos.x, p.pos.z), th = g.danger, D = p.len; p.plonge = p.plonge || 0;
  if (f && f.dist < 13 && f.pos.y < wy - .55) p.plonge = 1.6; else p.plonge -= dt;
  if (th && th.d.croco && th.dist < 9) return Math.max(h + D * .25, wy - 2.6); // passe sous le crocodile
  const m = g.near(b => b.d.crack && !b.eaten && !b.open, D * .5 + 2.2); if (m) { p.plonge = 1.2; return m.pos.y - D * .10; } // descend jusqu'au coquillage
  if (p.plonge > 0) { const k = f ? smooth(14, 5, f.dist) : 0; return lerp(Math.max(h + D * .45, wy - 1.9), f ? f.pos.y - D * .12 : -1.9, k); }
  return wy - D * .135;
}

// ——— moule d'eau douce : deux valves striées
let GEO; const geo = () => { if (GEO) return GEO; const col = (g, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color(); for (let i = 0; i < p.count; i++) { k.set(f(p.getX(i), p.getY(i), p.getZ(i))); c.set([k.r, k.g, k.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  const valve = () => { const a = new THREE.SphereGeometry(1, 22, 9, 0, 6.2832, 0, 1.45), p = a.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), t = Math.atan2(z, x); const k = 1 + .18 * Math.cos(t) - .10 * Math.cos(2 * t); p.setXYZ(i, x * .42 * k, p.getY(i) * .17 * (1 + .05 * Math.sin(r * 34)), z * .25 * k); } a.computeVertexNormals(); return a; };
  const ext = col(valve(), (x, y) => { const s = Math.sin(y * 130) * .5 + .5; return new THREE.Color('#2f2a18').lerp(new THREE.Color('#7a6a35'), s * .7); }), int = valve(); { const ix = int.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } const n = int.attributes.normal.array; for (let i = 0; i < n.length; i++) n[i] *= -1; int.scale(.95, .85, .95); col(int, (x, y, z) => new THREE.Color('#f3ece6').lerp(new THREE.Color('#d9b8d6'), .5 + .5 * Math.sin(x * 14 + z * 9))); }
  const chair = col(new THREE.SphereGeometry(1, 12, 8).scale(.24, .07, .14), () => '#f2a066'); GEO = { v: merge([ext, int]), c: chair }; GEO.v.userData.keep = GEO.c.userData.keep = true; return GEO; };
let MM; const mats = () => MM ??= [std({ vertexColors: true, roughness: .35 }, { key: 'moule' }), std({ vertexColors: true, roughness: .3, emissive: '#7a3a12', emissiveIntensity: .5 }, { key: 'moulec' })];
const moule = () => { const G = geo(), [m, mc] = mats(), o = new THREE.Group(), i = new THREE.Group(), a = new THREE.Mesh(G.v, m), b = new THREE.Mesh(G.v, m), c = new THREE.Mesh(G.c, mc); b.rotation.x = Math.PI; a.castShadow = true; c.visible = false; i.add(a, b, c); i.rotation.set(.25, rnd(0, 6), .5); i.scale.setScalar(1.25); o.add(i); o.userData = { a, b, c, i }; return o; };

// ——— comportements
const jet = (g, b, k = 1) => { b.push = new THREE.Vector3(-Math.sin(b.yaw), 0, -Math.cos(b.yaw)).multiplyScalar(9 * k); b.c.recul = 1; g.fx.burst(b.pos, { n: 12, color: '#b9a982', speed: 1.2, up: .8, size: .25, life: 1, add: false, alpha: .5, growS: 1.4 }); };
const thinkEcrevisse = (b, dt, g) => { const P = g.player, near = b.dist < 5.5, face = Math.abs(ang(b.yaw, Math.atan2(P.pos.x - b.pos.x, P.pos.z - b.pos.z))) < .85; b.c.alerte = dmp(b.c.alerte || 0, near ? 1 : 0, 6, dt); b.ty = g.world.hAt(b.pos.x, b.pos.z) + .02; b.face = face; b.jt = (b.jt || 0) - dt; b.pt = (b.pt || 0) - dt; // pt : pince ; après avoir pincé, elle est prenable un instant
  if (b.stun > 0) return; if (near) { const to = Math.atan2(P.pos.x - b.pos.x, P.pos.z - b.pos.z); b.force = { yaw: to, sp: .02 }; if (face && b.pt <= 0 && P.ab.t <= 0 && g.state === 'play' && b.dist < P.len * .62 + .5) { b.pt = 3.2; b.jt = 1.2; P.slow = .7; P.push = new THREE.Vector3(P.pos.x - b.pos.x, 0, P.pos.z - b.pos.z).normalize().multiplyScalar(6); P.c.act?.('hit', .5); g.sfx('bite', { size: .4 }); g.kick(.25); if (!g.stage.pince) { g.stage.pince = 1; g.ui.hint?.('Elle pince de face. Prends-la de côté, ou en vrille.'); } jet(g, b, .6); } else if (b.dist < 2.5 && b.jt <= 0) { b.jt = rnd(1.5, 2.3); jet(g, b); } } else b.force = null; };
const thinkGrenouille = (b, dt, g) => { // assise sur un nénuphar, saute à l'eau, nage, se rassoit ailleurs
  const w = g.world, P = g.player; if (!b.init) { b.init = 1; b.place0 = b.place; b.place = (d, o) => { if (b.pad) { b.mode = 'ground'; b.vel.set(0, 0, 0); b.pos.set(b.pad.x, b.pad.y + .02 + .02 * Math.sin(g.t * 1.3 + b.pad.x * 2), b.pad.z); b.obj.rotation.set(0, b.yaw, 0, 'YXZ'); } else if (b.sa) { const q = b.sa; q.t += d; q.p.addScaledVector(q.v, d); q.v.y -= 12 * d; b.pos.copy(q.p); b.c.saut = 1; b.obj.rotation.set(-q.v.y * .12, b.yaw, 0, 'YXZ'); if (b.pos.y < -.05) { b.sa = null; b.c.saut = 0; b.mode = 'swim'; b.vy = -2; gerbe(g, b.pos, .4); } } else b.place0(d, o); }; b.ground = (x, z) => b.pad ? b.pad.y : w.hAt(x, z); const f = w.pads.filter(p => !p.pris).sort((p, q) => Math.hypot(p.x - b.pos.x, p.z - b.pos.z) - Math.hypot(q.x - b.pos.x, q.z - b.pos.z))[0]; if (f) { b.pad = f; f.pris = b; } }
  if (b.pad) { b.force = { yaw: b.yaw, sp: 0 }; b.state = 'wander'; if (Math.random() < dt * .15) b.c.act?.('eat', .4); if (b.dist < 4.6 * (P.ab.t > 0 ? 1.3 : 1) && Math.random() < dt * 5) { const a = Math.atan2(b.pos.x - P.pos.x, b.pos.z - P.pos.z) + rnd(-.7, .7); b.yaw = b.want = a; b.sa = { t: 0, p: b.pos.clone(), v: new THREE.Vector3(Math.sin(a) * 4.6, 4.2, Math.cos(a) * 4.6) }; b.pad.pris = null; b.pad = null; b.eau = 0; b.force = null; g.sfx('fruit'); } }
  else if (!b.sa) { b.eau += dt; b.ty = Math.max(w.hAt(b.pos.x, b.pos.z) + .2, wy - .9); } };
const thinkCroco = (b, dt, g) => { // affût : seuls les yeux dépassent ; puis un bond court, puis il s'épuise
  const P = g.player; if (b.state === 'chase') { b.c.affut = 0; b.lt = (b.lt || 0) + dt; if (!b.cri) { b.cri = 1; b.c.act?.('roar', 1.1); gerbe(g, b.pos, .7); if (!g.stage.vuC) { g.stage.vuC = 1; g.ui.hint?.('Crocodile ! Vrille, ou grimpe sur la berge.'); } } b.force = b.lt < .5 ? { yaw: Math.atan2(P.pos.x - b.pos.x, P.pos.z - b.pos.z), sp: 1.2 } : b.lt < 1.7 ? { sp: b.d.speed } : { sp: b.d.speed * .5 }; if (b.lt > 2.6) b.stam = -9; if (b.lt > .5 && Math.random() < .4) g.fx.burst(v.set(b.pos.x, Math.min(b.pos.y + .4, 0), b.pos.z), { n: 2, color: '#f2fbff', speed: 1.4, up: 1, grav: 5, size: .2, life: .6, add: false, spread: 1.2 }); }
  else { b.lt = 0; b.cri = 0; const lent = b.cd > 0 && !(b.fear > 0); b.ty = wy - b.len * .128; b.c.affut = b.pos.y > wy - b.len * .2 ? 1 : 0; b.force = b.fear > 0 ? null : { sp: lent ? 1.6 : b.dist < 30 ? .35 : .9 }; if (!lent && b.dist < 26) b.force.yaw = b.yaw + clamp(ang(b.yaw, Math.atan2(P.pos.x - b.pos.x, P.pos.z - b.pos.z)), -1, 1) * .5; } };
const thinkAmie = (b, dt, g) => { // tourne autour de toi, vrille et saute quand tu le fais
  const P = g.player, w = g.world, h = w.hAt(b.pos.x, b.pos.z), eau = -h > b.len * (b.mode === 'swim' ? .13 : .19); if (!b.place0) { b.place0 = b.place; b.place = (d, o) => { if (!b.tob && !b.vol) b.place0(d, o); }; } if (!b.tob && !b.vol) b.mode = eau ? 'swim' : 'ground'; if (glisse(g, b, dt)) { b.force = { yaw: b.yaw, sp: b.sp }; return; }
  const a = g.t * 1.5 + b.phase, R = 2.6 + Math.sin(g.t * .6) * 1.1, tx = P.pos.x + Math.cos(a) * R, tz = P.pos.z + Math.sin(a) * R, d = Math.hypot(tx - b.pos.x, tz - b.pos.z); b.force = { yaw: Math.atan2(tx - b.pos.x, tz - b.pos.z), sp: clamp(d * 2.4, 2.5, b.mode === 'swim' ? 12 : 6) }; b.ty = P.mode === 'swim' ? Math.min(P.pos.y + Math.sin(g.t * 1.7 + 1) * .7, wy - b.len * .14) : wy - b.len * .14; b.c.surf = b.mode === 'swim' && b.pos.y > wy - b.len * .24 ? 1 : 0;
  b.jeu = (b.jeu ?? 3) - dt; if (P.ab.t > 0 && b.jeu < 2.4 || b.jeu <= 0) { b.jeu = rnd(3.5, 6); b.c.act?.('spin', .7); if (b.mode === 'swim' && h < -1.6 && b.pos.y > wy - 1) bond(g, b, 6.5, 5); else g.fx.burst(b.pos, { n: 14, color: '#eafff2', speed: .8, up: .7, size: .1, life: 1, spread: .6 }); } };

/** scène courte : l'amie dévale le toboggan le plus proche devant toi */
function duo(g) {
  const P = g.player, S = [...g.world.slides].sort((a, b) => Math.hypot(a.x1 - P.pos.x, a.z1 - P.pos.z) - Math.hypot(b.x1 - P.pos.x, b.z1 - P.pos.z))[0]; let A = g.beasts.find(b => b.d.amie); if (!A) return; A.pos.set(S.x0, g.world.hAt(S.x0, S.z0), S.z0); A.yaw = S.yaw; lance(g, A, S); A.tob.v = 5.5; const side = Math.sign((P.pos.x - S.x1) * S.dz - (P.pos.z - S.z1) * S.dx) || 1; let t = 0; P.inv = 0; g.state = 'cine'; g.sfx('call'); g.ui.say?.('Une autre loutre. Elle ne chasse pas. Elle joue.', 4);
  const cx = S.x1 + S.dx * 5 + S.dz * side * 3.6, cz = S.z1 + S.dz * 5 - S.dx * side * 3.6, L = new THREE.Vector3(S.x0, 6, S.z0); g.camFocus = A.pos; const end = () => { if (g.state !== 'cine') return; g.camFn = null; g.camFocus = null; g.cam.init = false; g.state = 'play'; A.jeu = .5; g.stage.rdv = 9; g.ui.hint?.('Grimpe sur la berge et descends le toboggan de boue. Le plongeon assomme les poissons.'); };
  g.camFn = (C, dt) => { t += dt; L.x = dmp(L.x, A.pos.x, 9, dt); L.y = dmp(L.y, A.pos.y + .3, 9, dt); L.z = dmp(L.z, A.pos.z, 9, dt); C.position.set(cx, Math.max(1.15, g.world.hAt(cx, cz) + .8), cz); C.fov = lerp(34, 56, smooth(.3, 1.9, t)); C.near = .08; C.updateProjectionMatrix(); C.lookAt(L); if (t > 2.75) end(); };
}

export default {
  world,
  player: { spec: loutre, res: 100, shells: 8, mode: 'amphib', len: [1.35, 1.95], speed: 7.4, waterK: 1, landK: .62, turn: 4.4, acc: 5, hp: 3, reach: .26, mouthZ: .42, mouthY: .18, stealth: .8, swimAt, clear: .10, cam: { dist: 2.35, h: .24, pitch: .30, fov: 56, clear: .5, follow: 1 }, ability: { type: 'otter', dur: .6, cd: 1.5, mul: 2.1, color: '#eafff6' } },
  protos: [{ spec: blonde, res: 66 }],
  spawn: [
    { id: 'truite', spec: truite, res: 54, role: 'prey', mode: 'swim', n: 5, len: [.75, 1.05], speed: 7.8, walk: 1.5, sense: 5.8, stamina: 1.6, zig: 1.5, turn: 7, acc: 8, value: 8.5, minDepth: 1.5, zone: 'water', near: 9, far: 32, respawn: 15, band: 1.0, poisson: true, color: '#ffe6a0' },
    { id: 'ecrevisse', spec: ecrevisse, res: 54, role: 'prey', n: 3, len: [.6, .75], speed: 1.2, walk: .5, sense: .1, value: 7.5, zone: 'water', minDepth: 1, floor: true, near: 8, far: 30, respawn: 14, color: '#ff9a5a', think: thinkEcrevisse, edible: (g, b) => !(b.face && b.c.alerte > .5) || b.pt > 0 && b.pt < 2.7 || g.player.ab.t > 0 || b.stun > 0 },
    { id: 'grenouille', spec: grenouille, res: 38, role: 'prey', n: 4, len: [.48, .6], speed: 4.6, walk: .6, sense: 3.4, stamina: 1.2, zig: 1.2, turn: 6, value: 7, zone: 'water', minDepth: .8, near: 8, far: 36, respawn: 16, color: '#c8f07a', think: thinkGrenouille },
    { id: 'moule', role: 'item', make: moule, r: .42, n: 5, value: 13, zone: 'water', minDepth: 1.1, crack: 3, near: 7, far: 30, respawn: 14, lift: .12, color: '#ffc890', at: (x, z, g) => { const h = g.world.hAt(x, z); return h < -1.1 && h > -3.6; }, onOpen: (b, g) => { b.ouv = .01; b.obj.userData.c.visible = true; g.sfx('fruit'); g.fx.burst(b.pos, { n: 18, color: '#ffd9b0', speed: 1.3, size: .1, life: .8 }); }, tick: (b, dt, g) => { const u = b.obj.userData; if (b.ouv) { b.ouv = Math.min(1, b.ouv + dt * 5); u.a.rotation.z = .75 * b.ouv; u.a.position.x = -.05 * b.ouv; } else if (b.hp < b.lhp) { b.secou = .22; } b.lhp = b.hp; if (b.dist < 20 && Math.random() < dt * (b.ouv ? 6 : 2.2)) g.fx.burst(b.pos, { n: 1, color: b.ouv ? '#ffe0b8' : '#f2fff8', speed: .12, up: 1.1, size: .13, life: 1.6, alpha: .9 }); b.secou = Math.max(0, (b.secou || 0) - dt); u.i.position.x = Math.sin(g.t * 60) * b.secou * .3; if (b.dist < 2.4 && !b.ouv && !g.stage.dit) { g.stage.dit = 1; g.ui.hint?.('Coquillage : appuie plusieurs fois, tu le casses avec une pierre.'); } } },
    { id: 'croco', spec: crocodile, res: 80, role: 'predator', mode: 'swim', n: 1, len: [4.3, 4.9], speed: 10.5, walk: .5, sense: 8.5, stamina: 2.6, turn: 2.6, acc: 7, dmg: 1, from: .16, zone: 'water', minDepth: 1.1, near: 24, respawn: 26, croco: true, think: thinkCroco, noAim: true },
    { id: 'croco2', spec: crocodile, res: 80, role: 'predator', mode: 'swim', n: 1, len: [4.6, 5.3], speed: 11, walk: .5, sense: 9.5, stamina: 2.6, turn: 2.6, acc: 7, dmg: 1, from: .62, zone: 'water', minDepth: 1.1, near: 26, respawn: 28, croco: true, think: thinkCroco },
    { id: 'ours', spec: chienours, res: 62, shells: 6, role: 'predator', n: 1, len: [3.7, 4.1], speed: 6.6, walk: 1.5, sense: 11, stamina: 6, turn: 2.4, dmg: 1, from: .08, zone: 'land', near: 20, respawn: 26, keep: 80, at: (x, z, g) => g.world.dR(x, z) < 13 },
    { id: 'amie', spec: blonde, res: 66, shells: 7, role: 'ally', n: 1, len: 1.5, speed: 10, turn: 6, acc: 7, from: .30, zone: 'any', mode: 'swim', amie: true, near: 10, respawn: 12, think: thinkAmie, at: (x, z, g) => g.world.hAt(x, z) < -1.2 }
  ],
  setup(g) { // tout commence en haut du toboggan
    const w = g.world, S = w.slides[0]; Object.assign(this, { nb: 0, pince: 0, dit: 0, vuC: 0, rdv: 0, duoF: 0, depart: 1, tc: 0 }); w.pads.forEach(p => p.pris = null); const D = this.spawn[0], x = S.x1 + S.dx * 12, z = S.z1 + S.dz * 12; for (let i = 0; i < 3; i++) g.add(D, x + Math.cos(i * 2.1) * 2.4, z + Math.sin(i * 2.1) * 2.4, -1.2);
  },
  tick(g, dt, st) {
    const p = g.player, w = g.world, c = p.def.cam; if (!p) return; this.tc += dt;
    if (st === 'play' && this.depart) { this.depart = 0; p.pos.set(w.start[0], w.hAt(...w.start), w.start[1]); lance(g, p, w.slides[0]); }
    if (st === 'play' && !p.tob && !p.vol && p.mode === 'ground') { const e = entree(g, p); if (e) { lance(g, p, ...e); if (this.nb === 2) g.ui.hint?.('Voilà. Ça ne sert à rien. C’est le principe.'); } }
    for (const b of [p, ...g.beasts]) if (b.c?.fur) b.c.fur.userData.noReflect = true; // les couches de poils ne se voient pas dans le reflet
    // bond de dauphin : vrille en surface, sans proie sous le museau
    if (st === 'play' && p.ab.t > 0 && !p.ab.vu && p.mode === 'swim' && !p.vol && p.pos.y > wy - p.len * .42 && p.sp > 7 && !(g.nearFood && g.nearFood.dist < 5) && w.hAt(p.pos.x + Math.sin(p.yaw) * 7, p.pos.z + Math.cos(p.yaw) * 7) < -1) { p.ab.vu = 1; gerbe(g, p.pos, .5); bond(g, p, Math.min(p.sp, 11), 5.6); } if (p.ab.t <= 0) p.ab.vu = 0;
    p.c.surf = p.mode === 'swim' && !p.vol && p.pos.y > wy - p.len * .24 ? 1 : 0; const pris = glisse(g, p, dt); if (pris && p.vol && p.vol.t < dt * 2) p.c.act?.('spin', .9);
    // sillage : bulles sous l'eau, écume en surface
    if (p.mode === 'swim' && !pris && p.sp > 2) { this.bu = (this.bu || 0) + dt * (p.ab.t > 0 ? 70 : p.sp * 2.4); while (this.bu > 1) { this.bu--; v.set(p.pos.x - Math.sin(p.yaw) * p.len * .35 + rnd(-.2, .2), p.pos.y + p.len * .16 + rnd(-.12, .12), p.pos.z - Math.cos(p.yaw) * p.len * .35 + rnd(-.2, .2)); if (v.y > wy - .12) g.fx.burst(v.setY(.03), { n: 1, color: '#f4fffb', speed: .5, size: .22, life: .8, add: false, alpha: .5, growS: 1 }); else g.fx.burst(v, { n: 1, color: '#eafff4', speed: .25, up: .9, size: .07, life: 1, alpha: .8 }); } }
    // caméra plus rasante sous l'eau, plus ample en glissade
    const u = g.cam.under ? 1 : 0; c.pitch = dmp(c.pitch, p.tob ? .20 : u ? .13 : .30, 3, dt); c.dist = dmp(c.dist, p.tob || p.vol && p.vol.t > .25 ? 2.6 : u ? 2.2 : 2.4, 3, dt); c.fov = dmp(c.fov, p.tob || p.vol ? 68 : u ? 60 : 56, 4, dt);
    g.R.look.wave = dmp(g.R.look.wave, u ? .5 : 0, 5, dt);
    if (st === 'play' && !this.duoF && g.growth > .42 && !p.tob && !p.vol && !g.danger) { this.duoF = 1; if (g.beasts.some(b => b.d.amie)) duo(g); else this.duoF = 0; }
  },
  on: { mort(g) { const s = g.stage; g.player.tob = g.player.vol = null; s.depart = 1; }, plein(g) { const p = g.player; p.tob = p.vol = null; } },
  exit(g) { g.camFn = null; g.camFocus = null; const c = g.stages[g.i]?.player?.cam; if (c) Object.assign(c, { dist: 2.35, pitch: .30, fov: 56 }); }
};
