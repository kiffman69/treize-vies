// Étape 1 — brin d'ARN. Tout est mené par une frise (Q.T = secondes depuis la fin du film) : six captures, un jet qui vise, la copie et son erreur, puis le premier choix, sans menu : suivre sa copie (elle se replie en boucle) ou rester soi (déplié). La suite n'est pas la même. On ne meurt jamais ici : l'eau bouillante casse, elle ne tue pas.
import * as THREE from '../../vendor/three.module.js';
import world from '../worlds/cheminee.js';
import { debut, aider } from './nage.js';
import { angDiff, clamp, lerp, smooth } from '../core/noise.js';
import { arn, Brin, Halos, verre, nucleotideGeo, grappeGeo, BASES, COL, COMP } from '../creatures/micro.js';
const rnd = (a, b) => a + (b - a) * Math.random(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), v = V(), w = V(), pick = a => a[Math.random() * a.length | 0], SEQ = 'GAUCGAAUCGGCAU', CHAUD = '#ffb066';
let mat = null; const vm = () => mat ??= verre({ vc: true, glow: .16, rim: .28, irid: 0, rough: .46, key: 'v', fEmis2: 'totalEmissiveRadiance+=cB*vec3(1.,.55,.30)*pow(1.-nv,1.5)*.30;' });
const mesh = (g, s) => { const m = new THREE.Mesh(g, vm()); m.scale.setScalar(s); m.rotation.set(rnd(0, 6), rnd(0, 6), 0); return m; };
/** une base libre. part = ce qu'elle rapporte (fixe) ; perdu = tombée de ton propre fil : elle te revient, elle ne compte pas */
const nuc = (b, part = 6, o = {}) => ({ id: 'n' + b, nom: 'Nucléotides', role: 'item', base: b, n: 0, part, r: .5, color: COL[b], float: true, bob: .22, band: .6, drift: 0, spin: .7, keep: 95, make: () => mesh(nucleotideGeo(b), 1.45), ...o });
const grappe = { id: 'grappe', nom: 'Grappes', role: 'item', n: 0, part: 9, r: .9, color: CHAUD, float: true, bob: .18, band: .4, drift: 0, spin: .45, keep: 120, make: () => mesh(grappeGeo(), 1.45) };
/** brins rivaux, dans la voie repliée : ils convoitent les mêmes bases ; jamais comestibles */
const rival = { id: 'rival', role: 'neutral', n: 0, edible: false, len: 3.2, speed: 3.6, walk: 1.5, sense: 6, stamina: 1.4, zig: .5, turn: 2.2, acc: 2.4, band: 1, color: '#7f97b8', keep: 90, factory: () => new Brin({ seq: Array.from({ length: 13 }, () => pick(BASES)).join(''), nohead: true, max: 16, gros: 1.1, pal: ['#8294ab', '#62748c', '#46566c'] }),
  think(b, dt, g) { const Q = g.stage.q; let o = null, d0 = 1e9; for (const q of Q.L) { if (q.eaten || q.dead || q.d === grappe && q.dist < 16) continue; const d = Math.hypot(q.pos.x - b.pos.x, q.pos.z - b.pos.z); if (d < d0) { d0 = d; o = q; } } b.force = o ? { yaw: Math.atan2(o.pos.x - b.pos.x, o.pos.z - b.pos.z), sp: d0 < 3 && o.dist < 7 ? .6 : 2.6 } : null; if (!o) return; b.ty = o.pos.y; if (d0 < 1.3 && o.dist > 13 && o.d !== grappe) { o.dead = true; b.c.avale(o.d.base); } } };
/** la copie : brin complémentaire, collé au modèle, puis libre. Elle est menée par l'étape (b.scene) */
const copie = { id: 'copie', role: 'ally', n: 0, len: 1, speed: 9, turn: 3.2, acc: 3, band: 1.2, keep: 200, factory: () => new Brin({ seq: '', off: 2.75, gros: 1.25 }) };
/** taille du corps (donc recul de caméra) selon la jauge ; le replié reste ramassé */
const LONG = [[0, 3.2], [.37, 4.2], [1, 6.3]], COURT = [[0, 3.2], [.37, 3.3], [1, 4.2]], VIT = 6.6;
/** la frise, en secondes depuis la dernière image du film (29,1 s après « Commencer ») */
const F = { prise1: 2.4, prises: [2.4, 5.2, 7.6, 10, 12.4, 14.6], jet1: 6.9, jet2: 11.9, copie: 15.9, jet3: 16.7, ouvre: 19.35, choix: 20.2, tard: 24.6, apres: 38.9 };

export default {
  world,
  gabarit: { p: {}, r: null, k: null, tailles: LONG },
  player: { factory: g => new Brin({ seq: SEQ, shadow: true, k: g?.story?.id === 'toi' ? .66 : 1 }), morph: arn, mode: 'swim', len: [3.2, 6.3], speed: VIT, turn: 4.6, acc: 4.6, hp: 3, reach: .34, clear: .22, drift: .8, swimAt: (g, p, y) => y + (g.stage?.q?.porte || 0), cam: { dist: 2.3, h: .22, pitch: .30, fov: 58, follow: .8, introK: 1.7, clear: .7 }, ability: { type: 'magnet', r: 9, dur: 1.6, cd: 4.6, pull: 32 } },
  spawn: [],
  sansDoree: true,
  setup(g) {
    const G = g.world.geysers; this.h = new Halos(40); g.scene.add(this.h.o); debut(g); g.gab.tailles = LONG; this.player.speed = VIT; G.paix = 30; G.onErupt = p => { if (p.d < 40) g.sfx('fire', { size: 1 }); }; G.onHit = (p, g) => this.casse(g, p); g.serie.max = 6;
    this.q = { T: 0, gr: 0, n: 0, der: 0, L: [], cap: g.world.startYaw, cote: 1, cible: 6, porte: 0, suit: 0, jet: 0, tl: [], nu: 0, n2: 0, lp: 0 };
  },
  plafond: () => 1,
  exit(g) { this.h?.o.removeFromParent(); this.h?.o.geometry.dispose(); this.h = null; mat?.dispose(); mat = null; this.player.speed = VIT; g.world?.geysers && (g.world.geysers.onHit = g.world.geysers.onErupt = null); },

  // ————— où poser les choses
  /** place libre : dans la carte, hors des tours */
  libre(g, x, z, m = 1.4) { return Math.hypot(x, z) < g.world.R * .86 && !g.world.tours.some(o => Math.hypot(o.x - x, o.z - z) < o.r + m); },
  /** le chemin de (x0, z0) à (x, z) est-il dégagé ? */
  voit(g, x0, z0, x, z) { const n = Math.ceil(Math.hypot(x - x0, z - z0) / 1.5); for (let i = 1; i <= n; i++) if (!this.libre(g, lerp(x0, x, i / n), lerp(z0, z, i / n), i === n ? 1.4 : .9)) return false; return true; },
  /** à r unités de A, dans la direction a : la direction dégagée la plus proche */
  vers(g, A, a, r) { for (let q = 0; q < 26; q++) { const k = a + (q % 2 ? 1 : -1) * Math.ceil(q / 2) * .22, x = A.x + Math.sin(k) * r, z = A.z + Math.cos(k) * r; if (this.voit(g, A.x, A.z, x, z)) return { x, z, a: k }; } return { x: A.x + Math.sin(a) * r, z: A.z + Math.cos(a) * r, a }; },
  pose(g, d, x, z, y) { const b = g.add(d, x, z, Math.max(y, g.world.hAt(x, z) + 1)); b.nk = 0; b.ns = b.obj.scale.x; b.obj.scale.setScalar(b.ns * .02); g.eau.nes.push(b); this.q.L.push(b); return b; },
  /** la prochaine base du chemin : en lacets, à la distance qu'il faut pour l'atteindre à la seconde t */
  suivante(g, t, part, y = 5.4) {
    const Q = this.q, P = g.player, A = Q.L.at(-1), an = A && A.dist < 26 && !A.nid && Math.abs(angDiff(g.cam.yaw, Math.atan2(A.pos.x - P.pos.x, A.pos.z - P.pos.z))) < 1 ? A.pos : P.pos, ici = an === P.pos; if (ici) Q.cap = g.cam.yaw; const r = clamp(6.4 * (t - Math.max(Q.T, Q.tl.at(-1) ?? 0)), 6.5, ici ? 19 : 23); Q.cote *= -1; if (!ici) Q.cap += clamp(angDiff(Q.cap, g.cam.yaw), -.5, .5); if (Math.hypot(an.x, an.z) > g.world.R * .6) Q.cap += clamp(angDiff(Q.cap, Math.atan2(-an.x, -an.z)), -.8, .8);
    const L = this.vers(g, an, Q.cap + Q.cote * (ici ? .26 : .5), r); Q.tl.push(t); if (Q.tl.length > 3) Q.tl.shift(); const b = this.pose(g, nuc(BASES[(Q.nu++ * 3 + 1) % 4], part), L.x, L.z, y + rnd(-.5, .7)); b.tc = t; return b; },

  // ————— ce qui casse, ce qui s'ajoute
  casse(g, p) {
    const P = g.player, Q = this.q, c = P?.c; if (!c || P.inv > 0 || g.state !== 'play' || c.n < 9) return; const n = g.voie === 'serre' ? 1 : 3, k = g.calme ? .2 : 1; P.inv = 1.8; Q.coups = (Q.coups || 0) + 1; g.sfx('hurt'); g.sfx('crack'); g.R.look.hurt = .7 * (g.calme ? .5 : 1); g.kick(.5 * k); if (!g.calme) g.slowmo(.4, .22); c.act('hit', .6);
    v.copy(P.pos).sub(w.set(p.x, P.pos.y, p.z)).setY(0); if (v.lengthSq() < .01) v.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); P.push = v.clone().normalize().multiplyScalar(9);
    for (let i = 0; i < n; i++) { const q = c.pop(), o = q.w ?? q.p, b = this.pose(g, nuc(q.b, 0, { perdu: true, bob: .3 }), o.x, o.z, o.y), a = rnd(0, 6.28); Q.L.pop(); b.vel.set(Math.cos(a) * 5 + v.x * 2, 0, Math.sin(a) * 5 + v.z * 2); b.mort = Q.T + 5.6; b.hang = true; b.libreA = Q.T + .8; g.fx.burst(o, { n: 6, color: '#ffd0a0', speed: 2, size: .1, life: .6 }); } g.dire('casse'); g.emit('casse', n); },
  ajoute(c, b, i = 0) { c.pulses.push({ s: -1.5 - i * 5, b, add: true }); },

  // ————— la copie et le choix
  /** une seconde rangée se pose sur la tienne, une base toutes les 0,12 s ; au milieu, une base trop grosse : le barreau ne ferme pas */
  copier(g) {
    const Q = this.q, P = g.player, c = P.c, b = Q.b = g.add(copie, P.pos.x, P.pos.z, P.pos.y), k = b.c, seq = c.nt.map(q => COMP[q.b]), faux = seq.length >> 1; seq[faux] = c.nt[faux].b === 'A' ? 'G' : 'A'; k.lie = c; k.faux = faux; k.gros = c.gros; b.yaw = P.yaw; b.t0 = Q.T; b.eclair = 0; b.coller = true;
    b.scene = (b, dt, g) => { b.pos.copy(P.pos); b.yaw = P.yaw; b.vel.copy(P.vel); const want = Math.min(seq.length, (Q.T - b.t0) / .12 | 0); while (k.n < want) { const i = k.n, m = c.nt[i], gros = i === faux; k.push(seq[i]); const q = k.nt[i]; if (gros) q.gros = 2.1; if (!m) continue; q.p.copy(m.p); m.hot = Math.max(m.hot, .55); g.sfx(gros ? 'crack' : 'perle', { size: .5, serie: i }); if (m.w) g.fx.burst(m.w, gros ? { n: 26, color: '#ffffff', speed: 3.2, size: .16, life: .8 } : { n: 2, color: COL[seq[i]], speed: 1.2, size: .1, life: .4 }); if (gros) b.eclair = 1; } }; },
  /** le lieu de chaque issue : pour la copie, l'ombre au pied d'une tour, à l'opposé de la faille ; devant, une file de bases qui monte dans la lueur */
  lieux(g) {
    const Q = this.q, P = g.player, y = Q.yaw0 = g.cam.yaw, fx = g.world.faille(P.pos.z + 6) - P.pos.x, s = Math.sign(fx * Math.cos(y) - 6 * Math.sin(y)) || 1; let but = null, bs = 1e9, cote = -s; for (const o of g.world.tours) { const dx = o.x - P.pos.x, dz = o.z - P.pos.z, d = Math.hypot(dx, dz), a = angDiff(y, Math.atan2(dx, dz)); if (d < 14 || d > 28 || Math.sign(a) !== cote) continue; const q = Math.abs(Math.abs(a) - .42) * 14 + Math.abs(d - 20) * .4; if (q < bs && Math.abs(Math.abs(a) - .42) < .3) { bs = q; but = { o, a, d }; } }
    const a = y + cote * .384; Q.side = cote; Q.dirC = a; const r = but ? Math.max(13, but.d - but.o.r - 2.2) : 16, ax = but ? y + but.a : a; Q.nid = this.vers(g, P.pos, but ? lerp(a, ax, .6) : a, r);
    for (const [q, d, h] of [[0, 0, 5], [.7, 18, 5.8], [-.7, 21, 5]]) { const L = this.vers(g, Q.nid, a + q, d || .01), b = this.pose(g, grappe, L.x, L.z, h); b.nid = b.hang = true; } /* hang : on ne prend rien avant d'avoir choisi */
    // la file qui monte : son guide nage devant, évite les tours, et les sept bases le suivent
    const L0 = this.vers(g, P.pos, y - cote * .10, 9); Q.guide = { x: P.pos.x + Math.sin(L0.a) * 44, z: P.pos.z + Math.cos(L0.a) * 44, a: L0.a, tr: [], y: 5 }; const G = Q.guide; for (let i = 0; i <= 44; i++) G.tr.push([P.pos.x + Math.sin(L0.a) * i, P.pos.z + Math.cos(L0.a) * i]); { const e = this.bout(g, P.pos, L0.a); G.tr.length = Math.max(12, e | 0); const q = G.tr.at(-1); G.x = q[0]; G.z = q[1]; } G.av = G.tr.length - 1;
    for (let i = 0; i < 7; i++) { const b = this.pose(g, nuc(BASES[(i * 3) % 4], 6.5), P.pos.x, P.pos.z, 5.4); b.file = 11 + i * 7; b.hang = true; } },
  bout(g, A, a) { let r = 4; while (r < 44 && this.libre(g, A.x + Math.sin(a) * r, A.z + Math.cos(a) * r, 1)) r++; return r - 1; },
  /** la file avance : elle fuit doucement devant toi, monte, et tourne sur elle-même */
  colonne(g, dt) {
    const Q = this.q, G = Q.guide, P = g.player; if (!G) return; const L = Q.L.filter(b => b.file !== undefined && !b.eaten && !b.dead); if (!L.length) { Q.guide = null; return; } const pres = Math.min(...L.map(b => b.dist)), vit = Q.T < F.choix ? 0 : pres > 15 ? .8 : lerp(4.4, 2, smooth(9, 16, pres)); G.pas = (G.pas || 0) + vit * dt; const fin = Math.max(...L.map(b => b.file)) + G.pas;
    while (G.tr.length < fin + 2) { const q = G.tr.at(-1); let want = G.a + .10 * Math.sin(G.tr.length * .13); if (Math.hypot(q[0], q[1]) > g.world.R * .62) want += clamp(angDiff(want, Math.atan2(-q[0], -q[1])), -.12, .12); let a = want; for (let k = 0; k < 15; k++) { a = want + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .16; if ([2, 4, 6].every(r => this.libre(g, q[0] + Math.sin(a) * r, q[1] + Math.cos(a) * r, 1.3))) break; } G.a = a; G.tr.push([q[0] + Math.sin(a), q[1] + Math.cos(a)]); }
    for (const b of L) { const s = b.file + G.pas, i = Math.min(G.tr.length - 2, s | 0), f = s - i, A = G.tr[i], B = G.tr[i + 1], t = s * .55 + g.t * .5, r = 1.0; if (Q.attire === b) continue; const ux = B[1] - A[1], uz = A[0] - B[0], x = lerp(A[0], B[0], f) + ux * Math.cos(t) * r, z = lerp(A[1], B[1], f) + uz * Math.cos(t) * r, y = Math.max(5 + .055 * (s - 9) + Math.sin(t) * r, g.world.hAt(x, z) + 1.4); b.pos.x += (x - b.pos.x) * Math.min(1, dt * 5); b.pos.z += (z - b.pos.z) * Math.min(1, dt * 5); b.y0 += (y - b.y0) * Math.min(1, dt * 4); if (Q.T - (b.nee ??= Q.T) < .1) { b.pos.x = x; b.pos.z = z; b.y0 = y; } } },
  /** les deux moitiés sont libres : la copie part vers l'ombre en se refermant */
  separe(g) {
    const Q = this.q, P = g.player, b = Q.b, k = b.c; k.lie = null; for (const q of k.nt) if (q.w) q.p.copy(q.w); k.hd = k.nt[0].p.clone(); k.hk = 3; k.fente = 0; b.coller = false; Q.yaw0 = g.cam.yaw; Q.dirC = Q.yaw0 + Q.side * .384; b.ts = Q.T; b.vit = 9; g.fx.ring(P.pos, { r: 5, color: '#ffe2a8', dur: 1, alpha: .2 }); g.fx.burst(P.pos, { n: 34, color: '#ffe2a8', speed: 3.4, size: .13, life: 1, spread: 2 }); g.sfx('birth');
    b.scene = (b, dt, g) => { const t = Q.T - b.ts, N = Q.nid; k.boucle = smooth(0, .8, t); if (b.adieu !== undefined) return this.adieu(g, b, dt); const ici = Math.hypot(N.x - b.pos.x, N.z - b.pos.z), vu = Q.vu; /* tu la regardes : elle ralentit et tourne la tête vers toi */ b.vit += ((ici < 2.5 ? .4 : vu ? 2.1 : 4.5) - b.vit) * Math.min(1, dt * (t < 1 ? 1.6 : 4)); const a = t < 1.3 ? Q.dirC : Math.atan2(N.x - b.pos.x, N.z - b.pos.z), want = vu ? Math.atan2(P.pos.x - b.pos.x, P.pos.z - b.pos.z) : a; b.vel.set(Math.sin(a) * b.vit, 0, Math.cos(a) * b.vit); b.pos.addScaledVector(b.vel, dt); g.world.collide?.(b.pos, .8); b.pos.y += (5.3 - b.pos.y) * Math.min(1, dt * 1.5); b.yaw += clamp(angDiff(b.yaw, want), -3.2 * dt, 3.2 * dt); }; },
  /** suivre = la garder à moins de 25° de sa route pendant 0,55 s, après avoir vraiment tourné vers elle ; ou l'approcher à moins de 2 unités */
  suivre(g, r) {
    const Q = this.q, P = g.player, b = Q.b, d = g.input.dir, nage = Math.hypot(d.x, d.y) > .1, cap = nage ? P.wantYaw ?? P.yaw : g.cam.yaw, a = Math.atan2(b.pos.x - P.pos.x, b.pos.z - P.pos.z), tourne = Q.side * angDiff(Q.yaw0, cap), D = Math.hypot(b.pos.x - P.pos.x, b.pos.z - P.pos.z); Q.vu = Math.abs(angDiff(cap, a)) < .436 && tourne > .15; Q.suit = Q.vu && Q.T > b.ts + .7 ? Q.suit + r : Math.max(0, Q.suit - r * .6); if (Q.suit >= .55 || D < 2 && Q.T > b.ts + 1 && tourne > .1) this.choisir(g, 'serre'); else if (Q.T >= F.tard) this.choisir(g, 'ample'); },
  choisir(g, cle) {
    const Q = this.q, P = g.player, c = P.c, b = Q.b, k = b.c; if (g.voie || !g.engage(cle)) return; Q.te = Q.T; Q.der = Q.T; for (const q of Q.L) q.hang = false; this.player.speed = VIT; Q.gr = .37; Q.tl = [Q.T]; Q.jet = Q.T + (cle === 'ample' ? 4 : 6.5); g.growth = Math.max(g.growth, Q.gr);
    if (cle === 'serre') { // tu deviens elle : les deux fils échangent leur corps, le tien continue tout droit
      for (const q of ['nt', 'hd', 'boucle', 'spin', 'wob', 'faux']) [c[q], k[q]] = [k[q], c[q]]; c.hk = k.hk = 8; v.copy(P.pos); P.pos.copy(b.pos); b.pos.copy(v); b.yaw = P.yaw; P.vy = 0; b.c.boucle = 0; b.scene = (b, dt) => this.adieu(g, b, dt); g.gab.tailles = COURT; Q.cible = 9; Q.L = Q.L.filter(q => { if (q.file === undefined) return true; q.adieu = true; return false; }); Q.guide = null; g.sfx('perle', { serie: 3 }); g.sfx('evolve');
      for (const s of [-1, 1]) { const L = this.vers(g, Q.nid, Q.dirC + s * 1.1, 13); g.add(rival, L.x, L.z, 5.2); } } else { // tu restes toi : le courant te pousse, trois bases se posent d'un coup
      for (let i = 0; i < 3; i++) this.ajoute(c, BASES[(i * 3 + 2) % 4], i); Q.cible = 10; P.dashT = .7; P.push = V(Math.sin(P.yaw), 0, Math.cos(P.yaw)).multiplyScalar(6); for (const q of Q.L) if (q.nid) q.adieu = true; Q.L = Q.L.filter(q => !q.nid); g.sfx('dash'); g.sfx('choir'); }
    b.adieu = Q.T; for (const q of c.nt) q.hot = 1.2; if (!g.calme) { g.R.look.flash = cle === 'serre' ? .28 : .16; g.kick(.3); } g.fx.ring(P.pos, { r: 6, color: '#ffd9a0', dur: .9, alpha: .25 }); g.fx.burst(P.pos, { n: 40, color: '#ffd9a0', speed: 4, size: .13, life: .9, spread: 1.6 }); },
  /** l'autre moitié ne meurt pas : elle s'éloigne, se copie une fois au loin, et le bleu l'avale */
  adieu(g, b, dt) { const Q = this.q, t = Q.T - b.adieu, a = Q.dirA ??= g.voie === 'serre' ? Q.yaw0 - Q.side * .12 : Q.dirC + Q.side * .15, sp = b.fille ? 4.6 : 4.2; b.vel.set(Math.sin(a) * sp, 0, Math.cos(a) * sp); b.pos.addScaledVector(b.vel, dt); g.world.collide?.(b.pos, .8); b.yaw += clamp(angDiff(b.yaw, a), -2.5 * dt, 2.5 * dt); if (!b.fille && !b.fit && t > 3.2) { b.fit = true; const f = g.add(copie, b.pos.x, b.pos.z, b.pos.y), k = f.c; k.nt = b.c.nt.map(q => ({ ...q, b: COMP[q.b], p: q.p.clone().add(w.set(Math.cos(a) * .8, .2, -Math.sin(a) * .8)), N: q.N.clone(), w: null, hot: 1 })); k.hd = k.nt[0].p.clone(); k.boucle = b.c.boucle; k.gros = b.c.gros; f.fille = true; f.adieu = b.adieu; f.yaw = b.yaw; f.pos.x += Math.cos(a) * 1.4; f.pos.z -= Math.sin(a) * 1.4; f.scene = (f, dt, g) => this.adieu(g, f, dt); for (const q of b.c.nt) q.hot = 1; } if (t > 9 && b.dist > 24 || t > 16) b.dead = true; },

  tick(g, dt, S) {
    const P = g.player, Q = this.q; if (!P || !Q) return; const c = P.c, G = g.world.geysers, vif = S === 'play' || S === 'intro'; if (!vif) return this.halos(g); const r = Math.min(.05, dt / ((g.slow || 1) * (g.arret > 0 ? .08 : 1))), T = Q.T += r;
    if (!Q.parti) { Q.parti = true; g.ui.rate = 1; if (g.plongee?.vus.has('archeen')) g.ui.carte?.classList.remove('on'); /* le film vient de tout dire : pas de carte */ if (!g.camFn && S === 'intro') g.plongee?.brin(); /* partie reprise ou film absent : la même entrée, sans le film */ const a = P.yaw, b = Q.b1 = this.pose(g, nuc('C', 6), P.pos.x + Math.sin(a) * 2 - Math.cos(a) * 4.6, P.pos.z + Math.cos(a) * 2 + Math.sin(a) * 4.6, P.pos.y + .3); b.de = V().copy(b.pos).sub(P.pos); b.hang = true; }
    const libreDe = !c.pose; c.gros += ((g.voie === 'serre' ? 1.05 + .035 * Q.n2 : 1.25) - c.gros) * Math.min(1, r * (libreDe ? 3 : .7)) * (c.pose?.k > .95 ? 0 : 1); c.amp = g.voie === 'ample' ? .46 : .32; if (g.voie === 'serre') c.boucle += (1 - c.boucle) * Math.min(1, r * 6); Q.L = Q.L.filter(b => !b.dead && !b.eaten);
    // sans touche, le brin dérive vers où l'on regarde
    if (g.input.vue && Math.hypot(g.input.dir.x, g.input.dir.y) < .1 && !c.pose) P.yaw += clamp(angDiff(P.yaw, g.cam.yaw), -1, 1) * Math.min(1, dt * 1.6);
    // première capture, garantie : la base passe à une longueur, la tête l'attrape
    if (Q.b1 && !Q.b1.eaten) { const b = Q.b1, k = smooth(.9, F.prise1, T), o = c.nt[0].w ?? P.pos; v.copy(P.pos).add(b.de).lerp(o, k ** 1.5); b.pos.x = v.x; b.pos.z = v.z; b.y0 = v.y; b.dist = Math.max(b.dist, 0); if (T >= F.prise1 && S === 'play') { b.hang = false; g.eat(b); Q.b1 = null; } }
    g.R.look.flash = Math.max(0, (g.R.look.flash || 0) - r * 1.6); if (S === 'play') { this.recycle(g); this.frise(g, r, dt); this.filet(g, dt); }
    this.colonne(g, dt); for (const b of g.beasts) if (b.role === 'item') { if (b.libreA < T) { b.hang = false; b.libreA = undefined; } if (b.mort < T) b.adieu = true; if (b.adieu) { b.hang = true; b.fin = (b.fin ?? 1) - dt / .6; if (b.fin <= 0) b.dead = true; else b.obj.scale.setScalar((b.ns ?? 1) * b.fin); } } else if (b.eclair > .02) b.eclair *= Math.exp(-r * 1.4); this.halos(g); aider(g, dt); },
  frise(g, r, dt) {
    const Q = this.q, T = Q.T, P = g.player, G = g.world.geysers, c = P.c;
    if (!Q.copie) { const dus = F.prises.filter(t => t > 3); while (Q.nu < 5 && Q.L.filter(b => !b.d.perdu && b !== Q.b1).length < 2) this.suivante(g, Math.max(dus[Q.nu], T + 1.2), 6);
      if (T > 6 && !Q.avance && Q.av < .4) { Q.avance = true; g.dire('avance'); } if (P.sp > 2) Q.av = (Q.av || 0) + r; else Q.av ??= 0;
      if (T >= F.jet1 && !Q.j1) { Q.j1 = true; const L = this.vers(g, P.pos, g.cam.yaw - .5 * Q.cote, 10.5); G.jaillis(L.x, L.z, 2.3); }
      if (T >= F.jet2 && !Q.j2) { Q.j2 = true; this.vise(g); } }
    if (T >= F.copie && !Q.copie) { Q.copie = true; Q.gr = .36; for (const b of Q.L) if (!b.d.perdu) b.adieu = true; Q.L = Q.L.filter(b => b.d.perdu); g.growth = Math.max(g.growth, .36); this.player.speed = VIT * .6; this.copier(g); }
    if (Q.copie && !g.voie) {
      if (T >= F.jet3 && !Q.j3) { Q.j3 = true; if (!g.calme) Q.jp = G.jaillis(P.pos.x, P.pos.z, 2.8, true); g.sfx('gronde'); } if (Q.jp && T < F.choix - .3) G.bouge(Q.jp, P.pos.x, P.pos.z); if (T < F.choix + .6) for (const o of g.world.tours) { const x = P.pos.x - o.x, z = P.pos.z - o.z, d = Math.hypot(x, z), e = o.r + 8 - d; if (e > 0) { P.pos.x += x / d * Math.min(3.2, e) * dt; P.pos.z += z / d * Math.min(3.2, e) * dt; } } /* le courant t'écarte des tours : la place pour voir se séparer les deux fils */ Q.porte = g.calme ? 0 : 1.9 * smooth(18.2, 19.4, T) * (1 - smooth(21, 24, T));
      if (T >= F.ouvre - .3 && !Q.nid) this.lieux(g); if (T >= F.ouvre) { const k = Q.b.c; if (!Q.fend) { Q.fend = true; k.cote = Q.side; if (!g.calme) g.slowmo(.45, 1.2); g.sfx('magnet'); } if (k.lie) k.fente = smooth(F.ouvre, F.choix - .05, T); }
      if (T >= F.choix && !Q.libre) { Q.libre = true; this.separe(g); } if (Q.libre) this.player.speed = VIT * lerp(.6, 1, smooth(F.choix + .8, F.choix + 3, T)); /* le temps de les voir partir */ if (T >= 21.9 && !Q.ui) { Q.ui = true; for (const q of ['jauge', 'passe', 'nage']) g.ui.montre?.(q); } if (Q.libre) this.suivre(g, r); if (T > F.choix + 1.7) for (const b of Q.L) if (b.file !== undefined) b.hang = false; /* prendre la file, c'est rester soi */ }
    if (g.voie) {
      Q.porte = Math.max(0, Q.porte - r); if (T >= Q.te + 1.2 && !Q.pv) { Q.pv = true; for (const q of ['jauge', 'passe', 'nage', 'pouvoir']) g.ui.montre?.(q); } if (T >= Math.max(F.apres, Q.te + 9) && !Q.dit) { Q.dit = true; g.dire('apres'); }
      const A = Q.L.filter(b => !b.d.perdu && !b.eaten && !b.dead), reste = Q.cible - Q.n2; if (g.voie === 'ample') { if (!Q.guide) while (A.length < Math.min(2, reste)) A.push(this.suivante(g, Math.max(T + 2.4, (Q.tl.at(-1) ?? T) + 3.4), 6.5, P.pos.y)); } else { const nid = A.filter(b => b.d === grappe).length, bas = A.length - nid, veut = Math.min(2, reste - nid, 6 - (Q.n2 - Q.lp)); if (bas < veut) A.push(this.suivante(g, Math.max(T + 2.4, (Q.tl.at(-1) ?? T) + 3.6), 6)); if (nid < 1 && Q.lp < 3 && reste > 0) { const L = this.vers(g, P.pos, g.cam.yaw, 9); A.push(this.pose(g, grappe, L.x, L.z, 5.4)); } }
      if (T >= Q.jet && reste > 0) { Q.jet = T + (g.voie === 'ample' ? 7 : 9) * (Q.coups > 2 ? 1.8 : 1); /* touché trop souvent : l'eau se calme */ this.vise(g); } } },
  /** un cercle se remplit sous ta route, puis jaillit */
  vise(g) { const P = g.player, d = 1.75, x = P.pos.x + P.vel.x * d + rnd(-.8, .8), z = P.pos.z + P.vel.z * d + rnd(-.8, .8); g.world.geysers.jaillis(x, z, 2.4); g.sfx('gronde'); },
  /** ce que tu as laissé derrière toi revient devant */
  recycle(g) { const Q = this.q, P = g.player; for (const b of Q.L) { if (b === Q.b1 || b === Q.attire || b.d.perdu || b.file !== undefined || b.adieu) continue; const a = Math.abs(angDiff(g.cam.yaw, Math.atan2(b.pos.x - P.pos.x, b.pos.z - P.pos.z))); if (b.dist > (b.nid ? 40 : 34) || !b.nid && b.dist > 8 && a > 1.7) { b.adieu = true; if (!Q.copie) Q.nu--; } } Q.L = Q.L.filter(b => !b.adieu); },
  /** cinq secondes sans rien attraper : la base la plus proche vient à portée */
  filet(g, dt) { const Q = this.q, P = g.player; if (Q.copie && !g.voie) { Q.der = Q.T; Q.attire = null; return; } if (Q.T - Q.der < (Q.aide > 1 ? 2.6 : Q.aide ? 3.6 : 5)) { Q.attire = null; return; } let b = Q.attire; if (!b || b.dead || b.eaten || b.adieu) { b = null; for (const q of Q.L) if (!q.d.perdu && !q.dead && !q.eaten && !q.adieu && (!b || q.dist < b.dist)) b = q; Q.attire = b; } if (!b) return; g.mouth(w); v.copy(w).sub(b.pos); const d = v.length(), s = Math.min(d, dt * (4 + d * .7)); v.multiplyScalar(s / Math.max(d, .001)); b.pos.x += v.x; b.pos.z += v.z; b.y0 += v.y; },
  halos(g) { const Q = this.q, P = g.player, L = []; if (P?.c.hd && !P.c.pose) { v.copy(P.c.nt[0].w ?? P.c.hd); L.push({ pos: v.clone(), col: '#ffb648', size: 1.6, i: .25 }); } for (const b of g.beasts) { if (b.role === 'item' && !b.eaten && b.dist < 60) L.push({ pos: b.pos, col: CHAUD, size: b.d === grappe ? 5 : 2.6, i: (b.d === grappe ? .42 : .18 + .10 * smooth(8, 20, b.dist)) + .05 * Math.sin(g.t * 3 + b.ph) }); if (b.eclair > .02) { const q = b.c.nt?.[b.c.faux]; if (q?.w) { q.hot = Math.max(q.hot, b.eclair); L.push({ pos: q.w, col: '#ffffff', size: 2 + 4 * b.eclair, i: 1.4 * b.eclair }); } } } this.h?.set(L); },
  on: {
    eat(g, b) { const s = g.stage, Q = s.q, c = g.player.c, d = b.d; if (d.perdu) { s.ajoute(c, d.base); g.growth = Q.gr; g.meals--; return; } if (Q.libre && !g.voie) { s.choisir(g, d === grappe ? 'serre' : 'ample'); } Q.n++; Q.der = Q.T; Q.aide = Q.attire === b ? (Q.aide || 0) + 1 : Q.b1 === b ? 0 : Math.max(0, (Q.aide || 0) - 1); if (g.voie) { Q.n2++; if (d === grappe) Q.lp++; } Q.gr = Math.min(1, Q.gr + d.part / 100 + 1e-6); g.growth = Q.copie ? Q.gr : Math.min(Q.gr, .34); /* la phrase de la copie attend la copie */ if (d === grappe) { s.ajoute(c, 'A'); s.ajoute(c, 'G', 1); } else s.ajoute(c, d.base); g.fx.ring(c.nt.at(-1).w ?? g.player.pos, { r: d === grappe ? 2.4 : 1.3, color: '#ffd9a0', dur: .5, alpha: .16 }); }
  }
};
