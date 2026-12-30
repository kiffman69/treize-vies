// Dimetrodon limbatus — synapside à voile du Permien inférieur (−290 Ma). Unités : mètres (≈ 3,3 m). La voile se remplit de chaleur (c.heat 0..1 → uFx.z).
import * as THREE from '../../vendor/three.module.js';
import { rx, ry, rz } from '../core/anim.js';
import { damp, lerp, clamp } from '../core/noise.js';
import { plaque } from './tiktaalik.js';

/** Voile dorsale : membrane festonnée tendue sur de vraies épines. o={n, base(u)->[y,z], tip(u)->[y,z], r, col, col2, bone(couleur), wob, sc, bars} (u : 0 avant → 1 arrière) */
export function voile(c, o) {
  const n = o.n, N = n - 1, sub = o.sub ?? 4, nu = N * sub, nv = o.nv ?? 10, w = o.wob ?? .014, wob = (u, v) => w * Math.sin(u * 11 + v * 2.4) * v;
  const pt = (u, v) => { const b = o.base(u), t = o.tip(u); return [wob(u, v), lerp(b[0], t[0], v), lerp(b[1], t[1], Math.pow(v, 1.25))]; };
  const pos = [], id = [], uv = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, f = (i % sub) / sub, k = v * (1 - (o.sc ?? .05) * Math.sin(Math.PI * f) * v), p = pt(u, k); p[0] += (o.puff ?? .006) * Math.sin(Math.PI * f) * Math.sin(Math.PI * v) * ((i / sub | 0) % 2 ? 1 : -1); pos.push(...p); uv.push(u, v); }
  const W = nv + 1; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * W + j; id.push(a, a + 1, a + W + 1, a, a + W + 1, a + W); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(id); g.computeVertexNormals(); const fl = g.clone(); fl.setIndex(id.slice().reverse()); const nn = fl.attributes.normal.array; for (let i = 0; i < nn.length; i++) nn[i] *= -1;
  const rgb = h => { const k = new THREE.Color(h).convertLinearToSRGB(); return [k.r, k.g, k.b]; }, root = u => { const p = pt(u, 0); return [0, p[1] - .03, p[2]]; };
  for (const q of [g, fl]) c.parts.push({ g: q, auto: true, base: i => root(uv[i * 2]), col: rgb(o.col ?? '#2b5560'), col2: rgb(o.col2 ?? '#3d7d80'), axis: i => uv[i * 2 + 1], mat: 2, rough: .45, det: clamp(N / 64), emi: 0, ex: i => [uv[i * 2] * 2 - 1, uv[i * 2 + 1] * 2 - 1, -1, .05] });
  for (let i = 0; i < n; i++) { const u = i / N, a = pt(u, 0), b = pt(u, 1.045), m = pt(u, .52), R = (o.r ?? .013) * (.75 + .35 * Math.sin(Math.PI * u)); a[1] -= .05;
    const add = () => { const P = c.parts.at(-1); P.auto = true; P.base = () => root(u); };
    c.spike(a, b, R, { seg: 7, rs: 5, col: o.spine ?? '#8a7a5c', col2: o.spineTip ?? '#d9c79a', bend: [0, 1, 2].map(k => (m[k] - (a[k] + b[k]) / 2)), prof: t => 1.15 - .72 * t, rough: .55 }); add();
    if (o.bars) for (let q = 1; q <= o.bars; q++) { const v = q / (o.bars + 1.1) + .05 * Math.sin(i * 2.3 + q), p = pt(u, v), l = (o.barL ?? .05) * (1.15 - .5 * v) * (.8 + .3 * Math.sin(i * 5.1 + q * 3)); for (const s of [1, -1]) { c.spike(p, [p[0] + s * l, p[1] + .012, p[2]], R * .95, { seg: 2, rs: 5, col: o.spine, col2: o.spineTip, prof: t => 1 - .35 * t }); add(); } } }
  return pt;
}
/** GLSL commun de la voile : froide = bleu pétrole ocellé, chaude = braise qui monte de la base vers la pointe */
export const voileGLSL = (cold1, cold2, edge, hot1 = '.62,.025,.008', hot2 = '1.,.30,.03', glow = 1) => `\n#define sq_(x) ((x)*(x))\nif(mid==2.&&vEx.w>.02){ float u=clamp(vEx.x*.5+.5,0.,1.), v=clamp(vEx.y*.5+.5,0.,1.), H=uFx.z; float ry=floor(det*64.+.5), f=abs(fract(u*ry+.5)-.5)*2.; vec4 m1=texture(uN3,P*vec3(1.,2.2,3.4)), m2=texture(uN3,P*vec3(3.,9.,9.));
   float vein=smoothstep(.13,.0,texture(uN3,vec3(.3,P.y*6.+m1.r*.5,P.z*8.)).b)+.6*smoothstep(.12,.0,texture(uN3,vec3(.7,P.y*13.,P.z*15.)).b);
   vec3 cold=mix(vec3(${cold1}),vec3(${cold2}),clamp(v*.8+(m1.r-.5)*1.5,0.,1.)); float row=exp(-sq_((v-.60-.05*sin(u*9.))/.085)), oc=smoothstep(.62,.30,f)*row; cold=mix(cold,vec3(${edge})*.95,oc*.85); cold*=1.-.5*exp(-sq_((v-.42)/.06))-.35*smoothstep(.72,.8,v)*(1.-smoothstep(.86,.92,v)); cold=mix(cold,vec3(${edge}),smoothstep(.87,.955,v+(m2.r-.5)*.07)*.9); cold*=.8+.45*m2.r;
   float fr=v*1.08+(m1.r-.5)*.22+vein*-.05; float fill=smoothstep(fr-.02,fr+.16,H*1.24); vec3 hot=mix(vec3(${hot1}),vec3(${hot2}),clamp(v*.85+vein*.35+(m2.r-.5)*.4,0.,1.)); hot=mix(hot,vec3(1.,.66,.18),oc*.8); hot*=1.-.62*exp(-sq_((v-.42)/.06))*smoothstep(.35,.65,m1.r+.15)-.45*smoothstep(.72,.8,v)*(1.-smoothstep(.86,.92,v));
   base=mix(cold,hot,fill)*(.70+.42*smoothstep(1.,.55,f))*(.62+.38*smoothstep(0.,.14,v)); base=mix(base,base*.5+hot*.4,vein*.35*(.25+.75*H)); gTr=.95; rgh=.42; gH=vein*.35+smoothstep(.75,1.,f)*.5;
   float pul=.88+.12*sin(uTime*3.-v*5.); totalEmissiveRadiance+=hot*fill*(${(.16 * glow).toFixed(3)}+vein*${(.42 * glow).toFixed(3)})*pul*(.35+.65*H)+vec3(1.,.42,.08)*exp(-sq_((fr-H*1.24+.05)/.045))*step(.04,H)*step(H,.985)*${(.40 * glow).toFixed(3)}; gAlb=base; }`;

/** Deux façons de vivre, un seul genre (mesures en mètres du corps, table : dev/orchestre/06_silhouettes.md, § 3).
 *  dy, W : tronc levé, largeur ; hy, mu : tête levée, museau allongé ; bz : bourrelet ; voile = [z avant, z arrière, pointe avant, pointe arrière, hauteur] ; F, H = pattes ; q = queue (z décroissant). */
const FORMES = {
  rive: { dy: .15, W: .88, hy: .055, mu: 0, bz: .86, voile: [.50, -.51, .68, -.71, 1.08],
    F: { pts: [[.118, .58, .40, .088], [.335, .425, .335, .058], [.292, .100, .435, .040], [.310, .022, .55, .029]], len: .135, r: .0180 }, H: { pts: [[.106, .58, -.34, .106], [.335, .440, -.215, .067], [.275, .100, -.395, .042], [.300, .022, -.26, .031]], len: .152, r: .0185 },
    q: [[0, .600, -.36, .146, .95], [0, .592, -.62, .106, .9], [0, .555, -1.01, .070, .9], [0, .500, -1.44, .045, .95], [0, .445, -1.89, .025, 1], [0, .413, -2.29, .012, 1]] },
  chenal: { dy: -.105, W: 1.25, hy: -.055, mu: .12, bz: 1.16, voile: [.62, -.76, .85, -1.06, .56],
    F: { pts: [[.168, .325, .40, .100], [.425, .285, .325, .070], [.415, .078, .435, .047], [.440, .024, .55, .034]], len: .150, r: .0205 }, H: { pts: [[.150, .325, -.34, .118], [.415, .290, -.205, .079], [.390, .078, -.385, .049], [.425, .024, -.25, .036]], len: .172, r: .0210 },
    q: [[0, .345, -.36, .205, .95], [-.028, .340, -.64, .166, .94], [-.16, .325, -1.00, .116, .92], [-.325, .305, -1.39, .074, .92], [-.35, .285, -1.84, .041, 1], [-.215, .278, -2.21, .016, 1]] } }; // sa queue est sculptée en S (l'affût) ; le pas la redresse puis la fait onduler
const forme = m => m?.rive ? 'rive' : m?.chenal ? 'chenal' : null, QUEUE = [[0, .455, -.36, .160, .95], [0, .440, -.62, .118, .9], [0, .375, -.98, .078, .9], [0, .285, -1.36, .050, .95], [0, .215, -1.76, .028, 1], [0, .200, -2.12, .008, 1]];
/** dessus de la queue à la profondeur z */
const surQueue = (Q, z) => { let i = 0; while (i < Q.length - 2 && z < Q[i + 1][2]) i++; const a = Q[i], b = Q[i + 1], t = clamp((z - a[2]) / (b[2] - a[2])); return lerp(a[1] + a[3], b[1] + b[3], t); };
/** pose toutes les pièces du tronc et de la tête sur la forme f ; renvoie cru(fn) : pièces données telles quelles (pattes, queue) */
function deforme(c, f) {
  let d = 0; const S = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, W = z => lerp(f.W, 1, S(.40, .74, z)), D = p => [p[0] * W(p[2]), p[1] + f.dy + f.hy * S(.42, .74, p[2]), p[2] + f.mu * Math.max(0, p[2] - .80), ...p.slice(3)];
  const [b0, t0, e0, y0, s0, l0] = ['bone', 'tube', 'ell', 'eye', 'spike', 'leg'].map(k => c[k].bind(c)), cru = g => { d++; g(); d--; return c; };
  c.bone = (n, p, q, m) => b0(n, p, d ? q : D(q), m); c.tube = (P, o) => d ? t0(P, o) : cru(() => t0(P.map(p => { const q = D(p); q[4] = (p[4] ?? 1) * W(p[2]); return q; }), o)); c.ell = (p, r, o) => e0(d ? p : D(p), r, o); c.eye = (p, r, o) => y0(d ? p : D(p), r, o); c.spike = (a, b, r, o) => d ? s0(a, b, r, o) : s0(D(a), D(b), r, o); c.leg = o => cru(() => l0(o));
  return { cru, D };
}
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), mx = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, E0 = 3.363;
/** repère du corps neutre dans l'ombreur : les motifs suivent le tronc et la tête, plus hauts ou plus bas */
const repere = f => `vec3 q=P*uExt/${E0}; q.y-=(${f.dy.toFixed(3)}*smoothstep(.02,.10,P.y)+${f.hy.toFixed(3)}*smoothstep(.125,.22,q.z))/${E0}; float n=texture(uN3,q*3.2).r, hd=smoothstep(.232,.25,q.z), ey=smoothstep(.016,.006,abs(q.y-.204-(q.z-.268)*-.30))*hd*smoothstep(.36,.30,q.z);`;
const chaude = `base=mix(base,vec3(.42,.055,.015),uFx.z*.36*smoothstep(.165,.205,q.y)*(1.-smoothstep(.17,.25,q.z))); gAlb=base; }\n  if(mid==3.){ vec3 q=P*uExt; if(q.y>${'YV'}&&q.z<.79) base=mix(base,vec3(.95,.34,.07),uFx.z*.55); }\n`;
const HABITS = {
  // sec, mat, poussiéreux : dos gris-brun barré de charbon, sable derrière les cuisses et sous la queue
  rive: { anim: { croise: true, stride: 1.30, tailSway: .06, legSway: .06, crouch: .01, hipYaw: .12, roll: .035, eatDown: .78, lift: .15 }, rough: .93, rim: .32, bump: 1.15,
    paint(p, n, col, w) { if (w.mat || col[0] < .3) return col; const f = FORMES.rive, z = p[2], x = Math.abs(p[0]), y = p[1] - f.dy * ss(.05, .40, p[1]) - f.hy * ss(.42, .74, z), dos = hx('#80705D'), sable = [.80, .685, .50], flanc = [.60, .50, .385];
      let c = mx(mx(sable, flanc, ss(-.55, .1, n[1])), dos, ss(.38, .60, y + n[1] * .08)); if (z > .74) { c = mx(c, sable, ss(.600, .545, y) * .85); return c; }
      if (z < -.50) c = mx(sable, dos, ss(-.42, .30, n[1])); const jb = ss(.13, .19, x) * ss(.70, .60, p[1]); if (jb > 0) c = mx(c, mx(mx(dos, [.36, .32, .27], .45), sable, ss(.10, -.45, n[2]) * (z < 0 ? 1 : .55) * ss(.05, .13, p[1])), jb); return c; },
    glsl: f => `if(mid==0.){ ${repere(f)} float tq=1.-smoothstep(-.20,-.15,q.z), st=sin(q.z*mix(74.,88.,tq)+n*6.5+q.y*9.); float fl=max(smoothstep(.10,.155,q.y)*(1.-smoothstep(.25,.34,q.z)),tq*smoothstep(-.25,.25,vRestN.y)); float cu=smoothstep(.04,.052,abs(P.x))*smoothstep(.055,.09,P.y)*(1.-smoothstep(.135,.16,P.y))*smoothstep(.45,-.1,-vRestN.z);
      float po=smoothstep(.40,.72,nB.r*.55+n*.45+vRestN.y*.12); base=mix(base,vec3(.42,.285,.175),po*.30); base=mix(base,vec3(.0215,.0240,.0225)*(.7+.6*nB.r),max(smoothstep(.22,.55,st)*fl*smoothstep(-.35,.25,vRestN.y+.25),cu*smoothstep(.35,.62,sin(P.y*330.+n*6.))*.75)*(.93-.22*po)); base=mix(base,vec3(.022,.021,.020),ey*.8); rgh=max(rgh,.86); ${chaude.replace('YV', '.80')}`,
    voile: ['.022,.024,.020', '.085,.052,.028', '.72,.50,.25'] },
  // mouillé, lustré : dos vert-gris taché d'ardoise, ligne de vase claire et irrégulière à mi-flanc
  chenal: { anim: { croise: true, stride: 1.75, tailSway: .03, legSway: .05, crouch: .01, hipYaw: .19, roll: .035, bob: .03, lift: .15, eatDown: .36, lunge: .32 }, rough: .28, rim: .75, bump: .75,
    paint(p, n, col, w) { if (w.mat || col[0] < .3) return col; const f = FORMES.chenal, z = p[2], y = p[1] - f.dy * ss(.05, .30, p[1]) - f.hy * ss(.42, .74, z), dos = [.315, .385, .310] /* #4E6258 tiré vers l'olive : le ciel le bleuit déjà */, flanc = [.37, .41, .32], ventre = [.60, .57, .44];
      let c = mx(mx(ventre, flanc, ss(-.75, -.15, n[1])), dos, ss(.38, .58, y + n[1] * .08)); if (z > .74) c = mx(c, ventre, ss(.590, .540, y) * .8); if (z < -.50) c = mx(ventre, dos, ss(-.75, -.1, n[1])); return mx(c, dos, .6 * ss(.26, .32, Math.abs(p[0]))); },
    glsl: f => `if(mid==0.){ ${repere(f)} float pl=smoothstep(.52,.62,n*.62+nB.r*.38+.05*sin(q.z*46.)); float ht=smoothstep(-.35,.2,vRestN.y); base=mix(base,vec3(.0195,.0300,.0245)*(.75+.5*nB.r),pl*ht*.90*(1.-hd*.4)); base=mix(base,vec3(.012,.020,.020),ey*.8);
      { vec3 w=P*uExt; float mi=mix(.330,.345,smoothstep(-.6,.1,w.z)), a=texture(uN3,vec3(P.z*2.6,.4,step(0.,P.x)*.5)).r, b=texture(uN3,vec3(P.z*11.,.1,step(0.,P.x)*.5)).r, h=w.y-mi-(a-.5)*.13-(b-.5)*.055, ep=.030+.030*b; float li=smoothstep(ep,ep*.55,abs(h))*(1.-smoothstep(.42,.60,w.z))*smoothstep(-2.25,-1.9,w.z)*smoothstep(.95,.6,abs(vRestN.y)); rgh+=.08+.20*(nB.g-.4)+.12*(n-.5); base=mix(base,vec3(.56,.34,.165)*(.75+.5*nB.a),li*.94); rgh=mix(rgh,.66,li); } ${chaude.replace('YV', '.55')} if(mid==2.) rgh=.24;\n`,
    voile: ['.012,.040,.034', '.060,.150,.112', '.62,.55,.30'] }
};

const dimetrodon = {
  id: 'dimetrodon', skin: 'scales', scale: 25, col: '#6d6448', rough: .66, res: 112, k: .055, bump: 1.05, rim: .6, kT: .69 /* même silhouette de jeu pour tous : aucun avantage caché */, lit: ['rive', 'chenal'],
  anim: { croise: true, jawOpen: .62, skullOpen: .20, lunge: .42, lungeZ: .05, roarUp: .40, tailSway: .10, legSway: .16, stride: 1.55, bob: .04, lift: .15, crouch: .03, stance: 1, lookK: .85, hipYaw: .15, roll: .045, gallop: false, eatDown: .55, dieRoll: 1.25 },
  fine: { min: [-.22, .36, .70], max: [.22, .86, 1.28], k: 2.3 },
  preview: { faceD: .30, faceZ: .14 },
  traits: {
    muscles: { nom: 'Pattes de coureur', effet: 'Tu cours plus vite' }, machoire: { nom: 'Canines de sabre', effet: 'Tu attrapes de plus loin' }, peau: { nom: 'Plaques d’os', effet: 'Une blessure de plus avant de mourir' },
    sens: { nom: 'Yeux de nuit', effet: 'Tu repères tes proies' }, camouflage: { nom: 'Robe de poussière', effet: 'Les chasseurs te voient de moins loin' }, metabo: { nom: 'Voile géante', effet: 'Tu chauffes plus vite et chaque repas te fait grossir davantage' } },
  variante(m) { const o = {}, F = forme(m), f = FORMES[F], h = HABITS[F], dy = .055 * (m.muscles || 0), pa = h?.paint ?? this.paint; if (h) Object.assign(o, { paint: pa, rough: h.rough, rim: h.rim, bump: h.bump, anim: { ...this.anim, ...h.anim } }); if (dy) { o.paint = (p, n, c, w) => pa([p[0], p[1] - dy * Math.min(1, Math.max(0, (p[1] - .15) / .3)), p[2]], n, c, w); o.anim = { ...(o.anim ?? this.anim), stride: (o.anim ?? this.anim).stride + .16 * m.muscles, crouch: 0 }; }
    if (dy || m.machoire || m.sens) o.fine = { min: [-.26, .30 + dy, .70], max: [.26, .90 + dy + .02 * (m.sens || 0), 1.30 + .05 * (m.machoire || 0)], k: 2.2 }; if (f) { const b = o.fine ?? this.fine, y = f.dy + f.hy; o.fine = { min: [b.min[0], b.min[1] + y, b.min[2]], max: [b.max[0], b.max[1] + y, b.max[2] + f.mu * .45], k: b.k }; }
    const G0 = h ? h.glsl(f) + voileGLSL(...h.voile) + (F === 'chenal' ? '\nif(mid==2.) rgh=.22;' : '') : this.glsl; let g = dy ? G0.replaceAll('q.y-.204', `q.y-${(.204 + dy / 3.36).toFixed(4)}`) : G0;
    if (m.camouflage) g += `if(mid==0.||mid==2.){ float q1=texture(uN3,P*vec3(2.6,1.9,4.4)+.31).r, q2=texture(uN3,P*vec3(8.,6.,11.)+.6).r; float br=smoothstep(.40,.62,.5+.5*sin(P.z*${(46 + 8 * m.camouflage).toFixed(1)}+q1*15.+P.y*5.)); float ta=max(br,smoothstep(.54,.60,q1*.6+q2*.4)); vec3 ter=mix(vec3(.40,.175,.085),vec3(.60,.335,.18),smoothstep(.35,.65,q2)); ter=mix(ter,vec3(.085,.035,.022),ta*.92); float kk=${(.66 + .10 * m.camouflage).toFixed(2)}*(mid==2.?1.-.45*uFx.z*uFx.z:smoothstep(-.7,.1,vRestN.y)); base=mix(base,ter*(.75+.5*nB.r),kk); gAlb=base; totalEmissiveRadiance*=mid==2.?${(1 - .2 * m.camouflage).toFixed(2)}:1.; }`;
    if (g !== this.glsl) o.glsl = g; return o; },
  build(c, morph) {
    const brut = c.spike.bind(c), mu = c.mut, f = morph ? null : FORMES[forme(mu)], { cru, D: pose } = f ? deforme(c, f) : { cru: g => g(), D: p => p }, V_ = mu.muscles || 0, D = mu.machoire || 0, A = mu.peau || 0, Y = mu.sens || 0, G = mu.metabo || 0, dy = .055 * V_, ka = 1 + .13 * V_, spike0 = c.spike.bind(c), ell0 = c.ell.bind(c), up = p => [p[0], p[1] + dy, ...p.slice(2)];
    if (dy) { const t0 = c.tube.bind(c), b0 = c.bone.bind(c), e0 = c.eye.bind(c), l0 = c.leg.bind(c); let dans = 0; // buste relevé sur des pattes plus longues (les pieds restent au sol)
      c.bone = (n, p, q, m) => b0(n, p, dans ? q : up(q), m); c.tube = (P, o) => { if (dans) return t0(P, o); dans++; t0(P.map(up), o); dans--; return c; }; c.ell = (p, r, o) => ell0(up(p), r, o); c.eye = (p, r, o) => e0(up(p), r, o); c.spike = (a, b, r, o) => dans ? spike0(a, b, r, o) : spike0(up(a), up(b), r, o);
      c.leg = o => { dans++; const k = [1, .86, .28, 0]; l0({ ...o, pts: o.pts.map((p, i) => [p[0] * (i ? 1 - .03 * V_ : 1), p[1] + dy * k[i], p[2], p[3] * (i < 2 ? ka * 1.04 : ka)]), bulge: o.bulge.map((b, i) => i < 2 ? b * (1 + .05 * V_) : b), toes: { ...o.toes, len: o.toes.len * (1 + .08 * V_), claw: o.toes.claw * (1 + .18 * V_) } }); dans--; return c; }; }
    c.bone('root', null, [0, .47, -.30]);
    // tronc profond, étroit en haut
    c.tube([[0, .455, -.42, .165, .95], [0, .448, -.12, .220, 1.02], [0, .460, .18, .234, 1.0], [0, .49, .46, .180, .95]], { bones: ['spine', 'mid', 'chest'], at: [0, 1, 2], parent: 'root', seg: 4 });
    c.tube([[0, .615, -.46 * (f?.bz ?? 1), .05, .8], [0, .655, -.12, .058, .8], [0, .680, .18, .058, .8], [0, .665, .50 * (f?.bz ?? 1), .045, .8]], { bones: ['spine', 'mid', 'chest'], at: [0, 1, 2], seg: 3, k: .09 }); // bourrelet au pied de la voile
    c.tube([[0, .49, .42, .180, .92], [0, .545, .60, .142, .92], [0, .600, .76, .118, 1.0]], { bones: ['neck1'], parent: 'chest', seg: 4 });
    c.bone('head', 'neck1', [0, .60, .72]);
    // crâne haut et étroit, museau convexe à « marche »
    c.tube([[0, .620, .73, .122, .92], [0, .656, .845, .121, .74], [0, .634, .98, .103, .58], [0, .610, 1.10, .078, .62], [0, .598, 1.185, .050, .84]], { bone: 'head', seg: 4, k: .035, g: 'skull', gk: .05, det: .8 });
    c.ell([.066, .580, .79], [.050, .095, .090], { bone: 'head', m: true, k: .045, g: 'skull' }); // muscles de la mâchoire
    c.ell([.036, .566, 1.02], [.030, .040, .085], { bone: 'head', m: true, k: .035, g: 'skull', det: .8 }); // maxillaire bombé (racines des canines)
    c.ell([.026, .566, 1.17], [.024, .024, .032], { bone: 'head', m: true, k: .02, g: 'skull' });
    c.ell([.062, .742, .868], [.029, .020, .070], { bone: 'head', m: true, k: .022, g: 'skull', rot: [.18, .12, 0], det: 1.3 }); // arcade
    c.ell([.024, .712, 1.02], [.013, .014, .10], { bone: 'head', m: true, k: .025, g: 'skull', rot: [.18, 0, 0], det: 1.2 });
    c.ell([.098, .640, .775], [.014, .034, .026], { bone: 'head', m: true, k: .03, g: 'skull', sub: true, col: '#5b5240' }); // fenêtre temporale
    c.ell([.034, .628, 1.195], [.010, .010, .015], { sub: true, m: true, bone: 'head', k: .01, col: '#1d1712' });
    // mâchoire
    c.bone('jaw', 'head', [0, .535, .775]);
    c.tube([[0, .518, .77, .082, 1.0], [0, .482, .875, .072, .92], [0, .490, 1.02, .050, .95], [0, .520, 1.155, .038, 1.0]], { bone: 'jaw', g: 'jaw', gk: .04, seg: 3, k: .03, det: .8 });
    c.ell([0, .5405, 1.03], [.110, .0085, .185], { sub: true, k: .010, bone: 'jaw', col: '#6a2a26', mat: 'flesh', rot: [-.03, 0, 0] });
    c.ell([0, .528, .98], [.034, .012, .11], { bone: 'jaw', g: 'tongue', gk: .01, col: '#a5524c', mat: 'flesh' });
    // deux tailles de dents : di-metro-don
    const T = '#efe6cd'; c.teeth([[.040, .553, 1.135], [.034, .552, 1.17], [.012, .552, 1.205]], { bone: 'head', n: 4, len: .036, r: .0072, col: T, prof: () => 1, dir: [0, -1, .06] });
    c.spike([.049 + .004 * D, .562, 1.075], [.052 + .010 * D, .476 - .040 * D, 1.062 - .012 * D], .0125 + .0030 * D, { bone: 'head', m: true, col: T, bend: [.004, 0, .012], seg: 5 }); if (D) { c.ell([.044, .574, 1.06], [.026 + .006 * D, .040 + .008 * D, .048], { bone: 'head', m: true, k: .025, g: 'skull', det: .8 }); c.spike([.040, .532, 1.128], [.047, .532 + .040 + .022 * D, 1.136], .0095 + .002 * D, { bone: 'jaw', m: true, col: T, bend: [.004, 0, .006] }); }
    c.spike([.054 + .003 * D, .560, 1.043], [.057 + .006 * D, .497 - .022 * D, 1.028], .0098 + .0015 * D, { bone: 'head', m: true, col: T, bend: [.003, 0, .008] });
    c.teeth([[.058, .553, 1.012], [.064, .552, .94], [.074, .552, .87]], { bone: 'head', n: 9, len: .022, r: .0055, col: T, dir: [0, -1, -.15] });
    c.teeth([[.036, .533, 1.115], [.030, .536, 1.150], [.010, .538, 1.178]], { bone: 'jaw', n: 4, len: .034, r: .0068, col: T, dir: [.05, 1, .1], prof: () => 1 }); c.teeth([[.044, .530, 1.07], [.052, .528, .97], [.060, .528, .88]], { bone: 'jaw', n: 9, len: .018, r: .005, col: T, dir: [0, 1, 0] });
    if (Y) c.ell([.074 + .004 * Y, .712 + .004 * Y, .880], [.026 + .004 * Y, .030 + .006 * Y, .040 + .005 * Y], { bone: 'head', m: true, k: .02, g: 'skull', det: 1.2 });
    c.eye([.083 + .009 * Y, .700 + .004 * Y, .880], .0190 * (1 + .30 * Y), { bone: 'head', iris: Y ? '#e9b53a' : '#d99a24', look: [.92, .16, .36], pupil: 'slit', shine: .03 });
    // longue queue
    cru(() => c.tube(f?.q ?? QUEUE, { bones: ['t0', 't1', 't2', 't3', 't4'], parent: 'root', seg: 4 }));
    // membres écartés, trapus
    c.leg({ name: 'F', front: true, parent: 'chest', pts: f?.F.pts ?? [[.135, .43, .40, .092], [.335, .335, .335, .062], [.325, .085, .435, .042], [.345, .022, .55, .030]], bulge: [1.15, 1.18, 1], gk: .12, k: .05, seg: 3, toes: { n: 5, len: f?.F.len ?? .135, r: f?.F.r ?? .0185, spread: 1.7, lens: [.72, .92, 1.05, 1, .75], claw: .052, clawR: .012, clawCol: '#2b2420' } });
    c.leg({ name: 'H', parent: 'root', pts: f?.H.pts ?? [[.120, .43, -.34, .108], [.325, .345, -.225, .070], [.305, .085, -.385, .044], [.335, .022, -.25, .032]], bulge: [1.18, 1.22, 1], gk: .13, k: .05, seg: 3, toes: { n: 5, len: f?.H.len ?? .155, r: f?.H.r ?? .0190, spread: 1.6, lens: [.68, .88, 1.05, 1.08, .8], claw: .052, clawR: .012, clawCol: '#2b2420' } });
    c.front = ['mid', 'chest']; c.back = ['t0', 't1', 't2', 't3', 't4']; c.neck = ['neck1', 'head'];
    const h = u => Math.pow(Math.sin(Math.PI * (.075 + .86 * u)), .72), Z = f?.voile ?? [.60, -.60, .80, -.86, .86], db = f?.dy ?? 0, base = u => [dy + db + .655 + .055 * Math.sin(Math.PI * (1 - u) * .85) - .06 * u * u, lerp(Z[0], Z[1], u)], tip = u => [base(u)[0] + Z[4] * (1 + .24 * G) * h(u), lerp(Z[2] + .05 * G, Z[3] - .10 * G, u)];
    if (A && !morph) { // ostéodermes carénés : nuque, flancs, dessus de la queue
      const q = (x, y, z, b, k, nx) => plaque(c, ((p, u) => { if (!f) p[1] += u; else if (z < -.6) p[1] += u + surQueue(f.q, z) - surQueue(QUEUE, z); else { p = pose(p); p[1] += u; } return p; })([x, y, z], dy * (z < -.6 ? Math.max(0, 1 + (z + .6) * .7) : 1)), [.042 * k, .020 * k, .056 * k], { bone: b, m: x > .001, tilt: nx * 1.15, pente: z < -.6 ? .27 : 0, q: 1.2 + .95 * A, col: (Math.round(z * 90) & 1) ? '#5f5740' : '#776b4c' });
      for (let i = 0; i < 10; i++) { const z = .50 - i * .108, w = z > .36 ? .165 : .205 + .02 * Math.sin((z + .5) * 3), b = z > .3 ? 'chest' : z > -.05 ? 'mid' : 'spine'; q(w * .97, .545 + (i % 2) * .006, z, b, 1.0, .9); q(w * .80, .615, z - .05, b, .82, .6); }
      for (let i = 0; i < 4; i++) { const t = i / 3, z = lerp(.52, .74, t); q(.060, lerp(.675, .725, t), z, 'neck1', .75, .35); }
      for (let i = 0; i < 9 + 2 * A; i++) { const t = i / (8 + 2 * A), z = lerp(-.68, -1.62, t), y = lerp(.556, .268, Math.pow(t, .82)), b = z > -.98 ? 't1' : z > -1.36 ? 't2' : 't3'; q(0, y - .004, z, b, lerp(1.15, .45, t), 0); } }
    if (morph) { c.ell([0, .97 + .10 * G, -.03 - .02 * G], [.068, .56 * (1 + .2 * G), .80 + .07 * G], { bone: 'mid', k: .07 }); for (let i = 1; i < 12; i++) { const u = i / 12, a = base(u), b = tip(u); c.tube([[0, a[0] - .05 - dy, a[1], .050, .9], [0, b[0] - .03 - dy, b[1], .036, .9]], { bone: 'mid', k: .09, seg: 1 }); } return; } /* voile pleine : la métamorphose garde la silhouette en éventail */
    c.spike = brut; voile(c, { n: 25 + 2 * G, base, tip, r: .0098, spine: '#4a4436', spineTip: '#e2c88c' });
  },
  paint(p, n, col, w) {
    if (w.mat || col[0] < .3) return col; const m = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), s = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    const back = [.235, .275, .255], side = [.545, .455, .285], bel = [.90, .80, .60], z = p[2], y = p[1]; let k = s(-.55, .1, n[1]), h = s(.36, .60, y + n[1] * .06); let c = m(m(bel, side, k), back, h * s(-.25, .35, n[1] + (y - .48) * 2.5));
    if (Math.abs(p[0]) > .20 || y < .30) c = m(c, back, .45 * s(-.2, .6, n[1])); if (z > .74) { const jaw = s(.600, .545, y); c = m(m(back, side, .35 * s(1.05, .8, z)), bel, jaw * .85); } if (z < -.8) c = m(c, back, .35); return c;
  },
  glsl: `if(mid==0.){ vec3 q=P; float n=texture(uN3,q*3.2).r, st=sin(q.z*88.+n*7.+q.y*9.); float fl=smoothstep(.09,.15,q.y)*(1.-smoothstep(.25,.34,q.z)); base*=1.-.62*smoothstep(.25,.7,st)*fl*smoothstep(-.35,.25,vRestN.y+.25); float sp=smoothstep(.20,.10,texture(uN3,q*vec3(5.,5.,5.)).g)*smoothstep(-.1,.4,vRestN.y); base=mix(base,vec3(.62,.36,.10),sp*.55); float hd=smoothstep(.232,.25,q.z); float ey=smoothstep(.016,.006,abs(q.y-.204-(q.z-.268)*-.30))*hd*smoothstep(.36,.30,q.z); base=mix(base,vec3(.018,.028,.028),ey*.8); base=mix(base,vec3(.42,.055,.015),uFx.z*.36*smoothstep(.165,.205,q.y)*(1.-smoothstep(.17,.25,q.z))); gAlb=base; }
  if(mid==3.&&P.y>.228&&P.z<.235){ base=mix(base,vec3(.95,.34,.07),uFx.z*.55); }
  ` + voileGLSL('.006,.040,.060', '.018,.150,.175', '.80,.50,.14'),
  animate(c, dt, s) { // démarche rampante : la tête reste droite, la queue contrebalance ; la chaleur suit c.heat
    const B = s.B, g = 1 - (c.modeS || 0), k = clamp(s.sp / ((c.legLen || .4) * c.obj.scale.x)) * g, cy = Math.sin(c.cycle * Math.PI * 2), a = .15 * k * cy; ry(B.neck1, -a * .7); ry(B.head, -a * .45); ry(B.mid, 0); B.t0 && c.P.back.forEach((n, i) => ry(B[n], -a * .55 * Math.cos(i * .8)));
    const o = c.actT('chaud') >= 0 ? 1 : c.actT('froid') >= 0 ? 0 : c.heat ?? c.spec.heat0 ?? .6; c.heatS = c.heatS === undefined ? o : damp(c.heatS, o, 4, dt); c.fx.value.z = c.heatS;
    if (c.spec.mut?.chenal) onde(c, dt, s, k, g);
    const hb = c.actT('hit'); if (hb < 0 && s.sp < .2 && g > .9) { rz(B.neck1, Math.sin(s.t * .7) * .03); rx(B.t2, Math.sin(s.t * .6) * .03); }
  }
};
/** chenal : la grosse queue ondule en S derrière le pas, se fige en S à l'affût ; c.nage (0 à 1, posé par l'étape) couche les pattes le long du corps et donne toute l'ampleur à la queue */
const qp = new THREE.Quaternion(), qv = new THREE.Quaternion(), qi = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3(), AFFUT = [.10, .24, .06, -.34, -.40]; // plis de la queue sculptée
const COUCHE = { F: [[.16, -.03, -.24], [.02, -.02, -1], [0, -.10, -1]], H: [[.13, -.02, -.26], [-.04, .0, -1], [0, -.06, -1]] };
function onde(c, dt, s, k, g) {
  const B = s.B, n = c.nS = damp(c.nS ?? 0, clamp(c.nage || 0), 5, dt), m = clamp(k * 1.6), cy = c.cycle * Math.PI * 2; c.wq = (c.wq ?? 0) + dt * (2.6 + 1.1 * Math.min(4, s.sp)); const fin = c.actT('die') < 0 ? 1 : 0;
  c.P.back.forEach((b, i) => { const q = i / 4; ry(B[b], fin * ((1 - n) * g * .18 * m * (.7 + .6 * q) * Math.sin(cy - i * 1.15) - (1 - (1 - n) * g * (1 - m)) * AFFUT[i] + n * (.15 + .24 * q) * Math.sin(c.wq - i * 1.05))); });
  if (n < .002) return; ry(c.list[0], -n * .07 * Math.sin(c.wq + .9)); ry(B.head, n * .05 * Math.sin(c.wq + .9));
  for (const L of c.legs) { if (L.b.length < 3) continue; const P = COUCHE[L.front ? 'F' : 'H'], R = L.rest; qi.identity(); for (let i = 0; i < 3; i++) { va.set(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1], R[i + 1][2] - R[i][2]).normalize(); vb.set(P[i][0] * L.side, P[i][1], P[i][2]).normalize(); qv.setFromUnitVectors(va, vb); if (i === 0) qv.multiply(qp.setFromAxisAngle(vb.set(0, 0, 1), L.side * .10 * Math.sin(c.wq * .5 + (L.front ? 0 : 1.4)))); qp.copy(qi).invert().multiply(qv); L.b[i].quaternion.slerp(qp, n); qi.copy(qv); } }
}
export default dimetrodon;
/** Silhouette pleine (voile comprise) pour la métamorphose entre espèces */
export const dimetrodonMorph = { ...dimetrodon, id: 'dimetrodonMorph', file: 'dimetrodon', build(c) { dimetrodon.build(c, true); } };
