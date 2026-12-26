// Le regard : on entre dans l'œil de l'animal qu'on quitte, les paupières se ferment, le temps passe ; elles se rouvrent dans l'œil du suivant, qui voit autrement.
// Trois réglages d'image pilotés ici : L.paup (paupières), L.facette (mosaïque), L.bichro / L.nuit (couleurs). Ils reviennent toujours à zéro.
import * as THREE from '../../vendor/three.module.js';
import { clamp, lerp, smooth, damp } from './noise.js'; import { G } from './shade.js'; import { CALME } from './echelle.js';
const V = () => new THREE.Vector3(), a = V(), b = V(), c = V(), haut = V(), q0 = new THREE.Quaternion(), m = new THREE.Matrix4();
/** œil et direction du regard d'un animal : l'os de la tête s'il en a un, sinon la gueule ; assez en avant pour ne pas filmer l'intérieur du crâne */
export function oeil(g, p, pos, dir) { dir.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)); if (p.c.B?.head) p.c.at('head', pos); else pos.copy(p.pos).addScaledVector(dir, p.len * .3).setY(p.pos.y + p.len * .25); g.mouth(c); const av = Math.max(0, c.sub(pos).dot(dir)); pos.addScaledVector(dir, av * .75 + p.len * .05); pos.y += p.len * .05; const h = g.world.hAt(pos.x, pos.z) + Math.max(.12, p.len * .06); if (pos.y < h) pos.y = h; return pos; }
/** ce que voit chaque œil : champ (degrés) et réglages d'image ; x = 0 au début, 1 à la fin du plan */
const VISIONS = {
  poisson: (L, x) => ({ fov: 84, wave: .9 * (1 - .4 * x), ca: .004, sat: 1.25 }),
  rive: (L, x) => ({ fov: lerp(88, 74, x), wave: .7 * (1 - smooth(.1, .7, x)), sat: 1.1 }), /* l'eau quitte l'œil */
  nuit: (L, x) => ({ fov: 72, nuit: .92 * (1 - smooth(.55, .95, x)), exposure: L.exposure * lerp(1.35, 1, x) }),
  rapace: (L, x) => ({ fov: lerp(74, 20, smooth(.28, .72, x)), contrast: L.contrast * 1.06 }), /* une vue de jumelles */
  rouge: (L, x) => ({ fov: 68, bichro: 1 - smooth(.34, .74, x), sat: L.sat * (1 + .22 * smooth(.4, .8, x)) }), /* le rouge revient */
  humain: () => ({ fov: 58 })
};
export const aDesYeux = s => !!VISIONS[s?.vision];
const CLES = ['paup', 'facette', 'bichro', 'nuit', 'insecte', 'eveil', 'pano'];
export const net = g => { for (const k of CLES) g.R.look[k] = 0; };
/** un battement de paupières : f(t) de 0 à 1 et retour, en d secondes */
const bat = (t, t0, d) => smooth(t0, t0 + d * .38, t) * (1 - smooth(t0 + d * .46, t0 + d, t));

/** fin d'une vie : la caméra plonge dans la tête, l'animal cligne une fois, puis ferme les yeux. Écran noir à la fin (L.paup = 1). */
export function ferme(g, texte) {
  const p = g.player, L = g.R.look, C0 = g.camera, D = texte ? Math.max(3.1, 1 + texte.length * .042) : CALME ? 1.1 : 2.3, p0 = C0.position.clone(), r0 = C0.quaternion.clone(), f0 = C0.fov, vis = V(), dir = V(); let t = 0, son = 0; g.slowmo(.3, D + .2); if (texte) g.ui.say?.(texte, D);
  return new Promise(ok => {
    g.camFn = (C, dt) => { t += dt; oeil(g, p, vis, dir); const k = CALME ? 1 : smooth(0, .95, t), e = k * k; // approche : par le côté, jamais à travers le corps
      a.copy(vis).sub(p0); const l = a.length(); b.set(dir.z, .25, -dir.x).multiplyScalar(p.len * .55 * Math.sin(Math.PI * e)); C.position.lerpVectors(p0, vis, e).add(b); const h = g.world.hAt(C.position.x, C.position.z) + .12; if (C.position.y < h) C.position.y = h;
      m.lookAt(vis, c.copy(vis).add(dir), haut.set(0, 1, 0)); q0.setFromRotationMatrix(m); C.quaternion.slerpQuaternions(r0, q0, smooth(.15, .95, t)); C.fov = lerp(f0, 74, k); C.near = lerp(.08, .04, k); C.updateProjectionMatrix(); p.obj.visible = C.position.distanceTo(vis) > p.len * .32; L.vignette = Math.max(L.vignette, .5 * k);
      const f = D - .62; L.paup = CALME ? smooth(D - .6, D - .1, t) : Math.max(.92 * bat(t, D * .46, .34), smooth(f, D - .08, t)); if (t > D * .46 && son < 1 || t > f && son < 2) { son++; g.sfx('paupiere', { size: son }); }
      if (t >= D) { L.paup = 1; g.camFn = null; ok(); } }; });
}

/** début d'une vie : quelques secondes dans ses yeux, un clignement, et on se retrouve derrière lui. s = fiche de STORY. noir = on part paupières fermées */
export function ouvre(g, s, noir) {
  const p = g.player, L = g.R.look, vision = VISIONS[s.vision]; if (!vision || !p) { net(g); return Promise.resolve(); } const D = CALME ? 1.6 : 3.9, d0 = noir ? 0 : .34, avant = { fov: g.camera.fov }, L0 = {}, vis = V(), dir = V(); let t = -d0, son = 0, dit = false, la = false; g.introT = 1; /* la caméra du jeu est déjà à sa place quand les yeux se rouvrent */
  const rend = () => { for (const k in L0) L[k] = L0[k]; if (la) p.obj.visible = true; la = false; };
  return new Promise(ok => { const fin = g.finRegard = () => { g.finRegard = null; if (g.camFn === f) g.camFn = null; rend(); net(g); g.camera.near = .08; ok(); };
    const f = (C, dt) => { t += dt; if (g.player !== p || !['intro', 'play'].includes(g.state)) return fin(); if (g.state === 'play' && t < D - .3) t = D - .3; /* le joueur a cliqué : on sort tout de suite, par le même clignement */
      const x = clamp(t / D); if (t < 0 || t > D) { /* autour : la caméra du jeu, paupières qui se ferment puis s'ouvrent */ rend(); L.paup = t < 0 ? smooth(-d0, 0, t) : 1 - smooth(D, D + .34, t); g.camFn = null; g.camUpdate(dt); if (t > D + .34) return fin(); g.camFn = f; return; }
      if (!la) { la = true; p.obj.visible = false; } if (!dit && t > .45) { dit = true; g.ui.say?.(s.regard, D - .5); } if (son < 1) { son++; g.sfx('paupiere', { size: .8 }); } if (t > D - .3 && son < 2) { son++; g.sfx('paupiere', { size: 1 }); }
      p.obj.visible = false; oeil(g, p, vis, dir); const y = Math.atan2(dir.x, dir.z) + (CALME ? 0 : .30 * Math.sin((x - .32) * 3.4) * (s.vision === 'rapace' ? .25 : 1)), ta = CALME ? 0 : .05 * Math.sin(t * 1.3) + (s.vision === 'rapace' ? .02 : .04), res = CALME ? 0 : p.len * .012 * Math.sin(t * 2.1);
      C.position.copy(vis); C.position.y += res; const eau = g.world.def.aquatic, wy = G.u.uWaterY.value; if (eau) C.position.y = Math.min(C.position.y, wy - .3); else if (s.vision === 'rive' && C.position.y < wy + .3) C.position.y = lerp(C.position.y, wy + .34, smooth(.22, .5, x)); /* l'œil crève la surface */ C.near = .05; const o = vision({ exposure: L0.exposure ?? L.exposure, contrast: L0.contrast ?? L.contrast, sat: L0.sat ?? L.sat }, x); C.fov = o.fov; for (const k in o) if (k !== 'fov') { if (!CLES.includes(k)) L0[k] ??= L[k]; L[k] = o[k]; } C.updateProjectionMatrix(); C.lookAt(a.copy(C.position).add(b.set(Math.sin(y) * Math.cos(ta), Math.sin(ta), Math.cos(y) * Math.cos(ta)))); C.updateMatrixWorld();
      L.paup = Math.max(1 - (CALME ? smooth(0, .4, t) : lerp(smooth(0, .22, t) * .45, 1, smooth(.34, .95, t))), CALME ? 0 : .8 * bat(t, 1.25, .26), smooth(D - .3, D, t)); g.cam.yaw = p.yaw; };
    g.camFn = f; });
}
