// Le fil : les trois mêmes os, de la nageoire à ta main. Humérus, radius, cubitus, toujours les trois mêmes couleurs.
import * as THREE from '../../vendor/three.module.js';
export const COUL = ['#ff7a3d', '#ffd166', '#fff3d6'];
/** espèces sans patte déclarée : épaule, coude, poignet, bout (repère du modèle, côté gauche) */
export const BRAS = { eusthenopteron: [[.10, -.085, .50], [.155, -.118, .44], [.21, -.15, .38], [.31, -.19, .27]] };
/** 4 points du membre avant gauche au repos ; P = Builder ou prototype */
export function repos(P, spec) { const base = String(spec.id).split('~')[0], L = [...(P.arms || []), ...(P.legs || [])].find(l => l.front && l.side > 0), r = BRAS[base] ?? L?.rest; if (!r) return null; const p = r.slice(0, 4).map(q => q.slice(0, 3)); while (p.length < 4) { const a = p.at(-2), b = p.at(-1); p.push(b.map((v, i) => v + (v - a[i]) * .35)); } return p; }
const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), N = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
/** profil d'un os long : fût mince, deux têtes évasées ; hauteur 1, rayon 1 */
const PROFIL = [[0, -.5], [.62, -.497], [1.05, -.47], [1.12, -.435], [.86, -.395], [.62, -.33], [.55, -.18], [.53, 0], [.55, .18], [.62, .33], [.86, .395], [1.12, .435], [1.05, .47], [.62, .497], [0, .5]].map(p => new THREE.Vector2(...p));
/** trois os lumineux vus à travers le corps, chacun cerné de sombre pour rester lisible sur un corps clair ; maj(pts, al) : pts = 4 points du repère local ; eclat(al) : change la seule intensité */
export function osBras(ech = 1) {
  const G = new THREE.Group(), geo = new THREE.LatheGeometry(PROFIL, 14), cer = new THREE.CapsuleGeometry(1, 1, 4, 12), VS = 'varying vec3 vN,vV; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }', mat = (c, fr) => new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uC: { value: new THREE.Color(c) }, uAl: { value: 1 } }, vertexShader: VS, fragmentShader: 'varying vec3 vN,vV; uniform vec3 uC; uniform float uAl; void main(){ float f=max(dot(normalize(vN),normalize(vV)),0.); ' + fr + ' }' });
  const mats = COUL.map(c => mat(c, 'gl_FragColor=vec4(uC*(.62+.95*f*f),uAl*smoothstep(0.,.3,f));')), noir = mat('#0a0503', 'gl_FragColor=vec4(uC,uAl*.80*smoothstep(0.,.85,f));');
  const pose1 = (g, m, o) => { const x = new THREE.Mesh(g, m); x.renderOrder = o; x.frustumCulled = false; G.add(x); return x; }, ombres = COUL.map(() => pose1(cer, noir, 20)), os = COUL.map((_, i) => pose1(geo, mats[i], 21 + i));
  const pose = (i, a, b, r) => { D.subVectors(b, a); const l = D.length() || 1e-4, m = os[i], c = ombres[i]; m.position.copy(a).addScaledVector(D, .5); m.quaternion.setFromUnitVectors(Y, D.multiplyScalar(1 / l)); m.scale.set(r, l * .97, r); c.position.copy(m.position); c.quaternion.copy(m.quaternion); c.scale.set(r * 1.75, l / 2.6, r * 1.75); };
  G.eclat = al => { G.visible = al > .01; for (const m of [...mats, noir]) m.uniforms.uAl.value = al; };
  G.maj = (p, al = 1) => { G.eclat(al); const l1 = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]), r = Math.min(.026 * ech, Math.max(.0085 * ech, (l1 + Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1], p[2][2] - p[1][2])) * .095)); A.set(...p[0]); B.set(...p[1]); pose(0, A, B, r * 1.15); A.set(...p[1]); B.set(...p[2]); N.subVectors(B, A).cross(D.set(1, 0, 0)).normalize().multiplyScalar(r * 1.15); pose(1, A.clone().add(N), B.clone().add(N), r * .85); pose(2, A.clone().sub(N), B.clone().sub(N), r * .85); };
  G.dispose = () => { geo.dispose(); cer.dispose(); for (const m of [...mats, noir]) m.dispose(); }; return G;
}
/** os d'une image de métamorphose, F = images renvoyées par morphAsync, u = 0..1 */
export function osImage(F, u, cote = 1) { if (!F.bras) return null; const t = u * u * (3 - 2 * u), [a, b] = F.bras; return a.map((p, i) => p.map((v, k) => (v + (b[i][k] - v) * t) * (k ? 1 : cote))); }
/** les mêmes os sur un animal vivant : ils suivent son squelette ; maj(al) à chaque image */
export function osVivant(c) { const pts = repos(c.P, c.spec); if (!pts) return null; const L = [...c.arms, ...c.legs].find(l => l.front && l.side > 0), noms = L ? L.bones : ['PL_0', 'PL_0', 'PL_0'], G = osBras(c.P.ext), v = new THREE.Vector3(), inv = new THREE.Matrix4(); c.obj.add(G); const os = noms.map(n => c.B[n]).filter(Boolean); G.suit = al => { if (al <= .01) { G.visible = false; return; } c.obj.updateMatrixWorld(true); inv.copy(c.obj.matrixWorld).invert(); const q = pts.map((p, i) => { const b = os[Math.min(i, os.length - 1)]; v.set(...p).sub(b.restW).applyMatrix4(b.matrixWorld).applyMatrix4(inv); return v.toArray(); }); G.maj(q, al); }; return G; }
