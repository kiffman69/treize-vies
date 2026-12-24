// Pikaia gracilens — petit chordé des schistes de Burgess, −508 Ma. Ruban aplati et translucide, muscles en chevrons, corde dorsale visible.
const EX = 2.28; // longueur du corps (tentacules compris)
export default {
  id: 'pikaia', skin: 'gel', col: '#e3a39a', rough: .3, res: 120, k: .03, bump: 1, detail: .5, rim: .7, aquatic: true, axisY: 0, aoLen: .05,
  fine: { min: [-.15, -.12, .74], max: [.15, .16, 1.3], k: 2.5 },
  anim: { wave: { amp: .27, freq: 1.55, lag: .74, headAmp: .30 }, lunge: .1, lungeZ: .08, lookK: .5, dieRoll: 1.3 },
  preview: { mode: 'swim', face: [.75, .3, .6], faceD: .3, faceZ: .05 },
  matParams: { transparent: true, depthWrite: true },
  build(c) {
    const B = [[1.0, .030, .8], [.92, .050, .72], [.80, .066, .6], [.62, .100, .47], [.36, .142, .40], [.08, .162, .38], [-.20, .156, .36], [-.48, .126, .34], [-.74, .080, .33], [-.94, .036, .34], [-1.04, .010, .4]], y = z => -.012 * Math.cos(z * 1.4);
    c.bone('root', null, [0, 0, .36]);
    c.tube([[0, 0, .30, .148, .40], [0, 0, .50, .124, .43], [0, .002, .66, .092, .5], [0, .004, .80, .066, .6]], { bones: ['body', 'neck'], at: [0, 1], parent: 'root', seg: 4 });
    c.tube([[0, .004, .76, .072, .56], [0, .004, .86, .058, .68], [0, .002, .95, .040, .85], [0, 0, 1.0, .024, 1]], { bones: ['head'], parent: 'neck', seg: 4 });
    c.tube(B.slice(4).map(([z, r, s]) => [0, 0, z, r, s]), { bones: ['t0', 't1', 't2', 't3', 't4', 't5'], at: [0, 1, 2, 3, 4, 5], parent: 'root', seg: 4 });
    c.front = ['body', 'neck']; c.back = ['t0', 't1', 't2', 't3', 't4', 't5']; c.neck = ['neck', 'head'];
    // tête à deux lobes, bouche ventrale, deux tentacules souples
    c.ell([.024, .008, .975], [.026, .032, .05], { bone: 'head', m: true, k: .02, col: '#efb3a4' });
    c.ell([0, -.03, .955], [.014, .012, .03], { sub: true, k: .012, bone: 'head', col: '#8c3b3c', mat: 'flesh' });
    c.tube([[.024, .022, .985, .0155], [.050, .060, 1.07, .0125], [.082, .080, 1.16, .0095], [.118, .074, 1.25, .0045]], { bones: ['T0L', 'T1L', 'T2L'], parent: 'head', g: 'ten', gk: .02, k: .003, m: true, seg: 3, col: '#f6b8a0', det: .2 });
    c.eye([.0465, .02, .945], .0085, { bone: 'head', iris: '#2a1420', look: [1, .3, .3] }); // taches pigmentaires
    // petits filaments branchiaux derrière la tête (9 paires)
    for (let i = 0; i < 9; i++) { const z = .80 - i * .042, r = .058 + i * .006, L = .052 + .03 * Math.sin((i + 1) / 10 * Math.PI); c.spike([r * .56, -r * .52, z], [r * .56 + L * .55, -r * .52 - L * .9, z - .035], .0075, { bone: i < 4 ? 'neck' : 'body', m: true, col: '#d8485a', col2: '#ffb3a6', mat: 'flesh', rough: .3, bend: [.018, 0, .006], seg: 4, rs: 5 }); }
    // voile dorsal continu, voile ventral, queue en feuille
    const H = [[.50, .118], [.2, .158], [-.1, .160], [-.4, .138], [-.68, .092], [-.9, .046], [-1.04, .006]], up = [[.44, .135], [.15, .205], [-.16, .222], [-.47, .208], [-.76, .176], [-1.0, .150], [-1.24, .02]];
    c.fin(H.map(([z, r]) => [0, r * .95, z]), up.map(([z, r]) => [0, r, z]), { nu: 44, nv: 4, rays: 46, col: '#f3b9ae', col2: '#ffe9df', flutter: .28, rough: .3 });
    c.fin(H.slice(2).map(([z, r]) => [0, -r * .95, z]), up.slice(2).map(([z, r], i) => [0, -r * (.88 + i * .03), z]), { nu: 34, nv: 4, rays: 36, col: '#f0a9a4', col2: '#ffe0d8', flutter: .28, rough: .3 });
  },
  // muscles en chevrons, corde dorsale, tube digestif : peints « à l'intérieur » du corps translucide
  glsl: /* glsl */`float gA_=1., gN_=0.; if(mid==0.){ float Z=P.z*${EX}, Y=P.y*${EX}; float hh=.166*pow(max(1.-pow(abs((Z-.03)/1.1),2.3),.03),.95)+.004; float q=clamp(Y/hh,-1.3,1.3);
     float body=smoothstep(.90,.66,Z); float ph=(Z+.135*abs(q-.10)-.045*q*q)/.0540; float f=fract(ph), fw=clamp(fwidth(ph)*1.2,.02,1.); float ln=smoothstep(.5-.10-fw,.5,abs(f-.5))*(1.-smoothstep(.3,.8,fw))*body;
     vec3 rose=vec3(.88,.085,.075), silver=vec3(1.0,.36,.28); base=mix(silver,rose,smoothstep(.05,1.,f)*.55*body+.12)*(.72+.35*mott); base=mix(base,vec3(.50,.03,.06),ln*.55);
     float dors=smoothstep(.35,1.,q); base=mix(base,vec3(.50,.10,.18),dors*.55); base=mix(base,vec3(.95,.70,.64),smoothstep(-.35,-1.,q)*.5);
     float noto=exp(-pow((q-.34)/.095,2.))*smoothstep(-1.0,-.8,Z)*smoothstep(.92,.8,Z); base=mix(base,vec3(1.6,.92,.60)*(.86+.14*sin(Z*330.)),noto*.95); gN_=noto;
     float nerve=exp(-pow((q-.53)/.045,2.))*body*smoothstep(-.95,-.7,Z); base=mix(base,vec3(.40,.10,.20),nerve*.55);
     float gut=exp(-pow((q+.20+.05*sin(Z*9.))/.085,2.))*smoothstep(-.8,-.55,Z)*smoothstep(.95,.85,Z); base=mix(base,vec3(.42,.13,.09)*(.8+.5*sin(Z*46.+sin(Z*17.)*2.)*.5),gut*.62);
     float hm=(1.-pow(abs(f*2.-1.),3.))*body; gHd+=clamp(vec2(dFdx(hm),dFdy(hm)),-.2,.2)*.7*(1.-smoothstep(.25,.7,fw)); gA_=mix(.80,.99,clamp(noto+ln*.6+gut*.7+(1.-body)*.5,0.,1.)); rgh=.34; gTr=.5; gAlb=base; }
     else if(mid==2.){ gH*=.2; float v=vEx.y*.5+.5; base=mix(base*1.05,vec3(1.1,.93,.9),smoothstep(.72,1.,v)*.8); gAlb=base; gA_=mix(.72,.36,smoothstep(0.,.6,v))+.4*smoothstep(.86,1.,v); }`,
  glslLight: /* glsl */`{ vec3 Vq=normalize(vViewPosition); float nv=saturate(dot(Vq,normal)), m2=mid_(); if(m2==0.){ vec3 ir=.5+.5*cos(6.283*(vec3(0.,.30,.62)+nv*1.15+vRest.z*2.4+vRest.y*3.)); reflectedLight.indirectSpecular+=ir*vec3(1.,.82,.9)*(pow(1.-nv,2.)*.15+.018)*sunMod(vWPos)*uSunCol; reflectedLight.indirectDiffuse*=1.1; totalEmissiveRadiance+=vec3(1.,.60,.34)*gN_*.30*sunMod(vWPos); diffuseColor.a=mix(gA_,1.,pow(1.-nv,2.)*.8); } else if(m2==2.) diffuseColor.a=gA_; }`,
  animate(c, dt, st) {
    const { t, rx, ry, rz, B, eff } = st, w = c.wp || 0, hid = Math.max(0, c.bury || 0);
    for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1; for (let i = 0; i < 3; i++) { ry(B['T' + i + s], k * (.10 * Math.sin(t * 2.1 + i * .9 + (k > 0 ? 0 : 1.3)) - eff * .13) + Math.sin(w - i * .8) * .10); rx(B['T' + i + s], .13 * Math.sin(t * 1.7 + i * 1.1 + k) + eff * .10 - hid * .35); } }
    // le ruban se vrille un peu : on voit ses flancs même de dos
    rz(B.root, Math.sin(w * .5) * .16 * (1 - hid) - c.turnS * .16); rz(B.t1, Math.sin(w - 1.2) * .10); rz(B.t3, Math.sin(w - 2.4) * .14);
    if (st.act('hide') >= 0 && c.bury > .02 && c.bury < .9) for (const n of c.P.back) ry(B[n], Math.sin(t * 34) * .14);
  }
};
