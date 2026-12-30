// Eusthenopteron — poisson à nageoires charnues, −385 Ma. Corps fusiforme, écailles, nageoires lobées.
export default {
  id: 'eusthenopteron', skin: 'fish', scale: 46, axisY: 0, col: '#6d7a5c', rough: .4, res: 110, fine: { min: [-.2, -.2, .56], max: [.2, .2, 1.2], k: 2.7 }, aquatic: true, k: .04, bump: .7, rim: 1.3,
  anim: { wave: { amp: .20, freq: 1.9, lag: .62, headAmp: .22 }, jawOpen: .55, lunge: .12 },
  traits: { muscles: { nom: 'Nageoires géantes', effet: 'Tu nages plus vite' }, machoire: { nom: 'Crocs', effet: 'Tu attrapes de plus loin' }, peau: { nom: 'Cuirasse d’os', effet: 'Une blessure de plus avant de mourir' }, sens: { nom: 'Gros yeux', effet: 'Tu repères tes proies' }, camouflage: { nom: 'Rayures', effet: 'Les chasseurs te voient de moins loin' }, metabo: { nom: 'Ventre large', effet: 'Chaque repas te fait grossir davantage' } },
  variante(m) { const o = {}; if (m.camouflage) o.glsl = this.glsl + `if(mid==0.){ float zz=P.z*2.28; float st=smoothstep(.1,.5,sin(zz*${(26 + 5 * m.camouflage).toFixed(1)}+texture(uN3,P*3.).r*5.)); base*=mix(vec3(1.25,1.2,1.),vec3(.07,.08,.09),st*smoothstep(-.06,.01,P.y)); }`; if (m.muscles) o.anim = { ...this.anim, wave: { ...this.anim.wave, amp: .20 + .03 * m.muscles } }; return o; },
  build(c) {
    const M = c.mut, V_ = M.muscles || 0, D = M.machoire || 0, A = M.peau || 0, Y = M.sens || 0, G = M.metabo || 0, fin0 = c.fin.bind(c), kf = 1 + .30 * V_, kg = 1 + .13 * G;
    if (V_) c.fin = (b, t, o) => { const cx = [0, 1, 2].map(i => b.reduce((s, p) => s + p[i], 0) / b.length); return fin0(b, t.map(p => p.map((x, i) => cx[i] + (x - cx[i]) * kf)), { ...o, rays: (o.rays || 10) + 2 * V_ }); };
    if (G) { const t0 = c.tube.bind(c); c.tube = (P, o) => t0(P.map(p => p[0] === 0 && o.bone !== 'jaw' && o.bones?.[0] !== 'head' ? [p[0], p[1] - .02 * G * (p[2] > -.5 ? 1 : 0), p[2], p[3] * (p[2] > -.6 ? kg : 1), p[4]] : p), o); }
    // crocs plantés dans la lèvre : ceux du haut passent devant la mâchoire, deux défenses basses remontent devant le museau
    if (D) { const cr = { m: true, col: '#d9c79c', col2: '#fbf4e2', rough: .2, seg: 6, rs: 8 }; for (const [z, x, l] of [[1.035, .034, .052], [.985, .051, .078], [.930, .067, .056], [.880, .078, .040]]) { const L = l * (.62 + .30 * D); c.spike([x - .005, -.032, z - .004], [x + .006, -.046 - L, z - .020], .0082 + .0016 * D, { ...cr, bone: 'head', bend: [.007, 0, .010] }); } for (const [z, x, l] of [[1.040, .020, .060], [.955, .050, .036]]) { const L = l * (.62 + .30 * D); c.spike([x, -.078, z], [x + .006, -.060 + L, z + .022], .0076 + .0014 * D, { ...cr, bone: 'jaw', bend: [.004, 0, .010] }); } }
    if (A) for (let i = 0; i < 9 + 2 * A; i++) { const z = .62 - i * (1.2 / (9 + 2 * A)), b = z > .4 ? 'neck' : z > .05 ? 'body' : z > -.3 ? 't0' : 't1', h = (.045 + .022 * A) * (1 - Math.abs(z - .1) * .55); c.spike([0, .125 - Math.max(0, -z) * .06, z], [0, .125 + h - Math.max(0, -z) * .06, z - h * .9], .030 + .006 * A, { bone: b, col: '#c8b98e' }); c.ell([.112 - Math.max(0, -z) * .05, .055, z], [.022, .040, .050], { bone: b, m: true, k: .006, col: '#b3a57c' }); }
    const top = '#4a4a2c', bel = '#f3ead0';
    c.bone('root', null, [0, 0, .15]);
    c.tube([[0, 0, .15, .155, .78], [0, .005, .42, .158, .8], [0, 0, .62, .135, .85]], { bones: ['body', 'neck'], parent: 'root', seg: 4 });
    c.tube([[0, .0, .60, .135, .86], [0, .012, .80, .100, 1.02], [0, .012, .97, .058, 1.30], [0, .002, 1.055, .030, 1.5]], { bones: ['head'], parent: 'neck', seg: 3, det: .10 });
    c.bone('jaw', 'head', [0, -.050, .72]);
    c.tube([[0, -.074, .68, .046, 1.6], [0, -.080, .84, .038, 1.85], [0, -.070, .97, .026, 1.85], [0, -.057, 1.045, .014, 2.0]], { bone: 'jaw', g: 'jaw', gk: .012, k: .02, col: '#a89f74', det: .12, seg: 4 });
    c.tube([[0, 0, .18, .153, .77], [0, 0, -.12, .142, .72], [0, .004, -.42, .112, .66], [0, .01, -.70, .074, .6], [0, .012, -.94, .04, .5], [0, .012, -1.18, .012, .5]], { bones: ['t0', 't1', 't2', 't3', 't4'], at: [0, 1, 2, 3, 4], parent: 'root', seg: 4 });
    c.front = ['body', 'neck']; c.back = ['t0', 't1', 't2', 't3', 't4']; c.neck = ['neck'];
    // gueule + ouïe
    for (const [y, b] of [[-.041, 'head'], [-.051, 'jaw']]) c.ell([0, y, .97], [.125, .0075, .18], { sub: true, k: .005, bone: b, col: '#5b2622', mat: 'flesh' }); // palais (crâne) et plancher (mâchoire)
    { const P = [[.072, -.034, .87], [.058, -.034, .94], [.043, -.031, 1.0], [.012, -.030, 1.062]]; c.teeth(P, { bone: 'head', n: 13, len: .017, r: .0042, col: '#eee3c4' }); c.teeth(P.map(p => [p[0] * .84, p[1] - .023, p[2] - .016]), { bone: 'jaw', n: 12, len: .015, r: .0038, dir: [0, 1, 0], col: '#eee3c4' }); }
    c.ell([.118, -.005, .60], [.018, .105, .022], { sub: true, k: .035, bone: 'neck', m: true, col: '#4a4f3a', rot: [.25, 0, 0] });
    c.eye([.096, .034 + .004 * Y, .84], .021 * (1 + .38 * Y), { bone: 'head', iris: '#c9a24a', look: [1, .15, .25] });
    // nageoires lobées : bras charnu + voile
    const lobe = (name, p, e, b1, b2, t1, t2) => { c.tube([[...p, .044, 1], [...e, .02, 1]], { bones: [name + 'L_0'], parent: b1, g: 'lobe' + name, gk: .06, m: true, seg: 3, axis: [0, 1, 0], col: '#66724f' }); c.fin([p, [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2, (p[2] + e[2]) / 2 - .01], e], t1, { bone: name + 'L_0', m: true, rays: 10, col: '#eda03c', col2: '#a5501f', flutter: .5, ragged: true }); };
    lobe('P', [.10, -.085, .50], [.21, -.15, .38], 'neck', 0, [[.12, -.13, .40], [.24, -.21, .22], [.31, -.19, .27]]);
    lobe('V', [.062, -.10, -.28], [.12, -.16, -.40], 't1', 0, [[.07, -.14, -.40], [.14, -.21, -.52], [.18, -.20, -.48]]);
    c.fin([[0, .115, -.30], [0, .10, -.42], [0, .085, -.52]], [[0, .24, -.46], [0, .23, -.56], [0, .13, -.62]], { rays: 9, col: '#e08a2c', col2: '#8a3f1c', flutter: .35, ragged: true });
    c.fin([[0, .088, -.60], [0, .075, -.70], [0, .06, -.78]], [[0, .23, -.76], [0, .22, -.86], [0, .11, -.90]], { rays: 9, col: '#e08a2c', col2: '#8a3f1c', flutter: .35, ragged: true });
    c.fin([[0, -.08, -.56], [0, -.07, -.68], [0, -.055, -.76]], [[0, -.22, -.74], [0, -.20, -.84], [0, -.10, -.88]], { rays: 9, col: '#eda03c', col2: '#a5501f', flutter: .35, ragged: true });
    c.fin([[0, .045, -.88], [0, .012, -1.05], [0, .012, -1.18]], [[0, .25, -1.17], [0, .15, -1.26], [0, .012, -1.33]], { nu: 24, rays: 13, col: '#e08a2c', col2: '#a34a1e', flutter: .5, ragged: true });
    c.fin([[0, -.03, -.88], [0, .012, -1.05], [0, .012, -1.18]], [[0, -.24, -1.17], [0, -.13, -1.26], [0, .012, -1.33]], { nu: 24, rays: 13, col: '#eda03c', col2: '#b0561f', flutter: .5, ragged: true });
    this.paint = (p, n, col) => { const k = Math.max(0, Math.min(1, (p[1] + .05) / .13)), h = x => [parseInt(x.slice(1, 3), 16) / 255, parseInt(x.slice(3, 5), 16) / 255, parseInt(x.slice(5, 7), 16) / 255], a = h(bel), b = h(top); return col[0] < .37 && col[1] < .22 ? col : [0, 1, 2].map(i => (a[i] + (b[i] - a[i]) * k) * .75 + col[i] * .25); };
  },
  glslLight: `reflectedLight.indirectDiffuse+=gAlb*vec3(.42,.40,.33);`,
  glsl: `if(mid==6.){ gHd=vec2(0.); base=vec3(.30,.075,.06)*(.7+.6*nB.r); rgh=.25; }
   if(mid==0.){ float s=texture(uN3,P*vec3(1.6,1.1,4.2)).r, z=P.z*2.28; float b=smoothstep(.47,.60,s+.10*sin(P.z*46.+s*4.))*smoothstep(-.035,.03,P.y); base*=mix(vec3(1.15,1.05,.9),vec3(.13,.15,.16),b*.92*smoothstep(1.02,.70,z)); base=mix(base,vec3(.95,.42,.07),smoothstep(.013,.002,abs(P.y-.002))*.8);
   if(z>.56){ float t=smoothstep(.36,.06,texture(uN3,P*27.).g); gHd+=vec2(dFdx(t),dFdy(t))*.22; base*=.88+.24*t; vec2 q=vec2(z,abs(P.x)*2.28); float d=min(abs(q.x-.80+.25*q.y),min(abs(q.x-.63),abs(q.y-.035-.10*(q.x-.6)))); float u=smoothstep(.3,.75,vRestN.y); float g=smoothstep(.0,.007,d); base*=mix(1.,mix(.45,1.,g),u); rgh=.34; } }`
};
