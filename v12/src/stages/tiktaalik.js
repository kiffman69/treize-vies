// Étape 6 — Tiktaalik : manger dans l'eau, échapper au grand Holoptychius, puis se hisser sur la rive.
import { debut, aider, festin, semer } from './nage.js'; import { allume } from './fil.js';
import * as THREE from '../../vendor/three.module.js';
import { damp, lerp, smooth, clamp } from '../core/noise.js';
import { SCENES } from '../story.js'; import { std } from '../core/shade.js'; import world from '../worlds/delta.js'; import tiktaalik from '../creatures/tiktaalik.js'; import { holo, petit, bothrio, mille, trigo, scorp } from '../creatures/delta.js';

const v = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S1 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const EAU = { dist: 1.95, h: .27, pitch: .20 }, SURF = { dist: 1.95, h: .26, pitch: .37 }, RIVE = { dist: 1.8, h: .32, pitch: .24 }, SIGNE = { dist: 1.45, h: .22, pitch: .07 };
const gouttes = (g, n, up = 1.4) => { const p = g.player; for (let i = 0; i < n; i++) { const t = Math.random() - .5; v.copy(p.pos); v.x += Math.sin(p.yaw) * p.len * .8 * t; v.z += Math.cos(p.yaw) * p.len * .8 * t; v.y += p.len * .10; g.fx.burst(v, { n: 1, color: '#ffe6cc', speed: .7, up, grav: 7, size: .045, life: .7, add: true, alpha: .8, spread: p.len * .14 }); } };

export default {
  world,
  player: { spec: tiktaalik, res: 118, mode: 'amphib', len: [1.35, 2.3], speed: 6, turn: 4.6, acc: 5.2, hp: 3, reach: .19, mouthZ: .40, mouthY: 0, waterK: 1, landK: .66, swimD: 1.35, clear: .10, sub: .12, cam: { ...EAU, fov: 54, follow: 1, clear: .35, over: .5, introK: 1.7 }, ability: { type: 'dash', dur: .55, cd: 2.1, mul: 2.35, color: '#ffe3bd' } },
  spawn: [
    // — dans l'eau (tailles : chaque palier se lit à l'œil, voir core/gabarits.js)
    { id: 'petit', spec: petit, res: 46, role: 'prey', mode: 'swim', zone: 'water', minDepth: .7, n: 4, near: 5, far: 18, respawn: 13, until: .36, len: [.32, .46], speed: 2.8, walk: .8, sense: 1.8, stamina: .9, zig: .6, turn: 5, band: .6, herd: true, herdR: 5, keep: 36, color: '#ffe0a0' },
    { id: 'bothrio', spec: bothrio, res: 60, role: 'prey', mode: 'swim', floor: true, zone: 'water', minDepth: .8, n: 2, near: 9, far: 24, respawn: 14, len: [1.35, 1.6], speed: 2, walk: .5, sense: 2.6, stamina: 2, keep: 44, color: '#e0b080' },
    { id: 'holo', spec: holo, res: 72, role: 'predator', mode: 'swim', zone: 'water', minDepth: .85, n: 1, near: 16, far: 28, respawn: 16, len: 2.7, hp: 2, speed: 5.6, walk: 1.5, sense: 9, stamina: 3.2, turn: 1.75, acc: 2.6, dmg: .7, band: .5, from: .12, think: traque },
    { id: 'holo2', spec: holo, res: 72, role: 'predator', mode: 'swim', zone: 'water', minDepth: .85, n: 1, near: 22, far: 34, len: 2.9, hp: 2, speed: 5.8, walk: 1.7, sense: 9, stamina: 3.4, turn: 1.7, acc: 2.6, dmg: .7, band: .5, from: .5, think: traque },
    // — sur la rive
    { id: 'mille', spec: mille, res: 72, role: 'prey', zone: 'land', n: 3, near: 7, far: 26, respawn: 13, len: [.62, .78], speed: 1.1, walk: .45, sense: 2, stamina: 2, turn: 2, keep: 46, color: '#ff9a50', think: enroule },
    { id: 'trigo', spec: trigo, res: 84, role: 'prey', zone: 'land', n: 3, near: 6, far: 24, respawn: 13, len: [.44, .56], speed: 2.4, walk: .6, sense: 2.0, stamina: .7, zig: 1, turn: 6, acc: 8, keep: 46, color: '#ffb070' },
    { id: 'scorp', spec: scorp, res: 84, role: 'neutral', zone: 'land', n: 2, near: 10, far: 28, respawn: 14, len: [1.8, 2.1], speed: 2.6, walk: .4, sense: 2.5, stamina: 1, charge: 1.2, turn: 3, acc: 6, dmg: .5, keep: 46, from: .1, color: '#c0e08a', think(b, dt, g) { b.c.arm_ = damp(b.c.arm_ || 0, b.dist < 5 && b.cd <= 0 ? 1 : 0, 6, dt); if (b.dist < 4.5 && !g.vu.scorp && g.player.mode === 'ground') { g.vu.scorp = 1; g.ui.hint?.('Le scorpion pique de face. Laisse-le tranquille, pour l’instant.'); } } }
  ],
  setup(g) {
    debut(g); const Q0 = this.spawn[0]; [[3, 4, .12], [2, 7.5, -.22], [3, 11.5, .2], [2, 15.5, -.1]].forEach(([n, r, a]) => semer(g, Q0, n, r, a, { doux: false, ecart: 1.5 }));
    g.vu = {}; g.signe = 0; g.souffle = false; g.sousEau = true; g.pasK = 0; g.mouille = 0; const c = g.player.def.cam; Object.assign(c, EAU);
    // empreintes dans la vase (comme à Zachełmie)
    const im = g.pas = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), std({ color: '#0d0906', roughness: .7, envMapIntensity: .2, transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 90); im.frustumCulled = false; im.renderOrder = 2; im.userData.noReflect = true; im.receiveShadow = true; for (let i = 0; i < 90; i++) im.setMatrixAt(i, M.makeScale(0, 0, 0)); g.world.add(im);
    g.player.c.onStep = (L, p) => { const h = g.world.hAt(p.x, p.z), P = g.player; if (P.mode !== 'ground') return; g.sfx('step', { size: .4 }); const wet = h < .16; g.fx.burst(p, { n: wet ? 5 : 2, color: wet ? '#ffe2c4' : '#6b4d38', speed: .5, up: .8, grav: 6, size: .05, life: .45, add: false }); if (h < .01) return; const s = P.len * (L.front ? .062 : .044), n = g.world.terrain.normalAt(p.x, p.z, S1); Q.setFromUnitVectors(UP, n); M.compose(v.set(p.x, h + .006, p.z), Q, S1.set(s * 1.1, 1, s * .85)); im.setMatrixAt(g.pasK = (g.pasK + 1) % 90, M); im.instanceMatrix.needsUpdate = true; };
  },
  on: {
    milieu(g, m) { g.sfx('splash'); if (m === 'ground') { g.mouille = 1.6; if (!g.souffle && g.state === 'play') { g.souffle = true; g.signe = 3.4; g.slowmo(.30, 2.1); g.ui.say?.(''); g.ui.say?.(SCENES.air, 5); allume(g, 1.4, .3, .35); g.sfx('choir'); g.player.c.act('roar', 1.5); gouttes(g, 46, 2.2); } } }
  },
  tick(g, dt, S) {
    const p = g.player; if (!p || !g.vu) return; if (S === 'evolve') { p.def.speed = 6; return; } const c = p.def.cam, L = g.R.look, cy = g.camera.position.y; p.def.swimD = Math.max(1.35, p.len * .62); // assez profond pour que la caméra le suive sous l'eau, même adulte
    // caméra : eau / rive / moment signature (plus de recul sur un écran étroit)
    const recul = g.camera.aspect < 1.2 ? clamp(1.15 / g.camera.aspect, 1, 1.8) : 1;
    p.def.speed = 6 + 1.8 * g.growth; // plus grand = plus rapide
    { const Q = this.spawn, eau = p.mode === 'swim'; festin(g, dt, eau ? [Q[0]] : [Q[4], Q[5]], eau ? [Q[1]] : [Q[6]], { loin: 9, r: 12 }); aider(g, dt); }
    if (g.signe > 0) g.signe -= dt / (g.slow || 1); const k = smooth(0, .5, g.signe) * smooth(3.4, 2.9, g.signe), T = p.mode === 'ground' ? RIVE : g.cam.under ? EAU : SURF; for (const q of ['dist', 'h', 'pitch']) c[q] = damp(c[q], lerp(T[q], SIGNE[q], k) * (q === 'dist' ? recul : 1), k > 0 ? 3.2 : 2, dt / (g.slow || 1));
    // franchissement de la surface par l'objectif : film d'eau
    const u = cy < 0; if (u !== g.sousEau) { g.sousEau = u; g.film = 1; if (S === 'play') g.sfx(u ? 'bubble' : 'splash', { size: .5 }); } g.film = damp(g.film || 0, 0, u ? 6 : 3.6, dt / (g.slow || 1));
    if (S !== 'evolve') { L.blur = g.film * .4; L.wave = (u ? .9 : 0) + g.film * 5; L.exposure = damp(L.exposure, (u ? 1.22 : 1.0) + k * .10, 4, dt); L.bloom = .42 + k * .16; }
    if (g.mouille > 0) { g.mouille -= dt; if (Math.random() < .5) gouttes(g, 1, .1); }
  }
};

/** le grand poisson finit sa charge contre la berge quand sa proie est sortie */
function traque(b, dt, g) { const P = g.player; if (b.was && b.state !== 'chase' && P.mode === 'ground' && b.dist < 9) { b.elan = .7; b.c.act('bite', .8); g.kick(.5); g.sfx('splash', { size: 2 }); } b.was = b.state === 'chase';
  if (b.elan > 0) { b.elan -= dt; b.force = { yaw: Math.atan2(P.pos.x - b.pos.x, P.pos.z - b.pos.z), sp: 3.4 }; b.ty = -.3; v.copy(b.pos).setY(.05); v.x += Math.sin(b.yaw) * 1.4; v.z += Math.cos(b.yaw) * 1.4; g.fx.burst(v, { n: 5, color: '#ffe9d6', speed: 2.4, up: 2.6, grav: 9, size: .12, life: .7, add: false, spread: 1.1 }); } else b.force = null; }
/** mille-pattes : s'enroule à l'approche, se déroule après un moment ; un coup de rein l'ouvre */
function enroule(b, dt, g) { const near = b.dist < 1.5 + g.player.len * .45; b.cT = (b.cT || 0) - dt; if (near && !b.curl && b.cT <= 0) { b.curl = true; b.cT = 1.9; if (!g.vu.mille) { g.vu.mille = 1; g.ui.hint?.('Il s’enroule. Trop tard : ta gueule est assez grande.'); } } else if (b.curl && b.cT <= 0) { b.curl = false; b.cT = 2.6; } b.c.curl = damp(b.c.curl || 0, b.curl ? 1 : 0, 9, dt); b.force = b.c.curl > .3 ? { sp: 0 } : null; }
