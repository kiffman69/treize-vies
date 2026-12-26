// Les nuages du lieu d'arrivée (employé par planete.js) : quatre dalles emboîtées autour du site (2 400, 800, 160 et 28 km de côté), calculées UNE fois pendant la préparation.
// Tout le travail lourd est fait là : dômes sur dômes à une dizaine d'échelles (tours de 28 km jusqu'aux bourgeons de 30 m), ombres portées longues, creux, lumière.
// Ensuite chaque image ne fait que lire : une tour garde le même aspect de 2 500 km d'altitude jusqu'à ce qu'on y entre, et l'image coûte moins cher qu'un bruit calculé en direct.
//   tH (couches 0..3) : sommet du nuage (km), densité 0..1   ·   tL : lumière directe reçue (ombres comprises), ouverture vers le ciel
import * as THREE from '../../vendor/three.module.js';
export const TAILLES = [2400, 800, 160, 28];

/** lecture, côté planète : position (km, est / nord du site) → sommet et densité, ou lumière */
export const LIT_NUEES = /* glsl */`uniform sampler2DArray tH,tL; uniform vec3 uEs,uNo; uniform float uDal; // uDal : points par dalle
float dal(int k){ return k==0?2400.:k==1?800.:k==2?160.:28.; }
vec4 lk(sampler2DArray t,vec2 x,int k,float fp){ float s=dal(k); return textureLod(t,vec3(x/s+.5,float(k)),log2(max(fp*uDal/s,1.))); }
vec4 lit_(sampler2DArray t,vec2 x,float fp){ float m=max(abs(x.x),abs(x.y)); float g=9.2/uDal; int k=m<13.1&&fp<28.*g?3:m<75.&&fp<160.*g?2:m<375.&&fp<800.*g?1:0; vec4 a=lk(t,x,k,fp); if(k>0){ float s=dal(k), b=max(smoothstep(.36,k==3?.47:.468,m/s),smoothstep(.55,1.,fp*uDal/s/9.2)); if(b>0.) a=mix(a,lk(t,x,k-1,fp),b); } return a; }`;

const COMMUN = /* glsl */`precision highp float; precision highp int; precision highp sampler3D; precision highp sampler2DArray; layout(location=0) out vec4 sortie; uniform float uCote,uN; const float PI=3.14159265, RT=6371.;
uvec2 pcg(uvec2 v){ v=v*1664525u+1013904223u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; v.x+=v.y*1664525u; v.y+=v.x*1664525u; v^=v>>16u; return v; }
vec2 al(ivec2 p,int s){ return vec2(pcg(uvec2(p+1048576)+uvec2(uint(s)*7919u,uint(s)*104729u))>>8)/16777215.; }`;
const H_FS = COMMUN + /* glsl */`uniform sampler2D tNu; uniform vec3 uN0,uEs,uNo; uniform vec4 uNu; uniform vec4 uTemps; // uTemps : graine, abondance, hauteur de la tour, part de nappes
float gn(vec2 p,int s){ ivec2 i=ivec2(floor(p)); vec2 f=p-vec2(i),u=f*f*f*(f*(f*6.-15.)+10.); float r=0.; for(int k=0;k<4;k++){ ivec2 o=ivec2(k&1,k>>1); vec2 g=al(i+o,s)*2.-1., w=mix(1.-u,u,vec2(o)); r+=w.x*w.y*dot(g,f-vec2(o)); } return r*1.9; }
float fb(vec2 p,int s,int n){ float v=0.,a=1.; for(int k=0;k<n;k++){ v+=a*gn(p,s+k); a*=.52; p=mat2(.8,.6,-.6,.8)*p*2.03+11.3; } return v; }
vec2 tourne(vec2 p,int s){ float e=.12,a=gn(p,s); return vec2(gn(p+vec2(0.,e),s)-a,a-gn(p+vec2(e,0.),s))/e; } // remous sans divergence
// dômes ronds de tailles inégales, fondus entre eux : 0 dans les plis, 1 au sommet
float domes(vec2 p,int s,float lisse){ ivec2 i=ivec2(floor(p)); vec2 f=p-vec2(i); float m=0.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ ivec2 o=ivec2(x,y); vec2 a=al(i+o,s),b=al(i+o,s+500); float r=mix(.42,1.04,b.x*b.x*.6+b.y*.4); vec2 q=vec2(o)+.1+.8*a-f; float d=1.-dot(q,q)/(r*r); d=d>0.?sqrt(d)*mix(.55,1.,r):0.; float h=max(lisse-abs(m-d),0.)/lisse; m=max(m,d)+h*h*lisse*.25; } return m; }
vec4 bic(sampler2D t,vec2 uv,vec2 r){ uv=uv*r-.5; vec2 f=fract(uv); uv-=f; vec2 w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f*f+3.*f*f*f)/6., w3=f*f*f/6., w2=1.-w0-w1-w3, g0=w0+w1,g1=w2+w3, a=(uv-.5+w1/g0)/r, b=(uv+1.5+w3/g1)/r; vec4 A=textureLod(t,a,0.),B=textureLod(t,vec2(b.x,a.y),0.),C=textureLod(t,vec2(a.x,b.y),0.),D=textureLod(t,b,0.); return mix(mix(D,C,g0.x),mix(B,A,g0.x),g0.y); }
float carte(vec2 x){ vec3 p=(uEs*x.x+uNo*x.y)/RT; p+=uN0*sqrt(max(0.,1.-dot(p,p))); vec2 u=vec2(atan(p.y,p.x)/(2.*PI)+.5,acos(clamp(p.z,-1.,1.))/PI); return bic(tNu,vec2(u.x*uNu.y+uNu.x,uNu.z>0.?u.y:1.-u.y),vec2(8192.,4096.)).r; }
void main(){ vec2 x=(gl_FragCoord.xy/uN-.5)*uCote; float px=uCote/uN, d=length(x); int S=int(uTemps.x);
  vec2 w=tourne(x/70.,S+1)*2.6+tourne(x/22.,S+2)*.7+tourne(x/7.,S+3)*.16; float M=carte(x+w*.9), Mc=M;
  // l'amas où l'on entre : une grappe de tours, épaisse au centre, déchirée au bord
  float bn=fb((x+w)/34.,S+5,4); float am=smoothstep(64.,4.,d+bn*34.)*.40+.30*smoothstep(15.,1.,length(x+w*.35)+bn*5.); M=max(M*mix(.55,1.,smoothstep(20.,120.,d)),am);
  float champ=smoothstep(-.10,.60,fb((x+w*2.)/150.,S+9,4))*smoothstep(950.,420.,d), nap=smoothstep(.02,.42,fb((x+w)/210.,S+13,3)+(uTemps.w-.5)*.9)*smoothstep(30.,110.,d); // champs de petits cumulus ; nappes basses
  M=max(M*mix(.62,1.,max(champ,smoothstep(420.,950.,d))),champ*.10*uTemps.y); float F=mix(-3.6,-1.9,smoothstep(0.,.12,M))+8.8*M*(1.-.25*M); F+=3.2*smoothstep(9.,1.,length(x+w*.3)); float s=27.; vec2 y=x+w; /* la tour où l'on entre est toujours là */ float tot=0., plat=smoothstep(.26,.62,Mc)*smoothstep(40.,130.,d)*smoothstep(-.35,.15,bn); /* grands voiles frontaux : sommets lisses, à peine houleux */
  for(int j=0;j<11;j++){ float vu=smoothstep(1.5,4.5,s/px); if(vu<=0.) break; 
    vec2 q=mat2(cos(float(j)*1.9),sin(float(j)*1.9),-sin(float(j)*1.9),cos(float(j)*1.9))*y/s; float rude=j<2?1.:mix(.30,1.25,smoothstep(-.45,.45,gn(x/(s*7.)+3.7,S+40+j)+.35*gn(x/(s*2.6),S+60+j))); // par endroits lisse, par endroits bourgeonnant
    float g=domes(q+tourne(q*.6,S+80+j)*(j<4?.075:.06)+(j<4?tourne(q*2.3,S+90+j)*.013+tourne(q*6.1,S+95+j)*.004:vec2(0.)),S+100+j,j<4?mix(.60,.36,rude/1.25):mix(.35,.12,rude/1.25)); /* grands dômes : plis arrondis et irréguliers, jamais une arête droite */ float a=s*(j==0?.16:j==1?.46:j==2?.66:j<5?.50:j<7?.40:.34); rude*=mix(1.,.38,plat); F+=(g-.50)*a*rude*vu*mix(1.,.55,nap); tot+=(g-.50)*(j==0?.26:j==1?.42:j==2?.40:j==3?.30:.16)*vu*mix(1.,.45,plat); s*=.47; y+=tourne(x/s*.35,S+20+j)*s*.05; }
  float bd=fb(y/3.1,S+140,px<.1?6:3), bg=fb(y/11.,S+150,3); F+=bd*1.15*mix(1.,.12,smoothstep(0.,2.6,F))+bg*.8; // bord déchiqueté, sommet épargné
  float bas=.85, H=max(F,0.); H=H/(1.+H/uTemps.z); // une tour ralentit en montant
  float fil=fb(vec2(x.x*.8+x.y*.6,x.y*.8-x.x*.6)*vec2(.05,.3)+w*.05,S+30,4); // nappes : minces, plates, craquelées
  float Fn=(M+.10*champ-.10)*7.+(domes((x+w*.6)/11.,S+31,.4)-.55)*2.4+fil*1.3; float Hn=max(Fn,0.); Hn=Hn/(1.+Hn/1.1); float dn=smoothstep(0.,1.5,Fn);
  float dC=smoothstep(-.05,1.5,F+.3*fil+bd*.5); dC=mix(dC,1.,smoothstep(.25,1.2,F)*.6); H=mix(H,max(Hn,H*.75),nap); float D=mix(dC,max(dn*.8,dC*smoothstep(.6,2.,F)),nap);
  // de loin, la carte mondiale parle : même épaisseur et même transparence que les nuages du reste du globe, pour qu'aucun cercle ne se voie
  float loin=uCote>2000.?1.:uCote>400.?.45:0.; if(loin>0.){ float c=mix(Mc,M,.6*smoothstep(700.,300.,d)), mb=smoothstep(.015,.22,c); c=max(0.,c+mb*(clamp(tot,-.45,.45)*(.45+1.1*c*(1.15-c))+bd*.10)); float Hc=c*3.6+c*c*5.6, tau=c*1.1+c*c*6.; Hc=max(Hc,.12); H=mix(H,Hc,loin); D=mix(D,clamp(sqrt(tau/(14.*Hc)),0.,1.),loin); }
  sortie=vec4(bas+H,D,0.,1.); }`;
const L_FS = COMMUN + /* glsl */`uniform sampler2DArray tH; uniform vec3 uSl; uniform float uDal; uniform int uK; // uSl : direction du soleil (est, nord, haut)
float dal(int k){ return k==0?2400.:k==1?800.:k==2?160.:28.; }
vec2 lh(vec2 x,float fp){ float m=max(abs(x.x),abs(x.y)); int k=uK; for(int i=0;i<3;i++) if(k>0&&m>dal(k)*.49) k--; float s=dal(k); return textureLod(tH,vec3(x/s+.5,float(k)),log2(max(fp*uDal/s,1.))).rg; }
vec3 nor(vec2 x,float e){ return normalize(vec3(lh(x-vec2(e,0.),e).r-lh(x+vec2(e,0.),e).r,lh(x-vec2(0.,e),e).r-lh(x+vec2(0.,e),e).r,2.*e)); }
void main(){ vec2 x=(gl_FragCoord.xy/uN-.5)*uCote; float px=uCote/uN; float h=lh(x,px).r; vec2 dir=normalize(uSl.xy); float te=uSl.z/length(uSl.xy);
  float occ=0., s=max(px*1.6,.02); for(int i=0;i<34;i++){ vec2 H=lh(x+dir*s,max(px,s*.10)); occ=max(occ,smoothstep(0.,.05+s*.085,H.r-h-s*te-.012)*smoothstep(.1,.7,H.g)); s*=1.21; if(s*te>13.) break; }
  vec3 n1=nor(x,max(px,.03)),n2=nor(x,max(px,.16)),n3=nor(x,max(px,.7)); float nl=.42*clamp((dot(n1,uSl)+.02)/1.02,0.,1.)+.26*clamp((dot(n2,uSl)+.05)/1.05,0.,1.)+.32*clamp((dot(n3,uSl)+.10)/1.10,0.,1.); nl*=1.25;
  float o=1.; for(int i=0;i<5;i++){ float r=.10*pow(3.1,float(i)); if(r<px*1.2) continue; float c=(lh(x,r*2.).r-h)/r; o*=1.-.50*smoothstep(0.,1.0,c); o*=1.+.10*smoothstep(0.,.8,-c); } 
  sortie=vec4(nl*(1.-occ),clamp(o,0.,1.),0.,1.); }`;

const V = `void main(){ gl_Position=vec4(position.xy,0.,1.); }`, mat = (fs, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: V, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
/** fabrique les dalles d'un lieu. o = {n, E, N (vecteurs unité : haut, est, nord), S (soleil), nu, tNu, temps:[graine, abondance, hauteur, nappes], points} → {H, L, dispose} */
export async function nuees(q, o, souffle) {
  const N = o.points ?? 2048, opt = f => ({ type: f, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false, anisotropy: 1 });
  const H = new THREE.WebGLArrayRenderTarget(N, N, 4, { ...opt(THREE.HalfFloatType), format: THREE.RGFormat }), L = new THREE.WebGLArrayRenderTarget(N, N, 4, { ...opt(THREE.UnsignedByteType), format: THREE.RGFormat });
  const uv = v => ({ value: v }), mh = mat(H_FS, { uCote: uv(1), uN: uv(N), tNu: uv(o.tNu), uN0: uv(o.n), uEs: uv(o.E), uNo: uv(o.N), uNu: uv(o.nu), uTemps: uv(o.temps) }), ml = mat(L_FS, { uCote: uv(1), uN: uv(N), tH: uv(H.texture), uSl: uv(new THREE.Vector3(o.S.dot(o.E), o.S.dot(o.N), o.S.dot(o.n))), uDal: uv(N), uK: uv(0) });
  const P = N > 1024 ? 3 : 2, t = Math.ceil(N / P); // par carreaux : l'écran en cours ne se fige pas
  const g1 = new THREE.PlaneGeometry(2, 2), c1 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); await Promise.all([mh, ml].map(m => q.r.compileAsync?.(new THREE.Mesh(g1, m), c1))); /* sans bloquer l'écran */
  for (const [m, R] of [[mh, H], [ml, L]]) { R.scissorTest = true; for (let k = 0; k < 4; k++) { m.uniforms.uCote.value = TAILLES[k]; if (m.uniforms.uK) m.uniforms.uK.value = k; for (let y = 0; y < N; y += t) for (let x = 0; x < N; x += t) { R.scissor.set(x, y, t, t); R.texture.generateMipmaps = k === 3 && x + t >= N && y + t >= N; q.go(m, R, k); await souffle(); } } R.texture.generateMipmaps = false; }
  mh.dispose(); ml.dispose(); return { H, L, N, dispose() { H.dispose(); L.dispose(); } }; }
