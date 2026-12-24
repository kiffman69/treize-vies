// Tiktaalik roseae — −375 Ma. Tête plate de crocodile, yeux sur le dessus, un cou, des nageoires qui portent.
import { rx, ry, rz } from '../core/anim.js';
const mix = (a, b, t) => a + (b - a) * t, sat = x => Math.max(0, Math.min(1, x)), H = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16) / 255);
const TOP = H('#4d6d2e'), FLK = H('#ab8c3e'), BEL = H('#d9cda2'), HEAD = H('#6f7345');
export default {
  id: 'tiktaalik', skin: 'fish', scale: 60, scaleW: .15, axisY: .13, col: '#6f7345', rough: .52, res: 118, k: .05, bump: 1.25, rim: .45, detail: 1,
  fine: { min: [-.26, .03, .50], max: [.26, .34, 1.12], k: 2.1 },
  anim: { wave: { amp: .24, freq: 1.7, lag: .72, headAmp: .16, ground: 0 }, jawOpen: .5, skullOpen: .34, jawIdle: 0, roarUp: .16, lunge: -.12, lungeZ: .05, eatDown: .12, tailSway: .05, legSway: 0, stride: 1.55, lift: .26, bob: .03, crouch: 0, roll: .06, hipYaw: 0, gallop: false, lookK: .75, breath: 2.1, dieRoll: 1.2 },
  preview: { mode: 'ground', face: [.55, .42, .72], faceD: .42, faceZ: .3 },
  build(c) {
    c.bone('root', null, [0, .16, .05]);
    // tronc large et aplati, côtes en berceau
    c.tube([[0, .158, .02, .122, 1.62], [0, .166, .22, .130, 1.68], [0, .174, .40, .118, 1.74], [0, .178, .53, .090, 1.66]], { bones: ['body', 'chest'], at: [0, 1], parent: 'root', seg: 4 });
    // cou étroit : la tête se détache des épaules
    c.tube([[0, .176, .50, .082, 1.52], [0, .180, .59, .073, 1.62], [0, .182, .66, .072, 1.8]], { bones: ['neck'], parent: 'chest', seg: 3 });
    c.bone('head', 'neck', [0, .172, .62]); c.bone('skull', 'head', [0, .172, .64]);
    // crâne : triangle plat, museau arrondi
    c.tube([[0, .186, .63, .058, 2.75], [0, .190, .72, .058, 2.95], [0, .184, .83, .046, 3.05], [0, .176, .94, .034, 3.15], [0, .171, 1.025, .022, 3.2]], { bone: 'skull', seg: 4, g: 'skull', gk: .045, k: .03, det: .42 });
    c.ell([.135, .182, .64], [.05, .042, .075], { bone: 'skull', m: true, g: 'skull', k: .05, det: .42 }); // coins arrière
    c.ell([.055, .236, .745], [.036, .034, .052], { bone: 'skull', m: true, g: 'skull', k: .03, det: .3 }); // bourrelets des yeux
    c.ell([0, .222, .80], [.030, .012, .13], { bone: 'skull', g: 'skull', k: .035, det: .4 });
    c.ell([.052, .226, .665], [.016, .02, .026], { sub: true, bone: 'skull', m: true, k: .018, col: '#2d2a1c' }); // spiracles
    c.ell([.064, .186, 1.012], [.011, .010, .013], { sub: true, bone: 'skull', m: true, k: .01, col: '#231f16' }); // narines
    c.eye([.064, .254, .757], .0245, { bone: 'skull', iris: '#b9801f', look: [.72, .62, .38], pupil: 'round', shine: .01 });
    // mâchoire large
    c.bone('jaw', 'head', [0, .150, .64]);
    c.tube([[0, .136, .62, .036, 3.7], [0, .131, .75, .034, 4.4], [0, .133, .88, .025, 4.7], [0, .140, 1.0, .015, 4.6]], { bone: 'jaw', g: 'jaw', gk: .012, seg: 4, k: .02, det: .35, col: '#a7985f' });
    c.ell([0, .152, .86], [.128, .007, .16], { sub: true, k: .008, bone: 'jaw', col: '#8a4438', mat: 'flesh' });
    c.teeth([[.146, .158, .76], [.128, .154, .87], [.092, .153, .965], [.022, .152, 1.03]], { bone: 'skull', n: 14, len: .017, r: .0042, dir: [0, -1, 0], col: '#efe6c8' });
    c.teeth([[.128, .150, .80], [.108, .150, .90], [.070, .152, .98], [.018, .153, 1.005]], { bone: 'jaw', n: 11, len: .013, r: .0036, dir: [0, 1, 0], col: '#efe6c8' });
    // queue
    c.tube([[0, .158, .06, .122, 1.60], [0, .150, -.16, .108, 1.42], [0, .134, -.38, .083, 1.18], [0, .114, -.60, .056, .98], [0, .098, -.83, .037, .82], [0, .090, -1.05, .020, .7], [0, .088, -1.24, .006, .7]], { bones: ['t0', 't1', 't2', 't3', 't4', 't5'], at: [0, 1, 2, 3, 4, 5], parent: 'root', seg: 4 });
    c.front = ['body', 'chest']; c.back = ['t0', 't1', 't2', 't3', 't4', 't5']; c.neck = ['neck', 'head'];
    // nageoires-pattes : bras charnu puissant, poignet, éventail de rayons posé au sol
    c.leg({ name: 'F', parent: 'chest', front: true, pts: [[.120, .165, .400, .070, 1], [.262, .168, .315, .050, 1], [.332, .048, .385, .034, 1], [.378, .020, .425, .016, 1]], bulge: [1.12, 1.16, 1], gk: .075, k: .03, seg: 3, det: .8, col: '#7d7a49', axis: [0, 1, 0] });
    c.fin([[.318, .052, .432], [.352, .050, .412], [.362, .046, .372], [.338, .054, .338]], [[.392, .012, .560], [.505, .009, .500], [.520, .009, .372], [.408, .014, .248]], { bone: 'FL_2', m: true, nu: 22, nv: 7, rays: 19, col: '#8c8657', col2: '#6e5430', flutter: .12, ragged: true, bulge: [.01, .026, 0], rough: .4 });
    c.leg({ name: 'H', parent: 't0', pts: [[.088, .142, -.175, .056, 1], [.196, .146, -.262, .039, 1], [.250, .040, -.205, .026, 1], [.286, .018, -.180, .012, 1]], bulge: [1.1, 1.12, 1], gk: .06, k: .025, seg: 3, det: .8, col: '#7d7a49', axis: [0, 1, 0] });
    c.fin([[.240, .046, -.168], [.266, .043, -.186], [.272, .040, -.214], [.254, .046, -.240]], [[.300, .011, -.075], [.386, .008, -.120], [.396, .008, -.218], [.312, .012, -.318]], { bone: 'HL_2', m: true, nu: 18, nv: 6, rays: 16, col: '#8c8657', col2: '#6e5430', flutter: .12, ragged: true, bulge: [.008, .02, 0], rough: .4 });
    // nageoire caudale basse et longue
    c.fin([[0, .185, -.42], [0, .152, -.66], [0, .118, -.92], [0, .092, -1.22]], [[0, .205, -.52], [0, .268, -.82], [0, .262, -1.10], [0, .128, -1.36]], { nu: 30, nv: 7, rays: 30, col: '#77754a', col2: '#5c4a2c', flutter: .4, ragged: true });
    c.fin([[0, .068, -.62], [0, .064, -.84], [0, .074, -1.04], [0, .086, -1.22]], [[0, .034, -.72], [0, -.012, -.98], [0, .002, -1.18], [0, .116, -1.36]], { nu: 24, nv: 6, rays: 24, col: '#8b8252', col2: '#5c4a2c', flutter: .4, ragged: true });
  },
  paint(p, n, c, w) {
    if (w.mat) return c; if (c[0] < .24 && c[1] < .2) return c; // creux sombres
    const up = sat((n[1] + .45) / 1.1), hd = sat((p[2] - .56) / .12), t = H('#5d6a3c');
    const a = up < .5 ? BEL.map((v, i) => mix(v, FLK[i], up * 2)) : FLK.map((v, i) => mix(v, mix(TOP[i], HEAD[i], hd), up * 2 - 1));
    return a.map((v, i) => v * .82 + c[i] * .18);
  },
  glsl: `if(mid==0.){ float dors=smoothstep(-.1,.55,vRestN.y); float s=texture(uN3,vec3(P.x*1.1,P.y*.5,P.z*3.1+.17)).r+.3*(texture(uN3,P*5.).r-.5); float bd=smoothstep(.50,.58,s); base=mix(base,base*vec3(.30,.34,.30),bd*dors*.88);
    float sp=smoothstep(.70,.80,texture(uN3,P*vec3(9.,9.,9.)+.4).r); base=mix(base,vec3(.62,.52,.24),sp*dors*(1.-bd)*.55);
    float hd=smoothstep(.245,.275,P.z); if(hd>0.){ float pit=texture(uN3,P*31.).b; base*=mix(1.,.62+.6*smoothstep(.02,.22,pit),hd*.8); gHd+=vec2(texture(uN3,(P+dFdx(P))*31.).b-pit,texture(uN3,(P+dFdy(P))*31.).b-pit)*1.6*hd; rgh=mix(rgh,.40,hd); }
    rgh*=mix(1.,.72,bd); }`,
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
