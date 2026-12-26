// Cellules de l'étape « eucaryote » : amibe (joueur), bactéries, spirochète, mitochondrie dorée, cilié géant.
// Surfaces analytiques déformées sur GPU + cytoplasme volumétrique. Même interface que Creature (obj, P, fx, tint, act, update, dispose).
import * as THREE from '../../vendor/three.module.js';
import { shader, ATMOS } from '../core/shade.js';
import { clamp, lerp, smooth, damp, rng, angDiff } from '../core/noise.js';
import { LUM, PRE, matPiece, matFouet, poser, surSphere, plaque, dome, crochet, fouets } from './parures.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), TAU = Math.PI * 2, rnd = (a, b) => a + (b - a) * Math.random();
const t1 = V3(), t2 = V3(), t3 = V3(), M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), geos = new Map();
const geo = (k, f) => { if (!geos.has(k)) { const g = f(); g.userData.keep = true; geos.set(k, g); } return geos.get(k); };

/** Corps de la métamorphose (vrai SDF) : même silhouette que l'amibe du jeu. */
export const eucaryote = {
  id: 'eucaryote', file: 'cellules', skin: 'gel', col: '#d3c49c', rough: .3, res: 84, k: .34, bump: .5, detail: .5, rim: 1.3, aquatic: true, preview: { mode: 'swim' },
  anim: { wave: { amp: .10, freq: .5, lag: .9, headAmp: .5, axis: 'y' } },
  traits: { muscles: { nom: 'Flagelle et cils', effet: 'Tu nages plus vite' }, machoire: { nom: 'Filopodes', effet: 'De longs doigts : tu attrapes de plus loin' }, peau: { nom: 'Écailles de silice', effet: 'Une blessure de plus avant de mourir' }, sens: { nom: 'Tache oculaire', effet: 'Tu distingues la lumière, et tes proies' }, camouflage: { nom: 'Pigments verts', effet: 'Les chasseurs te voient de moins loin' }, metabo: { nom: 'Gouttes de graisse', effet: 'Chaque repas te fait grossir davantage' } },
  variante(m) { return m.camouflage ? { col: ['#a9b27c', '#8fa65c', '#74973f'][m.camouflage - 1] } : {}; },
  build(c) {
    const m = c.mut || {}, G = 1 + .07 * (m.metabo || 0); c.bone('root', null, [0, 0, 0]); c.ell([0, 0, -.05], [.80 * G, .54 * G, .95 * G], { bone: 'root' });
    c.tube([[0, 0, .3, .5], [.10, .04, .95, .30], [.06, 0, 1.34, .17]], { bones: ['f0', 'f1'], parent: 'root', k: .3 });
    const pod = (a, l, r, y = 0) => { const s = Math.sin(a), k = Math.cos(a); c.tube([[s * .4, y * .3, k * .4, r * 1.5], [s * (.4 + l * .6), y * .8, k * (.4 + l * .6), r], [s * (.4 + l), y, k * (.4 + l), r * .6]], { bone: 'root', k: .28 }); };
    pod(.75, .85, .20, .08); pod(-.95, .75, .22, -.05); pod(1.9, .6, .19, .02); pod(-2.1, .62, .18, .1); pod(3.0, .75, .20); c.front = ['f0', 'f1'];
    for (let f = 0; f < (m.muscles || 0); f++) { const P = [], x0 = (f - (m.muscles - 1) / 2) * .34; for (let i = 0; i < 12; i++) { const u = i / 11; P.push([x0 * (1 + u) + Math.sin(u * 11 + f) * .20 * Math.min(1, u * 3), .08 + Math.cos(u * 6) * .05, -.8 - u * 2.0, .062 - .03 * u]); } c.tube(P, { bone: 'root', seg: 2, k: .05, col: '#e6dcc0' }); }
    if (m.muscles) for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; c.tube([[Math.cos(a) * .74, Math.sin(a) * .5, -.25, .032], [Math.cos(a) * 1.0, Math.sin(a) * .74, -.48, .022]], { bone: 'root', seg: 1, k: .02, col: '#e6dcc0' }); }
    if (m.machoire) for (let i = 0; i < 5 + 2 * m.machoire; i++) { const a = i * 2.4, e = .25 + .5 * ((i * .618) % 1), l = 1.45 + .22 * m.machoire, x = Math.cos(a) * Math.sin(e), y = Math.sin(a) * Math.sin(e) * .7, z = Math.cos(e); c.tube([[x * .8, y * .8, z * .8, .062], [x * l, y * l, z * l, .034]], { bone: 'root', seg: 2, k: .04, col: '#ece2c6' }); }
    if (m.peau) for (let i = 0; i < 64; i++) { const u = 1 - 2 * (i + .5) / 100, q = Math.sqrt(1 - u * u), a = i * 2.39996; c.ell([Math.cos(a) * q * .80 * G, Math.sin(a) * q * .56 * G, -.05 - u * .97 * G], [.13, .13, .13], { bone: 'root', k: .008, col: '#dfe4d8' }); }
    if (m.sens) for (let i = 0; i < m.sens; i++) c.ell([(i - (m.sens - 1) / 2) * .34, .47, .34], [.13, .10, .13], { bone: 'root', k: .012, col: '#d8401c' });
  }
};
export default eucaryote;

/** Base commune : horloge, actions, uniformes d'effet. */
class Vivant {
  constructor(id, ext) { this.spec = { id }; this.P = { ext }; this.obj = new THREE.Group(); this.fx = { value: new THREE.Vector4(0, 0, 0, 0) }; this.tint = { value: C('#ffe2a0') }; this.acts = []; this.t = rnd(0, 30); this.sp = 0; this.mats = []; this.un = { uFx: this.fx, uTint: this.tint, uT: { value: this.t } }; }
  mat(o) { const m = shader({ ...o, uniforms: { ...this.un, ...(o.uniforms || {}) } }); this.mats.push(m); return m; }
  mesh(g, m, order = 0, par = this.obj) { const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = order; par.add(x); return x; }
  act(name, dur = .5) { this.acts = this.acts.filter(a => a.name !== name); const a = { name, t: 0, dur }; this.acts.push(a); return a; }
  actT(name) { const a = this.acts.find(a => a.name === name); return a ? clamp(a.t / a.dur) : -1; }
  tickBase(dt, s) { this.t += dt; for (let i = this.acts.length - 1; i >= 0; i--) { const a = this.acts[i]; a.t += dt; if (a.t >= a.dur) this.acts.splice(i, 1); } const v = s.vel ? Math.hypot(s.vel.x, s.vel.z) : 0; this.v = v; this.sp = damp(this.sp, v / (this.P.ext * this.obj.scale.x || 1), 6, dt); }
  dispose() { this.obj.removeFromParent(); this.mats.forEach(m => m.dispose()); }
}

// ————————————————————————————————— géométries
const fuse = L => { let nv = 0, ni = 0; for (const g of L) { nv += g.attributes.position.count; ni += g.index.count; } const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), K = new Float32Array(nv * 4), I = new Uint32Array(ni); let v = 0, i = 0; for (const g of L) { P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); K.set(g.attributes.aK.array, v * 4); for (const x of g.index.array) I[i++] = x + v; v += g.attributes.position.count; } const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('aK', new THREE.BufferAttribute(K, 4)); o.setIndex(new THREE.BufferAttribute(I, 1)); return o; };
const tag = (g, k, s = 0, ph = 0) => { const n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([k, s, ph, 0], i * 4); g.setAttribute('aK', new THREE.BufferAttribute(a, 4)); return g; };
/** tube paramétrique : position = section unité, aK = (genre, s, phase, 0) */
const ptube = (ns, nr, k, ph = 0) => { const P = [], K = [], I = []; for (let i = 0; i <= ns; i++) for (let j = 0; j <= nr; j++) { const a = j / nr * TAU; P.push(Math.cos(a), Math.sin(a), 0); K.push(k, i / ns, ph, 0); if (i < ns && j < nr) { const q = i * (nr + 1) + j; I.push(q, q + 1, q + nr + 1, q + 1, q + nr + 2, q + nr + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4)); g.setIndex(I); return g; };
const chapeletGeo = () => { const L = [], n = 7, r = .165; for (let i = 0; i < n; i++) { const g = new THREE.SphereGeometry(r * (i % 6 === 0 ? .9 : 1), 22, 16); g.scale(1, 1, .92); const pair = (i % 2 ? -.018 : .018); g.translate(0, 0, (i - (n - 1) / 2) * r * 1.66 + pair); L.push(tag(g, 0, i / (n - 1), i)); } return fuse(L); };
const batonGeo = () => { const b = new THREE.CapsuleGeometry(.17, .62, 10, 24, 14).rotateX(Math.PI / 2); return fuse([tag(b, 0, .5), ...[0, 1, 2, 3, 4].map(i => ptube(40, 5, 1, i / 5 * TAU))]); };
const mitoGeo = () => fuse([tag(new THREE.CapsuleGeometry(.25, .56, 14, 32, 22).rotateX(Math.PI / 2), 0, .5)]);

// ————————————————————————————————— bactéries
const MV = /* glsl */`attribute vec4 aK; uniform float uT; uniform vec4 uW,uF; varying vec3 vP,vN,vL; varying vec4 vK;
void main(){ vec3 p=position,n=normal; vK=aK; vL=position;
 if(aK.x<.5){ float s=p.z*uW.y; p.x+=uW.x*(sin(s+uT*uW.z)+.6*sin(s*.5-uT*uW.z*.4)); p.y+=uW.x*.7*cos(s*.8+uT*uW.z*.8); p.x+=uW.w*p.z*p.z; n.z-=uW.w*2.*p.z*n.x; }
 else if(aK.x<1.5){ float s=aK.y,ph=s*uF.z-uT*uF.w+aK.z*.35,A=uF.y*smoothstep(0.,.4,s); vec2 o=vec2(cos(aK.z),sin(aK.z))*(.12-.06*s); vec3 c=vec3(cos(ph)*A+o.x,sin(ph)*A+o.y,-.34-s*uF.x); n=position; p=c+n*.0135*(1.-s*.65); vL=vec3(0.,0.,s); }
 else { float s=aK.y,z=(s-.5)*uF.x,e=smoothstep(0.,.14,s)*smoothstep(1.,.86,s),ph=z*uF.z-uT*uF.w,A=uF.y*(.3+.7*e); vec3 c=vec3(cos(ph)*A,sin(ph)*A,z); c.x+=.09*sin(z*1.6+uT*2.6); c.y+=.05*cos(z*1.9+uT*2.1); vec3 T=normalize(vec3(-sin(ph)*A*uF.z,cos(ph)*A*uF.z,1.)),N=vec3(cos(ph),sin(ph),0.),B=cross(T,N); n=N*position.x+B*position.y; p=c+n*.066*sqrt(clamp(s*(1.-s)*16.,0.02,1.)); vL=vec3(position.xy*.06,z); }
 vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w; }`;
const MF = /* glsl */`varying vec4 vK; ${LUM} uniform vec3 uCol,uCol2; uniform float uGl;
 void main(){ lum(); vec4 g=texture(uN3,vL*1.6+vK.z*.13),g2=texture(uN3,vL*4.5+vK.z*.3); float flag=step(.5,vK.x)*step(vK.x,1.5);
  #ifdef MITO
   float zz=vL.z*30.+sin(vL.x*7.+vL.y*5.)*1.1+(g.r-.5)*3.; float band=smoothstep(.15,.95,abs(sin(zz))); float side=smoothstep(-.12,.16,vL.x*sign(sin(zz*.5))+.05); float pu=.8+.2*sin(uT*3.4); float cr=band*mix(.35,1.,side)*smoothstep(.1,.75,nv_);
   vec3 c=mix(uCol*.42,uCol2,cr)*(.55+.35*g2.a+uGl*pu*(.22+.55*cr)); float dm=smoothstep(.05,.14,nv_)*smoothstep(.32,.20,nv_); c*=1.-.45*dm; c+=uCol*fr_*(.75+.6*uGl*pu); c+=mouille(1.); c=effets(c); gl_FragColor=vec4(atmos(c,vP),1.);
  #else
  amb_=gris(amb_,.45); vec4 g3=texture(uN3,vL*9.+vK.z*.7); float gra=smoothstep(.48,.68,g2.a)*.6+smoothstep(.5,.72,g3.a)*.5, fib=smoothstep(.14,.03,texture(uN3,vL*3.1+g.r*.4).b); float core=smoothstep(.45,.95,nv_+(g.r-.5)*.9);
  vec3 c=mix(uCol2,uCol,clamp(.25+gra*.6+(g.r-.5)*.9,0.,1.)); c=mix(c,mix(uCol,vec3(1.,.98,.9),.45),fib*core*.55); float l1=smoothstep(.20,.05,nv_),gap=smoothstep(.10,.22,nv_)*smoothstep(.42,.28,nv_); c*=1.-.5*gap;
  vec3 o=c*(amb_*1.25+sun_*(.10+.42*wr_*wr_+.24*back_)); o+=mix(uCol,vec3(1.),.3)*l1*(amb_*1.1+sun_*(.12+.3*back_)); o+=mouille(1.1); o+=c*uGl*.6; if(flag>.5) o=mix(uCol,vec3(1.,.97,.9),.45)*(amb_*1.3+sun_*(.14+.25*wr_+.25*back_));
  o=effets(o); float a=flag>.5?.85*(1.-vK.y*.6):mix(.9,1.,clamp(fr_*1.4+core*.3,0.,1.)); gl_FragColor=vec4(atmos(o,vP),a);
  #endif
 }`;

class Microbe extends Vivant {
  constructor(id, ext, g, o) { super(id, ext); this.o = o; this.m = this.mat({ transparent: true, depthWrite: true, defines: o.mito ? { MITO: 1 } : {}, uniforms: { uCol: { value: C(o.col) }, uCol2: { value: C(o.col2) }, uGl: { value: o.glow ?? 0 }, uW: { value: new THREE.Vector4(...(o.wave || [0, 1, 1, 0])) }, uF: { value: new THREE.Vector4(...(o.flag || [1, .1, 10, 10])) } }, vertexShader: MV, fragmentShader: MF }); this.body = this.mesh(geo(id, g), this.m, 1); this.roll = rnd(0, 6); }
  update(dt, s = {}) { this.tickBase(dt, s); this.un.uT.value += dt * (1 + Math.min(3, this.sp * (this.o.rush ?? .8))); this.roll += dt * (this.o.spin ?? .3) * (1 + this.sp); this.body.rotation.z = this.roll; const h = this.actT('hit'); this.body.rotation.x = h >= 0 ? Math.sin(h * 20) * (1 - h) * .5 : 0; }
}
/** coques en chapelet : lentes, faciles */
export class Chapelet extends Microbe { constructor() { super('chapelet', 2, chapeletGeo, { col: '#86bfae', col2: '#1d4f4e', wave: [.085, 3.1, 1.6, 0], glow: .05, spin: .25 }); } }
/** bâtonnet flagellé : rapide, zigzague */
export class Batonnet extends Microbe { constructor() { super('baton', 1.35, batonGeo, { col: '#e0a878', col2: '#6e3220', wave: [.014, 4, 5, .12], flag: [1.25, .085, 15, 13], glow: .05, spin: 1.6, rush: 1.2 }); } }
/** spirochète : tire-bouchon, très rapide */
export class Spiro extends Microbe { constructor() { super('spiro', 2.7, () => fuse([ptube(190, 9, 2)]), { col: '#d3a6cf', col2: '#5a2c66', flag: [2.7, .17, 11.5, 9], glow: .08, spin: 0, rush: 1.6 }); } }

const HALO = o => ({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uCol: { value: C(o.col) }, uS: { value: o.size }, uK: { value: o.k ?? 1 } }, depthTest: !o.dedans, vertexShader: `uniform float uS; varying vec2 vU; varying vec3 vP; void main(){ vU=position.xy; vec4 c=modelMatrix*vec4(0.,0.,0.,1.); float s=length(modelMatrix[0].xyz)*uS; vP=c.xyz; vec4 mv=viewMatrix*c; mv.xy+=position.xy*s; mv.z+=s*.34; gl_Position=projectionMatrix*mv; }`, fragmentShader: `varying vec2 vU; varying vec3 vP; ${ATMOS} uniform vec3 uCol; uniform float uK,uT; void main(){ float r=length(vU); if(r>1.) discard; float a=atan(vU.y,vU.x); float ray=.75+.25*sin(a*7.+uT*.6)*sin(a*3.-uT*.4); float k=(exp(-r*r*9.)*.8+exp(-r*3.4)*.30*ray)*smoothstep(1.,.6,r); gl_FragColor=vec4(uCol*k*uK*(.85+.15*sin(uT*3.4))*mix(atmosT(vP),1.,.55),1.); }` });
/** LA bactérie dorée : future mitochondrie */
export class Mito extends Microbe {
  constructor(o = {}) { super('mito', 1.06, mitoGeo, { mito: true, col: '#ffb02e', col2: '#ffdf86', glow: o.glow ?? 1, wave: [.02, 5, 3, .16], spin: .5 }); this.halo = this.mesh(geo('plan', () => new THREE.PlaneGeometry(2, 2)), this.mat(HALO({ col: '#ffb63e', size: o.halo ?? 1.9, k: o.haloK ?? .8, dedans: o.dedans })), 7); }
}

// ————————————————————————————————— amibe
const NL = 9, NM = 5;
const SURF = /* glsl */`uniform vec4 uL[${NL}]; uniform float uLk[${NL}]; uniform vec4 uCup,uAx; uniform float uT,uCupR;
float rad(vec3 d){ float r=1./length(d/uAx.xyz); r+=.05*sin(d.x*4.2+uT*1.1+1.7*sin(d.z*3.1-uT*.7))+.035*sin(d.z*6.3-uT*1.4+2.*sin(d.y*4.+uT*.5))+uAx.w*sin(d.z*9.-uT*14.)*.06;
 float s=0.; for(int i=0;i<${NL};i++) s+=uL[i].w*exp((dot(d,uL[i].xyz)-1.)*uLk[i]);
 if(uCup.w>.001){ float th=acos(clamp(dot(d,uCup.xyz),-1.,1.)),a=(th-uCupR)/.19; s=s*(1.-.6*uCup.w*exp(-th*th*1.5))+uCup.w*(exp(-a*a)*.95-exp(-th*th*14.)*.42); }
 return max(r+s,.16); }`;
const AV = /* glsl */`varying vec3 vP,vN,vL; ${SURF} void main(){ vec3 d=normalize(position),a1=normalize(cross(d,abs(d.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),a2=cross(d,a1); vec3 p=d*rad(d),a=normalize(d+a1*.02),b=normalize(d+a2*.02); vec3 n=normalize(cross(a*rad(a)-p,b*rad(b)-p)); if(dot(n,d)<0.) n=-n; vL=p; vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w; }`;
const AF = /* glsl */`${LUM.replace('uniform float uT;', '')} ${SURF} uniform vec3 uCamL,uSolL,uEcto,uEndo,uRim,uFlow; uniform vec4 uNuc; uniform vec4 uM[${NM}],uVi[5]; uniform float uDe;
 #if NG>0
 uniform vec4 uGr[NG];
 #endif
 float h12(vec2 p){ return fract(52.9829*fract(dot(p,vec2(.06711,.005837)))); }
 #define TX(P,K) textureLod(uN3,P,max(0.,log2(pf*K)))
 void main(){ lum();
 #ifdef DOS
  float f=pow(1.-nv_,3.); vec3 c=uRim*f*(amb_*1.2+sun_*.25); gl_FragColor=vec4(atmos(c,vP)*f*.2,f*.12);
 #else
  amb_=mix(amb_,vec3(dot(amb_,vec3(.40))),.62); // micro-relief de membrane
  vec4 bn=texture(uN3,vL*.9+uFlow*.3); vec3 g=vec3(dFdx(bn.r),dFdy(bn.r),0.); N_=normalize(N_-(g.x*normalize(dFdx(vP))+g.y*normalize(dFdy(vP)))*1.5); nv_=max(dot(N_,V_),0.); fr_=pow(1.-nv_,2.2);
  vec3 ro=vL,rd=normalize(vL-uCamL),oc=ro-uNuc.xyz; float b=dot(oc,rd),h=b*b-dot(oc,oc)+uNuc.w*uNuc.w,tm=h>0.&&-b>0.?-b-sqrt(h):4.;
  float st=.135,j=.35+.3*h12(gl_FragCoord.xy),T=1.,pf=length(fwidth(vL))*45.; vec3 A=vec3(0.),sl=normalize(uSolL); float cl=1.; // fenêtres : on voit la proie dans sa vacuole et les mitochondries
  for(int m=0;m<5;m++){ if(uVi[m].w>.001){ vec3 e=uVi[m].xyz-ro; float q=length(e-rd*dot(e,rd))/uVi[m].w; cl=min(cl,mix(.10,1.,smoothstep(.80,1.25,q))); } if(uM[m].w>.001){ vec3 e=uM[m].xyz-ro; cl=min(cl,mix(.28,1.,smoothstep(.16,.30,length(e-rd*dot(e,rd))))); } }
  for(int i=0;i<17;i++){ float t=(float(i)+j)*st+.01; if(t>tm) break; vec3 p=ro+rd*t; float l=length(p),q=l/rad(p/l); if(q>1.){ if(i>1) break; continue; }
   float en=smoothstep(.96,.74,q); vec3 w=p*.62-uFlow; vec4 n=TX(w,.62),n2=TX(p*2.3-uFlow*2.2,2.3),n3=TX(p*5.2-uFlow*3.6,5.2);
   float gr=smoothstep(.48,.64,n2.a)*1.1+smoothstep(.54,.70,n3.a)*.35,ves=smoothstep(.27,.19,TX(p*1.35-uFlow*1.6+.3,1.35).g)*en,nu=smoothstep(.34,.62,n.r*.7+n2.r*.3),ret=smoothstep(.12,.02,TX(p*1.5-uFlow*1.4+n.r*.3,1.5).b)*en;
   float dic=n2.a-TX((p+sl*.035)*2.3-uFlow*2.2,2.3).a+.3*(n3.a-TX((p+sl*.018)*5.2-uFlow*3.6,5.2).a); float wl=.5+.5*dot(p/max(l,.05),sl);
   vec3 li=amb_*(1.+.5*wl)+sun_*(.10+.36*wl*wl+.32*back_); vec3 c=mix(uEcto,uEndo*(.30+.85*gr+.30*nu),en*(.45+.55*nu)); c=mix(c,uEndo*vec3(.42,.30,.24),ves*.9); c+=uEndo*ret*.35; c*=li*(1.+2.*dic*en);
   float de=(.10+en*(.35+1.15*nu+1.5*gr)+ret*1.4+ves*3.)*st;
   vec3 em=vec3(0.); float vd=0.; for(int m=0;m<5;m++) if(uM[m].w>.001){ vec3 e=p-uM[m].xyz; float d2=dot(e,e); em+=vec3(1.,.52,.10)*uM[m].w*(.75*exp(-d2*13.)+.24*exp(-d2*2.6)); vd=max(vd,exp(-d2*7.)); }
   de*=uDe*cl*(1.-.85*vd);
   #if NG>0
   for(int m=0;m<NG;m++){ vec3 e=p-uGr[m].xyz; float lu=length(e)/uGr[m].w; if(lu<1.){ float wu=.5+.5*dot(e/(uGr[m].w*max(lu,.1)),sl); c=mix(vec3(.50,.25,.03),vec3(1.,.70,.20),.35+.65*wu)*(li*(.6+.9*wu*wu)+.06)*(1.-.4*smoothstep(.72,1.,lu)); de=4.*cl; } }
   #endif
   float k=1.-exp(-de); A+=T*(k*c+em*st*1.05); T*=1.-k; if(T<.08) break; }
  float a=1.-T; vec3 c=A; // membrane : fine, humide, sans liseré de verre
  float rim=pow(1.-nv_,2.6),l1=smoothstep(.30,.06,nv_); vec3 rc=mix(uRim,uEcto,.35); c+=rc*(rim*.42+l1*.22)*(amb_*1.25+sun_*(.14+.35*back_+.15*wr_)); c+=uRim*smoothstep(.55,.72,texture(uN3,vL*6.).a)*.08*(amb_+sun_*.3); vec3 fi=mouille(.55); c+=fi; float al=clamp(a+rim*.45+l1*.25+dot(fi,vec3(.33))*.5+.10,0.,1.);
  c+=uTint*uFx.y*(fr_*2.4+.25)+vec3(1.,.2,.1)*uFx.x*(.35+fr_); c=mix(c,uTint*1.5,uFx.w); al=mix(al,1.,uFx.w);
  gl_FragColor=vec4(atmos(c/max(al,.05),vP)*al,al);
 #endif
 }`;
const OV = `varying vec3 vP,vN,vL; void main(){ vL=position; mat4 m=modelMatrix;\n#ifdef USE_INSTANCING\n m=modelMatrix*instanceMatrix;\n#endif\n vec4 w=m*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(m)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`;

const SOLA = SURF.replace('uniform float uT,uCupR;', 'uniform float uCupR;') + ' vec3 surf(vec3 b){ vec3 d=normalize(b); return d*rad(d); }';
export class Amibe extends Vivant {
  constructor(m = {}, spec = eucaryote) {
    super('eucaryote', 2.5); this.spec = spec; this.m = m; this.kG = 1 + .07 * (m.metabo || 0); const u = this.U = { uL: { value: [...Array(NL)].map(() => new THREE.Vector4(0, 0, 1, 0)) }, uLk: { value: new Float32Array(NL).fill(7) }, uCup: { value: new THREE.Vector4(0, 0, 1, 0) }, uCupR: { value: .62 }, uAx: { value: new THREE.Vector4(.74, .52, .86, 0) }, uCamL: { value: V3() }, uSolL: { value: V3(.3, .9, .3) }, uBend: { value: 0 }, uFlow: { value: V3() }, uNuc: { value: new THREE.Vector4(0, 0, 0, .3) }, uM: { value: [...Array(NM)].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uVi: { value: [...Array(5)].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uDe: { value: 2.5 }, uEcto: { value: C('#a3b3b4') }, uEndo: { value: C('#c2b3a6') }, uRim: { value: C('#e4ece2') } };
    const NGR = m.metabo ? 4 + 3 * m.metabo : 0; if (NGR) { const g = rng(8); u.uGr = { value: [...Array(NGR)].map((_, i) => { const a = i * 2.4 + .5, q = .34 + .26 * g(); return new THREE.Vector4(Math.sin(a) * q, .08 + (g() - .3) * .26, Math.cos(a) * q * 1.15 - .1, .10 + .07 * g() + .012 * m.metabo); }) }; } const bg = geo('amibe', () => { const g = new THREE.BoxGeometry(2, 2, 2, 52, 52, 52); return g; }), wake = m => { m.onBeforeRender = (r, s, cam) => { u.uCamL.value.copy(cam.position); m.worldToLocal(u.uCamL.value); u.uSolL.value.set(.3, .9, .3).transformDirection(M4.copy(m.matrixWorld).invert()); }; return m; };
    this.back = this.mesh(bg, this.mat({ ...PRE, side: THREE.BackSide, depthWrite: false, defines: { DOS: 1, NG: 0 }, uniforms: u, vertexShader: AV, fragmentShader: AF }), 2);
    this.skin = wake(this.mesh(bg, this.mat({ ...PRE, side: THREE.FrontSide, depthWrite: true, defines: { NG: NGR }, uniforms: u, vertexShader: AV, fragmentShader: AF }), 4));
    // noyau
    const sg = geo('boule', () => new THREE.SphereGeometry(1, 44, 30));
    this.noyau = this.mesh(sg, this.mat({ vertexShader: OV, fragmentShader: `${LUM} void main(){ lum(); vec4 n=texture(uN3,vL*.55+.2),n2=texture(uN3,vL*1.9); float ch=smoothstep(.42,.62,n.r*.6+n2.r*.4); float po=smoothstep(.17,.05,texture(uN3,vL*1.25).g); vec3 V=V_; float nn=pow(max(dot(N_,normalize(V+vec3(.25,.35,0.))),0.),1.); float nu=smoothstep(.80,.93,nn+(n2.a-.5)*.10); vec3 c=mix(vec3(.13,.09,.16),vec3(.44,.34,.46),ch*.75+.35*n2.a); c=mix(c,vec3(.50,.24,.27)*(.75+.5*n2.a),nu*.9); amb_=gris(amb_,.5); vec3 o=c*(amb_*1.5+sun_*(.12+.34*wr_*wr_+.22*back_)); o*=.72+.5*nv_; o+=vec3(.62,.56,.70)*pow(1.-nv_,2.4)*(amb_*1.3+sun_*.25); o*=1.-.45*po; o+=mouille(.7); o=mix(o,uTint*1.4,uFx.w); gl_FragColor=vec4(o,1.); }` }), 0);
    // grains en courant (écoulement en fontaine)
    const N = 360, ig = new THREE.InstancedBufferGeometry(), s0 = new THREE.IcosahedronGeometry(1, 1), r = rng(5), a = new Float32Array(N * 4); ig.setAttribute('position', s0.attributes.position); ig.setAttribute('normal', s0.attributes.normal); for (let i = 0; i < N * 4; i++) a[i] = r(); ig.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); ig.instanceCount = N;
    this.gr = { uGo: { value: 0 }, uVe: { value: m.camouflage ? 1 : 0 }, uGs: { value: m.camouflage ? 1.35 + .3 * m.camouflage : 1 } }; this.grains = this.mesh(ig, this.mat({ uniforms: { ...this.gr, uAx: u.uAx }, vertexShader: `attribute vec4 aS; uniform float uGo,uGs; uniform vec4 uAx; varying vec3 vP,vN,vL; varying float vS; void main(){ float f=fract(aS.x+uGo*(.6+.8*aS.y))*6.2832; float rr=.34+.62*sqrt(fract(aS.y*5.3)); float sd=aS.z<.5?-1.:1.; vec3 c=vec3(sd*(.40-.27*cos(f))*rr*1.55,(aS.w-.5)*.75*(1.-rr*.5),-sin(f)*rr*1.05); c*=vec3(uAx.x,uAx.y*1.25,uAx.z)*1.05; c*=min(1.,.80/length(c/uAx.xyz)); float s=mix(.014,.052,pow(fract(aS.w*7.3),5.))*uGs; vL=position; vS=fract(aS.z*13.7); vec4 w=modelMatrix*vec4(c+position*s,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `varying float vS; ${LUM} uniform float uVe; void main(){ lum(); amb_=gris(amb_,.4); vec3 k=vS<.45?vec3(.62,.50,.33):vS<.8?vec3(.36,.30,.27):vec3(.78,.74,.62); k=mix(k,vS<.7?vec3(.20,.46,.08):vec3(.45,.62,.14),uVe); vec3 o=k*(amb_*1.4+sun_*(.35*wr_+.20))+k*fr_*sun_*.25+mouille(1.); gl_FragColor=vec4(mix(o,uTint*1.4,uFx.w),1.); }` }), 0);
    // vacuoles : 5 fixes + 1 pulsatile + 5 digestives
    this.vac = new THREE.InstancedMesh(geo('bulle', () => new THREE.SphereGeometry(1, 26, 18)), this.mat({ ...PRE, depthWrite: false, vertexShader: OV, fragmentShader: `${LUM} void main(){ lum(); float f=pow(1.-nv_,2.); amb_=gris(amb_,.5); vec3 c=vec3(.80,.86,.80)*f*(amb_*1.2+sun_*.25)+mouille(1.)+vec3(.6,.7,.66)*amb_*.10; float a=clamp(f*.6+.12,0.,1.); gl_FragColor=vec4(c*.8,a); }` }), 11); this.vac.frustumCulled = false; this.vac.renderOrder = 1; this.obj.add(this.vac);
    this.vs = [...Array(6)].map((_, i) => ({ a: i * 2.4 + 1, r: .42 + .2 * r(), y: (r() - .5) * .3, s: i === 5 ? .19 : .07 + .07 * r() }));
    const un = { ...this.un, ...u }; delete un.uFlow; const W = m.camouflage || 0; this.cN = [u.uEcto.value.clone(), u.uEndo.value.clone(), u.uRim.value.clone()]; if (W) { this.cN[0].lerp(C('#7fa860'), .35 + .15 * W); this.cN[1].lerp(C('#76903f'), .5 + .15 * W); this.cN[2].lerp(C('#cfe8a8'), .5); u.uEcto.value.copy(this.cN[0]); u.uEndo.value.copy(this.cN[1]); u.uRim.value.copy(this.cN[2]); }
    const P = (tpl, B, d) => { const x = this.mesh(poser(tpl, B), this.mat({ defines: { LIBRE: 1 }, ...matPiece(d, SOLA, un) }), 0); this.propres.push(x.geometry); return x; }, dir = (x, y, z, k) => { const n = V3(x, y, z).normalize(); return { p: n, n, k }; }; this.propres = [];
    if (m.muscles) { const v = m.muscles; this.fl = { value: new THREE.Vector4(0, .17, 10, 2.1 + .35 * v) }; this.mesh(fouets(v, v === 1 ? [0] : v === 2 ? [0, Math.PI] : [0, Math.PI, Math.PI / 2], 100, 8), this.mat(matFouet({ a: '#a89870', b: '#efe6cc' }, SOLA + ' vec3 racine(vec2 e){ vec3 d=normalize(vec3(e,-1.)); return d*rad(d)*.96; }', un, this.fl, { value: new THREE.Vector4(v > 1 ? .42 : 0, .036 + .004 * v, .30, 1) })), 0); P(crochet(.20 + .035 * v, .0062, .35, 1, 5, 8), surSphere(620 + 200 * v, (z, a) => z < .30 && z > -.97 && !(Math.sin(a) > .72 && z > -.30), { jit: .5 }).map(b => (b.t = V3(0, 0, -1), b)), { a: '#9c9172', b: '#f4eedb', sway: .01, onde: .16 }); }
    if (m.machoire) { const D = m.machoire; P(crochet(.72 + .20 * D, .019 + .002 * D, .34, 1.5, 7, 16), surSphere(90 + 30 * D, (z, a) => z > .52 && Math.sin(a) < .55, { jit: .8 }).map(b => (b.k[0] = .6 + .6 * b.k[1], b)), { a: '#b8ab88', b: '#f6efdc', sway: .13, relief: 6 }); }
    if (m.peau) { const A = m.peau, n = 210, q = rng(6), rp = Math.sqrt(4 * Math.PI / n / 2.6) * .80; P(plaque(rp, .020 + .013 * A, 8), surSphere(n, z => z < .22 + .10 * A && q() < .86 + .05 * A).map(b => (b.k[0] = .9 + .14 * b.k[1], b)), { a: '#eef0e4', b: '#8b9384', relief: 5 }); }
    if (m.sens) { const Y = m.sens, B = [...Array(Y)].map((_, i) => dir((i - (Y - 1) / 2) * .56, .9, .06, [1, i / 3, .5, 0])), r = .145 + .015 * Y; P(dome(r * 1.35, .35), B, { a: '#2a1410', b: '#59301e', relief: 10 }); P(dome(r, .75), B, { a: '#7a1608', b: '#ff5a1e', glow: .42, relief: 14 }); }
    this.food = []; this.mitos = []; this.lobes = [...Array(NL)].map((_, i) => ({ v: V3(), age: i / NL * 3, life: 0, amp: 0, k: 7, a: 0, now: 0 })); this.nPos = V3(0, .02, -.1); this.nVel = V3(); this.cupA = 0; this.yaw0 = 0; this.first = true; this.rip = 0; this.warm = 0;
  }
  /** point de bouche : vers la proie proche si elle n'est pas dans le dos */
  mouth(o, p) { const f = p.g?.nearFood; let a = p.yaw; if (f && f.pos) { const w = Math.atan2(f.pos.x - p.pos.x, f.pos.z - p.pos.z), d = angDiff(p.yaw, w); a = p.yaw + clamp(d, -1.7, 1.7); } return o.set(p.pos.x + Math.sin(a) * p.len * .34, p.pos.y, p.pos.z + Math.cos(a) * p.len * .34); }
  /** avale : la proie reste visible dans une vacuole et se dissout */
  addFood(c) { if (!c) return; if (this.food.length >= 5) this._drop(this.food[0]); c.obj.scale.setScalar(.3 / c.P.ext * 1.25); c.obj.rotation.set(rnd(-1, 1), rnd(0, 6), 0); c.mats.forEach(m => m.depthWrite = false); c.obj.traverse(o => { o.renderOrder = 1; }); this.obj.add(c.obj); this.food.push({ c, t: 0, a: Math.atan2(this.U.uCup.value.x, this.U.uCup.value.z), y: rnd(-.12, .12) }); this.rip = 1; }
  _drop(f) { f.c.dispose(); this.food = this.food.filter(x => x !== f); }
  addMito(first) { if (this.mitos.length >= NM) return; const c = new Mito({ dedans: true, halo: 1.7, haloK: first ? .6 : .38, glow: 1.15 }); this.obj.add(c.obj); c.halo.renderOrder = 6; this.mitos.push({ c, t: 0, a: this.mitos.length * 2.4 + .6, r: first ? .46 : .56, s: first ? .52 : .34, p: V3(0, 0, .6) }); this.rip = 1.4; }
  update(dt, s = {}) {
    this.tickBase(dt, s); const u = this.U, o = this.obj, sc = o.scale.x || 1, L = this.lobes, yaw = o.rotation.y, vel = s.vel, mv = clamp(this.sp * 1.1), eng = this.actT('engulf'), bite = this.actT('bite'), hit = this.actT('hit'), die = this.actT('die'); this.un.uT.value += dt * (1 + mv * .8);
    // appétit : direction de la proie
    let fd = 0, fa = 0; if (s.look) { t1.copy(s.look).sub(o.position); const d = Math.hypot(t1.x, t1.z) / (this.P.ext * sc); fa = Math.atan2(t1.x, t1.z); fd = smooth(2.6, .55, d) * (Math.abs(angDiff(yaw, fa)) < 2.2 ? 1 : .3); }
    this.fd = damp(this.fd || 0, fd, 7, dt); this.fa = this.fa === undefined ? yaw : this.fa + angDiff(this.fa, fd > .02 ? fa : yaw) * (1 - Math.exp(-9 * dt));
    const head = this.v > .15 && vel ? Math.atan2(vel.x, vel.z) : yaw;
    L.forEach((l, i) => {
      if (i === 0) { const a = this.fa - yaw; l.now = damp(l.now, .12 + this.fd * .95 + mv * .18, 7, dt); u.uL.value[0].set(Math.sin(a), 0, Math.cos(a), l.now * (1 - this.cupA * .8)); u.uLk.value[0] = lerp(5, 8.5, this.fd); return; }
      l.age += dt * (1 + mv * .5); if (vel) l.v.addScaledVector(vel, -dt / sc * .55); let a = Math.atan2(l.v.x, l.v.z); const beh = Math.abs(angDiff(head, a)); if (mv > .2 && beh > 2) l.age += dt * 1.6;
      if (l.age > l.life || this.first) { const side = i % 2 ? 1 : -1; a = mv > .25 ? head + side * rnd(.25, 1.15) : rnd(0, TAU); l.life = rnd(2.2, 4.2); l.age = this.first ? rnd(0, l.life) : 0; l.amp = rnd(.42, .95) * (i > 6 ? .55 : 1); l.k = rnd(9, 24); l.e = rnd(-.28, .32); l.now = this.first ? l.amp * .6 : 0; }
      l.v.set(Math.sin(a), 0, Math.cos(a)).multiplyScalar(1.3); const q = l.age / l.life, env = smooth(0, .32, q) * (1 - smooth(.6, 1, q)); l.now = damp(l.now, l.amp * env * (1 - this.cupA * .5), 9, dt); const b = a - yaw, ce = Math.cos(l.e || 0); u.uL.value[i].set(Math.sin(b) * ce, Math.sin(l.e || 0), Math.cos(b) * ce, l.now); u.uLk.value[i] = l.k; }); this.first = false;
    // gueule : s'ouvre (engulf), se referme (bite)
    let cup = 0; if (eng >= 0) cup = smooth(0, .16, eng) * (1 - smooth(.72, 1, eng)); if (bite >= 0 && eng < 0) cup = Math.max(cup, .5 * smooth(0, .15, bite) * (1 - smooth(.3, 1, bite))); this.cupA = damp(this.cupA, cup, 20, dt); const ca = this.fa - yaw; u.uCup.value.set(Math.sin(ca), 0, Math.cos(ca), this.cupA); u.uCupR.value = lerp(.36, .72, eng >= 0 ? 1 - smooth(.5, 1, eng) : .3);
    this.rip = damp(this.rip, hit >= 0 ? 1 : 0, 3, dt); const st = clamp(mv), br = Math.sin(this.t * 1.5) * .02; let k = 1; if (die >= 0) k = 1 - .45 * smooth(0, .8, die); k *= this.kG; u.uAx.value.set((.76 - .10 * st + br) * k, (.52 - .02 * st - br) * k, (.84 + .14 * st) * k, this.rip); if (this.fl) { this.fl.value.x += dt * (7 + 9 * st); this.fl.value.y = .13 + .06 * st; } u.uBend.value = damp(u.uBend.value, clamp(s.yawRate || 0, -3, 3) * -.10, 5, dt);
    u.uFlow.value.z += dt * (.05 + .32 * st); u.uFlow.value.x += dt * .02 * Math.sin(this.t * .3); this.gr.uGo.value += dt * (.045 + .16 * st);
    // noyau : inertie
    t2.set(-Math.sin(this.t * .5) * .06 + clamp(s.yawRate || 0, -3, 3) * .05, .02 + .03 * Math.sin(this.t * .7), -.10 - .10 * st - this.cupA * .1); this.nVel.addScaledVector(t2.sub(this.nPos), dt * 30); this.nVel.multiplyScalar(Math.exp(-5 * dt)); this.nPos.addScaledVector(this.nVel, dt); this.noyau.position.copy(this.nPos); this.noyau.scale.set(.30, .275, .31); this.noyau.rotation.set(this.t * .1, this.t * .16, 0); u.uNuc.value.set(this.nPos.x, this.nPos.y, this.nPos.z, .295);
    // vacuoles
    let n = 0; const put = (x, y, z, r) => this.vac.setMatrixAt(n++, M4.compose(t3.set(x, y, z), Q0, t2.setScalar(Math.max(.0001, r)))); this.vs.forEach((v, i) => { const a = v.a + this.t * .07 + Math.sin(this.t * .2 + i) * .3; if (i === 5) { const q = (this.t * .16) % 1, r = v.s * (q < .88 ? smooth(0, .88, q) * .9 + .1 : 1 - smooth(.88, .97, q) * .9); put(.16, .03, -.60, r); } else put(Math.sin(a) * v.r * 1.05, v.y, Math.cos(a) * v.r * 1.1 - .05, v.s); });
    for (const f of [...this.food]) { f.t += dt; const q = f.t / 6.5; if (q >= 1) { this._drop(f); continue; } const e = 1 - Math.exp(-f.t * 1.4), rr = lerp(.86, .46, e), a = f.a + e * 1.3 * (f.y > 0 ? 1 : -1) + f.t * .10, sz = (1 - smooth(.45, 1, q)) * .9 + .1; const x = Math.sin(a) * rr * .95, z = Math.cos(a) * rr; f.c.obj.position.set(x, f.y, z); f.c.obj.scale.setScalar(.46 / f.c.P.ext * sz); f.c.update(dt, {}); if (f.c.m?.uniforms) f.c.m.uniforms.uGl.value = .12; put(x, f.y, z, .25 * sz + .02); const vi = u.uVi.value[this.food.indexOf(f)]; if (vi) vi.set(x, f.y, z, .25 * sz + .02); }
    for (let i = this.food.length; i < 5; i++) u.uVi.value[i].w = 0;
    while (n < 11) put(0, 0, 0, 0); this.vac.instanceMatrix.needsUpdate = true;
    // mitochondries
    this.mitos.forEach((m, i) => { m.t += dt; const e = smooth(0, 1.8, m.t), a = [1.15, -1.25, 2.5, -2.4, .1][i] + .35 * Math.sin(this.t * .37 + i * 1.9); t1.set(Math.sin(a) * m.r, Math.sin(this.t * .5 + i * 2) * .05 + .20, Math.cos(a) * m.r * 1.05 + .06); m.p.lerp(t1, 1 - Math.exp(-dt * (m.t < 1.8 ? 1.5 : 5))); m.c.obj.position.copy(m.p); m.c.obj.rotation.set(.25 * Math.sin(this.t + i), a + 1.57, 0); m.c.obj.scale.setScalar(m.s * lerp(1.5, 1, e)); m.c.update(dt, {}); u.uM.value[i].set(m.p.x, m.p.y, m.p.z, (i ? .55 : 1) * (.8 + .2 * Math.sin(this.un.uT.value * 3.4)) * lerp(4, 1, e)); });
    const w = this.mitos.length ? 1 : 0; if (this.warm !== w) { this.warm = damp(this.warm, w, 1.2, dt); if (Math.abs(this.warm - w) < .01) this.warm = w; u.uEndo.value.copy(this.cN[1]).lerp(C2, this.warm * .5); u.uRim.value.copy(this.cN[2]).lerp(C3, this.warm * .6); }
  }
  dispose() { this.food.forEach(f => f.c.dispose()); this.mitos.forEach(m => m.c.dispose()); this.propres.forEach(g => g.dispose()); this.vac.dispose(); super.dispose(); }
}
const C2 = C('#f3cf8c'), C3 = C('#fff1cf');

// ————————————————————————————————— cilié géant
const THR = .47, CR = (th, ph) => { // rayon étoilé ; axe +Z = bouche
  const s = Math.sin(th), c = Math.cos(th), ax = .50 + .03 * Math.sin(ph * 2 + 1), az = c > 0 ? .98 : 1.04; let r = 1 / Math.hypot(s / (ax * (c < 0 ? 1 - .22 * c * c : 1)), c / az); r += .035 * Math.sin(ph * 2 + c * 3) * s; const lip = Math.exp(-Math.pow((th - THR) / .10, 2)); r += lip * (.06 + .10 * Math.cos(ph)); if (th < THR) { const k = th / THR, w = Math.pow(k, 2.1); r = lerp(.20 + .05 * Math.sin(ph * 3), r, w); } return r; };
const CP = (th, ph, o = V3()) => { const r = CR(th, ph), s = Math.sin(th); return o.set(Math.sin(ph) * s * r, Math.cos(ph) * s * r, Math.cos(th) * r); };
const CN = (th, ph) => { const e = .012, a = CP(th, ph), b = CP(th + e, ph), c = CP(th, ph + e / Math.max(.05, Math.sin(th))); const n = b.sub(a).cross(c.sub(a)).normalize(); return n; };
const cilieGeo = () => { const nt = 120, np = 84, P = [], N = [], K = [], I = []; for (let i = 0; i <= nt; i++) { const x = i / nt, th = x < .42 ? THR * 1.25 * Math.pow(x / .42, .8) : lerp(THR * 1.25, Math.PI, (x - .42) / .58), t = clamp(th, .012, Math.PI - .012); for (let j = 0; j <= np; j++) { const ph = j / np * TAU, p = CP(t, ph), n = CN(t, ph); if (n.dot(p) < 0 && t > THR) n.negate(); P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); K.push(t, ph, 0, 0); if (i < nt && j < np) { const q = i * (np + 1) + j; I.push(q, q + np + 1, q + 1, q + 1, q + np + 1, q + np + 2); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4)); g.setIndex(I); return g; };
const cilsGeo = () => { const g = new THREE.InstancedBufferGeometry(), S = 5, v = [], ix = [], P = [], N = [], K = []; for (let i = 0; i <= S; i++) v.push(-1, i / S, 0, 1, i / S, 0); for (let i = 0; i < S; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const r = rng(4), add = (th, ph, len, fz, ty) => { const p = CP(th, ph), n = CN(th, ph); if (n.dot(p) < 0 && ty < .5) n.negate(); if (ty > .5) n.set(p.x, p.y, 0).normalize().multiplyScalar(.55).add(t1.set(0, 0, 1)).normalize(); P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); K.push(len, fz, ty, r()); };
  for (let j = 0; j < 62; j++) { const ph0 = j / 62 * TAU; for (let i = 0; i < 46; i++) { const th = lerp(THR + .13, Math.PI - .06, (i + r() * .5) / 46); if (Math.sin(th) < .35 && j % 2) continue; const ph = ph0 + (th - 1.5) * .28; add(th, ph, .105 * (.85 + .3 * r()) * (th > 2.9 ? 1.6 : 1), th * 15 + ph * 2, 0); } }
  for (let j = 0; j < 130; j++) { const ph = j / 130 * TAU; add(THR * 1.02, ph, .27, ph * 9, 1); add(THR * .86, ph + .02, .20, ph * 9 + 1.2, 1); } for (const [n, a, s] of [['aP', P, 3], ['aN', N, 3], ['aC', K, 4]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), s)); g.instanceCount = K.length / 4; return g; };
const CDEF = `uniform float uT,uGape; vec3 def(vec3 p){ float f=smoothstep(.05,.95,p.z); p.xy*=1.+f*uGape*.40+.03*sin(uT*1.7+p.z*3.); p.z-=f*uGape*.05; p.x+=.07*sin(p.z*2.2+uT*1.5); p.y+=.05*cos(p.z*1.8+uT*1.2); return p; }`;
export class Cilie extends Vivant {
  constructor(o = {}) {
    super('cilie', 2.1); this.gape = 0; this.inner = new THREE.Group(); this.obj.add(this.inner); const u = this.U = { uGape: { value: 0 }, uCol: { value: C(o.col ?? '#c4624c') }, uCol2: { value: C(o.col2 ?? '#451a1c') } };
    this.mesh(geo('cilie', cilieGeo), this.mat({ transparent: true, depthWrite: true, side: THREE.DoubleSide, uniforms: u, vertexShader: `attribute vec4 aK; varying vec3 vP,vN,vL; varying vec4 vK; ${CDEF} void main(){ vK=aK; vL=position; vec4 w=modelMatrix*vec4(def(position),1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `varying vec4 vK; ${LUM} uniform vec3 uCol,uCol2; uniform float uGape; void main(){ lum(); vec4 g=texture(uN3,vL*.8),g2=texture(uN3,vL*2.6+uT*.004),vz=texture(uN3,vL*.62+vec3(0.,0.,uT*.006)); float th=vK.x,ph=vK.y; float inn=smoothstep(${(THR * .98).toFixed(3)},${(THR * .45).toFixed(3)},th);
      float row=abs(fract((ph-(th-1.5)*.28)*62./6.2832+.5)-.5)*2.; float aa=1.-smoothstep(.3,.9,fwidth(ph*9.87)); row=mix(.5,smoothstep(.55,1.,row),aa);
      vec3 c=mix(uCol2,uCol,smoothstep(.25,.7,g.r*.6+g2.r*.4))*(.72+.45*g2.a); c=mix(c,uCol*.45,row*.45);
      float va=smoothstep(.30,.20,vz.g); c=mix(c,mix(vec3(.20,.42,.10),vec3(.55,.30,.06),g.a),va*.75); c+=vec3(.9,.7,.5)*smoothstep(.05,.0,abs(vz.g-.30))*.10; // vacuoles pleines d'algues
      float mac=smoothstep(.17,.10,abs(vL.x*.8+.05+.12*sin(vL.z*5.)))*smoothstep(.6,.35,abs(vL.z+.15)); c=mix(c,vec3(.30,.05,.30),mac*.55);
      vec3 o=c*(amb_*1.5+sun_*(.24*wr_+.42*back_+.10)); o+=mix(uCol,vec3(1.,.72,.66),.55)*fr_*(amb_*1.6+sun_*(.35+.6*back_))*(1.-inn); o+=brille(.8*(1.-inn*.7));
      float rib=.5+.5*sin(ph*26.+th*18.-uT*5.); vec3 gu=mix(vec3(.40,.03,.07),vec3(.012,.0,.008),smoothstep(.0,.75,inn))*(.65+.6*rib*(1.-inn))*(amb_*2.+sun_*.28); o=mix(o,gu,smoothstep(.0,.35,inn));
      o=effets(o); gl_FragColor=vec4(atmos(o,vP),mix(.88,1.,max(fr_,inn))); }` }), 3, this.inner);
    this.mesh(geo('cils', cilsGeo), this.mat({ side: THREE.DoubleSide, uniforms: u, vertexShader: `attribute vec3 aP,aN; attribute vec4 aC; varying vec3 vP,vN,vL; varying vec2 vS; ${CDEF} void main(){ vec3 b=def(aP),N=normalize(aN),bk=aC.z>.5?normalize(cross(N,vec3(0.,0.,1.))-vec3(0.,0.,.25)):vec3(0.,0.,-1.),T=normalize(bk-N*dot(bk,N)); float s=position.y,w=uT*mix(10.,7.,aC.z)-aC.y,be=(.45+.75*sin(w))*s+.45*sin(w-1.4)*s*s; float len=aC.x*(1.+uGape*.35*aC.z); vec3 c=b+(N*cos(be*.6)+T*sin(be*.6))*len*s; vec4 W=modelMatrix*vec4(c,1.); vec3 D=normalize(mat3(modelMatrix)*(N*cos(be)+T*sin(be))),V=normalize(cameraPosition-W.xyz); float sc=length(modelMatrix[0].xyz),dd=distance(cameraPosition,W.xyz); float th=max(mix(.0050,.0085,aC.z)*sc,dd*.0007)*(1.-s*.75); W.xyz+=normalize(cross(D,V)+1e-5)*position.x*th; vP=W.xyz; vN=normalize(cross(cross(D,V),D)); vL=c; vS=vec2(s,aC.z); gl_Position=projectionMatrix*viewMatrix*W; }`, fragmentShader: `varying vec2 vS; ${LUM} uniform vec3 uCol; void main(){ lum(); vec3 c=mix(uCol,vec3(1.,.80,.72),.35+.55*vS.x); vec3 o=c*(amb_*1.5+sun_*(.22+.55*back_+.25*vS.x)); o+=uTint*uFx.y*.5; o=mix(o,uTint*1.4,uFx.w); gl_FragColor=vec4(atmos(o,vP),1.); }` }), 0, this.inner);
    // aspiration : filets d'eau qui convergent vers la bouche
    const n = 90, g = geo('filets', () => { const g = new THREE.InstancedBufferGeometry(), v = [], ix = []; for (let i = 0; i <= 8; i++) v.push(-1, i / 8, 0, 1, i / 8, 0); for (let i = 0; i < 8; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const r = rng(8), a = new Float32Array(n * 4).map(() => r()); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; return g; });
    this.jet = this.mesh(g, this.mat({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: `attribute vec4 aS; uniform float uT,uGape; varying vec3 vP; varying vec2 vU; varying float vA; vec3 path(float t){ float z=mix(3.0,.55,t),R=mix(1.25,.10,pow(t,.75))*(.35+.75*aS.y),a=aS.x*6.2832+t*3.4; return vec3(cos(a)*R,sin(a)*R,z); } void main(){ float h=fract(aS.z+uT*(.38+.3*aS.w)),t=h+position.y*.13; vec3 c=path(min(t,1.)),d=path(min(t,1.)+.01)-c; vec4 W=modelMatrix*vec4(c,1.); vec3 D=normalize(mat3(modelMatrix)*d+1e-5),V=normalize(cameraPosition-W.xyz); W.xyz+=normalize(cross(D,V))*position.x*.007*length(modelMatrix[0].xyz); vP=W.xyz; vU=vec2(position.x,position.y); vA=uGape*smoothstep(0.,.25,h)*smoothstep(1.,.85,h); gl_Position=projectionMatrix*viewMatrix*W; }`, fragmentShader: `varying vec3 vP; varying vec2 vU; varying float vA; ${ATMOS} void main(){ float a=(1.-vU.x*vU.x)*sin(vU.y*3.1416)*vA; gl_FragColor=vec4(vec3(1.,.78,.62)*a*.55*atmosT(vP),1.); }` }), 9);
  }
  update(dt, s = {}) { this.tickBase(dt, s); this.un.uT.value += dt * (1 + this.sp * .8); const b = this.actT('bite'), r = this.actT('roar'); let g = this.suck ? .85 + .12 * Math.sin(this.t * 6) : .12 + .08 * Math.sin(this.t * 1.3); if (r >= 0) g = Math.max(g, Math.sin(r * Math.PI) * 1.1); if (b >= 0) g = b < .3 ? 1.25 : lerp(1.25, -.35, smooth(.3, .6, b)); this.gape = damp(this.gape, g, b >= 0 ? 22 : 5, dt); this.U.uGape.value = this.gape; this.jet.visible = this.gape > .35; this.inner.rotation.z += dt * (.18 + .25 * this.sp); const h = this.actT('hit'); this.inner.rotation.x = h >= 0 ? Math.sin(h * 18) * (1 - h) * .2 : 0; }
}
// noms attendus par les autres modules
export const bacterie = { id: 'bacterie', make: () => new Batonnet() }, chapelet = { id: 'chapelet', make: () => new Chapelet() }, spirochete = { id: 'spirochete', make: () => new Spiro() }, mitochondrie = { id: 'mitochondrie', make: () => new Mito() }, cilie = { id: 'cilie', make: () => new Cilie() };
