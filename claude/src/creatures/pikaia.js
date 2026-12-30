// Pikaia gracilens — petit chordé des schistes de Burgess, −508 Ma. Ruban aplati et translucide, muscles en chevrons, corde dorsale visible.
import * as THREE from '../../vendor/three.module.js';
const EX = 2.28; // longueur du corps (tentacules compris)
export default {
  id: 'pikaia', skin: 'gel', col: '#e3a39a', rough: .3, res: 120, k: .03, bump: 1, detail: .5, rim: .7, aquatic: true, axisY: 0, aoLen: .05,
  fine: { min: [-.15, -.12, .74], max: [.15, .16, 1.3], k: 2.5 },
  anim: { wave: { amp: .27, freq: 1.55, lag: .74, headAmp: .30 }, lunge: .1, lungeZ: .08, lookK: .5, dieRoll: 1.3 },
  preview: { mode: 'swim', face: [.75, .3, .6], faceD: .3, faceZ: .05 },
  matParams: { transparent: true, depthWrite: true },
  // bonus : voiles et queue plus grands · tentacules et cirres (amphioxus) · plaques de cuticule · yeux de Metaspriggina · peau sable · branchies en panache
  traits: { muscles: { nom: 'Grandes voiles', effet: 'Tu nages plus vite' }, machoire: { nom: 'Longs tentacules', effet: 'Tu attrapes de plus loin' }, peau: { nom: 'Plaques dorsales', effet: 'Une blessure de plus avant de mourir' }, sens: { nom: 'De vrais yeux', effet: 'Tu repères tes proies' }, camouflage: { nom: 'Peau de sable', effet: 'Les chasseurs te voient de moins loin' }, metabo: { nom: 'Branchies en panache', effet: 'Chaque repas te fait grossir davantage' } },
  variante(m) { const o = {}; if (m.muscles) o.anim = { ...this.anim, wave: { ...this.anim.wave, amp: .27 + .025 * m.muscles } };
    if (m.camouflage) o.glsl = this.glsl + `if(mid==0.){ float Y2=P.y*${EX}; vec4 t1=texture(uN3,P*3.1), t2=texture(uN3,P*11.); float bar=smoothstep(.10,.55,sin(P.z*${EX}*${(11 + 2 * m.camouflage).toFixed(1)}+t1.r*7.)); vec3 sb=mix(vec3(.50,.36,.20),vec3(.74,.60,.40),t1.r)*(.55+.75*t2.r); sb=mix(sb,vec3(.10,.065,.04),bar*.88*smoothstep(-.10,.02,Y2)); sb=mix(sb,vec3(.86,.76,.58),smoothstep(.27,.10,t2.g)*.5); base=mix(base,sb,${(.82 + .05 * m.camouflage).toFixed(2)}); gN_*=.12; gA_=1.; rgh=.62; gAlb=base; } else if(mid==2.){ float b2=smoothstep(.1,.6,sin(P.z*${EX}*13.+texture(uN3,P*3.1).r*7.)); base=mix(base*vec3(.75,.62,.42),vec3(.13,.085,.05),b2*.8); gA_=max(gA_,.55+.3*b2); gAlb=base; }`;
    if (m.muscles) o.glsl = (o.glsl || this.glsl) + 'if(mid==2.) gA_=min(1.,gA_+.22);'; return o; },
  build(c) {
    const M = c.mut, Vm = M.muscles || 0, D = M.machoire || 0, A = M.peau || 0, Yx = M.sens || 0, Gm = M.metabo || 0, os = z => z > .76 ? 'head' : z > .5 ? 'neck' : z > .36 ? 'body' : z > .08 ? 't0' : z > -.2 ? 't1' : z > -.48 ? 't2' : z > -.74 ? 't3' : z > -.94 ? 't4' : 't5';
    const B = [[1.0, .030, .8], [.92, .050, .72], [.80, .066, .6], [.62, .100, .47], [.36, .142, .40], [.08, .162, .38], [-.20, .156, .36], [-.48, .126, .34], [-.74, .080, .33], [-.94, .036, .34], [-1.04, .010, .4]], y = z => -.012 * Math.cos(z * 1.4);
    c.bone('root', null, [0, 0, .36]);
    c.tube([[0, 0, .30, .148, .40], [0, 0, .50, .124, .43], [0, .002, .66, .092, .5], [0, .004, .80, .066, .6]], { bones: ['body', 'neck'], at: [0, 1], parent: 'root', seg: 4 });
    c.tube([[0, .004, .76, .072, .56], [0, .004, .86, .058, .68], [0, .002, .95, .040, .85], [0, 0, 1.0, .024, 1]], { bones: ['head'], parent: 'neck', seg: 4 });
    c.tube(B.slice(4).map(([z, r, s]) => [0, 0, z, r, s * (1 + .10 * Gm * (z > -.6 ? 1 : 0))]), { bones: ['t0', 't1', 't2', 't3', 't4', 't5'], at: [0, 1, 2, 3, 4, 5], parent: 'root', seg: 4 });
    c.front = ['body', 'neck']; c.back = ['t0', 't1', 't2', 't3', 't4', 't5']; c.neck = ['neck', 'head'];
    // tête à deux lobes, bouche ventrale, deux tentacules souples
    c.ell([.024, .008, .975], [.026, .032, .05], { bone: 'head', m: true, k: .02, col: '#efb3a4' });
    c.ell([0, -.03, .955], [.014, .012, .03], { sub: true, k: .012, bone: 'head', col: '#8c3b3c', mat: 'flesh' });
    { const k = D ? .35 + .35 * D : 0, w = D ? 1.2 + .2 * D : 1; c.tube([[.024, .022, .985, .0155 * w], [.050 + .05 * k, .060 + .02 * k, 1.07, .0125 * w], [.082 + .13 * k, .080 + .05 * k, 1.16, .0095 * w], [.118 + .22 * k, .074 + .03 * k, 1.25, .0045 * w]], { bones: ['T0L', 'T1L', 'T2L'], parent: 'head', g: 'ten', gk: .02, k: .003, m: true, seg: 3, col: D ? '#ff9468' : '#f6b8a0', det: .2 });
      // barbillons le long des tentacules + couronne de cirres autour de la bouche, comme chez l'amphioxus
      if (D) { for (let i = 0; i < 7 + D; i++) { const t = (i + .6) / (7.4 + D), z = 1.0 + .235 * t, x = .03 + (.088 + .22 * k) * t * t * .75 + .03 * t, y = .03 + .05 * Math.sin(t * 2.2) + .04 * k * t, L = (.045 + .022 * D) * (1 - t * .45); c.spike([x, y - .006, z], [x + L * .35, y - L, z + L * .45], .0052, { bone: t < .36 ? 'T0L' : t < .7 ? 'T1L' : 'T2L', m: true, col: '#ff8a5e', col2: '#ffd9b8', mat: 'flesh', seg: 3, rs: 5, bend: [.004, 0, .012] }); } for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, L = .055 + .022 * D; c.spike([Math.cos(a) * .020, -.030 + Math.sin(a) * .010, .975 + .008 * Math.sin(a)], [Math.cos(a) * (.032 + .012 * D), -.040 + Math.sin(a) * .030 - L * .55, .985 + L], .0062, { bone: 'head', col: '#ff8a5e', col2: '#ffe2c8', mat: 'flesh', seg: 4, rs: 5, bend: [Math.cos(a) * .012, -.006, .004] }); } } }
    if (Yx) { const r = .026 + .008 * Yx; c.ell([.034, .030, .925], [r * .95, r * .9, r * 1.15], { bone: 'head', m: true, k: .018, col: '#e8a596' }); c.eye([.040 + r * .45, .036 + r * .25, .932 + r * .25], r, { bone: 'head', iris: '#d8a83c', look: [.85, .32, .55] }); }
    else c.eye([.0465, .02, .945], .0085, { bone: 'head', iris: '#2a1420', look: [1, .3, .3] }); // taches pigmentaires
    // petits filaments branchiaux derrière la tête (9 paires)
    if (!Gm) for (let i = 0; i < 9; i++) { const z = .80 - i * .042, r = .058 + i * .006, L = .052 + .03 * Math.sin((i + 1) / 10 * Math.PI); c.spike([r * .56, -r * .52, z], [r * .56 + L * .55, -r * .52 - L * .9, z - .035], .0075, { bone: i < 4 ? 'neck' : 'body', m: true, col: '#d8485a', col2: '#ffb3a6', mat: 'flesh', rough: .3, bend: [.018, 0, .006], seg: 4, rs: 5 }); }
    else for (let i = 0; i < 5; i++) { const z = .80 - i * .062, r = .060 + i * .010, L = (.14 + .05 * Gm) * (1 - Math.abs(i - 1.6) * .10), b = i < 4 ? 'neck' : 'body', p = [r * .5, -r * .15, z], e = [r * .5 + L * .86, L * (.30 - i * .10), z - L * .62], q = t => [0, 1, 2].map(j => p[j] + (e[j] - p[j]) * t + (j === 1 ? Math.sin(t * 3.14) * .025 : 0)); c.spike(p, e, .0105, { bone: b, m: true, col: '#b32a3c', col2: '#ff7a78', mat: 'flesh', seg: 5, rs: 5, bend: [0, .05, 0] }); for (let j = 1; j < 10; j++) { const t = j / 10, a = q(t), l = L * .42 * Math.sin(3.14 * (.18 + t * .72)); for (const s of [-1, 1]) c.spike(a, [a[0] + l * .45, a[1] + s * l * .72, a[2] - l * .55], .0050, { bone: b, m: true, col: '#d63a4c', col2: '#ffb0a4', mat: 'flesh', seg: 2, rs: 4 }); } }
    // plaques de cuticule imbriquées sur le dos
    if (A) { const n = 14, r0 = z => { let i = 0; while (i < B.length - 2 && B[i + 1][0] > z) i++; const [z0, a, s] = B[i], [z1, b, s1] = B[i + 1], t = (z0 - z) / (z0 - z1); return [a + (b - a) * t, s + (s1 - s) * t]; }; for (let i = 0; i < n; i++) { const z = .80 - i * .118, [r, s] = r0(z), g = new THREE.SphereGeometry(1, 20, 8, 0, 6.2832, 0, 1.18 + .16 * A); g.scale(r * s * (1.15 + .10 * Gm) + .014 + .004 * A, r * 1.10 + .016 + .006 * A, .118); g.rotateX(-.20); g.translate(0, y(z) * .3, z); g.computeVertexNormals(); c.part(g, { bone: os(z), col: i % 2 ? '#b9824a' : '#a87340', mat: 'hard', rough: .34 }); c.spike([0, r * 1.05 + .010, z - .02], [0, r * 1.05 + .035 + .022 * A, z - .085], .013, { bone: os(z), col: '#8a5a30', col2: '#e2b878' }); } }
    // voile dorsal continu, voile ventral, queue en feuille
    const H = [[.50, .118], [.2, .158], [-.1, .160], [-.4, .138], [-.68, .092], [-.9, .046], [-1.04, .006]], up = [[.44, .135], [.15, .205], [-.16, .222], [-.47, .208], [-.76, .176], [-1.0, .150], [-1.24, .02]].map(([z, r], i) => [z - (i > 3 ? .05 * Vm * (i - 3) / 2 : 0), i < 6 ? r + (.030 + .012 * i) * Vm : r]), c1 = Vm ? '#ff9d86' : '#f3b9ae', c2 = Vm ? '#ffd0a8' : '#ffe9df';
    c.fin(H.map(([z, r]) => [0, r * .95, z]), up.map(([z, r]) => [0, r, z]), { nu: 44, nv: 4, rays: 46, col: c1, col2: c2, flutter: .28, rough: .3 });
    c.fin(H.slice(2).map(([z, r]) => [0, -r * .95, z]), up.slice(2).map(([z, r], i) => [0, -r * (.88 + i * .03), z]), { nu: 34, nv: 4, rays: 36, col: Vm ? '#ff9d86' : '#f0a9a4', col2: Vm ? '#ffd0a8' : '#ffe0d8', flutter: .28, rough: .3 });
    // replis latéraux (métapleures de l'amphioxus) : deux ailerons bien visibles de dos
    if (Vm) { const w = .10 + .055 * Vm; c.fin([[.060, -.055, .52], [.062, -.070, .30], [.062, -.078, .05], [.056, -.075, -.22], [.038, -.055, -.50]], [[.085, -.075, .48], [.066 + w, -.10, .20], [.066 + w * 1.12, -.115, -.10], [.058 + w * .8, -.105, -.38], [.045, -.065, -.60]], { nu: 30, nv: 4, m: true, rays: 30, col: c1, col2: c2, flutter: .45, rough: .3 }); }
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
     else if(mid==3.){ float ln=sin(P.z*420.+texture(uN3,P*4.).r*16.)*.5+.5; vec4 pc=texture(uN3,P*13.); base*=(.55+.35*ln)*(.55+.8*pc.r); base=mix(base,vec3(.80,.62,.36),smoothstep(.25,.08,pc.g)*.35); gH=ln*.35+pc.r*.5; rgh=.30; gAlb=base; }
     else if(mid==2.){ gH*=.2; float v=vEx.y*.5+.5; base=mix(base*1.05,vec3(1.1,.93,.9),smoothstep(.72,1.,v)*.8); gAlb=base; gA_=mix(.72,.36,smoothstep(0.,.6,v))+.4*smoothstep(.86,1.,v); }`,
  glslLight: /* glsl */`{ vec3 Vq=normalize(vViewPosition); float nv=saturate(dot(Vq,normal)), m2=mid_(); if(m2==0.){ vec3 ir=.5+.5*cos(6.283*(vec3(0.,.30,.62)+nv*1.15+vRest.z*2.4+vRest.y*3.)); reflectedLight.indirectSpecular+=ir*vec3(1.,.82,.9)*(pow(1.-nv,2.)*.05+.008)*sunMod(vWPos)*uSunCol; reflectedLight.indirectDiffuse*=1.1; totalEmissiveRadiance+=vec3(1.,.60,.34)*gN_*.30*sunMod(vWPos); diffuseColor.a=mix(gA_,1.,pow(1.-nv,2.)*.8); } else if(m2==2.) diffuseColor.a=gA_; }`,
  animate(c, dt, st) {
    const { t, rx, ry, rz, B, eff } = st, w = c.wp || 0, hid = Math.max(0, c.bury || 0);
    for (const s of ['L', 'R']) { const k = s === 'L' ? 1 : -1; for (let i = 0; i < 3; i++) { ry(B['T' + i + s], k * (.10 * Math.sin(t * 2.1 + i * .9 + (k > 0 ? 0 : 1.3)) - eff * .13) + Math.sin(w - i * .8) * .10); rx(B['T' + i + s], .13 * Math.sin(t * 1.7 + i * 1.1 + k) + eff * .10 - hid * .35); } }
    // le ruban se vrille un peu : on voit ses flancs même de dos
    rz(B.root, Math.sin(w * .5) * .16 * (1 - hid) - c.turnS * .16); rz(B.t1, Math.sin(w - 1.2) * .10); rz(B.t3, Math.sin(w - 2.4) * .14);
    if (st.act('hide') >= 0 && c.bury > .02 && c.bury < .9) for (const n of c.P.back) ry(B[n], Math.sin(t * 34) * .14);
  }
};
