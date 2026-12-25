// Le fil de la lignée, vu en jouant : les trois os qui s'allument dans un corps vivant, et la lueur dorée de ta famille.
import * as THREE from '../../vendor/three.module.js';
import { osVivant } from '../core/os.js';
import { smooth } from '../core/noise.js';
/** or de ta lignée, le même partout */
export const OR = '#ffb347';

/** les trois os d'un animal, sans jamais casser (les corps faits par `factory` n'ont ni pattes ni spec). `lum(a, b)` : éclat de l'os du haut, puis des deux du bas */
export function os(c, froid = false) {
  let G = null; try { G = c?.spec && c.P && c.B && c.obj ? osVivant(c) : null; } catch (e) { console.info('os', c?.spec?.id, String(e).slice(0, 90)); } if (!G) return null; G.visible = false; if (froid) G.children.forEach((o, i) => { if (o.renderOrder > 20) o.material.uniforms.uC.value.set(['#2f86ff', '#7dbdff', '#d6ecff'][i % 3]); }); /* les mêmes os, sur l'autre branche */
  return { G, lum(a, b = a) { const m = Math.max(a, b); G.suit(m); if (m > .01) G.children.forEach((o, i) => { if (o.renderOrder < 21) o.visible = (i ? b : a) > .01; /* cernes : un par os, une seule matière */ else o.material.uniforms.uAl.value = o.renderOrder > 21 ? b : a; }); }, fin() { G.removeFromParent(); G.dispose(); } };
}
/** allume une fois les os du joueur : un os, puis deux, puis ça s'éteint. Temps réel, même au ralenti */
export function allume(g, tient = 1.3, ecart = .45, retard = 0) {
  const c = g.player?.c, w = g.world, o = os(c); if (!o) return; let t = -retard; const T = ecart + .3 + tient, f = dt => { t += dt / (g.slow || 1); const s = 1 - smooth(T, T + .9, t); o.lum(smooth(0, .25, t) * s, smooth(ecart, ecart + .25, t) * s); if (t > T + 1 || g.player?.c !== c) { o.fin(); const i = w.tick.indexOf(f); if (i >= 0) w.tick[i] = () => {}; } }; w.tick.push(f);
}

/** un regard de côté sur le bras gauche, presque arrêté : la caméra va voir, puis rend la vue. Le joueur garde la main, rien ne peut le blesser */
export function regardeBras(g, D = 3.2) {
  const p = g.player, dieu = g.god, P = new THREE.Vector3(), Q = new THREE.Vector3(), d = new THREE.Vector3(); if (!p || g.camFn) return false; let t = 0, y = p.yaw; g.god = true; g.slowmo(.25, D - .4);
  const f = (C, dt) => {
    g.camFn = null; g.camUpdate(dt); t += dt; if (t >= D || g.state !== 'play' || g.player !== p) { g.god = dieu; return; } g.camFn = f;
    const k = smooth(0, .65, t) * smooth(D, D - .7, t), l = p.len, s = Math.sin(y += (p.yaw - y) * Math.min(1, dt * 3)), c = Math.cos(y), a = C.aspect < 1 ? 1.5 : 1; // gauche = (c, -s), avant = (s, c)
    P.set(p.pos.x + (c * .40 + s * .34) * l * a, p.pos.y + l * .07, p.pos.z + (-s * .40 + c * .34) * l * a); P.y = Math.max(P.y, g.world.hAt(P.x, P.z) + .25); Q.set(p.pos.x + (c * .06 + s * .17) * l, p.pos.y - l * .035, p.pos.z + (-s * .06 + c * .17) * l);
    C.getWorldDirection(d); C.position.lerp(P, k); Q.sub(C.position).normalize(); d.lerp(Q, k).normalize(); C.lookAt(d.add(C.position));
  }; g.camFn = f; return true;
}

/** un regard tout près d'une bête, presque arrêté, puis on rend la vue : une seconde de plan rapproché. Rien ne peut blesser le joueur pendant ce temps */
export function regardeBete(g, b, D = 2.5) {
  const p = g.player, dieu = g.god, P = new THREE.Vector3(), Q = new THREE.Vector3(), d = new THREE.Vector3(); if (!p || g.camFn) return false; let t = 0, a = null; g.god = true; g.slowmo(.2, D - .4);
  const f = (C, dt) => {
    g.camFn = null; g.camUpdate(dt); t += dt; if (t >= D || g.state !== 'play' || g.player !== p || b.dead || b.eaten) { g.god = dieu; return; } g.camFn = f;
    const k = smooth(0, .7, t) * smooth(D, D - .65, t), l = b.len; a ??= Math.atan2(C.position.x - b.pos.x, C.position.z - b.pos.z); const r = l * (C.aspect < 1 ? 3.2 : 2.0);
    P.set(b.pos.x + Math.sin(a) * r, b.pos.y + l * .75, b.pos.z + Math.cos(a) * r); P.y = Math.max(P.y, g.world.hAt(P.x, P.z) + .3); Q.set(b.pos.x, b.pos.y + l * .22, b.pos.z); C.getWorldDirection(d); C.position.lerp(P, k); C.position.y = Math.max(C.position.y, g.world.hAt(C.position.x, C.position.z) + .3); Q.sub(C.position).normalize(); d.lerp(Q, k).normalize(); C.lookAt(d.add(C.position));
  }; g.camFn = f; return true;
}

let tex = null; const image = () => { if (!tex) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,196,96,.34)'); g.addColorStop(.34, 'rgba(255,172,58,.46)'); g.addColorStop(.62, 'rgba(255,150,36,.15)'); g.addColorStop(1, 'rgba(255,140,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); tex = new THREE.CanvasTexture(c); } return tex; };
/** halo de ta famille : il passe à travers les feuilles. `regle(k)` : k = 0..1 */
export function halo(taille) { const m = new THREE.SpriteMaterial({ map: image(), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, fog: false, opacity: 0 }), s = new THREE.Sprite(m); s.scale.setScalar(taille); s.renderOrder = 10; s.userData.noReflect = true; s.visible = false; s.regle = k => { s.visible = k > .01; m.opacity = k; }; s.dispose = () => { s.removeFromParent(); m.dispose(); }; return s; }
/** la bête elle-même, en or, vue à travers les feuilles (même corps, même squelette) + son halo. `regle(k)` : k = 0..1 */
export function dore(c, taille) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uC: { value: new THREE.Color(OR) }, uAl: { value: 0 } },
    vertexShader: '#include <common>\n#include <skinning_pars_vertex>\nvarying vec3 vN,vV; void main(){ vec3 objectNormal=normal; vec3 transformed=position;\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <skinning_vertex>\nvec4 w=modelViewMatrix*vec4(transformed,1.); vN=normalize(normalMatrix*objectNormal); vV=normalize(-w.xyz); gl_Position=projectionMatrix*w; }',
    fragmentShader: 'varying vec3 vN,vV; uniform vec3 uC; uniform float uAl; void main(){ float f=1.-max(dot(normalize(vN),normalize(vV)),0.); gl_FragColor=vec4(uC*(.7+1.6*f*f),uAl*(.30+.70*smoothstep(.25,.8,f))); }' });
  const s = new THREE.SkinnedMesh(c.mesh.geometry, m); s.bind(c.skel, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = false; s.renderOrder = 11; s.userData.noReflect = true; s.visible = false; c.obj.add(s); const h = halo(taille); h.position.y = .12; c.obj.add(h);
  return { h, regle(k, kh = .6 * k) { s.visible = k > .01; m.uniforms.uAl.value = k; h.regle(kh); }, dispose() { s.removeFromParent(); m.dispose(); h.dispose(); } };
}
