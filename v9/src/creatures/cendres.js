// Le petit peuple d'après l'impact : scarabée, larve, phalène, serpent, rapace + ossements du T. rex (crâne, mandibule, vertèbre).
const cl = x => x < 0 ? 0 : x > 1 ? 1 : x, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export const scarabee = {
  id: 'scarabee', file: 'cendres', skin: 'chitin', col: '#27342f', rough: .24, res: 60, k: .03, bump: .35, rim: 1.4,
  anim: { stride: 1.5, bob: .05, lift: .35, crouch: .02, jawOpen: 0, noBreath: true, lookK: .2 },
  build(c) {
    c.bone('root', null, [0, .24, 0]); c.bone('head', 'root', [0, .22, .34]);
    c.ell([0, .285, -.13], [.255, .185, .385], { bone: 'root', k: .02 }); c.ell([0, .20, -.10], [.22, .10, .36], { bone: 'root', k: .03, col: '#17130f' });
    c.ell([0, .265, .245], [.205, .145, .135], { bone: 'root', k: .015 }); c.ell([0, .205, .395], [.115, .075, .085], { bone: 'head', k: .015 });
    c.tube([[0, .455, .12, .020], [0, .478, -.13, .020], [0, .35, -.47, .020]], { sub: true, k: .012, bone: 'root', seg: 4, col: '#0c100e' });
    c.eye([.092, .222, .420], .026, { bone: 'head', iris: '#0a0806', look: [1, .3, .4] });
    c.spike([.05, .21, .46], [.22, .30, .66], .010, { bone: 'head', m: true, col: '#2b1c12', bend: [.04, .05, 0], prof: t => t > .8 ? 1.7 : .8 });
    c.spike([.045, .175, .46], [.02, .16, .55], .018, { bone: 'head', m: true, col: '#1a110b', bend: [.03, 0, 0] });
    [['A', .24, .42, .16, .26], ['B', .05, .50, .0, -.02], ['C', -.16, .46, -.26, -.40]].forEach(([n, z, x, kz, fz], i) => c.leg({ name: n, idx: i, front: !i, parent: 'root', type: 'point', pts: [[.15, .17, z, .036], [x * .72, .27, (z + kz) / 2 + (fz - z) * .3, .026], [x, .012, fz, .010]], gk: .02, k: .01, seg: 2, col: '#1b1712' }));
  },
  glsl: `if(mid==0.){ float lg=step(.27,abs(P.x))+step(P.y,.13); base=mix(vec3(.010,.052,.040),vec3(.012,.009,.007),clamp(lg,0.,1.)); if(P.z<.09&&P.y>.2){ float g=abs(fract(P.x*15.+.5)-.5)*2.; base*=.35+1.0*smoothstep(0.,.55,g); base*=smoothstep(.002,.012,abs(P.x)); } }`,
  glslLight: `if(mid==0.&&vRest.y>.13&&abs(vRest.x)<.28){ float f=pow(1.-saturate(dot(normalize(vViewPosition),normal)),1.4); reflectedLight.indirectSpecular+=mix(vec3(.02,.30,.20),vec3(.35,.10,.45),f)*f*.55*ao*(uHorizon+uSunCol*.2); }`
};

export const larve = {
  id: 'larve', file: 'cendres', skin: 'smooth', col: '#f0dcb4', rough: .38, res: 58, k: .05, bump: .5, rim: 1.1,
  anim: { wave: { amp: .30, freq: 1.1, lag: 1.1, headAmp: .5, axis: 'x', ground: .9 }, noBreath: true },
  displace: (x, y, z) => z < .40 ? .020 * Math.abs(Math.sin(z * 19)) - .012 : 0,
  build(c) {
    c.bone('root', null, [0, .15, .08]); c.tube([[0, .15, .02, .148], [0, .15, .22, .135], [0, .145, .38, .10]], { bones: ['chest'], parent: 'root', seg: 3 });
    c.bone('head', 'chest', [0, .14, .38]); c.ell([0, .135, .445], [.078, .074, .066], { bone: 'head', k: .012, col: '#8a4a1e', rough: .2 }); c.spike([.03, .10, .49], [.008, .085, .54], .016, { bone: 'head', m: true, col: '#2a140a', bend: [.02, 0, 0] });
    c.tube([[0, .15, .06, .148], [0, .16, -.14, .158], [0, .155, -.34, .150], [0, .13, -.50, .085]], { bones: ['t0', 't1', 't2'], parent: 'root', seg: 3, cols: ['#f0dcb4', '#ecd2a2', '#dcbb86', '#b9966a'] });
    for (let i = 0; i < 3; i++) c.spike([.075, .07, .34 - i * .09], [.12, .005, .36 - i * .09], .016, { bone: 'chest', m: true, col: '#b06a30' });
    c.front = ['chest', 'head']; c.back = ['t0', 't1', 't2'];
  },
  glsl: `if(mid==0.){ gTr=.45; base*=1.12; }`
};

/** phalène : ailes sur os wL_0 ; c.vol = 0 posée … 1 en vol */
export const phalene = {
  id: 'phalene', file: 'cendres', skin: 'fur', col: '#b98a5c', rough: .8, res: 56, k: .03, fur: { len: .035, density: 240, droop: .4 }, anim: { noBreath: true, stride: 1.2 },
  build(c) {
    c.bone('root', null, [0, .17, 0]); c.tube([[0, .18, .16, .085], [0, .17, .0, .075], [0, .15, -.18, .058], [0, .13, -.36, .018]], { bone: 'root', seg: 3 }); c.bone('head', 'root', [0, .18, .2]); c.ell([0, .18, .245], [.062, .056, .055], { bone: 'head', k: .02, fur: .3 });
    c.eye([.048, .185, .262], .026, { bone: 'head', iris: '#1a0f08', look: [1, .2, .5] }); c.spike([.02, .22, .28], [.16, .34, .46], .010, { bone: 'head', m: true, col: '#d9b98c', bend: [.02, .06, 0], prof: t => 1 - t * .6 });
    c.bone('wL_0', 'root', [.05, .21, .08], true); c.bone('vL_0', 'root', [.05, .20, -.04], true);
    c.fin([[.04, .215, .14], [.045, .21, .06], [.05, .20, -.02]], [[.50, .25, .36], [.68, .245, .20], [.62, .23, .0], [.40, .21, -.16]], { bone: 'wL_0', m: true, col: '#e8c795', col2: '#9a5a2c', rays: 9, flutter: .05, nu: 10, nv: 5, bulge: [0, .03, 0] });
    c.fin([[.045, .205, .0], [.05, .20, -.08], [.05, .19, -.14]], [[.46, .22, -.02], [.50, .21, -.20], [.38, .195, -.38], [.16, .18, -.40]], { bone: 'vL_0', m: true, col: '#f0d9b0', col2: '#c98a48', rays: 8, flutter: .05, nu: 9, nv: 5 });
    [['A', .12], ['B', .03], ['C', -.06]].forEach(([n, z], i) => c.leg({ name: n, idx: i, parent: 'root', type: 'point', pts: [[.04, .13, z, .014], [.14, .14, z * 1.4, .010], [.19, .005, z * 2, .006]], gk: .01, k: .008, seg: 1, fur: 0, col: '#6b4526' }));
  },
  animate(c, dt, { B, t, rx, ry, rz }) { const v = c.volS = damp(c.volS ?? 0, c.vol ?? 0, 9, dt), f = Math.sin(t * 46) * .95 * v; for (const s of ['L', 'R']) { const q = s === 'L' ? 1 : -1; rz(B[`w${s}_0`], q * (f + .1 * v - .34 * (1 - v) + .05 * Math.sin(t * 2) * (1 - v))); ry(B[`w${s}_0`], q * .62 * (1 - v)); rz(B[`v${s}_0`], q * (f * .85 - .26 * (1 - v))); ry(B[`v${s}_0`], q * .25 * (1 - v)); } rx(B.root, -.35 * v); }
};

const SB = Array.from({ length: 11 }, (_, i) => 's' + i);
export const serpent = {
  id: 'serpent', file: 'cendres', skin: 'scales', scale: 30, col: '#8a6a40', rough: .42, res: 150, k: .04, bump: .7, rim: .8,
  anim: { wave: { amp: .62, freq: 1.25, lag: .80, headAmp: .16, axis: 'y', ground: 1 }, noBreath: true, jawOpen: 1.0, skullOpen: .35, lunge: -.2, lungeZ: .07, roarUp: .3, lookK: .5 },
  fine: { min: [-.4, -.1, 1.0], max: [.4, .6, 2.2], k: 3 },
  preview: { faceD: .16, faceZ: .2 },
  build(c) {
    c.bone('root', null, [0, .19, .2]);
    c.tube([[0, .19, .15, .195, 1.02], [0, .185, .65, .165, 1.05], [0, .18, 1.10, .125, 1.08], [0, .19, 1.48, .115, 1.12]], { bones: ['n0', 'n1', 'n2'], parent: 'root', seg: 3 });
    c.bone('head', 'n2', [0, .20, 1.45]); c.tube([[0, .205, 1.46, .125, 1.15], [0, .215, 1.62, .150, 1.22], [0, .205, 1.80, .115, 1.22], [0, .185, 1.95, .070, 1.3]], { bone: 'head', g: 'skull', gk: .06, seg: 3, det: .6 }); c.ell([.085, .275, 1.72], [.045, .035, .10], { bone: 'head', m: true, g: 'skull', k: .04 });
    c.bone('jaw', 'head', [0, .13, 1.54]); c.tube([[0, .125, 1.52, .09, 1.45], [0, .105, 1.72, .075, 1.7], [0, .115, 1.93, .038, 1.8]], { bone: 'jaw', g: 'jaw', gk: .04, seg: 3, col: '#cdb68a', det: .5 }); c.ell([0, .142, 1.80], [.15, .010, .24], { sub: true, bone: 'jaw', k: .012, col: '#c46a6a', mat: 'flesh' });
    c.eye([.128, .262, 1.765], .032, { bone: 'head', iris: '#e0a326', pupil: 'slit', look: [1, .2, .45], shine: .05 }); c.spike([.045, .15, 1.90], [.045, .03, 1.86], .012, { bone: 'head', m: true, bend: [0, 0, .03] });
    c.bone('lg', 'head', [0, .145, 1.92]); c.spike([0, .145, 1.90], [.035, .150, 2.22], .012, { bone: 'lg', m: true, col: '#3a1a20', mat: 'flesh', prof: () => .7, bend: [-.012, 0, 0] });
    const p = [[0, .19, .25, .195, 1.02]]; for (let i = 0; i < 11; i++) { const u = (i + 1) / 11; p.push([0, .19 - .14 * u ** 3, .25 - 6.4 * u, i === 10 ? .012 : .205 * (1 - .15 * u - .72 * u ** 4), 1.02]); } c.tube(p, { bones: SB, parent: 'root', seg: 3 });
    c.front = ['n0', 'n1']; c.back = SB; c.neck = ['n1', 'n2', 'head'];
  },
  paint(p, n, c, w) { if (w.mat) return c; return mix(c, [.86, .78, .58], cl((-n[1] - .15) * 1.8) * .85); },
  glsl: `if(mid==0.){ float a=fract(P.z*8.5)-.5, d=abs(P.x)*8.5; float s=smoothstep(.40,.30,length(vec2(a*1.35,d*.62))+(texture(uN3,P*5.).r-.5)*.25); base=mix(base,base*vec3(.20,.17,.15),s*smoothstep(-.1,.3,vRestN.y)); base=mix(base,base*1.5,smoothstep(.06,.02,abs(length(vec2(a*1.35,d*.62))-.36))*smoothstep(-.1,.3,vRestN.y)); }`,
  animate(c, dt, st) { const { B, t, rx, ry, act } = st, m = c._m ??= { a: 0 }, bi = act('bite'), ro = act('roar'); m.a = damp(m.a, st.look || ro >= 0 ? 1 : 0, 5, dt); const k = m.a * (bi >= 0 ? 1 - Math.sin(Math.min(1, bi * 1.6) * 3.14) : 1);
    rx(B.n0, -.34 * k); rx(B.n1, -.42 * k); rx(B.n2, .30 * k); rx(B.head, .44 * k); ry(B.n1, .10 * Math.sin(t * 3) * k); B.lg.scale.z = Math.max(.02, Math.sin(t * 1.9) > .45 ? .5 + .5 * Math.sin(t * 34) : 0);
    if (st.ground && st.mode === 'ground') { const s = c.obj.scale.x, w0 = c._w0 ??= c.obj.position.clone(), w1 = c._w1 ??= w0.clone(); c.obj.updateMatrixWorld(true); for (let i = 0; i < SB.length - 1; i++) { const b = B[SB[i]], e = B[SB[i + 1]]; b.getWorldPosition(w0); e.getWorldPosition(w1); const L = Math.hypot(w1.x - w0.x, w1.z - w0.z) + 1e-3, dy = st.ground(w1.x, w1.z) + (.19 - .14 * ((i + 1) / 11) ** 3) * s - w1.y; rx(b, Math.max(-.5, Math.min(.5, dy / L))); b.updateMatrixWorld(true); } } }
};

/** scolopendre : la chasseuse des litières ; ondule, 11 anneaux, une paire de pattes par anneau */
const KB = Array.from({ length: 11 }, (_, i) => 'a' + i);
export const scolo = {
  id: 'scolo', file: 'cendres', skin: 'chitin', col: '#5a2c18', rough: .34, res: 84, k: .012, bump: .4, rim: .9,
  anim: { wave: { amp: .34, freq: 2.6, lag: .72, headAmp: .25, axis: 'y', ground: 1 }, noBreath: true, jawOpen: 0, lookK: .3 }, preview: { faceD: .2, faceZ: .1 },
  build(c) {
    c.bone('root', null, [0, .10, .70]); c.bone('head', 'root', [0, .10, .72]); c.ell([0, .105, .80], [.080, .040, .10], { bone: 'head', k: .02, col: '#8a4522' }); c.ell([0, .10, .69], [.070, .034, .09], { bone: 'head', k: .02, col: '#7a3a1c' });
    c.spike([.03, .11, .86], [.20, .16, 1.28], .009, { bone: 'head', m: true, col: '#a86a34', bend: [.05, .07, 0], prof: t => 1 - .7 * t }); c.spike([.06, .085, .83], [.012, .07, .945], .024, { bone: 'head', m: true, col: '#3a140a', bend: [.045, 0, .02] }); c.eye([.066, .125, .845], .012, { bone: 'head', iris: '#100806', look: [1, .3, .4] });
    KB.forEach((b, i) => { const z = .66 - i * .135, w = .092 * (1 - .035 * Math.max(0, i - 6)); c.bone(b, i ? KB[i - 1] : 'root', [0, .10, z]); c.ell([0, .10, z - .065], [w, .040, .098], { bone: b, k: .012, col: i % 2 ? '#4a2414' : '#63321c' }); const d = -.06 - i * .012, l = i === 10 ? 0 : 1; if (l) { c.spike([w * .85, .095, z - .06], [w + .10, .115, z - .06 + d * .3], .011, { bone: b, m: true, col: '#b3793a', prof: () => .8, bend: [0, .03, 0] }); c.spike([w + .10, .115, z - .06 + d * .3], [w + .185, .004, z - .06 + d], .0095, { bone: b, m: true, col: '#c08a48', col2: '#4a2410' }); } else c.spike([.04, .10, z - .12], [.10, .05, z - .42], .018, { bone: b, m: true, col: '#9a5528', col2: '#4a2010', bend: [.05, .03, 0] }); });
    c.front = ['head']; c.back = KB;
  }
};

/** lézard des décombres : rescapé de l'impact, file ventre à terre */
export const lezard = {
  id: 'lezard', file: 'cendres', skin: 'scales', scale: 46, col: '#7a7452', rough: .5, res: 84, k: .035, bump: .8, rim: .7,
  anim: { wave: { amp: .30, freq: 2.0, lag: .7, headAmp: .3, axis: 'y', ground: .8 }, stride: 1.9, bob: .02, lift: .3, crouch: .02, jawOpen: .5, lunge: .1, lookK: .7, dieRoll: 2.6, dieSink: .1 },
  fine: { min: [-.16, .04, .56], max: [.16, .34, 1.02], k: 2 }, preview: { faceD: .2, faceZ: .1 },
  build(c) {
    c.bone('root', null, [0, .17, .0]);
    c.tube([[0, .165, -.10, .095, 1.15], [0, .165, .14, .125, 1.2], [0, .172, .36, .105, 1.15], [0, .180, .50, .078, 1.1]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 3 });
    c.tube([[0, .180, .48, .078, 1.1], [0, .195, .62, .070, 1.1]], { bones: ['neck1'], parent: 'chest', seg: 2 }); c.bone('head', 'neck1', [0, .195, .60]);
    c.tube([[0, .200, .62, .074, 1.15], [0, .205, .73, .072, 1.1], [0, .188, .84, .045, 1.1], [0, .175, .92, .022, 1.2]], { bone: 'head', g: 'sk', gk: .03, seg: 3, det: 1.2 }); c.ell([.045, .245, .745], [.026, .018, .045], { bone: 'head', m: true, g: 'sk', k: .02 });
    c.bone('jaw', 'head', [0, .165, .64]); c.tube([[0, .155, .64, .046, 1.3], [0, .150, .77, .036, 1.35], [0, .152, .90, .016, 1.4]], { bone: 'jaw', g: 'jaw', gk: .02, seg: 3, col: '#d9cf9c' }); c.ell([0, .168, .87], [.09, .006, .13], { sub: true, k: .006, bone: 'jaw', col: '#5a2a26', det: .2 });
    c.eye([.066, .218, .762], .019, { bone: 'head', iris: '#e0a63a', look: [.95, .2, .3], shine: .04 });
    c.tube([[0, .165, -.08, .092, 1.1], [0, .150, -.34, .058, 1], [0, .115, -.64, .038, 1], [0, .075, -.98, .023, 1], [0, .045, -1.35, .007, 1]], { bones: ['t0', 't1', 't2', 't3'], parent: 'root', seg: 3 });
    const f = { n: 5, len: .11, r: .009, spread: 1.7, lens: [.6, .85, 1, 1.05, .8], claw: .022, clawR: .005 };
    c.leg({ name: 'F', front: true, type: 'planti', parent: 'chest', pts: [[.09, .165, .36, .042], [.235, .165, .30, .028], [.255, .022, .38, .016], [.275, .012, .43, .012]], gk: .04, k: .02, toes: f });
    c.leg({ name: 'H', type: 'planti', parent: 'root', pts: [[.08, .155, -.06, .055], [.250, .170, .04, .036], [.270, .024, -.08, .018], [.300, .012, .00, .013]], gk: .05, k: .02, toes: { ...f, len: .15 } });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2', 't3']; c.neck = ['neck1', 'head'];
  },
  paint(p, n, c, w) { if (w.mat || c[0] < .37) return c; return mix(c, [.88, .84, .62], cl((-n[1] - .1) * 1.6) * .85); },
  glsl: `if(mid==0.){ vec3 q=vRest*uExt; float n=texture(uN3,P*5.).r-.5, up=smoothstep(-.2,.35,vRestN.y); float b=smoothstep(.25,.6,sin(q.z*30.+abs(q.x)*22.+n*6.)); base=mix(base,vec3(.035,.032,.022),b*up*.8); base=mix(base,vec3(.68,.62,.30),smoothstep(.018,.008,abs(abs(q.x)-.075+n*.02))*up*.85); base=mix(base,base*vec3(.5,.95,1.25),smoothstep(-.3,-.9,q.z)*.6); }`
};

/** rapace : c.pique 0..1 (ailes repliées, serres en avant), c.bat 0..1 (battements) */
export const rapace = {
  id: 'rapace', file: 'cendres', skin: 'feather', col: '#5a4636', rough: .7, res: 96, k: .04, bump: .9, rim: .8,
  anim: { noBreath: true, jawOpen: .45, tuck: .4 }, fine: { min: [-.14, -.05, .32], max: [.14, .3, .72], k: 2.4 }, preview: { mode: 'air', faceD: .3, faceZ: .1 },
  build(c) {
    c.bone('root', null, [0, 0, 0]); c.tube([[0, .0, -.34, .055, 1.3], [0, .0, -.14, .125, 1.05], [0, -.01, .10, .150, 1], [0, .015, .28, .105, .98], [0, .045, .40, .075, 1]], { bones: ['body', 'chest'], at: [0, 2], parent: 'root', seg: 4 });
    c.bone('head', 'chest', [0, .05, .40]); c.ell([0, .075, .465], [.072, .070, .088], { bone: 'head', k: .04, col: '#c9b99a' }); c.ell([.040, .108, .505], [.026, .012, .045], { bone: 'head', m: true, k: .012, col: '#6b5643', rot: [.15, .3, 0] });
    c.ell([0, .066, .555], [.026, .028, .038], { bone: 'head', k: .02, col: '#d9a93a', mat: 'flesh' }); c.spike([0, .072, .565], [0, .018, .655], .030, { bone: 'head', bend: [0, .034, .018], col: '#2c2622', rough: .25 }); c.bone('jaw', 'head', [0, .045, .52]); c.spike([0, .046, .53], [0, .028, .618], .020, { bone: 'jaw', col: '#2c2622', bend: [0, .004, 0] });
    c.eye([.058, .086, .508], .017, { bone: 'head', iris: '#f0b020', look: [.85, 0, .55], shine: .06 });
    // aile : bras + rémiges
    c.bone('wL_0', 'chest', [.10, .045, .17], true); c.bone('wL_1', 'wL_0', [.42, .075, .23], true); c.bone('wL_2', 'wL_1', [.80, .070, .15], true);
    c.tube([[.07, .035, .16, .050, .7], [.42, .072, .222, .022, .8], [.80, .068, .155, .012, .8]], { bones: ['wL_0', 'wL_1'], parent: 'chest', m: true, seg: 3, k: .03 });
    const W = { bones: ['wL_0', 'wL_1', 'wL_2'], m: true, nu: 26, nv: 5, rays: 22, ragged: true, flutter: .06, mat: 'fin' };
    c.fin([[.06, .04, .19], [.42, .078, .24], [.80, .072, .17]], [[.08, .015, -.22], [.44, .030, -.24], [.86, .035, -.22]], { ...W, col: '#6d5642', col2: '#3a2d24', bulge: [0, .03, 0] });
    c.fin([[.06, .052, .19], [.42, .092, .245], [.80, .084, .175]], [[.08, .042, .0], [.44, .070, .02], [.84, .066, -.02]], { ...W, col: '#7f6750', col2: '#5a4636', rays: 30 });
    for (let i = 0; i < 8; i++) { const u = i / 7, a = -1.35 + u * 1.55, L = .46 + .16 * Math.sin(u * 2.6), b = [.80 + u * .16, .070, .10 + u * .03], d = [Math.cos(a), 0, Math.sin(a)], s = [-d[2], 0, d[0]], P = (l, w) => [b[0] + d[0] * L * l + s[0] * w, b[1] + l * l * .05, b[2] + d[2] * L * l + s[2] * w]; c.fin([P(0, -.03), P(.5, -.046), P(.86, -.034), P(1, -.006)], [P(0, .03), P(.5, .046), P(.86, .034), P(1, .006)], { bone: 'wL_2', m: true, nu: 8, nv: 2, rays: 5, col: '#4a3a2e', col2: '#2b211b', flutter: .1 }); }
    // queue en éventail
    c.bone('q', 'body', [0, 0, -.30]); for (let i = -3; i <= 3; i++) { const a = i * .17, L = .44 - Math.abs(i) * .015, P = (l, w) => [Math.sin(a) * L * l + Math.cos(a) * w, .004 * Math.abs(i) - .01, -.28 - Math.cos(a) * L * l + Math.sin(a) * w]; c.fin([P(0, -.02), P(.6, -.048), P(.95, -.042), P(1, -.01)], [P(0, .02), P(.6, .048), P(.95, .042), P(1, .01)], { bone: 'q', nu: 8, nv: 2, rays: 5, col: '#6d5642', col2: '#33281f', flutter: .08 }); }
    c.leg({ name: 'H', parent: 'body', pts: [[.06, -.07, -.04, .060], [.07, -.18, .02, .036], [.07, -.29, -.05, .014], [.07, -.315, .0, .012]], gk: .04, k: .02, col: '#6d5642', cols: ['#5a4636', '#7a634c', '#d9a93a', '#d9a93a'], toes: { n: 3, len: .10, r: .012, spread: 1.4, claw: .055, clawR: .011, col: '#d9a93a', y: -.32 } });
    c.front = ['chest']; c.back = []; c.neck = ['head'];
  },
  paint(p, n, c, w) { if (w.mat || Math.abs(p[0]) > .2) return c; const s = .5 + .5 * Math.sin(p[2] * 120 + Math.sin(p[0] * 90) * 1.5); return mix(c, [.80, .70, .54], cl(-n[1] * 1.4) * (.45 + .45 * s)); },
  animate(c, dt, { B, t, rx, ry, rz }) { const d = c.piqS = damp(c.piqS ?? 0, c.pique ?? 0, 6, dt), f = c.batS = damp(c.batS ?? 0, c.bat ?? .15, 5, dt), ph = t * 8.5, w = Math.sin(ph) * f; for (const s of ['L', 'R']) { const q = s === 'L' ? 1 : -1; rz(B[`w${s}_0`], q * (w * .75 + .14 + d * .55)); ry(B[`w${s}_0`], q * d * .55); rz(B[`w${s}_1`], q * (Math.sin(ph - .8) * f * .5 - .10 - d * .25)); ry(B[`w${s}_1`], -q * d * .75); rz(B[`w${s}_2`], q * (Math.sin(ph - 1.5) * f * .55 + .10)); ry(B[`w${s}_2`], q * d * .9); rx(B[`H${s}_0`], -1.9 * d); rx(B[`H${s}_1`], 1.0 * d); } rx(B.root, .55 * d); rx(B.head, -.4 * d); rx(B.q, -.35 * d); B.root.position.y -= w * .04; }
};

/* ——— Ossements (1 unité = 10 cm). Sculptés comme des bêtes, puis habillés de cendre par le décor. */
const os = { file: 'cendres', skin: 'smooth', col: '#cfc2a6', rough: .8, fur: undefined };
export const crane = { ...os, id: 'crane', res: 104, k: .5, build(c) {
  c.bone('root', null, [0, 0, 0]); const B = { bone: 'root' };
  c.tube([[0, 3.7, -5.9, 2.5, 1.05], [0, 3.9, -3.2, 2.9, .92], [0, 3.35, .4, 2.5, .72], [0, 2.95, 4.0, 2.05, .72], [0, 2.75, 5.9, 1.72, .80], [0, 2.35, 6.7, 1.0, 1.15]], { ...B, seg: 4 });
  c.ell([1.75, 6.0, -1.1], [.62, .55, 1.1], { ...B, m: true, k: .7, rot: [.2, .2, 0] }); c.ell([2.15, 5.3, -3.5], [.6, .6, .9], { ...B, m: true, k: .6 }); for (let i = 0; i < 5; i++) c.ell([.35 * (i % 2 ? 1 : -1), 5.45 - i * .33, .6 + i * 1.05], [.45, .4, .6], { ...B, k: .4 });
  c.tube([[2.35, 3.2, -5.3, .75], [2.45, 1.4, -5.6, .55], [2.35, .3, -5.4, .65]], { ...B, m: true, seg: 2 }); c.tube([[2.3, 1.9, -5.0, .42], [2.35, 1.6, -3.0, .40], [1.9, 1.75, -.8, .5]], { ...B, m: true, seg: 2 });
  c.tube([[0, 2.9, -6.2, 1.95, 1.05], [0, 2.9, -3.2, 2.3, .95], [0, 2.4, .4, 2.05, .70], [0, 2.0, 4.0, 1.5, .72], [0, 1.9, 5.9, 1.1, .85]], { ...B, sub: true, seg: 4, k: .3 }); c.ell([0, -8.9, 0], [14, 10.3, 18], { ...B, sub: true, k: .12 });
  const H = (p, r, rot) => c.ell(p, r, { ...B, sub: true, m: true, k: .28, rot: rot || [0, 0, 0] }); H([2.7, 4.75, -2.3], [1.7, 1.05, .82], [.25, 0, 0]); H([2.7, 3.45, -1.85], [1.7, .8, .42], [.3, 0, 0]); H([2.0, 3.35, .95], [1.5, 1.0, 1.45], [-.25, 0, 0]); H([1.6, 2.75, 3.25], [1.2, .42, .5]); H([1.45, 3.55, 5.25], [1.25, .62, 1.05], [-.25, 0, 0]); H([2.7, 3.7, -4.75], [1.7, 1.25, .72], [-.15, 0, 0]); H([1.15, 6.6, -4.9], [.85, 1.6, 1.1]); c.ell([0, 4.4, -9.0], [2.0, 1.9, 1.5], { ...B, sub: true, k: .5 });
  c.teeth([[1.62, 1.75, -.9], [1.55, 1.65, 1.4], [1.32, 1.6, 3.8], [.95, 1.55, 5.6], [.28, 1.55, 6.9]], { bone: 'root', n: 11, len: 1.8, r: .36, dir: [0, -1, -.22], bend: [0, 0, .14], col: '#e2d2ac', prof: t => (.55 + .75 * Math.sin(Math.PI * (.18 + .62 * t))) * (.62 + .55 * Math.abs(Math.sin(t * 41))) });
} };
export const mandibule = { ...os, id: 'mandibule', res: 84, k: .35, build(c) {
  c.bone('root', null, [0, 0, 0]); c.tube([[2.45, .5, -5.7, .55, .55], [2.42, .95, -3.6, 1.15, .36], [1.95, .75, -.4, .95, .40], [1.42, .65, 3.2, .78, .48], [.62, .72, 5.9, .70, .6], [.12, .80, 6.5, .55, .8]], { bone: 'root', m: true, seg: 4 }); c.ell([2.5, .95, -3.3], [1.2, .42, .8], { bone: 'root', sub: true, m: true, k: .2 });
  c.teeth([[1.95, 1.45, -.4], [1.68, 1.3, 1.6], [1.38, 1.25, 3.4], [.95, 1.28, 5.0], [.45, 1.3, 6.2]], { bone: 'root', n: 12, len: 1.35, r: .28, dir: [0, 1, -.16], bend: [0, 0, .12], col: '#e2d2ac' });
} };
export const vertebre = { ...os, id: 'vertebre', res: 40, k: .25, build(c) {
  c.bone('root', null, [0, 0, 0]); c.tube([[0, 0, -.95, .95], [0, 0, 0, .72], [0, 0, .95, .95]], { bone: 'root', seg: 3 }); c.tube([[0, .8, -.1, .55, .7], [0, 2.0, -.35, .62, .34], [0, 3.2, -.6, .72, .30]], { bone: 'root', seg: 3 }); c.tube([[.3, .9, -.1, .42], [1.3, 1.25, -.25, .30], [2.1, 1.35, -.4, .26]], { bone: 'root', m: true, seg: 2 }); c.ell([.45, 1.0, .7], [.28, .22, .5], { bone: 'root', m: true });
} };
