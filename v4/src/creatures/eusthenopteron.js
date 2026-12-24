// Eusthenopteron — poisson à nageoires charnues, −385 Ma. Corps fusiforme, écailles, nageoires lobées.
export default {
  id: 'eusthenopteron', skin: 'fish', scale: 46, axisY: 0, col: '#6d7a5c', rough: .4, res: 110, fine: { min: [-.2, -.2, .56], max: [.2, .2, 1.2], k: 2.2 }, aquatic: true, k: .04, bump: .7, rim: 1.3,
  anim: { wave: { amp: .20, freq: 1.9, lag: .62, headAmp: .22 }, jawOpen: .55, lunge: .12 },
  build(c) {
    const top = '#4a4a2c', bel = '#f3ead0';
    c.bone('root', null, [0, 0, .15]);
    c.tube([[0, 0, .15, .155, .78], [0, .005, .42, .158, .8], [0, 0, .62, .135, .85]], { bones: ['body', 'neck'], parent: 'root', seg: 4 });
    c.tube([[0, .0, .60, .135, .86], [0, .004, .80, .112, .92], [0, -.012, .97, .072, 1.05], [0, -.03, 1.05, .035, 1.15]], { bones: ['head'], parent: 'neck', seg: 3, det: .10 });
    c.tube([[0, -.085, .66, .055, 1.3], [0, -.075, .85, .046, 1.35], [0, -.062, 1.02, .022, 1.6]], { bones: ['jaw'], parent: 'head', g: 'jaw', gk: .035, col: '#a89f74', det: .12, rootBlend: 0 });
    c.tube([[0, 0, .18, .153, .77], [0, 0, -.12, .142, .72], [0, .004, -.42, .112, .66], [0, .01, -.70, .074, .6], [0, .012, -.94, .04, .5], [0, .012, -1.18, .012, .5]], { bones: ['t0', 't1', 't2', 't3', 't4'], at: [0, 1, 2, 3, 4], parent: 'root', seg: 4 });
    c.front = ['body', 'neck']; c.back = ['t0', 't1', 't2', 't3', 't4']; c.neck = ['neck'];
    // gueule + ouïe
    c.ell([0, -.052, .99], [.075, .0085, .15], { sub: true, k: .01, bone: 'head', col: '#5b2f2a', mat: 'flesh' });
    c.ell([.118, -.005, .60], [.018, .105, .022], { sub: true, k: .035, bone: 'neck', m: true, col: '#4a4f3a', rot: [.25, 0, 0] });
    c.eye([.096, .034, .84], .021, { bone: 'head', iris: '#c9a24a', look: [1, .15, .25] });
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
  glsl: `if(mid==0.){ float s=texture(uN3,P*vec3(1.6,1.1,4.2)).r, z=P.z*2.28; float b=smoothstep(.47,.60,s+.10*sin(P.z*46.+s*4.))*smoothstep(-.035,.03,P.y); base*=mix(vec3(1.15,1.05,.9),vec3(.13,.15,.16),b*.92*smoothstep(1.02,.70,z)); base=mix(base,vec3(.95,.42,.07),smoothstep(.013,.002,abs(P.y-.002))*.8);
   if(z>.56){ float t=smoothstep(.36,.06,texture(uN3,P*27.).g); gHd+=vec2(dFdx(t),dFdy(t))*.22; base*=.88+.24*t; vec2 q=vec2(z,abs(P.x)*2.28); float d=min(abs(q.x-.80+.25*q.y),min(abs(q.x-.63),abs(q.y-.035-.10*(q.x-.6)))); float u=smoothstep(.3,.75,vRestN.y); float g=smoothstep(.0,.007,d); base*=mix(1.,mix(.45,1.,g),u); rgh=.34; } }`
};
