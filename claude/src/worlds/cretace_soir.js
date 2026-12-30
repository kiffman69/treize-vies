// Hell Creek, le dernier soir : même plaine que cretace.js, soleil couchant sur la rivière, l'étoile de trop plantée au-dessus. Un couloir dégagé file du départ (lisière) jusqu'à l'eau.
import cretace from './cretace.js'; import { THREE } from '../core/env.js';
const YAW = 2.6;
/** l'axe de la mission : du départ à la rivière, droit vers l'étoile */
export const AZ = YAW - .26, AXE = [Math.sin(AZ), Math.cos(AZ)];
/** le long de l'axe, l'origine du décor est à 0 : départ à -83, T. rex à -28, berge vers +22 */
export const surAxe = (t, cote = 0) => [AXE[0] * t + AXE[1] * cote, AXE[1] * t - AXE[0] * cote];
const dansCouloir = (x, z, h, r = 0) => { const t = x * AXE[0] + z * AXE[1], c = Math.abs(x * AXE[1] - z * AXE[0]); return t > -96 && t < 70 && c < (h > 6 ? 11 : h > 1.6 ? 5.5 : 1.6) + r; };
export default {
  ...cretace, id: 'cretace_soir', shadow: 26, env: 1.15,
  atmos: { ...cretace.atmos, sunDir: [Math.sin(AZ - .30), .175, Math.cos(AZ - .30)], sun: '#ff9a58', sunI: 2.5, zenith: '#2c3f78', horizon: '#e8a577', ground: '#3f3530', sunGlow: '#ff8038', fogD: .0042, fogH: .05, stars: .35, clouds: [.46, 1, .8], cloudShadow: 0, waterCol: '#2d3a3a', waterGlow: '#c88a5a' },
  look: { exposure: 1.06, bloom: .5, rays: .7, sat: 1.08, contrast: 1.16, vignette: .30 },
  build(w) {
    cretace.build(w); // aucun arbre dans le couloir de vol
    const M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
    w.group.traverse(o => { if (o.cacher) return o.cacher((x, y, z, h) => h > 1.6 && dansCouloir(x, z, h)); let q = o; while (q) { if (q.cacher) return; q = q.parent; } if (!o.isInstancedMesh || o.count > 2500) return; o.geometry.boundingBox || o.geometry.computeBoundingBox(); const H = o.geometry.boundingBox.max.y; let ch = false; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); const e = M.elements; if (dansCouloir(e[12], e[14], H * Math.hypot(e[4], e[5], e[6]))) { o.setMatrixAt(i, Z); ch = true; } } if (ch) o.instanceMatrix.needsUpdate = true; });
    for (const [k, L] of w.obs ?? []) w.obs.set(k, L.filter(o => !dansCouloir(o[0], o[1], 2)));
    [w.start[0], w.start[1]] = surAxe(-83); w.start = [...w.start]; w.startYaw = AZ;
  },
  update(w, dt, t, g) { const A = w.aster; if (A && !A.off) A.set(.86); }
};
