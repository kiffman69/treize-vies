// Habitants du delta dévonien : grand Holoptychius, petit Cheirolepis, Bothriolepis cuirassé, mille-pattes, trigonotarbide, scorpion.
import { rx, ry, rz } from '../core/anim.js';
const sat = x => Math.max(0, Math.min(1, x)), H = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255), mx = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** ventre clair → dos sombre, en gardant un peu de la couleur peinte */
const shade = (top, flk, bel, keep = .2) => (p, n, c, w) => { if (w.mat) return c; const u = sat((n[1] + .6) / 1.3), k = u < .5 ? mx(bel, flk, u * 2) : mx(flk, top, u * 2 - 1); return k.map((v, i) => v * (1 - keep) + c[i] * keep); };

/** Holoptychius : le grand poisson à crocs, tapi sous la rive */
export const holo = {
  id: 'delta_holo', file: 'delta', skin: 'fish', scale: 27, scaleW: .2, axisY: 0, col: '#5a5a48', rough: .42, res: 72, aquatic: true, k: .06, bump: 1.8, rim: .9,
  fine: { min: [-.26, -.32, .52], max: [.26, .3, 1.2], k: 1.7 },
  anim: { wave: { amp: .20, freq: 1.35, lag: .62, headAmp: .24 }, jawOpen: .78, skullOpen: .24, lunge: -.05, lungeZ: .1, jawIdle: .07, roarUp: .1 },
  build(c) {
    c.bone('root', null, [0, 0, .1]);
    c.tube([[0, 0, .08, .255, .68], [0, .01, .36, .262, .70], [0, .01, .60, .225, .76]], { bones: ['body', 'neck'], parent: 'root', seg: 4 });
    c.bone('head', 'neck', [0, .0, .58]); c.bone('skull', 'head', [0, .02, .60]);
    c.tube([[0, .035, .56, .200, .84], [0, .040, .74, .165, .95], [0, .012, .92, .110, 1.12], [0, -.012, 1.04, .058, 1.4]], { bone: 'skull', seg: 4, g: 'skull', gk: .05, det: .1 });
    c.ell([.112, .118, .86], [.055, .030, .12], { bone: 'skull', m: true, g: 'skull', k: .04, det: .1, rot: [.12, .2, 0] });
    c.ell([.132, .012, .60], [.052, .175, .11], { bone: 'neck', m: true, k: .035, det: .12 });
    c.ell([.165, -.01, .47], [.02, .165, .024], { sub: true, k: .035, bone: 'neck', m: true, col: '#26261c', rot: [.22, 0, 0] });
    c.eye([.144, .080, .900], .0215, { bone: 'skull', iris: '#a87f28', look: [.85, .2, .5], pupil: 'round', shine: .02 });
    c.bone('jaw', 'head', [0, -.075, .60]);
    c.tube([[0, -.130, .54, .085, 1.5], [0, -.150, .74, .068, 1.8], [0, -.142, .92, .048, 2.05], [0, -.122, 1.06, .026, 2.4]], { bone: 'jaw', g: 'jaw', gk: .02, seg: 3, k: .04, det: .1, col: '#8d8768' });
    c.ell([0, -.076, .94], [.22, .034, .27], { sub: true, k: .015, bone: 'jaw', rot: [-.04, 0, 0], col: '#7a332c', mat: 'flesh' });
    c.teeth([[.140, -.045, .80], [.118, -.044, .90], [.076, -.044, 1.0], [.022, -.046, 1.065]], { bone: 'skull', n: 11, len: .050, r: .0095, dir: [0, -1, -.1], col: '#efe4c4' });
    c.teeth([[.118, -.112, .82], [.096, -.110, .92], [.060, -.108, 1.01], [.016, -.106, 1.065]], { bone: 'jaw', n: 10, len: .040, r: .0085, dir: [0, 1, -.05], col: '#efe4c4' });
    c.spike([.066, -.036, 1.02], [.070, -.155, 1.0], .017, { bone: 'skull', m: true, col: '#f3ead0' }); c.spike([.044, -.115, 1.045], [.046, -.018, 1.03], .015, { bone: 'jaw', m: true, col: '#f3ead0' });
    c.tube([[0, 0, .12, .255, .68], [0, 0, -.16, .235, .62], [0, .005, -.44, .180, .56], [0, .015, -.72, .115, .5], [0, .03, -.96, .062, .45], [0, .06, -1.18, .018, .5]], { bones: ['t0', 't1', 't2', 't3', 't4'], at: [0, 1, 2, 3, 4], parent: 'root', seg: 4 });
    c.front = ['body', 'neck']; c.back = ['t0', 't1', 't2', 't3', 't4']; c.neck = ['neck'];
    const F = { col: '#5f5a40', col2: '#2f2e24', ragged: true, flutter: .45 };
    c.tube([[.15, -.075, .42, .05, 1], [.26, -.15, .26, .034, 1], [.35, -.20, .06, .012, 1]], { bones: ['PL_0'], parent: 'neck', g: 'lobeP', gk: .08, m: true, seg: 3, col: '#6b664a' });
    c.fin([[.16, -.09, .44], [.27, -.16, .25], [.36, -.205, .04]], [[.33, -.16, .42], [.45, -.27, .16], [.42, -.27, -.10]], { bone: 'PL_0', m: true, rays: 22, ...F }); c.fin([[.16, -.09, .40], [.27, -.16, .22], [.36, -.205, .04]], [[.16, -.19, .18], [.28, -.26, .02], [.42, -.27, -.10]], { bone: 'PL_0', m: true, rays: 18, ...F });
    c.fin([[.06, -.19, -.30], [.055, -.16, -.42], [.05, -.13, -.50]], [[.18, -.33, -.46], [.19, -.33, -.60], [.12, -.20, -.66]], { bone: 't1', m: true, rays: 16, ...F });
    c.fin([[0, .19, -.32], [0, .155, -.48], [0, .125, -.58]], [[0, .30, -.50], [0, .31, -.64], [0, .18, -.70]], { rays: 14, ...F }); c.fin([[0, .125, -.62], [0, .10, -.76], [0, .08, -.86]], [[0, .30, -.80], [0, .31, -.96], [0, .16, -.98]], { rays: 16, ...F }); c.fin([[0, -.12, -.60], [0, -.09, -.74], [0, -.06, -.84]], [[0, -.31, -.76], [0, -.31, -.92], [0, -.15, -.94]], { rays: 16, ...F });
    c.fin([[0, -.05, -.90], [0, .0, -1.04], [0, .055, -1.18]], [[0, -.36, -1.16], [0, -.26, -1.28], [0, .02, -1.36]], { nu: 24, rays: 26, ...F }); c.fin([[0, .07, -.94], [0, .075, -1.06], [0, .07, -1.18]], [[0, .22, -1.18], [0, .24, -1.32], [0, .16, -1.42]], { nu: 20, rays: 20, ...F });
  },
  paint: shade(H('#3a3f34'), H('#7f7548'), H('#c7bd96')),
  glsl: `if(mid==0.){ float s=texture(uN3,P*vec3(2.4,2.,3.4)).r; base*=mix(1.,.38,smoothstep(.50,.60,s)*smoothstep(-.12,.06,P.y)); float hd=smoothstep(.225,.262,P.z)*(1.-smoothstep(.2,.4,det)); if(hd>0.){ float pit=texture(uN3,P*13.).b, sm=smoothstep(.0,.05,abs(texture(uN3,P*3.1).r-.5)); base*=mix(1.,(.5+.7*smoothstep(.02,.25,pit))*(.45+.55*sm),hd); gHd+=vec2(texture(uN3,(P+dFdx(P))*13.).b-pit,texture(uN3,(P+dFdy(P))*13.).b-pit)*.32*hd; rgh=mix(rgh,.5,hd); } }`
};

/** petit Cheirolepis : fuseau doré, en banc */
export const petit = {
  id: 'delta_petit', file: 'delta', skin: 'fish', scale: 60, axisY: 0, col: '#c4b478', rough: .24, res: 46, aquatic: true, k: .03, bump: .8, rim: 1.3,
  anim: { wave: { amp: .26, freq: 3.2, lag: .8, headAmp: .2 }, jawOpen: .5 },
  build(c) {
    c.bone('root', null, [0, 0, .08]);
    c.tube([[0, 0, .06, .108, .62], [0, .004, .26, .104, .66], [0, 0, .42, .074, .74], [0, -.008, .54, .028, .9]], { bones: ['body', 'head'], at: [0, 1], parent: 'root', seg: 4 });
    c.tube([[0, 0, .08, .108, .62], [0, 0, -.12, .092, .56], [0, .006, -.32, .056, .5], [0, .018, -.50, .024, .5], [0, .045, -.64, .008, .5]], { bones: ['t0', 't1', 't2', 't3'], at: [0, 1, 2, 3], parent: 'root', seg: 3 });
    c.front = ['body']; c.back = ['t0', 't1', 't2', 't3']; c.neck = ['head'];
    c.ell([0, -.03, .50], [.05, .006, .08], { sub: true, k: .006, bone: 'head', col: '#4a2a22' }); c.eye([.052, .022, .435], .021, { bone: 'head', iris: '#f0d070', look: [1, .1, .15] });
    const F = { col: '#d6a85a', col2: '#b5663a', ragged: true, flutter: .6, nu: 12, nv: 4 };
    c.fin([[.05, -.055, .30], [.055, -.065, .24]], [[.16, -.12, .16], [.12, -.12, .08]], { bone: 'body', m: true, rays: 10, ...F }); c.fin([[0, .07, -.16], [0, .05, -.32]], [[0, .20, -.30], [0, .09, -.42]], { rays: 12, ...F }); c.fin([[0, -.07, -.14], [0, -.04, -.32]], [[0, -.18, -.30], [0, -.08, -.42]], { rays: 12, ...F });
    c.fin([[0, .0, -.44], [0, .045, -.64]], [[0, -.17, -.66], [0, .02, -.72]], { rays: 14, ...F }); c.fin([[0, .035, -.46], [0, .05, -.64]], [[0, .16, -.72], [0, .12, -.80]], { rays: 12, ...F });
  },
  paint: shade(H('#4e6a5a'), H('#d8bd6a'), H('#f6ecd0')),
  glsl: `if(mid==0.){ float l=smoothstep(.016,.006,abs(P.y-.006)); base=mix(base,vec3(.85,.42,.12),l*.7*step(P.z,.24)); rgh=.2; }`
};

/** Bothriolepis : petit placoderme en boîte, deux bras articulés, fouille la vase */
export const bothrio = {
  id: 'delta_bothrio', file: 'delta', skin: 'smooth', col: '#8a5f42', rough: .5, res: 60, aquatic: true, k: .035, bump: 2.2, detail: 1, rim: .8,
  anim: { wave: { amp: .30, freq: 1.8, lag: .8, headAmp: .1 }, eatDown: .3 },
  build(c) {
    c.bone('root', null, [0, .10, .1]); c.bone('body', 'root', [0, .1, .12]); c.bone('head', 'body', [0, .1, .36]);
    // cuirasse : dos caréné, ventre plat, angles francs
    c.tube([[0, .10, -.06, .108, 1.25], [0, .115, .10, .132, 1.32], [0, .105, .28, .118, 1.42], [0, .092, .40, .086, 1.55]], { bone: 'body', seg: 3, col: '#96633f' });
    c.ell([0, .205, .08], [.022, .05, .20], { bone: 'body', k: .05, col: '#b27a4c' }); c.ell([.150, .062, .14], [.038, .026, .25], { bone: 'body', m: true, k: .04, col: '#b27a4c' }); c.ell([0, -.02, .12], [.3, .045, .5], { bone: 'body', sub: true, k: .03, col: '#c9a57c' });
    c.ell([0, .092, .44], [.115, .068, .10], { bone: 'head', k: .02, col: '#a3714a' }); c.ell([0, .11, .345], [.2, .2, .006], { sub: true, k: .012, bone: 'body', col: '#3a2418' });
    c.eye([.024, .160, .455], .015, { bone: 'head', iris: '#e8cf8a', look: [.35, 1, .25] });
    c.arm({ name: 'A', parent: 'body', pts: [[.145, .055, .30, .030], [.245, .040, .12, .026], [.285, .030, -.12, .008]], bulge: [1, 1], gk: .03, k: .012, det: 1, col: '#b9814f' });
    c.tube([[0, .10, -.04, .092, 1.05], [0, .095, -.20, .066, .8], [0, .10, -.38, .040, .7], [0, .125, -.55, .018, .7], [0, .16, -.70, .006, .7]], { bones: ['t0', 't1', 't2', 't3'], at: [0, 1, 2, 3], parent: 'root', seg: 3, det: .35, col: '#6f6a4c' });
    c.back = ['t0', 't1', 't2', 't3']; c.neck = ['head'];
    const F = { col: '#8a7a52', col2: '#5a4a35', ragged: true, flutter: .5, nu: 14, nv: 4 }; c.fin([[0, .15, -.16], [0, .135, -.34]], [[0, .30, -.28], [0, .19, -.42]], { rays: 12, ...F }); c.fin([[0, .10, -.42], [0, .155, -.70]], [[0, -.02, -.62], [0, .13, -.76]], { rays: 16, ...F });
  },
  paint(p, n, c, w) { if (w.mat) return c; const u = sat((n[1] + .3) / 1); return mx(H('#d9c49c'), c, .25 + .75 * u); },
  glsl: `if(mid==0.&&P.z>-.03){ vec2 q=P.xz*26.; float w=abs(sin(q.x+3.*nA.r)*sin(q.y+3.*nB.r)); base*=.72+.5*smoothstep(.0,.35,w); float t0=texture(uN3,P*24.).b; gHd+=vec2(texture(uN3,(P+dFdx(P))*24.).b-t0,texture(uN3,(P+dFdy(P))*24.).b-t0); float seam=min(abs(P.x),abs(P.z-.02)); base*=.45+.55*smoothstep(.0,.012,seam); rgh=.42; }`
};

/** Grand mille-pattes cuirassé : s'enroule quand on l'approche (c.curl 0..1) */
const NS = 11;
export const mille = {
  id: 'delta_mille', file: 'delta', skin: 'chitin', col: '#5a2616', rough: .34, res: 72, k: .012, bump: .8, rim: 1.1, anim: { noBreath: true, dieRoll: 2.6 },
  build(c) {
    const L = 1.16, z = i => .52 - i * L / NS; c.bone('root', null, [0, .075, .05]);
    const nm = i => 's' + i; for (let i = 0; i < NS; i++) c.bone(nm(i), i ? nm(i - 1) : 'root', [0, .075, z(i)]);
    c.bone('head', nm(0), [0, .075, z(0)]); // tête attachée au premier anneau
    c.ell([0, .072, .565], [.056, .046, .052], { bone: 'head', col: '#3b1a12' }); c.eye([.040, .092, .592], .011, { bone: 'head', iris: '#1c1410', look: [.8, .5, .4] });
    for (const s of [1]) c.spike([.028, .09, .600], [.105, .135, .715], .009, { bone: 'head', m: true, col: '#2a130c', bend: [.02, .03, 0], seg: 7 });
    for (let i = 0; i < NS; i++) { const t = i / (NS - 1), w = .072 * (.80 + .45 * Math.sin(Math.PI * (.12 + .78 * t))), zz = z(i) - .045;
      c.ell([0, .082, zz], [w * 1.42, w * .95, .068], { bone: nm(i), col: i % 2 ? '#6e3220' : '#4c2016' }); c.ell([w * 1.35, .070, zz - .012], [.036, .015, .046], { bone: nm(i), m: true, col: '#d08a3c', k: .014 }); // carènes orangées
      for (const o of [0, 1]) { const b = `l${i}${o}L`, zb = zz + .024 - o * .046; c.bone(b, nm(i), [w * .75, .05, zb], true); c.spike([w * .8, .052, zb], [w * 1.75 + .02, .0, zb - .01], .011, { bone: b, m: true, col: '#c98a48', col2: '#7a3d1e', bend: [.022, .030, 0], seg: 4, rs: 5 }); } }
  },
  animate(c, dt, st) { const B = c.B, k = c.curl || 0, w = st.sp / (c.P.ext * c.obj.scale.x); c.lp = (c.lp || 0) + dt * (3 + w * 16) * (w > .05 ? 1 : 0); for (let i = 0; i < NS; i++) { ry(B['s' + i], (1 - k) * Math.sin(c.lp * .35 - i * .55) * .10 + k * (i ? .62 + .02 * i : .3) + (1 - k) * c.turnS * .05); for (const o of [0, 1]) for (const s of ['L', 'R']) { const b = B[`l${i}${o}${s}`], a = Math.sin(c.lp + (i * 2 + o) * .75 + (s === 'L' ? 0 : .5)); ry(b, a * .42 * (1 - k)); rz(b, (s === 'L' ? 1 : -1) * (Math.max(0, Math.cos(c.lp + (i * 2 + o) * .75)) * .35 * (1 - k) - k * .9)); } } B.root.position.z += k * .12; B.root.position.x -= k * .16; },
  glsl: `if(mid==0.){ base*=.8+.5*smoothstep(.5,.62,nA.r); rgh=.32; }`
};

const spiderLegs = (c, par, L, o) => L.forEach((q, i) => c.leg({ name: 'P' + i, parent: par, idx: i, pts: [[q[0], o.y, q[1], o.r], [q[0] + (q[2] - q[0]) * .48, o.h, q[1] + (q[3] - q[1]) * .42, o.r * .82], [q[2], .004, q[3], o.r * .34]], bulge: [1.15, 1], gk: .02, k: .012, seg: 2, col: o.col, cols: o.cols }));
/** Trigonotarbide : cousin sans soie des araignées, abdomen à plaques, très vif */
export const trigo = {
  id: 'delta_trigo', file: 'delta', skin: 'chitin', col: '#4a3a2c', rough: .5, res: 84, k: .02, bump: .7, rim: 1.1, anim: { stride: .9, lift: .22, bob: .03, noBreath: true, dieRoll: 2.8, gallop: false },
  build(c) {
    c.bone('root', null, [0, .17, 0]); c.bone('head', 'root', [0, .17, .08]); c.bone('ab', 'root', [0, .18, -.04]);
    c.ell([0, .175, .12], [.115, .072, .145], { bone: 'head', col: '#6a4a30' }); c.ell([0, .222, .17], [.05, .03, .055], { bone: 'head', col: '#7c5836' });
    for (let i = 0; i < 6; i++) { const t = i / 5; c.ell([0, .195 - t * .02, -.07 - t * .27], [.150 * Math.sin(Math.PI * (.32 + .5 * t)) + .01, .092 * Math.sin(Math.PI * (.36 + .46 * t)) + .01, .052], { bone: 'ab', col: i % 2 ? '#8c5a30' : '#5e3b24', k: .012 }); }
    c.eye([.026, .245, .205], .016, { bone: 'head', iris: '#1a1210', look: [.4, .7, .6], shine: .02 }); c.spike([.045, .15, .25], [.05, .10, .315], .02, { bone: 'head', m: true, col: '#2a1812' }); c.spike([.07, .16, .22], [.10, .09, .36], .014, { bone: 'head', m: true, col: '#a9713c', bend: [.03, .03, .02] });
    spiderLegs(c, 'root', [[.09, .20, .36, .50], [.105, .12, .50, .22], [.105, .04, .48, -.14], [.09, -.02, .36, -.46]], { y: .165, h: .30, r: .022, cols: ['#8c5a30', '#5e3b24', '#c08a4a'] });
  },
  glsl: `if(mid==0.){ base*=.6+.6*smoothstep(.45,.6,nB.r); rgh=.5; }`
};

/** Scorpion dévonien : pinces devant, dard au-dessus — à prendre par derrière */
export const scorp = {
  id: 'delta_scorp', file: 'delta', skin: 'chitin', col: '#2f3a34', rough: .36, res: 84, k: .02, bump: .8, rim: 1.2, anim: { armSwing: .06, elbow: 0, stride: .9, lift: .18, bob: .02, noBreath: true, dieRoll: 2.8, gallop: false },
  build(c) {
    c.bone('root', null, [0, .12, 0]); c.bone('head', 'root', [0, .12, .20]);
    for (let i = 0; i < 7; i++) { const t = i / 6; c.ell([0, .125, .26 - t * .46], [.125 * Math.sin(Math.PI * (.36 + .42 * t)) + .005, .068, .046], { bone: i < 2 ? 'head' : 'root', col: i % 2 ? '#3f4c40' : '#27322d', k: .012 }); }
    c.eye([.022, .185, .275], .013, { bone: 'head', iris: '#161616', look: [.3, 1, .3] });
    // métasome recourbé + dard
    c.tube([[0, .125, -.22, .060, 1.15], [0, .16, -.38, .050, 1.1], [0, .29, -.49, .046, 1.1], [0, .44, -.46, .043, 1.1], [0, .53, -.33, .040, 1.1], [0, .54, -.22, .046, 1.1]], { bones: ['q0', 'q1', 'q2', 'q3', 'q4'], parent: 'root', seg: 2, soft: .25, col: '#4a563f' });
    for (const [y, z] of [[.21, -.445], [.365, -.49], [.49, -.40]]) c.ell([0, y, z], [.058, .035, .035], { bone: 'q2', k: .015, col: '#27322d' });
    c.spike([0, .54, -.20], [0, .455, -.10], .030, { bone: 'q4', col: '#c06a2a', col2: '#2a120a', bend: [0, .03, .035] });
    // pinces
    c.arm({ name: 'A', parent: 'head', pts: [[.085, .115, .28, .034], [.225, .14, .36, .032], [.205, .115, .50, .050], [.175, .11, .60, .044]], bulge: [1.1, 1.25, 1.2], gk: .02, k: .015, cols: ['#3f4c40', '#4a563f', '#7a6a3a', '#a9713c'] });
    c.spike([.185, .11, .60], [.120, .11, .76], .030, { bone: 'AL_2', m: true, col: '#a9713c', col2: '#3a1a0c', bend: [.03, 0, .01] }); c.spike([.215, .11, .57], [.215, .11, .75], .026, { bone: 'AL_2', m: true, col: '#a9713c', col2: '#3a1a0c', bend: [.03, 0, 0] });
    spiderLegs(c, 'root', [[.10, .20, .38, .36], [.11, .12, .43, .14], [.11, .04, .42, -.08], [.10, -.04, .36, -.30]], { y: .11, h: .22, r: .026, cols: ['#3f4c40', '#6a6a3e', '#a9713c'] });
  },
  animate(c, dt, st) { const B = c.B, a = c.arm_ || 0, t = c.t; for (const n of ['q0', 'q1', 'q2', 'q3', 'q4']) { rz(B[n], Math.sin(t * 1.4) * .03); rx(B[n], .05 * Math.sin(t * 1.1) - a * .10); } const r = st.act('roar'); if (r >= 0) { const o = Math.sin(r * Math.PI); for (const n of ['q1', 'q2', 'q3']) rx(B[n], o * .4); ry(B.AL_0, o * .5); ry(B.AR_0, -o * .5); } ry(B.AL_0, Math.sin(t * .9) * .08 + a * .3); ry(B.AR_0, -Math.sin(t * .9 + 1) * .08 - a * .3); },
  glsl: `if(mid==0.){ base*=.8+.5*smoothstep(.5,.62,nB.r); rgh=.26; }`
};
export default holo;
