// Vie 10 : Ekembo, −18 Ma, île de Rusinga. Le sol est aux chasseurs, les branches sont à toi : bondir de branche en branche, manger, grandir, puis chasser à ton tour.
import * as THREE from '../../vendor/three.module.js';
import world from '../worlds/rusinga.js'; import { ekembo, calumma, paraphiomys, chevrotain, kichechia, anasinopa } from '../creatures/ekembo.js'; import { scarabee } from '../creatures/cendres.js';
import { std } from '../core/shade.js'; import { merge } from '../core/flora.js'; import { ABIL } from '../core/game.js'; import { clamp, lerp, damp, smooth, angDiff } from '../core/noise.js'; import { garnir, degager, viande } from './terre.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v = V(), S = {}, S2 = {}, rnd = (a, b) => a + (b - a) * Math.random();

// ————— fruits : drupes groupées sur le bois de la branche, comme chez beaucoup d'arbres des forêts africaines
const teint = (g, h, d = .12) => { const c = new THREE.Color(h), p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = 1 - d + d * 2 * (p.getY(i) * 3 + .5); a.set([c.r * k, c.g * k, c.b * k], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const grappe = (n, r, R, cs) => { const L = []; for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + .3) / n) * R, g = new THREE.SphereGeometry(r * (.85 + .3 * ((i * 7) % 5) / 5), 12, 9); g.scale(1, 1.12, 1); teint(g, cs[i % cs.length]); g.translate(Math.cos(a) * q, r * .8 + (i % 3) * r * .5 * (1 - q / R), Math.sin(a) * q); L.push(g); const t = new THREE.CylinderGeometry(r * .10, r * .16, r * .8, 5); teint(t, '#4c3b22'); t.translate(Math.cos(a) * q, r * 2.1 + (i % 3) * r * .5 * (1 - q / R), Math.sin(a) * q); L.push(t); } for (let i = 0; i < 3; i++) { const l = new THREE.SphereGeometry(r * 1.5, 8, 5); l.scale(.42, .06, 1); l.translate(0, 0, r * 1.3); l.rotateX(-.4); l.rotateY(i * 2.1); teint(l, '#5d7a30'); L.push(l); } const g = merge(L); g.userData.keep = true; return g; };
let mF; const gF = {}, fruit = (k, ...a) => () => { mF ??= std({ vertexColors: true, roughness: .36 }, { key: 'fruitek', fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*.10;' }); const m = new THREE.Mesh(gF[k] ??= grappe(...a), mF); m.castShadow = true; m.rotation.y = rnd(0, 6); return m; };
const petit = fruit('p', 5, .095, .17, ['#d8581c', '#c63d18', '#e07a26']), gros = fruit('g', 5, .20, .30, ['#7a2148', '#8f2a4c', '#63204a']);

// ————— tenir sur une branche
/** branche libre la plus proche ; f filtre sur la voie */
const voieLibre = (g, x, z, f, dMin = 0) => { const pr = new Set(g.beasts.map(b => b.voie)); let B = null, bd = 1e9; for (const q of g.world.voies) { if (!f(q) || pr.has(q)) continue; const m = q.pts[8], d = Math.hypot(m[0] - x, m[2] - z) + Math.random() * 5; if (Math.hypot(m[0] - g.player.pos.x, m[2] - g.player.pos.z) < dMin) continue; if (d < bd) { bd = d; B = q; } } return B; };
const perche = (f, u = [.45, .85]) => (b, g) => { if (b.d.sol) return; const q = voieLibre(g, b.pos.x, b.pos.z, f, g.t < g.t0 + 1 ? 0 : 9); if (!q) { b.dead = true; return; } b.voie = q; const p = g.world.point(q, rnd(...u)); b.pos.set(p.x, p.y + .02, p.z); b.y0 = b.pos.y; };
/** bête posée sur une branche : elle s'y promène */
const surBranche = (f, sp) => (b, dt, g) => { if (!b.voie) { b.voie = voieLibre(g, b.pos.x, b.pos.z, f, g.t < g.t0 + 1 ? 3 : 10); if (!b.voie) { b.dead = true; return; } b.u = rnd(.35, .8); b.sens = Math.random() < .5 ? 1 : -1; const w = g.world; b.ground = (x, z) => w.surVoie(b.voie, x, z, S2).y; b.place = function (d) { const fuit = this.state === 'flee' && this.role === 'prey', q = this.voie; if (this.arr > 0) this.arr -= d; else if (Math.random() < d * .25) this.arr = rnd(1.5, 4); const s = this.arr > 0 && !fuit ? 0 : sp * (fuit ? 2.4 : 1); this.u += this.sens * s * d / q.L; if (this.u > .92 || this.u < .24) { this.sens *= -1; this.u = clamp(this.u, .24, .92); } const p = w.point(q, this.u), y = p.yaw + (this.sens < 0 ? Math.PI : 0); this.yaw += clamp(angDiff(this.yaw, y), -4 * d, 4 * d); this.pos.set(p.x, p.y, p.z); this.sp = s; this.vel.set(Math.sin(y) * s, 0, Math.cos(y) * s); this.obj.rotation.set(0, this.yaw, 0, 'YXZ'); }; const p = w.point(b.voie, b.u); b.pos.set(p.x, p.y, p.z); b.yaw = p.yaw; b.c.legs.forEach(l => l.init = false); } };

/** pouvoir : bondir vers la meilleure branche devant soi ; sinon, bond au sol sur une proie */
const portee = p => 5.2 + p.len * 1.5;
function cible(g, p) {
  const w = g.world, y0 = p.pos.y, dir = g.input.vue || !p.sp ? g.cam.yaw : p.wantYaw ?? p.yaw, R = portee(p), haut = 3.0 + p.len * .9; let B = null, bs = 1e9; const vivres = g.beasts.filter(b => b.pos.y > w.hAt(b.pos.x, b.pos.z) + 1.5 && b.dist < R + 1.5 && g.edible(b));
  for (const q of w.voies) { if (q === p.voie) continue; const m = q.pts[7]; if (Math.abs(m[0] - p.pos.x) > R + 5 || Math.abs(m[2] - p.pos.z) > R + 5) continue; for (let k = 3; k < 14; k++) { const a = q.pts[k], dx = a[0] - p.pos.x, dz = a[2] - p.pos.z, d = Math.hypot(dx, dz), h = a[1] - y0; if (d > R || d < .8 || h > haut || h < -4) continue; const an = Math.abs(angDiff(dir, Math.atan2(dx, dz))); if (an > 1.15) continue; let s = d * (1 + an * 1.5) + Math.abs(h - 1) * .35; let but = a; for (const f of vivres) if (f.voie === q && Math.hypot(f.pos.x - a[0], f.pos.z - a[2]) < .8) { s *= .3; but = [f.pos.x, f.pos.y, f.pos.z]; } if (s < bs) { bs = s; B = { q, k, a: but }; } } }
  return B;
}
ABIL.branche = {
  start(g, p, A) {
    const T = cible(g, p), sol = p.voie || p.vol ? null : g.near(b => b.role === 'prey' && g.edible(b) && b.pos.y < p.pos.y + 1.2 && Math.abs(angDiff(p.yaw, Math.atan2(b.pos.x - p.pos.x, b.pos.z - p.pos.z))) < .8, 4.2 + p.len); p.ab.cd = g.cd(A.cd ?? .5); g.sfx('dash', { size: .5 });
    const saut = (x, y, z, q) => { const d = Math.hypot(x - p.pos.x, z - p.pos.z), D = clamp(.26 + d * .052 + Math.max(0, y - p.pos.y) * .05, .3, .85); p.vol = { t: 0, D, a: p.pos.clone(), b: V(x, y, z), q, h: .55 + d * .10 + Math.max(0, p.pos.y - y) * .12 }; p.voie = null; p.bonds = (p.bonds || 0) + 1; g.fx.burst(p.pos, { n: 7, color: '#8fa24c', speed: 1.4, up: .7, grav: 4, size: .10, life: .8, add: false }); };
    if (sol && (!T || sol.dist < 4.2)) { const f = Math.max(0, sol.dist - p.len * .25), a = Math.atan2(sol.pos.x - p.pos.x + (sol.vel?.x || 0) * .3, sol.pos.z - p.pos.z + (sol.vel?.z || 0) * .3), x = p.pos.x + Math.sin(a) * f, z = p.pos.z + Math.cos(a) * f; saut(x, g.world.hAt(x, z), z, null); }
    else if (T) saut(T.a[0], T.a[1], T.a[2], T.q);
    else { const a = p.sp > .4 ? p.wantYaw ?? p.yaw : g.cam.yaw, f = 3 + p.len, x = p.pos.x + Math.sin(a) * f, z = p.pos.z + Math.cos(a) * f; saut(x, g.world.hAt(x, z), z, null); }
  }
};
/** remplace la pose au sol du joueur : vol, marche sur la branche, chute */
function brancher(g, p) {
  const w = g.world, base = p.place.bind(p), sol = p.ground; p.voie = null; p.vol = null;
  p.place = function (dt, o) {
    const q = this.pos; this.c.saut = this.vol && this.vol.t / this.vol.D < .72 ? 1 : 0;
    if (this.vol) { const f = this.vol; f.t += dt; const k = Math.min(1, f.t / f.D), dx = f.b.x - f.a.x, dz = f.b.z - f.a.z, y = Math.atan2(dx, dz); q.set(lerp(f.a.x, f.b.x, k), lerp(f.a.y, f.b.y, k) + 4 * f.h * k * (1 - k), lerp(f.a.z, f.b.z, k)); q.y = Math.max(q.y, w.hAt(q.x, q.z)); this.yaw += angDiff(this.yaw, y) * Math.min(1, dt * 12); const vy = (f.b.y - f.a.y + 4 * f.h * (1 - 2 * k)) / f.D, vh = Math.hypot(dx, dz) / f.D; this.vel.set(dx / f.D, 0, dz / f.D); this.pitch = damp(this.pitch, -clamp(Math.atan2(vy, vh + 1) * .6, -.5, .55), 10, dt); this.obj.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); this.hidden = q.y > w.hAt(q.x, q.z) + 1.6;
      if (k >= 1) { this.vol = null; this.voie = f.q; this.c.legs.forEach(l => l.init = false); this.sp = Math.min(this.sp, 1.5); g.sfx('step'); if (f.q) { this.tV = 0; if (!g.vuB) { g.vuB = 1; g.ui.hint?.('Là-haut, rien ne t’attrape. Bondis encore pour changer de branche.'); } } else { const p2 = q.clone(); w.collide(p2, this.len * .16); q.x = p2.x; q.z = p2.z; } } return; }
    if (this.voie) { this.tV = (this.tV || 0) + dt; const s = w.surVoie(this.voie, q.x, q.z, S), al = Math.cos(this.wantYaw ?? this.yaw) * s.tz + Math.sin(this.wantYaw ?? this.yaw) * s.tx, m = Math.hypot(g.input.dir.x, g.input.dir.y), sg = al >= 0 ? 1 : -1; this.travers = m > .3 && Math.abs(al) < .5 ? (this.travers || 0) + dt : 0; const v_ = m > .05 && Math.abs(al) > .3 ? this.maxSp * .62 * Math.min(1, m) * sg : 0; this.vb = damp(this.vb || 0, v_, 7, dt);
      const nx = s.x + s.tx * this.vb * dt, nz = s.z + s.tz * this.vb * dt, k = Math.min(1, dt * 14); const s2 = w.surVoie(this.voie, nx, nz, S); q.x += (s2.x - q.x) * k; q.z += (s2.z - q.z) * k; q.y = damp(q.y, s2.y, 18, dt); const ya = Math.atan2(s2.tx, s2.tz) + (Math.abs(angDiff(this.yaw, Math.atan2(s2.tx, s2.tz))) > 1.571 ? Math.PI : 0), yy = Math.abs(this.vb) > .2 ? Math.atan2(s2.tx * this.vb, s2.tz * this.vb) : ya; this.yaw += clamp(angDiff(this.yaw, yy), -9 * dt, 9 * dt); this.sp = Math.abs(this.vb); this.vel.set(s2.tx * this.vb, 0, s2.tz * this.vb); this.pitch = damp(this.pitch, 0, 8, dt); this.obj.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); this.hidden = true; this.vy = 0;
      const du = Math.abs(s2.u - (this.uP ?? 9)) * this.voie.L; this.uP = s2.u; this.bute = Math.abs(v_) > .5 && this.tV > .4 && du < Math.abs(v_) * dt * .25 ? (this.bute || 0) + dt : 0; // contre le tronc ou au bout : on redescend
      const bout = this.bute > .3 || (s2.u > .985 && this.vb > .3) || (s2.u < .16 && this.vb < -.3); if (this.travers > .38 || bout) { const a = this.wantYaw ?? this.yaw, f = 1.5 + this.len * .4, x = q.x + Math.sin(a) * f, z = q.z + Math.cos(a) * f, h = w.hAt(x, z); this.voie = null; this.travers = this.bute = 0; this.vol = { t: 0, D: clamp(.3 + (q.y - h) * .055, .3, .9), a: q.clone(), b: V(x, h, z), q: null, h: .3 }; } return; }
    base(dt, o);
  };
  p.ground = (x, z) => p.voie ? w.surVoie(p.voie, x, z, S2).y : p.vol ? -1e3 : sol(x, z);
  const an = p.anim.bind(p); p.anim = function (dt, s = {}) { if (this.vol) { this.c.legs.forEach(l => l.init = false); return an(dt, { ...s, mode: 'air' }); } an(dt, { ...s, yawRate: this.voie ? 0 : this.yawRate }); };
}
const bas = q => q.n === 0, moyen = q => q.n === 1, dehaut = q => q.n >= 1, tous = q => q.n < 2;
const jus = c => (b, g) => { g.fx.burst(g.mouth(v), { n: 10, color: c, speed: 1.6, up: .8, grav: 7, size: .08, life: .5, add: false }); g.sfx('fruit'); };
const fa = { mode: 'ground', turn: 5, acc: 8, zone: 'any' };

export default {
  world,
  player: { spec: ekembo, res: 80, shells: 9, mode: 'ground', len: [1.45, 2.05], speed: 5.6, turn: 6, acc: 7, hp: 3, reach: .46, mouthZ: .34, mouthY: .22, sink: .05, cam: { dist: 2.75, h: .62, pitch: .20, fov: 56, follow: .9, clear: .5, introK: 1.7 }, ability: { type: 'branche', cd: .5 } },
  spawn: [
    { id: 'fruit', make: petit, role: 'item', r: .30, n: 7, value: 6, near: 3, far: 26, respawn: 10, keep: 46, color: '#ff8a3c', placed: perche(bas), onEat: jus('#e0702a') },
    { id: 'tombe', make: petit, role: 'item', r: .28, n: 3, value: 5, near: 6, far: 26, respawn: 14, keep: 46, lift: .02, sol: true, color: '#ff8a3c', onEat: jus('#e0702a') },
    { id: 'insecte', spec: scarabee, role: 'prey', res: 44, n: 3, len: [.42, .55], speed: 3.0, walk: .8, sense: 3.6, stamina: 1.2, zig: 1.1, rest: .4, value: 8, near: 6, far: 26, respawn: 14, keep: 48, color: '#7fe0b8', ...fa, turn: 7 },
    { id: 'cameleon', spec: calumma, role: 'prey', res: 60, n: 4, len: [.85, 1.05], speed: .8, walk: .3, sense: 3, stamina: 1, rest: .6, value: 11, near: 8, far: 28, respawn: 14, keep: 50, color: '#b8e07a', think: surBranche(tous, .30) },
    { id: 'gros', make: gros, role: 'item', r: .46, n: 5, value: 14, near: 5, far: 28, respawn: 12, keep: 50, color: '#d0607c', placed: perche(dehaut, [.5, .85]), onEat: jus('#8f2a4c') },
    { id: 'rongeur', spec: paraphiomys, role: 'prey', res: 54, n: 2, len: [1.3, 1.55], speed: 5.0, walk: 1, sense: 6, stamina: 1.5, zig: .9, rest: .5, value: 15, near: 9, far: 28, respawn: 15, keep: 52, color: '#e8b98a', ...fa },
    { id: 'chevrotain', spec: chevrotain, role: 'prey', res: 60, shells: 3, n: 2, len: [1.6, 1.85], speed: 6.7, walk: 1.1, sense: 7.5, stamina: 1.7, zig: .7, rest: .5, value: 19, near: 12, far: 30, respawn: 17, keep: 56, color: '#ffc090', ...fa },
    { id: 'kichechia', spec: kichechia, role: 'predator', res: 62, n: 2, from: .10, len: [2.55, 2.75], speed: 5.5, walk: 1.5, sense: 9, stamina: 3, dmg: 1, value: 24, near: 14, far: 28, respawn: 20, keep: 56, color: '#ffcf9a', ...fa, turn: 3.2, acc: 4 },
    { id: 'anasinopa', spec: anasinopa, role: 'predator', res: 78, n: 1, from: .30, len: 4.7, speed: 7.4, walk: 1.7, sense: 13, stamina: 4, hp: 99, dmg: 1, near: 22, far: 34, respawn: 26, keep: 62, ...fa, turn: 2.3, acc: 3.2, think(b, dt, g) { if (g.fam?.b === b) return chasse(b, dt, g); if (g.tonne > 0) b.fear = Math.max(b.fear || 0, 1); } },
    { id: 'viande', make: viande, role: 'item', n: 0, r: .34, lift: .10, part: 4, keep: 90, nom: 'La proie d’Anasinopa', color: '#e8a878' },
    { id: 'famille', spec: ekembo, role: 'neutral', edible: false, res: 48, shells: 4, n: 3, len: [1.7, 2.5], speed: 2, noAim: true, near: 8, far: 30, respawn: 16, keep: 58, think: surBranche(tous, .7) }
  ],
  setup(g) {
    const p = g.player, w = g.world, D = this.spawn, F = [Math.sin(w.startYaw), Math.cos(w.startYaw)]; g.t0 = g.t; g.vuB = g.vuE = g.vuC = 0; g.tonne = 0; w.erupt = 0; w.pluie = 0; brancher(g, p);
    for (const [d, l] of [[2.6, -.2], [4.4, .5], [6.2, -.9]]) g.add(D[1], F[0] * d + F[1] * l, F[1] * d - F[0] * l);
    g.dit1 = 0; g.fam = null; D.find(d => d.id === 'anasinopa').from = .30;
  },
  tick(g, dt, S0) {
    const p = g.player, w = g.world; if (!p) return; { const D = g.stage.spawn, id = q => D.find(d => d.id === q); if (S0 === 'play') { garnir(g, dt, g.ekP ??= ['tombe', 'insecte'].map(id), g.ekG ??= ['rongeur', 'chevrotain'].map(id), { min: 4, lot: [3, 5], de: 5, a: 11, deG: 9, aG: 16, ecart: 2, pause: 2.2, max: 28, nuage: '#8fa24c' }); if (!g.fam && g.growth >= .8 && g.rv?.fait && (g.rv.apres = (g.rv.apres ?? 0) + dt) > 3.5 && !p.vol) { const d = id('anasinopa'), b = g.beasts.find(b => b.d === d && !b.dead && b.dist > 7 && b.dist < 20) ?? g.pres(d, 11, 17, true); if (b) { g.fam = { b, t: 0, n: 0 }; for (const o of g.beasts) if (o.d === d && o !== b) o.dead = true; } } } degager(g, dt); } if (g.cam.init) { w.collide(g.cam.pos, .4); const c = g.cam.pos, dx = c.x - p.pos.x, dz = c.z - p.pos.z, L = Math.hypot(dx, dz) || 1; for (const t of w.arbres) { const u = ((t.x - p.pos.x) * dx + (t.z - p.pos.z) * dz) / (L * L); if (u < .12 || u > 1) continue; const ex = p.pos.x + dx * u - t.x, ez = p.pos.z + dz * u - t.z, e = Math.hypot(ex, ez), r = 1.05 * t.s + .25; if (e < r) { const k = (r - e) / (e || 1) / Math.max(u, .35) * Math.min(1, dt * 14); c.x += ex * k; c.z += ez * k; } } } // un tronc ne cache jamais le joueur : la caméra le contourne
    if (g.tonne > 0) { g.tonne -= dt; w.erupt = damp(w.erupt, 1, 2.2, dt); if (g.tonne > 2.6) g.kick(dt * 1.6); } else w.erupt = damp(w.erupt || 0, w.pluie > 0 ? .35 : 0, .5, dt);
    if (S0 === 'play' && !g.vuB && !g.dit1 && g.t > g.t0 + 11) { g.dit1 = 1; g.ui.hint?.('Regarde vers une branche et bondis.'); }
  },
  on: {
    eat(g, b) { if (b.role === 'item') g.player.c.act('manger', .7); },
    chase(g, b) { if (!g.vuC && b.d.id === 'anasinopa') { g.vuC = 1; g.sfx('roar', { size: .9 }); g.ui.hint?.('Anasinopa. Trop gros pour toi. Monte, il reste en bas.'); } else if (!g.vuE && b.d.id === 'kichechia') { g.vuE = 1; g.ui.hint?.('Kichechia te croque pour l’instant. Bondis sur une branche.'); } },
    beat(g, k) { if (k === .55) eruption(g); },
    mort(g) { const p = g.player; p.voie = p.vol = null; g.tonne = 0; }
  },
  exit(g) { g.fam = null; g.dit1 = 0; g.tonne = 0; if (g.world) { g.world.erupt = g.world.pluie = 0; } }
};
/** la famille s'y met : cris, branches et fruits pleuvent sur le grand chasseur, qui lâche sa proie et ne revient plus */
function chasse(b, dt, g) {
  const F = g.fam, P = g.player.pos, w = g.world, a = Math.atan2(P.x - b.pos.x, P.z - b.pos.z); if (F.fait) { b.fear = 9; if (b.dist > 34) b.dead = true; return; } b.cd = 2; b.fear = 0; if (b.state === 'chase') b.state = 'wander'; b.force = { yaw: a, sp: 0 }; F.t += dt;
  if (!F.n) { F.n = 1; g.ui.say?.('Anasinopa tient une proie. Ta famille l’a vu.', 3); g.sfx('roar', { size: .9 }); }
  if (F.t > .8 && (F.p = (F.p ?? 0) - dt) < 0) { F.p = .26; F.n++; const x = b.pos.x + rnd(-1.6, 1.6), z = b.pos.z + rnd(-1.6, 1.6); g.fx.burst(v.set(x, w.hAt(x, z) + 3.4, z), { n: 9, color: F.n % 2 ? '#7f8f45' : '#d8682a', speed: 1.2, up: -2.4, grav: 9, size: .17, life: .8, add: false, spread: .8 }); g.sfx(F.n % 3 ? 'call' : 'fruit', { size: .5 }); g.kick(.12); b.c.act?.('hit', .4); for (const o of g.beasts) if (o.d.id === 'famille') o.c.act?.('manger', .5); }
  if (F.t > 3) { F.fait = true; b.d.from = 9; b.fear = 9; b.force = null; b.stam = 9; const D = g.stage.spawn.find(d => d.id === 'viande'); for (let i = 0; i < 3; i++) { const k = i * 2.1; g.add(D, b.pos.x + Math.cos(k) * .8, b.pos.z + Math.sin(k) * .8); } g.sfx('victoire'); g.kick(.4); g.ui.trophee?.('Chassé par toute la famille', 'Anasinopa'); }
}
/** moment signature : le Kisingiri gronde, tout s'enfuit, la cendre tombe (c'est elle qui a conservé les fossiles) */
function eruption(g) {
  const w = g.world; g.tonne = 4; w.pluie = 1; g.kick(1.2); g.sfx('thunder', { size: 3 }); g.sfx('impact', { size: 2 }); g.after(1.4, () => g.sfx('thunder', { size: 2 })); g.after(26, () => { if (g.world === w) w.pluie = 0; });
  for (const b of g.beasts) if (b.role === 'predator') b.fear = 4; else if (b.role === 'prey' && !b.voie) { b.state = 'flee'; b.t = 2; b.stam = Math.max(b.stam, 1); }
  for (let i = 0; i < 3; i++) { const p = g.player.pos, a = rnd(0, 6.28), r = rnd(2, 6), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; g.after(.4 + i * .35, () => g.world === w && g.fx.burst(v.set(x, w.hAt(x, z) + 6, z), { n: 14, color: '#7f8f45', speed: .8, up: -.2, grav: 2.4, size: .16, life: 2.4, add: false, spread: 2 })); }
}
