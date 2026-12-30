// −385 Ma, récif dévonien. Bancs de petits poissons, coquillages nageurs, puis poissons cuirassés et scorpions de mer. Danger : un jeune Dunkleosteus, rapide en ligne droite, trop gros pour les coraux… jusqu'au jour où tu le manges.
import { THREE, clamp, lerp, smooth } from '../core/env.js';
import world, { bord } from '../worlds/recif.js';
import { Creature } from '../core/creature.js';
import { debut, aider, festin, semer } from './nage.js'; import { allume, regardeBras } from './fil.js';
import eus from '../creatures/eusthenopteron.js';
import { dunkleosteus, acanthodien, bothriolepis, trilobite, ammonoide, orthocone, eurypteride } from '../creatures/devonien.js';

const v = new THREE.Vector3(), TAU = Math.PI * 2, rnd = (a, b) => a + (b - a) * Math.random(), ang = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const bulles = (g, p, n = 3, s = .3) => g.fx.burst(p, { n, color: '#dff6ff', speed: .5, up: .9, size: .06, life: .9, spread: s, alpha: .5, drag: 1 });

// ————— bancs d'acanthodiens : nage serrée autour d'un point commun ; un seul prend peur, tous s'ouvrent, puis se referment
const ACANTH = { spec: acanthodien, role: 'prey', res: 44, id: 'acanthodien', nom: 'Acanthodiens', len: [.44, .58], speed: 4.2, walk: 1.8, sense: 1.7, stamina: .9, turn: 6, acc: 6, zig: .8, color: '#e6f2f5', keep: 80, rest: 0,
  think(b, dt, g) { const B = b.d.banc; b.o3 ??= [rnd(-1.5, 1.5), rnd(-.7, .7), rnd(-1.7, 1.7)]; if (b.state === 'flee') { b.force = null; b.ty = B.y + b.o3[1] * 3.2; return; } const c = Math.cos(B.yaw), s = Math.sin(B.yaw), x = B.x + b.o3[0] * c + b.o3[2] * s, z = B.z - b.o3[0] * s + b.o3[2] * c, dx = x - b.pos.x, dz = z - b.pos.z, D = Math.hypot(dx, dz); b.ty = B.y + b.o3[1]; b.force = D > 1.1 ? { yaw: Math.atan2(dx, dz), sp: Math.min(4, 1.7 + D * .5) } : { yaw: B.yaw + Math.sin(g.t * 1.3 + b.phase) * .25, sp: 1.5 }; } };
function nouveauBanc(g, S, x, z, n = 6) { const B = { x, z, y: rnd(2.6, 4.2), yaw: rnd(0, TAU), t: 3 }, d = { ...ACANTH, banc: B }; B.d = d; S.bancs.push(B); for (let i = 0; i < n; i++) { const b = g.add(d, x + rnd(-1.6, 1.6), z + rnd(-1.6, 1.6), B.y + rnd(-.6, .6)); b.yaw = b.want = B.yaw; } return B; }
function guideBancs(g, S, dt) {
  const P = g.player.pos, w = g.world; for (let i = S.bancs.length - 1; i >= 0; i--) { const B = S.bancs[i]; let n = 0; for (const b of g.beasts) if (b.d === B.d && !b.eaten) n++; B.n = n; if (!n) { S.bancs.splice(i, 1); continue; }
    B.t -= dt; const d = Math.hypot(B.x - P.x, B.z - P.z); if (B.t <= 0) { B.t = rnd(2.5, 5); B.w = B.yaw + rnd(-1, 1); if (d > 24) B.w = Math.atan2(P.x - B.x, P.z - B.z) + rnd(-.5, .5); } const la = 5, bad = a => { const x = B.x + Math.sin(a) * la, z = B.z + Math.cos(a) * la; return w.block(x, z) || Math.hypot(x, z) > 78 || z > bord(x) + 14; }; if (bad(B.w ?? B.yaw)) for (let k = 1; k < 7; k++) { const a = B.yaw + (k % 2 ? 1 : -1) * k * .5; if (!bad(a)) { B.w = a; break; } }
    B.yaw += clamp(ang(B.yaw, B.w ?? B.yaw), -1.4 * dt, 1.4 * dt); const sp = 1.2; B.x += Math.sin(B.yaw) * sp * dt; B.z += Math.cos(B.yaw) * sp * dt; w.collide?.(v.set(B.x, 0, B.z), 1.6); B.x = v.x; B.z = v.z; if (d > 62) for (const b of g.beasts) if (b.d === B.d) b.dead = true; }
  S.tb -= dt; if (S.tb <= 0 && S.bancs.filter(b => b.n > 2).length < (g.growth < .45 ? 2 : 1)) { S.tb = g.growth < .45 ? 3 : 9; for (let q = 0; q < 14; q++) { const a = g.player.yaw + rnd(-1.6, 1.6), r = rnd(15, 22), x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r; if (Math.hypot(x, z) < 74 && z < bord(x) + 8 && !w.block(x, z)) { nouveauBanc(g, S, x, z, g.growth < .45 ? 5 : 4); break; } } }
}

// ————— céphalopodes : fuient à reculons, par jets ; on les prend entre deux jets
const jets = (T, k) => function (b, dt, g) { const fuit = b.state === 'flee'; b.jt = (b.jt ?? rnd(0, T)) - dt; if (b.jt <= 0) { b.jt = fuit ? T : T * 2.6; b.j0 = 1; b.c.act('jet', .55); if (fuit) { b.jyaw = Math.atan2(b.pos.x - g.player.pos.x, b.pos.z - g.player.pos.z) + rnd(-.6, .6); b.ty = clamp(b.pos.y + rnd(-.8, 2), 1.6, 8); b.c.at('head', v); bulles(g, v, 7, .2); } } b.j0 = Math.max(0, (b.j0 ?? 0) - dt / .75); const e = b.j0 * b.j0; b.force = { yaw: fuit ? b.jyaw : undefined, sp: fuit ? k * e + .25 : 1.3 * e + .15 }; };

// ————— Dunkleosteus : rôde côté bleu, charge tout droit, vire comme un navire
const DUNK = { spec: dunkleosteus, id: 'dunk', role: 'geant', res: 72, len: 4.7, hp: 2, n: 0, speed: 7.4, walk: 2.4, sense: 5, stamina: 1.6, turn: .95, acc: 1.8, near: 30, respawn: 36, keep: 95, bleu: true, noAim: true, band: 1,
  think(b, dt, g) {
    const P = g.player, w = g.world, dx = P.pos.x - b.pos.x, dz = P.pos.z - b.pos.z, D = Math.hypot(dx, dz), to = Math.atan2(dx, dz), S = g.dev; b.mt = (b.mt ?? 0) - dt; b.repos = (b.repos ?? 0) - dt;
    if (b.passage) { b.force = { yaw: b.passage, sp: 5.4 }; b.ty = b.yp ?? 8.4; if ((b.vie = (b.vie ?? 0) + dt) > 13) b.dead = true; return; }
    if (b.state === 'chase') {
      const lead = clamp(D / 9, 0, .7), want = Math.atan2(dx + P.vel.x * lead, dz + P.vel.z * lead), da = Math.abs(ang(b.yaw, to)); b.ch += dt; b.force = { yaw: b.rate ? b.yaw : want, sp: b.ch < .55 ? 3 : b.d.speed * (b.ch > 4.4 ? .7 : 1) }; b.dents = b.rate || D > 9 ? .35 : 1; if (Math.random() < dt * 9) { v.copy(b.pos).addScaledVector(b.fwd, b.len * .33); bulles(g, v, 2, .9); }
      const gx = b.pos.x + Math.sin(b.yaw) * b.len * .34, gz = b.pos.z + Math.cos(b.yaw) * b.len * .34, md = Math.hypot(P.pos.x - gx, P.pos.z - gz); if (!b.rate && md < .5 + P.len * .32 && Math.abs(P.pos.y - b.pos.y) < 1.4 && g.state === 'play' && P.inv <= 0) { b.c.act('bite', .5); g.sfx('crack', { size: 3 }); g.hurt(.8, b); b.rate = true; b.ch = Math.max(b.ch, 4); }
      if (!b.rate && da > 1.75 && D < 11) { b.rate = true; b.ch = Math.max(b.ch, 4.2); b.c.act('bite', .55); g.sfx('crack', { size: 3 }); }
      const abri = w.abri(P.pos.x, P.pos.z) && D > 4; if (abri) b.ab = (b.ab ?? 0) + dt; else b.ab = 0;
      if (b.ch > 5.6 || b.ab > .9 || D > 40) { b.state = 'wander'; b.repos = rnd(5, 8); b.rate = false; b.mt = 0; }
    } else {
      b.dents = .1; if (b.mt <= 0) { b.mt = rnd(2.5, 5); let tx = P.pos.x + rnd(-22, 22), tz = Math.max(P.pos.z + rnd(-6, 22), -60); b.cap = Math.atan2(tx - b.pos.x, tz - b.pos.z); } if (D < 9) b.cap = to + Math.PI; b.force = { yaw: b.cap ?? b.yaw, sp: b.d.walk + (D > 34 ? 2 : 0) };
      if (b.repos <= 0 && D < 25 && P.inv <= 0 && g.state === 'play' && !w.abri(P.pos.x, P.pos.z) && Math.abs(ang(b.yaw, to)) < 1.3) { b.state = 'chase'; b.ch = 0; b.rate = false; b.c.act('roar', 1); g.sfx('roar', { size: 3 }); g.emit('chase', b); }
    }
  } };
/** la mâchoire suit l'humeur du monstre */
const machoire = b => { const c = b.c; if (!c.dents_) { c.dents_ = true; const u = c.update.bind(c); c.update = (dt, s) => { u(dt, s); const k = c.dk = lerp(c.dk ?? 0, b.dents ?? .1, 1 - Math.exp(-6 * dt)); c.B.jaw?.rotateX(k * .34); c.B.skull?.rotateX(-k * .16); }; } };

/** Moment signature : un mur de poissons se forme, s'ouvre d'un coup — et il est là. */
function rideau(g, S, dt) {
  const R = S.rideau, M = g.world.mur, u = M.u, P = g.player; R.t += dt; const e = smooth(0, 1.1, R.t);
  if (!R.ouvert) { const ca = g.cam.yaw, tx = P.pos.x + Math.sin(ca) * 15, tz = P.pos.z + Math.cos(ca) * 15; if (R.t < 2.1 && !g.world.abri(tx, tz) && !g.world.abri(P.pos.x + Math.sin(ca) * 9, P.pos.z + Math.cos(ca) * 9) && Math.hypot(tx, tz) < 82) R.a += ang(R.a, ca) * (1 - Math.exp(-4 * dt)); u.uVis.value = e; u.uOuv.value = 1.1 * (1 - e) * (1 - e); const d = 9.5; R.C.set(lerp(R.C.x, P.pos.x + Math.sin(R.a) * d, 1 - Math.exp(-2.6 * dt)), 0, lerp(R.C.z, P.pos.z + Math.cos(R.a) * d, 1 - Math.exp(-2.6 * dt))); u.uC.value.set(R.C.x, P.pos.y + 1.1, R.C.z);
    if (R.t > 2.5 && g.state === 'play') { R.ouvert = true; R.t = 0; u.uAxe.value.set(-Math.sin(R.a), 0, -Math.cos(R.a)); const b = g.add(DUNK, R.C.x + Math.sin(R.a) * 5.2, R.C.z + Math.cos(R.a) * 5.2, P.pos.y + .8); R.b = b; b.yaw = b.want = R.a + Math.PI; b.sp = 4.2; b.state = 'chase'; b.ch = .1; b.dents = 1; machoire(b); b.c.act('roar', 1.8); DUNK.n = 1; g.sfx('roar', { size: 4 }); g.sfx('impact'); g.kick(.9); g.slowmo(.3, 1.5);  g.after(2.2, () => g.ui.hint?.('Il tourne mal. Vire court, file entre les coraux. Son tour viendra.', 5, () => !g.rv)); g.emit('chase', b); for (let i = 0; i < 5; i++) { v.set(R.C.x + rnd(-2, 2), P.pos.y + rnd(-1, 2), R.C.z + rnd(-2, 2)); bulles(g, v, 9, 2); } } }
  else { const k = 1 - Math.exp(-R.t * 4.2); u.uOuv.value = k * 1.25 + R.t * .22; u.uVis.value = 1 - smooth(1.8, 5, R.t); if (R.b && R.t < .75) g.cam.yaw += ang(g.cam.yaw, Math.atan2(R.b.pos.x - P.pos.x, R.b.pos.z - P.pos.z)) * (1 - Math.exp(-9 * dt)); if (R.t > 5) { M.visible = false; S.rideau = null; } }
}
function lanceRideau(g, S) { const P = g.player, w = g.world; let a = P.yaw; for (const o of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 3.1]) { const y = P.yaw + o; let ok = true; for (const r of [6, 11, 16, 20]) { const x = P.pos.x + Math.sin(y) * r, z = P.pos.z + Math.cos(y) * r; if (w.abri(x, z) || Math.hypot(x, z) > 84) { ok = false; break; } } if (ok) { a = y; break; } } S.rideau = { t: 0, a, C: new THREE.Vector3(P.pos.x + Math.sin(a) * 14, 0, P.pos.z + Math.cos(a) * 14) }; w.mur.visible = true; }

/** « Un os, puis deux. Comme dans ton bras. » : les os s'allument dans la nageoire au rythme de la phrase */
const unOsPuisDeux = g => { regardeBras(g); allume(g, 1.15, .75, .45); };

export default {
  world,
  player: { spec: eus, mode: 'swim', res: 110, len: [1.2, 2.0], speed: 6.3, turn: 4.8, acc: 5.2, hp: 3, reach: .2, mouthZ: .46, mouthY: -.02, clear: .2, cam: { dist: 2.55, h: .34, pitch: .20, fov: 58, clear: .55 }, ability: { type: 'dash', dur: .42, cd: 1.7, mul: 2.7, color: '#d8f6ff' } },
  spawn: [
    { id: 'trilobite', spec: trilobite, role: 'prey', res: 58, n: 2, until: .36, len: [.44, .58], speed: 1.2, walk: .35, sense: 1.4, stamina: 1, turn: 2.5, floor: true, color: '#d9b0d0', near: 6, far: 28, respawn: 16 },
    { id: 'bothriolepis', spec: bothriolepis, role: 'prey', n: 2, len: [1.5, 1.8], speed: 2.8, walk: .7, sense: 3, stamina: 2, turn: 2, floor: true, color: '#e8b070', near: 12, far: 34, respawn: 18 },
    { id: 'ammonoide', spec: ammonoide, role: 'prey', n: 2, until: .36, len: [.50, .62], speed: 4, walk: .8, sense: 2.4, stamina: 4, turn: 3.2, acc: 8, color: '#f0d0a0', near: 7, far: 30, respawn: 17, band: 1.2, think: jets(1.2, 4.2) },
    { id: 'orthocone', spec: orthocone, role: 'prey', n: 2, len: [1.3, 1.6], speed: 5, walk: .8, sense: 3.4, stamina: 5, turn: 2.6, acc: 8, from: .12, color: '#f0d0a0', respawn: 18, band: 1.6, think: jets(1.4, 6) },
    { id: 'eurypteride', spec: eurypteride, role: 'neutral', n: 2, len: [2.2, 2.6], speed: 3.8, walk: .5, sense: 3, stamina: 1.6, turn: 2.2, hp: 2, floor: true, charge: 1.6, dmg: .5, from: .28, color: '#e0a860', respawn: 18 },
    DUNK
  ],
  protos: [{ spec: acanthodien, res: 44 }],
  setup(g) {
    DUNK.n = 0; const S = g.dev = { bancs: [], tb: 4, ti: 0 }, p = g.player.pos, y = g.player.yaw, at = (d, a) => [p.x + Math.sin(y + a) * d, p.z + Math.cos(y + a) * d], def = g.stage.spawn[0];
    debut(g); const B = nouveauBanc(g, S, ...at(4.6, .12), 6); B.y = p.y; B.yaw = y + .5; B.w = B.yaw; B.t = 6; semer(g, def, 3, 5, -.3, { doux: false, ecart: 2 }); semer(g, g.stage.spawn[2], 2, 8, .3, { doux: false, ecart: 2 }); const B2 = nouveauBanc(g, S, ...at(12, -.2), 5); B2.y = p.y + .5; semer(g, def, 2, 12, .2, { doux: false }); for (const b of g.beasts) if (b.d.banc) b.pos.y = b.d.banc.y + rnd(-.6, .6);
    // pendant l'introduction, une silhouette croise derrière l'arche
    { const z = bord(6) + 9, b = g.add(DUNK, -17, z, 5.2); b.passage = Math.PI / 2 - .04; b.yaw = b.want = b.passage; b.sp = 5; b.yp = 5.2; machoire(b); }
    // préchauffe les matériaux des bêtes tardives (évite un à-coup à leur entrée)
    S.garde = [[orthocone, 64], [eurypteride, 64], [dunkleosteus, 72]].map(([s, res]) => { const c = new Creature(s, { res }); try { g.R.r.compile(c.obj, g.camera, g.scene); } catch { } return c; });
    const M = g.world.mur; M.u.uVis.value = 0; M.visible = true; S.mur = 40;
  },
  tick(g, dt, st) {
    const S = g.dev, P = g.player; if (!S || !P) return; guideBancs(g, S, dt); if (S.rideau) rideau(g, S, dt); else if (S.mur > 0 && --S.mur === 0) g.world.mur.visible = false; for (const b of g.beasts) if (b.d === DUNK) machoire(b);
    if (st !== 'play') return; S.ti += dt; const Q = g.stage.spawn; festin(g, dt, [Q[0], Q[2]], [Q[3], Q[1], Q[4]], { rythme: 3.2, loin: 9, rythmeG: 3.5 }); aider(g, dt);
    if (!S.ombre && g.meals >= 2 && g.growth < .3) { S.ombre = true; const a = g.cam.yaw, x = P.pos.x + Math.sin(a) * 17 + Math.cos(a) * 24, z = P.pos.z + Math.cos(a) * 17 - Math.sin(a) * 24, b = g.add(DUNK, x, z, 8.6); b.passage = a - Math.PI / 2 - .12; b.yaw = b.want = b.passage; b.sp = 5; machoire(b); g.after(1.6, () => !g.rv && g.ui.say?.('L’ombre, là-haut : ce n’est pas un nuage.', 3.5)); }
    if (P.ab.t > 0 && !g.nearFood && !S.loin) { S.loin = true; g.ui.hint?.('L’attaque éclair porte de près : vise, puis fonds dessus.'); }
  },
  on: {
    eat(g, b) { const P = g.player; if (P.ab.t > 0) { P.ab.t = 0; P.sp *= .55; } v.copy(b.pos); bulles(g, v, 8, .3); if (b.d.banc) g.fx.burst(v, { n: 16, color: '#eaf6fa', speed: 1.6, size: .05, life: 1.2, spread: .3, alpha: .9 }); },
    flee(g, b) { if (b.d.banc) { const B = b.d.banc; for (const o of g.beasts) if (o.d === b.d && o !== b && o.state !== 'flee' && !o.eaten) { o.state = 'flee'; o.t = rnd(1, 1.7); o.jit = 0; } bulles(g, b.pos, 6, 1); B.yaw = B.w = Math.atan2(B.x - g.player.pos.x, B.z - g.player.pos.z) + rnd(-.7, .7); B.t = 3; g.sfx('bubble'); } },
    beat(g, k) { if (k === .35) g.after(1.5, () => g.state === 'play' && g.stage.player.spec === eus && !g.dev.rideau && lanceRideau(g, g.dev)); if (k === .7) { if (g.rv && !g.rv.fait) { g.ui.say?.(''); g.dev.os = true; } else { g.ui.say?.(''); g.ui.say?.(g.story.beats[k], 5); unOsPuisDeux(g); } } /* jamais par-dessus la revanche : il attend qu'elle soit prise */ },
    revanche(g) { if (g.dev?.os) { g.dev.os = false; g.after(1.6, () => g.state === 'play' && !g.done && (g.ui.say?.(g.story.beats[.7], 4), unOsPuisDeux(g))); } },
    mort(g) { g.after(2.5, () => { for (const b of g.beasts) if (b.d === DUNK) b.dead = true; }); }
  },
  exit(g) { g.dev?.garde?.forEach(c => c.dispose()); g.dev = null; DUNK.n = 0; }
};
