// Constructeur de créatures : décrire un corps → géométrie skinnée + matériau vivant + animation procédurale (voir anim.js).
import * as THREE from '../../vendor/three.module.js';
import { Field, polygonize, morphGrid } from './sdf.js'; import { repos } from './os.js';
import { patch, G } from './shade.js';
import { clamp, lerp, smooth } from './noise.js';
import { animate } from './anim.js';

const rgb = h => { const c = new THREE.Color(h); c.convertLinearToSRGB(); return [c.r, c.g, c.b]; };
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
const mir = n => typeof n === 'string' ? (n.endsWith('L') ? n.slice(0, -1) + 'R' : n.endsWith('L_0') || /L_\d$/.test(n) ? n.replace(/L_(\d)$/, 'R_$1') : n) : n;
const mp = p => p && [-p[0], ...p.slice(1)];
export const MAT = { skin: 0, eye: 1, fin: 2, hard: 3, cloth: 4, hair: 5, flesh: 6, glow: 7 };
const catmull = (a, b, c, d, t) => a.map((_, i) => { const p0 = a[i], p1 = b[i], p2 = c[i], p3 = d[i]; return .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); });

/** Repère : +Z = avant, +Y = haut, +X = gauche. Sol = y 0. Suffixe d'os « L » → miroir automatique « R » (option m:true). */
export class Builder {
  constructor(spec) { this.spec = spec; this.mut = spec.mut || {}; this.F = new Field(); this.bones = []; this.bi = {}; this.legs = []; this.arms = []; this.front = []; this.back = []; this.neck = []; this.parts = []; this.def = { col: spec.col || '#8a7a66', k: spec.k ?? .06, rough: spec.rough ?? .75, fur: spec.fur ? 1 : 0 }; }
  /** crée un os (tête à pos). */
  bone(name, parent, pos, m) { if (this.bi[name] === undefined) { this.bi[name] = this.bones.length; this.bones.push({ name, parent: parent ?? null, pos: pos.slice(0, 3) }); } if (m) this.bone(mir(name), mir(parent), mp(pos)); return name; }
  _prim(p, o) { const g = o.g ? this.F.group(o.g, o.gk) : 0; const P = this.F.add({ g, k: o.k ?? this.def.k, sub: o.sub === true, mat: MAT[o.mat] ?? 0, rough: o.rough ?? this.def.rough, det: o.det ?? 1, fur: o.fur ?? this.def.fur, emi: o.emi ?? 0, col: rgb(o.col ?? this.def.col), ...p }); if (P.kind === 0) { const d = [0, 1, 2].map(i => P.b[i] - P.a[i]); P.L2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; } return P; }
  /** Tube lisse à travers pts:[[x,y,z,r,(s largeur/hauteur)],...]. o.bones: noms (créés aux pts o.at ou 0..n). o.seg = subdivisions par segment. o.axis = axe d'écrasement (défaut X). */
  tube(pts, o = {}) {
    const n = pts.length, bones = o.bones ? [].concat(o.bones) : null, at = o.at || (bones ? bones.map((_, i) => Math.min(i, n - 2)) : null);
    if (bones) bones.forEach((b, i) => this.bone(b, i ? bones[i - 1] : o.parent, pts[at[i]]));
    const full = pts.map(p => [p[0], p[1], p[2], p[3], p[4] ?? 1]), seg = o.seg ?? 3, flat = full.some(p => p[4] !== 1), ax = o.axis || [1, 0, 0];
    const cols = o.cols ? o.cols.map(rgb) : null;
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
      const f = t => catmull(full[Math.max(0, i - 1)], full[i], full[i + 1], full[Math.min(n - 1, i + 2)], t), t0 = j / seg, t1 = (j + 1) / seg, A = f(t0), Bp = f(t1);
      const u0 = i + t0, u1 = i + t1; let w = null;
      if (bones) { w = u => { let b = 0; while (b < bones.length - 1 && u >= at[b + 1]) b++; const s = at[b], e = b < bones.length - 1 ? at[b + 1] : n - 1, v = (u - s) / (e - s), soft = o.soft ?? .5, nb = this.bi[bones[b]];
        if (v < .5 && b > 0) { const x = .5 * (1 - smooth(0, soft, v)); return [nb, 1 - x, this.bi[bones[b - 1]], x]; } if (v >= .5 && b < bones.length - 1) { const x = .5 * smooth(1 - soft, 1, v); return [nb, 1 - x, this.bi[bones[b + 1]], x]; }
        if (b === 0 && o.parent && v < .5 && o.rootBlend !== 0) { const x = .5 * (1 - smooth(0, soft * .6, v)); return [nb, 1 - x, this.bi[o.parent], x]; } return [nb, 1, nb, 0]; }; }
      const mk = (A, B, w, mm) => this._prim({ kind: 0, a: A.slice(0, 3), b: B.slice(0, 3), ra: Math.max(.001, A[3]), rb: Math.max(.001, B[3]), flat, sa: A[4], sb: B[4], n: mm ? mp(ax) : ax, w: w && (t => w(u0 + (u1 - u0) * t)), bone: o.bone ? this.bi[mm ? mir(o.bone) : o.bone] : undefined, ...(cols ? { ca: cols[i], cb: cols[Math.min(n - 1, i + 1)], t0, t1 } : {}) }, mm && o.g ? { ...o, g: mir(o.g) === o.g ? o.g + 'R' : mir(o.g) } : o);
      mk(A, Bp, w, false);
      if (o.m) { const mb = bones && bones.map(mir); if (bones && i === 0 && j === 0) mb.forEach((b, q) => this.bone(b, q ? mb[q - 1] : mir(o.parent), mp(pts[at[q]]))); mk(mp(A), mp(Bp), w && (u => { const r = w(u); return [this.bi[mir(this.bones[r[0]].name)], r[1], this.bi[mir(this.bones[r[2]].name)], r[3]]; }), true); }
    }
    return this;
  }
  /** Ellipsoïde. rot = [rx,ry,rz] en radians. o.m = miroir. o.sub = creuse. */
  ell(c, r, o = {}) { const go = (c, rot, oo, mm) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)).invert().elements; this._prim({ kind: 1, a: c, r: r.map(x => Math.max(.001, x)), m: [m[0], m[4], m[8], m[1], m[5], m[9], m[2], m[6], m[10]], bone: this.bi[mm ? mir(o.bone) : o.bone] ?? 0 }, oo); };
    const rot = o.rot || [0, 0, 0]; go(c, rot, o); if (o.m) go(mp(c), [rot[0], -rot[1], -rot[2]], o.g ? { ...o, g: mir(o.g) === o.g ? o.g + 'R' : mir(o.g) } : o, true); return this; }
  /** Patte complète. o = {name:'F'|'H'|…, parent, pts:[hanche,genou,cheville,(boule),bout] chacun [x,y,z,r], type:'digi'|'planti'|'point', bulge, gk, toes:{n,len,r,spread,claw,clawCol,clawR}, col, phase, arm:true} → os name+'L_0'.. + miroir */
  leg(o) {
    const P = o.pts, nm = o.name + 'L', g = 'leg' + nm, nb = P.length - 1, bones = [];
    for (let i = 0; i < nb; i++) { const b = `${nm}_${i}`; this.bone(b, i ? bones[i - 1] : o.parent, P[i], false); bones.push(b); } bones.forEach((b, i) => this.bone(mir(b), i ? mir(bones[i - 1]) : mir(o.parent), mp(P[i])));
    const pts = [], at = [], bg = o.bulge || [1.12, 1.1, 1, 1]; P.forEach((p, i) => { at.push(pts.length); pts.push([p[0], p[1], p[2], p[3], p[4] ?? o.s ?? 1]); const q = P[i + 1]; if (q) { const t = .36; pts.push([0, 1, 2].map(k => lerp(p[k], q[k], t)).concat([lerp(p[3], q[3], t) * (bg[i] ?? 1), lerp(p[4] ?? o.s ?? 1, q[4] ?? o.s ?? 1, t)])); } });
    this.tube(pts, { bones, at: at.slice(0, nb), parent: o.parent, g, gk: o.gk ?? this.def.k * 2.2, k: o.k ?? this.def.k * .6, col: o.col, cols: o.cols && pts.map((_, i) => o.cols[Math.min(o.cols.length - 1, i >> 1)]), seg: o.seg ?? 2, soft: o.soft ?? .3, m: true, mat: o.mat, rough: o.rough, det: o.det, fur: o.fur, axis: o.axis });
    if (o.toes) { const t = o.toes, base = P[P.length - 2], tip = P[P.length - 1], last = bones[nb - 1], ang0 = Math.atan2(tip[0] - base[0], tip[2] - base[2]), L = t.len ?? Math.hypot(tip[0] - base[0], tip[2] - base[2]), r = t.r ?? tip[3] * .7, y1 = t.y ?? r * .9;
      for (let i = 0; i < t.n; i++) { const a = ang0 + ((t.n === 1 ? 0 : i / (t.n - 1) - .5) * (t.spread ?? .9)), l = L * (t.lens?.[i] ?? 1), e = [base[0] + Math.sin(a) * l, y1, base[2] + Math.cos(a) * l], mid = [lerp(base[0], e[0], .55), lerp(base[1], y1, .4) + r * .4, lerp(base[2], e[2], .55)];
        this.tube([[...base.slice(0, 3), Math.min(base[3], r * 1.3)], [...mid, r * 1.05], [...e, r * .8]], { bone: last, g, k: r * .6, col: t.col ?? o.col, seg: 2, m: true, fur: 0, mat: o.mat });
        if (t.claw) this.spike([e[0], e[1] + r * .15, e[2]], [e[0] + Math.sin(a) * t.claw, Math.max(.0, e[1] - t.claw * .55), e[2] + Math.cos(a) * t.claw], t.clawR ?? r * .55, { bone: last, m: true, col: t.clawCol ?? '#2a2420', bend: [0, t.claw * .22, 0] }); } }
    for (const s of [0, 1]) { const q = s ? P.map(mp) : P; (o.arm ? this.arms : this.legs).push({ name: s ? o.name + 'R' : nm, side: s ? -1 : 1, bones: s ? bones.map(mir) : bones, rest: q.map(p => p.slice(0, 3)), type: o.type || (P.length >= 5 ? 'digi' : P.length === 4 ? 'planti' : 'point'), front: !!o.front, phase: o.phase === undefined ? null : (o.phase + (s ? .5 : 0)) % 1, idx: o.idx ?? 0 }); }
    return this;
  }
  arm(o) { return this.leg({ ...o, arm: true }); }
  /** Œil brillant. o={bone,iris,pupil:'round'|'slit'|'bar',look:[x,y,z],shine,m:true par défaut,sclera} */
  eye(p, r, o = {}) { const go = (p, look, bone) => { const g = new THREE.SphereGeometry(r, 18, 14), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), V(look).normalize()); const loc = g.attributes.position.array.slice(); g.applyQuaternion(q); g.translate(...p); this.parts.push({ g, bone, col: rgb(o.iris ?? '#c98a2b'), mat: 1, rough: .06, det: o.pupil === 'slit' ? .5 : o.pupil === 'bar' ? 1 : 0, emi: o.shine ?? 0, ex: i => [loc[i * 3] / r, loc[i * 3 + 1] / r, loc[i * 3 + 2] / r, o.sclera ? 1 : 0] }); };
    const l = o.look || [.9, .15, .4]; go(p, l, o.bone); if (o.m !== false) go(mp(p), mp(l), mir(o.bone)); return this; }
  /** Pointe courbe (griffe, dent, corne, épine). bend = décalage du milieu. */
  spike(a, b, r, o = {}) { const go = (a, b, bend, bone) => { const A = V(a), B = V(b), M = A.clone().lerp(B, .5).add(V(bend || [0, 0, 0])), cv = new THREE.QuadraticBezierCurve3(A, M, B), sg = o.seg ?? 5, rs = o.rs ?? 7, g = new THREE.TubeGeometry(cv, sg, 1, rs, false), p = g.attributes.position, c = new THREE.Vector3(), q = new THREE.Vector3(); for (let i = 0; i <= sg; i++) { cv.getPointAt(i / sg, c); const rr = r * (o.prof ? o.prof(i / sg) : Math.pow(1 - i / sg, .7) + .02) * (o.flat ? 1 : 1); for (let j = 0; j <= rs; j++) { const n = i * (rs + 1) + j; q.fromBufferAttribute(p, n).sub(c).multiplyScalar(rr); if (o.flat) { const ax = V(o.flatAxis || [1, 0, 0]); q.addScaledVector(ax, -q.dot(ax) * (1 - o.flat)); } p.setXYZ(n, c.x + q.x, c.y + q.y, c.z + q.z); } } this.parts.push({ g, bone, col: rgb(o.col ?? '#d8ccb0'), col2: o.col2 && rgb(o.col2), axis: i => Math.floor(i / (rs + 1)) / sg, mat: MAT[o.mat ?? 'hard'], rough: o.rough ?? .38, det: 1, emi: o.emi ?? 0 }); };
    go(a, b, o.bend, o.bone); if (o.m) go(mp(a), mp(b), mp(o.bend || [0, 0, 0]), mir(o.bone)); return this; }
  /** Rangée de dents le long d'une polyligne. dir = direction de la pointe */
  teeth(path, o = {}) { const cv = new THREE.CatmullRomCurve3(path.map(V)), n = o.n ?? 10; for (let i = 0; i < n; i++) { const t = (i + .5) / n, p = cv.getPoint(t), l = (o.len ?? .05) * (o.prof ? o.prof(t) : .75 + .5 * Math.abs(Math.sin(i * 2.4))), d = V(o.dir || [0, -1, 0]).normalize().multiplyScalar(l); this.spike(p.toArray(), p.clone().add(d).toArray(), o.r ?? l * .28, { bone: o.bone, m: o.m ?? true, col: o.col ?? '#e6dcc2', seg: 3, rs: 5, bend: o.bend }); } return this; }
  /** Nappe (nageoire, voile, aile, oreille) entre deux courbes. base:[[x,y,z]..], tip:[[x,y,z]..]. o={bones:[os par point de base]|bone, nu,nv,col,col2,rays,flutter,ragged,mat,bulge,m} */
  fin(base, tip, o = {}) { const go = (base, tip, mm) => { const cb = new THREE.CatmullRomCurve3(base.map(V)), ct = new THREE.CatmullRomCurve3(tip.map(V)), nu = o.nu ?? 18, nv = o.nv ?? 6, pos = [], uv = [], id = [], a = new THREE.Vector3(), b = new THREE.Vector3(), sg = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv; cb.getPoint(u, a); ct.getPoint(u, b); a.lerp(b, v); if (o.bulge) { const k = Math.sin(v * Math.PI) * Math.sin(u * Math.PI); a.add(V(mm ? mp(o.bulge) : o.bulge).multiplyScalar(k)); } pos.push(a.x, a.y, a.z); uv.push(u, v); sg.push(u); } const W = nv + 1; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const c = i * W + j; id.push(c, c + 1, c + W + 1, c, c + W + 1, c + W); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); const flip = g.clone(); flip.setIndex(id.slice().reverse()); const nn = flip.attributes.normal; for (let i = 0; i < nn.array.length; i++) nn.array[i] *= -1;
      const bl = o.bones && (mm ? o.bones.map(mir) : o.bones), bw = bl && (i => { const x = uv[i * 2] * (bl.length - 1), k = Math.min(bl.length - 2, x | 0), t = x - k; return [this.bi[bl[k]], 1 - t, this.bi[bl[k + 1]], t]; });
      const vw = o.tipBones && (i => { const x = uv[i * 2] * (o.tipBones.length - 1), k = Math.min(o.tipBones.length - 2, x | 0); const n = mm ? mir(o.tipBones[Math.round(x)]) : o.tipBones[Math.round(x)]; return [this.bi[n], uv[i * 2 + 1], 0, 0]; });
      for (const q of [g, flip]) this.parts.push({ g: q, bone: mm ? mir(o.bone) : o.bone, bw, vw, auto: !o.bone && !o.bones, col: rgb(o.col ?? this.def.col), col2: rgb(o.col2 ?? o.col ?? this.def.col), axis: i => uv[i * 2 + 1], mat: MAT[o.mat ?? 'fin'], rough: o.rough ?? .5, det: clamp((o.rays ?? 14) / 64), emi: o.emi ?? 0, ex: i => [uv[i * 2] * 2 - 1, uv[i * 2 + 1] * 2 - 1, o.ragged ? 1 : -1, o.flutter ?? .3], base: i => { const u = uv[i * 2]; return cb.getPoint(u).toArray(); } }); };
    go(base, tip, false); if (o.m) go(base.map(mp), tip.map(mp), true); return this; }
  /** Géométrie three.js quelconque attachée à un os. o={bone,col,mat,rough,emi} */
  part(g, o = {}) { if (!g.index) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); } this.parts.push({ g, bone: o.bone, col: rgb(o.col ?? '#888'), col2: o.col2 && rgb(o.col2), axis: o.axis, mat: MAT[o.mat ?? 'hard'], rough: o.rough ?? .5, det: o.det ?? 1, emi: o.emi ?? 0 }); return this; }

  finish(res) {
    const F = this.F.finalize(), S = this.spec; if (S.displace) F.disp = S.displace;
    const hasF = F.p.length > 0, fine = res >= 60 && S.fine ? [].concat(S.fine) : []; const M = hasF ? polygonize(F, res, { aoLen: S.aoLen, fastAO: res < 60, holes: fine }) : { pos: new Float32Array(0), nor: new Float32Array(0), ao: [], idx: [], act: [], h: .01, ext: 1 };
    if (fine.length) { const Q = [M, ...fine.map(b => polygonize(F, res * (b.k ?? 2), { aoLen: S.aoLen ?? M.ext * .05, box: b }))], cat = (k, T) => { const n = Q.reduce((a, q) => a + q[k].length, 0), o = new T(n); let i = 0; for (const q of Q) { o.set(q[k], i); i += q[k].length; } return o; }; const ix = []; let o = 0; const hs = []; for (const q of Q) { for (const v of q.idx) ix.push(v + o); const c = q.pos.length / 3; o += c; for (let i = 0; i < c; i++) hs.push(q.h); } const r = { pos: cat('pos', Float32Array), nor: cat('nor', Float32Array), ao: cat('ao', Float32Array), idx: ix, act: Q.flatMap(q => q.act), h: M.h, ext: M.ext, hs }; Object.assign(M, r); }
    const pos = [], nor = [], col = [], mat = [], ex = [], si = [], sw = [], idx = M.idx.slice(), nv = M.pos.length / 3; const bw = new Float32Array(this.bones.length);
    const u8 = x => clamp(x) * 255, top4 = () => { const o = []; for (let i = 0; i < bw.length; i++) if (bw[i] > .004) o.push(i); o.sort((a, b) => bw[b] - bw[a]); let t = 0; for (let i = 0; i < 4; i++) t += o[i] !== undefined ? bw[o[i]] : 0; for (let i = 0; i < 4; i++) { si.push(o[i] ?? 0); sw.push(o[i] !== undefined && t ? bw[o[i]] / t : (i === 0 && !t ? 1 : 0)); } };
    const weigh = (x, y, z, A, H = M.h) => { bw.fill(0); F.eval(x, y, z, A); let dm = 1e9; for (const i of A) if (!F.p[i].sub && F.D[i] < dm) dm = F.D[i]; let W = 0; const c = [0, 0, 0]; let ma = 0, rg = 0, dt = 0, fu = 0, em = 0, bestM = 0, bw0 = -1; for (const i of A) { const P = F.p[i]; if (P.sub) { if (F.D[i] < H * .7) { /* cavité : couleur de la prim */ const w = 60 * Math.exp(-Math.pow(Math.max(0, F.D[i]) / (H * .35), 2)); W += w; for (let q = 0; q < 3; q++) c[q] += P.col[q] * w; rg += P.rough * w; dt += P.det * w; const b0 = P.bone ?? 0; bw[b0] += w; if (w > bw0) { bw0 = w; bestM = P.mat; } } continue; } const s = Math.max(P.k * .45, H * .5), w = Math.exp(-(F.D[i] - dm) / s); if (w < .01) continue; W += w; const cc = P.ca ? P.ca.map((v, q) => lerp(v, P.cb[q], lerp(P.t0, P.t1, P.t))) : P.col; for (let q = 0; q < 3; q++) c[q] += cc[q] * w; rg += P.rough * w; dt += P.det * w; fu += P.fur * w; em += P.emi * w; if (w > bw0) { bw0 = w; bestM = P.mat; } if (P.w) { const r = P.w(P.t); bw[r[0]] += r[1] * w; bw[r[2]] += r[3] * w; } else bw[P.bone ?? 0] += w; } return { c: c.map(v => v / W), rough: rg / W, det: dt / W, fur: fu / W, emi: em / W, mat: bestM }; };
    const cmb = new THREE.Vector3(), nn = new THREE.Vector3();
    for (let v = 0; v < nv; v++) { const x = M.pos[v * 3], y = M.pos[v * 3 + 1], z = M.pos[v * 3 + 2], w = weigh(x, y, z, M.act[v], M.hs ? M.hs[v] : M.h); top4(); pos.push(x, y, z); nn.set(M.nor[v * 3], M.nor[v * 3 + 1], M.nor[v * 3 + 2]); nor.push(nn.x, nn.y, nn.z);
      const c = S.paint ? (S.paint([x, y, z], [nn.x, nn.y, nn.z], w.c, w) || w.c) : w.c; col.push(u8(c[0]), u8(c[1]), u8(c[2]), u8(M.ao[v])); mat.push(w.mat * 32, u8(w.rough), u8(w.det), u8(w.emi));
      const cd = S.comb ? S.comb([x, y, z], [nn.x, nn.y, nn.z]) : [0, -.35, -1]; cmb.set(...cd).normalize(); cmb.addScaledVector(nn, -cmb.dot(nn)).normalize(); ex.push(cmb.x * 127, cmb.y * 127, cmb.z * 127, clamp(w.fur) * 127); }
    for (const P of this.parts) { const g = P.g, o = pos.length / 3, p = g.attributes.position, n = g.attributes.normal, ix = g.index.array; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); bw.fill(0); if (P.bw) { const r = P.bw(i); bw[r[0]] += r[1]; bw[r[2]] += r[3]; } else if (P.auto) { const b = P.base(i); weigh(b[0], b[1], b[2], F.all); } else bw[this.bi[P.bone] ?? 0] = 1; if (P.vw) { const r = P.vw(i); for (let q = 0; q < bw.length; q++) bw[q] *= 1 - r[1]; bw[r[0]] += r[1]; } top4(); const t = P.axis ? P.axis(i) : 0, c = P.col2 ? P.col.map((v, q) => lerp(v, P.col2[q], t)) : P.col; col.push(u8(c[0]), u8(c[1]), u8(c[2]), 255); mat.push(P.mat * 32, u8(P.rough), u8(P.det), u8(P.emi)); const e = P.ex ? P.ex(i) : [0, 0, 0, 0]; ex.push(e[0] * 127, e[1] * 127, e[2] * 127, e[3] * 127); } for (const i of ix) idx.push(i + o); }
    const g = new THREE.BufferGeometry(), f = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(a, s, false));
    f('position', new Float32Array(pos), 3); f('normal', new Float32Array(nor), 3); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(col), 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(new Uint8Array(mat), 4, true)); g.setAttribute('aEx', new THREE.BufferAttribute(new Int8Array(ex), 4, true)); f('skinIndex', new Uint16Array(si), 4); f('skinWeight', new Float32Array(sw), 4); g.setIndex(idx.length && pos.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1));
    g.computeBoundingBox(); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.6;
    return { geo: g, ext: M.ext, nSkin: nv };
  }
}

const SKINS = { smooth: 0, scales: 1, fish: 2, hide: 3, fur: 4, chitin: 5, gel: 6, human: 7, feather: 8 };
const VP = /* glsl */`attribute vec4 aCol,aMat,aEx; varying vec4 vCol,vMat,vEx; varying vec3 vRest,vRestN; varying float vSc; uniform float uExt; uniform vec4 uFx;`;
/** matières photographiques de peau (RVB = teinte autour de 1/2, A = hauteur), projetées sur les trois axes du corps au repos ; une image neutre sert tant que le fichier n'est pas là */
const PEAUX = {}; export const peauTex = n => PEAUX[n] ??= (() => { const u = { value: new THREE.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1) }; u.value.needsUpdate = true; if (globalThis.document) new THREE.TextureLoader().load(new URL('../tex/peau_' + n + '.webp', import.meta.url).href, t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; u.value = t; }, undefined, () => {}); return u; })();
/** quelle matière pour quelle peau : [nom, répétitions sur la longueur du corps, relief, force de la teinte] */
const PHOTO = spec => spec.photo === false ? null : spec.photo ?? (spec.skin === 'scales' ? ['reptile', (spec.scale ?? 12) * .30, 1.5, .85] : spec.skin === 'fur' ? ['pelage', 3.2, .8, .75] : null);
/** les matières arrivent pendant qu'on joue les premières vies, pour être là quand il le faut */
if (globalThis.document) addEventListener('load', () => setTimeout(() => ['amphibien', 'reptile', 'pelage'].forEach(n => peauTex(n)), 9000));
const photoFn = ([, f, h, t]) => `uniform sampler2D tPeau; vec4 skinS(vec3 P, vec4 nA){ vec3 w=pow(abs(vRestN),vec3(5.)); w/=w.x+w.y+w.z+1e-4; vec3 q=P*${f.toFixed(3)}+(nA.rgb-.5)*.10; vec4 c=vec4(0.); float s=0.; if(w.x>.08){ c+=texture2D(tPeau,q.zy)*w.x; s+=w.x; } if(w.y>.08){ c+=texture2D(tPeau,q.xz+.37)*w.y; s+=w.y; } if(w.z>.08){ c+=texture2D(tPeau,q.xy+.71)*w.z; s+=w.z; } c/=s; gPeau=mix(vec3(1.),c.rgb*2.,${t.toFixed(2)}); return vec4(c.a*${h.toFixed(2)},1.,mix(.12,-.10,c.a),0.); }`;
/** relief de peau : renvoie (hauteur, teinte, Δrugosité, libre) */
const skinFn = (spec, sk, ext) => { const f = x => (+x).toFixed(3); return `vec4 skinS(vec3 P, vec4 nA){ ${[
  'float n=texture(uN3,P*9.).r; return vec4(n*.15,.92+.16*n,0.,0.);',
  `float f=${f(spec.scale ?? 12)}; vec4 s1=texture(uN3,P*f), s2=texture(uN3,P*f*2.1+.5); float big=smoothstep(.45,.6,nA.r); float c=mix(smoothstep(.02,.3,s2.b),smoothstep(.02,.26,s1.b),big), dm=mix(1.-s2.g,1.-s1.g,big); float wr=texture(uN3,P*vec3(5.,9.,5.)).r; return vec4(c*.6+dm*.6+wr*1.6,(.55+.52*c)*(.82+.4*dm),mix(.12,-.08,c),0.);`,
  `float f=${f(spec.scale ?? 34)}; float an=atan(P.x,P.y-${f((spec.axisY ?? 0) / ext)}); vec2 g=vec2(P.z*f,an*f*${f(spec.scaleW ?? .16)}); vec2 fw=fwidth(vec2(P.z*f,P.y*f)); float aa=1.-smoothstep(.25,.8,max(fw.x,fw.y)); float c0=0.,sh=1.; for(int i=0;i<2;i++){ vec2 q=g+float(i)*.5; vec2 id=floor(q),w=fract(q)-.5; float r=length(vec2((w.x+.12)*1.05,w.y*1.25)); float m=smoothstep(.58,.46,r); float hh=m*(.55+w.x*.8); if(hh>c0){ c0=hh; sh=mix(.66,1.22,smoothstep(-.5,.45,w.x))*(.9+.2*fract(sin(dot(id,vec2(12.9,78.2)))*43758.)); } } return vec4(c0*.9*aa,mix(.95,sh,aa),-.22,0.);`,
  `float f=${f(spec.scale ?? 6)}; vec3 q=P*f+(nA.rgb-.5)*.25; float a=abs(texture(uN3,q*vec3(1.,2.2,1.)).r-.5)*2., b=abs(texture(uN3,q*vec3(2.6,4.5,2.6)+.3).r-.5)*2.; float s=smoothstep(0.,.3,a); return vec4(smoothstep(0.,.35,a)*1.6+smoothstep(0.,.3,b)*.7,.58+.45*s+.08*b,0.,0.);`,
  'float h=texture(uN3,P*vec3(16.,16.,5.)).a; return vec4(h*.6,.62+.55*h,0.,0.);',
  'vec4 h=texture(uN3,P*9.); return vec4(h.r*.5+smoothstep(.5,.2,h.g)*.25,.8+.4*h.r,-.05,0.);',
  'float n=texture(uN3,P*4.).r; return vec4(n*.6,.9+.2*n,0.,0.);',
  'vec4 h=texture(uN3,P*22.); return vec4(h.a*.22,.93+.12*h.r,0.,0.);',
  'vec4 h=texture(uN3,P*vec3(20.,20.,7.)); float r=fract(P.z*30.+nA.r*3.); return vec4(h.a*.7+r*.6,.7+.45*h.a*(.6+.5*r),0.,0.);'][sk]} }`; };
function matHooks(spec, ext, uniforms) {
  const sk = SKINS[spec.skin ?? 'smooth'] ?? 0, d = spec.detail ?? 1, ph = PHOTO(spec); if (ph) uniforms.tPeau = peauTex(ph[0]);
  return { uniforms, key: 'cr' + spec.id, vPars: VP, vPos: /* glsl */`vCol=aCol; vMat=aMat; vEx=aEx; vRest=position/uExt; vRestN=normal; vSc=length(modelMatrix[0].xyz);
   if(abs(aMat.x*255./32.-2.)<.5){ float fl=max(aEx.w,0.)*(aEx.y*.5+.5); transformed+=normal*sin(uTime*7.+position.z/uExt*22.+position.x/uExt*9.)*fl*.035*uExt; }`,
    fPars: /* glsl */`varying vec4 vCol,vMat,vEx; varying vec3 vRest,vRestN; varying float vSc; uniform float uExt; uniform vec4 uFx; uniform vec3 uTint; float gH; vec2 gHd; float gTr; vec3 gAlb,gPeau;
     ${ph ? photoFn(ph) : skinFn(spec, sk, ext)}
     float mid_(){ return floor(vMat.x*255./32.+.5); }`,
    fColor: /* glsl */`
     float mid=mid_(); vec3 P=vRest; vec3 base=pow(clamp(vCol.rgb,0.,1.),vec3(2.2)); float ao=clamp(vCol.a,0.,1.); float rgh=vMat.y; float det=vMat.z; gH=0.; gHd=vec2(0.); gTr=0.;
     vec4 nA=texture(uN3,P*2.3), nB=texture(uN3,P*7.1+.3); float mott=nA.r*.6+nB.r*.4;
     if(mid==0.||mid==6.){
       float d=det*${d.toFixed(2)};
       base*=mix(1.,.62+.76*mott,min(1.,d));
       gPeau=vec3(1.); vec4 sk0=skinS(P,nA); vec3 gP0=gPeau; ${ph ? `vec3 fw_=fwidth(P)*${(ph[1] * 1024).toFixed(1)}; float pas_=1.6/clamp(max(fw_.x,max(fw_.y,fw_.z)),.02,1.6);` : 'const float pas_=1.;'} /* jamais moins d'un point de la photo : sinon le relief monte en escalier */ vec3 px_=dFdx(P)*pas_, py_=dFdy(P)*pas_; vec2 h1=(vec2(skinS(P+px_,nA).x,skinS(P+py_,nA).x)-sk0.x)/pas_; gHd=h1*d; base*=mix(vec3(1.),sk0.y*gP0,min(1.,d)); rgh=mix(rgh,clamp(rgh+sk0.z,.05,1.),min(1.,d));
       ${sk === 6 ? `gTr=.75; rgh=.18;` : ''}
       ${sk === 7 ? `gTr=.12; base*=vec3(1.04,.98,.95);` : ''}
       if(mid==6.) { rgh=.22; gTr=.2; }
     } else if(mid==1.){ vec3 e=normalize(vEx.xyz); float r=length(e.xy); float front=step(0.,e.z); float pu= det<.25? length(e.xy) : (det<.75? length(e.xy*vec2(3.2,.85)) : length(e.xy*vec2(.8,2.6))); vec3 iris=base*(.55+.9*fract(sin(floor(atan(e.y,e.x)*14.)*91.7)*437.)*.6+.35*smoothstep(.2,.6,r)); vec3 white= vEx.w>.5? vec3(.72,.68,.62) : base*.12; float ir= vEx.w>.5?.56:.86; base=mix(iris,white,smoothstep(ir-.04,ir+.04,r)); base*=1.-.75*smoothstep(ir-.16,ir,r)*(1.-smoothstep(ir,ir+.08,r)); base=mix(vec3(.004),base,smoothstep(.34,.4,pu)); base=mix(vec3(.02),base,front); rgh=.05; }
     else if(mid==2.){ float u=vEx.x*.5+.5, v=vEx.y*.5+.5; float ry=det*64.; float l=abs(fract(u*ry)-.5)*2.; float ray=smoothstep(.55,.95,l); float aa=1.-smoothstep(.25,.8,fwidth(u*ry)); ray=mix(.35,ray,aa); gH=ray*.6*aa; base*=.72+.5*ray*(1.-v*.6)+.25*mott; gTr=.8; rgh=.42; if(vEx.z>.5){ float e=v+(nB.a-.5)*.5+(1.-ray)*.12; if(e>1.02) discard; } }
     else if(mid==3.){ base*=.75+.4*nB.r; }
     else if(mid==4.){ vec3 q=vRest*uExt; float w=sin(q.x*190.)*sin(q.y*190.)*.5+.5; vec4 h=texture(uN3,P*5.); gH=w*.05+h.r*.8; base*=.8+.35*h.r; rgh=max(rgh,.8); }
     else if(mid==5.){ vec4 h=texture(uN3,P*vec3(40.,6.,40.)); gH=h.a; base*=.45+.95*h.a; rgh=.5; }
     float aoF=mix(1.,ao,.92); base*=mix(vec3(aoF),vec3(1.),aoF*.35+.0); gAlb=base; 
     #ifdef PATTERN_ 
     #endif
     ${spec.glsl || ''}
     base=mix(base,uTint,uFx.w); diffuseColor.rgb=base;`,
    fRough: `roughnessFactor=clamp(rgh,.04,1.);`,
    fNormal: `{ float dst=length(vViewPosition); float fd=1.-smoothstep(${(12).toFixed(1)},45.,dst); float bs=${(.0035 * (spec.bump ?? 1)).toFixed(5)}*uExt*vSc*fd; if(mid==0.||mid==6.) normal=bumpD(normal,gHd.x*bs,gHd.y*bs,1.); else if(mid!=1.) normal=bumpN(normal,gH*bs,1.); }`,
    fEmis: /* glsl */`totalEmissiveRadiance+=base*vMat.w*6.*step(1.5,mid+step(mid,0.5)*2.); if(mid==1.) totalEmissiveRadiance+=pow(clamp(vCol.rgb,0.,1.),vec3(2.2))*vMat.w*4.; if(mid==7.) totalEmissiveRadiance+=base*(1.+vMat.w*5.);
     totalEmissiveRadiance+=vec3(1.,.25,.12)*uFx.x*(.16+.9*pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.)); { float fr=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.5); totalEmissiveRadiance+=uTint*uFx.y*(fr*3.2+.07); }`,
    fLight: /* glsl */`{ reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao; vec3 Vd=normalize(vViewPosition), Ld=normalize((viewMatrix*vec4(uSunDir,0.)).xyz); vec3 sm=sunMod(vWPos)*uSunCol; float back=saturate(dot(-normal,Ld)*.8+.2); reflectedLight.directDiffuse+=gAlb*sm*gTr*(back*.35+pow(saturate(dot(Vd,-Ld)),5.)*.8);
     float fr=pow(1.-saturate(dot(Vd,normal)),4.); vec3 wn=normalize((vec4(normal,0.)*viewMatrix).xyz); reflectedLight.indirectSpecular+=(vWPos.y<uWaterY?uWaterGlow*.35:skyCol(wn)*.4)*fr*ao*${(spec.rim ?? .5).toFixed(2)}; }` + (spec.glslLight || '')
  };
}

const cache = new Map();
/** données brutes transférables d'un prototype (utilisé par le worker) */
export function buildRaw(spec, res) { const b = new Builder(spec); spec.build(b); const r = b.finish(res), A = {}; for (const k in r.geo.attributes) { const a = r.geo.attributes[k]; A[k] = { a: a.array, n: a.itemSize, z: a.normalized }; } return { attrs: A, index: r.geo.index.array, ext: r.ext, nSkin: r.nSkin, bones: b.bones, bi: b.bi, legs: b.legs, arms: b.arms, front: b.front, back: b.back, neck: b.neck }; }
function fromRaw(spec, r) { const g = new THREE.BufferGeometry(); for (const k in r.attrs) g.setAttribute(k, new THREE.BufferAttribute(r.attrs[k].a, r.attrs[k].n, r.attrs[k].z)); g.setIndex(new THREE.BufferAttribute(r.index, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.6; return { spec, geo: g, ext: r.ext, nSkin: r.nSkin, bones: r.bones, bi: r.bi, legs: r.legs, arms: r.arms, front: r.front, back: r.back, neck: r.neck, bbox: g.boundingBox }; }
/** images d'un morphing A→B (indices from..to sur n) */
export function morphFrames(sa, sb, n, res = 72) { const a = new Builder(sa), b = new Builder(sb); sa.build(a); sb.build(b); const ca = cadre(a.F), cb = cadre(b.F), nz = (p, c) => p.map((v, i) => (v - c.c[i]) / c.e), L = []; { const os = (B, n) => B.bi[n] === undefined ? null : B.bones[B.bi[n]].pos, lie = (p0, p1, q0, q1, r) => p0 && p1 && q0 && q1 && L.push([[nz(p0, ca), nz(p1, ca)], [nz(q0, cb), nz(q1, cb)], r]); const T = B => os(B, 'chest') ?? os(B, 'body') ?? os(B, 'root'), C = B => os(B, B.neck[0] ?? 'neck') ?? os(B, 'head'); lie(T(a), C(a), T(b), C(b), .05); lie(C(a), os(a, 'head'), C(b), os(b, 'head'), .045); for (const av of [true, false]) for (const sd of [1, -1]) { const m = B => { const q = av ? repos(B, B.spec) : B.legs.find(l => !l.front && l.side > 0)?.rest; return q?.slice(0, 4).map(p => [p[0] * sd, p[1], p[2]]); }, x = m(a), y = m(b); if (x && y) for (let i = 0; i < Math.min(x.length, y.length) - 1; i++) lie(x[i], x[i + 1], y[i], y[i + 1], [.030, .022, .016][i]); } } const f = morphGrid(a.F, b.F, n, res, L.length ? L : null), pa = repos(a, sa), pb = repos(b, sb); if (pa && pb) f.bras = [pa.map(p => nz(p, ca)), pb.map(p => nz(p, cb))]; return f; }
const cadre = F => { const { lo, hi } = F.bounds(); return { c: lo.map((v, i) => (v + hi[i]) / 2), e: Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) }; };
let pool = null; const waiting = new Map(), mwait = new Map(); let mid = 0;
const mkPool = () => { if (pool) return pool; return pool = Array.from({ length: (globalThis.navigator?.hardwareConcurrency ?? 4) >= 4 ? 3 : 2 }).map(() => { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.n = 0; w.onmessage = e => { w.n--; const { key, raw, err, morph, mk } = e.data; if (mk !== undefined) { const f = mwait.get(mk); mwait.delete(mk); f?.(err ? null : morph); return; } const W = waiting.get(key); if (!W) return; waiting.delete(key); if (err) console.warn('worker', key, err); const P = err ? proto(W.spec, W.res) : fromRaw(W.spec, raw); cache.set(key, P); W.ok(P); }; w.onerror = e => { console.warn('worker en panne', e.message); w.dead = true; for (const [k, W] of [...waiting]) { waiting.delete(k); W.ok(proto(W.spec, W.res)); } for (const [k, f] of [...mwait]) { mwait.delete(k); f(null); } }; return w; }); };
/** l'ouvrier le moins chargé */
const libre = () => pool.reduce((a, b) => b.dead || !a.dead && a.n <= b.n ? a : b);
/** Morphing complet réparti sur les workers → tableau de {pos,nor,idx} (ou null si indisponible) */
export async function morphAsync(sa, sb, n = 48, res = 72) { try { mkPool(); const w = libre(); if (w.dead) return null; w.n++; return await new Promise(ok => { const mk = mid++; mwait.set(mk, f => ok(f ?? null)); w.postMessage({ mk, morph: { a: [sa.file ?? sa.id, sa.id], b: [sb.file ?? sb.id, sb.id], n, res } }); }); } catch { return null; } }
/** Construit un prototype dans un worker (repli : fil principal). file = nom du module dans src/creatures (défaut spec.id) */
export function protoAsync(spec, res, file) { res = res ?? spec.res ?? 90; const key = spec.id + '@' + res; if (cache.has(key)) return Promise.resolve(cache.get(key)); if (waiting.has(key)) return waiting.get(key).p; let ok; const p = new Promise(r => ok = r); waiting.set(key, { p, ok, spec, res });
  try { mkPool(); const w = libre(); if (w.dead) throw 0; w.n++; w.postMessage({ key, file: file ?? spec.file ?? spec.id, id: spec.id, res }); } catch { waiting.delete(key); ok(proto(spec, res)); } return p; }
/** Prototype (géométrie + squelette) mis en cache par id+res */
export function proto(spec, res) {
  res = res ?? spec.res ?? 90; const key = spec.id + '@' + res; if (cache.has(key)) return cache.get(key);
  const P = fromRaw(spec, buildRaw(spec, res));
  cache.set(key, P); return P;
}
export function clearProtos(keep = []) { for (const [k, p] of cache) if (!keep.includes(p.spec.id)) { p.geo.dispose(); p.furGeo?.dispose(); cache.delete(k); } }

/** géométries de fourrure (une par animal) : rendues entre deux vies, une fois la bête partie : elles partagent leurs données */
const FOURRURES = []; export function clearFourrures() { for (let i = FOURRURES.length; i--;) if (FOURRURES[i].userData.mort) { FOURRURES[i].dispose(); FOURRURES.splice(i, 1); } }

export class Creature {
  /** o = {res, shells (nb de couches de poils, 0 = aucune), shadow, scale} */
  constructor(spec, o = {}) {
    const P = this.P = proto(spec, o.res); this.spec = spec; this.obj = new THREE.Group(); this.fx = { value: new THREE.Vector4(0, 0, 0, 0) }; this.tint = { value: new THREE.Color('#ffd9a0') };
    const un = { uExt: { value: P.ext }, uFx: this.fx, uTint: this.tint };
    this.mat = patch(new THREE.MeshStandardMaterial({ roughness: .7, metalness: 0, ...(spec.matParams || {}) }), matHooks(spec, P.ext, un));
    const mesh = this.mesh = new THREE.SkinnedMesh(P.geo, this.mat); mesh.castShadow = o.shadow !== false; mesh.receiveShadow = true; mesh.frustumCulled = o.cull !== false;
    this.B = {}; this.list = []; P.bones.forEach(b => { const n = new THREE.Bone(); n.name = b.name; const p = b.parent != null ? P.bones[P.bi[b.parent]] : null; n.position.set(b.pos[0] - (p ? p.pos[0] : 0), b.pos[1] - (p ? p.pos[1] : 0), b.pos[2] - (p ? p.pos[2] : 0)); n.rest = n.position.clone(); n.restW = new THREE.Vector3(...b.pos); this.B[b.name] = n; this.list.push(n); (p ? this.B[b.parent] : mesh).add(n); });
    mesh.updateMatrixWorld(true); this.skel = new THREE.Skeleton(this.list); mesh.bind(this.skel, new THREE.Matrix4()); this.obj.add(mesh);
    const sh = o.shells ?? 0; if (spec.fur && sh) this._fur(sh, un);
    if (o.scale) this.obj.scale.setScalar(o.scale);
    this.legs = P.legs.map(l => ({ ...l, b: l.bones.map(n => this.B[n]), plant: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), pos: new THREE.Vector3(), stance: true, init: false, lift: 0 })); this.arms = P.arms.map(l => ({ ...l, b: l.bones.map(n => this.B[n]) }));
    this.t = Math.random() * 10; this.cycle = Math.random(); this.acts = []; this.turnS = 0; this.speedS = 0; this.pitchS = 0; this.lookY = 0; this.lookP = 0; this.jaw = 0; this.rollS = 0;
  }
  _fur(n, un) { const f = this.spec.fur, P = this.P; if (!P.furGeo) { const g = new THREE.InstancedBufferGeometry(), s = P.geo; for (const k in s.attributes) g.setAttribute(k, s.attributes[k]); const ix = []; const a = s.index.array, m = s.attributes.aEx.array; for (let i = 0; i < a.length; i += 3) if (a[i] < P.nSkin && m[a[i] * 4 + 3] > 6) ix.push(a[i], a[i + 1], a[i + 2]); g.setIndex(ix); g.boundingSphere = s.boundingSphere; g.boundingBox = s.boundingBox; P.furGeo = g; }
    const g = P.furGeo.clone(); FOURRURES.push(g); this.furG = g; g.userData = { mort: false }; for (const k in P.geo.attributes) g.setAttribute(k, P.geo.attributes[k]); g.setIndex(P.furGeo.index); g.instanceCount = n; g.boundingSphere = P.geo.boundingSphere;
    const uFur = { value: new THREE.Vector4(f.len ?? .03, f.density ?? 260, n, f.droop ?? .35) }, m = patch(new THREE.MeshStandardMaterial({ roughness: .8 }), { key: 'fur' + this.spec.id, uniforms: { ...un, uFur, tPeau: peauTex('pelage') }, vPars: VP + 'uniform vec4 uFur; varying float vH;', vPos: /* glsl */`vCol=aCol; vMat=aMat; vEx=aEx; vRest=position/uExt; vRestN=normal; float sh=(float(gl_InstanceID)+1.)/uFur.z; vH=sh; { float L=uFur.x*max(aEx.w,0.); vec3 cb=normalize(aEx.xyz+1e-4); transformed+=normal*L*sh*(1.-uFur.w*sh*.5)+cb*L*uFur.w*sh*sh*1.6; transformed+=cb*sin(uTime*2.+position.x*7./uExt+position.y*5./uExt)*L*.10*sh*sh; }`,
      fPars: /* glsl */`varying vec4 vCol,vMat,vEx; varying vec3 vRest,vRestN; varying float vH; uniform float uExt; uniform vec4 uFx,uFur; uniform vec3 uTint; uniform sampler2D tPeau; vec3 meche(vec3 P){ vec3 w=pow(abs(vRestN),vec3(4.)); w/=w.x+w.y+w.z+1e-4; vec3 q=P*3.2; vec3 t=(texture2D(tPeau,q.zy).rgb*w.x+texture2D(tPeau,q.xz+.37).rgb*w.y+texture2D(tPeau,q.xy+.71).rgb*w.z)*2.5; return mix(vec3(dot(t,vec3(.33))),t,.45); }`,
      fColor: /* glsl */`{ vec3 P=vRest; float mid=floor(vMat.x*255./32.+.5); if(mid!=0.) discard; vec3 q=P-normalize(vEx.xyz+1e-4)*vH*uFur.x/uExt*.6; vec4 h=texture(uN3,q*uFur.y*.125); float clump=texture(uN3,P*uFur.y*.03).r; float thr=vH*(.62+.5*clump); if(1.-h.g*1.05<thr) discard; float dst=length(vViewPosition); vec3 base=pow(clamp(vCol.rgb,0.,1.),vec3(2.2)); vec4 nA=texture(uN3,P*2.3); base*=(.7+.6*nA.r)*mix(vec3(1.),meche(q),.8); vec3 gAlb=base; float ao=vCol.a, rgh=.8, det=vMat.z, gH=0., gTr=0.; vec2 gHd=vec2(0.); ${spec_glsl(this.spec)} base*=mix(.30,1.18,vH)*(.8+.4*h.a); base*=mix(.5,1.,ao); base=mix(base,uTint,uFx.w); diffuseColor.rgb=base; }`,
      fEmis: `{ float fr=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.); vec3 Ld=normalize((viewMatrix*vec4(uSunDir,0.)).xyz); totalEmissiveRadiance+=diffuseColor.rgb*uSunCol*sunMod(vWPos)*vH*fr*(.25+pow(saturate(dot(normalize(vViewPosition),-Ld)),3.)*1.2)*.35; { float r0=clamp(uFx.x,0.,1.), bout=smoothstep(.35,1.,vH); totalEmissiveRadiance+=(vec3(1.,.25,.12)*uFx.x*(.06+.5*fr)+uTint*uFx.y*(1.-r0)*(fr*1.5+.05))*bout; } }`,
      fLight: `reflectedLight.indirectDiffuse*=mix(.45,1.,vH)*vCol.a; reflectedLight.directDiffuse*=mix(.55,1.,vH); reflectedLight.directSpecular*=vH*.6; reflectedLight.indirectSpecular*=vH*.4;` });
    m.furU = uFur; this.furMat = m; const s = this.fur = new THREE.SkinnedMesh(g, m); s.receiveShadow = true; s.castShadow = false; s.frustumCulled = false; s.layers.set(1); /* pas de poils dans les reflets */ s.bind(this.skel, new THREE.Matrix4()); this.obj.add(s); }
  /** loin de l'œil : moins de couches de poils et pas d'ombre portée (q = 1 près, 2 moyen, 3 loin) */
  detail(q) { if (this._q === q) return; this._q = q; const f = this.fur; if (f) { const n0 = f.n0 ??= f.geometry.instanceCount, n = q > 1 ? Math.min(n0, Math.max(2, Math.round(n0 / (q > 2 ? 3 : 1.7)))) : n0; f.geometry.instanceCount = n; this.furMat.furU.value.z = n; } const o = this.ombre0 ??= this.mesh.castShadow; this.mesh.castShadow = o && q < 3; }
  /** s = {vel:Vector3 monde, yawRate, mode:'ground'|'swim'|'air', ground:(x,z)=>y, look:Vector3?, effort:0..1, vy} */
  update(dt, s = {}) { this.t += dt; animate(this, dt, s); }
  /** Lance une action : 'bite','roar','hit','eat','die','throw','jump',… (dur en s) */
  act(name, dur = .5, data) { this.acts = this.acts.filter(a => a.name !== name); const a = { name, t: 0, dur, data }; this.acts.push(a); return a; }
  /** 0..1 progression d'une action, -1 si absente */
  actT(name) { const a = this.acts.find(a => a.name === name); return a ? clamp(a.t / a.dur) : -1; }
  /** position monde d'un os */
  at(bone, out = new THREE.Vector3()) { const b = this.B[bone]; return b ? b.getWorldPosition(out) : out.copy(this.obj.position); }
  dispose() { this.obj.removeFromParent(); this.mat.dispose(); this.furMat?.dispose(); if (this.furG) this.furG.userData.mort = true; this.skel.dispose(); }
}
const spec_glsl = s => s.glsl || '';
