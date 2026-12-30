// Faune du Permien inférieur du Texas (« red beds », −290 Ma) : proies, géants paisibles et rival.
import dimetrodon, { voile, voileGLSL } from './dimetrodon.js';
import { rx, ry, rz } from '../core/anim.js';
import { damp, lerp, clamp } from '../core/noise.js';
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Rival : vieux mâle, noir et rouge sang, voile déchirée de cicatrices */
export const rival = { ...dimetrodon, id: 'rival', file: 'permien', res: 78, col: '#4a3a34', heat0: .34,
  paint(p, n, col, w) { if (w.mat || col[0] < .24) return col; const back = [.17, .13, .13], side = [.36, .20, .15], bel = [.70, .55, .42]; let c = mix(mix(bel, side, sm(-.6, 0, n[1])), back, sm(.36, .58, p[1] + n[1] * .06) * sm(-.25, .3, n[1] + (p[1] - .48) * 2.5)); if (p[2] > .74) c = mix(mix(back, [.45, .12, .07], .55 * sm(.62, .74, p[1])), bel, sm(.60, .545, p[1]) * .7); return c; },
  glsl: `if(mid==0.){ vec3 q=P; float n=texture(uN3,q*3.2).r, st=sin(q.z*70.+n*8.+q.y*8.); base*=1.-.55*smoothstep(.1,.6,st)*smoothstep(-.3,.3,vRestN.y+.2); float sc=smoothstep(.05,.0,abs(fract(q.z*7.+q.y*5.)-.5))*smoothstep(.62,.7,texture(uN3,q*2.+.4).r); base=mix(base,vec3(.6,.42,.34),sc*.5*smoothstep(.02,.05,abs(q.x))*step(q.z,.14)); gAlb=base; }
  ` + voileGLSL('.022,.012,.014', '.20,.018,.014', '.50,.40,.30', '.55,.0,.0', '.95,.09,.02', .8) };

/** Captorhinus : petit reptile trapu à tête triangulaire, 40 cm */
export const captorhinus = {
  id: 'captorhinus', file: 'permien', skin: 'scales', scale: 15, col: '#c9b27a', rough: .6, res: 66, k: .02, bump: .8, rim: .7,
  anim: { stride: 2.0, lift: .3, bob: .06, hipYaw: .24, legSway: .28, tailSway: .10, jawOpen: .5, lookK: .8, gallop: false, crouch: .05, roll: .06, dieRoll: 2.6 }, fine: { min: [-.1, .02, .16], max: [.1, .2, .42], k: 1.7 }, preview: { faceD: .3 },
  build(c) {
    c.bone('root', null, [0, .088, -.06]);
    c.tube([[0, .088, -.07, .036, 1.25], [0, .088, .02, .047, 1.3], [0, .092, .11, .041, 1.2], [0, .098, .17, .027, 1.1]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 3 });
    c.tube([[0, .098, .16, .028, 1.1], [0, .108, .205, .029, 1.15]], { bones: ['neck1'], parent: 'chest', seg: 2 }); c.bone('head', 'neck1', [0, .108, .20]);
    c.tube([[0, .116, .212, .033, 1.55], [0, .116, .25, .032, 1.25], [0, .108, .295, .021, 1.05], [0, .101, .330, .011, 1.0]], { bone: 'head', g: 'sk', gk: .02, seg: 3 }); c.bone('jaw', 'head', [0, .095, .215]); c.tube([[0, .090, .21, .026, 1.5], [0, .086, .26, .021, 1.3], [0, .088, .312, .010, 1.2]], { bone: 'jaw', g: 'jaw', gk: .015, seg: 3, col: '#e8dcb6' });
    c.ell([0, .0945, .297], [.034, .0016, .038], { sub: true, bone: 'jaw', k: .004, col: '#7a3a30', mat: 'flesh' }); c.eye([.0365, .127, .256], .0105, { bone: 'head', iris: '#1c120a', look: [.9, .3, .3], shine: .02 });
    c.tube([[0, .088, -.08, .034, 1.15], [0, .080, -.18, .022, 1.05], [0, .062, -.30, .013, 1], [0, .045, -.43, .006, 1], [0, .04, -.52, .002, 1]], { bones: ['t0', 't1', 't2', 't3'], parent: 'root', seg: 3, cols: ['#c9b27a', '#c9b27a', '#3f9a9c', '#2f8fa8', '#2f8fa8'] });
    const f = { n: 5, len: .042, r: .0052, spread: 1.7, claw: .012, clawR: .003 };
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.034, .085, .115, .019], [.085, .078, .095, .012], [.088, .018, .118, .008], [.094, .006, .150, .007]], gk: .025, k: .012, toes: f }); c.leg({ name: 'H', parent: 'root', pts: [[.032, .084, -.055, .023], [.090, .082, -.020, .014], [.088, .018, -.060, .009], [.098, .006, -.020, .007]], gk: .03, k: .012, toes: { ...f, len: .05 } });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3']; c.neck = ['neck1', 'head'];
  },
  paint(p, n, col, w) { if (w.mat) return col; return mix(col, [.95, .89, .72], sm(.1, -.6, n[1]) * .8); },
  glsl: `if(mid==0.){ float s=smoothstep(-.1,.3,vRestN.y); float l=smoothstep(.35,.65,abs(fract(P.x*13.+.0)-.5)*2.); float bd=smoothstep(.1,.5,sin(P.z*62.+texture(uN3,P*3.).r*5.)); base=mix(base,vec3(.055,.030,.016),s*max(bd*.78,l*.25)*smoothstep(-.42,-.2,P.z)); gAlb=base; }`
};

/** Diplocaulus : amphibien plat à tête en boomerang, 1 m */
export const diplocaulus = {
  id: 'diplocaulus', file: 'permien', skin: 'smooth', col: '#5d5a34', rough: .30, res: 70, k: .035, bump: 1.3, rim: 1,
  anim: { wave: { amp: .26, freq: 1.7, lag: .75, headAmp: .18, axis: 'x', ground: 0 }, stride: 1.5, lift: .2, hipYaw: .20, legSway: .22, tailSway: .12, jawOpen: .4, lookK: .4, gallop: false, crouch: .1, tuck: .5, paddle: .5, splay: .3 }, fine: { min: [-.4, 0, .16], max: [.4, .2, .52], k: 1.5 }, preview: { faceD: .4, face: [.45, .6, .8] },
  build(c) {
    c.bone('root', null, [0, .072, -.12]);
    c.tube([[0, .070, -.16, .052, 1.5], [0, .072, -.02, .062, 1.75], [0, .072, .12, .058, 1.8], [0, .072, .22, .046, 1.9]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 3 });
    c.bone('head', 'chest', [0, .072, .22]);
    c.tube([[0, .074, .24, .050, 2.1], [0, .074, .33, .042, 2.2], [0, .066, .41, .026, 2.2], [0, .060, .445, .014, 2.2]], { bone: 'head', g: 'sk', gk: .04, seg: 3 });
    c.tube([[.05, .074, .33, .040], [.15, .072, .285, .038], [.245, .070, .205, .031], [.315, .068, .105, .021], [.345, .067, .035, .009]], { bone: 'head', m: true, g: 'sk', seg: 3, k: .05, axis: [0, 1, 0], s: .7 }); // cornes du boomerang
    c.bone('jaw', 'head', [0, .055, .28]); c.tube([[0, .048, .28, .026, 2.8], [0, .046, .36, .022, 2.6], [0, .048, .43, .011, 2.4]], { bone: 'jaw', g: 'jaw', gk: .015, col: '#c4b888' }); c.ell([0, .0555, .40], [.09, .003, .065], { sub: true, bone: 'jaw', k: .005, col: '#6d3a34', mat: 'flesh' });
    c.ell([.048, .108, .345], [.019, .014, .019], { bone: 'head', g: 'sk', m: true, k: .015 }); c.eye([.050, .115, .350], .0125, { bone: 'head', iris: '#d8b43a', look: [.35, .85, .4], pupil: 'bar' });
    c.tube([[0, .070, -.15, .050, 1.4], [0, .070, -.28, .036, 1.0], [0, .068, -.42, .024, .75], [0, .064, -.56, .013, .5], [0, .06, -.66, .004, .5]], { bones: ['t0', 't1', 't2', 't3'], parent: 'root', seg: 3 });
    c.fin([[0, .112, -.10], [0, .090, -.35], [0, .072, -.62]], [[0, .125, -.14], [0, .135, -.42], [0, .085, -.72]], { rays: 20, col: '#6d6a3c', col2: '#8f8a50', flutter: .4 });
    const f = { n: 4, len: .036, r: .0055, spread: 1.5 }; c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.085, .060, .13, .019], [.140, .052, .11, .013], [.146, .015, .135, .009], [.156, .006, .160, .008]], gk: .03, k: .015, toes: f }); c.leg({ name: 'H', parent: 'root', pts: [[.066, .060, -.12, .021], [.125, .052, -.10, .014], [.128, .015, -.13, .009], [.142, .006, -.100, .008]], gk: .03, k: .015, toes: f });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3']; c.neck = ['head'];
  },
  paint(p, n, col, w) { if (w.mat) return col; const t = sm(.15, -.5, n[1]); return mix(col, [.80, .74, .52], t * .85); },
  glsl: `if(mid==0.){ float s=smoothstep(-.1,.4,vRestN.y); vec4 a=texture(uN3,P*4.5), b=texture(uN3,P*9.+.3); base=mix(base,vec3(.030,.034,.016),s*smoothstep(.46,.58,a.r)*.8); base=mix(base,vec3(.70,.44,.05),s*smoothstep(.30,.20,b.g)*smoothstep(.55,.4,a.r)*.9); float hr=smoothstep(.10,.24,abs(P.x)); base=mix(base,vec3(.62,.30,.05),hr*s*.35); gAlb=base; }`
};

/** Eryops : gros amphibien cuirassé, gueule de crapaud-crocodile, 2 m */
export const eryops = {
  id: 'eryops', file: 'permien', skin: 'scales', scale: 13, col: '#6a5f3e', rough: .58, res: 76, k: .06, bump: .85, rim: .5,
  anim: { stride: 1.5, lift: .18, bob: .06, hipYaw: .12, legSway: .16, tailSway: .08, jawOpen: .55, skullOpen: .3, lunge: .1, roarUp: .3, lookK: .5, gallop: false, dieRoll: 1.0 }, fine: { min: [-.36, .06, .40], max: [.36, .50, 1.06], k: 1.6 }, preview: { faceD: .42, face: [.7, .35, .7] },
  build(c) {
    c.bone('root', null, [0, .30, -.34]);
    c.tube([[0, .29, -.44, .135, 1.15], [0, .29, -.16, .195, 1.2], [0, .30, .14, .205, 1.2], [0, .305, .38, .165, 1.25]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 3 });
    c.bone('neck1', 'chest', [0, .31, .34]); c.bone('head', 'neck1', [0, .32, .46]);
    c.tube([[0, .335, .44, .115, 1.95], [0, .335, .62, .100, 2.05], [0, .310, .82, .072, 2.1], [0, .285, .98, .045, 2.3]], { bone: 'head', g: 'sk', gk: .06, seg: 4, k: .05, det: 1.1 }); c.ell([.17, .335, .50], [.07, .075, .12], { bone: 'head', m: true, g: 'sk', k: .06 });
    c.ell([.105, .428, .615], [.050, .040, .055], { bone: 'head', m: true, g: 'sk', k: .035 }); c.eye([.128, .442, .628], .025, { bone: 'head', iris: '#c98a1e', look: [.75, .5, .45], pupil: 'bar' }); c.ell([.062, .335, .985], [.018, .014, .018], { bone: 'head', sub: true, m: true, k: .012, col: '#1d1a12' });
    c.bone('jaw', 'head', [0, .255, .46]); c.tube([[0, .235, .44, .080, 2.4], [0, .222, .64, .066, 2.6], [0, .222, .84, .045, 2.7], [0, .230, .97, .025, 3]], { bone: 'jaw', g: 'jaw', gk: .05, seg: 3, k: .04, col: '#b9a878' }); c.ell([0, .262, .84], [.27, .010, .28], { sub: true, k: .012, bone: 'jaw', col: '#7d3f38', mat: 'flesh', rot: [-.03, 0, 0] });
    c.teeth([[.185, .268, .62], [.165, .268, .80], [.105, .268, .96], [.02, .268, 1.02]], { bone: 'head', n: 13, len: .034, r: .008 }); c.teeth([[.170, .250, .62], [.150, .250, .80], [.095, .250, .93], [.02, .250, .985]], { bone: 'jaw', n: 11, len: .026, r: .007, dir: [0, 1, 0] });
    c.tube([[0, .285, -.40, .130, 1.1], [0, .245, -.64, .080, 1.0], [0, .180, -.86, .040, 1], [0, .135, -1.04, .012, 1]], { bones: ['t0', 't1', 't2'], parent: 'root', seg: 3 });
    const f = { n: 4, len: .13, r: .024, spread: 1.6 }; c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.17, .27, .26, .090], [.345, .235, .20, .066], [.350, .075, .29, .050], [.37, .022, .38, .036]], gk: .09, k: .05, toes: f }); c.leg({ name: 'H', parent: 'root', pts: [[.13, .27, -.36, .095], [.330, .235, -.27, .066], [.320, .075, -.40, .048], [.35, .022, -.29, .036]], gk: .09, k: .05, toes: { ...f, n: 5, len: .15 } });
    for (let i = 0; i < 16; i++) { const z = .30 - i * .052, x = .055 + .05 * ((i * 7) % 3); c.ell([x, .30 + Math.sqrt(Math.max(.01, .042 - x * x * .8)) * (i < 2 ? .85 : i > 12 ? .72 : .97), z], [.020, .014, .024], { bone: i < 7 ? 'chest' : 'spine', m: true, k: .02, det: 1.4 }); }
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2']; c.neck = ['neck1', 'head'];
  },
  paint(p, n, col, w) { if (w.mat) return col; return mix(col, [.78, .68, .47], sm(.05, -.6, n[1]) * .85); },
  glsl: `if(mid==0.){ float s=smoothstep(-.25,.35,vRestN.y); vec4 a=texture(uN3,P*3.6), b=texture(uN3,P*8.+.3); base=mix(base,vec3(.020,.024,.014),s*smoothstep(.46,.60,a.r)*.7); base=mix(base,vec3(.46,.30,.10),s*smoothstep(.58,.70,b.r)*.7); float lp=smoothstep(.020,.006,abs(P.y-.132))*smoothstep(.22,.26,P.z); base=mix(base,vec3(.50,.36,.14),lp*.6); gAlb=base; }`
};

/** Edaphosaurus : herbivore à voile, petite tête, tonneau, épines à barreaux */
export const edaphosaurus = {
  id: 'edaphosaurus', file: 'permien', skin: 'scales', scale: 22, col: '#7c7a48', rough: .7, res: 84, k: .06, bump: .9, heat0: .0,
  anim: { stride: 1.5, bob: .05, lift: .18, hipYaw: .10, legSway: .12, tailSway: .08, gallop: false, eatDown: .8, lookK: .6 }, preview: { faceD: .3 },
  build(c) {
    c.bone('root', null, [0, .50, -.40]);
    c.tube([[0, .49, -.52, .19, 1.05], [0, .48, -.16, .285, 1.12], [0, .49, .22, .280, 1.1], [0, .51, .52, .175, 1.0]], { bones: ['spine', 'mid', 'chest'], at: [0, 1, 2], parent: 'root', seg: 4 });
    c.tube([[0, .52, .48, .160, 1], [0, .53, .70, .105, 1], [0, .54, .84, .080, 1.05]], { bones: ['neck1'], parent: 'chest', seg: 3 }); c.bone('head', 'neck1', [0, .54, .82]);
    c.tube([[0, .555, .82, .074, 1.05], [0, .555, .91, .064, 1.0], [0, .535, .99, .045, 1.05], [0, .525, 1.03, .030, 1.15]], { bone: 'head', g: 'sk', gk: .03, seg: 3 }); c.bone('jaw', 'head', [0, .51, .84]); c.tube([[0, .505, .83, .046, 1.1], [0, .488, .93, .034, 1.15], [0, .495, 1.01, .018, 1.4]], { bone: 'jaw', g: 'jaw', gk: .02, col: '#b5a672' }); c.ell([0, .513, .985], [.05, .0025, .055], { sub: true, bone: 'jaw', k: .008, col: '#7a4038', mat: 'flesh' }); c.eye([.066, .580, .895], .017, { bone: 'head', iris: '#6a4a18', look: [.95, .15, .25] });
    c.tube([[0, .50, -.48, .18, 1], [0, .47, -.80, .13, .95], [0, .38, -1.18, .085, .95], [0, .28, -1.58, .046, 1], [0, .22, -1.95, .010, 1]], { bones: ['t0', 't1', 't2', 't3'], parent: 'root', seg: 4 });
    const f = { n: 5, len: .13, r: .022, spread: 1.5, claw: .035, clawR: .011 }; c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.16, .44, .42, .10], [.36, .33, .36, .070], [.35, .09, .46, .050], [.37, .024, .56, .036]], gk: .13, k: .05, toes: f }); c.leg({ name: 'H', parent: 'root', pts: [[.15, .44, -.44, .12], [.37, .35, -.32, .078], [.35, .09, -.47, .052], [.38, .024, -.35, .038]], gk: .14, k: .05, toes: f });
    c.front = ['mid', 'chest']; c.back = ['t0', 't1', 't2', 't3']; c.neck = ['neck1', 'head'];
    const base = u => [.72 + .05 * Math.sin(Math.PI * u) - .05 * u, lerp(.62, -.68, u)], tip = u => [base(u)[0] + .84 * Math.pow(Math.sin(Math.PI * (.10 + .82 * u)), .6), lerp(.98, -.88, u)];
    voile(c, { n: 17, nv: 8, base, tip, r: .017, sub: 3, bars: 4, barL: .075, spine: '#6a5f3e', spineTip: '#cdbb82' });
  },
  paint(p, n, col, w) { if (w.mat) return col; return mix(mix(col, [.29, .33, .22], sm(-.1, .6, n[1]) * .8), [.86, .78, .56], sm(-.1, -.7, n[1]) * .8); },
  glsl: `if(mid==0.){ float st=sin(P.z*60.+texture(uN3,P*3.).r*6.); base*=1.-.45*smoothstep(.3,.8,st)*smoothstep(-.2,.3,vRestN.y); gAlb=base; }
  ` + voileGLSL('.030,.055,.018', '.16,.20,.05', '.75,.62,.30'),
  animate(c, dt, s) { c.fx.value.z = 0; }
};

/** Meganeuropsis : libellule géante, 70 cm d'envergure */
export const meganeuropsis = {
  id: 'meganeuropsis', file: 'permien', skin: 'chitin', col: '#2f6f78', rough: .28, res: 60, k: .008, bump: .6, rim: 1.2, preview: { mode: 'air', faceD: .3 },
  anim: { noBreath: true, lookK: .2, tailSway: .05, legSway: 0 },
  build(c) {
    c.bone('root', null, [0, .10, .05]); c.tube([[0, .10, .03, .026], [0, .108, .075, .034], [0, .10, .12, .024]], { bones: ['chest'], parent: 'root', seg: 3, col: '#5b8f3a' }); c.bone('head', 'chest', [0, .10, .13]); c.ell([0, .10, .145], [.026, .022, .018], { bone: 'head', col: '#8f7a2a' }); c.eye([.019, .108, .148], .0155, { bone: 'head', iris: '#2fa39a', look: [.7, .4, .6], shine: .1 });
    const pts = []; for (let i = 0; i <= 8; i++) pts.push([0, .10 - i * .003, .04 - i * .046, i === 0 ? .018 : .0135 * (1 + .18 * (i % 2)) * (1 - i * .035)]); c.tube(pts, { bones: ['t0', 't1', 't2'], at: [0, 3, 6], parent: 'root', seg: 2, cols: ['#2f6f78', '#c9a23a', '#2f6f78', '#c9a23a', '#2f6f78', '#c9a23a', '#2f6f78', '#c9a23a', '#1d3f48'] });
    c.bone('WfL', 'chest', [.015, .125, .09], true); c.bone('WhL', 'chest', [.015, .122, .055], true); const w = (b, z, L, W, sw) => c.fin([[.015, .124, z], [.012 + L * .35, .127, z + .010 + sw * .35], [.015 + L * .75, .127, z + sw * .75], [.015 + L, .126, z + sw]], [[.015, .124, z - .02], [.012 + L * .35, .125, z - W + sw * .35], [.015 + L * .75, .125, z - W * .85 + sw * .75], [.013 + L, .126, z + sw - .012]], { bone: b, m: true, nu: 14, nv: 3, rays: 30, col: '#8a7a4a', col2: '#c9b98a', flutter: 0 });
    w('WfL', .095, .34, .062, .035); w('WhL', .058, .32, .080, -.045);
    for (let i = 0; i < 3; i++) c.spike([.014, .085, .10 - i * .022], [.055, .035, .125 - i * .05], .0028, { bone: 'chest', m: true, col: '#1e2a22', bend: [.02, .012, 0], seg: 4, rs: 4 });
    c.back = ['t0', 't1', 't2'];
  },
  glsl: `if(mid==2.){ float u=vEx.x*.5+.5, v=vEx.y*.5+.5; float a=abs(fract(u*26.)-.5)*2., b=abs(fract(v*5.+.2*sin(u*20.))-.5)*2.; float net=max(smoothstep(.80,.95,a),smoothstep(.80,.95,b)); net=max(net,smoothstep(.10,.03,v)); float tint=smoothstep(.86,.90,u)*step(u,.97); if(net<.5&&tint<.5&&fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9,78.2)))*43758.5)>.34) discard; base=mix(vec3(.55,.42,.20),vec3(.045,.03,.012),net); base=mix(base,vec3(.25,.05,.01),tint); gTr=.9; rgh=.18; gAlb=base; }`,
  animate(c, dt, s) { const B = s.B, rest = c.rest || 0, a = lerp(.75, .03, rest), f = s.t * lerp(46, 8, rest); for (const [n, sd, o] of [['WfL', 1, 0], ['WfR', -1, 0], ['WhL', 1, 1.6], ['WhR', -1, 1.6]]) rz(B[n], sd * (Math.sin(f + o) * a + .06 - rest * .12)); rx(B.t0, .06 * Math.sin(s.t * 3)); }
};
export default eryops;
