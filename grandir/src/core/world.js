// Conteneur de monde : construit, éclaire, met à jour et libère un décor.
import * as THREE from '../../vendor/three.module.js';
import { setAtmos } from './shade.js';
import { ouvreLot, reglerTex } from './tex.js';
export class World {
  constructor(def, R) { this.def = def; this.R3 = R; this.group = new THREE.Group(); this.pre = []; this.tick = []; this.R = def.R ?? 120; this.start = [0, 0]; this.startYaw = 0; }
  add(...o) { for (const x of o) if (x) this.group.add(x); return this; }
  build() { { const petit = (this.R3?.q ?? 1) < .7 || typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 700; reglerTex({ taille: petit ? 512 : 1024, aniso: petit ? 2 : 4 }); } /* téléphones et qualité basse : matières en 512 */ this.lot = ouvreLot(this.R3?.r); this.def.build(this); return this; }
  /** matières photo décodées et envoyées à la carte graphique (jamais d'échec ; délai de garde) : await w.pret() avant d'afficher */
  pret(max = 6000) { return Promise.race([this.lot?.pret, new Promise(r => setTimeout(r, max))]); }
  /** met en place atmosphère, ciel d'ambiance, étalonnage */
  enter() { const d = this.def, R = this.R3; setAtmos(d.atmos); R.scene.add(this.group); const L = R.look; Object.assign(L, { exposure: 1, bloom: .3, contrast: 1.2, sat: 1.06, vignette: .32, grain: .03, ao: 1, aoR: undefined, aoMax: undefined, ca: .0008, rays: .5, dof: 0, focus: 6, focusRange: 4, wave: 0, blur: 0, hurt: 0 }); const lk = { ...(d.look || {}) }; if (lk.tint) { L.tint.set(lk.tint); delete lk.tint; } else L.tint.set('#fff'); if (lk.lift) { L.lift.set(lk.lift); delete lk.lift; } else L.lift.set('#000'); Object.assign(L, lk); let sky = null; this.group.traverse(o => { if (o.name === 'sky') sky = o; }); if (sky) R.bakeEnv(sky, d.env ?? 1); R.setShadow(d.shadow ?? 24); return this; }
  hAt(x, z) { return this.terrain ? this.terrain.hAt(x, z) : 0; }
  update(dt, t, game) { if (!this.group.parent) return; /* monde quitté (écran d'évolution) : il ne touche plus au ciel */ for (const f of this.tick) f(dt, t, game); this.def.update?.(this, dt, t, game); }
  prerender(R3, scene, cam) { this.fr = (this.fr || 0) + 1; if (this.fr < 3 || (this.def.reflectEvery ?? 2) > 1 && this.fr % (this.def.reflectEvery ?? 2) && this.fr > 8) return; for (const f of this.pre) f(R3, scene, cam); }
  dispose() { this.lot?.dispose(); this.group.removeFromParent(); this.group.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); o.dispose2?.(); if (o.isInstancedMesh) o.dispose(); }); this.terrain?.tex.dispose(); }
}
/** Obstacles pleins (troncs, rochers) : w.solid(items, rayon) puis collision automatique */
World.prototype.solid = function (items, r = .5) { this.obs ??= new Map(); for (const i of items) { const R = r * (i.s ?? 1); this.obsR = Math.max(this.obsR ?? 0, R); const k = `${Math.floor(i.x / 6)},${Math.floor(i.z / 6)}`; (this.obs.get(k) || this.obs.set(k, []).get(k)).push([i.x, i.z, R]); } return items; };
World.prototype.collide = function (p, rad) { if (!this.obs) return; const a = Math.floor(p.x / 6), b = Math.floor(p.z / 6), n = Math.min(4, Math.ceil(((this.obsR ?? 0) + rad) / 6)); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const o of this.obs.get(`${a + i},${b + j}`) || []) { const dx = p.x - o[0], dz = p.z - o[1], d = Math.hypot(dx, dz), R = o[2] + rad; if (d < R && d > 1e-4) { p.x = o[0] + dx / d * R; p.z = o[1] + dz / d * R; } } };
