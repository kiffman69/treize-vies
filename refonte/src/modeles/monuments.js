// Monuments de Lyon modelés sous Blender (dev/blender/{fourviere,tour_metallique,saint_jean,palais,passerelle,part_dieu}.py), trois niveaux de détail chacun.
// Cotes : dev/blender/lyon_cotes.json (LiDAR HD et BD TOPO de l'IGN). Position et orientation sont dans les extras du .glb, repère du jeu (x est, z sud, y au-dessus de la Saône).
// Rien ne rejette jamais : si un fichier manque, un avertissement et le repère procédural de secours.
import * as THREE from '../../vendor/three.module.js';
import { std } from '../core/shade.js';

/** Matière commune. L'alpha de COLOR_0 porte un code écrit par lyon_base.py (CODE) : pierre appareillée, sculpture lisse, rinceaux, lames d'abat-sons, bois à panneaux, toit, métal, granulés, vitrage.
 * assise : hauteur d'un rang de pierre (m) ; joint : contraste des joints ; k, h : force et décroissance des projecteurs de nuit (k = 0 : pas de projecteur) */
const matiere = (uNuit, { k = 0, h = .03, assise = .4, joint = .05, patine = .08, rough = .84, ombre = null } = {}) => std({ vertexColors: true, side: THREE.DoubleSide, roughness: rough, ...(ombre ? { shadowSide: ombre } : {}) }, { key: ['monu', k, h, assise, joint, patine].join('_'), uniforms: { uNuit }, vPars: 'attribute float aV; varying float vM; varying vec3 vL;', vPos: 'vM=aV; vL=position;', fPars: `varying float vM; varying vec3 vL; uniform float uNuit; float gH; bool est(float c){ return abs(vM*255.-c)<12.; }`,
  fColor: `{ vec3 wn=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz); vec2 t=abs(wn.y)>.985?vec2(1.,0.):normalize(vec2(wn.z,-wn.x)); float u=dot(vWPos.xz,t), y=vL.y, fw=max(fwidth(u),fwidth(y)); vec3 c=diffuseColor.rgb; gH=0.;
  float a=texture(uN3,vWPos*.09).r, g=texture(uN3,vWPos*1.1).r;
  if(est(255.)){ float A=${assise.toFixed(2)}, r=floor(y/A), q=u/(A*2.1)+.5*mod(r,2.), aa=(1.-smoothstep(.04,.16,fw))*step(abs(wn.y),.5); float jt=min(smoothstep(0.,.045,.5-abs(fract(y/A)-.5)),smoothstep(0.,.02,.5-abs(fract(q)-.5))), n=fract(sin(dot(vec2(floor(q),r),vec2(12.9,78.2)))*43758.5); c*=mix(1.,(1.-${(joint * 1.6).toFixed(3)}*(1.-jt))*(.965+.07*n),aa)*(.90+.19*a); float cl=texture(uN3,vWPos*vec3(.55,.045,.55)).g; c*=mix(vec3(1.),vec3(.80,.77,.72),${(patine*10).toFixed(2)}*.42*smoothstep(.46,.74,cl)); gH=g*.35+jt*aa*.35*(1.-smoothstep(.006,.022,fw)); }
  else if(est(230.)){ c*=.94+.12*a; gH=g*.3; }
  else if(est(205.)){ vec2 q=vec2(u,y)*7.4; vec2 b=q/3.3, p=fract(b)-.5; float s=mod(floor(b.x)+floor(b.y),2.)*2.-1., r=length(p), th=atan(p.y,p.x), w=1.-smoothstep(.04,.2,fw), v=smoothstep(-.25,.35,cos(th*5.+s*r*8.)-smoothstep(.36,.5,r)*1.6)*smoothstep(.05,.09,r)+smoothstep(.07,.04,r)+.7*smoothstep(.10,.02,abs(p.y-.42*s*cos(p.x*6.28))); v=clamp(v,0.,1.); c*=mix(.86,mix(.62,1.06,v),w); gH=v*1.6*w; }
  else if(est(180.)){ float f=fract(y/.33), w=1.-smoothstep(.08,.3,fw); c*=mix(.62,mix(.2,1.12,smoothstep(.28,.8,f)),w); }
  else if(est(155.)){ vec2 q=vec2(u/.62,y/.92), d=(.5-abs(fract(q)-.5))*vec2(.62,.92); float e=min(d.x,d.y), w=1.-smoothstep(.03,.12,fw), v=smoothstep(.055,.085,e)-.7*smoothstep(.10,.125,e)+.5*smoothstep(.15,.19,e); c*=mix(.93,.8+.3*v,w)*(.9+.2*g); gH=v*1.5*w; }
  else if(est(130.)){ float s=y/max(.12,sqrt(max(0.,1.-wn.y*wn.y))), w=1.-smoothstep(.07,.26,fw); float n=fract(sin(dot(vec2(floor(u/.26),floor(s/.34)),vec2(12.9,78.2)))*43758.5); c*=mix(1.,(.80+.26*fract(-s/.34))*(.86+.28*n),w)*(.82+.36*a); gH=fract(-s/.34)*w; }
  else if(est(105.)){ float b=texture(uN3,vWPos*vec3(.9,.06,.9)).g; c*=(.95+.1*a)*(1.-.16*smoothstep(.52,.75,b)); }
  else if(est(80.)){ float n=texture(uN3,vWPos*vec3(5.3,5.,5.9)).r*.5+texture(uN3,vWPos.zyx*vec3(9.1,8.,8.3)+.37).r*.5, w=1.-smoothstep(.01,.05,fw); c*=(.92+.16*a)*(1.+(n-.5)*.55*w)*(1.-.12*smoothstep(.55,.7,texture(uN3,vWPos*.5).g)); gH=n*.5*w; }
  else { c=mix(c,vec3(.20,.25,.31),.30*(.5+.5*a)); }
  diffuseColor.rgb=c; }`,
  fRough: 'if(vM<.1) roughnessFactor=.25; else if(est(105.)) roughnessFactor=.66; else if(est(80.)) roughnessFactor=.95;', fNormal: 'normal=bumpN(normal,gH*.03*(1.-smoothstep(12.,40.,length(vViewPosition))),1.);',
  fEmis: k ? `{ float up=exp(-max(vL.y,0.)*${h.toFixed(3)}); totalEmissiveRadiance+=(vM<.1?vec3(1.3,.75,.3)*.16*(.5+.8*fract(sin(dot(floor(vL.xz*.4),vec2(12.9,78.2)))*43758.5)):diffuseColor.rgb*vec3(1.2,.84,.48)*(.12+.70*up))*uNuit*${k.toFixed(2)}; }` : '' });
/** d : distances (m, depuis l'origine du modèle) où l'on passe au niveau moyen puis lointain */
export const MONUMENTS = {
  fourviere: { d: [330, 900], mat: n => matiere(n, { k: .85, h: .035, assise: .4, joint: .06, patine: .07 }) },
  chapelle: { d: [260, 800], mat: n => matiere(n, { k: .8, h: .02, assise: .38, joint: .08, patine: .13 }) },
  tour_metallique: { d: [260, 700], mat: n => matiere(n, { k: 0 }) },
  saint_jean: { d: [320, 900], mat: n => matiere(n, { k: .75, h: .03, assise: .38, joint: .10, patine: .13 }) },
  palais: { d: [260, 800], mat: n => matiere(n, { k: .55, h: .03, assise: .45, joint: .09, patine: .12 }) },
  passerelle: { d: [170, 500], mat: n => matiere(n, { k: 0, rough: .7, ombre: THREE.BackSide }) },
  part_dieu: { d: [3200, 6000], ombre: false, mat: verre }
};
/** bâtiments IGN à ne pas dessiner parce qu'un modèle occupe leur place : édicule devant le porche de Fourvière, socle de la tour métallique */
export const sousMonument = b => Math.hypot(b.x + 389.6, b.z + 126.8) < 1 || Math.hypot(b.x + 361.9, b.z + 300.5) < 1;
/** tours de bureaux : étages de 3,7 m et trame verticale à faible contraste, reflet du ciel vers le haut, petites fenêtres du Crayon, fenêtres allumées la nuit */
function verre(uNuit) {
  return std({ vertexColors: true, roughness: .5, side: THREE.DoubleSide }, { key: 'partdieu2', uniforms: { uNuit }, vPars: 'attribute float aV; varying float vV; varying vec3 vL;', vPos: 'vV=aV; vL=position;', fPars: 'uniform float uNuit; varying float vV; varying vec3 vL; float gW;',
    fColor: '{ vec3 wn=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz); float vi=1.-step(.1,vV), cr=1.-step(.03,abs(vV-.2157)), mur=step(abs(wn.y),.4)*max(vi,cr); vec2 q=vec2(length(vL.xz)<26.?atan(vL.z,vL.x)*11.:dot(vL.xz,vec2(wn.z,-wn.x))/2.2,vL.y/3.7), f=fract(q); float w=1.-smoothstep(.35,1.1,max(fwidth(q.x),fwidth(q.y))); float h=fract(sin(dot(floor(q),vec2(12.9,78.2)))*43758.5); vec3 c=diffuseColor.rgb; c*=mix(1.,mix(1.03,.96,step(.28,f.y))*mix(1.02,.985,step(.12,f.x))*(.97+.06*h),vi*mur*w); c*=mix(1.,.86+.32*smoothstep(0.,175.,vL.y),vi*mur); float fe=step(.2,f.x)*step(f.x,.75)*step(.3,f.y)*step(f.y,.92); c*=mix(1.,mix(.80,mix(1.06,.32,fe),w),cr*mur); gW=step(.2,f.x)*step(.3,f.y)*mur*step(1.-uNuit*.30,h)*smoothstep(.55,1.05,uNuit)*(.35+.65*vi); diffuseColor.rgb=c; }',
    fRough: 'if(vV<.1) roughnessFactor=.6;', fEmis: 'totalEmissiveRadiance+=gW*vec3(1.,.74,.42)*.7;' });
}
const BASE = new URL('./', import.meta.url).href, cache = new Map(), TYPE = { 5120: [Int8Array, 127], 5121: [Uint8Array, 255], 5122: [Int16Array, 32767], 5123: [Uint16Array, 1], 5125: [Uint32Array, 1] }, NB = { SCALAR: 1, VEC3: 3, VEC4: 4 };

/** .glb → {extras, niveaux: [BufferGeometry]} ; positions rendues en mètres (le shader de pierre en a besoin), pièces répétées fondues : un seul appel de dessin par monument */
export function decoder(ab) {
  const dv = new DataView(ab); if (dv.getUint32(0, true) !== 0x46546C67) throw new Error('pas un .glb'); const lj = dv.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, lj))), o0 = 28 + lj;
  const lit = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], [T, k] = TYPE[a.componentType], n = NB[a.type], b = T.BYTES_PER_ELEMENT, s = v.byteStride || n * b, B = o0 + (v.byteOffset || 0) + (a.byteOffset || 0), S = new T(ab, B, ((a.count - 1) * s) / b + n), O = new (k === 1 ? T : Float32Array)(a.count * n), e = s / b; for (let q = 0; q < a.count; q++) for (let c = 0; c < n; c++) O[q * n + c] = k === 1 ? S[q * e + c] : S[q * e + c] / k; return O; };
  const M = J.meshes.map(m => { const p = m.primitives[0], A = p.attributes; return { p: lit(A.POSITION), n: lit(A.NORMAL), c: lit(A.COLOR_0), i: lit(p.indices) }; });
  const niveaux = J.scenes[J.scene].nodes.map(r => {
    const L = J.nodes[r].children.map(i => J.nodes[i]); let nv = 0, ni = 0; for (const x of L) { nv += M[x.mesh].p.length / 3; ni += M[x.mesh].i.length; }
    const P = new Float32Array(nv * 3), N = new Int8Array(nv * 4), C = new Uint8Array(nv * 4), A = new Uint8Array(nv), I = new (nv > 65535 ? Uint32Array : Uint16Array)(ni); let v = 0, k = 0;
    for (const x of L) { const m = M[x.mesh], n = m.p.length / 3, [tx, ty, tz] = x.translation, s = x.scale[0], [, qy, , qw] = x.rotation ?? [0, 0, 0, 1], co = 1 - 2 * qy * qy, si = 2 * qy * qw;
      for (let q = 0; q < n; q++) { const a = m.p[q * 3] * s, b = m.p[q * 3 + 2] * s, na = m.n[q * 3], nb = m.n[q * 3 + 2], w = v + q; P[w * 3] = a * co + b * si + tx; P[w * 3 + 1] = m.p[q * 3 + 1] * s + ty; P[w * 3 + 2] = b * co - a * si + tz; N[w * 4] = Math.round((na * co + nb * si) * 127); N[w * 4 + 1] = Math.round(m.n[q * 3 + 1] * 127); N[w * 4 + 2] = Math.round((nb * co - na * si) * 127); for (let c = 0; c < 3; c++) C[w * 4 + c] = Math.round(m.c[q * 4 + c] * 255); C[w * 4 + 3] = 255; A[w] = Math.round(m.c[q * 4 + 3] * 255); }
      for (const j of m.i) I[k++] = j + v; v += n; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aV', new THREE.BufferAttribute(A, 1, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
  });
  return { extras: J.scenes[J.scene].extras, niveaux };
}
const lire = nom => { if (!cache.has(nom)) cache.set(nom, fetch(BASE + nom + '.glb').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(decoder).catch(e => { console.warn(`monument « ${nom} » indisponible, repère de secours :`, e.message); cache.delete(nom); return null; })); return cache.get(nom); };

/** promesse d'un THREE.LOD déjà placé dans la ville, ou null */
export async function monument(nom, uNuit) {
  const D = MONUMENTS[nom], G = await lire(nom); if (!G) return null; const l = new THREE.LOD(), m = D.mat(uNuit); l.name = nom; l.position.fromArray(G.extras.position); l.rotation.y = G.extras.ry;
  G.niveaux.forEach((g, i) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = D.ombre !== false; if (D.ombre === false) o.userData.noReflect = true; l.addLevel(o, i ? D.d[i - 1] : 0, .06); }); return l;
}
/** Dans build(w) : poserMonuments(w, NUIT, { fourviere: () => basilique(NUIT), … }) ajoute chaque modèle quand il est prêt (w.pret() l'attend), ou son secours. */
export function poserMonuments(w, uNuit, secours = {}, noms = Object.keys(MONUMENTS)) {
  const P = Promise.all(noms.map(async n => { const o = await monument(n, uNuit) ?? secours[n]?.(); if (o) w.add(...[o].flat()); return o; }));
  if (!w._mod) { const av = w.pret.bind(w), L = w._mod = []; w.pret = (max = 6000) => Promise.all([av(max), Promise.race([Promise.all(L), new Promise(r => setTimeout(r, max))])]).then(r => r[0]); } w._mod.push(P); return P;
}
