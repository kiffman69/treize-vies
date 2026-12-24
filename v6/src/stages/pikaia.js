// Vie 4 — Pikaia. Manger plancton, vers, Marrella, Waptia ; trilobites blindés sauf juste après la mue ; s'enfouir quand Anomalocaris plonge.
import world, { cliffZ } from '../worlds/cambrien.js'; import pikaia from '../creatures/pikaia.js';
import { anomalocaris, opabinia, trilobite, marrella, waptia, ottoia, hallucigenia, wiwaxia } from '../creatures/cambrien.js';
import { THREE, std, clamp, lerp, smooth, fbm2 } from '../core/env.js'; import { damp } from '../core/noise.js'; import { merge, limb } from '../core/flora.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), v = V(), rnd = (a, b) => a + (b - a) * Math.random(), S = {};
const CAM = { dist: 2.2, h: .26, pitch: .22, fov: 60, clear: .38, follow: .9 }, CACHE = { dist: 3.1, h: 1.25, pitch: -.30, fov: 68 };

// ————— objets procéduraux (gardés d'une partie à l'autre)
let kit; const K = () => kit ??= (() => {
  const glow = (c, e, k) => std({ color: c, roughness: .25, transparent: true, opacity: .92, depthWrite: false }, { key: 'plk', uniforms: { gC: { value: new THREE.Color(e).multiplyScalar(k) } }, vPos: 'transformed*=1.+.07*sin(uTime*3.+modelMatrix[3].x*3.);', fPars: 'uniform vec3 gC;', fEmis: '{ float nv=saturate(dot(normalize(vViewPosition),normal)), fr=pow(1.-nv,2.2); vec4 q=texture(uN3,vWPos*2.6); float no=smoothstep(.80,.97,nv)*smoothstep(.25,.6,q.r); totalEmissiveRadiance+=gC*(.05+fr*.55+no*.40); diffuseColor.a=clamp(.16+fr*.75+no*.6,0.,.92); }' }), sp = (r, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
  const etoile = [sp(.42, 16, 12)]; for (let i = 0; i < 22; i++) { const y = 1 - (i + .5) / 11, a = i * 2.399, k = Math.sqrt(1 - y * y), d = V(Math.cos(a) * k, y, Math.sin(a) * k); etoile.push(limb([d.clone().multiplyScalar(.38), d.clone().multiplyScalar(.7), d.clone().multiplyScalar(1.05)], t => .055 * (1 - t * .8), 5, 3)); }
  const larve = [sp(.5, 14, 10).scale(1, .7, 1.2)]; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; larve.push(limb([V(Math.cos(a) * .42, -.1, Math.sin(a) * .5), V(Math.cos(a) * .7, -.42, Math.sin(a) * .8), V(Math.cos(a) * .62, -.95, Math.sin(a) * .75)], t => .045 * (1 - t * .7), 5, 5)); }
  const chaine = [0, 1, 2, 3, 4].map(i => sp(.34 - i * .035, 10, 8).translate(Math.sin(i * .9) * .16, Math.cos(i * .7) * .1, (i - 2) * .46));
  const g = [etoile, larve, chaine].map(l => { const m = merge(l); m.userData.keep = true; return m; }), m = [glow('#ffb347', '#ffb64a', 1.5), glow('#ff8fa0', '#ff8c9c', 1.3), glow('#c8ff9a', '#b8f27a', 1.1)];
  // cratère de terrier et monticule de sable
  const cr = new THREE.LatheGeometry([[.085, -.12], [.095, .0], [.13, .055], [.20, .045], [.32, .012], [.44, -.05]].map(q => new THREE.Vector2(...q)), 22), mo = new THREE.SphereGeometry(1, 40, 16, 0, 6.283, 0, 1.6), p = mo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) * (1 + .25 * fbm2(x * 3, z * 3 + 4, 3)) + fbm2(x * 7, z * 7, 2) * .12 * (1 - x * x - z * z)); } mo.computeVertexNormals(); cr.userData.keep = mo.userData.keep = true;
  const sable = std({ color: '#8d7f67', roughness: .95, side: THREE.DoubleSide }, { key: 'sableP', fColor: '{ vec4 a=texture(uN3,vWPos*.9),b=texture(uN3,vWPos*3.1); diffuseColor.rgb*=.62+.45*a.r+.35*b.a; }', fNormal: 'normal=bumpN(normal,texture(uN3,vWPos*2.3).r*.02,1.);' });
  const mue = std({ color: '#f2ddb0', roughness: .35, transparent: true, opacity: .5, side: THREE.DoubleSide }, { key: 'mueP' });
  return { g, m, cr, mo, sable, mue };
})();

// ————— comportements
/** pose un marcheur sur la vase (y0 = bas du modèle) */
const pose = (b, g, y0) => { if (!b.fl) { b.fl = 1; b.c.mesh.position.y = -.16 * b.c.P.ext - y0; } b.ty = g.world.hAt(b.pos.x, b.pos.z) - 1; };
/** proie : attirée quand tu es sous le sable (embuscade) */
const appat = (b, g) => { const P = g.player; b.force = P.hidden && b.state !== 'flee' && b.dist < 12 && b.dist > .8 ? { yaw: Math.atan2(P.pos.x - b.pos.x, P.pos.z - b.pos.z), sp: 1.8 } : null; };
const ver = (b, dt, g) => { if (!b.w) { b.w = { out: true, t: rnd(2, 6), s: 0 }; const m = new THREE.Mesh(K().cr, K().sable); m.receiveShadow = true; m.position.y = -.17; m.scale.setScalar(1.05); b.obj.add(m); } const P = g.player, w = b.w; b.ty = g.world.hAt(b.pos.x, b.pos.z) - 1; b.force = { yaw: b.yaw, sp: 0 }; w.s = b.dist < 3.6 && !P.hidden && P.sp > 1.5 ? w.s + dt : 0; w.t -= dt; if (w.out && w.s > .75) { w.out = false; w.t = rnd(2, 3.2); g.fx.burst(v.copy(b.pos).setY(b.pos.y + b.len * .1), { n: 8, color: '#b5a684', speed: .8, up: .6, size: .16, life: .8, add: false, alpha: .5 }); } else if (w.t <= 0) { w.out = !w.out; w.t = w.out ? rnd(4, 8) : rnd(1.2, 2.2); } b.c.sinkW = w.out ? 0 : 1; };
const tri = (b, dt, g) => { pose(b, g, -.035); const P = g.player, c = b.c; b.molt ??= rnd(5, 16); if (g.growth > .22 && !b.soft) b.molt -= dt; b.softT = Math.max(0, (b.softT || 0) - dt); if (b.soft && b.softT <= 0) { b.soft = false; b.molt = rnd(14, 26); }
  if (!b.soft && b.molt <= 0 && b.dist < 22 && !(c.rollW > 0)) { b.soft = true; b.softT = 15; const m = new THREE.Mesh(c.P.geo, K().mue); m.position.copy(b.obj.position); m.position.y += c.mesh.position.y * b.obj.scale.x; m.rotation.copy(b.obj.rotation); m.scale.copy(b.obj.scale).multiplyScalar(1.04); g.scene.add(m); S.mues.push({ m, t: 24 }); g.fx.burst(b.pos, { n: 14, color: '#ffeec2', speed: 1, up: .7, size: .12, life: 1 }); if (!S.dMue) { S.dMue = 1; g.ui.hint?.('Un trilobite vient de muer : pendant quelques secondes, il est mou.'); } }
  c.fx.value.w = damp(c.fx.value.w, b.soft ? .5 : 0, 3, dt); const near = !b.soft && !P.hidden && b.dist < P.len * .6 + b.len * .5 + (c.rollW ? 1.1 : .3); c.rollW = near ? 1 : 0; b.force = near ? { yaw: b.yaw, sp: 0 } : b.soft ? { yaw: b.dist < 6 ? Math.atan2(b.pos.x - P.pos.x, b.pos.z - P.pos.z) : b.yaw, sp: 1.0 } : null;
  if (near && b.dist < P.len * .42 + b.len * .36 && P.pos.y - b.pos.y < 1 && !(b.clac > g.t)) { b.clac = g.t + 1.6; g.sfx('crack'); P.push = V(P.pos.x - b.pos.x, 0, P.pos.z - b.pos.z).normalize().multiplyScalar(3.4); if (!S.dBli) { S.dBli = 1; g.ui.hint?.('Blindé. Attends qu’il change de carapace.'); } } };

/** Anomalocaris : patrouille haut, s'annonce bras ouverts, plonge ; si tu disparais, il te passe dessus au ras du sable */
const chasseur = (b, dt, g) => { const P = g.player, W = g.world, c = b.c, hP = W.hAt(P.pos.x, P.pos.z), h = W.hAt(b.pos.x, b.pos.z), toP = Math.atan2(P.pos.x - b.pos.x, P.pos.z - b.pos.z); b.d.sense = g.growth < .2 ? 0 : 15 + g.growth * 4; let grab = 0, feel = 0;
  if (b.state === 'chase') { b.over = null; if (!b.hunt) { b.hunt = true; b.wind = S.vu ? .8 : 1.25; g.sfx('call', { size: 3 }); g.kick(.3); if (!S.vu) { S.vu = 1; g.ui.hint?.('Il plonge sur toi. Enfouis-toi !'); } } b.wind -= dt; grab = b.wind > 0 || b.dist < 7 ? 1 : .35; b.force = b.wind > 0 ? { yaw: toP, sp: 1.4 } : null; }
  else { if (b.hunt && P.hidden && b.dist < 32 && !b.over) { b.over = { t: 0, past: 0, x: P.pos.x, z: P.pos.z, sig: !S.sig }; if (!S.sig) { S.sig = 1; S.sigT = 0; } } b.hunt = false;
    if (b.over) { const o = b.over, dx = o.x - b.pos.x, dz = o.z - b.pos.z, d = Math.hypot(dx, dz); o.t += dt; feel = 1; grab = .55; b.cd = Math.max(b.cd, 4); if (!o.past && (d < 1.3 || o.t > 3.4)) { o.past = .001; o.yaw = b.yaw; } if (o.past) o.past += dt; b.force = o.past ? { yaw: o.yaw + Math.sin(o.past * 2) * .1, sp: o.past < 1.3 ? 3.0 : 7 } : { yaw: Math.atan2(dx, dz), sp: clamp(d * 1.25, 3.0, 9.5) }; b.ty = hP + (o.past > 1.3 ? 6 : 2.15 + b.len * .06);
      if (P.hidden && o.past < (o.sig ? 1.35 : .5) && o.t < 5) P.ab.t = Math.max(P.ab.t, .2); if (d < 9) { S.near = 1; if (Math.random() < dt * 26) g.fx.burst(v.set(b.pos.x + rnd(-1.6, 1.6), h + .15, b.pos.z + rnd(-1.6, 1.6)), { n: 2, color: '#a8997a', speed: .9, up: .5, size: .5, life: 1.5, add: false, alpha: .30, growS: 1.6 }); if (!o.boom && d < 4) { o.boom = 1; g.kick(.5); g.sfx('wing', { size: 4 }); if (o.sig) g.slowmo(.55, 1.5); } }
      if (o.past > 2.6) { if (o.sig) g.ui.say?.('Il t’a cherché. Il n’a rien vu. Rester mou et discret, ça marche.', 5); b.over = null; b.force = null; b.want = o.yaw; b.t = 4; b.cd = rnd(5, 8); } }
    else { b.force = null; b.ty = h + 6.6 + Math.sin(g.t * .35 + b.phase) * 1.1; if (!S.omb && !S.vu && b.dist < 9 && g.state === 'play') { S.omb = 1; g.ui.say?.('Une ombre. Ne lève pas la tête.', 3.5); } } }
  c.grab = damp(c.grab || 0, grab, 5, dt); c.feel = damp(c.feel || 0, feel, 4, dt); };

const chass = (o) => ({ spec: anomalocaris, res: 78, role: 'predator', speed: 8.8, walk: 3.4, stamina: 5.5, turn: 1.7, acc: 2.4, dmg: 1, keep: 95, think: chasseur, ...o });
export default {
  world,
  player: { spec: pikaia, mode: 'swim', len: [1.25, 2.05], speed: 6.3, turn: 6.2, acc: 5, hp: 3, reach: .36, mouthZ: .40, mouthY: 0, clear: .10, stealth: .95, cam: { ...CAM }, ability: { type: 'hide', dur: 2.3, cd: 2.2, color: '#b3a484' } },
  spawn: [
    { id: 'plancton', role: 'item', n: 14, r: .20, value: 5, float: true, band: .7, bob: .22, drift: .22, spin: .5, near: 3.2, far: 28, respawn: 15, color: '#ffce7a', tick: (b, dt, g) => { const P = g.player; if (b.dist < 2 && !P.hidden) { g.mouth(v).sub(b.pos); b.vel.addScaledVector(v.normalize(), dt * 19); } if (b.pos.z > cliffZ(b.pos.x) - 4) b.dr.z = Math.min(b.dr.z, -.2); }, make: r => { const k = K(), i = r() * 3 | 0, m = new THREE.Mesh(k.g[i], k.m[i]); m.scale.setScalar(.15 + r() * .07); m.rotation.set(r() * 6, r() * 6, 0); return m; } },
    { id: 'waptia', spec: waptia, res: 52, role: 'prey', n: 6, len: [.42, .56], speed: 6.7, walk: 1.5, sense: 5.5, stamina: 2, zig: 1.2, turn: 7, acc: 8, value: 5, herd: true, herdR: 2.4, band: .55, near: 9, far: 24, respawn: 18, rest: .15, color: '#ffb070', think: (b, dt, g) => appat(b, g) },
    { id: 'marrella', spec: marrella, res: 56, role: 'prey', n: 4, len: [.58, .72], speed: 7.4, walk: 1.2, sense: 6, stamina: 1.5, zig: 1, turn: 6, acc: 9, value: 7, floor: true, near: 8, far: 26, respawn: 18, color: '#d8a8ff', think: (b, dt, g) => { appat(b, g); b.ty = g.world.hAt(b.pos.x, b.pos.z); } },
    { id: 'ver', spec: ottoia, res: 60, role: 'prey', n: 5, len: [.62, .95], speed: 0, walk: 0, sense: 0, value: 8, near: 7, far: 26, respawn: 15, floor: true, color: '#ff9a80', edible: (g, b) => (b.c.sinkV ?? 0) < .4, think: ver },
    { id: 'trilobite', spec: trilobite, res: 40, role: 'neutral', n: 3, len: [.85, 1.15], speed: 1, walk: .75, turn: 1.4, floor: true, value: 13, near: 5, far: 26, respawn: 18, color: '#ffe6b0', edible: (g, b) => !!b.soft, think: tri },
    { id: 'opabinia', spec: opabinia, res: 76, role: 'neutral', n: 1, len: 1.9, speed: 2.4, walk: 1.5, turn: 1.4, band: .5, near: 10, far: 22, respawn: 20, keep: 50 },
    { id: 'hallu', spec: hallucigenia, res: 70, role: 'neutral', n: 2, len: [.95, 1.15], speed: .5, walk: .4, turn: .9, floor: true, near: 6, far: 18, respawn: 18, keep: 45, think: (b, dt, g) => pose(b, g, 0) },
    { id: 'wiwaxia', spec: wiwaxia, res: 46, role: 'neutral', n: 2, len: [.95, 1.3], speed: .3, walk: .15, turn: .5, floor: true, near: 6, far: 24, respawn: 18, keep: 50, think: (b, dt, g) => pose(b, g, .02) },
    chass({ id: 'anomalo', n: 1, len: 7.6, near: 22, far: 30, respawn: 30 }), chass({ id: 'anomalo2', n: 1, len: 6.2, from: .66, near: 30, respawn: 32, speed: 9 })
  ],
  setup(g) { Object.assign(S, { bury: 0, was: false, mues: [], vu: 0, sig: 0, omb: 0, dMue: 0, dBli: 0, near: 0, pret: 0 }); g.stage.player.cam = { ...CAM }; const m = S.mo = new THREE.Mesh(K().mo, K().sable); m.receiveShadow = true; m.visible = false; g.scene.add(m);
    { const G = new THREE.Group(); G.add(new THREE.Mesh(K().mo, K().sable), new THREE.Mesh(K().cr, K().mue)); try { g.R.r.compile(G, g.camera, g.scene); } catch { } } },
  tick(g, dt, St) {
    const p = g.player, W = g.world, c = g.stage.player.cam; if (!p || !S.mo) return;
    if (!S.pret) { S.pret = 1; const vu = new Set(); for (const b of g.beasts) if (b.c && !vu.has(b.d.spec)) { vu.add(b.d.spec); try { g.R.r.compile(b.obj, g.camera, g.scene); } catch { } } } // matières prêtes pendant le fondu : pas d'à-coup quand l'Anomalocaris entre dans le champ
    const h = W.hAt(p.pos.x, p.pos.z), hid = p.hidden && St === 'play';
    W.def.swimY = damp(W.def.swimY, h + 1.05 + Math.sin(g.t * .5) * .25, 2.5, dt); // on nage en suivant le relief
    if (S.was && !hid) { g.fx.burst(v.set(p.pos.x, h + .1, p.pos.z), { n: 30, color: '#b3a484', speed: 1.8, up: 1.1, size: .3, life: 1.2, add: false, alpha: .5, growS: 1.4, spread: p.len * .5 }); if (St === 'play') p.push = V(Math.sin(p.yaw), 0, Math.cos(p.yaw)).multiplyScalar(5); if (St === 'play') for (const b of g.beasts) if (b.role === 'prey' && b.dist < 3.6 && b.d.speed) { b.stun = .6; b.stam = Math.min(b.stam, .4); } g.sfx('splash'); }
    S.was = hid; S.bury = damp(S.bury, hid ? 1 : 0, hid ? 8 : 6, dt); p.c.bury = S.bury; const k = S.bury;
    if (k > .01) { p.pos.y = lerp(p.pos.y, h - p.len * .028, smooth(0, .9, k)); p.obj.rotation.x *= 1 - k; p.obj.rotation.z *= 1 - k; }
    const m = S.mo; m.visible = k > .05; if (m.visible) { m.position.set(p.pos.x - Math.sin(p.yaw) * p.len * .1, h - .03, p.pos.z - Math.cos(p.yaw) * p.len * .1); m.rotation.y = p.yaw; m.scale.set(p.len * .19, p.len * .085 * k, p.len * .50); }
    S.camK = damp(S.camK || 0, S.near && hid ? 1 : hid ? .12 : 0, hid ? 2.6 : 3, dt); for (const q of ['dist', 'h', 'pitch', 'fov']) c[q] = lerp(CAM[q], CACHE[q], S.camK); if (g.camera.aspect < 1) c.dist *= 1.28; if (!hid) S.near = 0;
    for (let i = S.mues.length - 1; i >= 0; i--) { const u = S.mues[i]; if ((u.t -= dt) <= 0) { u.m.removeFromParent(); S.mues.splice(i, 1); } }
  },
  exit(g) { S.mo?.removeFromParent(); S.mues?.forEach(u => u.m.removeFromParent()); S.mues = []; S.mo = null; }
};
