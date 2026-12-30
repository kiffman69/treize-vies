// Atmosphère commune (air + eau) injectée dans TOUS les matériaux, et outil patch() pour les matériaux sur mesure.
import * as THREE from '../../vendor/three.module.js';
import { makeNoiseTextures } from './noise.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = h => new THREE.Color(h);
/** Uniformes globaux partagés. Modifier via setAtmos(). */
export const G = { u: {
  uTime: { value: 0 }, uSunDir: { value: V3(.4, .8, .3).normalize() }, uSunCol: { value: C('#fff2dd') },
  uZenith: { value: C('#3d74b8') }, uHorizon: { value: C('#c3d9e8') }, uGround: { value: C('#6b6a5c') }, uSunGlow: { value: C('#ffdca8') },
  uFogD: { value: .006 }, uFogH: { value: .03 }, uFogY: { value: 0 },
  uWaterY: { value: -1e5 }, uWaterCol: { value: C('#0b4a63') }, uWaterAbs: { value: V3(.12, .045, .03) }, uWaterGlow: { value: C('#6fd0d8') },
  uCaus: { value: V3(1, .11, .6) }, uCloudSh: { value: 0 }, uClouds: { value: V3(.5, .5, 1) }, uStars: { value: 0 },
  uWind: { value: new THREE.Vector2(.6, .25) }, uPlayer: { value: new THREE.Vector4(0, 0, 0, 1) }, uN3: { value: null }, uN2: { value: null }
} };
export function initShade() { if (G.u.uN3.value) return; const t = makeNoiseTextures(); G.u.uN3.value = t.n3; G.u.uN2.value = t.n2; }

/** a = {sunDir:[x,y,z], sun:'#', sunI, zenith, horizon, ground, sunGlow, fogD, fogH, fogY, waterY, waterCol, waterAbs:[r,g,b], waterGlow, caustics:[force,échelle,vitesse], cloudShadow, clouds:[couverture,échelle,vitesse], stars, wind:[x,z]} */
export function setAtmos(a) {
  const u = G.u, c = (k, v) => v !== undefined && u[k].value.set(v), n = (k, v) => v !== undefined && (u[k].value = v), v3 = (k, v) => v && u[k].value.set(...v);
  if (a.sunDir) u.uSunDir.value.set(...a.sunDir).normalize();
  if (a.sun !== undefined) u.uSunCol.value.set(a.sun).multiplyScalar(a.sunI ?? 1);
  c('uZenith', a.zenith); c('uHorizon', a.horizon); c('uGround', a.ground); c('uSunGlow', a.sunGlow); c('uWaterCol', a.waterCol); c('uWaterGlow', a.waterGlow);
  n('uFogD', a.fogD); n('uFogH', a.fogH); n('uFogY', a.fogY); n('uWaterY', a.waterY ?? -1e5); n('uCloudSh', a.cloudShadow ?? 0); n('uStars', a.stars ?? 0);
  v3('uWaterAbs', a.waterAbs); v3('uCaus', a.caustics); v3('uClouds', a.clouds ?? [0, 1, 1]); if (a.wind) u.uWind.value.set(...a.wind);
}

/** GLSL : uniformes + fonctions skyCol(rd), atmos(col,wp), sunMod(wp), caustic(p). Utilisable dans un ShaderMaterial avec uniforms:{...G.u}. */
export const ATMOS = /* glsl */`
uniform float uTime,uFogD,uFogH,uFogY,uWaterY,uCloudSh,uStars; uniform vec3 uSunDir,uSunCol,uZenith,uHorizon,uGround,uSunGlow,uWaterCol,uWaterAbs,uWaterGlow,uCaus,uClouds; uniform vec2 uWind; uniform vec4 uPlayer;
uniform highp sampler3D uN3; uniform sampler2D uN2;
vec3 skyCol(vec3 rd){ float h=rd.y; vec3 c=mix(uHorizon,uZenith,pow(clamp(h,0.,1.),.55)); c=mix(c,uGround,smoothstep(.02,-.35,h)); float s=max(dot(rd,uSunDir),0.); c+=uSunGlow*(pow(s,6.)*.22+pow(s,40.)*.35); return c; }
float caustic(vec2 p){ p*=uCaus.y; float t=uTime*uCaus.z*.06; vec2 w=(texture2D(uN2,p*.35+t*.3).rb-.5)*.09; float a=texture2D(uN2,p*.55+vec2(t,t*.6)+w).g, b=texture2D(uN2,p*.62-vec2(t*.8,-t*.5)+.37-w).g; a=pow(1.-a,5.); b=pow(1.-b,5.); return min(a,b)*2.6+a*b*2.; }
vec3 sunMod(vec3 wp){ if(wp.y<uWaterY){ float d=uWaterY-wp.y; vec2 q=wp.xz+uSunDir.xz/max(uSunDir.y,.25)*d; return exp(-uWaterAbs*d*.55)*(1.+uCaus.x*(caustic(q)*2.4-.55)*exp(-d*.035)); }
  return vec3(1.-uCloudSh*smoothstep(.47,.62,texture2D(uN2,wp.xz*.0035+uTime*.0025).r)); }
vec3 waterCol(vec3 rd,float y){ float d=max(uWaterY-y,0.); vec3 c=uWaterCol*(.25+.75*exp(-d*.02)); float up=max(rd.y,0.); float s=max(dot(rd,normalize(uSunDir+vec3(0,1.2,0))),0.); c+=uWaterGlow*(up*up*.55+pow(s,7.)*.6)*exp(-d*.018); c*=1.-.55*max(-rd.y,0.); return c; }
vec3 waterFog(vec3 col,vec3 rd,float d,float y){ vec3 a=exp(-uWaterAbs*d); float m=exp(-dot(uWaterAbs,vec3(.30,.38,.32))*d*1.05); return col*a+waterCol(rd,y)*(1.-m); }
vec3 airFog(vec3 col,vec3 rd,float d,float y){ if(d<=0.) return col; float k=uFogH*rd.y; float f=uFogD*exp(-uFogH*(y-uFogY))*(abs(k*d)<1e-3?d:(1.-exp(-k*d))/k); f=max(f,0.); f=f*f/(f+.10); vec3 T=exp(-f*vec3(.86,1.,1.22)); vec3 fr=normalize(vec3(rd.x,max(rd.y,.0)*.6+.015,rd.z)); return col*T+skyCol(fr)*(1.-T); }
vec3 atmos(vec3 col,vec3 wp){ vec3 rd=wp-cameraPosition; float d=length(rd); rd/=max(d,1e-4); float cy=cameraPosition.y;
  if(cy<uWaterY){ float uw=wp.y<uWaterY?d:d*(uWaterY-cy)/max(wp.y-cy,1e-3); return waterFog(airFog(col,rd,d-uw,uWaterY),rd,uw,cy); }
  float uw=wp.y<uWaterY?d*(uWaterY-wp.y)/max(cy-wp.y,1e-3):0.; if(uw>0.) col=waterFog(col,rd,uw,uWaterY-1.); return airFog(col,rd,d-uw,cy); }
/** transmittance scalaire, pour les additifs */
float atmosT(vec3 wp){ float d=distance(wp,cameraPosition); return cameraPosition.y<uWaterY?exp(-dot(uWaterAbs,vec3(.33))*d*1.1):exp(-uFogD*d); }
`;
const VPARS = /* glsl */`
uniform float uTime,uWaterY; uniform vec2 uWind; uniform vec4 uPlayer; uniform sampler2D uN2; uniform highp sampler3D uN3; uniform vec3 uSunDir;`;

const S = THREE.ShaderChunk;
S.fog_pars_vertex = `#ifdef USE_FOG\n varying vec3 vWPos;\n${VPARS}\n#endif`;
S.fog_vertex = /* glsl */`#ifdef USE_FOG
 vec4 wp_ = vec4( transformed, 1.0 );
 #ifdef USE_INSTANCING
  wp_ = instanceMatrix * wp_;
 #endif
 vWPos = ( modelMatrix * wp_ ).xyz;
#endif`;
S.fog_pars_fragment = `#ifdef USE_FOG\n varying vec3 vWPos;\n${ATMOS}\n#endif
#ifdef STANDARD
vec3 bumpN(vec3 n,float h,float s){ vec3 p=-vViewPosition,dx=dFdx(p),dy=dFdy(p),r1=cross(dy,n),r2=cross(n,dx); float det=dot(dx,r1); vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); vec3 r=abs(det)*n-s*g; float l=dot(r,r); return l>1e-24?r*inversesqrt(l):n; }
vec3 bumpD(vec3 n,float hx,float hy,float s){ vec3 p=-vViewPosition,dx=dFdx(p),dy=dFdy(p),r1=cross(dy,n),r2=cross(n,dx); float det=dot(dx,r1); vec3 g=sign(det)*(hx*r1+hy*r2); vec3 r=abs(det)*n-s*g; float l=dot(r,r); return l>1e-24?r*inversesqrt(l):n; }
#endif`;
S.fog_fragment = `#ifdef USE_FOG\n gl_FragColor.rgb = atmos( gl_FragColor.rgb, vWPos );\n#endif`;
S.lights_fragment_begin = S.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight );\n#ifdef USE_FOG\n if ( UNROLLED_LOOP_INDEX == 0 ) directLight.color *= sunMod( vWPos );\n#endif');

const HOOKS_V = { vPars: ['#include <fog_pars_vertex>', 1], vNormal: ['#include <beginnormal_vertex>', 1], vPos: ['#include <begin_vertex>', 1], vPost: ['#include <fog_vertex>', 1] };
const HOOKS_F = { fPars: ['#include <fog_pars_fragment>', 1], fColor: ['#include <color_fragment>', 1], fRough: ['#include <roughnessmap_fragment>', 1], fNormal: ['#include <normal_fragment_maps>', 1], fEmis: ['#include <emissivemap_fragment>', 1], fLight: ['#include <aomap_fragment>', 1], fOut: ['#include <opaque_fragment>', 0] };
let uid = 0;
/** Branche l'atmosphère + des bouts de GLSL. o = {vPars,vNormal,vPos,vPost,fPars,fColor,fRough,fNormal,fEmis,fLight,fOut, uniforms, key} */
export function patch(mat, o = {}) {
  const key = o.key ?? 'p' + (uid++);
  mat.fog = true;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, G.u, o.uniforms || {});
    for (const [k, [inc, after]] of Object.entries(HOOKS_V)) if (o[k]) sh.vertexShader = sh.vertexShader.replace(inc, after ? inc + '\n' + o[k] : o[k] + '\n' + inc);
    for (const [k, [inc, after]] of Object.entries(HOOKS_F)) if (o[k]) sh.fragmentShader = sh.fragmentShader.replace(inc, after ? inc + '\n' + o[k] : o[k] + '\n' + inc);
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}
/** MeshStandardMaterial prêt à l'emploi */
export const std = (params = {}, hooks = {}) => patch(new THREE.MeshStandardMaterial({ roughness: .85, metalness: 0, ...params }), hooks);
/** ShaderMaterial avec uniformes d'atmosphère (inclure ${ATMOS} dans le fragment) */
export const shader = (o) => new THREE.ShaderMaterial({ ...o, uniforms: { ...G.u, ...(o.uniforms || {}) } });
