// Faune de Hell Creek (−66 Ma), unités : mètres. Proies, géant cornu et planeurs du crétacé final.
import { rx, ry, rz } from '../core/anim.js';
import { clamp, damp } from '../core/noise.js';
import { PLIS } from './trex.js';
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Ornithomimus : l'autruche du Crétacé, 3,8 m, plumes et petites ailes chez l'adulte */
export const ornithomimus = {
  id: 'ornithomimus', file: 'cretace', skin: 'feather', col: '#a8652f', rough: .8, res: 72, k: .05, bump: 1, rim: .8,
  fur: { len: .085, density: 250, droop: .75 },
  anim: { stride: 2.1, bob: .05, lift: .3, lean: .10, tailSway: .05, legSway: .05, hipYaw: .06, lookK: .9, jawOpen: .4, eatDown: 1.9, armSwing: .15, elbow: .1, dieRoll: 1.5, dieSink: .3 },
  fine: { min: [-.16, 1.98, .80], max: [.16, 2.30, 1.30], k: 2.2 }, preview: { faceD: .25, faceZ: .02 },
  build(c) {
    c.bone('root', null, [0, 1.30, 0]);
    c.tube([[0, 1.33, -.14, .185, .82], [0, 1.30, .14, .225, .84], [0, 1.34, .42, .185, .82], [0, 1.42, .58, .125, .86]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 3 });
    c.tube([[0, 1.41, .54, .125, .9], [0, 1.58, .74, .078, .95], [0, 1.84, .80, .058, 1], [0, 2.08, .86, .052, 1]], { bones: ['neck1', 'neck2', 'neck3'], at: [0, 1, 2], parent: 'chest', seg: 3, fur: .55 });
    c.bone('head', 'neck3', [0, 2.10, .86]);
    c.tube([[0, 2.135, .86, .060, .95], [0, 2.145, .955, .062, .86], [0, 2.115, 1.06, .038, .82], [0, 2.082, 1.17, .023, .9], [0, 2.066, 1.215, .012, 1]], { bone: 'head', g: 'sk', gk: .02, seg: 3, fur: .06, det: .5, col: '#6d7f8c' });
    c.bone('jaw', 'head', [0, 2.092, .90]); c.tube([[0, 2.088, .90, .032, 1], [0, 2.070, 1.02, .021, 1], [0, 2.058, 1.18, .010, 1.1]], { bone: 'jaw', g: 'jaw', gk: .01, seg: 3, fur: 0, col: '#8f8a72' });
    c.eye([.0525, 2.160, .965], .0225, { bone: 'head', iris: '#d98a1c', look: [.95, .12, .3], shine: .03 });
    c.tube([[0, 1.335, -.12, .175, .8], [0, 1.33, -.50, .115, .9], [0, 1.29, -.98, .070, 1], [0, 1.28, -1.5, .038, 1], [0, 1.33, -2.02, .012, 1]], { bones: ['t0', 't1', 't2', 't3'], parent: 'root', seg: 3 });
    // éventail caudal
    c.fin([[0, 1.32, -1.30], [0, 1.30, -1.62], [0, 1.33, -2.0]], [[.20, 1.30, -1.62], [.24, 1.31, -1.98], [.09, 1.36, -2.42]], { bone: 't3', m: true, rays: 15, col: '#6d3a1d', col2: '#f3e6cc', ragged: true, flutter: .12, nu: 14 });
    c.leg({ name: 'H', parent: 'root', pts: [[.10, 1.27, .0, .175, .72], [.155, .96, .26, .092, .85], [.155, .50, -.10, .040], [.16, .055, .05, .032], [.165, .03, .20, .024]], bulge: [1.15, 1.35, 1, 1], gk: .12, k: .04, seg: 3, fur: .0, col: '#b79c78', toes: { n: 3, len: .20, r: .022, spread: .8, lens: [.8, 1, .8], claw: .05, clawR: .013 } });
    c.arm({ name: 'A', parent: 'chest', front: true, pts: [[.115, 1.28, .48, .062], [.19, 1.03, .33, .036], [.21, .90, .56, .022], [.21, .83, .68, .016]], gk: .06, k: .03, fur: .3, toes: { n: 3, len: .10, r: .010, spread: .4, claw: .05, clawR: .008, y: .80 } });
    c.fin([[.15, 1.20, .43], [.195, 1.03, .34], [.21, .93, .52], [.21, .86, .64]], [[.22, 1.16, .02], [.27, .86, -.14], [.27, .68, .12], [.24, .70, .44]], { bone: 'AL_1', m: true, rays: 13, col: '#5e3219', col2: '#efdfc0', ragged: true, flutter: .1, nu: 16 });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3']; c.neck = ['neck1', 'neck2', 'neck3', 'head'];
  },
  paint(p, n, col, w) { if (w.mat) return col; if (p[1] > 2.0 && p[2] > .86) return mix(col, [.82, .28, .16], sm(2.155, 2.185, p[1]) * .8); if (p[1] < .92 && w.fur < .1) return mix([.58, .47, .34], [.33, .27, .22], sm(.5, .1, p[1])); let c = mix([.90, .80, .62], [.56, .35, .20], sm(-.45, .15, n[1])); c = mix(c, [.26, .14, .08], sm(.35, .95, n[1]) * .75); if (p[1] > 1.6) c = mix(c, [.93, .86, .72], sm(1.6, 1.95, p[1]) * .8); return mix(c, [.30, .16, .09], sm(-1.0, -1.5, p[2]) * .7); },
  glsl: `if(mid==0.){ vec3 q=vRest*uExt; float b=sin(q.z*17.+texture(uN3,P*4.).r*6.); base*=1.-.42*smoothstep(.35,.85,b)*smoothstep(1.05,1.2,q.y)*step(q.z,.62); gAlb=base; }`,
  animate(c, dt, s) { const k = clamp(s.sp / (c.obj.scale.x * 9)); rx(s.B.neck1, k * .38); rx(s.B.neck2, k * .10); rx(s.B.head, -k * .46); for (const S of [1, -1]) { const b = c.B[S > 0 ? 'AL_0' : 'AR_0']; rz(b, S * (k * .35 + .10 * Math.abs(s.turn) + (s.stun > 0 ? .5 : 0))); rx(b, .25 * k); } }
};

/** Edmontosaurus regalis : herbivore à bec de canard, 11 m, crête charnue */
export const edmontosaurus = {
  id: 'edmontosaurus', file: 'cretace', skin: 'scales', scale: 44, col: '#77806f', rough: .74, res: 84, k: .2, bump: 1.2, rim: .5,
  anim: { stride: 1.7, bob: .035, lift: .17, lean: .02, tailSway: .04, legSway: .04, hipYaw: .04, gallop: false, eatDown: 1.05, jawOpen: .35, skullOpen: .05, lookK: .8, roarUp: .3, dieRoll: 1.4, dieSink: .32 },
  fine: { min: [-.7, 1.9, 3.45], max: [.7, 3.95, 5.25], k: 1.8 }, preview: { faceD: .3, faceZ: .05 },
  build(c) {
    c.bone('root', null, [0, 2.70, -.4]);
    c.tube([[0, 2.74, -.55, .78, .70], [0, 2.62, .45, .96, .76], [0, 2.42, 1.45, .84, .76], [0, 2.32, 2.15, .58, .76]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 4 });
    c.tube([[0, 2.36, 2.05, .56, .72], [0, 2.50, 2.75, .38, .68], [0, 2.82, 3.28, .29, .70], [0, 3.05, 3.62, .27, .74]], { bones: ['neck1', 'neck2'], at: [0, 1], parent: 'chest', seg: 4 });
    c.bone('head', 'neck2', [0, 3.05, 3.60]);
    c.tube([[0, 3.08, 3.62, .27, .82], [0, 3.06, 3.98, .26, .74], [0, 2.92, 4.40, .185, .74], [0, 2.80, 4.72, .13, 1.25], [0, 2.71, 4.98, .085, 2.35], [0, 2.665, 5.08, .045, 3.2]], { bone: 'head', g: 'sk', gk: .10, k: .1, seg: 4, det: .8 });
    c.ell([.16, 2.94, 3.86], [.09, .20, .28], { bone: 'head', m: true, g: 'sk', k: .12 }); c.ell([.17, 3.205, 3.96], [.06, .045, .15], { bone: 'head', m: true, g: 'sk', k: .05 });
    c.ell([0, 3.42, 3.76], [.07, .24, .32], { bone: 'head', g: 'sk', k: .12, col: '#a3493a', rot: [-.35, 0, 0], det: .6 }); // crête charnue
    c.ell([.118, 2.90, 4.62], [.035, .040, .13], { bone: 'head', sub: true, m: true, k: .05, col: '#4f4c40', rot: [.3, 0, 0] });
    c.bone('jaw', 'head', [0, 2.84, 3.84]); c.tube([[0, 2.83, 3.84, .12, .95], [0, 2.68, 4.18, .12, 1.0], [0, 2.60, 4.55, .08, 1.45], [0, 2.585, 4.88, .045, 3.0]], { bone: 'jaw', g: 'jaw', gk: .06, k: .06, seg: 3, col: '#c9bd9c' });
    c.ell([0, 2.705, 4.44], [.27, .017, .66], { sub: true, k: .025, bone: 'jaw', col: '#5a332c', det: .2, rough: .35, rot: [.13, 0, 0] });
    c.eye([.236, 3.125, 3.98], .050, { bone: 'head', iris: '#7a4a18', look: [.95, .1, .25], shine: .02, pupil: 'round' });
    c.tube([[0, 2.74, -.45, .76, .68], [0, 2.74, -1.55, .57, .54], [0, 2.68, -2.85, .41, .46], [0, 2.60, -4.2, .27, .44], [0, 2.60, -5.4, .13, .5], [0, 2.68, -6.2, .03, 1]], { bones: ['t0', 't1', 't2', 't3', 't4'], parent: 'root', seg: 4 });
    c.leg({ name: 'H', parent: 'root', pts: [[.40, 2.62, -.42, .66, .62], [.60, 1.66, .22, .36, .76], [.60, .76, -.46, .165], [.62, .22, -.14, .17], [.64, .13, .22, .15]], bulge: [1.15, 1.25, 1, 1], gk: .4, k: .13, seg: 3, toes: { n: 3, len: .40, r: .125, spread: 1.0, claw: .10, clawR: .095, clawCol: '#3a332b' } });
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.42, 2.18, 1.70, .36, .66], [.58, 1.28, 1.42, .165], [.56, .18, 1.66, .10], [.57, .10, 1.86, .10]], bulge: [1.05, 1.15, 1, 1], gk: .28, k: .1, seg: 3, toes: { n: 2, len: .17, r: .08, spread: .5, claw: .05, clawR: .06, clawCol: '#3a332b' } });
    // festons dorsaux
    for (let i = 0; i < 26; i++) { const z = 2.0 - i * .27, u = i / 25, y = z > -.5 ? 3.26 + .06 * Math.sin(u * 3) - .11 * Math.pow(Math.max(0, z), 1.55) * .72 : 3.26 + (z + .5) * .092; c.ell([0, y, z], [.035, .13 * (1 - .4 * u), .105], { bone: z > .9 ? 'chest' : z > -.7 ? 'spine' : z > -1.6 ? 't0' : z > -2.9 ? 't1' : z > -4.2 ? 't2' : 't3', k: .07, col: '#5a4a3a', det: .7 }); }
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3', 't4']; c.neck = ['neck1', 'neck2', 'head'];
  },
  paint(p, n, col, w) { if (w.mat || col[0] > .7 || col[0] < .4) return col; const y = p[2] > 2.4 ? .5 : sm(1.7, 2.9, p[1]); let c = mix([.82, .76, .60], [.40, .47, .42], sm(-.55, .25, n[1] + (y - .5) * .7)); c = mix(c, [.20, .25, .25], sm(.2, .95, n[1]) * .7); if (p[2] > 4.65) c = mix(c, [.34, .29, .24], .8); return c; },
  glsl: PLIS(1, .9, 3.6) + `if(mid==0.){ vec3 q=vRest*uExt; float n=texture(uN3,P*3.).r; float st=sin(q.z*5.2+n*5.+q.y*1.2); float s=smoothstep(1.7,2.7,q.y)*step(q.z,3.3); base=mix(base,vec3(.030,.040,.042),.62*smoothstep(.25,.75,st)*s); base=mix(base,vec3(.42,.30,.13),.35*smoothstep(-.3,-.9,st)*s); gAlb=base; }`
};

/** Triceratops horridus : 8 m, collerette pleine, trois cornes */
const FC = [0, 2.76, 1.98], FA = .72, FR = [1.10, .98], fr = (a, r, d = 0) => { const x = Math.cos(a) * FR[0] * r, u = Math.sin(a) * FR[1] * r, w = d - .20 * Math.pow(Math.abs(x) / FR[0], 2) * 1.0; return [x, FC[1] + u * Math.cos(FA) + w * Math.sin(FA), FC[2] - u * Math.sin(FA) + w * Math.cos(FA)]; };
export const triceratops = {
  id: 'triceratops', file: 'cretace', skin: 'scales', scale: 30, col: '#86735a', rough: .74, res: 88, k: .2, bump: 1.5, rim: .5,
  anim: { stride: 1.55, bob: .04, lift: .18, lean: .03, tailSway: .05, legSway: .05, hipYaw: .05, gallop: false, eatDown: .5, roarUp: -.35, lunge: -.5, jawOpen: .4, skullOpen: 0, lookK: .55, dieRoll: 1.35, dieSink: .35 },
  fine: { min: [-1.35, 1.1, 1.15], max: [1.35, 3.85, 3.95], k: 1.7 }, preview: { faceD: .42, faceZ: .05 },
  build(c) {
    c.bone('root', null, [0, 2.15, -.7]);
    c.tube([[0, 2.22, -1.0, .80, .86], [0, 2.26, -.15, 1.08, .92], [0, 2.10, .85, 1.0, .90], [0, 1.96, 1.55, .74, .92]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 4 });
    c.tube([[0, 1.98, 1.45, .70, .95], [0, 1.98, 1.95, .54, .95], [0, 1.98, 2.25, .46, .95]], { bones: ['neck1'], at: [0], parent: 'chest', seg: 3 });
    c.bone('head', 'neck1', [0, 1.98, 2.05]);
    c.tube([[0, 1.98, 2.12, .47, .92], [0, 1.96, 2.55, .47, .84], [0, 1.82, 2.98, .36, .66], [0, 1.68, 3.34, .27, .52], [0, 1.52, 3.62, .15, .45], [0, 1.36, 3.74, .045, .5]], { bone: 'head', g: 'sk', gk: .14, k: .12, seg: 4, det: .9 });
    c.ell([.30, 1.72, 2.52], [.16, .22, .34], { bone: 'head', m: true, g: 'sk', k: .14 }); // joues
    // collerette : plaque pleine, légèrement creusée, bord festonné
    c.ell([FC[0], FC[1], FC[2]], [1.02, .97, .085], { bone: 'head', g: 'sk', k: .10, rot: [-FA, 0, 0], det: .7 });
    c.ell(fr(0.02, .60, -.0), [.52, .74, .085], { bone: 'head', m: true, g: 'sk', k: .16, rot: [-FA, .42, 0], det: .7 });
    for (let i = 0; i <= 9; i++) { const a = Math.PI / 2 - i * .232, q = fr(a, 1.0), z = Math.PI / 2 - a; c.ell(q, [.105, .15, .06], { bone: 'head', m: i > 0, g: 'sk', k: .05, rot: [-FA, 0, -z], col: '#c7b48c', det: .6 }); }
    // arcades et base des cornes
    c.ell([.25, 2.30, 2.62], [.16, .17, .20], { bone: 'head', m: true, g: 'sk', k: .12 }); c.ell([0, 2.02, 3.14], [.11, .15, .17], { bone: 'head', g: 'sk', k: .10 });
    const horn = { bone: 'head', col: '#cdbb93', col2: '#3b2f24', seg: 11, rs: 11, rough: .42, prof: t => Math.pow(1 - t, .62) * (1 - .10 * t) + .015 };
    c.spike([.265, 2.30, 2.60], [.52, 3.02, 3.72], .142, { ...horn, m: true, bend: [.07, .20, -.13] }); c.spike([0, 2.06, 3.12], [0, 2.52, 3.36], .115, { ...horn, seg: 7, bend: [0, .02, .06] });
    c.spike([.44, 1.74, 2.42], [.66, 1.52, 2.32], .085, { bone: 'head', m: true, col: '#c7b48c', seg: 4, rs: 8 }); // épine jugale
    c.ell([.135, 1.80, 3.24], [.05, .10, .13], { bone: 'head', sub: true, m: true, k: .05, col: '#3f3226' });
    c.eye([.392, 2.075, 2.76], .056, { bone: 'head', iris: '#a5561c', look: [.95, .05, .3], shine: .02 }); c.ell([.375, 2.155, 2.74], [.05, .04, .11], { bone: 'head', m: true, g: 'sk', k: .04 });
    c.bone('jaw', 'head', [0, 1.62, 2.35]); c.tube([[0, 1.60, 2.32, .25, .95], [0, 1.47, 2.80, .19, .85], [0, 1.38, 3.20, .13, .7], [0, 1.36, 3.50, .05, .7]], { bone: 'jaw', g: 'jaw', gk: .08, k: .08, seg: 3, col: '#a08c6a' });
    c.ell([0, 1.50, 3.32], [.22, .014, .36], { sub: true, k: .02, bone: 'jaw', col: '#40211c', det: .2, rough: .35, rot: [.18, 0, 0] });
    c.tube([[0, 2.18, -1.1, .68, .84], [0, 2.02, -1.9, .44, .84], [0, 1.72, -2.75, .27, .9], [0, 1.46, -3.55, .13, 1], [0, 1.36, -4.15, .03, 1]], { bones: ['t0', 't1', 't2', 't3'], parent: 'root', seg: 4 });
    c.leg({ name: 'H', parent: 'root', pts: [[.48, 2.05, -.90, .70, .66], [.70, 1.24, -.42, .38, .82], [.70, .58, -.92, .215], [.72, .22, -.70, .22], [.74, .15, -.36, .19]], bulge: [1.12, 1.15, 1, 1], gk: .4, k: .13, seg: 3, toes: { n: 4, len: .40, r: .12, spread: 1.25, claw: .11, clawR: .10, clawCol: '#4a3f32' } });
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.60, 1.72, 1.10, .50, .72], [.88, 1.06, .86, .27], [.80, .22, 1.12, .185], [.82, .14, 1.38, .17]], bulge: [1.05, 1.08, 1, 1], gk: .34, k: .12, seg: 3, toes: { n: 4, len: .30, r: .105, spread: 1.35, claw: .09, clawR: .085, clawCol: '#4a3f32' } });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3']; c.neck = ['neck1', 'head'];
  },
  paint(p, n, col, w) { if (w.mat || col[0] > .7 || col[0] < .3) return col; const y = sm(1.2, 2.5, p[1]); let c = mix([.74, .66, .50], [.50, .41, .31], sm(-.5, .2, n[1] + (y - .5) * .6)); c = mix(c, [.27, .22, .18], sm(.25, .95, n[1]) * .65); if (p[2] > 3.42) c = mix(c, [.30, .24, .18], sm(3.42, 3.52, p[2]) * .85); return c; },
  glsl: PLIS(.8, 1.1, 1.9) + `if(mid==0.){ vec3 q=vRest*uExt; vec3 d=q-vec3(0.,2.76,1.98); float u=d.y*.752-d.z*.659, w=d.y*.659+d.z*.752; float n=texture(uN3,P*4.).r-.5; float r=length(vec2(d.x/1.10,u/.98))+n*.12; float fr=smoothstep(.36,.22,abs(w+.1))*step(1.5,q.y)*smoothstep(-.42,-.12,u)*step(.9,q.z)*step(vRestN.z*.752+vRestN.y*.659,9.);
    float av=smoothstep(-.1,.2,dot(vRestN,vec3(0.,.659,.752))); vec3 cf=mix(vec3(.46,.17,.055),vec3(.62,.36,.13),smoothstep(.3,.75,r)); cf=mix(cf,vec3(.055,.030,.022),smoothstep(.07,.035,abs(r-.80))); vec2 e=vec2(abs(d.x)-.56,u-.30); float ey=length(e*vec2(1.,.85))+n*.05; cf=mix(cf,vec3(.70,.55,.30),smoothstep(.30,.25,ey)); cf=mix(cf,vec3(.045,.028,.022),smoothstep(.20,.15,ey)); cf=mix(cf,vec3(.50,.14,.04),smoothstep(.09,.05,ey)); cf=mix(cf,vec3(.60,.50,.33),smoothstep(.93,.99,r)*.8);
    base=mix(base,mix(base*.7,cf,av)*(.65+.7*mott),fr*.92*smoothstep(.0,.22,length(vec2(d.x,u+.75))-.28));
    float bl=smoothstep(.55,.66,texture(uN3,P*2.2+.3).r)*smoothstep(1.5,2.2,q.y)*step(q.z,1.2); base=mix(base,base*vec3(.42,.38,.36),bl*.7); gAlb=base; }`,
  animate(c, dt, s) { const k = c.garde = damp(c.garde || 0, c.menace || 0, 5, dt); rx(s.B.neck1, k * .20); rx(s.B.head, k * .26); if (c.gratte > 0) rz(s.B.head, Math.sin(s.t * 9) * .08); }
};

/** Quetzalcoatlus northropi : 10 m d'envergure, en vol plané */
export const quetzalcoatlus = {
  id: 'quetzalcoatlus', file: 'cretace', skin: 'feather', col: '#d9cdb6', rough: .8, res: 104, k: .05, bump: .6, rim: .9, preview: { mode: 'air', faceD: .3 },
  anim: { noBreath: true, lookK: .3, tailSway: 0, legSway: 0 },
  build(c) {
    c.bone('root', null, [0, 1, 0]);
    c.tube([[0, .98, -.50, .13], [0, .98, -.05, .22], [0, 1.02, .32, .20], [0, 1.05, .50, .13]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 3 });
    c.tube([[0, 1.05, .42, .14], [0, 1.13, 1.05, .085], [0, 1.22, 1.70, .072], [0, 1.27, 2.25, .080]], { bones: ['neck1', 'neck2'], at: [0, 1], parent: 'chest', seg: 3 });
    c.bone('head', 'neck2', [0, 1.28, 2.22]);
    c.tube([[0, 1.30, 2.22, .105, .75], [0, 1.31, 2.52, .135, .62], [0, 1.24, 3.05, .085, .6], [0, 1.15, 3.75, .040, .7], [0, 1.09, 4.30, .010, 1]], { bone: 'head', g: 'sk', gk: .04, seg: 4, col: '#c9b48a' });
    c.ell([0, 1.46, 2.50], [.035, .13, .34], { bone: 'head', g: 'sk', k: .06, col: '#c8431f', rot: [.12, 0, 0] });
    c.bone('jaw', 'head', [0, 1.20, 2.35]); c.tube([[0, 1.19, 2.32, .055], [0, 1.12, 3.0, .040], [0, 1.065, 3.7, .024], [0, 1.05, 4.2, .008]], { bone: 'jaw', g: 'jaw', gk: .03, col: '#b39c70' }); c.eye([.078, 1.335, 2.52], .024, { bone: 'head', iris: '#2a1c10' });
    c.tube([[.12, 1.06, .26, .105], [.92, 1.12, .0, .068], [1.85, 1.16, .46, .050], [3.10, 1.16, .16, .034], [4.30, 1.13, -.28, .020], [5.10, 1.10, -.70, .007]], { bones: ['w0L', 'w1L', 'w2L', 'w3L', 'w4L'], at: [0, 1, 2, 3, 4], parent: 'chest', seg: 3, m: true, g: 'wing', gk: .05, col: '#6d5f50' });
    const L = [[.12, 1.06, .24], [.92, 1.12, .0], [1.85, 1.16, .45], [3.10, 1.16, .16], [4.30, 1.13, -.28], [5.10, 1.10, -.70]], wb = ['w0L', 'w1L', 'w2L', 'w3L', 'w4L', 'w4L'];
    c.fin(L, [[.13, .97, -.95], [.95, 1.04, -.72], [1.85, 1.06, -.52], [3.05, 1.09, -.52], [4.25, 1.10, -.66], [5.10, 1.10, -.74]], { bones: wb, m: true, nu: 40, nv: 7, rays: 60, col: '#8d6f55', col2: '#5b4335', flutter: .02, bulge: [0, .10, 0] });
    c.fin([[.12, 1.07, .28], [.92, 1.12, .02], [1.85, 1.16, .46]], [[.10, 1.05, .62], [.98, 1.12, .44], [1.86, 1.16, .49]], { bones: ['w0L', 'w1L', 'w2L'], m: true, nu: 16, nv: 3, rays: 0, col: '#8d6f55', flutter: 0 });
    c.tube([[1.84, 1.15, .46, .03], [1.92, 1.13, .62, .012]], { bone: 'w2L', m: true, g: 'wing' });
    c.tube([[.09, .98, -.42, .085], [.20, .95, -.92, .055], [.22, .92, -1.55, .032], [.23, .90, -1.88, .016]], { bones: ['h0L', 'h1L'], at: [0, 1], parent: 'root', m: true, g: 'jb', gk: .05, seg: 3, col: '#8a7862' });
    c.front = ['spine', 'chest']; c.back = []; c.neck = ['neck1', 'neck2', 'head'];
  },
  paint(p, n, col, w) { if (w.mat || col[0] > .75 && col[1] < .4) return col; if (Math.abs(p[0]) < .3 && p[2] < 2.3 && p[2] > -.6) return mix([.90, .86, .78], [.30, .24, .20], sm(.0, .7, n[1]) * .85); return col; },
  animate(c, dt, s) { // plané, quelques battements lents, ailes qui plient sous la charge
    c.bat = (c.bat ?? Math.random() * 6) - dt; if (c.bat < -3.2) c.bat = 5 + Math.random() * 7; const f = c.bat < 0 ? Math.min(1, -c.bat * 1.5, (c.bat + 3.2) * 1.5) : 0, ph = s.t * 4.2, a = .10 + .035 * Math.sin(s.t * .8) + f * .42 * Math.sin(ph), b = -.06 + f * .30 * Math.sin(ph - .9); for (const [q, S] of [['L', 1], ['R', -1]]) { const w = i => c.B[`w${i}${q}`]; rz(w(0), S * a); rz(w(1), S * b * .5); rz(w(2), S * (b * .5 - .05)); rz(w(3), S * (.05 + b * .5)); rz(w(4), S * (.10 + b * .4)); }
    c.list[0].position.y -= f * .14 * Math.sin(ph); rx(c.B.neck1, -.12 + .03 * Math.sin(s.t * .7)); rx(c.B.head, .05); }
};

/** Pachycephalosaurus : 4,5 m, dôme d'os de 20 cm, le casse-croûte qui donne des coups de tête */
export const pachy = {
  id: 'pachy', file: 'cretace', skin: 'scales', scale: 40, col: '#8a6a3e', rough: .72, res: 66, k: .07, bump: 1.1, rim: .4,
  anim: { stride: 1.95, bob: .05, lift: .26, lean: .10, tailSway: .05, legSway: .05, hipYaw: .05, jawOpen: .4, eatDown: 1.7, lookK: .8, armSwing: .15, elbow: .2, dieRoll: 1.45, dieSink: .3 },
  fine: { min: [-.34, 1.72, 1.12], max: [.34, 2.42, 1.80], k: 2 }, preview: { faceD: .28, faceZ: .04 },
  build(c) {
    c.bone('root', null, [0, 1.45, 0]);
    c.tube([[0, 1.50, -.15, .34, .80], [0, 1.46, .25, .42, .86], [0, 1.50, .65, .34, .82], [0, 1.60, .88, .24, .85]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 4 });
    c.tube([[0, 1.60, .85, .23, .85], [0, 1.80, 1.05, .155, .9], [0, 2.0, 1.20, .135, .95]], { bones: ['neck1', 'neck2'], at: [0, 1], parent: 'chest', seg: 3 });
    c.bone('head', 'neck2', [0, 2.0, 1.20]);
    c.tube([[0, 2.03, 1.20, .15, .98], [0, 2.03, 1.40, .14, .88], [0, 1.96, 1.57, .088, .82], [0, 1.915, 1.67, .046, 1]], { bone: 'head', g: 'sk', gk: .05, k: .04, seg: 3, det: .7 });
    c.ell([0, 2.125, 1.32], [.136, .145, .20], { bone: 'head', g: 'sk', k: .045, col: '#b98850', det: .25, rough: .45, rot: [.25, 0, 0] });
    for (let i = 0; i < 7; i++) { const a = (i / 6 - .5) * 2.7, x = Math.sin(a) * .155, z = 1.23 - Math.cos(a) * .13; c.spike([x * .85, 2.075, z + .03], [x * 1.32, 2.115 - Math.abs(a) * .02, z - .045], .030, { bone: 'head', col: '#5b4630', col2: '#e0cfa4', rs: 6, seg: 3 }); c.spike([x * .8, 2.0, z + .02], [x * 1.25, 1.99, z - .025], .022, { bone: 'head', col: '#5b4630', col2: '#d9c79c', rs: 5, seg: 2 }); }
    for (const [x, z, y] of [[.045, 1.56, 2.035], [.06, 1.49, 2.075], [.035, 1.62, 1.995]]) c.spike([x, y - .01, z], [x * 1.3, y + .045, z], .018, { bone: 'head', m: true, col: '#6b5236', col2: '#d9c79c', rs: 5, seg: 2 });
    c.bone('jaw', 'head', [0, 1.94, 1.26]); c.tube([[0, 1.915, 1.26, .062, 1.1], [0, 1.875, 1.42, .055, 1.05], [0, 1.872, 1.61, .028, 1.2]], { bone: 'jaw', g: 'jaw', gk: .03, k: .03, seg: 3, col: '#c4ad80' }); c.ell([0, 1.912, 1.55], [.10, .008, .17], { sub: true, k: .012, bone: 'jaw', col: '#5a2a24', det: .2, rough: .35 });
    c.eye([.119, 2.05, 1.435], .029, { bone: 'head', iris: '#c7661c', look: [.92, .1, .4], shine: .03 });
    c.tube([[0, 1.50, -.1, .32, .8], [0, 1.50, -.62, .225, .82], [0, 1.45, -1.25, .135, .9], [0, 1.42, -1.95, .07, 1], [0, 1.47, -2.6, .018, 1]], { bones: ['t0', 't1', 't2', 't3'], parent: 'root', seg: 3 });
    c.leg({ name: 'H', parent: 'root', pts: [[.17, 1.42, .0, .275, .70], [.25, .98, .32, .145, .85], [.25, .47, -.14, .060], [.26, .10, .04, .054], [.27, .045, .24, .040]], bulge: [1.15, 1.3, 1, 1], gk: .18, k: .06, seg: 3, toes: { n: 3, len: .28, r: .038, spread: .85, lens: [.8, 1, .8], claw: .075, clawR: .022 } });
    c.arm({ name: 'A', parent: 'chest', front: true, pts: [[.21, 1.36, .72, .075], [.27, 1.12, .60, .045], [.27, 1.0, .80, .030], [.27, .95, .90, .022]], gk: .08, k: .03, toes: { n: 3, len: .08, r: .013, spread: .6, claw: .035, clawR: .009, y: .93 } });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3']; c.neck = ['neck1', 'neck2', 'head'];
  },
  paint(p, n, col, w) { if (w.mat || col[0] > .7 || col[0] < .4) return col; let c = mix([.86, .76, .54], [.50, .37, .20], sm(-.5, .1, n[1])); c = mix(c, [.20, .22, .16], sm(.25, .95, n[1]) * .8); return p[1] < .6 ? mix(c, [.28, .22, .15], .6) : c; },
  glsl: PLIS(1, .6, 1.2) + `if(mid==0.){ vec3 q=vRest*uExt; float n=texture(uN3,P*3.).r-.5, s=length(vec2(sin(q.z*7.5+n*6.),sin(q.y*9.+n*5.)*.8)); base=mix(base,vec3(.045,.05,.035),smoothstep(.55,.25,s)*smoothstep(1.2,1.5,q.y)*step(q.z,1.15)*.75); }`,
  animate(c, dt, s) { const k = clamp(s.sp / (c.obj.scale.x * 9)); rx(s.B.neck1, k * .35); rx(s.B.head, -k * .30); }
};

/** Ankylosaurus magniventris : 7 m, cuirasse d'ostéodermes, massue au bout de la queue (c.massue 0..1 = coup) */
const KA = [[1.6, 1.04, .33, 1.2, 'neck1'], [1.15, 1.11, .47, 1.25, 'chest'], [.6, 1.20, .64, 1.35, 'chest'], [-.3, 1.28, .70, 1.42, 'spine'], [-1.1, 1.22, .56, 1.35, 'spine'], [-1.7, 1.12, .34, 1.2, 't0'], [-2.5, 1.0, .20, 1.1, 't1'], [-3.4, .91, .13, 1, 't2']];
const ka = z => { let i = 0; while (i < KA.length - 2 && z < KA[i + 1][0]) i++; const a = KA[i], b = KA[i + 1], t = clamp((a[0] - z) / (a[0] - b[0])); return [1, 2, 3].map(q => a[q] + (b[q] - a[q]) * t).concat(t < .5 ? a[4] : b[4]); };
export const ankylo = {
  id: 'ankylo', file: 'cretace', skin: 'scales', scale: 26, col: '#7a6b50', rough: .78, res: 74, k: .13, bump: 1.5, rim: .4,
  anim: { stride: 1.35, bob: .03, lift: .16, tailSway: .08, legSway: .05, hipYaw: .04, gallop: false, eatDown: .35, jawOpen: .35, lookK: .5, dieRoll: .5, dieSink: .22 },
  fine: { min: [-.62, .55, 1.62], max: [.62, 1.45, 2.7], k: 1.8 }, preview: { faceD: .36, faceZ: .08 },
  build(c) {
    c.bone('root', null, [0, 1.2, -.6]);
    c.tube([[0, 1.22, -1.1, .56, 1.35], [0, 1.28, -.3, .70, 1.42], [0, 1.20, .6, .64, 1.35], [0, 1.11, 1.2, .46, 1.25]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 4 });
    c.tube([[0, 1.11, 1.1, .43, 1.2], [0, 1.03, 1.65, .30, 1.2]], { bones: ['neck1'], parent: 'chest', seg: 3 }); c.bone('head', 'neck1', [0, 1.02, 1.62]);
    c.tube([[0, 1.02, 1.66, .26, 1.35], [0, 1.0, 1.96, .26, 1.28], [0, .92, 2.26, .195, 1.2], [0, .83, 2.47, .115, 1.5]], { bone: 'head', g: 'sk', gk: .08, k: .06, seg: 3, det: 1.2 });
    c.spike([.25, 1.12, 1.76], [.55, 1.30, 1.50], .13, { bone: 'head', m: true, col: '#6b5b44', col2: '#d3c096', bend: [.03, .03, .04] }); c.spike([.28, .90, 1.84], [.56, .74, 1.64], .115, { bone: 'head', m: true, col: '#6b5b44', col2: '#d3c096', bend: [.04, 0, .04] });
    c.bone('jaw', 'head', [0, .84, 1.76]); c.tube([[0, .83, 1.76, .12, 1.7], [0, .755, 2.04, .11, 1.6], [0, .735, 2.38, .055, 2]], { bone: 'jaw', g: 'jaw', gk: .05, k: .05, seg: 3, col: '#b9a47c' }); c.ell([0, .80, 2.28], [.30, .013, .36], { sub: true, k: .02, bone: 'jaw', col: '#4f2722', det: .2, rough: .35, rot: [.08, 0, 0] });
    c.eye([.305, 1.055, 2.06], .036, { bone: 'head', iris: '#b5651d', look: [.9, .1, .4], shine: .02 }); c.ell([.10, .92, 2.475], [.028, .024, .03], { bone: 'head', m: true, sub: true, k: .015, col: '#2c241c' });
    c.tube([[0, 1.20, -1.0, .52, 1.25], [0, 1.12, -1.7, .34, 1.2], [0, 1.0, -2.5, .20, 1.1], [0, .91, -3.3, .13, 1], [0, .88, -4.1, .12, 1]], { bones: ['t0', 't1', 't2', 't3'], parent: 'root', seg: 3 });
    c.ell([.20, .88, -4.25], [.29, .17, .36], { bone: 't3', m: true, k: .10, col: '#8d7c5e', det: 1.4 }); c.ell([0, .90, -4.55], [.16, .12, .16], { bone: 't3', k: .10, col: '#8d7c5e' });
    c.leg({ name: 'H', parent: 'root', type: 'planti', pts: [[.50, 1.12, -1.0, .36, .9], [.64, .66, -.74, .23], [.63, .17, -.98, .16], [.63, .11, -.78, .155]], gk: .22, k: .08, seg: 3, toes: { n: 3, len: .24, r: .085, spread: 1.0, claw: .07, clawR: .055, clawCol: '#3a332b' } });
    c.leg({ name: 'F', front: true, type: 'planti', parent: 'chest', pts: [[.50, 1.02, .85, .30, .9], [.68, .58, .68, .20], [.66, .15, .84, .145], [.66, .10, 1.0, .14]], gk: .2, k: .08, seg: 3, toes: { n: 4, len: .20, r: .07, spread: 1.2, claw: .06, clawR: .045, clawCol: '#3a332b' } });
    // cuirasse : plaques carénées en rangs, grandes pointes sur les flancs
    for (let j = 0; j < 11; j++) { const z = 1.35 - j * .42; [0, .38, .80, 1.22, 1.55].forEach((f, q) => { const [y, r, s, bone] = ka(z), e = z < -1.6 ? .7 + .1 * (z + 3.3) : 1, zz = z - (q % 2) * .2; if (q === 0 && j % 2 || z < -1.8 && q === 3) return; const b = [Math.sin(f) * r * s, y + Math.cos(f) * r, zz], h = (q === 4 ? .34 : .17) * e, R = (q === 4 ? .13 : .165) * e, n = [Math.sin(f) / s, Math.cos(f)]; c.spike(b, [b[0] + n[0] * h * (q === 4 ? 1.4 : 1), b[1] + (q === 4 ? .02 : n[1] * h), zz - h * .6], R, { bone, m: f > 0, col: '#5a4c38', col2: '#bfa878', rs: 7, seg: 3, rough: .6, prof: t => Math.pow(1 - t, .55) }); }); }
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3']; c.neck = ['neck1', 'head'];
  },
  paint(p, n, col, w) { if (w.mat || col[0] > .7 || col[0] < .4) return col; let c = mix([.70, .60, .43], [.42, .37, .27], sm(-.5, .2, n[1])); return mix(c, [.22, .20, .15], sm(.3, 1, n[1]) * .6); },
  glsl: PLIS(1, .7, 1.7) + `if(mid==0.){ vec3 q=vRest*uExt; float n=texture(uN3,P*2.6).r; base=mix(base,base*vec3(1.5,.85,.5),smoothstep(.5,.7,n)*.55); base=mix(base,vec3(.12,.09,.055),smoothstep(.55,.05,q.y+(n-.5)*.6)*.7); }`,
  animate(c, dt, s) { const m = c.ms = damp(c.ms ?? 0, c.massue ?? 0, 14, dt); ['t0', 't1', 't2', 't3'].forEach((n, i) => ry(s.B[n], Math.sin(m * 6.28) * (.35 + .12 * i) * (c.cote ?? 1))); }
};
