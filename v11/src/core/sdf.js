// Noyau organique : un corps = des primitives SDF (cônes ronds, ellipsoïdes) fondues entre elles → maillage lisse + poids d'os + occlusion ambiante.
import { noise3 } from './noise.js';

/** prim : {kind:0 cône|1 ellipsoïde, g, k, sub, a:[3], b:[3], ra, rb, sa, sb, n:[3] axe d'écrasement, r:[3], m:[9] base, bone, bone2, col:[r,g,b], mat, rough, det} */
export class Field {
  constructor() { this.p = []; this.groups = [{ k: 0 }]; this.gi = { body: 0 }; this.disp = null; }
  group(name, k) { if (this.gi[name] === undefined) { this.gi[name] = this.groups.length; this.groups.push({ k: k ?? .1 }); } else if (k !== undefined) this.groups[this.gi[name]].k = k; return this.gi[name]; }
  add(p) { this.p.push(p); return p; }
  finalize() { this.D = new Float32Array(this.p.length); this.GD = new Float32Array(this.groups.length); this.all = this.p.map((_, i) => i); this.kmax = Math.max(.001, ...this.p.map(p => p.k), ...this.groups.map(g => g.k)); return this; }
  dist(P, x, y, z) {
    if (P.kind === 0) {
      const a = P.a, b = P.b, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
      const L = P.L2; let t = L > 0 ? (px * bx + py * by + pz * bz) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      let dx = px - bx * t, dy = py - by * t, dz = pz - bz * t; P.t = t;
      const r = P.ra + (P.rb - P.ra) * t;
      if (P.flat) {
        const s = P.sa + (P.sb - P.sa) * t, n = P.n, dn = dx * n[0] + dy * n[1] + dz * n[2], f = 1 / s - 1;
        dx += n[0] * dn * f; dy += n[1] * dn * f; dz += n[2] * dn * f;
        const l = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-9, gn = (dx * n[0] + dy * n[1] + dz * n[2]) / l;
        return (l - r) / Math.sqrt(1 + (1 / (s * s) - 1) * gn * gn);
      }
      return Math.sqrt(dx * dx + dy * dy + dz * dz) - r;
    }
    const c = P.a, m = P.m, px = x - c[0], py = y - c[1], pz = z - c[2], r = P.r; P.t = 0;
    const qx = (m[0] * px + m[1] * py + m[2] * pz) / r[0], qy = (m[3] * px + m[4] * py + m[5] * pz) / r[1], qz = (m[6] * px + m[7] * py + m[8] * pz) / r[2];
    const k0 = Math.sqrt(qx * qx + qy * qy + qz * qz), ux = qx / r[0], uy = qy / r[1], uz = qz / r[2], k1 = Math.sqrt(ux * ux + uy * uy + uz * uz);
    const d = k1 < 1e-6 ? -Math.min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1;
    if (P.sub && d > 0) { const e = Math.max((Math.abs(qx) - 1) * r[0], (Math.abs(qy) - 1) * r[1], (Math.abs(qz) - 1) * r[2]); if (e > d) return e; } // creux très plat : l'approximation « contaminait » tout son plan (taches sur la nuque)
    return d;
  }
  /** distance signée ; remplit this.D[i] pour les prims actives */
  eval(x, y, z, act) {
    const D = this.D, GD = this.GD, p = this.p, ng = GD.length; for (let g = 0; g < ng; g++) GD[g] = 1e3;
    let subs = false;
    for (let n = 0; n < act.length; n++) { const i = act[n], P = p[i], d = D[i] = this.dist(P, x, y, z); if (P.sub) { subs = true; continue; }
      const g = P.g, a = GD[g], h = P.k - Math.abs(a - d); GD[g] = (a < d ? a : d) - (h > 0 ? h * h / P.k * .25 : 0); }
    const b = GD[0]; let r = b;
    for (let g = 1; g < ng; g++) { const l = GD[g]; if (l > 900) continue; const k = this.groups[g].k, h = k - Math.abs(b - l), v = (b < l ? b : l) - (h > 0 ? h * h / k * .25 : 0); if (v < r) r = v; }
    if (subs) for (let n = 0; n < act.length; n++) { const P = p[act[n]]; if (!P.sub) continue; const d = -D[act[n]], h = P.k - Math.abs(r - d); r = (r > d ? r : d) + (h > 0 ? h * h / P.k * .25 : 0); }
    if (this.disp) r -= this.disp(x, y, z);
    return r;
  }
  bounds() {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const P of this.p) { if (P.sub) continue; const e = P.kind === 0 ? [[P.a, P.ra], [P.b, P.rb]] : [[P.a, Math.max(...P.r)]]; for (const [c, r] of e) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], c[i] - r); hi[i] = Math.max(hi[i], c[i] + r); } }
    return { lo, hi };
  }
}

/** Surface nets avec élimination par blocs. Renvoie {pos, nor, ao, idx, act[] par sommet} */
export function polygonize(F, res = 96, opt = {}) {
  const bb = F.bounds(), ext = Math.max(bb.hi[0] - bb.lo[0], bb.hi[1] - bb.lo[1], bb.hi[2] - bb.lo[2]), box = opt.box, h = ext / res, pad = box ? h * 2 : h * 3;
  const lo = box ? box.min.map((v, i) => Math.max(v, bb.lo[i])) : bb.lo, hi = box ? box.max.map((v, i) => Math.min(v, bb.hi[i])) : bb.hi;
  const holes = opt.holes || [], inHole = (x, y, z) => { for (const b of holes) if (x > b.min[0] + h * .6 && x < b.max[0] - h * .6 && y > b.min[1] + h * .6 && y < b.max[1] - h * .6 && z > b.min[2] + h * .6 && z < b.max[2] - h * .6) return true; return false; };
  const nx = Math.ceil((hi[0] - lo[0] + pad * 2) / h) + 1, ny = Math.ceil((hi[1] - lo[1] + pad * 2) / h) + 1, nz = Math.ceil((hi[2] - lo[2] + pad * 2) / h) + 1;
  const ox = lo[0] - pad, oy = lo[1] - pad, oz = lo[2] - pad, B = 6, nxy = nx * ny, V = new Float32Array(nx * ny * nz).fill(1);
  const bx = Math.ceil(nx / B), by = Math.ceil(ny / B), bz = Math.ceil(nz / B), acts = new Array(bx * by * bz), R = B * h * .5 * 1.7321, np = F.p.length;
  const S = 3, R2 = S * h * .5 * 1.7321, fins = new Map(), cle = (i, j, k) => (k * 4096 + j) * 4096 + i, trie = (de, m, ms) => { const L = []; for (let n = 0; n < de.length; n++) { const P = F.p[de[n]]; if (F.D[de[n]] < (P.sub ? ms : m) + Math.max(P.k, F.groups[P.g].k)) L.push(de[n]); } return L; };
  const finAt = (x, y, z, A) => fins.get(cle(Math.floor((x - ox) / h / S), Math.floor((y - oy) / h / S), Math.floor((z - oz) / h / S))) || A;
  for (let k = 0; k < bz; k++) for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) {
    const cx = ox + (i + .5) * B * h, cy = oy + (j + .5) * B * h, cz = oz + (k + .5) * B * h, d = F.eval(cx, cy, cz, F.all), near = Math.abs(d) < R * 1.6 + F.kmax * .3;
    const x0 = i * B, y0 = j * B, z0 = k * B, x1 = Math.min(nx, x0 + B), y1 = Math.min(ny, y0 + B), z1 = Math.min(nz, z0 + B);
    if (!near) { if (d < 0) for (let z = z0; z < z1; z++) for (let y = y0; y < y1; y++) V.fill(-1, z * nxy + y * nx + x0, z * nxy + y * nx + x1); continue; }
    const act = F.cull ? F.cull(R) : []; for (let n = 0; n < np; n++) { const P = F.p[n], lim = (P.sub ? Math.abs(d) : Math.max(d, 0)) + R * 2.6 + (P.k > F.groups[P.g].k ? P.k : F.groups[P.g].k); if (F.D[n] < lim) act.push(n); }
    acts[(k * by + j) * bx + i] = act;
    // sous-blocs de 3 cases : loin de la surface on remplit d'un coup, près d'elle on ne garde que les formes utiles (même résultat, bien plus vite)
    for (let c = z0; c < z1; c += S) for (let b = y0; b < y1; b += S) for (let a = x0; a < x1; a += S) {
      const e = F.eval(ox + (a + 1.5) * h, oy + (b + 1.5) * h, oz + (c + 1.5) * h, act), xe = Math.min(x1, a + S), ye = Math.min(y1, b + S), ze = Math.min(z1, c + S);
      if (Math.abs(e) >= R2 * 2 + F.kmax * .3) { if (e < 0) for (let z = c; z < ze; z++) for (let y = b; y < ye; y++) V.fill(-1, z * nxy + y * nx + a, z * nxy + y * nx + xe); continue; }
      const L = trie(act, R2 * 3 + Math.max(e, 0), R2 * 3 + Math.abs(e)); fins.set(cle(a / S, b / S, c / S), L);
      for (let z = c; z < ze; z++) for (let y = b; y < ye; y++) for (let x = a; x < xe; x++) V[z * nxy + y * nx + x] = F.eval(ox + x * h, oy + y * h, oz + z * h, L); }
  }
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], act = [], idx = [];
  const actAt = (x, y, z) => { const i = Math.min(bx - 1, Math.max(0, ((x - ox) / h / B) | 0)), j = Math.min(by - 1, Math.max(0, ((y - oy) / h / B) | 0)), k = Math.min(bz - 1, Math.max(0, ((z - oz) / h / B) | 0)); return acts[(k * by + j) * bx + i] || F.all; };
  const cor = [0, 1, nx, nx + 1, nxy, nxy + 1, nxy + nx, nxy + nx + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) { let c = z * nxy + y * nx; for (let x = 0; x < nx - 1; x++, c++) {
    let m = 0; for (let q = 0; q < 8; q++) if (V[c + cor[q]] < 0) m |= 1 << q; if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) { const ia = m >> a & 1, ib = m >> b & 1; if (ia === ib) continue; const va = V[c + cor[a]], vb = V[c + cor[b]], t = va / (va - vb); const ax = a & 1, ay = a >> 1 & 1, az = a >> 2; sx += ax + ((b & 1) - ax) * t; sy += ay + ((b >> 1 & 1) - ay) * t; sz += az + ((b >> 2) - az) * t; n++; }
    vid[c] = pos.length / 3; pos.push(ox + (x + sx / n) * h, oy + (y + sy / n) * h, oz + (z + sz / n) * h);
  } }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (holes.length && inHole(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]) && inHole(pos[c * 3], pos[c * 3 + 1], pos[c * 3 + 2])) return; f ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const c = z * nxy + y * nx + x, s = V[c] < 0;
    if (s !== V[c + 1] < 0) quad(vid[c], vid[c - nx], vid[c - nx - nxy], vid[c - nxy], !s);
    if (s !== V[c + nx] < 0) quad(vid[c], vid[c - nxy], vid[c - nxy - 1], vid[c - 1], !s);
    if (s !== V[c + nxy] < 0) quad(vid[c], vid[c - 1], vid[c - 1 - nx], vid[c - nx], !s); }
  if (holes.length) { // retire les sommets orphelins
    const used = new Int32Array(pos.length / 3).fill(-1), np2 = []; let m = 0; for (let i = 0; i < idx.length; i++) { const v = idx[i]; if (used[v] < 0) { used[v] = m++; np2.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); } idx[i] = used[v]; } pos.length = 0; for (const v of np2) pos.push(v); }
  const nv = pos.length / 3, nor = new Float32Array(nv * 3), ao = new Float32Array(nv), e = h * .35, P = new Float32Array(pos);
  const aoL = opt.aoLen ?? ext * .05;
  // occlusion : seules comptent les formes à moins de aoL du point sondé → une liste par bloc, puis par sous-bloc, au lieu de tout le corps
  const loin = new Map(), pres = new Map(), centre = (n, i, j, k, de) => { F.eval(ox + (i + .5) * n * h, oy + (j + .5) * n * h, oz + (k + .5) * n * h, de); const m = aoL * 2 + n * h * .5 * 1.7321 * 1.15; return trie(de, m, m); };
  const large = (x, y, z) => { const i = Math.floor((x - ox) / h / S), j = Math.floor((y - oy) / h / S), k = Math.floor((z - oz) / h / S), q = cle(i, j, k); let L = pres.get(q); if (L) return L; const I = i >> 1, J = j >> 1, K = k >> 1, Q = cle(I, J, K); let G = loin.get(Q); if (!G) loin.set(Q, G = centre(B, I, J, K, F.all)); pres.set(q, L = centre(S, i, j, k, G)); return L; };
  for (let v = 0; v < nv; v++) {
    let x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2]; const A0 = actAt(x, y, z), A = finAt(x, y, z, A0); act.push(A0); let gx, gy, gz;
    for (let it = 0; it < 2; it++) {
      const d = F.eval(x, y, z, A); gx = F.eval(x + e, y, z, A) - F.eval(x - e, y, z, A); gy = F.eval(x, y + e, z, A) - F.eval(x, y - e, z, A); gz = F.eval(x, y, z + e, A) - F.eval(x, y, z - e, A);
      const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; const s = Math.max(-h * .5, Math.min(h * .5, d)); if (it === 0) { x -= gx * s; y -= gy * s; z -= gz * s; }
    }
    P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; nor[v * 3] = gx; nor[v * 3 + 1] = gy; nor[v * 3 + 2] = gz;
    let o = 0; const LA = opt.fastAO ? A : large(x, y, z); for (let q = 1; q <= 3; q++) { const t = aoL * q / 3, d = F.eval(x + gx * t, y + gy * t, z + gz * t, LA); o += Math.max(0, t - d) / t / q; } ao[v] = Math.max(0, 1 - o * .62);
  }
  return { pos: P, nor, ao, idx, act, h, ext };
}
export { noise3 };

/** Échantillonne un corps normalisé (centré, plus grande dimension = 1) sur une grille n³ couvrant [-.6,.6] */
export function sampleField(F, n) {
  F.finalize(); const { lo, hi } = F.bounds(), e = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), c = lo.map((v, i) => (v + hi[i]) / 2), C0 = c, h = 1.2 / (n - 1), V = new Float32Array(n * n * n), B = 6, nb = Math.ceil(n / B), R = B * h * .5 * 1.7321 * e, act = [];
  for (let k = 0; k < nb; k++) for (let j = 0; j < nb; j++) for (let i = 0; i < nb; i++) { const X = q => (-.6 + (q + .5) * B * h) * e, d = F.eval(X(i) + c[0], X(j) + c[1], X(k) + c[2], F.all); act.length = 0; for (let m = 0; m < F.p.length; m++) { const P = F.p[m]; if (F.D[m] < (P.sub ? Math.abs(d) : Math.max(d, 0)) + R * 2.2 + Math.max(P.k, F.groups[P.g].k)) act.push(m); }
    // sous-blocs de 3 : on ne garde que les formes utiles
    for (let c = k * B; c < Math.min(n, k * B + B); c += 3) for (let b = j * B; b < Math.min(n, j * B + B); b += 3) for (let a = i * B; a < Math.min(n, i * B + B); a += 3) { const Y = q => (-.6 + (q + 1) * h) * e, d2 = F.eval(Y(a) + C0[0], Y(b) + C0[1], Y(c) + C0[2], act), L = [], R2 = R * .5; for (let q = 0; q < act.length; q++) { const P = F.p[act[q]]; if (F.D[act[q]] < (P.sub ? Math.abs(d2) : Math.max(d2, 0)) + R2 * 2.6 + Math.max(P.k, F.groups[P.g].k)) L.push(act[q]); }
      for (let z = c; z < Math.min(n, c + 3); z++) for (let y = b; y < Math.min(n, b + 3); y++) for (let x = a; x < Math.min(n, a + 3); x++) V[(z * n + y) * n + x] = F.eval((-.6 + x * h) * e + C0[0], (-.6 + y * h) * e + C0[1], (-.6 + z * h) * e + C0[2], L) / e; } }
  return V;
}
/** membres et cou : une capsule suit chaque os d'un corps à l'autre ; rien ne se détache pendant le passage. liens = [[a0,a1],[b0,b1],rayon] normalisés */
function tendons(V, n, liens, t, s) { if (s < .02) return; const h = 1.2 / (n - 1), nn = n * n, k = .05; for (const [a, b, r0] of liens) { const p = [0, 1].map(j => a[j].map((v, i) => v + (b[j][i] - v) * t)), r = r0 * Math.min(1, s * 1.8), m = r + k * 1.2, lo = [0, 1, 2].map(i => Math.max(1, Math.floor((Math.min(p[0][i], p[1][i]) - m + .6) / h))), hi = [0, 1, 2].map(i => Math.min(n - 2, Math.ceil((Math.max(p[0][i], p[1][i]) + m + .6) / h))), d = [0, 1, 2].map(i => p[1][i] - p[0][i]), dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-6;
  for (let z = lo[2]; z <= hi[2]; z++) for (let y = lo[1]; y <= hi[1]; y++) for (let x = lo[0]; x <= hi[0]; x++) { const X = -.6 + x * h - p[0][0], Y = -.6 + y * h - p[0][1], Z = -.6 + z * h - p[0][2], u = Math.max(0, Math.min(1, (X * d[0] + Y * d[1] + Z * d[2]) / dd)), q = Math.hypot(X - d[0] * u, Y - d[1] * u, Z - d[2] * u) - r, c = (z * n + y) * n + x, v = V[c], e = Math.max(k - Math.abs(v - q), 0) / k; V[c] = Math.min(v, q) - e * e * k * .25 * Math.min(1, s * 3); } } }
/** Images d'une métamorphose : interpolation des deux grilles + surface nets (normales par gradient). */
export function morphGrid(FA, FB, frames, n = 72, liens = null) {
  const A = sampleField(FA, n), B = sampleField(FB, n), nn = n * n, h = 1.2 / (n - 1), V = new Float32Array(n * nn), vid = new Int32Array(n * nn), N = new Float32Array(n * nn), out = []; for (let z = 0, c = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, c++) { const X = -.6 + x * h, Y = -.6 + y * h, Z = -.6 + z * h; N[c] = Math.sin(X * 23) * Math.sin(Y * 21) * Math.sin(Z * 19) * .014; }
  const cor = [0, 1, n, n + 1, nn, nn + 1, nn + n, nn + n + 1], E = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];
  for (let f = 0; f < frames; f++) { const u = f / (frames - 1), t = u * u * (3 - 2 * u), s = Math.sin(Math.PI * t); for (let c = 0; c < V.length; c++) V[c] = A[c] + (B[c] - A[c]) * t - .03 * s + N[c] * s; if (liens) tendons(V, n, liens, t, s); vid.fill(-1); const pos = [], nor = [], idx = [];
    for (let z = 1; z < n - 2; z++) for (let y = 1; y < n - 2; y++) { let c = (z * n + y) * n + 1; for (let x = 1; x < n - 2; x++, c++) { let m = 0; for (let q = 0; q < 8; q++) if (V[c + cor[q]] < 0) m |= 1 << q; if (m === 0 || m === 255) continue; let sx = 0, sy = 0, sz = 0, k = 0; for (let q = 0; q < 24; q += 2) { const a = E[q], b = E[q + 1]; if ((m >> a & 1) === (m >> b & 1)) continue; const va = V[c + cor[a]], vb = V[c + cor[b]], w = va / (va - vb), ax = a & 1, ay = a >> 1 & 1, az = a >> 2; sx += ax + ((b & 1) - ax) * w; sy += ay + ((b >> 1 & 1) - ay) * w; sz += az + ((b >> 2) - az) * w; k++; } sx /= k; sy /= k; sz /= k; vid[c] = pos.length / 3; pos.push(-.6 + (x + sx) * h, -.6 + (y + sy) * h, -.6 + (z + sz) * h);
      let gx = 0, gy = 0, gz = 0; for (let q = 0; q < 8; q++) { const i = q & 1, j = q >> 1 & 1, l = q >> 2, w = (i ? sx : 1 - sx) * (j ? sy : 1 - sy) * (l ? sz : 1 - sz), g = c + cor[q]; gx += w * (V[g + 1] - V[g - 1]); gy += w * (V[g + n] - V[g - n]); gz += w * (V[g + nn] - V[g - nn]); } const L = Math.hypot(gx, gy, gz) || 1; nor.push(gx / L, gy / L, gz / L); } }
    const quad = (a, b, c, d, q) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; q ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
    for (let z = 2; z < n - 2; z++) for (let y = 2; y < n - 2; y++) for (let x = 2; x < n - 2; x++) { const c = (z * n + y) * n + x, q = V[c] < 0; if (q !== V[c + 1] < 0) quad(vid[c], vid[c - n], vid[c - n - nn], vid[c - nn], !q); if (q !== V[c + n] < 0) quad(vid[c], vid[c - nn], vid[c - nn - 1], vid[c - 1], !q); if (q !== V[c + nn] < 0) quad(vid[c], vid[c - 1], vid[c - 1 - n], vid[c - n], !q); }
    out.push({ pos: new Float32Array(pos), nor: new Float32Array(nor), idx: new Uint16Array(idx) }); }
  return out;
}
