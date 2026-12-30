// Tyrannosaurus rex — −66 Ma. Unités : mètres (12 m). Bipède digitigrade. Six bonus visibles (c.mut) ; `rival` = un vieux mâle, même squelette.
import { rx, ry, rz } from '../core/anim.js';
const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// axe du corps : [z, y, rayon, écrasement, os] — sert à poser crêtes et écussons pile sur la peau
const AX = [[3.0, 4.88, .54, .80, 'neck2'], [2.55, 4.40, .63, .75, 'neck1'], [2.1, 3.94, .80, .70, 'chest'], [1.45, 3.68, 1.02, .73, 'chest'], [.55, 3.64, 1.09, .73, 'spine'], [-.35, 3.72, .97, .64, 'spine'], [-1.15, 3.74, .75, .66, 't0'], [-2.3, 3.68, .54, .66, 't1'], [-3.5, 3.62, .36, .70, 't2'], [-4.7, 3.62, .21, .8, 't3'], [-5.8, 3.70, .11, .9, 't4']];
const ax = z => { let i = 0; while (i < AX.length - 2 && z < AX[i + 1][0]) i++; const a = AX[i], b = AX[i + 1], t = cl((a[0] - z) / (a[0] - b[0])); return { y: a[1] + (b[1] - a[1]) * t, r: a[2] + (b[2] - a[2]) * t, s: a[3] + (b[3] - a[3]) * t, bone: t < .5 ? a[4] : b[4] }; };
/** plis de peau : par plaques (cou, aisselles, flancs), en travers du corps, + ridules en réseau ; partagé avec la faune du Crétacé */
export const PLIS = (f = 1, k = 1, zt = 99) => `{
 #define PL_(p) (smoothstep(0.,.16,abs(texture(uN3,(p)*vec3(2.2,1.5,4.6)*${f.toFixed(2)}+.17).r-.5))*1.25+smoothstep(0.,.22,abs(texture(uN3,(p)*vec3(6.,4.6,10.)*${f.toFixed(2)}+.6).r-.5))*.8)
 float zq=vRest.z*uExt, pk=${k.toFixed(2)}*(1.-.8*smoothstep(${(zt - .35).toFixed(2)},${zt.toFixed(2)},zq))*mix(.16,1.,smoothstep(.44,.60,texture(uN3,P*1.7+.8).r))*smoothstep(1.,.35,vRestN.y); float w0=PL_(P); gHd+=(vec2(PL_(P+dFdx(P)),PL_(P+dFdy(P)))-w0)*.62*pk; base*=mix(1.,mix(.72,1.05,w0/2.05),min(1.,pk)); }`;

const GL = PLIS(1, 1, 3.75) + `if(mid==0.){ vec3 q=vRest*uExt; float n=texture(uN3,P*2.1+.4).r, up=smoothstep(-.25,.45,vRestN.y);
 float s=texture(uN3,vec3(P.x*.6,P.y*.8,P.z*2.6)).r+.25*(texture(uN3,P*4.).r-.5); base=mix(base,base*vec3(.42,.38,.35),smoothstep(.50,.62,s)*up*.65);
 base=mix(base,base*vec3(1.35,.92,.66),smoothstep(.52,.72,n)*.5); base*=.86+.28*texture(uN3,P*17.).a; rgh=mix(rgh,.52,.5*smoothstep(.55,.3,n));
 base=mix(base,vec3(.13,.095,.06),smoothstep(1.0,.15,q.y+(n-.5)*1.6)*.7); /* boue séchée sur les pattes */ }`;
/** rayures de tigre : bandes sombres nettes qui descendent du dos */
const RAY = k => `if(mid==0.){ vec3 q=vRest*uExt; float w=texture(uN3,P*2.6).r-.5, st=sin(q.z*${(4.6 + .5 * k).toFixed(2)}+w*5.+abs(q.x)*1.3); float m=smoothstep(.02,.30,st)*smoothstep(2.0,3.4,q.y+w*2.2)*smoothstep(4.75,4.2,q.z); base=mix(base*vec3(1.30,1.16,.86),vec3(.020,.017,.016),m*${(.80 + .06 * k).toFixed(2)}); float f=smoothstep(.05,.02,abs(st-.02))*0.; base+=f; }`;

const HAUT = M => M ? .20 + .13 * M : 0; // pattes plus longues
const base = {
  id: 'trex', skin: 'scales', scale: 40, col: '#6b5a42', rough: .70, res: 150, k: .20, bump: 1.35, rim: .28,
  anim: { jawOpen: .66, skullOpen: .24, lunge: .5, roarUp: .45, tailSway: .05, legSway: .07, stride: 1.75, bob: .042, lift: .2, crouch: .04, stance: .85, lookK: .9, roll: .045, breath: 1.25 },
  fine: { min: [-1.1, 3.45, 2.95], max: [1.1, 7.0, 6.0], k: 2.4 },
  preview: { faceD: .46, faceZ: .16 },
  build(c) {
    const m = c.mut, M = m.muscles || 0, D = m.machoire || 0, A = m.peau || 0, Y = m.sens || 0, G = m.metabo || 0, u = HAUT(M), kt = M ? 1.15 + .07 * M : 1, hd = D ? 1.08 + .06 * D : 1, PV = [0, 5.02 + u, 3.2];
    const L = p => [p[0], p[1] + u, ...p.slice(2)], H = p => [p[0] * hd, PV[1] + p[1] * hd, PV[2] + p[2] * hd, ...(p.length > 3 ? [p[3] * hd, p[4] ?? 1] : [])], S = r => r.map(v => v * hd);
    c.bone('root', null, [0, 3.62 + u, 0]);
    // tronc profond, côtes larges, bassin étroit
    c.tube([[0, 3.72, -.40, .96, .62 + .03 * M], [0, 3.62, .55, 1.09, .73], [0, 3.68, 1.45, 1.02, .73], [0, 3.94, 2.12, .80, .70]].map(L), { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 4 });
    c.tube([[0, 3.94, 2.05, .80, .72], [0, 4.44, 2.58, .62 + .03 * D, .76], [0, 4.86, 2.96, .53 + .03 * D, .82], [0, 5.02, 3.32, .47 + .03 * D, .86]].map(L), { bones: ['neck1', 'neck2'], at: [0, 1], parent: 'chest', seg: 4 });
    c.ell([0, 4.18 + u, 2.92], [.17, .34, .30], { bone: 'neck2', k: .25, rot: [.7, 0, 0] }); // fanon
    c.ell([.46, 3.42 + u, 1.62], [.26, .46, .42], { bone: 'chest', m: true, k: .3 }); // épaules
    c.bone('head', 'neck2', PV);
    // crâne : très large derrière, museau haut, long et carré
    c.tube([[0, .06, -.02, .44, .90], [0, .08, .34, .45, .88], [0, .05, .68, .40, .64], [0, .00, 1.06, .335, .58], [0, -.065, 1.36, .265, .64], [0, -.135, 1.56, .155, .95]].map(H), { bone: 'head', seg: 4, k: .14, g: 'skull', gk: .16, det: .8 });
    c.ell(H([.29, -.06, .13]), S([.16 + .035 * D, .35, .29]), { bone: 'head', m: true, k: .15, g: 'skull' }); // muscles de la mâchoire
    c.ell(H([.120, -.15, .92]), S([.090, .165, .46]), { bone: 'head', m: true, k: .08, g: 'skull', rot: [0, -.09, 0] }); // maxillaire
    c.ell(H([.215, .43, .53]), S([.075, .085, .19]), { bone: 'head', m: true, k: .06, g: 'skull', rot: [.18, .12, -.25], det: 1.3, col: '#5a4030' }); // corne lacrymale
    c.ell(H([.315, .36, .24]), S([.095, .095, .15]), { bone: 'head', m: true, k: .07, g: 'skull', det: 1.3 }); // bosse derrière l'œil
    for (let i = 0; i < 5; i++) c.ell(H([.035 * (i % 2 ? 1 : -1), .405 - i * .048 - i * i * .006, .72 + i * .155]), S([.085, .055, .085]), { bone: 'head', k: .045, g: 'skull', det: 1.5, col: '#574430' }); // nez rugueux
    c.ell(H([.395, .245, .455]), S([.07, .085, .10]), { bone: 'head', m: true, sub: true, k: .05, col: '#33271f' }); // orbite
    c.ell(H([.315, .07, .86]), S([.075, .11, .23]), { bone: 'head', m: true, k: .12, sub: true, col: '#66533e' }); // fosse
    // mâchoire
    c.bone('jaw', 'head', H([0, -.28, .05]));
    c.tube([[0, -.36, .05, .25, 1.30], [0, -.50, .42, .235 + .02 * D, 1.15], [0, -.525, .84, .195 + .015 * D, .96], [0, -.485, 1.20, .15, 1.0], [0, -.425, 1.42, .095, 1.4]].map(H), { bone: 'jaw', g: 'jaw', gk: .10, seg: 3, k: .1, det: .8, col: '#8a7759' });
    c.ell(H([0, -.312, .90]), S([.36, .034, .84]), { sub: true, k: .02, bone: 'head', col: '#9a4a44', mat: 'flesh', rot: [.03, 0, 0] }); c.ell(H([0, -.365, .90]), S([.36, .034, .84]), { sub: true, k: .02, bone: 'jaw', col: '#7a302e', mat: 'flesh', rot: [.03, 0, 0] });
    c.ell(H([0, -.375, .70]), S([.125, .05, .46]), { bone: 'jaw', g: 'tongue', gk: .02, col: '#a4564f', mat: 'flesh', fur: 0 });
    const q = hd * (1 + .26 * D), T = { r: .036 * hd * (1 + .12 * D), col: '#d9c69c', prof: t => (.45 + .75 * Math.sin(Math.PI * (.2 + .62 * t))) * (.5 + .62 * Math.abs(Math.sin(t * 47))) };
    c.teeth([[.255, -.255, .44], [.235, -.275, .80], [.195, -.275, 1.12], [.135, -.265, 1.38], [.04, -.265, 1.55]].map(H), { ...T, bone: 'head', n: 13, len: .185 * q, dir: [.04, -1, -.16], bend: [0, 0, .02] });
    c.teeth([[.185, -.40, .52], [.165, -.40, .86], [.125, -.385, 1.18], [.045, -.37, 1.42]].map(H), { ...T, r: T.r * .8, bone: 'jaw', n: 11, len: .125 * q, dir: [.03, 1, -.1] });
    c.eye(H([.338, .25, .462]), .058 * hd * (1 + .20 * Y), { bone: 'head', iris: Y ? '#ffb21e' : '#e0962c', look: [.80, .08, .60], pupil: 'round', shine: .02 + .05 * Y });
    c.ell(H([.150, .075, 1.45]), S([.040, .032, .055]), { sub: true, m: true, bone: 'head', k: .02, col: '#241b15' });
    // queue : contrepoids musclé
    c.tube([[0, 3.72, -.2, .92 * kt, .64], [0, 3.74, -1.15, .74 * kt, .68], [0, 3.68, -2.3, .54 * kt, .68], [0, 3.62, -3.5, .36, .7], [0, 3.62, -4.7, .21, .8], [0, 3.70, -5.8, .11, .9], [0, 3.80, -6.7, .03, 1]].map(L), { bones: ['t0', 't1', 't2', 't3', 't4', 't5'], parent: 'root', seg: 4 });
    // pattes
    c.leg({ name: 'H', parent: 'root', pts: [[.50, 3.48 + u, .05, .66 * kt, .66], [.68, 2.24 + u * .75, .84, .37 * kt, .82], [.68, 1.12 + u * .5, -.42, .17], [.70, .27, .10, .155], [.74, .12, .64, .125]], bulge: [1.20 + .06 * M, 1.34 + .17 * M, 1, 1], gk: .42, k: .15, seg: 3, toes: { n: 3, len: .70, r: .115, spread: .95, lens: [.86, 1, .86], claw: .24 + .08 * M, clawR: .066 + .012 * M } });
    c.arm({ name: 'A', parent: 'chest', front: true, pts: [[.52, 3.28 + u, 1.78, .16], [.64, 2.88 + u, 1.54, .11], [.64, 2.70 + u, 1.88, .072], [.63, 2.60 + u, 2.04, .055]], gk: .2, k: .06, toes: { n: 2, len: .17, r: .034, spread: .5, claw: .10, clawR: .022, y: 2.58 + u } });
    // BONUS peau : crête dorsale + écussons coniques en rangs, façon Carnotaurus
    if (A) { const n = 24, pose = (z, f, h, r, o) => { const a = ax(z), sx = Math.sin(f), cy = Math.cos(f), k = z < -.6 && z > -3 ? kt : 1, b = [sx * a.r * a.s * k * .95, a.y + u + cy * a.r * k * .95, z]; c.spike(b, [b[0] + sx * h, b[1] + cy * h, z - h * .55], r, { bone: a.bone, m: f > 0, rs: 6, seg: 3, rough: .55, ...o }); };
      for (let i = 0; i < n; i++) { const z = 3.05 - i * (8.4 / n), e = 1 - Math.abs(z - .4) * .13; pose(z, 0, (.30 + .15 * A) * e, .15 + .02 * A, { col: '#2f251c', col2: '#a58d63', flat: .45 }); }
      for (const [f, d] of [[.55, 0], [1.0, .5], ...(A > 1 ? [[1.42, 0]] : [])]) for (let i = 0; i < 17; i++) { const z = 2.75 - (i + d) * .38; if (f > 1.2 && z < .2) continue; pose(z, f, (.17 + .06 * A) * (1 - Math.max(0, -z) * .11), (.145 + .015 * A) * (1 - Math.max(0, -z) * .1), { col: '#3a2f24', col2: '#b59c70' }); } }
    // BONUS sens : grands yeux sous deux crêtes colorées
    if (Y) { const h = .10 + .055 * Y; c.tube([[.20, .36, .98, .045, .8], [.235, .43 + h * .55, .72, .06 + h * .45, .55], [.27, .45 + h * .9, .42, .06 + h * .55, .5], [.31, .45 + h, .14, .05 + h * .30, .6], [.345, .46 + h * 1.15, -.10, .035, 1]].map(H), { bone: 'head', m: true, g: 'skull', k: .05, seg: 3, det: .7, cols: ['#6e3f28', '#96452a', '#a04a2c', '#a4573a', '#c79a62'] }); }
    // BONUS métabolisme : longues plumes filamenteuses de Yutyrannus sur la nuque et la queue
    if (G) for (const [z0, z1, n, l, b] of [[3.15, 1.6, 9, .50, 0], [-3.4, -5.9, 9, .42, 1]]) for (let i = 0; i < n; i++) for (const s of [-1, 0, 1]) { const z = z0 + (z1 - z0) * (i + .5 * Math.abs(s)) / n, a = ax(z), f = s * .42, P = [Math.sin(f) * a.r * a.s * .9, a.y + u + Math.cos(f) * a.r * .92, z], h = l * (.75 + .25 * G) * (.85 + .3 * ((i * 7 + s * 3) % 5) / 5); c.fin([[P[0] - .05, P[1], P[2] + .10], [P[0], P[1] + .01, P[2]], [P[0] + .05, P[1], P[2] - .10]], [[P[0] * 1.5 - .03, P[1] + h * .62, P[2] - h * .75], [P[0] * 1.6, P[1] + h * .66, P[2] - h * .95], [P[0] * 1.5 + .03, P[1] + h * .5, P[2] - h * 1.1]], { bone: a.bone, nu: 5, nv: 4, rays: 9, ragged: true, flutter: .5, col: '#4a2e1a', col2: '#b98a58' }); }
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3', 't4', 't5']; c.neck = ['neck1', 'neck2', 'head'];
  },
  paint(p, n, c, w) {
    if (w.mat) { w.fur = 0; return c; } const u = HAUT(this.mut?.muscles || 0), y = p[1] - u, G = this.mut?.metabo || 0, tete = p[2] > 3.35;
    const k = cl((n[1] + .35) / 1.1), h = sm(2.3, 3.9, y), t = Math.max(0, 1 - k * h * 1.6) * .8; let o = mix(mix(c, [.27, .225, .18], .55 * k * h), [.77, .68, .52], t * .8);
    if (tete) { o = mix(c, [.30, .23, .17], .5 * cl(n[1])); o = mix(o, [.74, .63, .47], cl(-n[1] * .8 + .1) * .8); if (c[0] > .7) o = c; const d = Math.hypot(Math.abs(p[0]) - .34, y - 5.27, p[2] - 3.66); o = mix(o, [.16, .12, .10], sm(.19, .08, d) * .8); }
    if (w.fur) { const dos = sm(-.35, .35, n[1]) * sm(3.2, 3.9, y), nuq = sm(2.0, 2.7, p[2]) * sm(3.5, 3.1, p[2]) * sm(-.6, .1, n[1]); w.fur = tete && p[2] > 3.6 ? 0 : cl(Math.max(dos, nuq) * (p[2] < -5.8 ? .6 : 1)); o = mix(o, mix([.36, .23, .14], [.66, .52, .36], cl(.55 - n[1] * .9)), cl(w.fur * 1.3) * .88); }
    return o; },
  glsl: GL,
  // poids : chaque pas enfonce le corps et fait plier la nuque ; port de tête haut en course, jamais plongé vers les petites proies
  animate(c, dt, s) {
    const B = c.B, k = Math.min(1, s.sp / (c.obj.scale.x * 14)), d = Math.max(0, c.lookP) * .9 / 3 * .75, m = c._p ??= { v: 0, x: 0, h: 0 }, half = c.cycle * 2 | 0;
    if (half !== m.h && s.sp > .3) { m.h = half; m.v += 1.5 + 2.2 * k; } m.v += (-m.x * 190 - m.v * 15) * dt; m.x += m.v * dt; const q = m.x;
    if (s.mode === 'ground') B.root.position.y -= Math.max(-.05, q * .55); rx(B.neck1, q * .22); rx(B.head, q * .26); rx(B.t0, -q * .16); rx(B.t2, -q * .30); rx(B.t4, -q * .5); if (B.jaw) rx(B.jaw, Math.max(0, q) * .5 - .055 * (1 - Math.min(1, c.jaw * 4)));
    for (const n of ['neck1', 'neck2']) { rx(B[n], -k * .10 - d); rz(B[n], -c.turnS * .05); } rx(B.head, k * .15 - d); ry(B.head, c.turnS * .06); const r = Math.sin(c.cycle * 6.2832); rz(B.chest, -r * .035 * k); rz(B.head, r * .03 * k); }
};
export default {
  ...base,
  traits: { muscles: { nom: 'Cuisses de coureur', effet: 'Tu cours plus vite' }, machoire: { nom: 'Crocs géants', effet: 'Tu mords de plus loin' }, peau: { nom: 'Crête et écussons', effet: 'Une blessure de plus avant de mourir' }, sens: { nom: 'Yeux d’aigle à crêtes', effet: 'Tu repères tes proies' }, camouflage: { nom: 'Rayures de tigre', effet: 'On te repère de moins loin' }, metabo: { nom: 'Manteau de plumes', effet: 'Au chaud, chaque repas te fait grossir davantage' } },
  variante(m) { const o = {}; if (m.camouflage) o.glsl = GL + RAY(m.camouflage); if (m.metabo) o.fur = { len: .22 + .09 * m.metabo, density: 330, droop: .95 }; if (m.muscles) o.anim = { ...this.anim, stride: 1.75 + .1 * m.muscles, lean: .05 + .02 * m.muscles }; return o; }
};
/** vieux mâle rival : plus sombre, tête rouille, crête dorsale */
export const rival = { ...base, id: 'rival', file: 'trex', col: '#4a4038', mut: { peau: 1, machoire: 1 }, glsl: GL + `if(mid==0.){ vec3 q=vRest*uExt; base*=vec3(.82,.74,.74); base=mix(base,base*vec3(2.3,.72,.42),smoothstep(3.3,4.1,q.z)*smoothstep(-.3,.5,vRestN.y)*.85); }` };
