// Loutre — corps long et souple, tête large et plate, petites oreilles rondes, pattes palmées, queue musclée. Longueur ≈ 1.6 unité.
import * as THREE from '../../vendor/three.module.js';
const Q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), cl = x => x < 0 ? 0 : x > 1 ? 1 : x;
/** replie une patte vers l'arrière (k = 0..1) */
const fold = (L, k, a, b = 0) => L.b.forEach((o, i) => { Q.setFromAxisAngle(X, i === 0 ? a : i === 1 ? b : .5); o.quaternion.slerp(Q, k); });
export default {
  id: 'loutre', skin: 'fur', col: '#6c5b4a', rough: .62, res: 116, k: .05, bump: .6, rim: .8,
  fur: { len: .022, density: 330, droop: .7 },
  anim: { wave: { amp: .17, freq: 1.5, lag: .7, headAmp: .45, axis: 'x' }, stride: 1.5, bob: .12, gallop: true, crouch: .05, jawOpen: .5, tailSway: .10, paddle: .35, tuck: 1.25, lift: .3, lookK: .9 },
  fine: { min: [-.15, .2, .44], max: [.15, .48, .76], k: 3 },
  preview: { faceD: .2, faceZ: .12 },
  build(c) {
    const pale = '#c4ab8c';
    c.bone('root', null, [0, .25, -.10]);
    c.tube([[0, .25, -.16, .100, 1], [0, .275, .02, .104, .98], [0, .265, .20, .100, 1], [0, .275, .33, .086, 1.02]], { bones: ['spine', 'chest'], at: [0, 2], parent: 'root', seg: 4 });
    c.tube([[0, .275, .30, .088, 1], [0, .310, .43, .074, 1.06], [0, .335, .52, .073, 1.12]], { bones: ['neck1'], parent: 'chest', seg: 3 });
    c.bone('head', 'neck1', [0, .335, .50]);
    c.ell([0, .345, .56], [.088, .060, .090], { bone: 'head', k: .045, fur: .5 }); c.ell([0, .322, .640], [.052, .034, .044], { bone: 'head', k: .032, fur: .3, col: '#8b7258' }); c.ell([.027, .314, .656], [.028, .023, .028], { bone: 'head', m: true, k: .018, fur: .18, col: pale });
    c.bone('jaw', 'head', [0, .312, .575]); c.ell([0, .293, .630], [.035, .015, .046], { bone: 'jaw', g: 'jaw', gk: .02, fur: .2, col: pale });
    c.ell([0, .304, .654], [.030, .0042, .034], { sub: true, k: .006, bone: 'jaw', col: '#6b2f2c', mat: 'flesh', fur: 0 });
    c.ell([0, .341, .684], [.0195, .0135, .011], { bone: 'head', k: .006, col: '#1c1513', mat: 'flesh', fur: 0, rough: .2 });
    c.eye([.048, .366, .620], .0145, { bone: 'head', iris: '#20120a', look: [.62, .3, .72] });
    c.ell([.077, .378, .535], [.020, .021, .011], { bone: 'head', m: true, k: .010, fur: .22, rot: [0, .5, -.35], col: '#7a5f47' }); c.ell([.082, .379, .543], [.011, .012, .007], { bone: 'head', m: true, k: .006, sub: true, fur: 0, rot: [0, .5, -.35], col: '#4a352a' });
    for (let i = 0; i < 10; i++) { const a = -.6 + i * .13, s = i % 3; c.spike([.042, .312 + s * .007, .660 - (i % 2) * .009], [.042 + .088 * Math.cos(a), .306 + s * .012 + .05 * Math.sin(a) - .012, .660 + .015 - i * .006], .0011, { bone: 'head', m: true, col: '#e6dccb', bend: [0, .008, .012], rs: 4, seg: 4 }); }
    c.tube([[0, .245, -.17, .088, 1], [0, .225, -.33, .064, 1.1], [0, .200, -.50, .045, 1.2], [0, .18, -.68, .029, 1.3], [0, .17, -.86, .010, 1.3]], { bones: ['t0', 't1', 't2', 't3'], parent: 'root', seg: 4 });
    const foot = { n: 5, r: .0125, claw: .011, clawR: .004 };
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.062, .235, .27, .046], [.082, .140, .235, .032], [.083, .042, .255, .022], [.088, .016, .315, .018]], gk: .06, k: .03, toes: { ...foot, len: .058, spread: 1.4 } });
    c.leg({ name: 'H', parent: 'root', pts: [[.062, .225, -.15, .058], [.088, .130, -.095, .038], [.088, .042, -.185, .023], [.094, .016, -.095, .019]], gk: .07, k: .03, toes: { ...foot, len: .092, spread: 1.25, r: .014 } });
    for (const [b, w, l, z, x] of [['FL_2', 1.3, .052, .262, .083], ['HL_2', 1.15, .082, -.178, .089]]) c.fin([-1, -.5, 0, .5, 1].map(q => [x + Math.sin(q * w * .5) * .018, .020, z + .012]), [-1, -.5, 0, .5, 1].map(q => [x + Math.sin(q * w * .5) * l, .013, z + Math.cos(q * w * .5) * l]), { bone: b, m: true, nu: 8, nv: 2, rays: 5, col: '#5a4536', col2: '#3f3027', flutter: 0 });
    // la pierre à casser les coquillages (visible seulement pendant l'action)
    c.bone('pierre', 'chest', [0, .20, .43]); c.part(new THREE.IcosahedronGeometry(.045, 1).scale(1.15, .8, 1).translate(0, .20, .43), { bone: 'pierre', col: '#8d8a80', rough: .8 });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3']; c.neck = ['neck1', 'head'];
  },
  paint(p, n, c, w) { if (w.mat) return c; const t = cl((-n[1] + .25) * 1.1) * (p[2] > .12 ? 1 : .5), a = [.80, .70, .57]; return c.map((v, i) => v * (1 - t * .8) + a[i] * t * .8); },
  animate(c, dt, { B, act, rx, rz, mode, t }) {
    const sp = act('spin'), cr = act('crack'), root = c.list[0]; c.glisse = c.glisse || 0;
    if (mode === 'swim' && c.glisse < .5) c.legs.forEach((L, i) => fold(L, .75, L.front ? 1.45 : 1.25 + .4 * Math.sin((c.wp || 0) + i), L.front ? -.5 : .15)); // torpille : pattes plaquées
    c.surfS = (c.surfS || 0) + ((c.surf || 0) - (c.surfS || 0)) * Math.min(1, dt * 5); if (c.surfS > .01) { rx(B.neck1, -.42 * c.surfS); rx(B.head, .22 * c.surfS); } // tête hors de l'eau
    if (sp >= 0) rz(root, Math.PI * 4 * sp * sp * (3 - 2 * sp));
    if (c.glisse > .01) { const k = c.glisse; root.position.y -= .115 * k; c.legs.forEach(L => fold(L, k, 1.5, L.front ? -.3 : 0)); rx(B.neck1, -.28 * k); rx(B.t0, -.12 * k); rz(root, Math.sin(t * 9) * .10 * k); } // à plat ventre
    B.pierre.scale.setScalar(.001); if (cr >= 0) { const h = Math.abs(Math.sin(cr * Math.PI * 1.5)); B.pierre.scale.setScalar(1.25); B.pierre.position.z += .10; B.pierre.position.y += -.02 + .13 * h; rx(B.chest, -.12); rx(B.neck1, .22); for (const L of c.legs) if (L.front) fold(L, 1, -1.05 - .45 * h, -.35); }
  }
};
