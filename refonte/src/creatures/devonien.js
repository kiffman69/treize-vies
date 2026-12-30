// Faune du récif dévonien (−385 à −360 Ma) : placodermes, acanthodiens, céphalopodes à coquille, trilobite, euryptéride.
import * as THREE from '../../vendor/three.module.js';
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), cl = x => Math.max(0, Math.min(1, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const f1 = x => (+x).toFixed(4);
/** sutures de plaques osseuses : segments [u1,v1,u2,v2] vus de côté (z,y) et de dessus (z,|x|), coordonnées du modèle ; w = largeur */
const sutures = (ext, side, top, w, dark, face = []) => `{ 
#define SG(p,a,b) length((p)-(a)-((b)-(a))*clamp(dot((p)-(a),(b)-(a))/dot((b)-(a),(b)-(a)),0.,1.))
 vec3 q_=P*${f1(ext)}; q_+=(nB.rgb-.5)*${f1(w * 2.2)}; vec2 s_=q_.zy, t_=vec2(q_.z,abs(q_.x)); float ds=1e3,dt_=1e3; ${side.map(s => `ds=min(ds,SG(s_,vec2(${f1(s[0])},${f1(s[1])}),vec2(${f1(s[2])},${f1(s[3])})));`).join('')} ${top.map(s => `dt_=min(dt_,SG(t_,vec2(${f1(s[0])},${f1(s[1])}),vec2(${f1(s[2])},${f1(s[3])})));`).join('')}
 float up_=smoothstep(.55,.8,abs(vRestN.y)); float d_=mix(ds,dt_,up_); ${face.length ? `{ float df=1e3; vec2 f_=vec2(abs(q_.x),q_.y); ${face.map(s => `df=min(df,SG(f_,vec2(${f1(s[0])},${f1(s[1])}),vec2(${f1(s[2])},${f1(s[3])})));`).join('')} d_=mix(d_,df,smoothstep(.55,.75,vRestN.z)); }` : ''} float g_=smoothstep(0.,${f1(w)},d_); float aa_=1.-smoothstep(.35,1.6,fwidth(d_)/${f1(w)});`+ `gHd+=vec2(dFdx(g_),dFdy(g_))*.55*aa_; rgh=mix(.95,rgh,g_); base*=mix(1.,mix(${f1(dark)},1.,g_)*(1.+.22*exp(-pow((d_-${f1(w * 1.7)})/${f1(w)},2.))),aa_*.95); }`;

/** Dunkleosteus — tête et thorax cuirassés, lames osseuses en guise de dents, corps de requin. ~4 unités de long. */
export const dunkleosteus = {
  id: 'dunkleosteus', file: 'devonien', skin: 'smooth', col: '#4c5a63', rough: .5, res: 72, k: .12, bump: 1.1, detail: .8, rim: 1.0, aquatic: true,
  fine: { min: [-.8, -.95, .3], max: [.8, .8, 1.75], k: 1.9 },
  anim: { wave: { amp: .15, freq: .75, lag: .62, headAmp: .12 }, jawOpen: .62, skullOpen: .30, lunge: .06, lungeZ: .05, lookK: .3, roarUp: .1, jawIdle: .16 },
  glslLight: `reflectedLight.indirectDiffuse+=gAlb*vec3(.22,.21,.18); { float f_=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.5); totalEmissiveRadiance-=uTint*uFx.y*(f_*2.5+.25)*.75; }` /* halo de danger du moteur atténué : à cette taille il noyait la cuirasse */,
  preview: { mode: 'swim', faceD: 1.0, faceZ: .35, face: [.75, .1, .8] },
  build(c) {
    const arm = '#7a5238', arm2 = '#94694a';
    c.bone('root', null, [0, 0, .1]);
    // corps mou, façon requin
    c.tube([[0, .0, .35, .50, .80], [0, .01, -.10, .50, .80], [0, .02, -.55, .41, .74], [0, .05, -1.0, .285, .68], [0, .09, -1.42, .175, .62], [0, .17, -1.78, .105, .55], [0, .36, -2.12, .06, .5], [0, .62, -2.45, .02, .5]], { bones: ['t0', 't1', 't2', 't3', 't4'], at: [1, 2, 3, 4, 5], parent: 'root', seg: 4 });
    // bouclier thoracique
    c.bone('thorax', 'root', [0, 0, .3]);
    c.tube([[0, .06, -.12, .47, .86], [0, .06, .14, .555, .90], [0, .05, .44, .575, .94], [0, .05, .60, .54, .96]], { bone: 'thorax', g: 'thorax', gk: .035, seg: 3, col: arm, k: .1 });
    c.ell([0, .50, .12], [.10, .14, .42], { bone: 'thorax', g: 'thorax', col: arm2, k: .14, rot: [.10, 0, 0] });
    c.ell([.34, -.30, .30], [.16, .16, .34], { bone: 'thorax', g: 'thorax', m: true, col: arm2, k: .16 });
    // bouclier crânien : court, haut, face abrupte
    c.bone('head', 'thorax', [0, .16, .62]); c.bone('skull', 'head', [0, .20, .64]);
    c.tube([[0, .10, .66, .535, .98], [0, .15, .88, .49, 1.04], [0, .17, 1.12, .40, 1.14], [0, .15, 1.33, .30, 1.26], [0, .12, 1.45, .17, 1.6]], { bone: 'skull', g: 'skull', gk: .03, seg: 3, col: arm, k: .08 });
    c.ell([.41, -.13, .80], [.135, .27, .24], { bone: 'skull', g: 'skull', m: true, k: .08, col: arm2, rot: [.1, .10, 0] }); // joue
    c.ell([.30, -.10, 1.18], [.10, .10, .26], { bone: 'skull', g: 'skull', m: true, k: .08, col: arm2, rot: [.10, -.42, 0] }); // lèvre osseuse
    c.ell([.325, .335, 1.17], [.17, .055, .20], { bone: 'skull', g: 'skull', m: true, k: .05, col: arm2, rot: [.30, -.25, .42] }); c.ell([.40, .02, 1.12], [.07, .05, .20], { bone: 'skull', g: 'skull', m: true, k: .06, col: arm2, rot: [0, -.35, 0] }); // arcade froncée + pommette
    c.ell([0, .52, .86], [.10, .09, .32], { bone: 'skull', g: 'skull', k: .12, col: arm2, rot: [.16, 0, 0] }); c.ell([0, .30, 1.40], [.055, .24, .10], { bone: 'skull', g: 'skull', k: .09, col: arm2, rot: [-.45, 0, 0] }); c.ell([.17, .20, 1.46], [.09, .13, .07], { bone: 'skull', g: 'skull', m: true, sub: true, k: .10, col: arm });
    // mâchoire inférieure
    c.bone('jaw', 'head', [0, -.24, .62]);
    c.tube([[0, -.42, .58, .25, 1.65], [0, -.50, .84, .185, 1.95], [0, -.515, 1.10, .14, 2.0], [0, -.485, 1.31, .09, 2.1]], { bone: 'jaw', g: 'jaw', gk: .03, seg: 3, col: '#8a6a55', k: .07 });
    c.ell([0, -.355, 1.12], [.16, .085, .40], { sub: true, k: .05, bone: 'jaw', col: '#c2564a', mat: 'flesh', rot: [.05, 0, 0] });
    c.ell([0, -.18, 1.08], [.26, .14, .36], { sub: true, k: .05, bone: 'skull', col: '#9a3c36', mat: 'flesh' });
    c.ell([0, -.46, .98], [.14, .06, .26], { bone: 'jaw', g: 'langue', gk: .02, col: '#d0705f', mat: 'flesh' });
    // lames osseuses : coque lisse, épaisse au collet, tranchante au bord ; bord = [z,y] du devant vers l'arrière
    const lame = (bord, y0, x, toe, th, bone, c0, c1) => { for (const s of [1, -1]) { const cv = new THREE.CatmullRomCurve3(bord.map(q => new THREE.Vector3(q[0], q[1], 0)), false, 'catmullrom', .35), n = 34, m = 7, P = [], I = [], W = 2 * m + 1; for (let i = 0; i <= n; i++) { const q = cv.getPoint(i / n), en = Math.min(1, i / 3, (n - i) / 3); for (let j = 0; j < W; j++) { const v = 1 - Math.abs(j - m) / m, sd = j < m ? 1 : -1, t = j === m ? 0 : th * Math.pow(1 - v, .7) * (.35 + .65 * en); P.push(s * (x - toe * q.x + sd * t), y0 + (q.y - y0) * v, 1.2 + q.x); } } for (let i = 0; i < n; i++) for (let j = 0; j < W - 1; j++) { const a = i * W + j, k = s > 0 ? [a, a + W, a + 1, a + 1, a + W, a + W + 1] : [a, a + 1, a + W, a + 1, a + W + 1, a + W]; I.push(...k); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); c.part(g, { bone, col: c0, col2: c1, axis: i => 1 - Math.abs(i % W - m) / m, mat: 'hard', rough: .28 }); } };
    lame([[.245, -.12], [.225, -.26], [.19, -.42], [.165, -.50], [.13, -.41], [.07, -.29], [-.04, -.25], [-.18, -.29], [-.30, -.29], [-.38, -.18]], .02, .235, .42, .055, 'skull', '#8f7350', '#f0e4c4');
    lame([[.16, -.40], [.145, -.25], [.115, -.12], [.075, -.24], [.01, -.345], [-.12, -.33], [-.26, -.35], [-.36, -.46]], -.54, .175, .40, .05, 'jaw', '#7d6345', '#e8dab8');
    // œil + anneau sclérotique
    c.ell([.455, .175, 1.255], [.095, .105, .105], { sub: true, k: .035, bone: 'skull', m: true, col: '#2c211c' });
    c.eye([.372, .170, 1.225], .082, { bone: 'skull', iris: '#ffb02a', look: [.70, .02, .70], shine: .12 });
    for (const s of [1, -1]) { const g = new THREE.TorusGeometry(.080, .019, 8, 26); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(.70 * s, .02, .70).normalize())); g.translate(.392 * s, .171, 1.246); c.part(g, { bone: 'skull', col: '#c4ad86', mat: 'hard', rough: .4 }); }
    c.ell([.055, .005, 1.60], [.018, .014, .05], { sub: true, m: true, bone: 'skull', k: .02, col: '#1c1512' });
    // nageoires
    const lobe = (n, p, e, b, pts, o) => { c.tube([[...p, .10, 1], [...e, .04, 1]], { bones: [n + 'L_0'], parent: b, g: 'lobe' + n, gk: .12, m: true, seg: 3, axis: [0, 1, 0], col: '#46545d' }); c.fin(pts[0], pts[1], { bone: n + 'L_0', m: true, rays: 0, col: '#56666f', col2: '#22303a', flutter: .10, nu: 20, nv: 5, ...o }); };
    lobe('P', [.40, -.30, .02], [.66, -.44, -.18], 'root', [[[.44, -.31, .10], [.46, -.32, -.10], [.42, -.30, -.30]], [[1.02, -.62, -.32], [1.04, -.62, -.52], [.62, -.44, -.52]]]);
    lobe('V', [.20, -.27, -.72], [.32, -.36, -.90], 't0', [[[.20, -.27, -.66], [.21, -.28, -.80], [.17, -.24, -.94]], [[.46, -.47, -.98], [.44, -.45, -1.08], [.24, -.32, -1.08]]]);
    c.tube([[0, .36, -.42, .13, .35], [0, .60, -.68, .06, .3]], { bone: 't0', g: 'dors', gk: .16, col: '#3c4850' });
    c.fin([[0, .40, -.28], [0, .36, -.60], [0, .28, -.92]], [[0, .92, -.86], [0, .84, -1.00], [0, .40, -1.10]], { rays: 0, col: '#46545d', col2: '#1f2b33', flutter: .08, bones: ['t0', 't1'] });
    c.fin([[0, -.20, -1.06], [0, -.15, -1.20], [0, -.12, -1.36]], [[0, -.44, -1.30], [0, -.40, -1.40], [0, -.18, -1.48]], { rays: 0, col: '#56666f', col2: '#26343d', flutter: .1, bones: ['t2', 't3'] });
    c.fin([[0, .24, -1.66], [0, .42, -2.05], [0, .64, -2.46]], [[0, .34, -1.80], [0, .60, -2.18], [0, .98, -2.66]], { nu: 24, rays: 0, col: '#3f4c55', col2: '#1c2830', flutter: .2, bones: ['t3', 't4'] });
    c.fin([[0, .06, -1.58], [0, .22, -1.95], [0, .58, -2.44]], [[0, -.62, -2.16], [0, -.18, -2.22], [0, .72, -2.70]], { nu: 26, rays: 0, col: '#46545d', col2: '#1c2830', flutter: .2, bones: ['t3', 't4'] });
    c.front = ['thorax']; c.back = ['t0', 't1', 't2', 't3', 't4']; c.neck = ['head'];
  },
  paint(p, n, c, w) {
    if (w.mat) return c; const y = cl((n[1] + .45) / 1.0), k = sm(-.02, .16, c[0] - c[2]), gu = sm(-.55, -.85, n[1]) * sm(.85, 1.0, p[2]) * sm(-.36, -.26, p[1]);
    const A = mix(mix(mix(c, hx('#3d2a22'), sm(.45, 1, y) * .75), hx('#cbb48c'), sm(.42, .08, y) * .7), hx('#85503f'), gu);
    const top = hx('#2c3d48'), bel = hx('#d4d2c0'); return mix(mix(mix(c, top, sm(.45, .9, y)), bel, sm(.42, .1, y)), A, k);
  },
  glsl: `if(mid==0.){ float ar=step(vRest.z*4.1,9.); float z_=P.z*4.3; bool cu=z_>-.16&&vCol.r>vCol.b*1.03;` + `if(cu){ float tb=smoothstep(.36,.08,texture(uN3,P*30.).g), ta=1.-smoothstep(.02,.09,length(fwidth(P))*30.*.4); gHd+=vec2(dFdx(tb),dFdy(tb))*.22*ta; base*=.86+.22*tb; { float sc=abs(texture(uN3,P*vec3(3.,9.,2.)+.6).r-.5); base*=mix(1.45,1.,smoothstep(.0,.022,sc)); float ta2=texture(uN3,P*4.2+.1).r; base*=mix(.55,1.25,smoothstep(.35,.62,ta2)); } base*=mix(vec3(.72,.76,.86),vec3(1.22,1.02,.86),smoothstep(.35,.65,texture(uN3,P*1.7+.2).r)); rgh=.42; ` + sutures(4.3, [[.62, .62, .60, .12], [.60, .12, .66, -.30], [.64, .14, 1.02, .02], [1.02, .02, 1.36, .10], [.92, .02, .90, .34], [.90, .34, 1.06, .52], [1.02, .02, .98, -.24], [.30, .60, .34, .10], [.34, .10, .02, -.02], [.34, .10, .60, -.02], [.02, -.02, -.10, -.02], [.34, .10, .26, -.44], [.90, .34, .62, .42]], [[.62, 0, .62, .6], [.62, .16, .92, .17], [.92, .17, 1.12, .10], [1.12, .10, 1.4, .13], [.92, .17, .95, .5], [.30, 0, .32, .55], [.30, .24, -.1, .16], [1.12, .10, 1.12, 0]], .017, .22, [[0, .62, 0, .40], [0, .40, .11, .30], [.11, .30, .10, .10], [.10, .10, .0, .02], [.11, .30, .27, .30], [.10, .10, .26, .02], [.26, .02, .40, -.02], [.17, .62, .15, .34]]) + ` } else { float st=texture(uN3,P*vec3(1.4,.9,3.6)+.3).r; base*=mix(1.,.52,smoothstep(.50,.62,st)*smoothstep(-.2,.35,vRestN.y)); rgh=.5; } }`
};

/** Acanthodien (« requin épineux ») — petit poisson argenté, une épine devant chaque nageoire. ~1 unité. */
export const acanthodien = {
  id: 'acanthodien', file: 'devonien', skin: 'fish', scale: 58, scaleW: .2, col: '#b8c6cc', rough: .32, res: 44, k: .03, bump: .5, rim: 1.4, aquatic: true, matParams: { metalness: .35, envMapIntensity: 1.6 },
  anim: { wave: { amp: .26, freq: 3.2, lag: .8, headAmp: .3 }, jawOpen: .5, lunge: .05, jawIdle: .05 }, preview: { mode: 'swim', faceD: .3, faceZ: .0 },
  build(c) {
    const ep = '#f2e2b8', na = '#f0b050', nb = '#c9782c';
    c.bone('root', null, [0, 0, .06]);
    c.tube([[0, 0, .05, .122, .56], [0, .002, .22, .118, .60], [0, -.004, .36, .088, .66], [0, -.016, .455, .046, .8]], { bones: ['head'], at: [1], parent: 'root', seg: 4 });
    c.tube([[0, 0, .08, .122, .56], [0, 0, -.12, .100, .50], [0, .010, -.29, .060, .46], [0, .034, -.43, .026, .42], [0, .085, -.55, .006, .4]], { bones: ['t0', 't1', 't2'], at: [0, 1, 2], parent: 'root', seg: 4 });
    c.bone('jaw', 'head', [0, -.05, .33]); c.tube([[0, -.066, .32, .030, 1.3], [0, -.050, .43, .014, 1.5]], { bone: 'jaw', g: 'jaw', gk: .015, col: '#e8e6da' });
    c.ell([0, -.042, .43], [.045, .006, .06], { sub: true, k: .006, bone: 'head', col: '#5b2f2a', mat: 'flesh' });
    c.eye([.050, .020, .385], .026, { bone: 'head', iris: '#e9d9a0', look: [1, .1, .2] });
    c.ell([.068, -.005, .26], [.010, .06, .012], { sub: true, k: .015, bone: 'head', m: true, col: '#5f7078' });
    const sp = (a, b, r, o) => c.spike(a, b, r, { col: ep, seg: 4, rs: 5, ...o }), F = { rays: 8, col: na, col2: nb, flutter: .5, nu: 8, nv: 3 };
    sp([0, .10, .13], [0, .235, .03], .010, { bone: 'root' }); c.fin([[0, .105, .12], [0, .10, .05], [0, .095, -.01]], [[0, .225, .035], [0, .17, -.01], [0, .11, -.04]], { ...F, bone: 'root' });
    sp([0, .055, -.20], [0, .185, -.30], .009, { bone: 't1' }); c.fin([[0, .055, -.21], [0, .05, -.26], [0, .045, -.31]], [[0, .175, -.295], [0, .12, -.33], [0, .055, -.35]], { ...F, bone: 't1' });
    sp([0, -.055, -.17], [0, -.175, -.28], .009, { bone: 't1' }); c.fin([[0, -.055, -.18], [0, -.05, -.23], [0, -.04, -.28]], [[0, -.165, -.275], [0, -.12, -.30], [0, -.05, -.32]], { ...F, bone: 't1' });
    sp([.050, -.080, .24], [.165, -.165, .10], .012, { bone: 'head', m: true }); c.fin([[.052, -.082, .22], [.05, -.085, .18], [.045, -.088, .14]], [[.158, -.16, .10], [.12, -.145, .07], [.06, -.10, .08]], { ...F, bone: 'head', m: true });
    sp([.030, -.095, .02], [.075, -.165, -.07], .008, { bone: 'root', m: true }); for (const z of [.15, .085]) sp([.032, -.105, z], [.05, -.145, z - .05], .006, { bone: 'root', m: true });
    c.fin([[0, .035, -.42], [0, .06, -.49], [0, .09, -.56]], [[0, .10, -.47], [0, .13, -.55], [0, .19, -.66]], { ...F, nu: 10, bone: 't2' });
    c.fin([[0, .0, -.40], [0, .035, -.47], [0, .085, -.56]], [[0, -.17, -.56], [0, -.04, -.55], [0, .17, -.67]], { ...F, nu: 14, rays: 11, bone: 't2' });
    c.front = ['head']; c.back = ['t0', 't1', 't2']; c.neck = [];
  },
  paint(p, n, c, w) { if (w.mat) return c; const y = p[1]; const back = hx('#2f5a66'), silver = hx('#d5dee0'), bel = hx('#f4f1e4'); return mix(mix(silver, back, sm(.015, .075, y - p[2] * .02)), bel, sm(-.03, -.09, y)); },
  glsl: `if(mid==0.){ float l=smoothstep(.012,.004,abs(P.y-.028)); base=mix(base,vec3(.85,.42,.08),l*.8*smoothstep(.36,.3,P.z)); }`
};

/** Bothriolepis — placoderme de fond : boîte osseuse, yeux au sommet du crâne, bras articulés en étui d'os. ~1 unité. */
export const bothriolepis = {
  id: 'bothriolepis', file: 'devonien', skin: 'smooth', col: '#a8703c', rough: .55, res: 68, k: .035, bump: 1.4, rim: .8, aquatic: true,
  anim: { wave: { amp: .22, freq: 1.5, lag: .8, headAmp: .10 }, lookK: 0 }, preview: { mode: 'swim', faceD: .5, faceZ: -.05, face: [.6, .55, .7] },
  build(c) {
    const pl = '#b0713a', sk = '#8d8a5e';
    c.bone('root', null, [0, 0, .1]); c.bone('head', 'root', [0, .02, .27]);
    c.ell([0, .035, .06], [.185, .150, .25], { bone: 'root', g: 'boite', gk: .012, col: pl, k: .05 }); c.ell([0, .16, .03], [.045, .055, .19], { bone: 'root', g: 'boite', col: '#c58a4c', k: .07, rot: [.08, 0, 0] });
    c.ell([.125, -.045, .07], [.07, .05, .23], { bone: 'root', g: 'boite', m: true, col: '#c58a4c', k: .05 });
    c.ell([0, -.12, .06], [.24, .05, .32], { sub: true, k: .05, bone: 'root', col: '#e0c890' });
    c.ell([0, .012, .300], [.170, .092, .165], { bone: 'head', g: 'tete', gk: .010, col: pl, k: .04 }); c.ell([0, .085, .335], [.060, .040, .06], { bone: 'head', g: 'tete', col: '#c58a4c', k: .04 });
    c.ell([0, -.055, .42], [.055, .010, .03], { sub: true, k: .01, bone: 'head', col: '#5a2a20', mat: 'flesh' });
    c.eye([.023, .118, .350], .0135, { bone: 'head', iris: '#e8842a', look: [.45, .75, .5] });
    // bras cuirassés, articulés au « coude »
    c.tube([[.165, -.02, .235, .030, .9], [.262, -.025, .12, .025, .8], [.325, -.035, .02, .020, .8]], { bone: undefined, bones: ['PL_0'], parent: 'root', g: 'bras', gk: .012, m: true, seg: 3, axis: [0, 1, 0], col: '#c07e40' });
    c.tube([[.328, -.035, .015, .022, .7], [.368, -.045, -.10, .016, .7], [.362, -.055, -.24, .003, .7]], { bones: ['PL_1'], parent: 'PL_0', g: 'main', gk: .008, m: true, seg: 3, axis: [0, 1, 0], col: '#d39a56', rootBlend: 0 });
    for (let i = 0; i < 5; i++) { const t = i / 5; c.spike([.235 + .10 * t, -.025, .175 - .16 * t], [.285 + .10 * t, -.03, .145 - .16 * t], .007, { bone: 'PL_0', m: true, col: '#f0d9a4', seg: 3, rs: 5 }); c.spike([.352 + .02 * Math.sin(t * 3), -.04, -.02 - .17 * t], [.396 + .01 * Math.sin(t * 3), -.045, -.055 - .17 * t], .006, { bone: 'PL_1', m: true, col: '#f0d9a4', seg: 3, rs: 5 }); }
    c.tube([[0, .03, -.12, .105, .85], [0, .025, -.26, .070, .72], [0, .035, -.40, .040, .6], [0, .065, -.52, .018, .5], [0, .11, -.62, .005, .5]], { bones: ['t0', 't1', 't2'], at: [0, 1, 2], parent: 'root', seg: 4, col: sk });
    const F = { rays: 9, col: '#c9a65a', col2: '#7d5a2c', flutter: .4, nu: 12, nv: 4 };
    c.fin([[0, .10, -.18], [0, .085, -.25], [0, .07, -.32]], [[0, .22, -.27], [0, .20, -.33], [0, .10, -.37]], { ...F, bone: 't0' });
    c.fin([[0, .02, -.38], [0, .05, -.50], [0, .11, -.62]], [[0, -.10, -.54], [0, -.02, -.59], [0, .15, -.70]], { ...F, nu: 16, bones: ['t1', 't2'] }); c.fin([[0, .06, -.42], [0, .08, -.52], [0, .11, -.62]], [[0, .10, -.48], [0, .14, -.58], [0, .18, -.69]], { ...F, bones: ['t1', 't2'] });
    c.front = ['head']; c.back = ['t0', 't1', 't2']; c.neck = [];
  },
  paint(p, n, c, w) { if (w.mat) return c; const y = cl(n[1] * .6 + .5), tail = p[2] < -.14; if (tail) return mix(hx('#e2d6a8'), hx('#6d7040'), sm(.3, .8, y)); return mix(hx('#ecd9a2'), mix(c, hx('#7a3f22'), sm(.6, 1, y) * .55), sm(.15, .5, y)); },
  animate(c, dt, s) { const a = Math.sin(s.t * (3 + s.eff * 5)); for (const [n, k] of [['PL_0', 1], ['PR_0', -1]]) { s.ry(s.B[n], k * (.12 + .32 * a)); s.rz(s.B[n], k * (.1 + .12 * a)); } s.ry(s.B.PL_1, .18 + .3 * a); s.ry(s.B.PR_1, -.18 - .3 * a); },
  glsl: `if(mid==0.&&P.z*1.17>-.17){ float tb=smoothstep(.38,.08,texture(uN3,P*13.).g); gHd+=vec2(dFdx(tb),dFdy(tb))*.8; base*=.74+.5*tb; if(abs(P.x)<.165) ` + sutures(1.17, [[.235, .16, .225, -.1], [.03, .2, .05, -.02], [.05, -.02, .23, -.015], [.05, -.02, -.14, -.02]], [[.235, 0, .235, .2], [.06, .0, .04, .13], [.04, .13, .235, .10], [.04, .13, -.12, .09], [.36, .0, .30, .07], [.30, .07, .235, .07], [.30, .07, .34, .16]], .009, .34) + ` }`
};

/** Trilobite (façon Phacops) — marche au fond, rainures et gros yeux composés. Le ventre est à y=−.30 (le jeu pose l'animal .30 au-dessus du sol). */
export const trilobite = {
  id: 'trilobite', file: 'devonien', skin: 'chitin', col: '#7d5a7a', rough: .38, res: 58, k: .03, bump: 1, rim: 1, aquatic: true,
  anim: { wave: { amp: .05, freq: 2, lag: .5, headAmp: .1, axis: 'x' } }, preview: { mode: 'swim', faceD: .45, face: [.6, .55, .7] },
  build(c) {
    const y0 = -.27; c.bone('root', null, [0, y0, 0]); c.bone('head', 'root', [0, y0, .2]);
    c.ell([0, y0 + .03, .30], [.33, .12, .22], { bone: 'head', col: '#8d6486', k: .03 }); c.ell([0, y0 + .10, .36], [.13, .10, .15], { bone: 'head', col: '#c98f6a', k: .03 });
    c.tube([[0, y0 + .03, .18, .115, 2.6], [0, y0 + .03, -.06, .105, 2.5], [0, y0 + .025, -.26, .08, 2.3]], { bones: ['s0', 't0'], parent: 'root', seg: 3, col: '#8d6486' });
    c.tube([[0, y0 + .08, .18, .085, 1.1], [0, y0 + .075, -.10, .07, 1.05], [0, y0 + .055, -.34, .035, 1]], { bone: 't0', seg: 3, col: '#c98f6a', k: .02 });
    c.ell([0, y0 + .02, -.34], [.17, .06, .13], { bone: 't0', col: '#8d6486', k: .03 });
    c.ell([0, y0 - .10, 0], [.6, .10, .7], { sub: true, bone: 'root', k: .02, col: '#c9a98a' });
    c.ell([.175, y0 + .125, .30], [.045, .055, .065], { bone: 'head', m: true, k: .015, col: '#e8c46a', rough: .12 });
    c.spike([.30, y0 + .01, .22], [.36, y0 - .01, -.10], .03, { bone: 'head', m: true, col: '#b98a8f', flat: .5, flatAxis: [0, 1, 0], bend: [.03, 0, 0] });
    for (let i = 0; i < 7; i++) c.spike([.18, y0 - .0, .14 - i * .065], [.33 - i * .012, y0 - .055, .10 - i * .072], .010, { bone: i < 3 ? 's0' : 't0', m: true, col: '#c9a07a', seg: 3, rs: 4, bend: [0, .03, 0] });
    for (const s of [1]) c.spike([.05, y0 + .02, .50], [.16, y0 + .08, .78], .008, { bone: 'head', m: true, col: '#d9b48c', seg: 5, rs: 4, bend: [.03, .06, 0] });
    c.front = ['head']; c.back = ['s0', 't0']; c.neck = [];
  },
  displace(x, y, z) { if (y < -.27) return 0; const th = z < .15 && z > -.42 ? 1 : 0, a = Math.abs(x); return th * .010 * Math.sin(z * 88 + a * 6) - .016 * Math.exp(-Math.pow((a - .115) / .022, 2)) * (z < .42 ? 1 : 0); },
  glsl: `if(mid==0.){ float z=P.z*1.2, ax=abs(P.x*1.2); float rb=sin(z*88.+ax*6.)*step(z,.15)*step(-.42,z); base*=1.+.35*rb; base=mix(base,base*vec3(.45,.4,.55),smoothstep(.5,.62,texture(uN3,P*2.6).r)*.8); if(vCol.r>.75&&vCol.b<.5&&z>.2&&ax>.1){ float e=texture(uN3,P*34.).g; base*=.5+1.1*smoothstep(.35,.1,e); rgh=.1; } }`
};

// Céphalopodes : le jeu avance vers +Z ; ils nagent coquille en avant, tentacules à la traîne.
const bras = (c, n, r, z, L, col, par) => { for (let i = 0; i < 3; i++) c.bone('te' + i, par, [0, r.y, z]); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .3, x = Math.cos(a) * r.r, y = r.y + Math.sin(a) * r.r, l = L * (.75 + .5 * ((i * 37 % 10) / 10)); c.spike([x * .6, r.y + (y - r.y) * .6, z + .02], [x * 1.7, r.y + (y - r.y) * 1.7 - .02, z - l], r.t, { bone: 'te' + i % 3, col, col2: '#f6e3c4', mat: 'flesh', seg: 7, rs: 6, bend: [x * .9, (y - r.y) * .9 + .02 * Math.sin(i * 5), 0], prof: t => 1 - t * .82 }); } };
const jet = (c, dt, s) => { for (let i = 0; i < 3; i++) { s.rx(s.B['te' + i], Math.sin(s.t * 3 + i * 2) * .14); s.ry(s.B['te' + i], Math.cos(s.t * 2.3 + i * 1.7) * .14); } const k = s.act('jet'); if (k >= 0) { const o = Math.sin(k * Math.PI); for (let i = 0; i < 3; i++) s.B['te' + i].scale.set(1 - o * .45, 1 - o * .45, 1 + o * .35); } else for (let i = 0; i < 3; i++) s.B['te' + i].scale.setScalar(1); };
export const ammonoide = {
  id: 'ammonoide', file: 'devonien', skin: 'smooth', col: '#e2cfa8', rough: .28, res: 64, k: .012, bump: .8, rim: 1.2, aquatic: true, matParams: { metalness: .1 },
  anim: { wave: { amp: .04, freq: 1.4, lag: .5, headAmp: .5, axis: 'x' } }, preview: { mode: 'swim', faceD: .5 },
  build(c) {
    c.bone('root', null, [0, .02, 0]); const pts = [], N = 26, T = 2.35 * Math.PI * 2, b = .155; for (let i = 0; i < N; i++) { const th = T * i / (N - 1), r = .355 * Math.exp(b * (th - T)), a = -2.75 - (T - th) * -1; pts.push([0, .05 - Math.sin(a) * -r, Math.cos(a) * r + .1, r * .52, .62]); }
    c.tube(pts, { bone: 'root', seg: 2, k: .012 });
    const e = pts[N - 1], hz = e[2] - .02, hy = e[1]; c.bone('head', 'root', [0, hy, hz]);
    c.ell([0, hy - .06, hz - .10], [.095, .125, .15], { bone: 'head', g: 'corps', gk: .015, col: '#c96f4a', mat: 'flesh', k: .03 }); c.ell([0, hy - .02, hz - .06], [.105, .15, .06], { bone: 'head', g: 'corps', col: '#e0966a', mat: 'flesh', k: .03 });
    c.eye([.088, hy - .03, hz - .13], .032, { bone: 'head', iris: '#f0c860', look: [1, .1, -.3], pupil: 'bar' });
    { const g = new THREE.TorusGeometry(1, .13, 10, 30); g.scale(.118, .188, .10); g.rotateX(.30); g.translate(0, hy - .015, hz - .035); c.part(g, { bone: 'root', col: '#ecdcb4', rough: .3 }); }
    bras(c, 10, { y: hy - .08, r: .075, t: .017 }, hz - .22, .30, '#c25a3c', 'head'); c.back = []; c.front = ['head'];
  },
  paint(p, n, c, w) { return c; },
  animate: jet,
  glsl: `if(mid==0.){ vec2 q=(P.zy*1.02-vec2(.1,.05)); float a=atan(q.y,q.x), r=length(q); float s=sin(a*13.+log(max(r,.01))*9.+(nA.r-.5)*5.); float ri=sin(a*70.+log(max(r,.01))*30.); gHd+=vec2(dFdx(ri),dFdy(ri))*.12; base=mix(base,vec3(.42,.12,.045),smoothstep(-.15,.35,s)*smoothstep(.04,.12,r)*.88); base=mix(base,base*vec3(1.1,.95,.8),.5); rgh=.24; }`
};
export const orthocone = {
  id: 'orthocone', file: 'devonien', skin: 'smooth', col: '#efe0bd', rough: .3, res: 64, k: .02, bump: .8, rim: 1.2, aquatic: true,
  anim: { wave: { amp: .03, freq: 1.2, lag: .5, headAmp: .5, axis: 'x' } }, preview: { mode: 'swim', faceD: .4 },
  build(c) {
    c.bone('root', null, [0, 0, 0]); c.bone('head', 'root', [0, 0, -.22]);
    c.tube([[0, 0, -.20, .098, 1], [0, 0, .10, .066, 1], [0, 0, .40, .034, 1], [0, 0, .66, .006, 1]], { bone: 'root', seg: 4 });
    c.ell([0, 0, -.20], [.078, .078, .03], { bone: 'head', sub: true, k: .01, col: '#b8683e' });
    c.ell([0, -.008, -.26], [.078, .080, .095], { bone: 'head', g: 'corps', gk: .012, col: '#a8506a', mat: 'flesh', k: .03 });
    c.eye([.070, .012, -.28], .026, { bone: 'head', iris: '#f4d47a', look: [1, .1, -.3], pupil: 'bar' });
    { const g = new THREE.TorusGeometry(.090, .012, 10, 30); g.translate(0, 0, -.243); c.part(g, { bone: 'root', col: '#f2e6c8', rough: .3 }); }
    bras(c, 10, { y: -.005, r: .055, t: .013 }, -.33, .24, '#b8567a', 'head'); c.back = []; c.front = ['head'];
  },
  animate: jet,
  glsl: `if(mid==0.){ float z=P.z*1.25; float a=atan(P.y,P.x); float s=sin(z*62.+sin(a*3.)*1.1+(nA.r-.5)*3.); float ri=sin(z*230.); gHd+=vec2(dFdx(ri),dFdy(ri))*.10; base=mix(base,vec3(.50,.13,.05),smoothstep(.0,.4,s)*(.55+.45*smoothstep(-.6,.6,sin(a+1.57)))*.9); rgh=.26; }`
};

/** Euryptéride (scorpion de mer) — pinces devant, palettes natatoires, queue segmentée. ~1 unité. Posé au fond (ventre à y=−.28). */
export const eurypteride = {
  id: 'eurypteride', file: 'devonien', skin: 'chitin', col: '#6a3f34', rough: .4, res: 66, k: .025, bump: 1.1, rim: 1, aquatic: true,
  anim: { wave: { amp: .10, freq: 1.2, lag: .6, headAmp: .08 }, lookK: 0 }, preview: { mode: 'swim', faceD: .55, face: [.6, .5, .75] },
  build(c) {
    const y = -.20, A = '#7a4636', B = '#e0a24a'; c.bone('root', null, [0, y, .1]); c.bone('head', 'root', [0, y, .18]);
    c.tube([[0, y, .15, .058, 2.55], [0, y + .002, .24, .062, 2.5], [0, y, .315, .046, 2.6]], { bone: 'head', g: 'tete', gk: .008, col: A, seg: 3 }); c.ell([0, y + .045, .22], [.06, .02, .09], { bone: 'head', g: 'tete', col: B, k: .03 });
    c.tube([[0, y + .005, .13, .062, 2.3], [0, y + .005, .0, .064, 2.45], [0, y, -.12, .052, 2.0], [0, y, -.26, .036, 1.35], [0, y, -.38, .026, 1.15]], { bones: ['t0', 't1', 't2'], at: [0, 2, 3], parent: 'root', seg: 4, col: A });
    c.ell([0, y + .005, -.475], [.075, .012, .10], { bone: 't2', g: 'telson', gk: .01, col: B }); c.spike([0, y + .005, -.52], [0, y + .015, -.64], .014, { bone: 't2', col: B });
    c.ell([.118, y + .040, .262], [.024, .022, .042], { bone: 'head', g: 'tete', m: true, col: '#e8c050', k: .008, rough: .1, rot: [0, -.25, 0] });
    // pinces (chélicères)
    c.tube([[.045, y, .33, .014, 1], [.095, y + .015, .43, .012, 1], [.075, y + .01, .52, .020, 1]], { bones: ['KL_0'], parent: 'head', g: 'pince', gk: .01, m: true, seg: 3, col: '#94553c' });
    c.spike([.088, y + .01, .52], [.070, y + .01, .66], .020, { bone: 'KL_0', m: true, col: B, bend: [.030, 0, 0], seg: 6 }); c.bone('KL_1', 'KL_0', [.058, y + .01, .52], true); c.spike([.060, y + .01, .52], [.058, y + .01, .645], .015, { bone: 'KL_1', m: true, col: B, bend: [-.030, 0, 0], seg: 6 });
    for (let k = 0; k < 4; k++) { const z = .28 - k * .055, L = .20 + k * .035; c.spike([.11, y - .01, z], [.11 + L * .62, y + .035, z + .06 - k * .05], .013, { bone: 'head', m: true, col: '#a8623f', seg: 4, prof: t => 1 - t * .3 }); c.spike([.11 + L * .62, y + .035, z + .06 - k * .05], [.11 + L, y - .085, z + .09 - k * .085], .010, { bone: 'head', m: true, col: '#e0a860', seg: 4 }); }
    c.tube([[.12, y, .13, .020, 1], [.23, y + .01, .07, .017, 1], [.29, y, -.02, .018, 1]], { bones: ['RL_0'], parent: 'head', g: 'rame', gk: .01, m: true, seg: 3, col: '#94553c' }); c.ell([.305, y - .003, -.070], [.042, .019, .075], { bone: 'RL_0', g: 'rame', m: true, col: B, k: .015, rot: [0, -.4, 0] });
    c.front = ['head']; c.back = ['t0', 't1', 't2']; c.neck = [];
  },
  displace(x, y, z) { return z < .13 && z > -.42 ? .006 * (((z * 17 + 100) % 1) - .5) : 0; },
  paint(p, n, c, w) { if (w.mat) return c; return n[1] < -.2 ? mix(c, hx('#d8c79a'), .7) : c; },
  animate(c, dt, s) { const a = Math.sin(s.t * (2 + s.eff * 6)); s.ry(s.B.RL_0, .45 * a); s.ry(s.B.RR_0, -.45 * a); const b = Math.max(s.act('bite') >= 0 ? Math.sin(s.act('bite') * Math.PI) : 0, s.act('roar') >= 0 ? .9 : .15 + .1 * Math.sin(s.t * 1.7)); s.ry(s.B.KL_1, -b * .7); s.ry(s.B.KR_1, b * .7); s.ry(s.B.KL_0, .25 * b); s.ry(s.B.KR_0, -.25 * b); s.rx(s.B.KL_0, -.2 * b); s.rx(s.B.KR_0, -.2 * b); },
  glsl: `if(mid==0.){ float z=P.z*1.3; float sg=fract(z*17.+100.); float in_=step(z,.13)*step(-.42,z); base*=mix(1.,mix(.45,1.25,smoothstep(0.,.35,sg)),in_); base=mix(base,vec3(.75,.38,.08),in_*smoothstep(.86,.98,sg)*.8); base*=mix(1.,.55,smoothstep(.5,.62,texture(uN3,P*3.).r)); }`
};
export default dunkleosteus;
