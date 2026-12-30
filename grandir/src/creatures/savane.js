// Bêtes de la lisière, Toros-Menalla (Tchad, −7 Ma) : Machairodus kabir (félin à dents de sabre de 350 kg) et une petite antilope proche de Tchadotragus.
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** dressé contre un tronc (c.dresse 0..1, le corps est déjà basculé par l'étape) : pattes avant tendues vers le haut, griffes qui raclent (c.racle 0..1), arrière en appui */
const debout = (c, B, rx, t) => { const k = smooth(0, 1, c.dresse), g = c.racle ?? 0; for (const L of c.legs) { const ph = Math.sin(t * 8.5 + (L.side > 0 ? 0 : Math.PI)); L.b.forEach((b, i) => { const q = b.quaternion.clone(); b.quaternion.identity(); rx(b, (L.front ? [-1.42 + ph * .34 * g, .10 - Math.max(0, ph) * .5 * g, -.10, .25] : [.62, .15, -.25, .1])[i] ?? 0); b.quaternion.slerp(q, 1 - k); }); } rx(B.neck1, -.25 * k); rx(B.head, -.20 * k); };
/** Longueur nez-croupe ≈ 2 unités. c.stalk (0..1) = tapi dans l'herbe. */
export const machairodus = {
  id: 'machairodus', file: 'savane', skin: 'fur', col: '#8b7250', rough: .74, res: 66, k: .09, bump: .6, rim: .7,
  fur: { len: .028, density: 310, droop: .82 },
  anim: { stride: 1.7, bob: .05, lift: .18, crouch: .05, jawOpen: 1.0, skullOpen: .06, lunge: .35, lungeZ: .08, roarUp: .30, tailSway: .16, legSway: .06, lookK: .8, gallop: true, dieRoll: 1.4, dieSink: .42 },
  fine: { min: [-.21, .70, .80], max: [.21, 1.25, 1.40], k: 3.3 }, preview: { faceD: .34, faceZ: .12 },
  comb: (p, n) => p[1] < .55 && Math.abs(p[0]) > .06 ? [0, -1, -.2] : [0, -.28, -1],
  build(c) {
    c.bone('root', null, [0, .80, -.52]);
    c.tube([[0, .815, -.60, .165, .82], [0, .825, -.30, .152, .82], [0, .815, .02, .176, .82], [0, .84, .30, .212, .78], [0, .88, .52, .185, .82]], { bones: ['spine', 'chest'], at: [0, 2], parent: 'root', seg: 4 });
    c.ell([0, .985, .30], [.075, .085, .20], { bone: 'chest', k: .12 }); c.ell([.12, .86, .34], [.085, .20, .15], { bone: 'chest', m: true, k: .09, rot: [-.3, 0, 0] }); // garrot, omoplates
    c.tube([[0, .90, .48, .168, .84], [0, .965, .68, .132, .90], [0, 1.0, .86, .112, 1]], { bones: ['neck1', 'neck2'], at: [0, 1], parent: 'chest', seg: 3 });
    c.bone('head', 'neck2', [0, 1.015, 0.8696]);
    c.ell([0, 1.0402, 0.983], [0.1411, 0.126, 0.1638], { bone: 'head', k: .05, fur: .5 }); c.ell([0, 1.0717, 1.0271], [0.0882, 0.0781, 0.126], { bone: 'head', k: .05, fur: .4 });
    c.tube([[0, 1.0276, 1.0838, .090, 1.0], [0, 1.0087, 1.2098, .078, 1.08], [0, 0.9986, 1.2791, .064, 1.14]], { bone: 'head', seg: 3, k: .045, fur: .22, col: '#9c8461' });
    c.ell([0.0454, 0.9800, 1.2539], [0.0454, 0.0420, 0.0567], { bone: 'head', m: true, k: .02, fur: .12, col: '#d2bb94' }); // babines
    c.ell([0.1109, 0.9898, 1.0271], [0.0567, 0.0731, 0.0882], { bone: 'head', m: true, k: .045, fur: .5 }); c.ell([0.0655, 1.0994, 1.1153], [0.0378, 0.0227, 0.0529], { bone: 'head', m: true, k: .022, fur: .2, rot: [.25, .3, 0] }); // joues, arcades
    c.ell([0, 1.0339, 1.3257], [0.0365, 0.0239, 0.0202], { bone: 'head', k: .012, col: '#3a221d', fur: 0, det: .3, rough: .45 }); c.ell([0.0151, 1.0289, 1.3434], [0.0082, 0.0076, 0.0113], { sub: true, m: true, bone: 'head', k: .004, col: '#0f0807', fur: 0 });
    c.ell([0.0756, 1.0667, 1.1493], [0.0252, 0.0164, 0.0252], { sub: true, m: true, bone: 'head', k: .012, col: '#2a1c12', fur: 0 });
    c.eye([0.0687, 1.0635, 1.1292], .0195, { bone: 'head', iris: '#d9a02a', look: [.52, .06, .85], pupil: 'round', shine: .05 });
    c.bone('jaw', 'head', [0, 0.952, 1.0019]);
    c.tube([[0, 0.9268, 1.0208, .070, 1.15], [0, 0.9104, 1.1342, .057, 1.15], [0, 0.9142, 1.2476, .043, 1.2]], { bone: 'jaw', g: 'jaw', gk: .025, seg: 3, k: .03, fur: .22, col: '#c4aa80' });
    for (const [b, y] of [['head', .9505], ['jaw', .9345]]) c.ell([0, y, 1.250], [0.170, 0.0115, 0.240], { sub: true, k: .004, bone: b, col: '#4a1f1b', rough: .6, det: .2, fur: 0 }); /* gueule : le palais suit le crâne, le plancher suit la mâchoire */ c.ell([0, 0.9344, 1.1405], [0.0328, 0.0100, 0.0900], { bone: 'jaw', g: 'langue', gk: .008, col: '#a3524a', mat: 'flesh', fur: 0 });
    c.spike([0.0517, 0.981, 1.2577], [0.0542, 0.7819, 1.2224], .0205, { bone: 'head', m: true, col: '#efe4c8', col2: '#f7f0dc', bend: [.002, .004, .026], flat: .62, seg: 8, prof: t => Math.pow(1 - t, .62) + .02 }); // sabres
    c.teeth([[0.0328, 0.9646, 1.3056], [0, 0.9646, 1.3144]], { bone: 'head', n: 2, len: .022, r: .006 }); c.spike([0.0353, 0.9268, 1.2703], [0.0365, 0.9772, 1.2804], .008, { bone: 'jaw', m: true, col: '#efe4c8' });
    c.fin([[0.0756, 1.1372, 0.9893], [0.1109, 1.1297, 0.9641], [0.1411, 1.0906, 0.9389]], [[0.1008, 1.2229, 0.9641], [0.1323, 1.2229, 0.9427], [0.1613, 1.141, 0.92]], { bone: 'head', m: true, nu: 8, nv: 4, col: '#8a6538', col2: '#2e2016', mat: 'skin', bulge: [.012, .006, -.030], flutter: 0 }); c.ell([0.1159, 1.1498, 0.9515], [0.0378, 0.0554, 0.0202], { bone: 'head', m: true, k: .02, fur: .25, rot: [-.15, .35, -.35], col: '#6d4e2c' });
    c.tube([[0, .84, -.68, .070, 1], [0, .76, -.84, .044, 1], [0, .64, -.96, .034, 1], [0, .55, -1.06, .030, 1], [0, .52, -1.15, .012, 1]], { bones: ['t0', 't1', 't2'], at: [0, 1, 2], parent: 'root', seg: 3, cols: ['#8b7250', '#8b7250', '#7a6242', '#3a2a1c', '#241a13'] });
    const foot = { n: 4, len: .105, r: .027, spread: .85, claw: .026, clawR: .009, clawCol: '#d8ccb0' };
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.135, .80, .36, .120], [.155, .53, .25, .082], [.150, .235, .315, .052], [.150, .055, .345, .044], [.152, .035, .43, .034]], bulge: [1.14, 1.18, 1.02, 1], gk: .14, k: .05, toes: foot });
    c.leg({ name: 'H', parent: 'root', pts: [[.115, .80, -.54, .150, .72], [.150, .52, -.38, .092, .84], [.145, .275, -.66, .044], [.145, .050, -.60, .040], [.147, .033, -.52, .032]], bulge: [1.12, 1.05, 1, 1], gk: .16, k: .05, toes: { ...foot, len: .098 } });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2']; c.neck = ['neck1', 'neck2', 'head'];
  },
  paint(p, n, c, w) { if (w.mat) return c; const v = smooth(.05, -.75, n[1]) * (p[2] < .9 ? 1 : .7) * (p[1] > .35 ? 1 : .35), d = smooth(.75, 1, n[1]) * smooth(.75, .95, p[1]), a = [.83, .74, .60]; return c.map((x, i) => lerp(x, a[i], v * .8) * (1 - d * .28)); },
  glsl: `if(mid==0.){ vec3 q=P*vec3(13.,15.,9.); q+=(texture(uN3,P*3.).rgb-.5)*2.2; float d=texture(uN3,q*.115).g; float haut=smoothstep(-.55,.25,vRestN.y); float t=(1.-smoothstep(.27,.40,d))*haut*smoothstep(.62,.40,P.z); base*=mix(vec3(1.),vec3(.42,.34,.28),t*.75); base*=.8+.45*texture(uN3,P*1.6).r; }`,
  animate(c, dt, s) { // affût : ventre au ras du sol, tête basse et tendue
    if (!c.own) { c.own = true; c.spec = { ...c.spec, anim: { ...c.spec.anim } }; } const k = c.stS = lerp(c.stS ?? 0, clamp(c.stalk ?? 0), 1 - Math.exp(-5 * dt)), A = c.spec.anim, { B, rx, ry, t } = s; A.crouch = lerp(.05, .40, k); A.bob = lerp(.05, .01, k); A.lift = lerp(.18, .10, k);
    rx(B.neck1, k * .50); rx(B.neck2, -k * .12); rx(B.head, -k * .36); rx(B.t0, k * .25 - clamp(s.sp * .12) * .5 * (1 - k)); ry(B.t2, Math.sin(t * 3.1) * .55 * k); const M = Math.max(0, c.actT('bite'), c.actT('roar')); if (c.jaw > .25) rx(B.jaw, 0 * M); if (c.dresse > .01) debout(c, B, rx, t); }
};
/** Petite antilope de lisière, hauteur au garrot ≈ 0.62, longueur ≈ 1. */
export const antilope = {
  id: 'antilope', file: 'savane', skin: 'fur', col: '#86684a', rough: .7, res: 74, k: .05, bump: .5, rim: .6,
  fur: { len: .012, density: 330, droop: .7 },
  anim: { stride: 1.9, bob: .07, lift: .22, crouch: .02, tailSway: .3, lunge: .5, eatDown: 1.5, lookK: .7, gallop: true, dieRoll: 1.45, dieSink: .4 },
  fine: { min: [-.09, .76, .36], max: [.09, 1.02, .66], k: 2.4 }, preview: { faceD: .2, faceZ: .06 },
  build(c) {
    c.bone('root', null, [0, .60, -.26]);
    c.tube([[0, .605, -.31, .098, .80], [0, .59, -.12, .108, .84], [0, .575, .08, .112, .82], [0, .60, .22, .094, .78]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 4 });
    c.tube([[0, .625, .20, .078, .78], [0, .72, .305, .050, .84], [0, .825, .372, .042, .9], [0, .862, .395, .044, .95]], { bones: ['neck1', 'neck2'], at: [0, 1], parent: 'chest', seg: 3 });
    c.bone('head', 'neck2', [0, .865, .39]); c.ell([0, .880, .425], [.043, .044, .058], { bone: 'head', k: .03 }); c.tube([[0, .872, .45, .036, .92], [0, .848, .52, .025, .95], [0, .834, .565, .019, 1.1]], { bone: 'head', seg: 3, k: .02 }); c.ell([0, .841, .580], [.013, .010, .008], { bone: 'head', k: .006, col: '#19120f', mat: 'flesh', fur: 0, rough: .3 });
    c.bone('jaw', 'head', [0, .855, .45]); c.tube([[0, .846, .455, .018, 1.1], [0, .824, .555, .012, 1.2]], { bone: 'jaw', g: 'jaw', gk: .014, k: .01, col: '#d9c3a0' });
    c.eye([.0375, .888, .452], .0125, { bone: 'head', iris: '#1d0f08', look: [.92, .10, .35], pupil: 'bar' });
    c.fin([[.026, .915, .398], [.036, .908, .385], [.042, .893, .375]], [[.088, .985, .372], [.104, .975, .36], [.100, .945, .352]], { bone: 'head', m: true, nu: 6, nv: 6, col: '#8d7050', col2: '#463327', mat: 'skin', bulge: [.02, .01, -.022], flutter: 0 });
    c.spike([.019, .915, .412], [.045, 1.085, .345], .0125, { bone: 'head', m: true, col: '#2b2320', col2: '#15110f', bend: [.018, .0, -.045], seg: 9, prof: t => (1 - t * .85) * (1 + .10 * Math.sin(t * 46) * (1 - t)) });
    c.tube([[0, .655, -.40, .024], [0, .61, -.455, .019], [0, .54, -.475, .012]], { bones: ['t0', 't1'], parent: 'root', seg: 2, cols: ['#86684a', '#e8dcc6', '#2b2019'] });
    const lg = { gk: .055, k: .012, bulge: [1.1, 1, 1, 1], toes: { n: 2, len: .034, r: .0085, spread: .35, y: .009, col: '#1f1815' } };
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.055, .56, .17, .055, .8], [.062, .395, .13, .0245], [.060, .215, .165, .0125], [.060, .045, .165, .0100], [.060, .012, .190, .0115]], ...lg });
    c.leg({ name: 'H', parent: 'root', pts: [[.055, .60, -.29, .082, .66], [.068, .425, -.20, .036, .8], [.064, .265, -.345, .0130], [.064, .045, -.315, .0100], [.064, .012, -.290, .0115]], ...lg });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1']; c.neck = ['neck1', 'neck2', 'head'];
  },
  paint(p, n, c, w) { if (w.mat) return c; const b = smooth(-.05, -.6, n[1]) * smooth(.40, .50, p[1]), cr = smooth(-.34, -.42, p[2]) * smooth(.48, .55, p[1]), a = [.93, .88, .80], ln = smooth(.05, .0, Math.abs(p[1] - .565)) * smooth(.045, .08, Math.abs(p[0])) * (p[1] > .5 && p[2] < .2 ? 1 : 0); const k = Math.max(b, cr * .9); return c.map((x, i) => lerp(x * (1 - ln * .55), a[i], k)); }
};
/** Anancus, proboscidien aux défenses droites : silhouette lointaine au bord du lac. Hauteur ≈ 1. */
export const anancus = {
  id: 'anancus', file: 'savane', skin: 'hide', scale: 13, col: '#7a6c5e', rough: .96, res: 58, k: .09, bump: .32,
  anim: { stride: 1.35, bob: .02, lift: .10, crouch: .0, tailSway: .2, lookK: .3, gallop: false, eatDown: .2 },
  build(c) {
    c.bone('root', null, [0, .70, -.36]);
    c.tube([[0, .66, -.46, .22, .88], [0, .68, -.14, .29, .86], [0, .70, .18, .27, .84], [0, .76, .40, .19, .85]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 4 });
    c.bone('head', 'chest', [0, .84, .44]); c.ell([0, .90, .56], [.135, .17, .15], { bone: 'head', k: .1 }); c.ell([0, 1.0, .54], [.10, .08, .10], { bone: 'head', k: .08 });
    c.tube([[0, .84, .68, .085], [0, .66, .79, .060], [0, .46, .82, .045], [0, .27, .80, .036], [0, .13, .85, .026]], { bones: ['tr0', 'tr1', 'tr2'], at: [0, 1, 2], parent: 'head', seg: 3, k: .04 });
    c.spike([.065, .76, .68], [.10, .60, 1.34], .028, { bone: 'head', m: true, col: '#e8dcc0', bend: [.01, -.05, 0], seg: 7, prof: t => 1 - t * .75 });
    c.fin([[.12, 1.0, .53], [.14, .90, .48], [.12, .78, .49]], [[.25, 1.02, .38], [.33, .86, .32], [.20, .66, .40]], { bone: 'head', m: true, nu: 8, nv: 5, mat: 'skin', col: '#6a5c50', bulge: [.03, 0, .03] }); c.eye([.118, .90, .66], .012, { bone: 'head', iris: '#2a160c', look: [.8, 0, .6] });
    c.tube([[0, .74, -.66, .03], [0, .52, -.72, .018], [0, .34, -.71, .014]], { bones: ['t0', 't1'], parent: 'root', seg: 2 });
    const t = { gk: .12, k: .05, type: 'point' }; c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.145, .60, .27, .125], [.15, .32, .25, .080], [.15, .035, .28, .080]], ...t }); c.leg({ name: 'H', parent: 'root', pts: [[.135, .58, -.42, .150], [.15, .31, -.36, .085], [.15, .035, -.42, .078]], ...t });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1']; c.neck = ['head'];
  },
  animate(c, dt, s) { const { B, rx, ry, t } = s; ['tr0', 'tr1', 'tr2'].forEach((n, i) => { rx(B[n], Math.sin(t * .8 - i * .7) * .13); ry(B[n], Math.sin(t * .6 - i * .5) * .09); }); }
};
export default machairodus;

/** Serengetilagus tchadensis, lagomorphe de Toros-Menalla (décrit en 2007 d'après des dents et des mâchoires : la silhouette suit celle d'un lièvre). Longueur ≈ 1. */
export const lievre = {
  id: 'lievre', file: 'savane', skin: 'fur', col: '#8a6c48', rough: .8, res: 72, k: .05, bump: .5, rim: .7, fur: { len: .022, density: 320, droop: .8 },
  anim: { stride: 2.2, bob: .16, lift: .26, crouch: .08, gallop: true, tailSway: .1, eatDown: .4, lookK: .5, dieRoll: 1.4, dieSink: .3 }, fine: { min: [-.10, .36, .24], max: [.10, .78, .54], k: 2 }, preview: { faceD: .24, faceZ: .06 },
  build(c) { c.bone('root', null, [0, .30, -.20]); c.tube([[0, .265, -.30, .125, .92], [0, .315, -.14, .140, .90], [0, .290, .06, .112, .90], [0, .295, .16, .088, .92]], { bones: ['spine', 'chest'], at: [0, 1], parent: 'root', seg: 4 });
    c.tube([[0, .315, .15, .072, .95], [0, .385, .235, .056, 1]], { bones: ['neck1'], parent: 'chest', seg: 2 }); c.bone('head', 'neck1', [0, .42, .25]); c.ell([0, .440, .315], [.062, .066, .082], { bone: 'head', k: .04, fur: .6 }); c.tube([[0, .432, .355, .050, 1], [0, .412, .420, .034, 1.05]], { bone: 'head', seg: 2, k: .03, fur: .4 }); c.ell([0, .418, .452], [.012, .009, .007], { bone: 'head', k: .006, col: '#5a3a30', fur: 0 });
    c.bone('jaw', 'head', [0, .40, .35]); c.tube([[0, .392, .35, .028, 1.1], [0, .382, .425, .016, 1.2]], { bone: 'jaw', g: 'j', gk: .014, seg: 2, k: .02, fur: .3, col: '#d8c6a4' }); c.eye([.0555, .455, .342], .0165, { bone: 'head', iris: '#4a2a10', look: [.92, .12, .3] });
    c.fin([[.018, .495, .305], [.030, .498, .285], [.046, .480, .272]], [[.044, .640, .200], [.072, .655, .188], [.096, .628, .190]], { bone: 'head', m: true, nu: 7, nv: 8, mat: 'skin', col: '#8a6a4a', col2: '#4a3626', bulge: [.022, .03, -.032], flutter: 0 });
    c.ell([0, .315, -.435], [.030, .045, .032], { bone: 'root', k: .02, fur: 1.4, col: '#f0e6d2' });
    const t = { n: 4, len: .045, r: .0100, spread: .45, col: '#8a6c48' }; c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.052, .25, .12, .048], [.062, .155, .075, .026], [.056, .035, .125, .0155], [.056, .014, .155, .0125]], gk: .05, k: .02, toes: t }); c.leg({ name: 'H', parent: 'root', pts: [[.072, .27, -.21, .098, .72], [.100, .165, -.07, .042], [.080, .036, -.225, .0185], [.080, .015, -.110, .0145]], gk: .06, k: .02, type: 'planti', toes: { ...t, len: .06 } }); c.front = ['chest']; c.back = []; c.neck = ['neck1', 'head']; },
  paint(p, n, c, w) { if (w.mat) return c; const b = smooth(-.1, -.65, n[1]) * smooth(.08, .16, p[1]), g = Math.sin(p[2] * 130 + p[0] * 70) * Math.sin(p[1] * 110) * .06, a = [.90, .85, .74]; return c.map((x, i) => lerp(x * (1 + g), a[i], b * .85)); }
};
