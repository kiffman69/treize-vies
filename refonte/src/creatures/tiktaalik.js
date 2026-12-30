// Tiktaalik roseae — −375 Ma. Tête plate de crocodile, yeux sur le dessus, un cou, des nageoires qui portent.
import * as THREE from '../../vendor/three.module.js';
import { rx, ry, rz } from '../core/anim.js';
const mix = (a, b, t) => a + (b - a) * t, lerp1 = mix, sat = x => Math.max(0, Math.min(1, x)), H = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255);
const TOP = H('#4c5236'), FLK = H('#8f7f55'), BEL = H('#d6cba8'), HEAD = H('#62603f');
/** plaque osseuse carénée posée sur la peau (pièce rigide) : p centre, r demi-axes, tilt = inclinaison vers l'extérieur, q = hauteur de la carène */
export function plaque(c, p, r, o) { for (const s of o.m ? [1, -1] : [1]) { const g = new THREE.SphereGeometry(1, 10, 8), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = Math.max(0, 1 - Math.abs(x) * 2.6) * Math.max(0, y) * (1 - .55 * z); a.setXYZ(i, x * (1 + .10 * Math.cos(z * 5)), Math.sign(y) * Math.pow(Math.abs(y), .7) + k * o.q, z - k * o.q * .45); } g.scale(...r); g.rotateX(o.pente || 0); g.rotateZ(-s * (o.tilt || 0)); g.translate(s * p[0], p[1], p[2]); g.computeVertexNormals(); c.part(g, { bone: s < 0 ? o.bone.replace(/L$/, 'R') : o.bone, col: o.col, rough: o.rough ?? .6 }); } }
export default {
  id: 'tiktaalik', skin: 'fish', photo: ['amphibien', 5.5, 1.6, .9], scale: 60, scaleW: .15, axisY: .13, col: '#6f7345', rough: .52, res: 118, k: .05, bump: 1.25, rim: .45, detail: 1,
  fine: { min: [-.26, .03, .50], max: [.26, .34, 1.12], k: 2.1 },
  anim: { croise: true, wave: { amp: .24, freq: 1.7, lag: .72, headAmp: .16, ground: 0 }, jawOpen: .5, skullOpen: .34, jawIdle: 0, roarUp: .16, lunge: -.12, lungeZ: .05, eatDown: .12, tailSway: .05, legSway: 0, stride: 1.55, lift: .26, bob: .03, crouch: 0, roll: .06, hipYaw: 0, gallop: false, lookK: .75, breath: 2.1, dieRoll: 1.2 },
  preview: { mode: 'ground', face: [.55, .42, .72], faceD: .42, faceZ: .3 },
  traits: {
    muscles: { nom: 'Nageoires à doigts', effet: 'Tu avances plus vite, dans l’eau et sur la vase' }, machoire: { nom: 'Gueule de crocodile', effet: 'Tu attrapes de plus loin' }, peau: { nom: 'Dos blindé', effet: 'Une blessure de plus avant de mourir' },
    sens: { nom: 'Yeux périscopes', effet: 'Tu repères tes proies' }, camouflage: { nom: 'Robe de vase', effet: 'Les chasseurs te voient de moins loin' }, metabo: { nom: 'Ventre de tonneau', effet: 'Chaque repas te fait grossir davantage' } },
  variante(m) { const o = {};
    if (m.machoire) o.fine = { ...this.fine, min: [-.34, .0, .50], max: [.34, .36, 1.12 + .075 * m.machoire] }; if (m.sens) o.fine = { ...(o.fine || this.fine), max: [(o.fine || this.fine).max[0], .36 + .03 * m.sens, (o.fine || this.fine).max[2]] };
    if (m.muscles) o.anim = { ...this.anim, stride: 1.55 + .12 * m.muscles, wave: { ...this.anim.wave, amp: .24 + .025 * m.muscles } };
    if (m.camouflage) o.glsl = this.glsl + `if(mid==0.||mid==2.){ float q1=texture(uN3,P*vec3(3.2,2.4,5.2)+.31).r, q2=texture(uN3,P*vec3(8.,6.,11.)+.6).r; float ta=smoothstep(.47,.53,q1*.7+q2*.3+.05*sin(P.z*${(30 + 6 * m.camouflage).toFixed(1)}+q1*6.)); float cr=smoothstep(.060,.018,abs(q1*.7+q2*.3-.485)); vec3 vase=mix(vec3(.30,.215,.125),vec3(.035,.026,.018),ta); vase=mix(vase,vec3(.62,.50,.30),cr*.75); base=mix(base,vase*(.75+.5*nB.r)*mix(.45,1.,smoothstep(.0,.3,base.g)),${(.62 + .12 * m.camouflage).toFixed(2)}*(mid==2.?.8:smoothstep(-.55,.05,vRestN.y))); }`;
    return o; },
  build(c) {
    const m = c.mut, V_ = m.muscles || 0, D = m.machoire || 0, A = m.peau || 0, Y = m.sens || 0, G = m.metabo || 0, kf = 1 + .26 * V_, ka = 1 + .15 * V_, kg = 1 + .16 * G;
    { // gueule : museau allongé et élargi (tout ce qui est attaché au crâne suit)
      const kl = 1 + .17 * D, kw = 1 + .11 * D, tete = b => b === 'skull' || b === 'jaw' || b === 'head', h = p => [p[0] * lerp1(1, kw, sat((p[2] - .60) / .12)), p[1], p[2] > .64 ? .64 + (p[2] - .64) * kl : p[2], ...p.slice(3)];
      if (D) for (const f of ['tube', 'ell', 'eye', 'spike']) { const f0 = c[f].bind(c); c[f] = (a, b, d, e) => f === 'tube' ? f0(tete(b.bone) ? a.map(p => [h(p)[0], p[1], h(p)[2], p[3], (p[4] ?? 1) * lerp1(1, kw, sat((p[2] - .60) / .12))]) : a, b) : f === 'spike' ? f0(tete(e?.bone) ? h(a) : a, tete(e?.bone) ? h(b) : b, d, e) : f0(tete(d?.bone) ? h(a) : a, Array.isArray(b) && tete(d?.bone) ? [b[0] * kw, b[1], b[2] * kl] : b, d); } }
    c.bone('root', null, [0, .16, .05]);
    // tronc large et aplati, côtes en berceau
    c.tube([[0, .158 + .012 * G, .02, .122 * kg, 1.62], [0, .166 + .016 * G, .22, .130 * kg, 1.68], [0, .174 + .006 * G, .40, .118 * (1 + .05 * G), 1.74], [0, .178, .53, .090, 1.66]], { bones: ['body', 'chest'], at: [0, 1], parent: 'root', seg: 4 });
    // cou étroit : la tête se détache des épaules
    c.tube([[0, .176, .50, .082, 1.52], [0, .180, .59, .073, 1.62], [0, .182, .66, .072, 1.8]], { bones: ['neck'], parent: 'chest', seg: 3 });
    c.bone('head', 'neck', [0, .172, .62]); c.bone('skull', 'head', [0, .172, .64]);
    // crâne : triangle plat, museau arrondi
    c.tube([[0, .186, .63, .058, 2.75], [0, .190, .72, .058, 2.95], [0, .184, .83, .046, 3.05], [0, .176, .94, .034, 3.15], [0, .171, 1.025, .022, 3.2]], { bone: 'skull', seg: 4, g: 'skull', gk: .045, k: .03, det: .42 });
    c.ell([.135, .182, .64], [.05, .042, .075], { bone: 'skull', m: true, g: 'skull', k: .05, det: .42 }); // coins arrière
    c.ell([.055 + .006 * Y, .236 + .008 * Y, .745], [.036 + .007 * Y, .034 + .009 * Y, .052 + .004 * Y], { bone: 'skull', m: true, g: 'skull', k: .03, det: .3 }); // bourrelets des yeux
    c.ell([0, .222, .80], [.030, .012, .13], { bone: 'skull', g: 'skull', k: .035, det: .4 });
    c.ell([.052, .226, .665], [.016, .02, .026], { sub: true, bone: 'skull', m: true, k: .018, col: '#2d2a1c' }); // spiracles
    c.ell([.064, .186, 1.012], [.011, .010, .013], { sub: true, bone: 'skull', m: true, k: .01, col: '#231f16' }); // narines
    c.eye([.064 + .009 * Y, .254 + .017 * Y, .757 + .002 * Y], .0245 * (1 + .22 * Y), { bone: 'skull', iris: '#9a7430', look: [.72, .62, .38], pupil: 'round', shine: .01 });
    // mâchoire large
    c.bone('jaw', 'head', [0, .150, .64]);
    c.tube([[0, .136, .62, .036, 3.7], [0, .131, .75, .034, 4.4], [0, .133, .88, .025, 4.7], [0, .140, 1.0, .015, 4.6]], { bone: 'jaw', g: 'jaw', gk: .012, seg: 4, k: .02, det: .35, col: '#a7985f' });
    c.ell([0, .152, .86], [.128, .007, .16], { sub: true, k: .008, bone: 'jaw', col: '#8a4438', mat: 'flesh' });
    c.teeth([[.146, .158, .76], [.128, .154, .87], [.092, .153, .965], [.022, .152, 1.03]], { bone: 'skull', n: 14, len: .017, r: .0042, dir: [0, -1, 0], col: '#efe6c8' });
    c.teeth([[.128, .150, .80], [.108, .150, .90], [.070, .152, .98], [.018, .153, 1.005]], { bone: 'jaw', n: 11, len: .013, r: .0036, dir: [0, 1, 0], col: '#efe6c8' });
    if (D) for (const [z, l] of [[1.0, .050], [.955, .072], [.90, .058], [.85, .046], [.80, .038]].slice(0, 3 + D)) { const x = .060 + (1.03 - z) * .36, L = l * (.70 + .24 * D); c.spike([x, .160, z], [x + .020, .160 - L, z + .004], .0085 + .0022 * D, { bone: 'skull', m: true, col: '#f1e8cd', bend: [.012, 0, .004] }); c.spike([x * .97, .148, z - .024], [x * .97 + .016, .148 + L * .42, z - .022], .0075 + .002 * D, { bone: 'jaw', m: true, col: '#f1e8cd', bend: [.010, 0, .003] }); }
    if (A) { // rangées d'ostéodermes carénés : une ligne au milieu, deux de chaque côté
      const dos = z => z > .02 ? .158 + .012 * G + (.122 + .010 * sat(z / .22)) * kg * (z > .32 ? 1 - (z - .32) * .7 : 1) : .158 + .012 * G + z * .02 + .122 * kg + z * (z > -.6 ? .185 : .20) , os = z => z > .52 ? 'neck' : z > .36 ? 'chest' : z > .06 ? 'body' : z > -.16 ? 't0' : z > -.38 ? 't1' : z > -.60 ? 't2' : 't3', n = 11; // (au-dessus : profil du dos)
      for (let i = 0; i < n; i++) { const z = .56 - i * (1.02 / (n - 1)), k = (1 - .5 * sat((-z) / .5)) * (.85 + .15 * Math.sin(i * 2.1)), y = dos(z); for (const [x, dy, q] of [[0, 0, 1], [.082, -.012, .9], [.155, -.050, .75]]) { if (x && z < -.34) continue; const X = x * (z < 0 ? 1 + z * 1.1 : 1) * (1 + .12 * G), o = { bone: os(z), m: x > 0 }; plaque(c, [X, y + dy - .002, z], [.044 * q * k, .016, .045 * k], { ...o, tilt: x * 4.2, pente: z < 0 ? .14 : 0, q: 1.1 + 1.15 * A * q, col: i % 2 ? '#746a4b' : '#8b7f5a' }); } } }
    // queue
    c.tube([[0, .158 + .012 * G, .06, .122 * kg, 1.60], [0, .150 + .008 * G, -.16, .108 * (1 + .11 * G), 1.42], [0, .134, -.38, .083, 1.18], [0, .114, -.60, .056, .98], [0, .098, -.83, .037, .82], [0, .090, -1.05, .020, .7], [0, .088, -1.24, .006, .7]], { bones: ['t0', 't1', 't2', 't3', 't4', 't5'], at: [0, 1, 2, 3, 4, 5], parent: 'root', seg: 4 });
    c.front = ['body', 'chest']; c.back = ['t0', 't1', 't2', 't3', 't4', 't5']; c.neck = ['neck', 'head'];
    // nageoires-pattes : bras charnu puissant, poignet, éventail de rayons posé au sol
    c.leg({ name: 'F', parent: 'chest', front: true, pts: [[.120, .165, .400, .070 * ka, 1], [.262 + .02 * V_, .168 + .012 * V_, .315, .050 * ka, 1], [.332 + .035 * V_, .048, .385, .034 * ka, 1], [.378 + .04 * V_, .020, .425, .016 * ka, 1]], bulge: [1.12, 1.16, 1], gk: .075, k: .03, seg: 3, det: .8, col: '#6f6a48', axis: [0, 1, 0] });
    const ev = (P, T, [x, z], d) => { const g = p => [x + d + (p[0] - x) * kf, p[1], z + (p[2] - z) * kf]; return [P.map(p => [p[0] + d, p[1], p[2]]), T.map(g)]; }; // éventail agrandi depuis le poignet
    c.fin(...ev([[.318, .052, .432], [.352, .050, .412], [.362, .046, .372], [.338, .054, .338]], [[.392, .012, .560], [.505, .009, .500], [.520, .009, .372], [.408, .014, .248]], [.34, .385], .035 * V_), { bone: 'FL_2', m: true, nu: 22, nv: 7, rays: 19, col: '#837c58', col2: '#5b4a34', flutter: .12, ragged: true, bulge: [.01, .026, 0], rough: .4 });
    c.leg({ name: 'H', parent: 't0', pts: [[.088, .142, -.175, .056 * ka, 1], [.196 + .02 * V_, .146 + .012 * V_, -.262, .039 * ka, 1], [.250 + .035 * V_, .040, -.205, .026 * ka, 1], [.286 + .04 * V_, .018, -.180, .012 * ka, 1]], bulge: [1.1, 1.12, 1], gk: .06, k: .025, seg: 3, det: .8, col: '#6f6a48', axis: [0, 1, 0] });
    c.fin(...ev([[.240, .046, -.168], [.266, .043, -.186], [.272, .040, -.214], [.254, .046, -.240]], [[.300, .011, -.075], [.386, .008, -.120], [.396, .008, -.218], [.312, .012, -.318]], [.256, -.205], .035 * V_), { bone: 'HL_2', m: true, nu: 18, nv: 6, rays: 16, col: '#837c58', col2: '#5b4a34', flutter: .12, ragged: true, bulge: [.008, .02, 0], rough: .4 });
    if (V_) for (const [b, x, z, n, l, a0] of [['FL_2', .345, .388, 7, .150, .12], ['HL_2', .262, -.204, 6, .115, -.05]]) for (let i = 0; i < n; i++) { const a = a0 + (i / (n - 1)) * 2.5, L = l * (.86 + .26 * V_) * (.78 + .26 * Math.sin(Math.PI * (i + .6) / n)), X = x + .035 * V_, sx = Math.sin(a), cz = Math.cos(a), R = .0145 + .0025 * V_; // vrais doigts dans la palme
      c.tube([[X, .040, z, R * 1.25], [X + sx * L * .55, .034, z + cz * L * .55, R], [X + sx * L, .012, z + cz * L, R * .62]], { bone: b, m: true, k: .006, seg: 2, col: '#8a8258', det: .5 }); }
    // nageoire caudale basse et longue
    c.fin([[0, .185, -.42], [0, .152, -.66], [0, .118, -.92], [0, .092, -1.22]], [[0, .205 + .02 * V_, -.52], [0, .268 + .055 * V_, -.82], [0, .262 + .055 * V_, -1.10], [0, .128 + .02 * V_, -1.36 - .03 * V_]], { nu: 30, nv: 7, rays: 30, col: '#6a674a', col2: '#4d4130', flutter: .4, ragged: true });
    c.fin([[0, .068, -.62], [0, .064, -.84], [0, .074, -1.04], [0, .086, -1.22]], [[0, .034, -.72], [0, -.012 - .02 * V_, -.98], [0, .002 - .02 * V_, -1.18], [0, .116, -1.36 - .03 * V_]], { nu: 24, nv: 6, rays: 24, col: '#7a7250', col2: '#4d4130', flutter: .4, ragged: true });
  },
  paint(p, n, c, w) {
    if (w.mat) return c; if (c[0] < .24 && c[1] < .2) return c; // creux sombres
    const up = sat((n[1] + .45) / 1.1), hd = sat((p[2] - .56) / .12);
    const a = up < .5 ? BEL.map((v, i) => mix(v, FLK[i], up * 2)) : FLK.map((v, i) => mix(v, mix(TOP[i], HEAD[i], hd), up * 2 - 1));
    return a.map((v, i) => v * .82 + c[i] * .18);
  },
  glsl: `if(mid==0.){ float dors=smoothstep(-.1,.55,vRestN.y); float s=texture(uN3,vec3(P.x*1.1,P.y*.5,P.z*3.1+.17)).r+.3*(texture(uN3,P*5.).r-.5); float bd=smoothstep(.50,.58,s); base=mix(base,base*vec3(.30,.34,.30),bd*dors*.88);
    float sp=smoothstep(.70,.80,texture(uN3,P*vec3(9.,9.,9.)+.4).r); base=mix(base,vec3(.62,.52,.24),sp*dors*(1.-bd)*.55);
    float hd=smoothstep(.245,.275,P.z); if(hd>0.){ float pit=texture(uN3,P*31.).b; base*=mix(1.,.62+.6*smoothstep(.02,.22,pit),hd*.8); gHd+=vec2(texture(uN3,(P+dFdx(P))*31.).b-pit,texture(uN3,(P+dFdy(P))*31.).b-pit)*1.6*hd; rgh=mix(rgh,.40,hd); }
    rgh*=mix(1.,.72,bd); { float mu=texture(uN3,P*vec3(5.,4.,5.)+.7).r*.6+texture(uN3,P*17.).r*.4; float vs=smoothstep(.50,.60,mu)*smoothstep(.055,.020,P.y); base=mix(base,vec3(.115,.078,.050)*(.7+.6*nB.r),vs*.85); rgh=mix(rgh,.36,.5); gHd*=1.-.5*vs; } }`, /* vase humide sous le ventre et les pattes */
  /** à terre : dandinement calé sur les pas ; dans l'eau : nageoires plaquées qui gouvernent */
  animate(c, dt, st) {
    const B = c.B, g = 1 - c.modeS, sp = Math.min(1, st.sp / (c.P.ext * c.obj.scale.x * .5)), cy = c.cycle * 6.2832;
    if (g > .02) {
      const k = g * (.25 + .75 * sp) * (st.sp > .05 ? 1 : 0); c.wad = (c.wad || 0) + (k - (c.wad || 0)) * Math.min(1, dt * 6); const w = c.wad;
      ry(B.body, Math.sin(cy) * .10 * w); ry(B.chest, Math.sin(cy) * .13 * w); ry(B.neck, -Math.sin(cy + .2) * .20 * w); ry(B.t0, Math.sin(cy + .3) * .12 * w);
      ['t1', 't2', 't3', 't4', 't5'].forEach((n, i) => ry(B[n], Math.sin(cy - .5 - i * .75) * (.12 + i * .035) * w));
      B.root.position.y -= .028 * g; rx(B.chest, -.07 * g); rx(B.neck, .02 * g - .05 * g * Math.abs(Math.sin(cy)) * w); // buste soulevé
    }
    if (c.modeS > .02) { const m = c.modeS, e = Math.min(1, st.eff), t = c.t;
      for (const L of c.legs) { const s = L.side, f = L.front; for (const b of L.b) b.quaternion.identity(); const ph = Math.sin(t * (f ? 2.6 : 2.2) + s * .5) * (1 - e * .7);
        ry(L.b[0], s * m * ((f ? .55 : .75) + .45 * e - ph * .22) - s * Math.sign(c.turnS || 0) * 0); rz(L.b[0], s * (ph * .28 + (f ? .05 : 0) - c.turnS * s * .10)); ry(L.b[1], s * m * (f ? .35 : .25)); rz(L.b[1], s * .35); rz(L.b[2], s * (.55 + ph * .35)); rx(L.b[2], .25 * e); }
    }
  }
};
