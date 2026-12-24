// Bestiaire des schistes de Burgess, −508 Ma : Anomalocaris, Opabinia, trilobite Olenoides, Marrella, Waptia, Ottoia, Hallucigenia, Wiwaxia.
import * as THREE from '../../vendor/three.module.js';
import { clamp, lerp, smooth } from '../core/noise.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), mirB = n => n.endsWith('L') ? n.slice(0, -1) + 'R' : n;
/** géométrie miroir (x → −x) */
const mirG = g => { const o = g.clone(), p = o.attributes.position, n = o.attributes.normal, ix = o.index.array; for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); } for (let i = 0; i < ix.length; i += 3) { const a = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = a; } return o; };
const idxd = g => { if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };
const duo = (c, g, o) => { idxd(g); c.part(g, o); c.part(mirG(g), { ...o, bone: mirB(o.bone) }); };
/** plaque paramétrique (u,v)→[x,y,z], visible des deux côtés */
const sheet = (c, f, nu, nv, o) => { const P = [], I = [], t = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...f(i / nu, j / nv)); t.push(o.t ? o.t(i / nu, j / nv) : j / nv); } const W = nv + 1; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * W + j; I.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const b = g.clone(); b.setIndex(I.map((_, i) => I[i - i % 3 + 2 - i % 3])); const n = b.attributes.normal.array; for (let i = 0; i < n.length; i++) n[i] *= -1; const ax = i => t[i]; c.part(b, { ...o, axis: ax }); c.part(g, { ...o, axis: ax, col: o.under ?? o.col, col2: o.under ?? o.col2 }); };
/** article d'appendice : petit fût évasé le long de +Z */
const seg = (p, L, r0, r1, fl = 1.12, ky = 1.25) => { const pr = [[0, r0 * .82], [.12, r0], [.55, lerp(r0, r1, .5) * .97], [.9, r1 * fl], [1, r1 * .9]], g = new THREE.LatheGeometry(pr.map(([z, r]) => new THREE.Vector2(r, z * L)), 12); g.rotateX(Math.PI / 2); g.scale(1, ky, 1); g.translate(...p); g.computeVertexNormals(); return idxd(g); };
const ball = (p, r, w = 16, h = 12) => { const g = new THREE.SphereGeometry(1, w, h); g.scale(...(Array.isArray(r) ? r : [r, r, r])); g.translate(...p); return g; };
/** œil composé noir verni */
/** lumière renvoyée par la vase claire : les ventres restent lisibles vus d'en dessous */
const SOL = k => `{ vec3 wn_=normalize((vec4(normal,0.)*viewMatrix).xyz); reflectedLight.indirectDiffuse+=gAlb*sunMod(vWPos)*uSunCol*vec3(.95,.92,.78)*${k.toFixed(2)}*pow(saturate(.5-.5*wn_.y),1.5); }`;
const OEIL = `if(mid==3.&&vMat.y<.2){ vec4 q=texture(uN3,P*26.); float nv_=saturate(dot(normalize(vViewPosition),normalize(vNormal))); base=vec3(.17,.055,.02)*(.5+q.b)*mix(.06,1.,smoothstep(.985,.86,nv_))+base*.15; rgh=.3; }`;

// ————————————————————————————— ANOMALOCARIS
const NF = 12;
export const anomalocaris = {
  id: 'anomalocaris', file: 'cambrien', skin: 'chitin', col: '#a8402a', rough: .42, res: 78, k: .035, bump: 1.3, detail: .8, rim: .9, aquatic: true, aoLen: .1,
  anim: { wave: { amp: .055, freq: .55, lag: .55, headAmp: .2, axis: 'x' }, lunge: .12, lookK: .25, dieRoll: 2.4 },
  preview: { mode: 'swim', face: [.5, .25, .9], faceD: .62, faceZ: .25 },
  build(c) {
    const bel = '#e2a878', dk = '#6a1d1a';
    c.bone('root', null, [0, 0, .25]);
    c.tube([[0, 0, .25, .185, 1.6], [0, 0, .5, .185, 1.62], [0, .0, .74, .158, 1.62], [0, -.005, .92, .118, 1.5], [0, -.01, 1.03, .06, 1.5]], { bones: ['b0', 'neck', 'head'], at: [0, 1, 2], parent: 'root', seg: 3 });
    c.tube([[0, 0, .28, .185, 1.6], [0, 0, 0, .172, 1.5], [0, 0, -.28, .142, 1.42], [0, .005, -.56, .108, 1.35], [0, .01, -.82, .076, 1.3], [0, .015, -1.04, .045, 1.3], [0, .02, -1.16, .015, 1.4]], { bones: ['t0', 't1', 't2', 't3', 't4'], at: [0, 1, 2, 3, 4], parent: 'root', seg: 3 });
    c.front = ['b0', 'neck']; c.back = ['t0', 't1', 't2', 't3', 't4']; c.neck = ['neck', 'head'];
    c.ell([0, .115, .80], [.17, .055, .20], { bone: 'head', k: .015, col: '#7a241c', rough: .3 }); // bouclier dorsal
    // yeux pédonculés
    c.bone('EyeL', 'head', [.19, .09, .80], true);
    c.tube([[.15, .075, .80, .052], [.27, .125, .80, .034], [.345, .15, .80, .040]], { bone: 'EyeL', g: 'st', gk: .04, k: .02, m: true, seg: 3, col: '#c9683c' });
    duo(c, ball([.395, .17, .80], [.082, .088, .096], 20, 16), { bone: 'EyeL', col: '#1a2430', rough: .16, det: .3 });
    // bouche en rondelle d'ananas (32 plaques, 4 grandes)
    const M = [0, -.176, .68]; c.part(ball(M, [.115, .012, .115]), { bone: 'head', col: '#16070a', mat: 'flesh', rough: .3 });
    for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, big = i % 8 === 0, L = big ? .125 : .096, w = .028, g = new THREE.BoxGeometry(w, .022, L, 1, 1, 3), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const v = p.getZ(q) / L + .5; p.setX(q, p.getX(q) * (.45 + v * .75)); p.setY(q, p.getY(q) * (.5 + .7 * Math.sin(v * 2.6)) - (1 - v) * .012); } g.translate(0, 0, .042 + L / 2); g.rotateY(a); g.translate(M[0], M[1] - .006, M[2]); g.computeVertexNormals(); c.part(g, { bone: 'head', col: big ? '#d68b45' : i % 2 ? '#b5622f' : '#c97a3b', rough: .35 }); if (i % 2 === 0) c.spike([Math.sin(a) * .06, M[1] - .01, M[2] + Math.cos(a) * .06], [Math.sin(a) * .015, M[1] - .035, M[2] + Math.cos(a) * .015], .008, { bone: 'head', col: '#f0d9a8', seg: 2, rs: 5 }); }
    // grands appendices frontaux : 13 articles, épines ventrales par paires
    let z = .98, y = -.055, par = 'head'; const nA = 13; for (let i = 0; i < nA; i++) { const u = i / (nA - 1), L = lerp(.088, .050, u), r0 = lerp(.062, .020, Math.pow(u, .85)), r1 = lerp(.062, .020, Math.pow((i + 1) / nA, .85)), n = 'A' + i + 'L', x = .098; c.bone(n, par, [x, y, z], true); par = n; duo(c, seg([x, y, z], L * 1.06, r0, r1), { bone: n, col: i % 2 ? '#c2552b' : '#a53d22', col2: '#e39a55', axis: undefined, rough: .3 });
      if (i > 0 && i < nA - 1) { const l = (i % 2 ? .165 : .095) * (1 - u * .55), zz = z + L * .6; for (const s of [-1, 1]) { c.spike([x + s * r0 * .45, y - r0 * .9, zz], [x + s * (r0 * .8 + .012), y - r0 - l, zz + l * .30], .0125 * (1 - u * .4), { bone: n, m: true, col: '#7d2418', col2: '#f2cf96', bend: [s * .008, 0, l * .16], seg: 5, rs: 6 }); if (i % 2 && s > 0) for (const q of [.35, .62]) c.spike([x, y - r0 - l * q, zz + l * .12 * q], [x, y - r0 - l * q - .012, zz + .045], .005, { bone: n, m: true, col: '#d99a5c', seg: 2, rs: 5 }); } c.spike([x, y + r0, zz + L * .2], [x, y + r0 + .03, zz + L * .55], .010, { bone: n, m: true, col: '#5e1a16', seg: 2, rs: 5 }); }
      z += L; if (i === nA - 1) for (const [a, b, l] of [[.0, .03, .07], [.02, -.02, .06], [-.02, -.04, .055]]) c.spike([x, y, z - .01], [x + a, y + b, z + l], .011, { bone: n, m: true, col: '#e8bd80', col2: '#fff0cc', seg: 3 }); }
    // volets natatoires : hanche + bout souple
    const ax = z => lerp(.29, .07, smooth(.55, -1.05, z)); const chain = z => z > .4 ? 'neck' : z > .22 ? 'b0' : z > -.02 ? 't0' : z > -.28 ? 't1' : z > -.54 ? 't2' : z > -.8 ? 't3' : 't4';
    for (let i = 0; i < NF; i++) { const z = .60 - i * .136, sp = (.40 + .27 * Math.sin(Math.PI * clamp(.22 + i / NF * .72))) * (i > 8 ? 1 - (i - 8) * .12 : 1), x = ax(z) * .82, a = 'F' + i + 'L', b = 'G' + i + 'L', y = -.035; c.bone(a, chain(z), [x, y, z], true); c.bone(b, a, [x + sp * .45, y, z - .05], true);
      c.fin([[x, y + .012, z + .125], [x * .98, y + .02, z], [x * .94, y - .012, z - .135]], [[x + sp * .64, y + .02, z + .065], [x + sp * 1.02, y, z - .10], [x + sp * .80, y - .015, z - .25]], { bone: a, tipBones: [b, b], m: true, nu: 12, nv: 7, rays: 8, col: '#c04a28', col2: '#7e1f26', rough: .38, flutter: .10, bulge: [0, .02, 0] });
      c.spike([x - .01, y + .004, z + .10], [x + sp * .66, y + .014, z + .035], .013, { bone: a, m: true, col: '#7a2018', bend: [0, .01, .03], seg: 6, rs: 5 }); }
    // éventail caudal
    for (let i = 0; i < 3; i++) { const z = -.86 - i * .10, a = 'Q' + i + 'L', e = .55 + i * .22; c.bone(a, 't4', [.05, .03, z], true); const L = .46 - i * .05, d = [Math.cos(e) * .72, Math.sin(e) * .95, -.62]; c.fin([[.045, .025, z + .05], [.04, .03, z], [.035, .035, z - .045]], [[.05 + d[0] * L * .8, .03 + d[1] * L * .85, z + d[2] * L * .55], [.05 + d[0] * L, .03 + d[1] * L, z + d[2] * L], [.05 + d[0] * L * .55, .03 + d[1] * L * .62, z + d[2] * L * 1.25]], { bone: a, m: true, nu: 9, nv: 7, rays: 9, col: '#c04a28', col2: '#5c1524', flutter: .16, rough: .4 }); }
    const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255), B = h(bel), D = h(dk); this.paint = (p, n, col) => { const k = smooth(.25, -.55, n[1]), d = smooth(.3, .95, n[1]) * .55; return col.map((v, i) => lerp(lerp(v, D[i], d), B[i], k * .85)); };
  },
  // anneaux du corps, bandes sombres, lames branchiales ; œil composé
  glsl: /* glsl */`{ float Z=P.z*2.3; if(mid==0.){ float ph=(Z-.02)/.136; float f=fract(ph), on=smoothstep(.66,.56,Z)*smoothstep(-1.12,-1.0,Z); float gv=smoothstep(.12,.0,min(f,1.-f))*on; base*=1.-.55*gv; float dor=smoothstep(.0,.6,vRestN.y); base=mix(base,vec3(.90,.42,.16),smoothstep(.62,.75,f)*smoothstep(.98,.85,f)*on*dor*.55); float med=exp(-pow(P.x*2.3/.045,2.))*dor*on; base=mix(base,vec3(.10,.018,.02),med*.6); float hm=(1.-pow(abs(f*2.-1.),3.))*on; gHd+=clamp(vec2(dFdx(hm),dFdy(hm)),-.3,.3)*2.5; rgh=.36; }
     if(mid==2.){ gH*=.2; float u=vEx.x*.5+.5,v=vEx.y*.5+.5; base=mix(base,vec3(.95,.52,.22),smoothstep(.80,.97,v)*.65); base*=mix(.7,1.,smoothstep(0.,.25,v)); base=mix(base,vec3(.16,.03,.05),smoothstep(.55,.62,nA.r+.15*sin(v*14.+u*5.))*.55*(1.-v*.4)); gTr=.9; } ${OEIL} }`, glslLight: SOL(.36),
  animate(c, dt, st) {
    const { t, rx, ry, rz, B, act } = st, e = st.eff ?? .5; c.fw = (c.fw || 0) + dt * (3.2 + 6.5 * clamp(e, 0, 1.2)); const A = .20 + .30 * clamp(e, 0, 1.1), gl = c.glide || 0;
    for (let i = 0; i < NF; i++) for (const s of [1, -1]) { const S = s > 0 ? 'L' : 'R', p = c.fw - i * .44, k = A * (1 - gl * .45); rz(B['F' + i + S], s * (k * Math.sin(p) + .05)); rx(B['F' + i + S], .20 * k * Math.cos(p)); rz(B['G' + i + S], s * k * 1.25 * Math.sin(p - .9)); }
    for (let i = 0; i < 3; i++) for (const s of [1, -1]) rz(B['Q' + i + (s > 0 ? 'L' : 'R')], s * (.09 * Math.sin(t * 1.6 - i * .5) + clamp(c.turnS, -1, 1) * s * .15));
    // appendices : au repos pendants, écartés pendant l'annonce, refermés à la morsure
    const bi = act('bite'), ro = act('roar'), open = Math.max(c.grab || 0, ro >= 0 ? Math.sin(Math.min(1, ro * 1.6) * Math.PI * .5) * (1 - smooth(.85, 1, ro)) : 0), shut = bi >= 0 ? Math.sin(clamp(bi * 1.15) * Math.PI) : 0; c.op = lerp(c.op ?? 0, open, 1 - Math.exp(-8 * dt)); c.shu = lerp(c.shu ?? 0, shut, 1 - Math.exp(-22 * dt));
    for (const s of [1, -1]) { const S = s > 0 ? 'L' : 'R', w = Math.sin(t * 1.15 + s * .5); ry(B['A0' + S], s * (.10 + c.op * .55 - c.shu * .22)); rx(B['A0' + S], .30 - c.op * .75 + c.shu * .2); for (let i = 1; i < 13; i++) rx(B['A' + i + S], clamp(.115 + .035 * w + .02 * Math.sin(t * 2.3 - i * .5) - c.op * (.17 - i * .006) + c.shu * .24 + (c.feel || 0) * .10 * Math.sin(t * 5 - i * .55 + s), -.12, .45)); rz(B['Eye' + S], s * .07 * Math.sin(t * .8 + s)); ry(B['Eye' + S], .12 * Math.sin(t * .6)); }
    rz(B.root, -c.turnS * .28);
  }
};

// ————————————————————————————— OPABINIA (5 yeux, trompe à pince)
export const opabinia = {
  id: 'opabinia', file: 'cambrien', skin: 'chitin', col: '#4f7f86', rough: .4, res: 76, k: .03, bump: 1.1, rim: .8, aquatic: true,
  anim: { wave: { amp: .05, freq: .9, lag: .6, headAmp: .2, axis: 'x' }, lookK: .4, dieRoll: 2 }, preview: { mode: 'swim', face: [.8, .3, .6], faceD: .55, faceZ: .2 },
  build(c) {
    c.bone('root', null, [0, 0, .1]);
    c.tube([[0, 0, .1, .118, 1.35], [0, .005, .34, .112, 1.35], [0, .01, .50, .092, 1.3], [0, .01, .62, .05, 1.2]], { bones: ['b0', 'head'], at: [0, 1], parent: 'root', seg: 3 });
    c.tube([[0, 0, .12, .118, 1.35], [0, 0, -.15, .108, 1.3], [0, 0, -.42, .086, 1.25], [0, .005, -.66, .058, 1.2], [0, .01, -.82, .02, 1.2]], { bones: ['t0', 't1', 't2', 't3'], at: [0, 1, 2, 3], parent: 'root', seg: 3 }); c.front = ['b0']; c.back = ['t0', 't1', 't2', 't3']; c.neck = ['head'];
    // trompe annelée
    c.tube([[0, -.03, .58, .040], [0, -.075, .70, .034], [0, -.15, .78, .031], [0, -.215, .88, .029], [0, -.215, 1.0, .027], [0, -.17, 1.10, .028]], { bones: ['N0', 'N1', 'N2', 'N3', 'N4'], at: [0, 1, 2, 3, 4], parent: 'head', g: 'nose', gk: .03, k: .012, seg: 3, col: '#c98a5a' });
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) c.spike([s * .012, -.165 + s * .012, 1.10 + i * .012], [s * (.03 + i * .004), -.13 + s * .03 - i * .012, 1.19 - i * .012], .010, { bone: 'N4', col: '#e9c48e', seg: 3, bend: [s * .02, .01, 0] });
    // cinq yeux pédonculés
    for (const [x, y, z, r] of [[0, .175, .53, .036], [.062, .165, .56, .038], [.125, .118, .50, .040]]) { const b = x ? 'eL' + 0 : 'e'; const g = ball([x, y, z], r, 14, 10); c.spike([x * .65, .06, z - .02], [x, y, z], .017, { bone: 'head', m: !!x, col: '#7fb0a8', prof: () => 1, seg: 3 }); if (x) duo(c, g, { bone: 'head', col: '#241423', rough: .16 }); else c.part(g, { bone: 'head', col: '#241423', rough: .16 }); }
    for (let i = 0; i < 10; i++) { const z = .36 - i * .108, x = lerp(.13, .05, i / 10), sp = .235 - i * .010, a = 'F' + i + 'L', p = z > .1 ? 'b0' : z > -.15 ? 't0' : z > -.42 ? 't1' : 't2'; c.bone(a, p, [x, -.02, z], true); c.fin([[x, -.01, z + .07], [x, -.01, z], [x * .9, -.02, z - .07]], [[x + sp * .7, -.03, z + .02], [x + sp, -.05, z - .07], [x + sp * .7, -.05, z - .15]], { bone: a, m: true, nu: 9, nv: 5, rays: 8, col: '#5fa39d', col2: '#d9824e', flutter: .12, rough: .35 }); }
    for (let i = 0; i < 3; i++) { const z = -.60 - i * .06, e = .6 + i * .25, L = .26; c.fin([[.03, .02, z + .03], [.03, .025, z], [.03, .02, z - .03]], [[.03 + Math.cos(e) * L * .7, .02 + Math.sin(e) * L * .8, z - .06], [.03 + Math.cos(e) * L * .8, .02 + Math.sin(e) * L, z - .15], [.03 + Math.cos(e) * L * .45, .02 + Math.sin(e) * L * .6, z - .2]], { bone: 't3', m: true, nu: 7, nv: 5, rays: 7, col: '#5fa39d', col2: '#d9824e', flutter: .15 }); }
    this.paint = (p, n, col) => { const k = smooth(.2, -.6, n[1]); return [lerp(col[0], .86, k * .7), lerp(col[1], .74, k * .7), lerp(col[2], .60, k * .7)]; };
  },
  glsl: /* glsl */`{ float Z=P.z*1.95; if(mid==0.){ float nz=smoothstep(.62,.68,Z); float f=fract(mix(Z/.108,Z/.028,nz)); float gv=smoothstep(.16,.0,min(f,1.-f)); base*=1.-.5*gv; base=mix(base,vec3(.75,.24,.07),smoothstep(.6,.75,f)*smoothstep(1.,.88,f)*smoothstep(.2,.8,vRestN.y)*(1.-nz)*.6); float hm=(1.-pow(abs(f*2.-1.),3.)); gHd+=clamp(vec2(dFdx(hm),dFdy(hm)),-.3,.3)*1.2; } if(mid==2.) gH*=.2; ${OEIL} }`, glslLight: SOL(.34),
  animate(c, dt, st) { const { t, rx, ry, rz, B } = st, e = st.eff ?? .4; c.fw = (c.fw || 0) + dt * (4 + 6 * clamp(e)); const k = .24 + .22 * clamp(e); for (let i = 0; i < 10; i++) for (const s of [1, -1]) rz(B['F' + i + (s > 0 ? 'L' : 'R')], s * (k * Math.sin(c.fw - i * .7) - .05)); for (let i = 0; i < 5; i++) { rx(B['N' + i], .16 * Math.sin(t * 1.1 - i * .7) + .04); ry(B['N' + i], .17 * Math.sin(t * .8 - i * .6)); } }
};

// ————————————————————————————— TRILOBITE (Olenoides) — s'enroule ; vulnérable juste après la mue
const NT = 7, TS = ['ceph', 's0', 's1', 's2', 'root', 's4', 's5', 's6', 'pyg'];
export const trilobite = {
  id: 'trilobite', file: 'cambrien', skin: 'chitin', col: '#6b5a4c', rough: .5, res: 40, rim: .7, aquatic: true, noFur: true,
  anim: { wave: { amp: 0 }, lookK: 0, dieRoll: 3 }, preview: { mode: 'swim', face: [.7, .7, 1], faceD: .5, faceZ: .1 },
  build(c) {
    const W = .30, dz = .070, z0 = .185, A = '#4a3b38', C = '#a8794a', U = '#b98f6a';
    c.bone('root', null, [0, .05, z0 - 3 * dz - .03]); let p = 'root'; for (let i = 2; i >= 0; i--) { c.bone('s' + i, p, [0, .05, z0 - i * dz - .06]); p = 's' + i; } c.bone('ceph', p, [0, .05, z0]); p = 'root'; for (let i = 4; i < 7; i++) { c.bone('s' + i, p, [0, .05, z0 - i * dz]); p = 's' + i; } c.bone('pyg', p, [0, .05, z0 - NT * dz]);
    const bn = i => i === 3 ? 'root' : 's' + i, ht = (x, w, a = .092, b = .052) => b * (1 - Math.pow(Math.abs(x / w), 3)) + a * Math.sqrt(Math.max(0, 1 - (x / (w * .33)) ** 2)) * .75;
    // céphalon : glabelle bombée, joues, yeux en croissant, pointes génales
    sheet(c, (u, v) => { const s = u * 2 - 1, a = s * Math.PI / 2, mx = Math.sin(a) * W * 1.06, mz = z0 + .02 + Math.cos(a) * .285, x = lerp(mx, s * W, v), z = lerp(mz, z0 - .012, v), gl = Math.sqrt(Math.max(0, 1 - (x / .112) ** 2 - Math.max(0, (z - z0 - .14) / .105) ** 2)) * .088, ch = .062 * (1 - Math.pow(Math.abs(s), 3)); return [x, .035 + (ch * smooth(0, .55, v) + gl * smooth(.05, .3, v)) + .012 * smooth(.09, .0, v), z]; }, 40, 16, { bone: 'ceph', col: A, col2: C, under: U, t: (u, v) => .5 + .5 * Math.sin(v * 5 + 1), rough: .42 });
    for (let i = 0; i < 3; i++) c.part(ball([.0, .118 - i * .006, z0 + .035 + i * .06], [.085 - i * .008, .016, .008]), { bone: 'ceph', col: '#2f2422' });
    duo(c, ball([.145, .098, z0 + .11], [.024, .026, .045], 12, 8), { bone: 'ceph', col: '#16181f', rough: .16 });
    c.spike([W * .96, .035, z0 + .03], [W * 1.10, .02, z0 - .24], .017, { bone: 'ceph', m: true, col: A, col2: C, bend: [.05, 0, 0], seg: 7 });
    for (const s of [1, -1]) c.spike([s * .06, .02, z0 + .27], [s * .34, .07, z0 + .62], .0075, { bone: 'ceph', col: '#8a5a3a', bend: [s * .08, .06, .06], seg: 10, prof: t => 1 - t * .75 });
    for (let i = 0; i < NT; i++) { const w = W * (1 - .035 * i - .006 * i * i), z = z0 - i * dz; sheet(c, (u, v) => { const s = u * 2 - 1, x = s * w; return [x, .035 + ht(x, w) + .014 * Math.sin(v * Math.PI) - .006 * v, z - v * dz * 1.22 - Math.pow(Math.abs(s), 2.4) * .055]; }, 28, 4, { bone: bn(i), col: i % 2 ? '#7d6250' : A, col2: C, under: U, t: (u, v) => v * v, rough: .45 }); c.spike([w * .97, .035, z - .085], [w * 1.12, .02, z - .155], .013, { bone: bn(i), m: true, col: C, seg: 3 }); c.spike([0, .035 + .125, z - .05], [0, .035 + .165, z - .105], .010, { bone: bn(i), col: '#2f2422', seg: 3 }); }
    const w = W * (1 - .035 * 7 - .006 * 49), zp = z0 - NT * dz; sheet(c, (u, v) => { const s = u * 2 - 1, a = s * Math.PI / 2, x = lerp(s * w, Math.sin(a) * w * .8, v), z = lerp(zp - Math.pow(Math.abs(s), 2.4) * .05, zp - .03 - Math.cos(a) * .19, v); return [x, .035 + ht(x, w, .085, .045) * (1 - v * v) + .007 * Math.sin(v * 22) * (1 - v), z]; }, 28, 14, { bone: 'pyg', col: A, col2: C, under: U, t: (u, v) => .5 + .5 * Math.sin(v * 22), rough: .42 });
    for (const [x, z, l] of [[.17, -.02, .10], [.145, -.09, .12], [.095, -.15, .13], [.035, -.18, .12]]) c.spike([x * .95, .03, zp + z], [x * 1.35, .02, zp + z - l], .012, { bone: 'pyg', m: true, col: A, col2: C, seg: 4 });
    for (let i = 0; i < NT; i++) { const z = z0 - i * dz + .02, b = 'L' + i + 'L'; c.bone(b, bn(i), [.09, .05, z], true); c.spike([.09, .05, z], [.27, -.035, z + .02], .013, { bone: b, m: true, col: '#b07f56', bend: [.03, .055, 0], seg: 6, rs: 5, prof: t => 1 - t * .7 }); }
  },
  glsl: `if(mid==3.&&vMat.y>.2){ vec4 q=texture(uN3,P*7.), k=texture(uN3,P*22.); base*=.72+.6*q.r; base=mix(base,vec3(.50,.27,.10),smoothstep(.5,.62,q.r)*.35); base*=1.-.35*smoothstep(.3,.12,k.g); gH=k.r*.5+k.b*.4; } ${OEIL}`,
  animate(c, dt, st) { const { t, rx, rz, ry, B } = st, k = c.roll = lerp(c.roll || 0, c.rollW || 0, 1 - Math.exp(-9 * dt)), a = k * .69; for (let i = 0; i < 4; i++) rx(B[TS[i]], a * (i ? .9 : 1.15)); for (let i = 5; i < 9; i++) rx(B[TS[i]], -a * (i < 8 ? .9 : 1.15)); B.root.position.y += k * .20; rx(B.root, k * .25); const w = c.lw = (c.lw || 0) + dt * (2 + 26 * clamp(st.sp / 1.2, 0, 1.5)); for (let i = 0; i < NT; i++) for (const s of [1, -1]) { const b = B['L' + i + (s > 0 ? 'L' : 'R')]; ry(b, Math.sin(w - i * .8 + (s > 0 ? 0 : Math.PI)) * .35 * clamp(st.sp, .06, 1)); rz(b, -s * k * .9); } }
};

// ————————————————————————————— MARRELLA (« crabe dentelle », irisée)
export const marrella = {
  id: 'marrella', file: 'cambrien', skin: 'chitin', col: '#3c4a6e', rough: .25, res: 56, k: .02, rim: 1.2, aquatic: true,
  anim: { wave: { amp: .10, freq: 3, lag: .5, headAmp: .1, axis: 'x' }, lookK: .1 }, preview: { mode: 'swim', face: [.7, .5, .9], faceD: .5 },
  build(c) {
    c.bone('root', null, [0, 0, .12]); c.ell([0, .02, .22], [.095, .055, .12], { bone: 'root', k: .03, col: '#3b2a62' });
    c.tube([[0, .01, .16, .062, 1.2], [0, .005, -.02, .046, 1.1], [0, 0, -.2, .032, 1], [0, 0, -.38, .018, 1], [0, 0, -.48, .006, 1]], { bones: ['t0', 't1', 't2'], at: [0, 1, 2], parent: 'root', seg: 3, col: '#7c5a86' }); c.back = ['t0', 't1', 't2'];
    const H = '#39285e', H2 = '#e0a7c4'; c.spike([.07, .03, .26], [.34, .02, -.40], .034, { bone: 'root', m: true, col: H, col2: H2, bend: [.27, .05, .06], seg: 14, rs: 8, prof: t => (.30 + .8 * Math.sin(Math.min(1, t * 1.3 + .12) * 2.2)) * Math.pow(1 - t, .75) });
    c.spike([.035, .06, .22], [.13, .20, -.50], .032, { bone: 'root', m: true, col: H, col2: H2, bend: [.06, .19, .04], seg: 14, rs: 8, prof: t => (.28 + .8 * Math.sin(Math.min(1, t * 1.3 + .12) * 2.2)) * Math.pow(1 - t, .75) });
    c.spike([.035, .0, .31], [.30, .03, .78], .009, { bone: 'root', m: true, col: '#b98cc0', bend: [.03, .05, .12], seg: 10, prof: t => 1 - .7 * t }); c.spike([.055, -.015, .28], [.27, -.06, .42], .016, { bone: 'root', m: true, col: '#6a4a86', col2: '#e2a8c8', bend: [.02, .02, .08], seg: 6, prof: t => 1 - .5 * t });
    for (let i = 0; i < 9; i++) { const z = .14 - i * .058, b = 'L' + i + 'L', k = 1 - i * .075, p = i < 3 ? 't0' : i < 6 ? 't1' : 't2'; c.bone(b, p, [.035 * k, 0, z], true); c.spike([.035 * k, 0, z], [.21 * k, -.13 * k, z + .02], .010 * k + .002, { bone: b, m: true, col: '#8f6a9a', col2: '#f0c0b0', bend: [.04, .05, 0], seg: 5, rs: 5 }); c.fin([[.035 * k, .004, z + .02], [.09 * k, .02, z + .01], [.14 * k, .01, z]], [[.05 * k, .01, z - .07], [.13 * k, .0, z - .10], [.20 * k, -.02, z - .08]], { bone: b, m: true, nu: 6, nv: 3, rays: 12, col: '#d98aa0', col2: '#ffd9cf', ragged: true, flutter: .2 }); }
    duo(c, ball([.05, .045, .325], .014, 8, 6), { bone: 'root', col: '#0c0a14', rough: .16 });
  },
  glslLight: `{ float m2=mid_(); if(m2==0.||m2==3.){ vec3 Vq=normalize(vViewPosition); float nv=saturate(dot(Vq,normal)); vec3 ir=.5+.5*cos(6.283*(vec3(0.,.33,.66)+nv*1.5+vRest.z*3.+vRest.x*2.)); reflectedLight.indirectSpecular+=ir*(pow(1.-nv,1.5)*.24+.035)*sunMod(vWPos)*uSunCol*.6; } }`,
  animate(c, dt, st) { const { rx, ry, rz, B } = st; const w = c.lw = (c.lw || 0) + dt * (5 + 16 * clamp(st.eff ?? .5)); for (let i = 0; i < 9; i++) for (const s of [1, -1]) { const b = B['L' + i + (s > 0 ? 'L' : 'R')]; ry(b, s * Math.sin(w - i * .75) * .42); rz(b, s * Math.cos(w - i * .75) * .18); } }
};

// ————————————————————————————— WAPTIA (la « crevette », en essaim)
export const waptia = {
  id: 'waptia', file: 'cambrien', skin: 'smooth', col: '#e8854a', rough: .28, res: 52, k: .02, rim: 1, aquatic: true,
  anim: { wave: { amp: .16, freq: 3.2, lag: .5, headAmp: .1, axis: 'x' }, lookK: .1 }, preview: { mode: 'swim', face: [.9, .3, .5], faceD: .5 },
  build(c) {
    c.bone('root', null, [0, 0, .12]); c.tube([[0, .02, .16, .075, .8], [0, .01, 0, .058, .85], [0, 0, -.16, .040, .95], [0, -.01, -.32, .028, 1], [0, -.01, -.42, .018, 1.3]], { bones: ['t0', 't1', 't2'], at: [0, 1, 2], parent: 'root', seg: 3, col: '#f09a62' }); c.back = ['t0', 't1', 't2'];
    c.ell([0, .03, .20], [.072, .098, .19], { bone: 'root', k: .015, col: '#d4562a' }); c.ell([0, .02, .40], [.035, .035, .07], { bone: 'root', k: .03 });
    c.spike([.02, .03, .43], [.06, .045, .475], .010, { bone: 'root', m: true, prof: () => 1, col: '#e79a62', seg: 2 }); duo(c, ball([.066, .048, .485], .022, 10, 8), { bone: 'root', col: '#140d18', rough: .16 });
    c.spike([.015, .0, .45], [.16, .03, .85], .006, { bone: 'root', m: true, col: '#ffcfa0', bend: [.02, .05, .06], seg: 8, prof: t => 1 - .7 * t });
    c.fin([[.008, -.01, -.40], [.012, -.01, -.42], [.004, -.01, -.44]], [[.10, .0, -.54], [.10, -.01, -.64], [.02, -.01, -.62]], { bone: 't2', m: true, rays: 7, nu: 6, nv: 4, col: '#e0703c', col2: '#ffd2a8', flutter: .2 });
    for (let i = 0; i < 6; i++) { const z = .22 - i * .055; c.fin([[.035, -.03, z + .02], [.035, -.035, z], [.035, -.03, z - .02]], [[.075, -.12, z], [.08, -.14, z - .035], [.06, -.12, z - .06]], { bone: i < 3 ? 'root' : 't0', m: true, rays: 5, nu: 4, nv: 3, col: '#f0b184', col2: '#ffe6cc', flutter: .9 }); }
  },
  glsl: `if(mid==0.){ float f=fract(P.z*15.); base*=1.-.35*smoothstep(.2,.0,min(f,1.-f))*step(P.z,.02); base=mix(base,vec3(.55,.09,.05),smoothstep(.56,.62,nB.r)*.6); gTr=.45; }`,
  animate() {}
};

// ————————————————————————————— OTTOIA (ver priapulien dans son terrier) — y=0 : ras du sable = −.16
export const ottoia = {
  id: 'ottoia', file: 'cambrien', skin: 'smooth', col: '#e0604c', rough: .35, res: 60, k: .02, rim: .9, aquatic: true,
  anim: { wave: { amp: 0 }, lookK: 0, eatDown: 0 }, preview: { mode: 'swim', face: [.8, .4, .8], faceD: .5 },
  build(c) {
    c.bone('root', null, [0, -.16, 0]); c.bone('w', 'root', [0, -.16, 0]);
    c.tube([[0, -.52, .0, .055], [0, -.3, 0, .075], [0, -.10, 0, .072], [0, .10, .01, .068], [0, .26, .02, .060], [0, .37, .03, .050], [0, .45, .035, .034]], { bones: ['w0', 'w1', 'w2', 'w3', 'head'], at: [1, 2, 3, 4, 5], parent: 'w', seg: 4 });
    c.ell([0, .47, .035], [.026, .03, .026], { sub: true, k: .01, bone: 'head', col: '#5a1a20', mat: 'flesh' });
    for (let j = 0; j < 4; j++) for (let i = 0; i < 11; i++) { const a = (i + j * .5) / 11 * TAU, y = .335 + j * .032, r = .055 - j * .0065; c.spike([Math.cos(a) * r * .9, y, .03 + Math.sin(a) * r * .9], [Math.cos(a) * (r + .032), y - .024, .03 + Math.sin(a) * (r + .032)], .0075, { bone: 'head', col: '#7a2a24', col2: '#ffe0b0', seg: 3, rs: 5 }); }
  },
  glsl: `if(mid==0.){ float yy=P.y*1.05; float f=fract(yy*26.); float g=smoothstep(.22,.0,min(f,1.-f)); base*=1.-.38*g; base=mix(base,vec3(1.,.62,.45),smoothstep(-.2,.45,yy)*.35); gTr=.35; }`,
  animate(c, dt, st) { const { t, rx, rz, B } = st; c.sinkV = lerp(c.sinkV ?? 0, c.sinkW ?? 0, 1 - Math.exp(-(c.sinkW ? 13 : 3) * dt)); B.w.position.y -= c.sinkV * .72; const k = 1 - c.sinkV; for (let i = 1; i < 4; i++) { rx(B['w' + i], k * (.17 * Math.sin(t * 1.3 - i * .8) + .05)); rz(B['w' + i], k * .15 * Math.sin(t * .9 - i * .7 + 1)); } rx(B.head, k * .2 * Math.sin(t * 2.2)); }
};

// ————————————————————————————— HALLUCIGENIA (échasses et piquants)
export const hallucigenia = {
  id: 'hallucigenia', file: 'cambrien', skin: 'smooth', col: '#dc9fb8', rough: .4, res: 70, k: .02, rim: 1, aquatic: true,
  anim: { wave: { amp: 0 }, lookK: 0 }, preview: { mode: 'swim', face: [.9, .4, .6], faceD: .5 },
  build(c) {
    c.bone('root', null, [0, .30, 0]); c.tube([[0, .30, 0, .040], [0, .305, .18, .040], [0, .33, .32, .034], [0, .39, .43, .030], [0, .40, .53, .034], [0, .385, .58, .02]], { bones: ['b0', 'neck', 'head'], at: [0, 2, 3], parent: 'root', seg: 3 }); c.tube([[0, .30, .02, .040], [0, .295, -.2, .038], [0, .28, -.38, .030], [0, .25, -.48, .012]], { bones: ['t0', 't1'], at: [0, 1], parent: 'root', seg: 3 });
    duo(c, ball([.026, .41, .555], .0085, 8, 6), { bone: 'head', col: '#100812', rough: .16 });
    for (let i = 0; i < 7; i++) { const z = .27 - i * .092, b = z > 0 ? 'b0' : 't0', y = .30; c.spike([.018, y + .03, z], [.095, y + .33 - Math.abs(i - 2.5) * .018, z - .05], .017, { bone: b, m: true, col: '#5b3a6e', col2: '#f4d8c0', bend: [.0, .015, .02], seg: 7, rs: 7 }); const l = 'L' + i + 'L', k = 'K' + i + 'L'; c.bone(l, b, [.022, y - .02, z], true); c.bone(k, l, [.085, y - .13, z + .01], true); c.spike([.022, y - .015, z], [.085, y - .13, z + .01], .014, { bone: l, m: true, col: '#e2a8bc', prof: t => 1 - t * .25, seg: 4 }); c.spike([.085, y - .125, z + .01], [.10, .012, z + .015], .0108, { bone: k, m: true, col: '#e2a8bc', col2: '#8a5a94', prof: t => 1 - t * .4, seg: 4 }); c.spike([.10, .016, z + .012], [.115, .0, z + .045], .006, { bone: k, m: true, col: '#3a2140', seg: 3 }); }
  },
  glsl: `if(mid==0.){ float f=fract(P.z*22.); base*=1.-.25*smoothstep(.2,.0,min(f,1.-f)); gTr=.5; }`,
  animate(c, dt, st) { const { t, rx, ry, rz, B } = st, w = c.lw = (c.lw || 0) + dt * (1 + 5 * clamp(st.sp)); for (let i = 0; i < 7; i++) for (const s of [1, -1]) { const S = s > 0 ? 'L' : 'R', p = w - i * .9 + (s > 0 ? 0 : Math.PI), k = .06 + .24 * clamp(st.sp * 2); rx(B['L' + i + S], Math.sin(p) * k); rz(B['L' + i + S], s * Math.max(0, Math.cos(p)) * k * .5); rx(B['K' + i + S], Math.max(0, Math.cos(p)) * k); } rx(B.neck, .12 * Math.sin(t * .9)); ry(B.neck, .3 * Math.sin(t * .6)); rx(B.head, .2 * Math.sin(t * 1.1 + 1)); }
};

// ————————————————————————————— WIWAXIA (limace en cotte de mailles)
export const wiwaxia = {
  id: 'wiwaxia', file: 'cambrien', skin: 'smooth', col: '#8a6a34', rough: .35, res: 46, k: .02, rim: 1.2, aquatic: true, anim: { wave: { amp: 0 }, lookK: 0 }, preview: { mode: 'swim' },
  build(c) {
    c.bone('root', null, [0, .1, 0]); c.ell([0, .10, 0], [.27, .20, .42], { bone: 'root', col: '#5a3a28' }); const f = (a, h) => { const y = .06 + .235 * Math.sin(h), k = Math.cos(h); return [Math.cos(a) * .285 * k, y, Math.sin(a) * .435 * k]; };
    for (let r = 0; r < 6; r++) { const h = .02 + r * .235, n = Math.round(30 * Math.cos(h * .95)) + 2; for (let i = 0; i < n; i++) { const a = (i + r * .5) / n * TAU, p = f(a, h + .16), q = f(a, h - .13), d = V(...q).sub(V(0, .06, 0)).normalize(), L = V(...p).distanceTo(V(...q)), g = new THREE.SphereGeometry(1, 9, 5); g.scale(.047, .011, L * .86); const y = V(...q).sub(V(...p)).normalize(), nn = d.clone().addScaledVector(y, -d.dot(y)).normalize(), m = new THREE.Matrix4().makeBasis(V().crossVectors(nn, y), nn, y); m.setPosition(V(...p).lerp(V(...q), .5).addScaledVector(nn, .012 + .01 * (i % 2))); g.applyMatrix4(m); c.part(g, { bone: 'root', col: (i + r) % 3 ? '#a9823c' : '#7f6b3a', rough: .22 }); } }
    for (let i = 0; i < 8; i++) { const z = .28 - i * .082, l = .40 * Math.sin((i + 1.4) / 9.6 * Math.PI) + .06; c.spike([.10, .25, z], [.20, .27 + l, z - .06 - l * .1], .024, { bone: 'root', m: true, col: '#6d5a30', col2: '#e9d9a0', bend: [.035, .02, .02], seg: 7, flat: .45, flatAxis: [0, 0, 1], prof: t => (.55 + .9 * Math.sin(t * 2.6)) * Math.pow(1 - t, .5) }); }
  },
  glsl: `if(mid==3.){ vec4 q=texture(uN3,P*vec3(40.,8.,8.)); base*=.7+.5*q.r; }`,
  glslLight: `{ float m2=mid_(); if(m2==3.){ vec3 Vq=normalize(vViewPosition); float nv=saturate(dot(Vq,normal)); vec3 ir=.5+.5*cos(6.283*(vec3(0.,.28,.6)+nv*1.3+vRest.z*2.)); reflectedLight.indirectSpecular+=ir*(pow(1.-nv,1.5)*.16+.02)*sunMod(vWPos)*uSunCol*.6; } }`,
  animate(c, dt, st) { st.B.root.scale.set(1, 1 + .02 * Math.sin(st.t * 1.4), 1 + .015 * Math.sin(st.t * 2)); }
};
const ALL = { anomalocaris, opabinia, trilobite, marrella, waptia, ottoia, hallucigenia, wiwaxia };
export default ALL[new URLSearchParams(globalThis.location?.search ?? '').get('sp')] ?? anomalocaris; // ?id=cambrien&sp=… pour l'atelier
