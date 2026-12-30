// Le vrai quartier (IGN) : grilles d'altitude, emprises de bâtiments, arbres, horizon. Tout est local, voir dev/lyon_data.mjs. y = altitude NGF − 162 (niveau de la Saône).
import * as THREE from '../../vendor/three.module.js';
import { clamp } from '../core/noise.js';
export const Y0 = 162; const U = n => new URL(n, import.meta.url).href;
const bin = async n => { const r = await fetch(U(n)); if (!r.ok) throw new Error('lyon ' + n); return r.arrayBuffer(); };
const [plan, sol, fin, sl, bati, arbres, loin, hor] = await Promise.all([fetch(U('plan.json')).then(r => r.json()), ...['sol', 'solfin', 'solloin', 'bati', 'arbres', 'loin', 'horizon'].map(n => bin(n + '.bin'))]);
export const PLAN = plan;
const grille = (b, m) => { const a = new Uint16Array(b), { x0, z0, pas, w, h } = m; return { ...m, a, at(x, z) { const u = clamp((x - x0) / pas, 0, w - 1.001), v = clamp((z - z0) / pas, 0, h - 1.001), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * w + i; return ((a[k] * (1 - f) + a[k + 1] * f) * (1 - g) + (a[k + w] * (1 - f) + a[k + w + 1] * f) * g) / 50 + 100 - Y0; }, dans: (x, z) => x > x0 + pas && z > z0 + pas && x < x0 + (w - 2) * pas && z < z0 + (h - 2) * pas }; };
export const SOL = grille(sol, plan.sol), FIN = grille(fin, plan.solfin), LOIN = grille(sl, plan.solloin);
/** altitude réelle du terrain nu (m au-dessus de la Saône) ; le lit du fleuve est creusé */
const brut = (x, z) => (FIN.dans(x, z) ? FIN : SOL.dans(x, z) ? SOL : LOIN).at(x, z);
// lit de la Saône : emprise d'eau BD TOPO remplie ligne à ligne (cases de 2 m)
const EN = 440, eau = new Uint8Array(EN * EN); for (const r of plan.eau) for (let j = 0; j < EN; j++) { const z = -440 + j * 2, X = []; for (let i = 0, k = r.length - 1; i < r.length; k = i++) if (r[i][1] > z !== r[k][1] > z) X.push((r[k][0] - r[i][0]) * (z - r[i][1]) / (r[k][1] - r[i][1]) + r[i][0]); X.sort((a, b) => a - b); for (let q = 0; q + 1 < X.length; q += 2) for (let i = Math.max(0, Math.ceil((X[q] + 440) / 2)); i <= Math.min(EN - 1, (X[q + 1] + 440) / 2); i++) eau[j * EN + i] = 1; }
export const mouille = (x, z) => { const i = Math.round((x + 440) / 2), j = Math.round((z + 440) / 2); return i >= 0 && j >= 0 && i < EN && j < EN && eau[j * EN + i] === 1; };
export const alti = (x, z) => { if (mouille(x, z)) return -3; let y = brut(x, z); if (x > 40 && Math.abs(x) < 436 && Math.abs(z) < 436) { let v = 0; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (mouille(x + a, z + b)) v = 1; if (v) for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) if (!mouille(x + a, z + b)) y = Math.max(y, brut(x + a, z + b)); } return y < .55 ? -3 : y; };
/** bâtiments : [{sol, eg, fa, f, rs:[[x,z,v]…]}] ; v = hauteur (m) au-dessus du sol jusqu'où le voisin cache le mur */
export function lisBati() { const d = new DataView(bati), L = []; let p = 0; const u = () => { const v = d.getUint16(p, true); p += 2; return v; }, s = () => { const v = d.getInt16(p, true); p += 2; return v; }, a = () => u() / 50 + 100 - Y0; for (let i = 0; i < plan.bati.n; i++) { const nr = u(), b = { sol: a(), eg: a(), fa: a(), f: d.getUint8(p) }; p += 2; b.rs = []; for (let k = 0; k < nr; k++) { const n = u(), r = []; for (let j = 0; j < n; j++) r.push([s() / 20, s() / 20, u() / 4]); b.rs.push(r); } let x = 0, z = 0; for (const q of b.rs[0]) { x += q[0]; z += q[1]; } b.x = x / b.rs[0].length; b.z = z / b.rs[0].length; L.push(b); } return L; }
export function lisArbres() { const a = new Int16Array(arbres), o = []; for (let i = 0; i < a.length; i += 3) o.push([a[i] / 10, a[i + 1] / 10, a[i + 2] / 10]); return o; }
export function lisLoin() { const d = new DataView(loin), o = []; for (let i = 0; i < plan.loin.n; i++) { const q = i * 14, s = k => d.getInt16(q + k, true), u = k => d.getUint16(q + k, true); o.push([s(0) / 8, s(2) / 8, u(4) / 50 + 100 - Y0, u(6) / 50, u(8) / 20, u(10) / 20, s(12) / 5000]); } return o; }
export const HORIZON = { ...plan.horizon, d: new Int16Array(hor) };
// photos aériennes : chargées en tâche de fond, posées dès qu'elles sont prêtes
const photo = n => { const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; const im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = U(n + '.webp'); im.decode?.().catch(() => {}); t.pret = new Promise(r => { im.addEventListener('load', r); im.addEventListener('error', r); }); const m = plan[n]; t.boite = new THREE.Vector4(m.x0, m.z0, 1 / (m.x1 - m.x0), 1 / (m.z1 - m.z0)); return t; };
export const PHOTO = { a: photo('orthofin'), b: photo('ortho'), c: photo('ortholoin') };
export const uPhoto = { uOA: { value: PHOTO.a }, uOB: { value: PHOTO.b }, uOC: { value: PHOTO.c }, uBA: { value: PHOTO.a.boite }, uBB: { value: PHOTO.b.boite }, uBC: { value: PHOTO.c.boite } };
/** GLSL : vraie couleur du sol / des toits vue d'avion au point (x,z) ; b = biais de flou */
export const GL_PHOTO = /* glsl */`uniform sampler2D uOA,uOB,uOC; uniform vec4 uBA,uBB,uBC;
vec3 photo(vec2 p,float b){ vec2 a=(p-uBA.xy)*uBA.zw, q=(p-uBB.xy)*uBB.zw, r=(p-uBC.xy)*uBC.zw; vec3 ca=texture2D(uOA,a,b).rgb, cb=texture2D(uOB,q,b).rgb, cc=texture2D(uOC,r,b).rgb; vec2 e=min(a,1.-a), f=min(q,1.-q); vec3 c=mix(cc,cb,smoothstep(.0,.02,min(f.x,f.y))); return mix(c,ca,smoothstep(.0,.03,min(e.x,e.y))); }`;
