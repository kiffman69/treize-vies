// Parures des microbes : ce que les bonus ajoutent vraiment au corps (flagelles, grappins, plaques, capteurs, voile…), et la chair granuleuse des cellules.
import * as THREE from '../../vendor/three.module.js';
import { shader, ATMOS } from '../core/shade.js';
import { rng } from '../core/noise.js';
const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h), memo = new Map();
const garde = (k, f) => { if (!memo.has(k)) { const g = f(); g.userData.keep = true; memo.set(k, g); } return memo.get(k); };
export const PRE = { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };

/** éclairage commun d'un corps microscopique dans l'eau (fragment) */
export const LUM = /* glsl */`varying vec3 vP,vN,vL; ${ATMOS} uniform vec4 uFx; uniform vec3 uTint; uniform float uT;
 vec3 N_,V_,sun_,amb_; float nv_,fr_,back_,wr_;
 void lum(){ N_=normalize(vN); V_=normalize(cameraPosition-vP); if(dot(N_,V_)<0.) N_=-N_; nv_=max(dot(N_,V_),0.); fr_=pow(1.-nv_,2.2); sun_=uSunCol*sunMod(vP); back_=pow(max(dot(-V_,normalize(uSunDir+vec3(0.,.15,0.))),0.),2.); wr_=dot(N_,uSunDir)*.5+.5; amb_=waterCol(vec3(0.,1.,0.),vP.y)*.4+waterCol(N_,vP.y)*.6; }
 vec3 fin_(float k){ vec3 H=normalize(V_+uSunDir); return sun_*pow(max(dot(N_,H),0.),160.)*1.3*k+waterCol(reflect(-V_,N_),vP.y)*(.03+fr_*.45)*k; }
 vec3 brille(float k){ vec3 H=normalize(V_+uSunDir); return sun_*(pow(max(dot(N_,H),0.),120.)*1.6+pow(max(dot(N_,H),0.),18.)*.10)*k+waterCol(reflect(-V_,N_),vP.y)*(.04+fr_*.6)*k; }
 vec3 mouille(float k){ vec3 H=normalize(V_+uSunDir); return sun_*(pow(max(dot(N_,H),0.),34.)*.16+pow(max(dot(N_,H),0.),140.)*.30)*k+waterCol(reflect(-V_,N_),vP.y)*(.02+fr_*.30)*k; }
 vec3 effets(vec3 c){ c+=uTint*uFx.y*(fr_*2.+.22)+vec3(1.,.25,.12)*uFx.x*.7; return mix(c,uTint*1.4,uFx.w); }
 vec3 gris(vec3 a,float k){ return mix(a,vec3(dot(a,vec3(.36))),k); }`;

// ————— où poser : bases = [{p,n,t,k:[échelle, hasard, teinte, phase]}]
/** réparties régulièrement (spirale d'or, aire constante) sur une capsule d'axe z ; ok(z normalisé -1..1, angle) filtre */
export const surCapsule = (n, h, r, ok, o = {}) => { const L = [], R = rng(o.seed ?? 7), ga = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const z = (1 - 2 * (i + .5) / n) * (h + r), a = i * ga + (o.jit ? (R() - .5) * o.jit : 0), nz = Math.abs(z) <= h ? 0 : Math.sign(z) * (Math.abs(z) - h) / r, q = Math.sqrt(1 - nz * nz); if (ok && !ok(z / (h + r), a)) continue; const N = V(Math.cos(a) * q, Math.sin(a) * q, nz); L.push({ p: V(N.x * r, N.y * r, (nz ? Math.sign(z) * h : z) + N.z * r * (nz ? 1 : 0)), n: N, k: [1, R(), R(), a] }); } return L; };
export const surSphere = (n, ok, o) => surCapsule(n, 0, 1, ok, o);
/** un modèle répété sur les bases : 1 appel de dessin */
export function poser(tpl, B) { const g = new THREE.InstancedBufferGeometry(); g.index = tpl.index; for (const k in tpl.attributes) g.setAttribute(k, tpl.attributes[k]); const f = (n, s, L) => g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(L), s)); const T = B.map(b => { const t = (b.t ? b.t.clone() : Math.abs(b.n.z) > .97 ? V(0, 1, 0) : V(0, 0, 1)); return t.addScaledVector(b.n, -t.dot(b.n)).normalize(); }); f('iB', 3, B.flatMap(b => b.p.toArray())); f('iN', 3, B.flatMap(b => b.n.toArray())); f('iT', 3, T.flatMap(t => t.toArray())); f('iK', 4, B.flatMap(b => b.k)); g.instanceCount = B.length; return g; }
// ————— modèles (x = tangente avant, z = vers l'extérieur) ; aS = 0..1 le long de la pièce
const aS = (g, f) => { const p = g.attributes.position, a = new Float32Array(p.count); for (let i = 0; i < p.count; i++) a[i] = f(p.getX(i), p.getY(i), p.getZ(i)); g.setAttribute('aS', new THREE.BufferAttribute(a, 1)); return g; };
export const plaque = (R = 1, e = .3, n = 6) => garde(`pl${R}_${e}_${n}`, () => { const L = [[0, e], [R * .55, e * .94], [R * .86, e * .62], [R, e * .1], [R * .96, -e * .4]], P = [], I = []; L.forEach(([r, z]) => { for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, q = i % 2 ? Math.cos(Math.PI / n) * 1.04 : 1; P.push(Math.cos(a) * r * q, Math.sin(a) * r * q, z); } }); const m = n * 2; for (let j = 0; j < L.length - 1; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + (i + 1) % m; I.push(a, a + m, b, b, a + m, b + m); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < m; i++) N.setXYZ(i, 0, 0, 1); return aS(g, (x, y, z) => Math.min(1, Math.hypot(x, y) / R)); });
export const dome = (r = 1, k = .8) => garde(`do${r}_${k}`, () => aS(new THREE.SphereGeometry(r, 16, 11).scale(1, 1, k), (x, y, z) => z / (r * k) * .5 + .5));
/** crochet effilé, bout renflé : l longueur, r rayon, c courbure vers l'avant, b bouton */
export const crochet = (l, r, c = .4, b = 1.8, S = 6, M = 12) => garde(`cr${l}_${r}_${c}_${b}`, () => { const P = [], N = [], A = [], I = []; for (let i = 0; i <= M; i++) { const s = i / M, x = c * l * s * s, z = l * s * (1 - .25 * c * s), tx = 2 * c * s, tz = 1 - .5 * c * s, q = Math.hypot(tx, tz), nx = tz / q, nz = -tx / q, bo = b > 1 ? 1 + (b - 1) * Math.exp(-Math.pow((s - .92) / .07, 2)) : 1, rr = i === M ? 0 : r * (1 - .55 * s) * bo * (1 + 1.2 * Math.exp(-s * 14)); for (let j = 0; j <= S; j++) { const a = j / S * TAU, u = Math.cos(a), v = Math.sin(a); P.push(x + nx * u * rr, v * rr, z + nz * u * rr); N.push(nx * u, v, nz * u); A.push(s); if (i < M && j < S) { const k = i * (S + 1) + j; I.push(k, k + 1, k + S + 1, k + 1, k + S + 2, k + S + 1); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); return g; });
/** n flagelles : position = section unité, aK = (s, angle d'attache, écart, hasard) */
export const fouets = (n, L = [], M = 72, S = 6) => garde(`fo${n}_${L.join()}`, () => { const P = [], K = [], I = [], R = rng(n + 3); for (let f = 0; f < n; f++) { const a0 = L[f] ?? (f / n * TAU + .4), rv = R(), o = P.length / 3; for (let i = 0; i <= M; i++) for (let j = 0; j <= S; j++) { const a = j / S * TAU; P.push(Math.cos(a), Math.sin(a), 0); K.push(i / M, a0, n > 1 ? .55 + .45 * (f % 2) : 0, rv); if (i < M && j < S) { const k = o + i * (S + 1) + j; I.push(k, k + S + 1, k + 1, k + 1, k + S + 1, k + S + 2); } } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4)); g.setIndex(I); return g; });

// ————— shaders. `sol` = GLSL qui définit vec3 surf(vec3 b) : point réel de la peau pour une base au repos ; `axe` = 1 : normale recalculée
const TETE = `varying vec3 vP,vN,vL; varying vec4 vK; uniform float uT;`;
/** pièces posées. o={a,b (couleurs), glow, sway (balancement), onde (battement de cils), relief} */
export const matPiece = (o, sol, un) => ({ uniforms: { ...un, uA: { value: C(o.a) }, uB: { value: C(o.b ?? o.a) }, uO: { value: new THREE.Vector4(o.glow ?? 0, o.sway ?? 0, o.onde ?? 0, o.relief ?? 0) } }, side: THREE.DoubleSide,
  vertexShader: `attribute vec3 iB,iN,iT; attribute vec4 iK; attribute float aS; uniform vec4 uO; ${TETE} ${sol} void main(){ vec3 b=surf(iB),n=iN,t=iT;
   #ifdef LIBRE
   vec3 q=normalize(cross(n,t)); vec3 pa=surf(normalize(iB+t*.05)),pb=surf(normalize(iB+q*.05)); n=normalize(cross(pa-b,pb-b)); if(dot(n,iB)<0.) n=-n; t=normalize(t-n*dot(t,n));
   #endif
   vec3 u=cross(n,t); vec3 l=position*iK.x; float s=aS*aS; vec3 nn=normal; l.x+=s*iK.x*(uO.y*sin(uT*1.7+iK.y*30.)+uO.z*(sin(uT*9.-iK.w*3.-iB.z*7.)-.55)); l.y+=s*iK.x*uO.y*cos(uT*1.4+iK.y*50.);
   vec4 w=modelMatrix*vec4(b+t*l.x+u*l.y+n*l.z,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*(t*nn.x+u*nn.y+n*nn.z)); vL=position; vK=vec4(aS,iK.yz,0.); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec4 vK; ${LUM} uniform vec3 uA,uB; uniform vec4 uO; void main(){ lum(); vec4 g=texture(uN3,vL*uO.w+vK.y*3.); amb_=gris(amb_,.4); vec3 c=mix(uA,uB,clamp(vK.x*.75+(vK.z-.5)*.35,0.,1.))*(.66+.55*g.a)*(.8+.3*vK.y); vec3 o=c*(amb_*1.35+sun_*(.10+.42*wr_*wr_+.22*back_)); o+=c*uO.x*(.6+.4*sin(uT*2.6+vK.y*20.))+mix(c,vec3(1.),.35)*fr_*(amb_*.9+sun_*.22); o+=mouille(.9); gl_FragColor=vec4(atmos(effets(o),vP),1.); }` });
/** flagelles. fl = {value:Vector4(phase, amplitude, tours, longueur)}, at = {value:Vector4(écart, rayon du fil, évasement, à plat 0|1)}. `racine` : GLSL vec3 racine(vec2 e) */
export const matFouet = (o, racine, un, fl, at) => ({ uniforms: { ...un, uFl: fl, uAt: at, uA: { value: C(o.a) }, uB: { value: C(o.b ?? o.a) } },
  vertexShader: `attribute vec4 aK; uniform vec4 uFl,uAt; uniform float uBend; ${TETE} ${racine} vec3 cf(float s){ vec2 d=vec2(cos(aK.y),sin(aK.y))*aK.z; vec3 r=racine(d*uAt.x); float A=uFl.y*smoothstep(0.,.30,s)*(.7+.5*s),a=s*uFl.z-uFl.x+aK.y*.5+aK.w*2.; vec3 c=r+vec3(d*uAt.z*s,-s*uFl.w*(.85+.3*aK.w)); c.xy+=uAt.w>.5?vec2(sin(a)*A*1.35,cos(a*.5)*A*.35):vec2(cos(a),sin(a))*A; c.x+=uBend*s*s*uFl.w; return c; }
   void main(){ float s=aK.x; vec3 c=cf(s),T=normalize(cf(s+.012)-c),N=normalize(cross(T,vec3(.13,1.,.21))),B=cross(T,N); vec3 n=N*position.x+B*position.y; float q=uAt.y*(1.-.55*s)*(1.+1.6*exp(-s*70.)+.5*smoothstep(.035,.02,abs(s-.035))); vec4 w=modelMatrix*vec4(c+n*q,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*n); vL=vec3(position.xy*uAt.y,s*uFl.w); vK=vec4(s,aK.yzw); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec4 vK; ${LUM} uniform vec3 uA,uB; void main(){ lum(); amb_=gris(amb_,.35); float st=.94+.06*sin(vL.z*150.+vL.x*90.); vec3 c=mix(uA,uB,vK.x)*st; vec3 o=c*(amb_*1.5+sun_*(.12+.32*wr_+.35*back_))+mix(c,vec3(1.),.4)*fr_*(amb_*1.1+sun_*.25)+mouille(.7); gl_FragColor=vec4(atmos(effets(o),vP),1.); }` });
/** voile de mucus : gaine molle, bords diffus */
export const matVoile = (o, sol, un) => ({ ...PRE, depthWrite: false, uniforms: { ...un, uA: { value: C(o.a) }, uB: { value: C(o.b) }, uE: { value: o.e }, uD: { value: o.d ?? 1 } },
  vertexShader: `uniform float uE; ${TETE} ${sol} void main(){ vec3 b=surf(position),n=normalize(normal); b+=n*uE*(1.+.28*sin(position.z*5.+uT*.7+position.x*4.)+.18*sin(position.y*9.-uT*.5)); vL=position; vec4 w=modelMatrix*vec4(b,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*n); vK=vec4(0.); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `${LUM} uniform vec3 uA,uB; uniform float uD; void main(){ lum(); amb_=gris(amb_,.3); vec4 a=texture(uN3,vL*.55+vec3(0.,uT*.006,0.)),b=texture(uN3,vL*2.4); float fib=smoothstep(.16,.03,texture(uN3,vL*vec3(1.3,1.3,.7)+a.r*.3).b); float bord=smoothstep(0.,.45,nv_)*(.30+.70*pow(1.-nv_,1.1)); float al=bord*(.34+.45*a.r+.30*fib+.18*b.a)*uD; al=clamp(al,0.,.86); vec3 c=mix(uA,uB,a.r*.7+fib*.4)*(amb_*1.3+sun_*(.12+.25*wr_+.30*back_)); c=effets(c); gl_FragColor=vec4(atmos(c,vP)*al,al); }` });

/** Chair d'une cellule sans noyau, traversée au regard : enveloppe à double feuillet, cytoplasme granuleux (ribosomes), nucléoïde fibreux, grains de réserve, bouchée en cours.
 *  o={a,b (cytoplasme sombre/clair), adn, grain (couleur), nG (nb de grains), pas (finesse), al} ; defo = GLSL vec3 defo(vec3), norm = GLSL qui pose objectNormal */
export const matChair = (o, defo, norm, un) => { const R = rng(o.seed ?? 3), nG = o.nG ?? 0; return { ...PRE, depthWrite: true, defines: { PAS: o.pas ?? 12, NG: nG }, uniforms: { ...un, mA: { value: C(o.a) }, mB: { value: C(o.b) }, mD: { value: C(o.adn) }, mG: { value: C(o.grain ?? '#ffd27a') }, uAl: { value: o.al ?? .9 }, uGr: { value: [...Array(Math.max(1, nG))].map((_, i) => { const a = R() * TAU, q = R.range(.30, .60) * o.r; return new THREE.Vector4(Math.cos(a) * q, Math.sin(a) * q, ((i + .5) / Math.max(1, nG) * 2 - 1) * (o.h + o.r * .45), o.r * R.range(.17, .27)); }) } },
  vertexShader: `varying vec3 vP,vN,vL; flat varying vec3 vC,vS; uniform highp sampler3D uN3; ${defo} void main(){ vec3 objectNormal=normal; ${norm} vec3 p=defo(position); vL=position; mat4 iv=inverse(modelMatrix); vC=(iv*vec4(cameraPosition,1.)).xyz; vS=normalize(mat3(iv)*vec3(.3,.9,.3)); vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*objectNormal); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: /* glsl */`flat varying vec3 vC,vS; ${LUM} uniform vec4 uSh,uBo; uniform vec3 uBoC,mA,mB,mD,mG; uniform float uAl; uniform vec4 uGr[${Math.max(1, nG)}];
   #define TX(P,K) textureLod(uN3,P,max(0.,log2(pf*K)))
   float h12(vec2 p){ return fract(52.9829*fract(dot(p,vec2(.06711,.005837)))); }
   void main(){ lum(); amb_=gris(amb_,.45); float h=uSh.x,r=uSh.y; vec4 s1=texture(uN3,vL*1.3+.2),s2=texture(uN3,vL*5.2); // relief : protéines de la membrane
    float hb=s1.r*.5+smoothstep(.40,.80,s2.a)*.10+smoothstep(.30,.10,texture(uN3,vL*2.6).g)*.35; vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,N_),r2=cross(N_,dx); float det=dot(dx,r1); vec3 gr=sign(det)*(dFdx(hb)*r1+dFdy(hb)*r2); vec3 nb=abs(det)*N_-r*.10*gr; float lb=dot(nb,nb); if(lb>1e-24) N_=nb*inversesqrt(lb); nv_=mix(nv_,max(dot(N_,V_),0.),.5); fr_=pow(1.-nv_,2.2); wr_=dot(N_,uSunDir)*.5+.5;
    vec3 ro=vL,rd=normalize(vL-vC); float st=r*2./float(PAS),j=.35+.3*h12(gl_FragCoord.xy),T=1.; vec3 A=vec3(0.);
    float pf=length(fwidth(vL))*45.; for(int i=0;i<PAS;i++){ vec3 p=ro+rd*((float(i)+j)*st+.01); float pk=1.-.94*uSh.z*exp(-p.z*p.z/(r*r*.22)); vec3 q=vec3(p.xy/pk,p.z-clamp(p.z,-h,h)); float l=length(q)/r; if(l>1.04){ if(i>1) break; continue; }
     float en=smoothstep(1.02,.84,l); vec4 n=TX(p*.85+vec3(0.,uT*.006,0.),.85),g=TX(p*3.1,3.1),g2=TX(p*7.3,7.3); float rib=smoothstep(.50,.66,g.a)*.75+smoothstep(.55,.72,g2.a)*.4;
     float pz=abs(p.z)-uSh.z*r*.8; float nu=smoothstep(.80,.34,length(vec2(length(q.xy)/r,max(0.,abs(mix(p.z,pz,step(.02,uSh.z)))-h*.8)/r))+(n.r-.5)*.9);
     float fb=TX(p*1.9+n.r*.35,1.9).b,fb2=TX(p*4.3+n.r*.3,4.3).b; float fib=(smoothstep(.17,.03,fb)+.8*smoothstep(.16,.03,fb2))*nu;
     float dic=g.a-TX((p+vS*r*.07)*3.1,3.1).a; vec3 c=mix(mA,mB,clamp(rib*.75+(n.r-.35)*.6,0.,1.)); c=mix(c,mA*.75,nu*.7); c=mix(c,mD*1.25,clamp(fib,0.,1.)*.95); c*=1.+1.1*dic;
     float w=.5+.5*dot(q/(r*max(l,.15)),vS); vec3 li=amb_*(1.0+.5*w)+sun_*(.10+.38*w*w+.30*back_); vec3 e=c*li; float d=(.10+.95*rib*(1.-.85*nu)+7.*fib*fib+.22*n.r)*en;
     #if NG>0
     for(int k=0;k<NG;k++){ vec3 u=p-uGr[k].xyz; float lu=length(u)/uGr[k].w; if(lu<1.){ float wu=.5+.5*dot(u/(uGr[k].w*max(lu,.1)),vS); e=mG*(li*(.55+1.1*wu*wu)+.10)*(1.-.35*smoothstep(.75,1.,lu)); d=9.; } }
     #endif
     if(uBo.w>.001){ vec3 u=p-uBo.xyz; float lu=length(u)/uBo.w+(g.a-.5)*.5; float kb=smoothstep(1.,.75,lu); e=mix(e,uBoC*(li*(.7+.9*w)+.12)*(.7+.6*g.a),kb); d=mix(d,5.,kb); }
     float k=1.-exp(-d*st/r*1.9); A+=T*k*e; T*=1.-k; if(T<.04) break; }
    float a=mix(1.-T,1.,uAl*.75); vec3 c=A+T*uAl*mA*(amb_*.8+sun_*.12); // enveloppe : feuillet, périplasme sombre, membrane
    float nv=nv_; float l1=smoothstep(.16,.03,nv),gap=smoothstep(.08,.18,nv)*smoothstep(.34,.24,nv),l2=smoothstep(.25,.34,nv)*smoothstep(.52,.40,nv); vec3 mc=mix(mB,vec3(1.),.30); c*=1.-.45*gap; c+=mc*(l1*.80+l2*.22)*(amb_*1.0+sun_*(.10+.30*back_+.15*wr_)); c*=.84+.32*wr_; c+=mB*smoothstep(.55,.75,s2.a)*.10*(amb_+sun_*.4); c+=mouille(1.); a=max(a,l1);
    c+=uTint*uFx.y*(fr_*1.8+.2)+vec3(1.,.22,.1)*uFx.x*(.35+fr_); c=mix(c,uTint*1.4,uFx.w); a=mix(a,1.,uFx.w); gl_FragColor=vec4(atmos(c/max(a,.05),vP)*a,a); }` }; };

/** bonus portés par la forme n° i : ceux de la partie en cours, ou, dans la file de la fin (formes passées), seulement ceux choisis jusqu'à elle */
export const bonusDe = (g, i) => { if (!(g.i > i) || !g.mutList) return g.mut || {}; const m = {}; for (const k of g.mutList.filter((_, n) => (g.mutVies?.[n] ?? n + 1) <= i)) m[k] = Math.min(3, (m[k] || 0) + 1); return m; };
