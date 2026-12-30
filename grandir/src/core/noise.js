// Bruits CPU + textures de bruit partagées par tous les matériaux.
import * as THREE from '../../vendor/three.module.js';

export function rng(seed = 1) { // mulberry32
  let a = seed >>> 0;
  const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.range = (a, b) => a + (b - a) * f(); f.pick = arr => arr[Math.floor(f() * arr.length)]; f.sign = () => f() < .5 ? -1 : 1;
  return f;
}
const P = new Uint8Array(512); { const r = rng(1234); const p = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
const g2 = (h, x, y) => { switch (h & 7) { case 0: return x + y; case 1: return x - y; case 2: return -x + y; case 3: return -x - y; case 4: return 1.414 * x; case 5: return -1.414 * x; case 6: return 1.414 * y; default: return -1.414 * y; } };
/** Perlin 2D ~[-1,1] ; period (entier, optionnel) = bruit périodique */
export function noise2(x, y, per = 256) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = fade(xf), v = fade(yf);
  const m = n => ((n % per) + per) % per & 255;
  const X = m(xi), X1 = m(xi + 1), Y = m(yi), Y1 = m(yi + 1);
  const a = g2(P[P[X] + Y], xf, yf), b = g2(P[P[X1] + Y], xf - 1, yf), c = g2(P[P[X] + Y1], xf, yf - 1), d = g2(P[P[X1] + Y1], xf - 1, yf - 1);
  return (a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v) * .8;
}
export function fbm2(x, y, oct = 5, lac = 2, gain = .5) { let s = 0, a = .5, n = 0; for (let i = 0; i < oct; i++) { s += a * noise2(x, y); n += a; x = x * lac + 17.3; y = y * lac + 9.1; a *= gain; } return s / n; }
/** crêtes montagneuses [0,1] */
export function ridge2(x, y, oct = 5) { let s = 0, a = .5, n = 0, w = 1; for (let i = 0; i < oct; i++) { let v = 1 - Math.abs(noise2(x, y)); v *= v; s += a * v * w; w = Math.min(1, v * 1.6); n += a; x = x * 2.03 + 31.7; y = y * 2.03 + 11.3; a *= .5; } return s / n; }
export function noise3(x, y, z, per = 256) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi, u = fade(xf), v = fade(yf), w = fade(zf);
  const m = n => ((n % per) + per) % per & 255;
  const g = (ix, iy, iz, dx, dy, dz) => { const h = P[P[P[m(ix)] + m(iy)] + m(iz)] & 15, a = h < 8 ? dx : dy, b = h < 4 ? dy : (h === 12 || h === 14 ? dx : dz); return ((h & 1) ? -a : a) + ((h & 2) ? -b : b); };
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(g(xi, yi, zi, xf, yf, zf), g(xi + 1, yi, zi, xf - 1, yf, zf), u), L(g(xi, yi + 1, zi, xf, yf - 1, zf), g(xi + 1, yi + 1, zi, xf - 1, yf - 1, zf), u), v),
    L(L(g(xi, yi, zi + 1, xf, yf, zf - 1), g(xi + 1, yi, zi + 1, xf - 1, yf, zf - 1), u), L(g(xi, yi + 1, zi + 1, xf, yf - 1, zf - 1), g(xi + 1, yi + 1, zi + 1, xf - 1, yf - 1, zf - 1), u), v), w);
}
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** lissage exponentiel indépendant du framerate */
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };

/** N3 : 64³ RGBA — R perlin fbm, G worley F1, B worley F2-F1, A bruit fin.  N2 : 512² RGBA — R fbm, G F2-F1 (caustiques), B F1, A bruit blanc */
export function makeNoiseTextures() {
  const N = 64, C = 8, d3 = new Uint8Array(N * N * N * 4), r = rng(7), pts = new Float32Array(C * C * C * 3);
  for (let i = 0; i < pts.length; i++) pts[i] = r();
  let o = 0;
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const px = x / N * C, py = y / N * C, pz = z / N * C, ix = px | 0, iy = py | 0, iz = pz | 0; let f1 = 9, f2 = 9;
    for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const c = (((iz + k + C) % C) * C + (iy + j + C) % C) * C + (ix + i + C) % C, dx = ix + i + pts[c * 3] - px, dy = iy + j + pts[c * 3 + 1] - py, dz = iz + k + pts[c * 3 + 2] - pz, d = dx * dx + dy * dy + dz * dz;
      if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
    }
    f1 = Math.sqrt(f1); f2 = Math.sqrt(f2);
    const q = noise3(x / 16, y / 16, z / 16, 4) * .55 + noise3(x / 8, y / 8, z / 8, 8) * .3 + noise3(x / 4, y / 4, z / 4, 16) * .15;
    d3[o++] = clamp(.5 + q * .75) * 255; d3[o++] = clamp(f1) * 255; d3[o++] = clamp((f2 - f1) * 1.4) * 255; d3[o++] = clamp(.5 + noise3(x / 2, y / 2, z / 2, 32) * .7) * 255;
  }
  const n3 = new THREE.Data3DTexture(d3, N, N, N); n3.format = THREE.RGBAFormat; n3.type = THREE.UnsignedByteType; n3.wrapS = n3.wrapT = n3.wrapR = THREE.RepeatWrapping; n3.minFilter = THREE.LinearMipmapLinearFilter; n3.magFilter = THREE.LinearFilter; n3.generateMipmaps = true; n3.needsUpdate = true;
  const M = 512, K = 14, d2 = new Uint8Array(M * M * 4), p2 = new Float32Array(K * K * 2); for (let i = 0; i < p2.length; i++) p2[i] = r();
  o = 0;
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
    const wx = noise2(x / 64, y / 64, 8) * .35, wy = noise2(x / 64 + 3.3, y / 64 + 5.1, 8) * .35;
    const px = x / M * K + wx, py = y / M * K + wy, ix = Math.floor(px), iy = Math.floor(py); let f1 = 9, f2 = 9;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = ((iy + j + K) % K) * K + (ix + i + K) % K, dx = ix + i + p2[c * 2] - px, dy = iy + j + p2[c * 2 + 1] - py, d = dx * dx + dy * dy; if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
    f1 = Math.sqrt(f1); f2 = Math.sqrt(f2);
    let q = 0, a = .5; for (let k = 0; k < 6; k++) { const s = 4 << k; q += a * noise2(x / M * s, y / M * s, s); a *= .5; }
    d2[o++] = clamp(.5 + q * .8) * 255; d2[o++] = clamp(f2 - f1) * 255; d2[o++] = clamp(f1) * 255; d2[o++] = r() * 255;
  }
  const n2 = new THREE.DataTexture(d2, M, M, THREE.RGBAFormat); n2.wrapS = n2.wrapT = THREE.RepeatWrapping; n2.minFilter = THREE.LinearMipmapLinearFilter; n2.magFilter = THREE.LinearFilter; n2.generateMipmaps = true; n2.anisotropy = 4; n2.needsUpdate = true;
  return { n3, n2 };
}
