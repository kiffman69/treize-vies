// Modèles scannés (Poly Haven, CC0) : chargement à la demande, instanciation, niveaux de détail, teinte, vent. Doc : LISEZMOI.md.
// Mêmes promesses que src/core/tex.js : rien ne rejette jamais ; si un fichier manque, un avertissement et le décor de repli.
import * as THREE from '../../vendor/three.module.js';
import { GLTFLoader } from '../../vendor/GLTFLoader.js';
import { patch } from '../core/shade.js';

/** nom : {t: roche|bois|plante|arbre|objet, h: hauteur du premier modèle (m), vent: souplesse par défaut, grain et portee (m) : force et distance du détail fin, mondes: où il est crédible} */
export const MODELES = {
  bloc_ocre: { t: 'roche', h: 1.47, mondes: ['cambrien', 'recif', 'delta', 'permien', 'cretace', 'cendres', 'riviere', 'lisiere', 'solutre'] },
  bloc_fauve: { t: 'roche', h: 1.9, mondes: ['cambrien', 'recif', 'delta', 'permien', 'cretace', 'cendres', 'riviere', 'lisiere', 'solutre'] },
  bloc_rouge: { t: 'roche', h: 1, mondes: ['permien', 'delta', 'cretace', 'lisiere'] },
  falaise_blocs: { t: 'roche', h: 4.96, grain: 1.5, portee: 22, mondes: ['permien', 'cretace', 'lisiere', 'riviere'] },
  falaise_strates: { t: 'roche', h: 3.56, grain: 1.2, portee: 18, mondes: ['permien', 'cretace', 'riviere', 'solutre'] },
  falaise_cote: { t: 'roche', h: 10.05, grain: 1.3, portee: 34, mondes: ['solutre', 'riviere', 'delta', 'lyon'] },
  rochers_moussus: { t: 'roche', h: 1.47, mondes: ['delta', 'cretace', 'riviere', 'solutre', 'lyon'] },
  troncs_morts: { t: 'bois', h: 1.06, mondes: ['delta', 'permien', 'cretace', 'cendres', 'riviere', 'lisiere', 'solutre'] },
  branches_mortes: { t: 'bois', h: .34, mondes: ['delta', 'permien', 'cretace', 'cendres', 'riviere', 'lisiere', 'solutre', 'lyon'] },
  ecorces: { t: 'bois', h: .07, mondes: ['permien', 'cretace', 'cendres', 'riviere', 'lisiere', 'solutre'] },
  coquillage: { t: 'objet', h: .05, mondes: [] },
  fougere: { t: 'plante', h: .43, vent: .05, mondes: ['permien', 'cretace', 'cendres', 'riviere', 'lyon'] },
  herbe_verte: { t: 'plante', h: .32, vent: .07, mondes: ['riviere', 'lisiere', 'solutre', 'lyon'] },
  herbe_steppe: { t: 'plante', h: .4, vent: .08, mondes: ['lisiere', 'solutre', 'riviere'] },
  arbuste: { t: 'arbre', h: 2.34, vent: .06, mondes: ['riviere', 'lisiere', 'lyon'] },
  sapin: { t: 'arbre', h: 8.83, vent: .12, mondes: ['cretace', 'solutre'] },
  arbre_noueux: { t: 'arbre', h: 4.97, vent: .06, mondes: ['lisiere', 'riviere', 'lyon'] },
  arbre_feuillu: { t: 'arbre', h: 4.56, vent: .1, mondes: ['cretace', 'riviere', 'lisiere', 'lyon'] }
};
/** distances de changement de niveau, en rayons du modèle : [vers l1, vers l2 ou rien, disparition] */
const PAS = { roche: [11, 1e9, 1e9], bois: [11, 1e9, 160], objet: [14, 1e9, 200], plante: [24, 1e9, 130], arbre: [4.5, 16, 1e9] };
const BASE = new URL('./', import.meta.url).href, cache = new Map(); let detail = 1, aniso = 4, taille = 1024;
/** qualité : detail (1 = normal, .6 = téléphone) multiplie les distances de détail ; aniso = anisotropie ; taille = côté maximal des textures. Réglé par poser() selon l'appareil, comme reglerTex dans world.js */
export function reglerModeles(o) { detail = o.detail ?? detail; aniso = o.aniso ?? aniso; taille = o.taille ?? taille; }
const petit = R3 => (R3?.q ?? 1) < .7 || typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1 && Math.min(screen.width, screen.height) < 700;
/** téléphones : ramène une texture à la taille voulue (4 fois moins de mémoire graphique) */
async function reduire(t) { const i = t.image; if (!i || !(i.width > taille) || typeof createImageBitmap === 'undefined') return; try { const b = await createImageBitmap(i, { resizeWidth: taille, resizeHeight: Math.round(i.height * taille / i.width), resizeQuality: 'medium', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); i.close?.(); t.image = b; t.needsUpdate = true; } catch { /* image d'origine gardée */ } }

async function lire(nom) {
  const g = await new GLTFLoader().loadAsync(BASE + nom + '.glb'), V = []; let r = 0;
  g.scene.updateMatrixWorld(true);
  for (const n of g.scene.children) {
    const m = /^v(\d+)_l(\d+)$/.exec(n.name); if (!m) continue; const P = [];
    n.traverse(o => { if (o.isMesh) { o.geometry.userData.keep = true; o.geometry.computeBoundingSphere(); P.push({ geo: o.geometry, mat: o.material }); } }); (V[+m[1]] ??= [])[+m[2]] = P;
  }
  if (!V.length) throw new Error('aucun modèle dans ' + nom);
  const M = { nom, V, def: MODELES[nom] ?? { t: 'roche', h: 1 }, R: V.map(l => Math.max(...l[0].map(p => p.geo.boundingSphere.radius))), n: 0, tex: new Set(), mats: new Map() };
  for (const l of V.flat(2)) for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap', 'metalnessMap']) if (l.mat[k]) { l.mat[k].anisotropy = aniso; M.tex.add(l.mat[k]); }
  if (taille < 1024) await Promise.all([...M.tex].map(reduire));
  M.dispose = () => { for (const l of V.flat(2)) l.geo.dispose(); for (const t of M.tex) { t.dispose(); t.image?.close?.(); } for (const m of M.mats.values()) m.dispose(); };
  return M;
}
/** promesse du modèle {V: [variante][niveau] → [{geo, mat}], R: rayons}, ou null si indisponible (ne rejette jamais) */
export function modele(nom) {
  if (!cache.has(nom)) cache.set(nom, lire(nom).catch(e => { console.warn(`modèle « ${nom} » indisponible, décor de repli :`, e.message); cache.delete(nom); return null; }));
  return cache.get(nom);
}
/** précharge plusieurs modèles ; true si tous sont là */
export const charger = noms => Promise.all(noms.map(modele)).then(L => L.every(Boolean));
const rendre = M => { if (M && --M.n <= 0) { cache.delete(M.nom); M.dispose(); } };   // dernier monde qui l'utilisait : libère la mémoire graphique

const FEUILLE = { fNormal: 'normal=normalize(vNormal);', fLight: `{ vec3 Vd=normalize(vViewPosition),Ld=normalize((viewMatrix*vec4(uSunDir,0.)).xyz); reflectedLight.directDiffuse+=diffuseColor.rgb*uSunCol*sunMod(vWPos)*gTr*(.07+pow(saturate(dot(Vd,-Ld)),4.)*.5)*vec3(1.08,1.,.62); reflectedLight.directSpecular*=.25; reflectedLight.indirectSpecular*=.2; }` /* presque pas de reflet : à contre-jour, le lustre rasant blanchissait les feuillages */, alpha: 'vec2 du=fwidth(vMapUv)*vec2(textureSize(map,0)); diffuseColor.a*=1.+.10*clamp(log2(max(du.x,du.y)+1e-4),0.,5.);' };
const vent = (k, h) => `{ vec3 ip=vec3(0.),ax=vec3(1.,0.,0.),az=vec3(0.,0.,1.);\n#ifdef USE_INSTANCING\n mat3 im=mat3(instanceMatrix); float is=1./max(length(im[1]),1e-4); ip=instanceMatrix[3].xyz; ax=vec3(im[0].x,im[1].x,im[2].x)*is; az=vec3(im[0].z,im[1].z,im[2].z)*is;\n#endif\n float hh=clamp(position.y/${h.toFixed(3)},0.,1.3); float gu=texture2D(uN2,ip.xz*.012-uTime*uWind*.04).r, ph=ip.x*.7+ip.z*.9; vec2 dw=(uWind*(gu*1.3-.2)+.25*vec2(sin(uTime*1.7+ph),cos(uTime*1.3+ph))+.10*vec2(sin(uTime*4.1+ph+position.x*5./${h.toFixed(3)}),cos(uTime*3.7+ph+position.z*5./${h.toFixed(3)})))*hh*hh*${(k).toFixed(4)}; transformed+=ax*dw.x+az*dw.y; }`;
/** fondu tramé (même recette que paleoflore.js) : s'efface contre l'objectif et entre la caméra et le joueur */
const PROCHE = `{ float l_=length(vViewPosition), v_=l_<4.2?smoothstep(1.4,4.2,l_):1.; vec3 a_=vec3(uPlayer.x,uPlayer.y+uPlayer.w*.45,uPlayer.z)-cameraPosition, b_=vWPos-cameraPosition; float t_=dot(b_,a_)/max(dot(a_,a_),1e-3); if(t_<.93&&t_>0.) v_=min(v_,max(.10,smoothstep(uPlayer.w*.55,uPlayer.w*1.15,length(b_-a_*t_)))); if(v_<.99&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>v_) discard; }`;
/** matière du modèle avec atmosphère, vent, recoloration ; partagée entre tous les semis de mêmes options */
function matiere(M, base, o) {
  if (o.bois && !(base.alphaTest > 0)) o = { ...o, couleur: o.bois, force: .85 }; const pr = o.proche ?? M.def.t === 'arbre';
  const v = o.vent ?? M.def.vent ?? 0, k = [base.name, v, o.couleur, o.force, o.mousse, o.teinteMousse, o.trans, o.clair, o.grain, o.relief, o.rough, pr, o.hook?.name].join('|'); if (M.mats.has(k)) return M.mats.get(k);
  const m = base.clone(), fe = base.alphaTest > 0; m.metalness = 0; if (m.normalMap) m.normalScale.setScalar(o.relief ?? 1); if (o.rough) m.roughness = o.rough; if (fe) { m.alphaToCoverage = true; m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide; }
  const gr = fe ? 0 : (o.grain ?? 1) * (M.def.grain ?? { roche: 1, bois: .5 }[M.def.t] ?? 0), po = M.def.portee ?? 12, u = { gC: { value: new THREE.Color(o.couleur ?? '#fff') }, gK: { value: new THREE.Vector2(o.couleur ? o.force ?? .7 : 0, o.mousse ?? 0) }, gM2: { value: new THREE.Color(o.teinteMousse ?? '#4d5a26') } }, H = M.def.h;
  patch(m, { key: `glb${fe ? 'f' : ''}${v}_${H}_${o.trans ?? 1}_${o.clair ?? 1.5}_${gr}_${po}${pr ? 'p' : ''}`, uniforms: u, vPos: v ? vent(v * H, H) : undefined, fPars: `uniform vec3 gC,gM2; uniform vec2 gK; const float gTr=${(o.trans ?? 1).toFixed(3)},gG=${gr.toFixed(3)}; float gGr;`,
    fColor: `${pr ? PROCHE : ''}{ ${fe ? FEUILLE.alpha + `diffuseColor.rgb*=${(o.clair ?? 1.5).toFixed(3)};` : ''} const vec3 LU=vec3(.3,.59,.11); if(gK.x>0.){ float lm=max(dot(textureLod(map,vec2(.5),9.).rgb,LU),.01); diffuseColor.rgb=mix(diffuseColor.rgb,gC*dot(diffuseColor.rgb,LU)/lm,gK.x); }
      ${fe ? '' : `gGr=0.; if(gG>0.){ float dc=distance(vWPos,cameraPosition), kd=gG*smoothstep(${po.toFixed(1)},3.,dc); if(kd>0.){ gGr=(texture(uN3,vWPos*2.3).r*.4+texture(uN3,vWPos*6.7+.3).r*.35+texture(uN3,vWPos*17.).r*.25-.5)*kd; diffuseColor.rgb*=clamp(1.+gGr*1.5,.4,1.7); } }
      if(gK.y>0.){ vec3 wn=normalize((vec4(normalize(vNormal),0.)*viewMatrix).xyz); float mo=smoothstep(.42,.62,wn.y*.55+texture(uN3,vWPos*.33).r*.6-.32+gK.y*.35); diffuseColor.rgb=mix(diffuseColor.rgb,gM2*(.45+.9*texture(uN3,vWPos*2.3).r),mo*min(1.,gK.y*1.6)); }`} }`,
    fNormal: fe ? FEUILLE.fNormal : 'if(gGr!=0.) normal=bumpN(normal,gGr*.045,1.);', fLight: fe ? FEUILLE.fLight : undefined });
  o.hook?.(m); M.mats.set(k, m); return m;
}
const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), _c = new THREE.Color(), fr = x => x - Math.floor(x);

/** décor de repli dessiné quand le fichier manque : mêmes places et mêmes gabarits (les collisions du monde restent justes) ; les plantes basses sont simplement absentes */
function secours(nom, items, o) {
  const d = MODELES[nom], T = d?.t; if (!items.length || T !== 'roche' && T !== 'arbre' && nom !== 'troncs_morts') return null; const g = new THREE.Group(), e = o.ech ?? 1, h = d.h, m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const mettre = (geo, coul) => { const m = coul.isMaterial ? coul : patch(new THREE.MeshStandardMaterial({ color: coul, roughness: .95 }), { key: 'glbsecours' }), im = new THREE.InstancedMesh(geo, m, items.length); items.forEach((i, k) => { const s = (i.s ?? 1) * e; q.setFromAxisAngle(UP, i.ry ?? 0); im.setMatrixAt(k, m4.compose(_p.set(i.x, i.y - (o.sink ?? 0) * s, i.z), q, _s.setScalar(s))); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); g.add(im); };
  if (T === 'roche') { const G = new THREE.IcosahedronGeometry(1, 3), p = G.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .16 * Math.sin(x * 5.3 + y * 3.1) * Math.cos(z * 4.7 - y * 2.3); p.setXYZ(i, x * h * .95 * k, (y * .55 + .45) * h * k, z * h * .85 * k); } G.computeVertexNormals(); mettre(G, o.couleur ?? '#6f675c'); }
  else if (T === 'bois') mettre(new THREE.CylinderGeometry(.26, .34, 3.8, 9).rotateZ(Math.PI / 2).translate(0, .3, 0), o.couleur ?? '#5b4838');
  else import('../core/flora.js').then(F => { const sap = nom === 'sapin', c = new THREE.Color(o.couleur ?? (sap ? '#3c5230' : '#55692f')), m = F.leafMat({ tex: sap ? 'needle' : 'broad', color: c, color2: c.clone().lerp(new THREE.Color('#a89a50'), .3), wind: .06, h }), t = nom === 'arbuste' ? { leaves: F.bush({ n: 18, R: h * .42, seed: 3 }) } : F.tree({ shape: sap ? 'conifer' : 'broad', h, r: h * .035, seed: 4, leaf: h * .24, density: .7, rs: 4, bs: 3 }); mettre(t.leaves, m); if (t.wood) mettre(t.wood, F.barkMat({ color: o.bois ?? '#5a4a3a', mossK: 0 })); }).catch(() => {});
  return g;
}
/** Sème un modèle. items = sortie de place() : [{x,y,z,s,ry,r, v?:variante}].
 *  o = {v:[variantes permises], ech:échelle, sink, tilt, align:terrain, teinte:.18 (variation claire/foncée), couleur, force, mousse, bois:couleur du tronc quand couleur ne doit teindre que les feuilles, hook:m=>… (fonction nommée qui complète la matière), proche:true (arbres) = fondu entre caméra et joueur, vent, trans, clair:1.5 (feuilles), clairLoin (feuilles des niveaux lointains, si elles tranchent), grain:1 (détail fin des roches vues de près), ombre:true ('pres' = niveau proche seulement), loin (m), detail, repli:()=>Object3D (sinon un décor simple de même gabarit)}
 *  → Group ajouté tout de suite, rempli quand le fichier est là. g.pret : promesse(bool) ; g.maj(camera) à chaque image. */
export function semer(nom, items, o = {}) {
  const g = new THREE.Group(); g.name = 'modele:' + nom; g.maj = () => {}; let M = null, mort = false;
  g.dispose2 = () => { if (mort) return; mort = true; rendre(M); M = null; g.maj = () => {}; };
  g.pret = modele(nom).then(m => { if (!m) { const r = o.repli ? o.repli() : secours(nom, items, o); if (r && !mort) g.add(r); return false; } m.n++; if (mort) { rendre(m); return false; } M = m; monter(g, m, items, o); return true; });
  return g;
}
function monter(g, M, items, o) {
  const vs = o.v ?? M.V.map((_, i) => i), pas = PAS[M.def.t], ech = o.ech ?? 1, N = items.length, lots = [], tv = o.teinte ?? .18; if (!N) return;
  const mat = new Float32Array(N * 16), col = new Float32Array(N * 3), X = new Float32Array(N), Z = new Float32Array(N), Y = new Float32Array(N), R = new Float32Array(N), Q = new Uint8Array(N), niv = new Int8Array(N).fill(-1), m4 = new THREE.Matrix4();
  items.forEach((i, k) => {
    const r = i.r ?? fr(Math.sin(i.x * 12.9898 + i.z * 78.233) * 43758.5), v = i.v ?? vs[Math.floor(fr(r * 11.3) * vs.length)], s = (i.s ?? 1) * ech, t = o.tilt ?? 0;
    _q.setFromEuler(_e.set(i.rx ?? (r - .5) * t, i.ry ?? r * 6.283, i.rz ?? (fr(r * 7.3) - .5) * t, 'YXZ')); if (o.align) { o.align.normalAt(i.x, i.z, _d); _q.premultiply(_q2.setFromUnitVectors(UP, _d)); }
    m4.compose(_p.set(i.x, i.y - (o.sink ?? 0) * s, i.z), _q, _s.set(s * (i.sx ?? 1), s * (i.sy ?? 1), s * (i.sz ?? 1))).toArray(mat, k * 16);
    const l = 1 + (fr(r * 13.7) - .5) * tv, h = (fr(r * 5.1) - .5) * tv * .4; col.set([l * (1 + h), l, l * (1 - h)], k * 3); X[k] = i.x; Y[k] = i.y; Z[k] = i.z; R[k] = M.R[v] * s; Q[k] = v;
  });
  // un InstancedMesh par variante × niveau × matière ; instances redistribuées selon la distance
  for (const v of new Set(Q)) { const cap = Q.reduce((a, q) => a + (q === v), 0); M.V[v].forEach((prims, l) => { const A = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16), C = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); A.setUsage(THREE.DynamicDrawUsage); C.setUsage(THREE.DynamicDrawUsage);
    const ms = prims.map(p => { const im = new THREE.InstancedMesh(p.geo, matiere(M, p.mat, l && o.clairLoin ? { ...o, clair: o.clairLoin } : o), cap); im.instanceMatrix = A; im.instanceColor = C; im.frustumCulled = false; im.castShadow = o.ombre !== false && l < (o.ombre === 'pres' ? 1 : 2); im.receiveShadow = l < 2; im.count = 0; im.visible = false; g.add(im); return im; }); lots.push({ v, l, A, C, ms, n: 0 }); }); }
  const vus = new Int8Array(N).fill(-2), last = { x: 1e9, y: 0, z: 0, fx: 0, fz: 0 }, T = new Map(lots.map(a => [a.v * 8 + a.l, a]));
  /** efface pour de bon les exemplaires que f(x, y, z, rayon) désigne (dégager l'axe d'un plan de film) */
  g.cacher = f => { for (let k = 0; k < N; k++) if (f(X[k], Y[k], Z[k], R[k])) mat.fill(0, k * 16, k * 16 + 15); vus.fill(-2); last.x = 1e9; };
  g.maj = cam => {
    const e = cam.matrixWorld.elements; let fx = -e[8], fz = -e[10], fy = -e[9]; const cx = e[12], cy = e[13], cz = e[14], fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
    if ((cx - last.x) ** 2 + (cy - last.y) ** 2 + (cz - last.z) ** 2 < .16 && fx * last.fx + fz * last.fz > .9995) return; last.x = cx; last.y = cy; last.z = cz; last.fx = fx; last.fz = fz;
    // demi-angle horizontal élargi : les ombres et reflets des modèles juste hors champ restent présents
    const D = detail * (o.detail ?? 1), ha = Math.atan(Math.tan((cam.fov ?? 60) * Math.PI / 360) * Math.max(1, cam.aspect ?? 1.8)) + .22, tout = Math.abs(fy) > .75 || ha > 1.4 || !cam.isPerspectiveCamera, ca = Math.cos(ha), sa = Math.sin(ha), loin = o.loin ?? 1e9; let bouge = false;
    for (let k = 0; k < N; k++) {
      const dx = X[k] - cx, dy = Y[k] - cy, dz = Z[k] - cz, d = Math.sqrt(dx * dx + dy * dy + dz * dz), r = R[k], nb = M.V[Q[k]].length; let l;
      if (d > Math.min(loin, r * pas[2])) l = -1;
      else if (!tout && d > r + 14) { const a = dx * fx + dz * fz, b = Math.abs(dx * fz - dz * fx); l = b * ca - a * sa > r + 2 ? -1 : 0; } else l = 0;
      if (l === 0) { const h = niv[k], f = (i) => pas[i] * r * D * (h > i ? .92 : 1.06); l = d < f(0) ? 0 : d < f(1) ? 1 : 2; if (l >= nb) l = nb - 1; niv[k] = l; }
      if (vus[k] !== l) { vus[k] = l; bouge = true; }
    }
    if (!bouge) return; for (const a of lots) a.n = 0;
    for (let k = 0; k < N; k++) { if (vus[k] < 0) continue; const a = T.get(Q[k] * 8 + vus[k]), i = a.n++; a.A.array.set(mat.subarray(k * 16, k * 16 + 16), i * 16); a.C.array.set(col.subarray(k * 3, k * 3 + 3), i * 3); }
    for (const a of lots) { for (const im of a.ms) { im.count = a.n; im.visible = a.n > 0; } if (a.n) for (const t of [a.A, a.C]) { t.clearUpdateRanges(); t.addUpdateRange(0, a.n * t.itemSize); t.needsUpdate = true; } }
  };
}
/** Raccourci pour un monde (dans build(w)) : ajoute, met à jour, et fait attendre w.pret() */
export function poser(w, nom, items, o) {
  { const p = petit(w.R3); reglerModeles({ detail: p ? .6 : 1, aniso: p ? 2 : 4, taille: p ? 512 : 1024 }); }
  const g = semer(nom, items, o); if (o?.reflet === false) g.userData.noReflect = true; w.add(g); w.tick.push(() => g.maj(w.R3.cam));
  if (!w._mod) { const av = w.pret.bind(w), L = w._mod = []; w.pret = (max = 6000) => Promise.all([av(max), Promise.race([Promise.all(L), new Promise(r => setTimeout(r, max))])]).then(r => r[0]); } w._mod.push(g.pret.then(ok => { if (ok && w.R3?.r?.initTexture) g.traverse(m => { if (m.isMesh) for (const k of ['map', 'normalMap', 'roughnessMap', 'aoMap']) { const t = m.material[k]; if (t && !t.userData.envoi) { t.userData.envoi = true; w.R3.r.initTexture(t); } } }); return ok; })); // textures envoyées à la carte graphique avant l'affichage
  return g;
}
/** Un seul exemplaire (objet à ramasser, repère) → promesse d'un Group, ou null */
export async function objet(nom, o = {}) {
  const M = await modele(nom); if (!M) return o.repli?.() ?? null; M.n++; const g = new THREE.Group();
  for (const p of M.V[o.v ?? 0][o.niveau ?? 0]) { const m = new THREE.Mesh(p.geo, matiere(M, p.mat, o)); m.castShadow = m.receiveShadow = true; g.add(m); } g.scale.setScalar(o.ech ?? 1); let fini = false; g.dispose2 = () => { if (!fini) { fini = true; rendre(M); } }; return g;
}
