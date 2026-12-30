// Rivière du Miocène (Europe, −12 Ma) : truite, écrevisse, grenouille, Diplocynodon (alligator d'Europe), Amphicyon (chien-ours), loutre blonde.
import loutre from './loutre.js';
const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, F = 'riviere';
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), hx = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255);

/** L'amie : même loutre, robe plus claire */
export const blonde = { ...loutre, id: 'blonde', file: F, res: 84, fine: { ...loutre.fine, k: 2.4 }, paint(p, n, c, w) { const r = loutre.paint(p, n, c, w); return w.mat ? r : [cl(r[0] * 1.38), cl(r[1] * 1.30), cl(r[2] * 1.12)]; } };

export const truite = {
  id: 'truite', file: F, skin: 'fish', scale: 60, axisY: 0, col: '#8d8a4e', rough: .3, res: 62, aquatic: true, k: .03, bump: .7, rim: 1, fine: { min: [-.12, -.13, .30], max: [.12, .14, .62], k: 2 },
  anim: { wave: { amp: .26, freq: 2.7, lag: .85, headAmp: .2 }, jawOpen: .5 },
  build(c) {
    c.bone('root', null, [0, 0, .08]);
    c.tube([[0, 0, .08, .118, .56], [0, .004, .26, .112, .60], [0, .004, .38, .094, .68]], { bones: ['body', 'head'], at: [0, 1], parent: 'root', seg: 4 });
    c.tube([[0, .004, .36, .096, .68], [0, -.004, .48, .066, .82], [0, -.014, .565, .030, 1.1]], { bone: 'head', seg: 3, det: .4 });
    c.tube([[0, -.048, .37, .040, 1.05], [0, -.046, .47, .028, 1.2], [0, -.036, .555, .014, 1.6]], { bones: ['jaw'], parent: 'head', g: 'jaw', gk: .02, col: '#c9b884', det: .3, rootBlend: 0 });
    c.ell([0, -.030, .545], [.045, .005, .062], { sub: true, k: .006, bone: 'head', col: '#5b2f2a', mat: 'flesh' });
    c.ell([.070, -.004, .335], [.010, .062, .014], { sub: true, k: .02, bone: 'head', m: true, col: '#5c5a35', rot: [.25, 0, 0] });
    c.tube([[0, 0, .10, .118, .55], [0, .002, -.10, .098, .52], [0, .006, -.28, .064, .48], [0, .008, -.42, .038, .42], [0, .008, -.52, .020, .4]], { bones: ['t0', 't1', 't2', 't3'], parent: 'root', seg: 4 });
    c.front = ['body']; c.back = ['t0', 't1', 't2', 't3']; c.neck = [];
    c.eye([.056, .022, .468], .0165, { bone: 'head', iris: '#d8a83a', look: [1, .12, .2] });
    const f = { col: '#9a8a48', col2: '#6d6a35', rays: 13, flutter: .45, nu: 10, nv: 4 };
    c.fin([[0, .108, .06], [0, .10, -.04], [0, .088, -.12]], [[0, .205, -.03], [0, .195, -.12], [0, .125, -.18]], f);
    c.fin([[0, .056, -.27], [0, .048, -.31]], [[0, .088, -.325], [0, .072, -.345]], { ...f, rays: 2, nu: 4, col: '#b0673a', col2: '#c2552e' });
    c.fin([[0, -.070, -.20], [0, -.052, -.30]], [[0, -.150, -.29], [0, -.095, -.345]], { ...f, col: '#c0834a', col2: '#c86a3a' });
    c.fin([[0, .036, -.47], [0, .008, -.52], [0, -.022, -.47]], [[0, .150, -.665], [0, .008, -.615], [0, -.135, -.665]], { ...f, nu: 18, rays: 22, flutter: .6 });
    c.fin([[.055, -.062, .28], [.058, -.066, .24]], [[.150, -.115, .185], [.115, -.120, .130]], { ...f, m: true, col: '#c69252', col2: '#b9703c' });
    c.fin([[.040, -.092, -.06], [.040, -.088, -.10]], [[.095, -.150, -.13], [.070, -.145, -.17]], { ...f, m: true, col: '#c69252', col2: '#c86a3a' });
    this.paint = (p, n, col, w) => { if (w.mat) return col; const k = cl((p[1] + .055) / .13), a = hx('#e9dcae'), m = hx('#c2a453'), b = hx('#5c6636'); return k < .5 ? mixc(a, m, k * 2) : mixc(m, b, k * 2 - 1); };
  },
  // points noirs, et points rouges cerclés de clair le long du flanc
  glsl: `if(mid==0.){ vec2 q=vec2(P.z*17.,P.y*17.); vec2 i=floor(q), f=fract(q)-.5; float h=fract(sin(dot(i,vec2(127.1,311.7))+step(0.,P.x)*3.1)*43758.5); vec2 o=vec2(fract(h*17.),fract(h*31.))*.4-.2; float d=length(f-o); float on=step(.42,h)*smoothstep(-.055,-.02,P.y)*smoothstep(.43,.36,P.z); float red=step(.80,h)*step(abs(P.y),.045); base=mix(base,base*1.5+.05,on*red*smoothstep(.40,.33,d)); base=mix(base,mix(vec3(.03,.028,.015),vec3(.62,.07,.03),red),on*smoothstep(.24,.17,d)*.92); }`
};

export const ecrevisse = {
  id: 'ecrevisse', file: F, skin: 'chitin', col: '#6a4a2c', rough: .42, res: 66, k: .018, bump: 1.1, rim: .8,
  anim: { stride: 1.2, lift: .22, bob: .02, crouch: 0, legSway: 0, tailSway: .02, jawOpen: 0, noBreath: true, gallop: false, dieRoll: 3 },
  build(c) {
    const C = '#6a4a2c', D = '#4c3822', O = '#8f5630';
    c.bone('root', null, [0, .12, 0]);
    c.tube([[0, .125, -.10, .068, 1.05], [0, .132, .05, .076, 1.05], [0, .122, .18, .056, 1], [0, .125, .27, .018, 1.2]], { bones: ['chest'], parent: 'root', seg: 4 });
    c.spike([0, .150, .20], [0, .150, .35], .018, { bone: 'chest', col: D, flat: .5, flatAxis: [0, 1, 0] });
    for (let i = 0; i < 5; i++) { const n = 't' + i, z = -.14 - i * .078, r = .062 - i * .0065; c.bone(n, i ? 't' + (i - 1) : 'root', [0, .115, z + .035]); c.ell([0, .110 - i * .004, z], [r * 1.12, r * .82, .050], { bone: n, k: .010, col: i % 2 ? C : D }); c.spike([r * 1.0, .10 - i * .004, z], [r * 1.25, .065 - i * .003, z - .02], .012, { bone: n, m: true, col: O }); }
    for (const [x, a] of [[0, 0], [.035, .45], [.055, .95]]) { const e = [x + Math.sin(a) * .13, .075, -.52 - Math.cos(a) * .13]; c.fin([[x * .4 - .016, .092, -.51], [x * .4 + .016, .092, -.51]], [[e[0] - .034, e[1], e[2]], [e[0] + .034, e[1], e[2] + (x ? .02 : 0)]], { bone: 't4', m: x > 0, nu: 7, nv: 4, rays: 6, col: C, col2: O, flutter: .1, mat: 'hard' }); }
    // pinces
    c.bone('AL', 'chest', [.055, .115, .17], true); c.tube([[.050, .112, .16, .020], [.115, .120, .24, .018], [.125, .125, .32, .022]], { bone: 'AL', g: 'arm', gk: .02, m: true, seg: 3, col: C });
    c.tube([[.125, .125, .32, .024, 1.2], [.118, .125, .40, .043, 1.25], [.100, .125, .49, .026, 1.2], [.082, .125, .575, .006, 1]], { bone: 'AL', g: 'arm', gk: .02, m: true, seg: 3, col: O });
    c.bone('PL', 'AL', [.146, .125, .42], true); c.tube([[.148, .125, .41, .020], [.150, .125, .49, .017], [.108, .125, .575, .005]], { bone: 'PL', g: 'pin', gk: .004, m: true, seg: 3, col: '#a8683a' });
    [.13, .075, .02, -.035].forEach((z, i) => c.leg({ name: 'W' + i, idx: i, parent: 'chest', type: 'point', pts: [[.045, .105, z, .016], [.150 + i * .006, .165, z + (.035 - i * .03), .0115], [.235 + i * .006, .003, z + (.07 - i * .055), .005]], gk: .012, k: .008, col: i % 2 ? C : O, bulge: [1, 1] }));
    for (const [x, y, l, up] of [[.022, .135, .52, .16], [.012, .142, .22, .10]]) c.spike([x, y, .25], [x + l * .55, y + up, .25 + l * .72], .0042, { bone: 'chest', m: true, col: O, bend: [.02, .10, .06], seg: 9, rs: 4, prof: t => 1 - t * .85 });
    c.ell([.036, .160, .195], [.012, .014, .012], { bone: 'chest', m: true, k: .006, col: D }); c.eye([.042, .168, .208], .0125, { bone: 'chest', iris: '#0c0a08', look: [.6, .5, .6] });
    c.front = []; c.back = ['t0', 't1', 't2', 't3', 't4']; c.neck = [];
  },
  // recule d'un coup de queue ; pinces qui s'ouvrent quand on lui fait face
  animate(c, dt, { B, rx, ry, t }) { const j = c.recul = Math.max(0, (c.recul || 0) - dt * 2.2), a = c.alerte || 0; for (let i = 0; i < 5; i++) rx(B['t' + i], -.10 - j * .45 * (.6 + .4 * Math.sin(t * 34))); for (const s of [1, -1]) { const S = s > 0 ? 'L' : 'R'; ry(B['A' + S], s * (.10 + .35 * a + .06 * Math.sin(t * 1.7 + s))); rx(B['A' + S], -a * .55); ry(B['P' + S], s * (.05 + a * (.30 + .25 * Math.sin(t * 11)))); } }
};

export const grenouille = {
  id: 'grenouille', file: F, skin: 'smooth', col: '#5f7d32', rough: .4, res: 58, k: .06, bump: .6, rim: 1,
  anim: { stride: 1, crouch: 0, jawOpen: .5, tuck: 0, paddle: 0, tailSway: 0, legSway: 0, breath: 6 }, preview: { faceD: .5 },
  build(c) {
    c.bone('root', null, [0, .20, 0]); c.tube([[0, .15, -.30, .095, 1.15], [0, .20, -.06, .155, 1.25], [0, .25, .18, .150, 1.3]], { bones: ['chest'], parent: 'root', seg: 4 });
    c.bone('head', 'chest', [0, .28, .20]); c.ell([0, .285, .32], [.185, .095, .17], { bone: 'head', k: .08 }); c.ell([0, .222, .34], [.155, .06, .135], { bone: 'head', k: .05, col: '#dfe2a6' }); c.ell([0, .252, .43], [.17, .005, .11], { sub: true, k: .008, bone: 'head', col: '#6b3a30' });
    c.ell([.105, .372, .29], [.058, .055, .058], { bone: 'head', m: true, k: .03 }); c.eye([.124, .386, .302], .037, { bone: 'head', iris: '#e2b13c', pupil: 'bar', look: [.8, .25, .5] });
    c.ell([.165, .285, .205], [.012, .038, .038], { bone: 'head', m: true, k: .01, col: '#8a6a35' });
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.13, .20, .16, .055], [.22, .14, .12, .034], [.215, .035, .20, .024], [.23, .014, .29, .018]], gk: .06, k: .03, toes: { n: 4, len: .10, r: .014, spread: 1.7 }, col: '#5f7d32' });
    c.leg({ name: 'H', parent: 'root', pts: [[.09, .16, -.23, .095], [.27, .19, .03, .070], [.20, .055, -.26, .034], [.29, .016, -.02, .024]], gk: .08, k: .04, bulge: [1.25, 1.2, 1, 1], toes: { n: 5, len: .24, r: .016, spread: 1.0 }, col: '#5a7730' });
    c.front = []; c.back = []; c.neck = [];
  },
  paint(p, n, c, w) { if (w.mat) return c; const t = cl((-n[1] - .05) * 2.2); let r = mixc(c, hx('#eceab8'), t * .9); if (n[1] > .55 && Math.abs(p[0]) < .022) r = hx('#a9bd58'); return r; },
  glsl: `if(mid==0.){ vec4 s=texture(uN3,P*3.1+.2); base=mix(base,base*vec3(.22,.28,.2),smoothstep(.27,.2,s.g)*smoothstep(-.1,.25,vRestN.y)); }`,
  // saut : pattes arrière tendues
  animate(c, dt, { B, rx, act, mode }) { const k = Math.max(c.saut || 0, mode === 'swim' ? .5 + .5 * Math.sin(c.t * 9) : 0); if (k > .01 || mode === 'swim') for (const s of ['L', 'R']) { for (let i = 0; i < 3; i++) { B['H' + s + '_' + i].quaternion.identity(); B['F' + s + '_' + i].quaternion.identity(); } rx(B['H' + s + '_0'], 1.7 * k); rx(B['H' + s + '_1'], -2.3 * k); rx(B['H' + s + '_2'], 1.6 * k); rx(B['F' + s + '_0'], .9 * k); } }
};

export const crocodile = {
  id: 'crocodile', file: F, skin: 'scales', scale: 15, col: '#5f6140', rough: .5, res: 80, k: .06, bump: 1.6, rim: .7, fine: { min: [-.3, .1, .68], max: [.3, .5, 1.45], k: 1.9 },
  anim: { wave: { amp: .20, freq: 1.3, lag: .7, headAmp: .22, ground: .35 }, jawIdle: -.11, jawOpen: .55, skullOpen: .32, lunge: .15, roarUp: .25, stride: 1.3, crouch: .02, tuck: 1.1, paddle: .2, gallop: false, splay: .1 }, preview: { faceD: .5, faceZ: .2 },
  build(c) {
    const top = '#5a5c3a', bel = '#cfc58f';
    c.bone('root', null, [0, .25, 0]);
    c.tube([[0, .235, -.38, .175, 1.2], [0, .25, .06, .205, 1.32], [0, .245, .46, .17, 1.35], [0, .245, .74, .125, 1.3]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 4 });
    c.bone('head', 'chest', [0, .245, .72]); c.bone('skull', 'head', [0, .245, .74]);
    c.tube([[0, .262, .74, .098, 1.55], [0, .272, .90, .080, 1.75], [0, .268, 1.08, .055, 2.1], [0, .266, 1.24, .048, 2.2], [0, .264, 1.34, .034, 2.2]], { bone: 'skull', seg: 3, k: .04, g: 'sk', gk: .05, det: .9 });
    c.ell([.070, .340, .86], [.040, .034, .058], { bone: 'skull', m: true, k: .035, g: 'sk' }); c.ell([0, .304, 1.315], [.042, .026, .034], { bone: 'skull', k: .03, g: 'sk' }); c.ell([.016, .331, 1.322], [.008, .008, .010], { bone: 'skull', m: true, sub: true, k: .006, col: '#1c1a12' });
    c.eye([.084, .352, .876], .024, { bone: 'skull', iris: '#a8872c', look: [.8, .3, .5], pupil: 'slit', shine: .015 });
    c.bone('jaw', 'head', [0, .20, .76]); c.tube([[0, .172, .76, .066, 1.9], [0, .150, 1.0, .040, 2.5], [0, .142, 1.18, .032, 2.7], [0, .142, 1.31, .022, 2.7]], { bone: 'jaw', g: 'jaw', gk: .03, seg: 3, k: .03, col: '#a79c66', det: .7 });
    c.ell([0, .200, 1.12], [.20, .018, .32], { sub: true, k: .012, bone: 'jaw', col: '#b06a58', mat: 'flesh', rot: [.05, 0, 0] });
    c.teeth([[.148, .222, .90], [.122, .224, 1.10], [.105, .226, 1.24], [.030, .230, 1.365]], { bone: 'skull', n: 15, len: .040, r: .0085, dir: [.15, -1, 0] }); c.teeth([[.125, .184, .92], [.103, .174, 1.10], [.088, .166, 1.22], [.028, .160, 1.33]], { bone: 'jaw', n: 13, len: .036, r: .008, dir: [.2, 1, 0] });
    c.tube([[0, .235, -.34, .172, 1.15], [0, .215, -.75, .120, .85], [0, .20, -1.15, .080, .62], [0, .19, -1.52, .048, .5], [0, .18, -1.88, .012, .4]], { bones: ['t0', 't1', 't2', 't3'], parent: 'root', seg: 4 });
    // plaques osseuses du dos, crête de la queue
    const on = z => z > .22 ? 'chest' : z > -.4 ? 'spine' : z > -.78 ? 't0' : z > -1.16 ? 't1' : z > -1.5 ? 't2' : 't3';
    for (let i = 0; i < 27; i++) { const z = .56 - i * .088, u = cl((z + .75) / 1.0), hy = z > -.35 ? .235 + .185 * (1 - Math.pow((z - .06) / .75, 2) * .55) : .40 - (-.35 - z) * .115, q = z < -.75; for (const x of q ? [z < -1.2 ? 0 : .030] : [.045, .125]) c.spike([x, hy - .012 - (x > .1 ? .030 : 0), z + .036], [x * 1.08, hy + (q ? .062 : .032) - (x > .1 ? .034 : 0), z - .040], q ? .026 : .030, { bone: on(z), m: x > 0, col: '#4a4a30', rs: 5, seg: 3, flat: .55 }); }
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.16, .20, .42, .066], [.31, .175, .33, .048], [.335, .055, .45, .032], [.36, .020, .54, .028]], gk: .10, k: .04, col: top, toes: { n: 5, len: .11, r: .016, spread: 1.5, claw: .03, clawR: .009 } });
    c.leg({ name: 'H', parent: 'root', pts: [[.16, .20, -.33, .085], [.33, .19, -.20, .058], [.335, .060, -.40, .036], [.375, .022, -.27, .030]], gk: .12, k: .04, col: top, toes: { n: 4, len: .15, r: .019, spread: 1.2, claw: .03, clawR: .010 } });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3']; c.neck = ['head'];
    this.paint = (p, n, col, w) => w.mat ? col : mixc(col, hx(bel), cl((-n[1] + .12) * 1.6) * cl((.26 - p[1]) * 9) * .85);
  },
  // affût : corps en biais sous la surface, seuls les yeux et les narines dépassent
  animate(c, dt, { B, rx }) { c.af = (c.af || 0) + ((c.affut || 0) - (c.af || 0)) * Math.min(1, dt * 3); if (c.af > .01) { rx(B.root, -.10 * c.af); rx(B.head, .05 * c.af); } },
  glsl: `if(mid==0.){ float s=sin(P.z*30.+texture(uN3,P*2.).r*6.); base*=mix(1.,.42,smoothstep(.35,.8,s)*smoothstep(.02,.09,P.y)); }`
};

export const chienours = {
  id: 'chienours', file: F, skin: 'fur', col: '#94805e', rough: .8, res: 72, k: .11, bump: .7, fur: { len: .040, density: 270, droop: .55 }, fine: { min: [-.3, .95, .80], max: [.3, 1.60, 1.55], k: 1.9 },
  anim: { jawOpen: .6, lunge: .4, roarUp: .25, stride: 1.55, bob: .05, lift: .2, crouch: .04, tailSway: .10, lookK: .9 }, preview: { faceD: .55, faceZ: .25 },
  build(c) {
    c.bone('root', null, [0, .97, -.40]);
    c.tube([[0, .97, -.52, .205, .84], [0, .99, -.18, .215, .86], [0, .97, .22, .262, .84], [0, 1.01, .48, .235, .82]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 4 });
    c.tube([[0, 1.01, .44, .225, .80], [0, 1.14, .68, .180, .86], [0, 1.24, .88, .150, .95]], { bones: ['neck1'], parent: 'chest', seg: 3 });
    const o = (y, z) => [y + .135, z - .14]; c.bone('head', 'neck1', [0, ...o(1.11, 1.0)]); c.ell([0, ...o(1.155, 1.10)], [.150, .132, .170], { bone: 'head', k: .06, fur: .6 }); c.ell([.092, ...o(1.100, 1.12)], [.072, .090, .115], { bone: 'head', m: true, k: .06, fur: .6 });
    c.tube([[0, ...o(1.130, 1.18), .118, .98], [0, ...o(1.095, 1.32), .096, .98], [0, ...o(1.085, 1.44), .082, 1.0], [0, ...o(1.090, 1.50), .058, 1.05]], { bone: 'head', seg: 3, k: .04, fur: .28, col: '#6b5138' });
    c.ell([0, ...o(1.135, 1.535)], [.046, .034, .028], { bone: 'head', k: .012, col: '#15110f', mat: 'flesh', fur: 0, rough: .3 });
    c.bone('jaw', 'head', [0, ...o(1.04, 1.12)]); c.tube([[0, ...o(1.015, 1.12), .080, 1.15], [0, ...o(.998, 1.30), .058, 1.15], [0, ...o(1.008, 1.45), .040, 1.3]], { bone: 'jaw', g: 'jaw', gk: .04, seg: 3, k: .03, fur: .25, col: '#a98a62' });
    c.ell([0, ...o(1.036, 1.38)], [.085, .0055, .16], { sub: true, k: .008, bone: 'jaw', col: '#4a2a26', mat: 'flesh', fur: 0 });
    c.spike([.044, ...o(1.045, 1.465)], [.047, ...o(.962, 1.470)], .014, { bone: 'head', m: true, col: '#efe6cf' }); c.spike([.040, ...o(1.015, 1.440)], [.042, ...o(1.080, 1.450)], .011, { bone: 'jaw', m: true, col: '#efe6cf' });
    c.eye([.094, ...o(1.185, 1.232)], .027, { bone: 'head', iris: '#c98a2b', look: [.62, .15, .78] }); c.ell([.078, ...o(1.222, 1.212)], [.042, .018, .045], { bone: 'head', m: true, k: .025, fur: .4 });
    c.ell([.120, ...o(1.285, 1.040)], [.050, .060, .026], { bone: 'head', m: true, k: .030, fur: .5, rot: [-.15, .35, -.35] }); c.ell([.128, ...o(1.290, 1.064)], [.028, .038, .018], { bone: 'head', m: true, k: .012, sub: true, fur: .1, rot: [-.15, .35, -.35], col: '#5a3f2c' });
    c.tube([[0, 1.00, -.64, .092], [0, .92, -.86, .064], [0, .74, -1.04, .056], [0, .57, -1.20, .046], [0, .50, -1.40, .016]], { bones: ['t0', 't1', 't2', 't3'], parent: 'root', seg: 3 });
    const toes = { n: 4, r: .030, spread: .8, claw: .05, clawR: .014 };
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.155, .90, .36, .135], [.185, .54, .26, .082], [.185, .110, .33, .056], [.190, .042, .475, .050]], gk: .13, k: .06, toes: { ...toes, len: .15 } });
    c.leg({ name: 'H', parent: 'root', pts: [[.140, .90, -.48, .160], [.180, .56, -.30, .092], [.175, .145, -.54, .050], [.180, .042, -.36, .048]], gk: .15, k: .06, toes: { ...toes, len: .17 } });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3']; c.neck = ['neck1', 'head'];
  },
  paint(p, n, c, w) { if (w.mat) return c; const t = cl((-n[1] + .1) * 1.1) * .7, d = cl((n[1] - .1) * 1.2) * cl((p[1] - .75) * 3); let r = mixc(c, [.84, .76, .62], t); r = r.map(v => v * (1 - .45 * d)); if (p[1] < .35 && Math.abs(p[0]) > .08) r = r.map(v => v * .62); return r; },
  glsl: `{ float s=texture(uN3,vec3(P.x*.8,P.y*1.2,P.z*4.6)).r; base*=mix(1.,.78,smoothstep(.53,.62,s)*smoothstep(-.05,.2,vRestN.y)); }`
};
