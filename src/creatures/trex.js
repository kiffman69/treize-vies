// Tyrannosaurus rex — −67 Ma. Unités : mètres (12 m). Bipède digitigrade.
import { rx } from '../core/anim.js';
export default {
  id: 'trex', skin: 'scales', scale: 13, col: '#6b5a42', rough: .72, res: 150, k: .22, bump: 1.5,
  anim: { jawOpen: .62, skullOpen: .22, lunge: .5, roarUp: .45, tailSway: .05, legSway: .06, stride: 1.75, bob: .035, lift: .2, crouch: .05, stance: .85, lookK: .9 },
  fine: { min: [-1, 3.95, 2.95], max: [1, 5.6, 5.2], k: 2.4 },
  preview: { faceD: .42, faceZ: .16 },
  build(c) {
    c.bone('root', null, [0, 3.35, 0]);
    // tronc : hanches → poitrine → cou → crâne
    c.tube([[0, 3.40, -.35, .98, .66], [0, 3.38, .55, 1.08, .74], [0, 3.40, 1.45, 1.02, .74], [0, 3.62, 2.15, .82, .7]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 4 });
    c.tube([[0, 3.62, 2.1, .80, .72], [0, 4.12, 2.62, .60, .78], [0, 4.55, 2.98, .55, .84], [0, 4.72, 3.35, .52, .9]], { bones: ['neck1', 'neck2'], at: [0, 1], parent: 'chest', seg: 4 });
    c.bone('head', 'neck2', [0, 4.72, 3.2]);
    // crâne : large derrière, museau haut et long
    c.tube([[0, 4.74, 3.22, .46, 1.05], [0, 4.74, 3.62, .47, .95], [0, 4.68, 4.02, .37, .78], [0, 4.62, 4.38, .30, .80], [0, 4.56, 4.66, .20, .95]], { bone: 'head', seg: 4, k: .16, g: 'skull', gk: .18, det: .8 });
    c.ell([.27, 4.66, 3.42], [.17, .26, .34], { bone: 'head', m: true, k: .18, g: 'skull' });
    c.ell([.20, 4.98, 3.62], [.075, .06, .20], { bone: 'head', m: true, k: .08, g: 'skull', rot: [.1, .15, 0], det: 1.3 }); // arcades
    c.ell([.10, 4.90, 4.12], [.06, .05, .30], { bone: 'head', m: true, k: .08, g: 'skull', det: 1.3 });
    c.ell([.31, 4.80, 3.84], [.10, .12, .14], { bone: 'head', m: true, k: .08, g: 'skull', sub: true, col: '#4f4233' }); // fosse
    // mâchoire
    c.bone('jaw', 'head', [0, 4.42, 3.25]);
    c.tube([[0, 4.36, 3.24, .23, 1.35], [0, 4.25, 3.62, .21, 1.35], [0, 4.23, 4.05, .165, 1.35], [0, 4.29, 4.48, .10, 1.5]], { bone: 'jaw', g: 'jaw', gk: .10, seg: 3, k: .1, det: .8, col: '#7d6b50' });
    c.ell([0, 4.385, 3.98], [.27, .022, .72], { sub: true, k: .03, bone: 'jaw', col: '#6e2f2a', mat: 'flesh', rot: [.05, 0, 0] });
    c.ell([0, 4.335, 3.86], [.13, .05, .42], { bone: 'jaw', g: 'tongue', gk: .02, col: '#a0504a', mat: 'flesh', fur: 0 });
    c.teeth([[.235, 4.42, 3.62], [.235, 4.42, 4.0], [.185, 4.42, 4.35], [.06, 4.43, 4.68]], { bone: 'head', n: 13, len: .15, r: .032, dir: [0, -1, -.18] });
    c.teeth([[.21, 4.36, 3.70], [.19, 4.35, 4.05], [.13, 4.36, 4.35], [.04, 4.37, 4.53]], { bone: 'jaw', n: 11, len: .10, r: .026, dir: [0, 1, -.1] });
    c.eye([.335, 4.905, 3.60], .052, { bone: 'head', iris: '#e0a030', look: [.85, .1, .55], pupil: 'round', shine: .02 });
    c.ell([.13, 4.70, 4.72], [.035, .028, .045], { sub: true, m: true, bone: 'head', k: .02, col: '#2c231b' });
    // queue
    c.tube([[0, 3.42, -.2, .92, .66], [0, 3.42, -1.1, .72, .66], [0, 3.36, -2.2, .52, .68], [0, 3.32, -3.4, .34, .72], [0, 3.34, -4.6, .20, .8], [0, 3.44, -5.7, .10, .9], [0, 3.55, -6.6, .03, 1]], { bones: ['t0', 't1', 't2', 't3', 't4', 't5'], parent: 'root', seg: 4 });
    // pattes puissantes
    c.leg({ name: 'H', parent: 'root', pts: [[.52, 3.25, .02, .62, .72], [.66, 2.02, .72, .37, .8], [.66, .98, -.42, .17], [.68, .24, .10, .15], [.72, .10, .62, .12]], bulge: [1.22, 1.28, 1, 1], gk: .45, k: .16, seg: 3, toes: { n: 3, len: .62, r: .11, spread: .95, claw: .22, clawR: .062 } });
    c.arm({ name: 'A', parent: 'chest', front: true, pts: [[.52, 3.02, 1.72, .15], [.60, 2.62, 1.50, .10], [.60, 2.46, 1.82, .065], [.60, 2.36, 1.98, .05]], gk: .2, k: .06, toes: { n: 2, len: .16, r: .032, spread: .5, claw: .09, clawR: .02, y: 2.36 } });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3', 't4', 't5']; c.neck = ['neck1', 'neck2', 'head'];
  },
  paint(p, n, c, w) { if (w.mat) return c; const k = Math.max(0, Math.min(1, (n[1] + .35) / 1.1)), y = Math.max(0, Math.min(1, (p[1] - 2.2) / 1.6)), a = [.74, .66, .50], t = Math.max(0, 1 - k * y * 1.5) * .75; return c.map((v, i) => v * (1 - .35 * k * y) * (1 - t) + a[i] * t * .85); },
  glsl: `if(mid==0.){ float s=texture(uN3,vec3(P.x*.6,P.y*.8,P.z*2.6)).r+.25*(texture(uN3,P*4.).r-.5); float b=smoothstep(.50,.60,s)*smoothstep(-.25,.35,vRestN.y+.35); base=mix(base,base*vec3(.38,.34,.32),b*.8); base=mix(base,base*vec3(1.25,.95,.75),smoothstep(.55,.7,texture(uN3,P*1.3+.4).r)*.5); }`,
  // port de tête : l'encolure se redresse en course et ne plonge presque pas vers les petites proies
  animate(c, dt, s) { const k = Math.min(1, s.sp / (c.obj.scale.x * 14)), d = Math.max(0, c.lookP) * .9 / 3 * .75; for (const n of ['neck1', 'neck2']) rx(c.B[n], -k * .10 - d); rx(c.B.head, k * .15 - d); }
};
