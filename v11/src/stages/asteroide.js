// La chute de l'astéroïde : fin de la vie du moustique (≈ 17 s, puis 10 s d'aube : aube.js). `await asteroide(g, trex)` puis l'évolution enchaîne avec already:true.
// Tout le ciel de feu (bolide, traîne, dôme de lumière, colonne) est peint en espace de direction par un seul maillage ; le reste : mur de poussière, éjectas, cendre.
import * as THREE from '../../vendor/three.module.js';
import { G, ATMOS, shader } from '../core/shade.js';
import { dust } from '../core/env.js';
import { clamp, lerp, smooth, angDiff } from '../core/noise.js';
import { ASTEROIDE } from '../story.js';
import { CALME } from '../core/echelle.js'; import { aube, preparer, DUREE } from './aube.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), dirOf = (az, el, o = V()) => o.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
// repères du film (secondes)
const B0 = 2.9, IMP = 6.5, C0 = 7.35, HIT = 10.15, D0 = 11.45, E0 = 14.7, NOIR = 17.0, AUBE = 17.15, FIN = AUBE + DUREE, RY = 1.4; /* rythme du film jusqu'à l'aube : 23 s en tout */ // AUBE : le jour gris revient, du géant mort au petit animal (aube.js)

/** lumière du film : [t, zénith, horizon, sol, halo, astre, force, brume, ambiance, exposition] */
const LUM = [
  [B0, '#27507f', '#b8a184', '#4d4636', '#d8b078', '#ffe9c8', 1.5, .0036, .75, .92],
  [IMP - .5, '#1c2c48', '#8c6c4c', '#3a2e20', '#e0a868', '#fff0d6', 4.6, .0034, .55, .74],
  [IMP + .4, '#c8b8a0', '#fff0d8', '#8a7050', '#ffffff', '#ffffff', 7, .006, 1.4, 1],
  [C0 + .5, '#1c2238', '#b0663a', '#33241a', '#e08a48', '#ffd098', 3.6, .0036, .55, .86],
  [HIT - .5, '#1c1218', '#9c4420', '#261610', '#d06428', '#ffa45c', 2.7, .005, .5, .92],
  [HIT + .35, '#24100c', '#8a3c1c', '#1c0e0a', '#c85c24', '#ff9a50', 2.2, .026, .5, .95],
  [D0 - .1, '#3c140c', '#c84818', '#24100a', '#ff6a20', '#ff8038', 1.6, .02, .5, .95],
  [D0 + .6, '#541408', '#e8501a', '#1c0a06', '#ff6018', '#ff7a30', 1.25, .0075, .42, 1.0],
  [E0, '#2e0a05', '#94300f', '#140604', '#c84412', '#ff6a28', .95, .010, .32, 1.0],
  [NOIR - .4, '#0c0403', '#3a0f07', '#060202', '#5a1806', '#c04018', .22, .03, .14, .85],
  [18.3, '#020101', '#080302', '#010000', '#100402', '#401008', .02, .05, .03, .6]
].map(k => k.map((x, i) => i > 0 && i < 6 ? new THREE.Color(x) : x));

const CIEL_F = /* glsl */`varying vec3 vD; ${ATMOS}
uniform vec3 uB,uNn,uIm; uniform vec4 uBk,uP; uniform float uTr;
vec3 feu(float x){ x=max(x,0.); return vec3(1.,.27,.05)*x+vec3(.95,.62,.22)*x*x+vec3(.45,.55,.8)*x*x*x*.35; }
// colonne : p en unités où l'impact est à 10 devant ; renvoie (densité, chaleur)
vec2 col3(vec3 p,float age){ float y=p.y+.9, H=10.*(1.-exp(-age*.72)); if(y<0.||y>H*1.25) return vec2(0.); float r=length(p.xz), h=y/max(H,.01);
  float rs=.70+.35*(1.-exp(-age*.4))+.8*exp(-y*1.1)+.10*y+1.55*smoothstep(.42,.9,h)*(1.-exp(-age*.7)); rs*=sqrt(max(1.-pow(h/1.12,6.),0.));
  vec3 q=p*vec3(1.,.72,1.)-vec3(0.,age*.95,0.); float a=atan(p.z,p.x)+y*.35-age*.12; vec4 n1=texture(uN3,q*.115), n2=texture(uN3,q*.31+n1.rrr*.35), n3=texture(uN3,q*.85+n2.rrr*.2);
  float n=n1.r*.42+(1.-n2.g)*.38+(1.-n3.g)*.20; float d=(rs-r)/(.30+.26*rs)+(n-.56)*4.6; d=smoothstep(0.,.55,d);
  // corolle d'éjectas : nappe conique autour du pied
  float Hc=4.6*(1.-exp(-age*.7)), rc=.55+y*.95+y*y*.05, sh=1.-smoothstep(.05,.42+.08*y,abs(r-rc)+(n-.52)*1.3); sh*=smoothstep(Hc,Hc*.35,y)*smoothstep(0.,.35,y)*exp(-max(age-1.7,0.)*1.1); 
  float cr=smoothstep(.40,.66,n2.r*.45+n3.g*.30+n1.g*.25), lim=smoothstep(.15,1.05,r/max(rs,.05)); // fissures incandescentes dans une croûte de fumée
  float heat=(1.-.72*smoothstep(.5,7.,age))*(.10+1.55*cr*cr*(1.-.35*lim)+.55*(1.-lim)*(1.-.6*h))+.95*exp(-y*.62);
  return vec2(max(d,sh*.75),mix(heat,heat*.55+.5*exp(-y*.6),step(d,sh*.75))); }
void main(){ vec3 rd=normalize(vD), col=vec3(0.); float al=0.;
  if(uBk.w>0.){ al=smoothstep(.9982,.9992,dot(rd,uSunDir))*uBk.w; col=skyCol(rd)*al; } // efface le disque du soleil : le bolide éclaire seul
  if(uBk.x>0.||uP.w>0.){ vec3 T=normalize(cross(uNn,uB)); float R=uBk.y, lat=asin(clamp(dot(rd,uNn),-1.,1.)), lon=atan(dot(rd,T),dot(rd,uB)), back=-lon;
    if(back>-.02&&back<uBk.z){ float ab=lon+uTr, bk=max(back,0.); vec4 n=texture(uN3,vec3(ab*1.3,lat*4.5,.2+uTime*.02)), m=texture(uN3,vec3(ab*4.2,lat*13.+n.r*.5,.6-uTime*.05)); float w=R*(.55+2.6*sqrt(bk)+1.2*bk); float la=lat+((n.r-.5)*1.5+(m.r-.5)*.7)*w*smoothstep(0.,.45,bk);
      float b=exp(-la*la/(w*w)*3.2), fil=.12+1.9*pow(smoothstep(.30,.72,m.r*.6+n.r*.4),1.4), end=smoothstep(uBk.z,uBk.z*.35,back)*smoothstep(-.02,.01,back), h=exp(-bk*2.6);
      col+=feu(b*fil*(h*1.35+.12))*end*(uBk.x*3.4+uP.w*.55*(.3+m.r)); col+=vec3(.16,.50,1.)*exp(-pow(lat/(w*2.1),2.)*1.8)*exp(-bk*5.5)*end*uBk.x*1.5; float af=b*fil*smoothstep(.12,.7,bk)*end*.55*min(1.,uBk.x+uP.w); col+=af*(uHorizon*.35+uSunCol*.05); al=max(al,af); }
    if(uBk.x>0.){ float lx=lon>0.?lon*1.55:lon*.72, d=length(vec2(lat,lx))/R, fl=.93+.07*sin(uTime*47.)*sin(uTime*31.); col+=uBk.x*fl*(vec3(1.,.94,.84)*exp(-d*d*3.4)*38.+vec3(1.,.62,.24)*7.*exp(-d*d*.85)+vec3(1.,.55,.22)*.9/(1.+d*d*.8)+vec3(1.,.48,.2)*.16*exp(-d*.2)); float s=length(vec2(lat,(lon-R*.15)*1.25))/R; col+=vec3(.45,.72,1.)*exp(-pow((s-1.75)/.30,2.))*smoothstep(-.3*R,.9*R,lon)*uBk.x*2.6; } }
  float age=uP.x; if(age>0.){ float f=dot(rd,uIm); vec3 sd=normalize(vec3(uIm.z,0.,-uIm.x)); float ang=acos(clamp(dot(rd,normalize(uIm+vec3(0.,-.06,0.))),-1.,1.));
    // dôme de lumière et onde de choc qui balaie tout le ciel
    float Rd=.12+.62*(1.-exp(-age*.9))+max(age-1.1,0.)*.62; float nn=texture(uN2,vec2(atan(dot(rd,sd),f)*.6,ang*.9)).r; float in_=smoothstep(Rd,Rd*.15,ang)*exp(-age*.75); col+=vec3(1.,.80,.52)*in_*4.2*uP.z; col+=vec3(1.,.50,.20)*exp(-ang*3.6)*(.22+1.5*exp(-age*.6))*uP.z; float ed=(ang-Rd)/(.018+.02*age); col+=mix(vec3(1.,.93,.82),vec3(1.,.55,.3),smoothstep(0.,2.2,age))*(exp(-ed*ed)*2.4+smoothstep(-5.,0.,ed)*step(ed,0.)*.22)*(.65+.7*nn)*exp(-age*.55)*uP.z;
    if(uP.y>0.&&f>.45&&rd.y>-.12&&rd.y<.95){ float t0=6./f,t1=14.2/f; const int N=36; float dt=(t1-t0)/float(N), j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))+uTime*.37)); vec3 c3=vec3(0.); float tr=1.; vec3 o=uIm*10.;
      for(int i=0;i<N;i++){ vec3 p=rd*(t0+dt*(float(i)+j))-o; vec2 q=vec2(dot(p,sd),dot(p,uIm)); vec2 s=col3(vec3(q.x,p.y,q.y),age); if(s.x>.004){ float a=1.-exp(-s.x*dt*5.5); float y=max(p.y+.9,0.); vec3 e=feu(s.y)*(.12+1.7*s.y)*mix(vec3(1.),vec3(1.,.42,.30),smoothstep(2.5,7.5,age))+uHorizon*vec3(.16,.10,.08)+vec3(1.,.24,.05)*.45*exp(-y*.5); c3+=tr*a*e; tr*=1.-a; if(tr<.02) break; } }
      tr=clamp((tr-.05)/.95,0.,1.); float k=uP.y; col=col*mix(1.,tr,k)+c3*k; al=max(al,(1.-tr)*k); } }
  gl_FragColor=vec4(max(col,0.),clamp(al,0.,1.)); }`;

/** ciel de feu */
function cielDeFeu() { const m = shader({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uB: { value: V(0, 1, 0) }, uNn: { value: V(1, 0, 0) }, uIm: { value: V(0, 0, 1) }, uBk: { value: new THREE.Vector4(0, .02, .1, 0) }, uP: { value: new THREE.Vector4(0, 0, 0, 0) }, uTr: { value: 0 } }, vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`, fragmentShader: CIEL_F }); const d = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 20), m); d.frustumCulled = false; d.renderOrder = -9; return d; }

/** mur de poussière soulevé par l'onde de choc : 7 rideaux arqués */
function mur(T) { const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(2, 1, 60, 6); g.setAttribute('position', p.attributes.position); g.setIndex(p.index); g.setAttribute('aI', new THREE.InstancedBufferAttribute(new Float32Array([6, 5, 4, 3, 2, 1, 0]), 1)); g.instanceCount = 7;
  const m = shader({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uO: { value: V() }, uIm: { value: V(0, 0, 1) }, uD: { value: 100 }, uK: { value: 0 }, uHh: { value: 1 }, uHT: { value: T?.tex ?? null }, uTR: { value: T?.R ?? 0 } }, vertexShader: /* glsl */`attribute float aI; uniform vec3 uO,uIm; uniform float uD,uTime,uHh; varying vec3 vP; varying vec3 vU; void main(){ float x=position.x*170., y=position.y+.5; vec3 s=vec3(uIm.z,0.,-uIm.x); float h=(17.+aI*4.5)*y*uHh; vec3 p=uO+s*x+uIm*(uD+aI*5.5-x*x*.0011+sin(x*.07+aI*2.)*3.+y*y*5.)+vec3(0.,h-4.,0.); vP=p; vU=vec3(x*.035+aI*3.7,y,aI); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: /* glsl */`varying vec3 vP,vU; ${ATMOS} uniform sampler2D uHT; uniform float uK,uTR; uniform vec3 uIm; void main(){ vec3 q=vec3(vU.x,vU.y*1.1-uTime*.22,vU.z*.37+uTime*.05); vec4 a=texture(uN3,q*.55), b=texture(uN3,q*1.7+a.rrr*.3); float n=a.r*.5+(1.-a.g)*.25+(1.-b.g)*.25; float y=vU.y; float d=smoothstep(.0,.20,n-.20-y*.50+.14*(1.-y)); float e=distance(vP,cameraPosition); float al=d*.62*smoothstep(2.,14.,e)*smoothstep(1.,.75,abs(vU.x-vU.z*3.7)/5.95); if(uTR>0.&&all(lessThan(abs(vP.xz),vec2(uTR)))){ float g=texture2D(uHT,(vP.xz+uTR)/(2.*uTR)).r; al*=smoothstep(-.2,2.2,vP.y-g); }
     float li=.35+.9*pow(b.r,1.5)+.5*y; vec3 c=mix(vec3(.10,.055,.035),vec3(.66,.40,.24),smoothstep(.30,.72,n+y*.18))*(uSunCol*.40*li+uHorizon*.35); c+=uSunGlow*.55*pow(max(n-.25,0.),2.)*exp(-y*2.5)*2.; gl_FragColor=vec4(airFog(c,normalize(vP-cameraPosition),e*.5,cameraPosition.y),clamp(al*uK,0.,1.)); }` });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = 7; M.userData.noReflect = true; M.visible = false; p.dispose(); return M; }

/** éjectas qui retombent : des centaines d'étoiles filantes, un seul appel */
function ejectas(n = 900) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); const a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = Math.random(); g.setAttribute('aO', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = shader({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uO: { value: V() }, uIm: { value: V(0, 0, 1) }, uQ: { value: new THREE.Vector4(0, 0, 1, 800) } }, vertexShader: /* glsl */`attribute vec4 aO; uniform vec3 uO,uIm; uniform vec4 uQ; varying vec2 vU; varying float vA; varying float vH;
     void main(){ float a=aO.x*6.2832, r=mix(14.,430.,aO.y*aO.y*.6+aO.y*.4), H=60.+r*.62; float k=fract(uQ.y*(.16+.22*aO.z)*(1.6-.9*aO.y)+aO.w*7.); vec3 v=normalize(vec3(-uIm.x*.55+(aO.z-.5)*.22,-1.,-uIm.z*.55+(aO.w-.5)*.22)); vec3 g=uO+vec3(sin(a)*r,-2.,cos(a)*r); vec3 p=g-v*H*(1.-k)*1.15; float L=(5.+r*.085)*(.5+1.9*aO.z*aO.z)*smoothstep(0.,.25,k); vec3 V=normalize(p-cameraPosition), s=normalize(cross(v,V)); float d=distance(p,cameraPosition); float w=max(.035+.05*aO.z,1.15*d/uQ.w)*(.6+.8*aO.z); vec3 q=p-v*L*position.y+s*position.x*w*(1.-.6*position.y); vU=position.xy; vH=aO.z; vA=step(fract(aO.w*13.7+aO.x*3.1),uQ.x)*smoothstep(0.,.12,k)*smoothstep(1.,.96,k)*smoothstep(4.,12.,d)*uQ.z; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); if(vA<=0.) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: `varying vec2 vU; varying float vA,vH; void main(){ float x=1.-abs(vU.x), y=1.-vU.y; float b=x*x*(y*y*y+.12*y)+exp(-(vU.x*vU.x*3.+vU.y*vU.y*900.))*1.5; gl_FragColor=vec4(mix(vec3(1.,.32,.07),vec3(1.,.78,.45),y*y*y*.8+vH*.2)*b*vA*(3.+5.*vH),1.); }` });
  const M = new THREE.Mesh(g, m); M.frustumCulled = false; M.renderOrder = 6; M.visible = false; M.onBeforeRender = (R, s, c) => { m.uniforms.uQ.value.w = (R.getRenderTarget()?.height ?? 800) / (2 * Math.tan(c.fov * Math.PI / 360)); }; return M; }

/** instances d'arbres du décor (pour choisir la scène et les coucher) */
function arbres(w) { const L = [], M = new THREE.Matrix4(); w.group.traverse(o => { if (!o.isInstancedMesh || !o.castShadow || o.count > 700) return; o.geometry.boundingBox || o.geometry.computeBoundingBox(); const h = o.geometry.boundingBox.max.y; if (h < 1.7) return; const it = []; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); const m = M.clone(), e = m.elements; it.push({ m, x: e[12], y: e[13], z: e[14], h: h * Math.hypot(e[4], e[5], e[6]), r: Math.abs(Math.sin(e[12] * 12.9 + e[14] * 78.2) * 43758.5) % 1 }); } L.push({ o, it }); }); return L; }

/** cherche une clairière avec vue dégagée vers l'horizon de l'impact */
function scene(w, A, az, p) { const wy = G.u.uWaterY.value, T = A.flatMap(a => a.it).filter(t => t.h > 1.6), f = dirOf(az, 0), s = V(f.z, 0, -f.x); let best = null, bs = 1e9; const R = Math.min(84, w.R * .66);
  for (let i = 0; i < 420; i++) { const a = i * 2.39996, r = R * Math.sqrt(i / 420), x = i ? Math.sin(a) * r : clamp(p.x, -R, R), z = i ? Math.cos(a) * r : clamp(p.z, -R, R), h = w.hAt(x, z); if (h < wy + .35 || w.spawnOK && !w.spawnOK(x, z, {})) continue; let c = 0; for (const k of [-15, -8, 5, 12]) c += Math.abs(w.hAt(x + f.x * k, z + f.z * k) - h) * .7; for (const k of [14, 20, 26, 34]) { if (w.hAt(x + f.x * k + s.x * 4, z + f.z * k + s.z * 4) < wy) c -= 1.6; } for (const k of [-5, 5]) c += Math.abs(w.hAt(x + s.x * k, z + s.z * k) - h) * .7;
    for (const t of T) { const X = t.x - x, Z = t.z - z, u = X * f.x + Z * f.z, v = Math.abs(X * s.x + Z * s.z); { const cx = t.x - (x - (f.x * 11 - s.x * 1.8)), cz = t.z - (z - (f.z * 11 - s.z * 1.8)), D = Math.hypot(cx, cz), da = angDiff(az, Math.atan2(cx, cz)); if (D < 46 && da > -.35 && da < 1.15) c += (da > .1 ? 70 : 24) * t.h / (D * D * .22 + 12); if (D < 4) c += 30; } if (u > -14 && u < 3 && v < 5.5) c += 20; else if (u >= 3 && u < 80 && v < u * .55 + 3) c += 3 * t.h / (u + 6); } if (c < bs) { bs = c; best = [x, z]; } } return best ?? [p.x, p.z]; }

/** dégage le couloir entre la caméra des plans fixes et le T. rex : rien de haut contre l'objectif ni sur l'axe */
function degager(w, st, az, len) { const f = dirOf(az, 0), s = V(f.z, 0, -f.x), gene = (x, y, z, h) => { const X = x - st.x, Z = z - st.z, u = X * f.x + Z * f.z, v = X * s.x + Z * s.z; return h > .55 && u < len * .4 && u > -len * 3.6 && Math.abs(v - len * .2) < len * .55 + Math.min(2.5, h * .4); }, M = new THREE.Matrix4(), Z0 = new THREE.Matrix4().makeScale(0, 0, 0);
  w.group.traverse(o => { if (o.cacher) return o.cacher((x, y, z, r) => gene(x, y, z, r)); let q = o; while (q) { if (q.cacher) return; q = q.parent; } if (!o.isInstancedMesh || o.count > 2500) return; o.geometry.boundingBox || o.geometry.computeBoundingBox(); const H = o.geometry.boundingBox.max.y; let ch = false; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); const e = M.elements, h = H * Math.hypot(e[4], e[5], e[6]); if (gene(e[12], e[13], e[14], h)) { o.setMatrixAt(i, Z0); ch = true; } } if (ch) o.instanceMatrix.needsUpdate = true; }); }

/** rex : le T. rex du film. C'est le joueur, ou, depuis le moustique, la bête qu'on vient de piquer */
export async function asteroide(g, rex = g.player) {
  const L = g.R.look, u = G.u, p = rex, w = g.world, S = g.scene, C0m = g.camera;
  // --- photographie de tout ce qu'on touche
  const L0 = { ...L, tint: L.tint.clone(), lift: L.lift.clone(), fadeCol: L.fadeCol.clone() }, U0 = Object.fromEntries(Object.entries(u).filter(([k]) => !['uTime', 'uN3', 'uN2', 'uPlayer'].includes(k)).map(([k, v]) => [k, v.value?.clone ? v.value.clone() : v.value])), env0 = S.environmentIntensity;
  g.state = 'cine'; g.holdPlayer = true; g.slow = 1; g.slowT = 0; g.tension = 0; p.ab && (p.ab.t = 0); p.push = null; p.inv = 9; p.c.fx?.value.set(0, 0, 0, 0); g.timers.length = 0; g.ui.hud?.(false); g.ui.say?.(''); g.ui.astuce?.classList.remove('on'); g.input.enabled = true; g.input.take();
  if (w.aster) { w.aster.off = true; if (w.aster.mesh) w.aster.mesh.visible = false; } let dome = null; w.group.traverse(o => { if (o.name === 'sky') dome = o; }); const sk = dome?.material.uniforms, sun0 = u.uSunDir.value.clone();
  // --- trajectoire : grand cercle du point lumineux jusque sous l'horizon
  const ad = w.aster?.dir, A0 = ad ? V().copy(ad.isVector3 ? ad : V(...ad)).normalize() : dirOf(p.yaw + .25, .72); if (A0.y < .35) { A0.y = .5; A0.normalize(); } const az0 = Math.atan2(A0.x, A0.z), az1 = az0 - .92, B1 = dirOf(az1, -.03), Nn = V().crossVectors(A0, B1).normalize(), arc = A0.angleTo(B1), Im = dirOf(az1, 0), sideI = V(Im.z, 0, -Im.x), ball = V();
  // --- objets
  const grp = new THREE.Group(), ciel = cielDeFeu(), wall = mur(w.terrain), ej = ejectas(), W0 = [-Im.x * 24, 1.5, -Im.z * 24], deb = dust({ n: 1100, box: [34, 14, 34], size: .07, color: '#ff9a4a', alpha: .9, additive: true, vel: W0, sway: .6, glow: 1.6 }), cen = dust({ n: 6000, box: [24, 12, 24], size: .062, color: '#cdb4a8', glow: 2.4, alpha: .95, soft: .3, vel: [-Im.x * .5, -.75, -Im.z * .5], sway: .5 }), brz = dust({ n: 420, box: [26, 12, 26], size: .05, color: '#ff7a28', alpha: 1, additive: true, vel: [-Im.x * .9, .7, -Im.z * .9], sway: .8, glow: 3.2 });
  deb.visible = cen.visible = brz.visible = false; grp.add(ciel, wall, ej, deb, cen, brz); S.add(grp); const Q = ciel.material.uniforms, wu = wall.material.uniforms, eu = ej.material.uniforms; Q.uNn.value.copy(Nn); Q.uIm.value.copy(Im); wu.uIm.value.copy(Im); eu.uIm.value.copy(Im);
  const bois = arbres(w); w.group.traverse(o => { if (!o.isInstancedMesh) return; o.geometry.boundingBox || o.geometry.computeBoundingBox(); if (o.geometry.boundingBox.max.y < 3.4) { o.castShadow = false; o.userData.noReflect = true; } }); /* allège : ≤ 300 appels */ const M = new THREE.Matrix4(), qR = new THREE.Quaternion(), ax = V(-Im.z, 0, Im.x), e12 = [0, 0, 0]; // axe de chute : les cimes partent dans le sens du souffle
  // bandes noires
  const bar = document.createElement('div'); bar.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:1;box-sizing:border-box;border:solid #000;border-width:0;transition:border-width 1.1s ease'; const uiEl = document.getElementById('ui'); uiEl ? uiEl.before(bar) : document.body.append(bar); bar.style.setProperty('--bn', innerWidth < innerHeight ? '4.5vh' : '6.5vh'); requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.borderWidth = innerWidth < innerHeight ? '4.5vh 0' : '6.5vh 0'; }));

  g.input.film = true; const passer = document.createElement('p'); passer.textContent = g.input.doigt ? 'Touche l’écran pour passer' : 'Clic ou espace pour passer'; passer.style.cssText = 'position:absolute;margin:0;right:20px;bottom:calc(-1 * var(--bn) + (var(--bn) - 18px) / 2);font-size:14px;line-height:18px;color:#cfc8ba;opacity:0;transition:opacity .5s'; bar.append(passer);
  let au = null, prets = null, attente = 0; const near0 = C0m.near, sh0 = g.R.shR; preparer().then(x => prets = !!x);
  let T = 0, k = RY, plan = '', done; const fini = new Promise(r => done = r), ev = new Set(), once = (n, t, f) => { if (T >= t && !ev.has(n)) { ev.add(n); f(); } }, st = V().copy(p.pos), cam0 = C0m.position.clone(), q0 = C0m.quaternion.clone(), fov0 = C0m.fov, tmp = V(), tm2 = V(), look = V(), rexLook = V(), qq = new THREE.Quaternion(); let wantYaw = az0 - .1;
  const bake = i => { if (dome) g.R.bakeEnv(dome, i); }, front = t => lerp(150, -70, clamp((t - (C0 + .5)) / ((HIT - C0 - .5) * 220 / 150))); // distance du front de choc (0 = le T. rex)
  const place = () => { const [x, z] = scene(w, bois, az1, p.pos), dx = x - p.pos.x, dz = z - p.pos.z; p.pos.set(x, w.hAt(x, z), z); p.sp = 0; p.yaw = az1 + .5; p.c.legs?.forEach(l => l.init = false); st.copy(p.pos); wu.uO.value.copy(st); eu.uO.value.copy(st); degager(w, st, az1, p.len); for (const a of bois) a.it.forEach((t, i) => { a.o.getMatrixAt(i, M); if (!M.elements[0] && !M.elements[5] && !M.elements[10]) t.fin = 1; }); let i = 0; for (const b of g.beasts) { b.eaten || (b.dead = b.role === 'predator' && b.mode !== 'air'); const a = 1.1 * (i % 2 ? 1 : -1) * (.6 + (i * .37) % 1), d = 11 + (i * 5.3) % 15, X = st.x + Math.sin(az1 + a * .55) * d, Z = st.z + Math.cos(az1 + a * .55) * d; if (b.mode !== 'swim') { b.pos.set(X, b.mode === 'air' ? b.pos.y : w.hAt(X, Z), Z); b.c?.legs?.forEach(l => l.init = false); b.state = 'wander'; } i++; } };
  const fuite = v => { for (const b of g.beasts) if (b.role !== 'item' && b.pos) b.force = { yaw: az1 + Math.PI + ((b.phase || 0) % 1.4 - .7), sp: (b.d.speed || 4) * v }; };

  // --- image par image
  g.cine = (dt, dt0) => {
    const appui = g.input.take(); if (appui && T > 2.2) { k = T < AUBE ? 9 : 5; passer.style.opacity = 0; } /* un appui trop tôt (il mordait encore) ne compte pas */ else if (T > 2.2 && T < FIN - 2 && k < 2) passer.style.opacity = .9; let T1 = T + dt0 * k; if (T < AUBE && T1 >= AUBE) { if (prets === null && (attente += dt0) < 4) T1 = AUBE - .001; /* bêtes encore en préparation */ else if (!prets) return fin(); else { k = 1; T1 = AUBE; passer.style.opacity = .9; } } /* l'aube se regarde à vitesse normale ; un nouvel appui la passe */ if (T1 >= AUBE - .001 && k === RY) k = 1; T = T1; p.inv = 9; const age = T - IMP;
    if (T >= AUBE) { if (!au) { plan = 'E'; g.ui.say?.(''); wall.visible = ej.visible = cen.visible = brz.visible = deb.visible = ciel.visible = false; au = aube(g, { w, p, dome, sk, grp, az: az1 }); g.sfx('wind'); } au.maj(dt0 * k); if (T >= FIN) fin(); return; }
    // textes et sons
    once('t0', .7, () => g.ui.say?.(ASTEROIDE[0], 3.4)); once('t1', 4.3, () => g.ui.say?.(ASTEROIDE[1], 2.3)); once('t2', 9.0, () => g.ui.say?.(ASTEROIDE[2], 3.9)); once('t3', 13.2, () => g.ui.say?.(ASTEROIDE[3], 5));
    once('s0', 1.6, () => g.sfx('thunder', { size: .4 })); once('s1', B0, () => g.sfx('fire', { size: 2 })); once('s2', B0 + 1.6, () => g.sfx('wind')); once('s3', 8.7, () => g.sfx('thunder', { size: .7 })); once('s4', HIT - .12, () => { g.sfx('impact'); g.sfx('wind', { size: 2 }); }); once('s5', D0 + .1, () => g.sfx('fire', { size: 2 })); once('s6', D0 + 1.9, () => g.sfx('thunder')); once('s7', E0 + .2, () => g.sfx('wind')); once('s8', E0 + 1, () => g.sfx('thunder', { size: .5 }));
    // coupes (le décor se recale pendant qu'on ne voit pas)
    once('B', B0, () => { place(); plan = 'B'; });
    once('I', IMP, () => { fuite(.9); }); once('C', C0, () => { plan = 'C'; p.yaw = az1 + .28; p.c.legs?.forEach(l => l.init = false); u.uSunDir.value.copy(dirOf(az1, .2)); lum(C0 + .5); bake(.9); wall.visible = true; });
    once('H', HIT, () => { p.c.act?.('hit', .9); p.push = V().copy(Im).multiplyScalar(-4.5); deb.visible = true; fuite(1.25); });
    once('D', D0, () => { plan = 'D'; wantYaw = p.yaw = az1 + 1.05; p.push = null; p.sp = 0; p.c.legs?.forEach(l => l.init = false); lum(D0 + .6); u.uSunDir.value.copy(dirOf(az1, .13)); bake(.45); deb.visible = false; wall.visible = false; ej.visible = cen.visible = brz.visible = true; for (const b of g.beasts) if (b.mode !== 'air') b.dead = true; });
    once('R', D0 + .75, () => { p.c.act?.('roar', 2.1); g.sfx('roar', { size: 1.4 }); });
    lum(T);
    // le bolide
    if (T < IMP + .1) { const s = T < B0 ? .02 * T / B0 : .02 + .98 * Math.pow(clamp((T - B0) / (IMP - B0)), 1.55); ball.copy(A0).applyAxisAngle(Nn, arc * s); Q.uB.value.copy(ball); Q.uTr.value = arc * s; const g0 = smooth(.2, B0, T), g1 = smooth(B0, IMP, T); Q.uBk.value.set(lerp(.30, .6, g0) + g1 * .95, lerp(.0095, .0145, g0) + (T > B0 ? .006 + .030 * g1 : 0), Math.min(1.25, .03 + .05 * g0 + arc * s * 1.05), 0); if (T > B0) { tmp.copy(ball); tmp.y = Math.max(tmp.y, .21); u.uSunDir.value.copy(tmp.normalize()); } }
    else { Q.uBk.value.x = 0; Q.uB.value.copy(B1); Q.uTr.value = arc; Q.uBk.value.y = .05; Q.uBk.value.z = 1.25; }
    Q.uBk.value.w = T > B0 ? 1 : 0; Q.uP.value.set(Math.max(0, age - .35), T > C0 - .2 ? smooth(C0 - .2, C0 + .4, T) * (1 - smooth(E0 + .5, NOIR, T)) : 0, T > IMP ? 1 - smooth(D0, E0, T) * .75 : 0, T > IMP ? .9 * (1 - smooth(C0, D0, T)) : 0);
    // l'éclair : blanc total, silence, puis le jour revient par le feu
    L.flash = T < IMP - .16 ? 0 : T < C0 ? smooth(IMP - .16, IMP + .05, T) : 1 - smooth(C0, C0 + 1.05, T);
    // souffle : herbe, arbres, poussière
    const d = front(T), so = T < B0 ? 0 : T < HIT ? smooth(HIT - .35, HIT, T) : lerp(1, .16, smooth(HIT + .9, D0, T)); if (T > B0) { const a = lerp(.6, 3.4, so) * (T > D0 ? .42 : 1); u.uWind.value.set(-Im.x * a, -Im.z * a); } if (T < D0) { wu.uD.value = d; wu.uK.value = smooth(C0 + .4, C0 + 1.1, T); } else { const n = smooth(E0 - 1.1, NOIR - .2, T); wall.visible = n > 0; wu.uD.value = lerp(95, 16, n); wu.uHh.value = lerp(.7, 3.2, n); wu.uK.value = smooth(0, .3, n); }
    if (T > C0 && T < D0 + 1.5) for (const { o, it } of bois) { let ch = false; it.forEach((t, i) => { const s = (t.x - st.x) * Im.x + (t.z - st.z) * Im.z, h = (d - s) < 0 ? Math.min(3, (s - d) / 46) : 0; if (h <= 0 || t.fin) return; ch = true; if (h >= 2.6) t.fin = 1; const mx = t.r > .38 ? 1.0 + t.r * .45 : .25 + t.r * .9, a = mx * (1 - Math.exp(-h * h * 9)) * (1 + .22 * Math.sin(h * 11) * Math.exp(-h * 2.6)); const e = clamp(((t.x - st.x) * sideI.x + (t.z - st.z) * sideI.z) * .03, -.85, .85) + (((t.r * 7.7) % 1) - .5) * .8; qR.setFromAxisAngle(tmp.copy(ax).multiplyScalar(Math.cos(e)).addScaledVector(Im, -Math.sin(e)), a); M.makeRotationFromQuaternion(qR).multiply(t.m); M.elements[12] = t.x; M.elements[13] = t.y; M.elements[14] = t.z; o.setMatrixAt(i, M); }); if (ch) o.instanceMatrix.needsUpdate = true; }
    // retombées
    eu.uQ.value.x = smooth(D0 - .2, D0 + 1.4, T); eu.uQ.value.y = T; eu.uQ.value.z = 1 - smooth(E0 - .1, E0 + 1.7, T); cen.material.uniforms.uP.value.z = .95 * smooth(D0 + 1, E0, T); brz.material.uniforms.uP.value.z = 1 - smooth(E0 + 1, NOIR, T); if (T > D0 && T < E0 + .6 && Math.random() < dt0 * 9) { const a = Math.random() * 6.28, r = 7 + Math.random() * 26, x = st.x + Math.sin(a) * r, z = st.z + Math.cos(a) * r; g.fx.burst(tmp.set(x, w.hAt(x, z) + .15, z), { n: 12, color: '#ff8a35', speed: 2.6, up: 3.4, grav: 8, size: .16, life: .8 }); }
    if (T > HIT - .1 && T < HIT + .7 && Math.random() < .7) g.fx.burst(tmp.copy(st).addScaledVector(Im, 3 + Math.random() * 6).addScaledVector(sideI, (Math.random() - .5) * 14).setY(st.y + .4), { n: 5, color: '#7a4a30', speed: 5, up: 1.5, size: 1.6, life: 1.1, growS: 2, add: false, alpha: .4 });
    // le T. rex : lève la tête, encaisse, rugit, puis baisse la tête
    if (T < B0) p.steer(wantYaw, 0, .75, 3, dt); else { p.yawRate = 0; p.sp = 0; } p.place(dt, { y: p.pos.y });
    if (T < IMP) rexLook.copy(p.pos).addScaledVector(T < B0 ? A0 : ball, 60).setY(p.pos.y + (T < B0 ? A0.y : Math.max(.12, ball.y)) * 60 * smooth(.2, 1.6, T) + 1.5); else if (T < D0) rexLook.copy(p.pos).addScaledVector(Im, 60).setY(p.pos.y + 14); else rexLook.copy(p.pos).addScaledVector(dirOf(p.yaw, 0, tm2), 30).setY(p.pos.y + lerp(15, -16, smooth(E0 - .4, E0 + 1.6, T))); p.anim(dt, { look: rexLook }); if (plan === 'D' && !ev.has('pied') && p.c.legs?.length === 2) { ev.add('pied'); const k = p.c.legLen * p.obj.scale.x * .285, y = p.yaw; p.c.legs.forEach((l, i) => { const q = i ? -k : k; l.plant.set(l.nx + Math.sin(y) * q, 0, l.nz + Math.cos(y) * q); l.plant.y = w.hAt(l.plant.x, l.plant.z); l.pos.copy(l.plant); l.stance = true; }); }
    // étalonnage
    L.bloom = lerp(.45, .85, smooth(B0, IMP, T)) * (T > D0 ? .8 : 1); L.rays = T < IMP ? lerp(L0.rays, .7, smooth(B0, B0 + 1, T)) : T < D0 ? .5 : .3; L.contrast = lerp(L0.contrast, 1.24, smooth(0, B0, T)); L.vignette = lerp(L0.vignette, .55, smooth(D0, E0, T)); L.dof = 0; L.hurt = 0; L.ca = .0012 + .006 * so * (T < D0 ? 1 : 0); L.wave = T > C0 && T < D0 ? .8 * so : T > D0 ? .25 : 0;
    L.fadeCol.setRGB(0, 0, 0); L.fade = smooth(E0 + .9, NOIR, T);
    if (T >= FIN) fin();
  };
  /** interpole la palette du film */
  function lum(t) { if (t < B0) { const a = smooth(.3, B0, t); u.uZenith.value.copy(U0.uZenith).lerp(LUM[0][1], a * .7); u.uSunCol.value.copy(U0.uSunCol).multiplyScalar(1 - .25 * a); L.exposure = lerp(L0.exposure, .95, a); return; }
    let i = 0; while (i < LUM.length - 2 && LUM[i + 1][0] < t) i++; const A = LUM[i], B = LUM[i + 1], q = smooth(A[0], B[0], t); [u.uZenith, u.uHorizon, u.uGround, u.uSunGlow, u.uSunCol].forEach((x, j) => x.value.lerpColors(A[j + 1], B[j + 1], q)); u.uSunCol.value.multiplyScalar(lerp(A[6], B[6], q)); u.uFogD.value = lerp(A[7], B[7], q); S.environmentIntensity = lerp(A[8], B[8], q); L.exposure = lerp(A[9], B[9], q); u.uCloudSh.value = 0; u.uClouds.value.x = lerp(U0.uClouds.x, .74, smooth(IMP, D0, t)); u.uClouds.value.z = t > IMP ? 3 : 1; if (sk) { const n = smooth(IMP, D0, t); sk.uClD.value.setRGB(lerp(.35, .05, n), lerp(.28, .02, n), lerp(.27, .014, n)); sk.uCl.value.setRGB(1, lerp(.88, .5, n), lerp(.72, .3, n)); } }

  // --- caméra
  g.camFocus = V(); g.camFn = (C, dt) => { if (!g.camFocus) return; /* film quitté */ if (au) return au.cam(C);
    const nar = C.aspect < 1, f = nar ? 14 : 0, len = p.len, gnd = (v, c) => { const h = w.hAt(v.x, v.z) + c; if (v.y < h) v.y = h; if (w.def.mode !== 'swim' && v.y < u.uWaterY.value + .3) v.y = u.uWaterY.value + .3; }, pose = (az, el, dist, h, side, laz, lel, fov) => { C.position.copy(st).addScaledVector(dirOf(az, 0, tm2), -dist).addScaledVector(sideI, side); C.position.y = st.y + h; gnd(C.position, .4); C.up.set(0, 1, 0); look.copy(C.position).add(dirOf(laz, lel, tm2)); C.lookAt(look); C.fov = fov; }; C.near = .1;
    if (T < B0) { const a = smooth(0, 2, T), az = az0 - .16, d = len * lerp(1.75, 1.5, smooth(0, B0, T)); st.copy(p.pos); pose(az, 0, d, len * .13, -len * .42, az + .10, .27 + .06 * a, lerp(52, 50, a) + f); C.position.lerpVectors(cam0, tmp.copy(C.position), a); C.quaternion.copy(qq.copy(q0).slerp(C.quaternion, a)); C.fov = lerp(fov0, C.fov, a); }
    else if (T < C0) { const s = clamp((T - B0) / (IMP - B0)), ba = Math.atan2(ball.x, ball.z), c0 = az1 + (nar ? .12 : .30), pan = nar ? .52 : .30; pose(az1 + .18, 0, len * lerp(2.15, 1.85, s) * (nar ? 1.2 : 1), len * .16, nar ? 0 : len * .34, c0 + angDiff(c0, ba) * pan, lerp(.32, .25, s) + (nar ? .08 : 0), 60 + f); }
    else if (T < D0) { const s = (T - C0) / (D0 - C0); pose(az1 + .10, 0, len * lerp(2.6, 1.95, smooth(0, 1, s)), len * lerp(.24, .17, s), len * .42, az1 + .04, lerp(.29, .27, s), lerp(60, 55, s) + f); }
    else if (T < E0) { const s = (T - D0) / (E0 - D0); pose(az1 - .10 + .10 * s, 0, len * lerp(2.15, 1.85, s) * (nar ? 1.45 : 1), len * .10, len * .12, az1 + .02, lerp(.25, .27, s), 50 + f); }
    else { const s = smooth(0, 1, (T - E0) / (18.3 - E0)); pose(az1 + .0 + .04 * s, 0, len * lerp(1.85, 1.6, s) * (nar ? 1.45 : 1), len * lerp(.10, .16, s), len * .12, az1 + .02, lerp(.27, .20, s), 50 + f); }
    // secousses : d'abord le sol, puis l'air
    const se = CALME ? 0 : T < C0 ? .05 * smooth(B0 + 1.5, IMP, T) : .10 * smooth(8.5, 9, T) + .95 * smooth(HIT - .12, HIT + .05, T) * Math.exp(-Math.max(0, T - HIT) * 1.7) + (T > D0 ? .035 * (1 - smooth(E0, NOIR, T)) : 0), t = g.t; if (se > .002) { C.position.x += (Math.sin(t * 41) + Math.sin(t * 67 + 1)) * se * .16; C.position.y += (Math.sin(t * 53 + 2) + Math.sin(t * 79)) * se * .13; C.rotateZ((Math.sin(t * 37) + Math.sin(t * 61 + 3)) * se * .011); C.rotateX(Math.sin(t * 47 + 1) * se * .012); }
    C.updateProjectionMatrix(); g.camFocus.copy(p.pos); if (T > B0) g.camFocus.addScaledVector(Im, 5); u.uPlayer.value.set(p.pos.x, p.pos.y, p.pos.z, len * .5);
  };
  /** remet tout en l'état, écran noir ; l'évolution prend la suite */
  function fin() { fait = true; g.input.film = false; au?.fin(); g.R.setShadow(sh0); C0m.near = near0; g.cine = null; g.camFn = null; g.camFocus = null; g.holdPlayer = false; g.input.take(); g.ui.say?.(''); grp.removeFromParent(); grp.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); g.fx.clear(); bar.style.borderWidth = '0'; setTimeout(() => bar.remove(), 1200); for (const [n, v] of Object.entries(U0)) v?.copy ? u[n].value.copy(v) : u[n].value = v; const { tint, lift, fadeCol, ...r } = L0; Object.assign(L, r); L.tint.copy(tint); L.lift.copy(lift); L.fadeCol.copy(fadeCol); S.environmentIntensity = env0; C0m.up.set(0, 1, 0); C0m.fov = fov0; C0m.updateProjectionMatrix(); g.cam.init = false; g.cam.shake = 0; L.flash = 0; L.fade = 1; p.inv = 0;
    // sort du noir en douceur dans le vide de l'évolution
    let t0 = 0; const voile = n => { t0 ||= n; const q = (n - t0) / 1100; if (g.state === 'evolve') L.fade = 1 - smooth(0, 1, q); else if (g.state !== 'cine') return; if (q < 1) requestAnimationFrame(voile); }; requestAnimationFrame(voile); done(); }
  // film quitté en route (retour au titre) : on rend l'écran, l'optique et les objets
  let fait = false; const film = g.cine, camera = g.camFn, veille = () => { if (fait) return; if (g.cine === film) return requestAnimationFrame(veille); fait = true; if (g.camFn === camera) g.camFn = null; bar.remove(); grp.removeFromParent(); au?.fin(); g.R.setShadow(sh0); C0m.near = near0; C0m.up.set(0, 1, 0); }; requestAnimationFrame(veille);
  g.asteroideT = v => v === undefined ? T : (T = v); // réglage / tests
  return fini;
}
