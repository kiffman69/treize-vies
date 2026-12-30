// Matières photo (Poly Haven, CC0) : un lot par monde, chargé en arrière-plan, regroupé en deux tableaux de textures.
// Tant que le lot n'est pas prêt (ou s'il échoue), uTk = 0 et les matériaux gardent leur rendu procédural.
import * as THREE from '../../vendor/three.module.js';
import { std } from './shade.js';

/** nom : [côté réel d'un carreau en mètres de jeu, couleur moyenne] */
export const MATIERES = {
  sable: [5, '#91867a'], sable_rouge: [3.5, '#815a46'], vase: [3, '#615748'], boue: [2.8, '#554b3d'], craquele: [3, '#d0aa82'], terre: [3, '#816d59'],
  herbe: [2.6, '#98845a'], herbe_seche: [2.6, '#8f8365'], litiere: [2.6, '#483a22'], mousse: [3, '#6f6d59'], galets: [2.4, '#837a6d'], neige: [4, '#a5a5a7'], toundra: [4, '#a19f9b'],
  roche: [3.6, '#846a51'], basalte: [3.2, '#211d18'], recif: [2.4, '#ac9273'], calcaire: [3.2, '#c49e78'], strates: [5, '#7e5533'],
  ecorce_pin: [1.6, '#675441'], ecorce_chene: [1.4, '#625945'], ecorce_palmier: [1.4, '#9d9283'],
  paves: [2.4, '#8f826b'], asphalte: [4, '#5b5a55'], enduit: [3.4, '#8b784d'], tuiles: [2.6, '#96532d']
};
const BASE = new URL('../tex/', import.meta.url).href; let taille = 1024, aniso = 4, W = null, wk = 0; const att = new Map();
/** qualité : taille des couches (1024 ou 512) et anisotropie */
export function reglerTex(o) { taille = o.taille ?? taille; aniso = o.aniso ?? aniso; }
const secours = (n, S) => import('./texw.js').then(m => m.decode(BASE + n, S));
function decoder(n, S) { // worker si possible, sinon fil principal
  if (W === null) try { W = new Worker(new URL('./texw.js', import.meta.url), { type: 'module' }); W.onmessage = e => { const a = att.get(e.data.k); att.delete(e.data.k); e.data.err ? a?.[1](new Error(e.data.err)) : a?.[0](e.data); }; W.onerror = () => { W = false; for (const a of att.values()) a[1](new Error('worker')); att.clear(); }; } catch { W = false; }
  if (!W) return secours(n, S);
  return new Promise((ok, ko) => { const k = ++wk; att.set(k, [ok, ko]); W.postMessage({ k, base: BASE + n, S }); }).catch(() => secours(n, S));
}
const tab = (d, S, n, srgb, an = 1) => { const t = new THREE.DataArrayTexture(d, S, S, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = an; t.needsUpdate = true; return t; };
const vide = () => tab(new Uint8Array([128, 128, 128, 128]), 1, 1, false);

/** Ensemble des matières d'un monde. u = uniformes partagés par tous ses matériaux ; pret = promesse (ne rejette jamais) */
export class Lot {
  constructor() { this.noms = []; this.u = { tC: { value: vide() }, tR: { value: vide() }, uTk: { value: 0 } }; this.pret = Promise.resolve(false); this.fait = 0; }
  /** numéro de couche d'une matière (l'ajoute au lot) */
  couche(n) { if (!MATIERES[n]) { console.error(`matière inconnue : ${n}`); n = 'terre'; } let i = this.noms.indexOf(n); if (i < 0) { i = this.noms.push(n) - 1; if (!this.prevu) { this.prevu = true; this.pret = new Promise(ok => queueMicrotask(() => { this.prevu = false; this.charge().then(ok); })); } } return i; }
  async charge() {
    const N = this.noms.slice(), S = taille, v = this.v = (this.v || 0) + 1;
    try {
      const L = await Promise.all(N.map(n => decoder(n, S))); if (this.mort || v !== this.v) return false;
      const k = S * S * 4, c = new Uint8Array(k * N.length), r = new Uint8Array(k * N.length); L.forEach((x, i) => { c.set(x.c, i * k); r.set(x.r, i * k); });
      this.vider(); this.u.tC.value = tab(c, S, N.length, true, aniso); this.u.tR.value = tab(r, S, N.length, false, Math.min(2, aniso)); if (this.r) { this.r.initTexture(this.u.tC.value); this.r.initTexture(this.u.tR.value); } for (const t of [this.u.tC.value, this.u.tR.value]) t.onUpdate = null;
      this.u.uTk.value = Lot.coupe ? 0 : 1; return true;
    } catch (e) { console.warn('matières photo indisponibles, rendu procédural :', e.message); return false; }
  }
  vider() { this.u.tC.value.dispose(); this.u.tR.value.dispose(); }
  dispose() { this.mort = true; this.vider(); }
}
let cur = null;
/** ouvre le lot d'un monde : les matériaux créés ensuite y inscrivent leurs matières */
export const ouvreLot = r => { cur = new Lot(); cur.r = r; return cur; };
export const lot = () => cur ??= new Lot();

/** normalise une couche : 'sable' | {nom, m: mètres par carreau, teinte:'#', force: 0..1 part de teinte, relief} → uniformes {L:(couche,m,relief,force), K: rapport de teinte} */
export function couche(d, defTeinte, defForce = .5) {
  const o = typeof d === 'string' ? { nom: d } : d, M = MATIERES[o.nom] ?? MATIERES.terre, t = o.teinte ?? defTeinte, my = new THREE.Color(M[1]), f = o.force ?? (t ? defForce : 0), K = new THREE.Vector3(1, 1, 1); if (t) { const c = new THREE.Color(t); K.set(1 + (c.r / my.r - 1) * f, 1 + (c.g / my.g - 1) * f, 1 + (c.b / my.b - 1) * f); }
  return { L: new THREE.Vector4(lot().couche(o.nom), 1 / (o.m ?? M[0]), o.relief ?? 1, f), K, my: new THREE.Vector3(my.r, my.g, my.b) };
}

/** GLSL (fragment, après fPars d'atmosphère). Appeler matInit(); d'abord. */
export const TEXGL = /* glsl */`
uniform highp sampler2DArray tC,tR; uniform float uTk; vec3 gwx,gwy;
struct Mat{ vec3 c; vec3 d; float r,a,h; };
void matInit(){ gwx=dFdx(vWPos); gwy=dFdy(vWPos); }
Mat matUV(vec2 uv,vec2 dx,vec2 dy,float i,vec3 U,vec3 V){ vec4 c=textureGrad(tC,vec3(uv,i),dx,dy), r=textureGrad(tR,vec3(uv,i),dx,dy); vec2 n=(r.xy*2.-1.)/max(.35,sqrt(max(0.,1.-dot(r.xy*2.-1.,r.xy*2.-1.)))); return Mat(c.rgb,U*n.x-V*n.y,r.z,r.w,c.a); }
Mat matMix(Mat a,Mat b,float k){ return Mat(mix(a.c,b.c,k),mix(a.d,b.d,k),mix(a.r,b.r,k),mix(a.a,b.a,k),mix(a.h,b.h,k)); }
/** poids k d'une couche b posée sur a, bord découpé par les hauteurs */
float matK(float ha,float hb,float k){ return smoothstep(.25,.75,k+(hb-ha)*2.2*k*(1.-k)); }
/** projection par le dessus, deux orientations mélangées + grande échelle : pas de répétition visible */
Mat matSol(vec3 w,vec4 L){ vec2 p=w.xz*L.y, dx=gwx.xz*L.y, dy=gwy.xz*L.y; float k=smoothstep(.40,.60,texture2D(uN2,p*.041+.13).r*.7+texture2D(uN2,p*.19).r*.3); Mat A,B; const mat2 R=mat2(.7986,.6018,-.6018,.7986); const float s=.77;
 if(k<.995) A=matUV(p,dx,dy,L.x,vec3(1.,0.,0.),vec3(0.,0.,1.)); if(k>.005) B=matUV(R*p*s+.37,R*dx*s,R*dy*s,L.x,vec3(.7986,0.,-.6018),vec3(.6018,0.,.7986)); Mat M; if(k<=.005) M=A; else if(k>=.995) M=B; else M=matMix(A,B,matK(A.h,B.h,k));
 vec3 g=textureGrad(tC,vec3(p*.137+.21,L.x),dx*.137,dy*.137).rgb, mo=textureLod(tC,vec3(.5,.5,L.x),9.).rgb; M.c*=mix(vec3(1.),clamp(g/max(mo,.004),.45,1.9),.55); M.d*=L.z; return M; }
/** projection selon les trois axes, pour parois et rochers (n = normale monde) */
Mat matTri(vec3 w,vec3 n,vec4 L){ vec3 b=pow(abs(n),vec3(5.)); b/=b.x+b.y+b.z; b=max(b-.06,0.); b/=b.x+b.y+b.z; Mat M=Mat(vec3(0.),vec3(0.),0.,0.,0.); vec3 p=w*L.y,dx=gwx*L.y,dy=gwy*L.y; Mat t;
 if(b.x>0.){ t=matUV(vec2(p.z,-p.y)+.31,vec2(dx.z,-dx.y),vec2(dy.z,-dy.y),L.x,vec3(0.,0.,1.),vec3(0.,-1.,0.)); M=Mat(t.c*b.x,t.d*b.x,t.r*b.x,t.a*b.x,t.h*b.x); }
 if(b.z>0.){ t=matUV(vec2(p.x,-p.y)+.67,vec2(dx.x,-dx.y),vec2(dy.x,-dy.y),L.x,vec3(1.,0.,0.),vec3(0.,-1.,0.)); M=Mat(M.c+t.c*b.z,M.d+t.d*b.z,M.r+t.r*b.z,M.a+t.a*b.z,M.h+t.h*b.z); }
 if(b.y>0.){ t=matUV(p.xz,dx.xz,dy.xz,L.x,vec3(1.,0.,0.),vec3(0.,0.,1.)); M=Mat(M.c+t.c*b.y,M.d+t.d*b.y,M.r+t.r*b.y,M.a+t.a*b.y,M.h+t.h*b.y); }
 vec3 q=p*.17; vec2 u=b.y>.5?q.xz:b.x>b.z?vec2(q.z,-q.y):vec2(q.x,-q.y); vec3 g=textureLod(tC,vec3(u,L.x),4.).rgb, mo=textureLod(tC,vec3(.5,.5,L.x),9.).rgb; M.c*=mix(vec3(1.),clamp(g/max(mo,.004),.5,1.8),.5); M.d*=L.z; return M; }
/** projection par les UV de la géométrie (écorces, façades, toits) */
Mat matSurf(vec2 uv,vec4 L){ vec2 dx=dFdx(uv),dy=dFdy(uv); vec3 T=normalize(gwx*dy.y-gwy*dx.y+1e-9), B=normalize(gwy*dx.x-gwx*dy.x+1e-9); float s=sign(dx.x*dy.y-dx.y*dy.x); Mat M=matUV(uv,dx,dy,L.x,T*s,B*s); M.d*=L.z; return M; }
/** normale vue inclinée par la matière */
vec3 matN(vec3 nv,vec3 d,float k){ vec3 v=(viewMatrix*vec4(d,0.)).xyz; v-=nv*dot(v,nv); return normalize(nv+v*k); }
`;
/** Matériau photo prêt à l'emploi : photo('paves',{m:2.4, proj:'sol'|'tri'|'uv', teinte, force, relief, rough, glsl}) + paramètres MeshStandardMaterial. En 'uv', les UV sont en mètres (ou régler rep:[u,v]). */
export function photo(nom, o = {}) {
  const { m, proj = 'tri', teinte, force = .6, relief, rough = 1, rep, repli, glsl = '', hooks = {}, ...par } = o, c = couche({ nom, m, teinte, force, relief }), M = MATIERES[nom] ?? MATIERES.terre, uv = rep ? new THREE.Vector2(...rep) : new THREE.Vector2(c.L.y, c.L.y);
  return std({ roughness: 1, ...par }, { ...hooks, uniforms: { ...lot().u, pL: { value: c.L }, pK: { value: c.K }, pF: { value: new THREE.Color(repli ?? teinte ?? M[1]) }, pU: { value: new THREE.Vector3(uv.x, uv.y, rough) }, ...(hooks.uniforms || {}) },
    vPars: (proj === 'uv' ? 'varying vec2 vPu;' : '') + (hooks.vPars ?? ''), vPos: (proj === 'uv' ? 'vPu=uv;' : '') + (hooks.vPos ?? ''), fPars: (proj === 'uv' ? 'varying vec2 vPu;' : '') + TEXGL + 'uniform vec4 pL; uniform vec3 pK,pF,pU; Mat gM;' + (hooks.fPars ?? ''),
    fColor: `{ matInit(); vec3 wn=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz); if(uTk>.5){ gM=${proj === 'uv' ? 'matSurf(vPu*pU.xy,pL)' : proj === 'sol' ? 'matSol(vWPos,pL)' : 'matTri(vWPos,wn,pL)'}; gM.c*=pK*mix(1.,gM.a,.6); } else gM=Mat(pF*(.75+.5*texture(uN3,vWPos*.4).r),vec3(0.),.9,1.,.5); ${glsl} diffuseColor.rgb*=gM.c; }` + (hooks.fColor ?? ''),
    fRough: 'roughnessFactor*=clamp(gM.r*pU.z,.04,1.);' + (hooks.fRough ?? ''), fNormal: 'normal=matN(normal,gM.d,1.);' + (hooks.fNormal ?? '') });
}
