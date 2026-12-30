// Étape 7 — Dimetrodon : la voile est une pile solaire. Immobile = on charge, puis on fond sur sa proie. Vers 60 % : une tempête de sable traverse la plaine.
import * as THREE from '../../vendor/three.module.js';
import world from '../worlds/permien.js'; import dimetrodon, { dimetrodonMorph } from '../creatures/dimetrodon.js'; import { rival, captorhinus, diplocaulus, eryops, edaphosaurus, meganeuropsis } from '../creatures/permien.js';
import { Creature } from '../core/creature.js';
import { clamp, lerp, damp, smooth, angDiff } from '../core/noise.js'; import { garnir, degager, poisson, fretille } from './terre.js';
const UP = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), v2 = new THREE.Vector3(), rnd = (a, b) => a + (b - a) * Math.random(), WIND = Math.atan2(15, 6.5);
const mare = (x, z, g) => g.world.mD(x, z), vers = (b, p) => Math.atan2(p.x - b.pos.x, p.z - b.pos.z);

/** Diplocaulus enterré dans la vase sèche : seuls la tête et les yeux dépassent ; il jaillit et file vers la mare */
function terre(b, dt, g) {
  const M = g.world.mare, m = b.c.mesh; b.sink ??= 1; if (b.sink === 1) { b.force = { yaw: b.yaw, sp: 0 }; b.stam = 0; b.puf = (b.puf ?? rnd(0, 2)) - dt; if (b.puf < 0) { b.puf = rnd(1.2, 2.6); g.fx.burst(v.copy(b.pos).addScaledVector(UP, .12), { n: 4, color: '#c98a5c', speed: .35, up: .7, size: .12, life: .9, add: false, alpha: .5, growS: 1.2, spread: .3 }); }
    if (b.dist < 3.4 + g.player.len * .3 && g.state === 'play') { b.sink = .99; g.sfx('splash', { size: .4 }); g.fx.burst(v.copy(b.pos), { n: 24, color: '#8f4a2c', speed: 2.1, up: 2.4, grav: 9, size: .13, life: .8, add: false, spread: .8 }); b.c.act('hit', .5); } }
  else { b.sink = Math.max(0, b.sink - dt * 3.2); const wet = mare(b.pos.x, b.pos.z, g) < M.r - 5; b.t2 = (b.t2 || 0) + dt; b.force = wet ? { yaw: Math.atan2(M.x - b.pos.x, M.z - b.pos.z) + Math.sin(b.t2 * .4 + b.phase) * 2.2, sp: 1.6 } : { yaw: Math.atan2(M.x - b.pos.x, M.z - b.pos.z) + Math.sin(b.t2 * 5) * .35, sp: b.dist < 7 ? 2.7 : 1.1 }; b.mode = g.world.hAt(b.pos.x, b.pos.z) < M.y - .32 ? 'swim' : 'ground'; }
  m.position.y = -.075 * b.sink;
}
/** Libellule géante : vol nerveux autour de la mare, se pose quelques secondes au ras du sol */
function vole(b, dt, g) {
  const w = g.world, M = w.mare; if (!b.vol) { b.vol = 'air'; b.vt = rnd(1.5, 4); b.alt = 2.2; const pl = b.place; b.place = (t, o) => pl.call(b, t, { y: b.y3 }); b.y3 = b.pos.y; const a = rnd(0, 6.28); b.cx = b.pos.x; b.cz = b.pos.z; }
  b.vt -= dt; const gy = Math.max(w.hAt(b.pos.x, b.pos.z), M.y);
  if (b.vol === 'air') { const d = Math.hypot(b.cx - b.pos.x, b.cz - b.pos.z); if (d < 1.2 || b.vt < -5) { if (b.vt < 0 && w.hAt(b.pos.x, b.pos.z) > M.y + .1 && b.dist > 3) { b.vol = 'pose'; b.vt = rnd(3.5, 6); } else { const a = rnd(0, 6.28), r = M.r + rnd(-6, 6); b.cx = M.x + Math.cos(a) * r; b.cz = M.z + Math.sin(a) * r / 1.15; const P = g.player.pos; if (Math.random() < .55) { b.cx = lerp(b.cx, P.x, .5); b.cz = lerp(b.cz, P.z, .5); } } } b.force = { yaw: Math.atan2(b.cx - b.pos.x, b.cz - b.pos.z), sp: d > 4 ? 8 : 3.5 }; b.y3 = damp(b.y3, gy + 1.9 + .25 * Math.sin(g.t * 3 + b.phase), 2.5, dt); b.c.rest = damp(b.c.rest || 0, 0, 10, dt); }
  else { b.force = { yaw: b.yaw, sp: 0 }; b.y3 = damp(b.y3, gy + .02, 6, dt); b.c.rest = damp(b.c.rest || 0, 1, 5, dt); b.peur = b.dist < g.player.len * .55 + (g.player.sp > 3.2 ? 2.0 : .6) ? (b.peur || 0) + dt : 0; if (b.vt < 0 || b.peur > .42) { b.vol = 'air'; b.vt = rnd(2, 4); b.peur = 0; const a = vers(b, g.player.pos) + Math.PI + rnd(-.8, .8); b.cx = b.pos.x + Math.sin(a) * 9; b.cz = b.pos.z + Math.cos(a) * 9; g.sfx('wing'); } }
}
/** Eryops blessé : pivote lentement pour présenter la gueule */
const garde = (b, dt, g) => { b.force = b.hp < b.maxHp && b.state !== 'corpse' && b.dist < 9 ? { yaw: vers(b, g.player.pos) } : null; };

/** caméra : vue moteur, décalée de trois quarts pour que la voile se lise ; glisse de profil quand on se chauffe ; se tourne vers le mur de sable */
function cam(C, dt, g) {
  const f = g.camFn; g.camFn = null; g.camUpdate(dt); g.camFn = f; const p = g.player, S = g.state, D = g.dim; if (!p || !D || S === 'evolve') return; const calme = S === 'play' && p.sp < .5 && !g.danger && D.repos > .7; D.a = damp(D.a, S === 'intro' ? .15 : calme ? .82 : .27, calme ? 1.0 : 3.2, dt); D.zoom = damp(D.zoom, calme ? .86 : 1, 1.2, dt); let a = D.a, up = 0;
  if (D.regard > 0) { D.regard -= dt; const k = smooth(0, .8, D.regard) * smooth(2.9, 2.1, D.regard); a = lerp(a, angDiff(g.cam.yaw, WIND + Math.PI) + .22, k); up = k; }
  const L = v2.copy(g.cam.look), pq = clamp(Math.abs(a) * .9) * .85, por = C.aspect < 1 ? lerp(1.55, 1, C.aspect) : 1; C.position.x += (p.pos.x - L.x) * pq; C.position.z += (p.pos.z - L.z) * pq; L.x += (p.pos.x - L.x) * pq; L.z += (p.pos.z - L.z) * pq; v.copy(C.position).sub(L).applyAxisAngle(UP, a).multiplyScalar(lerp(D.zoom, 1.18, up) * por); v.y *= lerp(1, .70, up); C.position.copy(L).add(v); { // le joueur reste dans le cadre, même en portrait : écart latéral borné à 16 % de la demi-largeur
    const h = Math.hypot(v.x, v.z) || 1, rx = v.z / h, rz = -v.x / h, lat = (p.pos.x - L.x) * rx + (p.pos.z - L.z) * rz, mx = v.length() * Math.tan(C.fov * Math.PI / 360) * C.aspect * .16, e = lat - clamp(lat, -mx, mx); C.position.x += rx * e; C.position.z += rz * e; L.x += rx * e; L.z += rz * e; }
  C.position.y = Math.max(C.position.y, g.world.hAt(C.position.x, C.position.z) + .4);
  let ht = 0; for (const s of [.3, .5, .75]) { const h = g.world.hAt(lerp(L.x, C.position.x, s), lerp(L.z, C.position.z, s)) + .3; ht = Math.max(ht, L.y + (h - L.y) / s - C.position.y); } D.haut = damp(D.haut || 0, Math.min(ht, p.len * 1.8), 6, dt); C.position.y += D.haut; /* une crête ne cache jamais le joueur */
  L.y += up * p.len * .26; C.lookAt(L);
}

/** dans la mare : le corps bas nage (pattes couchées, queue en S), et laisse un sillage */
function c0(p, F, D, g, dt, eau) { p.c.nage = D.eau; if (F.eau < 1) return; p.sinkK = D.eau * .8; if (!eau || p.sp < 1.4 || (D.sil = (D.sil || 0) - dt) > 0) return; D.sil = .13; const y = g.world.mare.y + .02, s = Math.sin(p.yaw), q = Math.cos(p.yaw); g.fx.ring(v.set(p.pos.x - s * p.len * .3, y, p.pos.z - q * p.len * .3), { r: p.len * .42, color: '#c8fff4', dur: .9, alpha: .22 }); for (const k of [-1, 1]) g.fx.burst(v.set(p.pos.x + s * p.len * .28 + q * k * .35, y + .05, p.pos.z + q * p.len * .28 - s * k * .35), { n: 2, color: '#d8fff8', speed: .5, up: 1, grav: 7, size: .07, life: .5, add: false }); }

const tempete = { // déroulé (s) : 0 mur à l'horizon → 8,5 il arrive → 11 s dedans → éclaircie
  start(g) { const D = g.dim; D.st = 0; D.fait = true; D.org = g.player.pos.clone(); D.regard = 2.9; g.slowmo(.4, 2.6); g.sfx('thunder', { size: 1 }); g.sfx('wind'); g.kick(.5); g.ui.say?.('Là-bas. Un mur de poussière.', 4); const m = g.world.mur; m.visible = true; m.rotation.y = WIND; },
  run(g, dt) {
    const D = g.dim, w = g.world, P = g.player; if (D.st < 0) return; const t0 = D.st, t = D.st += dt * 1.55 /* déroulé accéléré : la vie est courte */, at = s => t0 < s && t >= s; const d = lerp(165, -30, clamp(t / 9)), m = w.mur; D.org.lerp(P.pos, 1 - Math.exp(-1.5 * dt)); m.position.set(D.org.x - Math.sin(WIND) * d, -1, D.org.z - Math.cos(WIND) * d); m.visible = d > -28; m.children.forEach(c => c.material.uniforms.uAl.value = smooth(0, .8, t) * (1 - smooth(6.1, 7.7, t)));
    const k = smooth(5.9, 8.3, t) * (1 - smooth(19.6, 23.2, t)); w.storm.k = k * (.93 + .07 * Math.sin(t * 1.9)); const L = g.R.look; L.tint.setRGB(1, lerp(1, .90, k), lerp(1, .76, k)); g.scene.environmentIntensity = lerp(world.env, .5, k); L.wave = lerp(world.look.wave, 1.3, k);
    if (k > .5) { P.ab.charge = Math.max(0, P.ab.charge - dt * (P.sp < .5 ? .60 : .12)); g.cam.shake = Math.max(g.cam.shake, .10 + .08 * Math.sin(t * 7)); } D.brouillard = k;
    if (at(8.6)) { g.sfx('wind'); g.kick(.8); g.ui.say?.('Plus de soleil. Ta voile refroidit. Mais personne ne te voit venir.', 6); } if (at(13)) g.sfx('thunder', { size: .7 }); if (at(16)) g.sfx('wind'); if (at(13) || at(16)) { L.flash = .22; }
    if (at(20.6)) { g.sfx('choir'); for (const b of g.beasts) if (b.role === 'prey') b.stun = Math.max(b.stun, 3.5); } if (t > 24) this.stop(g);
  },
  stop(g) { const D = g.dim, w = g.world; if (D) { D.st = -1; D.brouillard = 0; } if (w?.storm) { w.storm.k = 0; w.mur.visible = false; w.sable.visible = false; world.update(w, 0, g.t, g); } g.R.look.tint.set('#fff'); g.R.look.wave = world.look.wave; g.scene.environmentIntensity = world.env; }
};

/** la vie d'avant se joue ici autrement (cahier E9) : où il ouvre les yeux, ce qu'il y a autour, ce que son corps fait mieux. Sans clé : version 12 */
const FACON = {
  rive: { start: [-22, -8], dos: true, n: { captorhinus: 9, nageur: 1 }, dur: 4.9, terre: 1, eau: .80, bouche: .22, mange: ['captorhinus', 'captorhinus', 'echoue', 'enterre'] },
  chenal: { start: [8, 11.5], dos: true, n: { captorhinus: 2, nageur: 6, echoue: 5 }, dur: 3.6, terre: .92, eau: 1.35, bouche: .12, mange: ['echoue', 'enterre', 'nageur', 'captorhinus'] } }, NEUTRE = { dur: 3.6, terre: 1, eau: 1, bouche: .16 }, facon = g => FACON[g.lig?.tiktaalik] ?? NEUTRE;

const petits = { id: 'captorhinus', spec: captorhinus, res: 66, role: 'prey', n: 6, keep: 38, len: [.62, .85], speed: 3.4, walk: .9, sense: 5.5, stamina: .9, value: 7, zone: 'land', turn: 6, acc: 9, zig: .9, rest: .6, near: 5, far: 26, respawn: 10, color: '#e8d6a0' };
export default {
  world,
  player: { spec: dimetrodon, morph: dimetrodonMorph, res: 112, mode: 'ground', len: [2.5, 3.5], speed: 5.1, turn: 2.9, acc: 4, hp: 3, reach: .19, mouthZ: .33, mouthY: .16, stealth: .9, cam: { dist: 1.62, h: .30, pitch: .27, fov: 54, follow: .8, clear: .4 }, ability: { type: 'heat', dur: 3.6, mul: 1.85, cd: 0 } },
  spawn: [
    { id: 'echoue', make: poisson, role: 'item', n: 3, r: .34, lift: .09, near: 6, far: 24, respawn: 11, keep: 44, at: (x, z, g) => { const m = mare(x, z, g), P = g.world.pan; return (m > g.world.mare.r - 1.5 && m < g.world.mare.r + 9) || Math.hypot(x - P.x, z - P.z) < P.r; }, tick: fretille, color: '#ffe2a0' },
    { id: 'enterre', spec: diplocaulus, res: 60, role: 'prey', n: 3, len: [.85, 1.0], speed: 2.5, sense: 0, value: 7, turn: 4, near: 4, far: 14, respawn: 12, at: (x, z, g) => { const m = mare(x, z, g), P = g.world.pan; return (m > g.world.mare.r - 1 && m < g.world.mare.r + 7) || Math.hypot(x - P.x, z - P.z) < P.r - 2; }, think: terre, color: '#d8c070' },
    petits,
    { id: 'nageur', spec: diplocaulus, res: 60, role: 'prey', n: 3, len: [1.15, 1.4], speed: 4.0, walk: 1.1, sense: 5, stamina: 1.3, value: 9, zone: 'water', minDepth: .28, mode: 'swim', turn: 4, near: 8, far: 44, respawn: 18, color: '#7fe0d0' },
    { id: 'libellule', spec: meganeuropsis, res: 60, role: 'prey', n: 3, len: [.75, .9], speed: 7, sense: 0, value: 9, mode: 'air', vole: true, turn: 7, acc: 7, near: 6, far: 34, respawn: 12, at: (x, z, g) => mare(x, z, g) < g.world.mare.r + 14, edible: (g, b) => b.vol === 'pose' && (b.c.rest || 0) > .4, think: vole, color: '#9fe8d8' },
    { id: 'eryops', spec: eryops, res: 76, role: 'neutral', n: 2, len: 2.35, speed: 4.4, walk: .7, charge: 3.0, dmg: 1, hp: 2, value: 13, zone: 'land', turn: 1.05, near: 13, far: 34, respawn: 15, at: (x, z, g) => mare(x, z, g) < g.world.mare.r + 22, think: garde, color: '#d8a860' },
    { id: 'rival', spec: rival, res: 78, role: 'predator', n: 1, len: 3.5, speed: 6.0, walk: 1.5, sense: 14, stamina: 4, dmg: 1, value: 20, from: .16, zone: 'land', turn: 1.9, acc: 3, near: 24, far: 40, respawn: 24, hp: 2 },
    { id: 'edaphosaure', spec: edaphosaurus, res: 72, role: 'neutral', n: 4, len: [2.7, 3.1], speed: 2.4, walk: .6, hp: 2, value: 16, respawn: 20, zone: 'land', herd: true, herdR: 9, turn: .8, near: 14, far: 34, keep: 90, noAim: true }
  ],
  depart(g, w) { const F = facon(g); if (!F.start) return null; for (const d of this.spawn) if (F.n[d.id] !== undefined) d.n = F.n[d.id]; let [x, z] = F.start; const M = w.mare, l = Math.hypot(M.x - x, M.z - z); if (F.eau > 1) for (let k = 0; k < 40 && w.hAt(x, z) > M.y - .25; k++) { x += (M.x - F.start[0]) / l * .15; z += (M.z - F.start[1]) / l * .15; } /* jusqu'à 25 cm d'eau */ return { start: [x, z], yaw: Math.atan2(x - M.x, z - M.z) }; }, // dos à la mare, ou les pattes dedans et face à la berge
  setup(g) {
    const F = facon(g); this.player.ability.dur = F.dur; this.player.mouthY = F.bouche;
    g.dim = { a: .15, zoom: 1, repos: 0, regard: 0, st: -1, fait: false, brouillard: 0, plein: false, dit: 0 }; g.camFn = cam; g.player.c.heat = 0; g.dim.chauffe = [[eryops, 76], [rival, 78], [meganeuropsis, 60]].map(([s, q], i) => { const k = new Creature(s, { res: q, cull: false }); k.obj.scale.setScalar(.2); k.obj.position.copy(g.player.pos).add(v.set(i * .3, -2.5, 0)); g.scene.add(k.obj); return k; });
    const c = g.player.c; // (au-dessus : compile les shaders des espèces tardives pendant l'intro, pas en pleine chasse)
    c.onStep = (L, q) => { const p = g.player, wet = g.world.hAt(q.x, q.z) < g.world.mare.y; if (p.sp < 1.5 && !wet) return; g.fx.burst(v.copy(q).setY(wet ? g.world.mare.y : q.y + .04), wet ? { n: 5, color: '#c8fff4', speed: 1.1, up: 1.5, grav: 7, size: .07, life: .5, add: false } : { n: p.ab.t > 0 ? 5 : 2, color: '#b48a6c', speed: .6, up: .5, size: .20, life: .8, add: false, alpha: .28, growS: 1.8 }); g.sfx(wet ? 'splash' : 'step', { size: .3 }); };
  },
  tick(g, dt, S) {
    const p = g.player, D = g.dim; if (!p || !D || S === 'evolve') return; if (S === 'play' && !g.camFn) { D.a = 0; g.camFn = cam; } if (D.chauffe && !D.froid && (D.im = (D.im || 0) + 1) > 8) { D.froid = true; D.chauffe.forEach(k => k.obj.visible = false); } { // falaises : on longe la paroi au lieu de la grimper
      const w = g.world, q = p.pos, L = D.der ??= q.clone(), mx = q.x - L.x, mz = q.z - L.z; if (mx * mx + mz * mz < 9) { const gx = (w.hAt(q.x + .7, q.z) - w.hAt(q.x - .7, q.z)) / 1.4, gz = (w.hAt(q.x, q.z + .7) - w.hAt(q.x, q.z - .7)) / 1.4, G2 = gx * gx + gz * gz, up = mx * gx + mz * gz; D.mur = G2 > .5 && up > 0 ? (D.mur || 0) + dt : Math.max(0, (D.mur || 0) - dt * .5); if (G2 > .5 && up > 0 && !(D.mur > 1.1 && facon(g).start)) { /* bute depuis une seconde : il grimpe */ q.x -= gx * up / G2 * 1.05; q.z -= gz * up / G2 * 1.05; } } { const r = Math.hypot(q.x, q.z); if (r > 76) { q.x *= 76 / r; q.z *= 76 / r; if (S === 'play' && !D.loin) { D.loin = true; g.ui.hint?.('Que du sable par là. La vie est autour de la mare.'); } } else if (r < 60) D.loin = false; } L.copy(q); }
    const c = p.c, ch = p.ab.charge, k = D.brouillard; D.repos = p.sp < .5 ? D.repos + dt : 0;
    for (const d of g.stage.spawn) if (d.value) d.value = (d.v0 ??= d.value) * lerp(1.05, .95, g.growth);
    petits.speed = lerp(3.0, 6.2, smooth(.15, .8, g.growth)); petits.stamina = lerp(.6, 1.3, g.growth); petits.sense = lerp(3, 7, g.growth) * (1 - .6 * k); { const s = g.stage.spawn, id = q => s.find(d => d.id === q); garnir(g, dt, D.gm ??= (facon(g).mange ?? ['captorhinus', 'echoue', 'enterre']).map(id), D.gg ??= ['nageur', 'eryops', 'edaphosaure'].map(id), { min: 4, lot: [3, 5], de: 7, a: 14, deG: 12, aG: 20, ecart: 2.6, pause: 2.2, max: 24, nuage: '#b48a6c' }); degager(g, dt); } { const F = facon(g), M = g.world.mare, eau = M.y - g.world.hAt(p.pos.x, p.pos.z) > .12; D.eau = damp(D.eau || 0, eau ? 1 : 0, 5, dt); p.def.speed = (5.1 + 1.9 * g.growth) * lerp(F.terre, F.eau, D.eau); if (F.start) { c0(p, F, D, g, dt, eau); if (S === 'play' && !D.dep && g.tv > 5) { D.dep = true; g.dire('depart'); } } } // le jour se réchauffe : tout le monde accélère
    { const m = g.mut.metabo || 0; if (m && p.sp < .5 && k < .4) p.ab.charge = clamp(p.ab.charge + dt * .22 * m); } // voile géante : chauffe plus vite
    if (S === 'intro') p.ab.charge = Math.min(p.ab.charge, clamp((g.introT || 0) * 1.15)); // la voile se remplit sous nos yeux
    if (S === 'play') { // braises qui montent de la voile, éclat à pleine charge
      const chaud = D.repos > .25 && ch < 1 && k < .4; if ((chaud && Math.random() < dt * 16) || (p.ab.t > 0 && Math.random() < dt * 34)) { const u = rnd(-.20, .20) * p.len, s = Math.sin(p.yaw), q = Math.cos(p.yaw); g.fx.burst(v.set(p.pos.x + s * u, p.pos.y + p.len * rnd(.24, .44), p.pos.z + q * u), { n: 1, color: '#ff8a34', speed: .25, up: .8, size: .085, life: .8, spread: .15, drag: 1 }); }
      if (ch >= .995 && !D.plein && p.ab.t <= 0) { D.plein = true; g.sfx('beat'); g.fx.ring(v.copy(p.pos).setY(p.pos.y + .15), { r: p.len * 1.1, color: '#ff9a4a', dur: .7, alpha: .4 }); if (D.dit++ < 2) g.ui.hint?.('Voile brûlante. Lâche ta chaleur et fonce.'); } if (ch < .6) D.plein = false;
      if (!D.fait && g.growth >= .46 && (!g.danger || g.growth >= .56 || (D.att = (D.att || 0) + dt) > 5)) tempete.start(g);
    }
    if (S === 'play' || S === 'dead') tempete.run(g, dt);
  },
  on: { revanche(g) { g.ui.say?.('Il t’a couru après toute ta jeunesse. Bon appétit.', 4); }, chase(g, b) { if (b.d.id === 'rival') { g.sfx('call', { size: 1.3 }); if (!g.dim.vu) { g.dim.vu = true; g.ui.say?.('Plus vieux, plus gros, et il a faim. Brûle ta chaleur.', 4); } } else if (b.d.id === 'eryops' && !g.dim.ery) { g.dim.ery = true; g.ui.hint?.('Il mord de face. Passe derrière lui.'); } } },
  onFull(g) { const D = g.dim, fin = () => { tempete.stop(g); D.a = 0; }; if (D.st < 0) return fin(); D.st = Math.max(D.st, 19.4); return new Promise(ok => g.after(2.4, () => { fin(); ok(); })); },
  exit(g) { this.player.speed = 5.1; this.player.ability.dur = NEUTRE.dur; this.player.mouthY = NEUTRE.bouche; tempete.stop(g); g.dim?.chauffe?.forEach(k => k.dispose()); g.camFn = null; g.dim = null; }
};
