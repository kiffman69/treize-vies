// Crétacé final, Hell Creek : plaine d'inondation, fougères, araucarias, cyprès, volcan qui fume, fin d'après-midi. Et une étoile de trop.
import { THREE, sky, terrain, place, scatter, water, dust, mountains, rockGeo, rockMat, shader, ATMOS, fbm2, smooth, clamp, lerp, noise2 } from '../core/env.js';
import { tree, forest, leafMat, barkMat, bush } from '../core/flora.js';
import { poser } from '../modeles/charge.js';

const YAW = 2.6, ecart = (x, z, a) => { let d = Math.atan2(x, z) - a; d -= Math.round(d / 6.2832) * 6.2832; return Math.abs(d); }, dirOf = (az, el) => [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
const VOL = YAW + .30, AST = dirOf(YAW - .26, .364); // volcan à gauche de l'axe de départ, étoile à droite

/** le point lumineux : un quad additif orienté vers le ciel, taille et éclat pilotés par k (0 = invisible, 1 = juste avant l'entrée) */
function etoile() {
  const m = shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uDir: { value: new THREE.Vector3(...AST) }, uK: { value: 0 }, uE: { value: 0 } },
    vertexShader: /* glsl */`uniform vec3 uDir; uniform float uK; varying vec2 vU; varying float vS; void main(){ vec3 X=normalize(cross(vec3(0.,1.,0.),uDir)), Y=cross(uDir,X); vS=mix(.12,.40,uK); vU=position.xy*vS; vec3 p=cameraPosition+(uDir+(X*position.x+Y*position.y)*vS)*700.; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: /* glsl */`uniform float uK,uE,uTime; varying vec2 vU; varying float vS; void main(){ float r=length(vU), R=mix(.0046,.021,uK*uK*uK*.7+uK*.3), tw=1.+.10*sin(uTime*11.)*sin(uTime*6.3)*(1.-uK*.6); float edge=smoothstep(vS,vS*.35,r); vec3 c=vec3(1.,.95,.86)*exp(-pow(r/R,2.)*1.6)*14.; c+=vec3(1.,.86,.62)*(R*R)/(r*r+R*R*.6)*2.6*tw; c+=vec3(1.,.66,.36)*exp(-r/(R*5.5))*(.75+.35*uK); vec2 a=abs(vU); float cr=exp(-a.y/(R*.22))*exp(-a.x/(R*7.))+exp(-a.x/(R*.22))*exp(-a.y/(R*7.)); c+=vec3(1.,.88,.7)*cr*(1.6-.9*uK)*tw; gl_FragColor=vec4(c*edge*uE,1.); }` });
  const M = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); M.frustumCulled = false; M.renderOrder = -8; M.visible = false; M.name = 'etoile'; return { dir: AST, mesh: M, k: 0, set(g) { const e = clamp((g - .585) / .014), k = clamp((g - .6) / .4); this.k = k; if (this.on && !M.visible) this.off = true; /* la cinématique l'a caché : on n'y touche plus */ M.visible = this.on = e > 0 && !this.off; m.uniforms.uE.value = e; m.uniforms.uK.value = k; } };
}
/** panache du volcan : un grand voile de fumée qui penche avec le vent */
function panache(x, y, z, h) {
  const m = shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `varying vec2 vU; varying vec3 vP; void main(){ vU=uv; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: /* glsl */`varying vec2 vU; varying vec3 vP; ${ATMOS} void main(){ float y=vU.y; float cx=.26+.50*pow(y,1.5), w=.035+.20*pow(y,.8); vec2 q=vec2(vU.x*1.7-y*.5,y*1.5-uTime*.012); float n=texture2D(uN2,q*.55).r*.6+texture2D(uN2,q*1.5+.3).r*.3+texture2D(uN2,q*3.7).r*.1; float l=texture2D(uN2,q*.55+vec2(-.03,.02)).r*.6+texture2D(uN2,q*1.5+.3+vec2(-.03,.02)).r*.3; float d=1.-smoothstep(.25,1.,abs(vU.x-cx)/w); float a=smoothstep(.12,.55,d*.9+(n-.5)*1.3)*smoothstep(0.,.03,y)*smoothstep(1.,.55,y); if(a<.004) discard; vec3 c=mix(vec3(.24,.21,.21),vec3(.78,.70,.62),clamp((l-n*.9)*3.+.45,0.,1.))*(uSunCol*.42+uHorizon*.42); c+=vec3(1.,.36,.10)*exp(-y*16.)*.55; gl_FragColor=vec4(airFog(c,normalize(vP-cameraPosition),distance(vP,cameraPosition)*.35,cameraPosition.y),a*.88); }` });
  const M = new THREE.Mesh(new THREE.PlaneGeometry(h * 1.25, h), m); M.position.set(x, y + h * .5, z); M.lookAt(0, y + h * .5, 0); M.translateX(h * 1.25 * .24); M.frustumCulled = false; M.renderOrder = -7; M.name = 'panache'; return M;
}

export default {
  id: 'cretace',
  atmos: { sunDir: [-.62, .46, -.42], sun: '#ffdcaa', sunI: 1.95, zenith: '#2a6fc2', horizon: '#dbe0cc', ground: '#6d6247', sunGlow: '#ffb765', fogD: .0020, fogH: .03, fogY: 0, waterY: -.55, waterCol: '#3b4a2c', waterAbs: [.35, .22, .3], waterGlow: '#8a9a5a', clouds: [.50, 1, 1], cloudShadow: .3, wind: [.7, .3] },
  look: { exposure: 1.0, bloom: .36, rays: .6, sat: 1.04, contrast: 1.2, vignette: .22 },
  env: 1.05, R: 106, shadow: 32,
  build(w) {
    const river = z => Math.sin(z * .021) * 26 + Math.sin(z * .053 + 1) * 8 + 30, H = (x, z) => { const d = Math.abs(x - river(z)), r = Math.hypot(x, z); return fbm2(x * .012, z * .012, 4) * 6 + fbm2(x * .06 + 5, z * .06, 3) * .7 + .6 - 3.4 * smooth(13, 3, d) - .9 * smooth(30, 8, d) + 17 * smooth(112, 150, r) * (1 - .8 * smooth(.55, .2, ecart(x, z, VOL))); };
    const T = w.terrain = terrain({ R: 150, seg: 240, height: H, colA: '#5f6e2e', colB: '#86823f', colC: '#8a7148', rock: '#8a7763', colM: '#466a2a', tex: { sol: 'terre', sol2: 'litiere', masque: { nom: 'litiere', teinte: '#55662c', force: .5, m: 2.1 }, pente: 'roche', bas: 'boue' }, mask: (x, z, y, s) => [smooth(-.35, .5, y) * (1 - smooth(.18, .34, s)) * clamp(.75 + fbm2(x * .04, z * .04, 3) * 1.1), 0, 0, 0] });
    w.add(T.mesh, sky({ cloudCol: '#fff1dc', cloudDark: '#a08f8c' }), mountains({ r: 560, h: 88, base: -14, seed: 4, color: '#6b6f5a' }));
    // volcan : flancs ravinés, cratère ébréché, fumée
    const vg = new THREE.ConeGeometry(230, 180, 160, 44, true), p = vg.attributes.position; for (let i = 0; i < p.count; i++) { const y = (p.getY(i) + 90) / 180, a = Math.atan2(p.getZ(i), p.getX(i)), c = Math.cos(a), s = Math.sin(a), k = Math.pow(1 - y, 1.62) * .90 + .10 + (noise2(c * 4 + 3 + y * 2.5, s * 4 - y * 1.5) * .16 + noise2(c * 11 + y * 5, s * 11 + y * 3) * .06 + noise2(c * 26 - y * 7, s * 26 + y * 9) * .022) * (1 - y) * (.4 + y); p.setX(i, c * 230 * k); p.setZ(i, s * 230 * k); p.setY(i, y * 180 + (y > .985 ? noise2(c * 3, s * 3) * 16 : 0)); } vg.computeVertexNormals();
    const [vx, , vz] = dirOf(VOL, 0), vol = new THREE.Mesh(vg, rockMat({ color: '#6d5e55', mossK: .25 })); vol.position.set(vx * 470, -20, vz * 470); w.add(vol, panache(vx * 470, 152, vz * 470, 210));
    const wat = water({ terrain: T, level: -.55, R: 160, wave: .03, reflect: true, colorDeep: '#27402f', foam: .5 }); w.add(wat); w.pre.push(wat.pre);
    const wm = barkMat({ tex: { nom: 'ecorce_pin', teinte: '#6b5a48', force: .75 }, color: '#6b5642', mossK: .35, tour: 3, long: 3 }), far = (x, z, y, s) => y > .3 && s < .24, vue = (x, z) => ecart(x, z, YAW) > .50; // trouée : volcan et étoile restent visibles au départ
    const ara = [4, 5, 7].map(s => tree({ shape: 'araucaria', h: 21 + s, seed: s, r: .62, lean: .02, density: 1.05 }));
    const pc = place({ n: 138, R: 147, r0: 104, seed: 3, T, min: 5.5, test: (x, z, y, s) => (vue(x, z) || ecart(x, z, VOL) > .22 && ecart(x, z, VOL) < .4) && far(x, z, y, s * .6), sMin: .75, sMax: 1.35 }), pa = place({ n: 84, R: 112, r0: 26, seed: 8, T, min: 8, test: (x, z, y, s) => vue(x, z) && far(x, z, y, s) && fbm2(x * .025 + 9, z * .025, 3) > -.10, sMin: .75, sMax: 1.3 });
    w.solid(pc, .75); w.solid(pa, .85);
    poser(w, 'sapin', pc, { ech: 2.3, sink: .1, detail: .42, clair: 1.2, clairLoin: .7, trans: .15, vent: .06, reflet: false }); // cyprès et séquoias du fond : conifères scannés
    w.add(forest(ara, pa, wm, leafMat({ tex: 'needle', color: '#4d6f2e', color2: '#7f8c42', wind: .25, h: 18 })));
    const py = place({ n: 120, R: 120, r0: 9, seed: 5, T, min: 4, test: far, sMin: .7, sMax: 1.5 }); w.solid(py.filter(i => i.s > 1), .3);
    w.add(forest([tree({ shape: 'cycad', h: 2.9, r: .24, seed: 2 }), tree({ shape: 'cycad', h: 2.3, r: .22, seed: 6 })], py, wm, leafMat({ tex: 'palm', color: '#56792c', color2: '#99a344', wind: .12, h: 2 })));
    const nr = o => { o.traverse(m => { m.userData.noReflect = true; }); return o; }; // sous-bois absent des reflets : invisible à l'œil, ~30 appels de moins
    // tapis de fougères scannées (l'herbe n'existe pas encore ici) : nappes denses, clairières de litière
    const fou = place({ n: 9000, R: 100, r0: 3.4, seed: 21, T, min: .62, test: (x, z, y, s) => y > -.2 && s < .3 && smooth(-.18, .16, fbm2(x * .045, z * .045, 3)) * .9 + .05, sMin: .6, sMax: 1.7 });
    pa.forEach((t, i) => { for (let k = 0; k < 5; k++) { const a = k * 1.26 + i, d = (.95 + .35 * ((i * 7 + k * 3) % 5) / 5) * t.s, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; fou.push({ x, z, y: T.hAt(x, z), ry: a * 3, s: .8 + .15 * ((i + k) % 5), r: ((i * 13 + k * 29) % 97) / 97 }); } }); // fougères au pied des troncs
    poser(w, 'fougere', fou, { ech: 1.45, sink: .03, align: T, tilt: .15, detail: .6, loin: 95, ombre: false, reflet: false, teinte: .4, clair: 1.35 });
    // premiers buissons à fleurs (magnolias) : les fleurs viennent d'être inventées
    w.add(nr(scatter(bush({ n: 26, R: 1.0, seed: 3 }), leafMat({ tex: 'broad', color: '#3f6428', color2: '#6f8a3c', wind: .08, h: 2 }), place({ n: 60, R: 112, r0: 12, seed: 61, T, min: 5, test: far, sMin: .8, sMax: 1.7 }), { sectors: 4 })));
    // rochers et bois mort scannés
    const ro = place({ n: 46, R: 112, r0: 10, seed: 41, T, min: 5, test: (x, z, y, s) => y > -.9 && s < .4, sMin: .35, sMax: 1.5 }), tr = place({ n: 10, R: 92, r0: 15, seed: 47, T, min: 20, test: (x, z, y, s) => y > -.1 && s < .16, sMin: 1.3, sMax: 2.5 });
    w.solid(ro.filter(i => i.s > .6), 1.15); for (const i of tr) for (const k of [-1.3, 0, 1.3]) w.solid([{ x: i.x + Math.cos(i.ry) * k * i.s, z: i.z - Math.sin(i.ry) * k * i.s, s: i.s }], .32);
    poser(w, 'rochers_moussus', ro, { v: [0, 2], sink: .32, align: T, tilt: .35, couleur: '#7d7263', force: .35, reflet: false }); poser(w, 'troncs_morts', tr, { v: [0], sink: .16, align: T, reflet: false });
    w.add(dust({ n: 700, box: [46, 16, 46], size: .04, color: '#ffe9b8', alpha: .5, additive: true, vel: [.25, .03, .12], sway: .5, glow: .8 }));
    w.aster = etoile(); w.add(w.aster.mesh);
    w.spawnOK = (x, z) => T.hAt(x, z) > -.15; w.start = [0, 0]; w.startYaw = YAW + .78; /* droit devant : la terre ferme, le lac et le volcan restent à côté */
  },
  update(w, dt, t, g) { const A = w.aster; if (A && g && !A.off) A.set(g.growth ?? 0); }
};
