// Lutherie : tous les timbres sont calculés ici, une fois, dans des AudioBuffer (ensuite : lecture transposée = 2 nœuds par note).
export const TAU = Math.PI * 2, mtof = m => 440 * 2 ** ((m - 69) / 12), clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const SR = 24000; let gr = 7; const R = () => (gr = (gr * 16807) % 2147483647) / 2147483647, R2 = () => R() * 2 - 1;
const buf = (ctx, chans, sr) => { const b = ctx.createBuffer(chans.length, chans[0].length, sr); chans.forEach((c, i) => b.copyToChannel(c, i)); return b; };
const norme = (chans, but, crete = .95) => { let s = 0, m = 0, n = 0; for (const c of chans) for (let i = 0; i < c.length; i += 3) { const v = c[i]; s += v * v; n++; } for (const c of chans) for (let i = 0; i < c.length; i++) { const v = Math.abs(c[i]); if (v > m) m = v; } const g = Math.min(but / Math.sqrt(s / n + 1e-12), crete / (m + 1e-9)); for (const c of chans) for (let i = 0; i < c.length; i++) c[i] *= g; return chans; };
const crete = (chans, but) => { let m = 0; for (const c of chans) for (let i = 0; i < c.length; i++) { const v = Math.abs(c[i]); if (v > m) m = v; } const g = but / (m + 1e-9); for (const c of chans) for (let i = 0; i < c.length; i++) c[i] *= g; return chans; };
/** courbe [[t,v],…] lissée */
export const courbe = (P, t) => { if (t <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (t < P[i][0]) { const k = (t - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k * k * (3 - 2 * k); } return P[P.length - 1][1]; };

// ————— transformée de Fourier inverse (PADsynth : spectres étalés → nappes d'ensemble, bouclables sans couture)
const TW = {}; function ifft(re, im) {
  const n = re.length, L = Math.log2(n) | 0, tw = TW[n] ??= (() => { const c = new Float32Array(n / 2), s = new Float32Array(n / 2); for (let i = 0; i < n / 2; i++) { c[i] = Math.cos(TAU * i / n); s[i] = Math.sin(TAU * i / n); } return [c, s]; })(), [C, S] = tw;
  for (let i = 0, j = 0; i < n; i++) { if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } let m = n >> 1; while (m >= 1 && j & m) { j ^= m; m >>= 1; } j |= m; }
  for (let s = 1; s <= L; s++) { const m = 1 << s, h = m >> 1, st = n >> s; for (let k = 0; k < h; k++) { const c = C[k * st], d = S[k * st]; for (let i = k; i < n; i += m) { const j = i + h, xr = re[j] * c - im[j] * d, xi = re[j] * d + im[j] * c; re[j] = re[i] - xr; im[j] = im[i] - xi; re[i] += xr; im[i] += xi; } } }
}
/** nappe stéréo bouclable : amp(h,f) = force de l'harmonique, bw = largeur en cents */
export function nappe(ctx, f0, amp, bw = 30, bs = 1, n = f0 > 230 ? 1 << 16 : 1 << 17) {
  const re = new Float32Array(n), im = new Float32Array(n), mag = new Float32Array(n / 2);
  for (let h = 1; h * f0 < SR * .45; h++) { const f = h * f0, a = amp(h, f); if (a < 2e-4) continue; const w = Math.max(1.2, (2 ** (bw / 1200) - 1) * f0 * h ** bs / SR * n), c = f / SR * n, d = Math.ceil(w * 2.6); for (let k = Math.max(1, Math.round(c - d)); k <= c + d && k < n / 2; k++) { const x = (k - c) / w; mag[k] += a * Math.exp(-x * x) / Math.sqrt(w); } }
  for (let k = 1; k < n / 2; k++) { const m = mag[k]; if (m < 1e-7) continue; const a = R() * TAU, b = R() * TAU, lr = m * Math.cos(a), li = m * Math.sin(a), rr = m * Math.cos(b), ri = m * Math.sin(b); re[k] = lr - ri; im[k] = li + rr; re[n - k] = lr + ri; im[n - k] = rr - li; }
  ifft(re, im); const b = buf(ctx, norme([re, im], .16, .8), SR); b.boucle = true; return b;
}
/** percussions accordées, piano, cloches : partiels [rapport, force, T60, désaccord] */
export function additif(ctx, f0, P, dur, att = .003, choc = null, sr = SR) {
  const n = dur * sr | 0, out = [new Float32Array(n), new Float32Array(n)];
  for (const [r, a, t60, det = .0004] of P) { const f = f0 * r; if (f > sr * .44) continue; for (let c = 0; c < 2; c++) for (let v = 0; v < (det > .0003 ? 2 : 1); v++) { const w = TAU * f * (1 + det * (v ? 1 : -1) * (c ? 1.25 : 1)) / sr, k = Math.exp(-6.9 / (t60 * (v ? .72 : 1) * sr)), cr = Math.cos(w) * k, ci = Math.sin(w) * k, ph = R() * .9 + c * .35, o = out[c]; let x = a * Math.cos(ph), y = a * Math.sin(ph); const N = Math.min(n, t60 * 1.5 * sr | 0); for (let i = 0; i < N; i++) { o[i] += y; const q = x * cr - y * ci; y = x * ci + y * cr; x = q; } } }
  if (choc) { const [g, d, lp] = choc, k = 1 - Math.exp(-TAU * lp / sr); let a = 0, b = 0; const N = Math.min(n, d * 6 * sr | 0); for (let i = 0; i < N; i++) { a += (R2() - a) * k; b += (a - b) * k; const v = b * g * Math.exp(-i / (d * sr)) * 6; out[0][i] += v; out[1][i] += v * .9; } }
  const A = Math.max(8, att * sr | 0), F = sr * .08 | 0; for (const o of out) { for (let i = 0; i < A; i++) { const k = i / A; o[i] *= k * k * (3 - 2 * k); } for (let i = 0; i < F; i++) o[n - 1 - i] *= i / F; }
  return buf(ctx, crete(out, .7), sr);
}
/** instrument à vent : harmoniques + souffle + vibrato qui arrive tard */
export function vent(ctx, f0, H, { vib = .006, hz = 5, air = .1, dur = 5, mord = 0 } = {}, sr = 32000) {
  const n = dur * sr | 0, o = new Float32Array(n); let ph = 0, a = 0, b = 0, dv = 0; const w = 2 * Math.sin(Math.PI * Math.min(f0 * 2, sr * .2) / sr), q = .35, k0 = TAU / sr;
  for (let i = 0; i < n; i++) { const t = i / sr; dv += (R2() - dv) * .0006; const v = vib * clamp((t - .35) / .9) * Math.sin(TAU * hz * t + dv * 8) + dv * .012 - mord * Math.exp(-t * 16); ph += k0 * f0 * (1 + v); let s = 0; for (let h = 0; h < H.length; h++) s += H[h] * Math.sin(ph * (h + 1)); const x = R2() - a * q - b; a += w * (R2() * .8 - q * a - b); b += w * a; o[i] = s * (1 + .10 * Math.sin(TAU * hz * t + 1) * clamp((t - .4) / 1)) + a * air * (1 + 2.5 * Math.exp(-t * 9)) + x * 0; }
  const F = sr * .1 | 0; for (let i = 0; i < F; i++) { o[n - 1 - i] *= i / F; } for (let i = 0; i < 200; i++) o[i] *= i / 200; return buf(ctx, crete([o], .6), sr);
}
/** corde pincée (Karplus-Strong) */
export function pincee(ctx, f0, dur = 2.4, clair = .5, ten = .996, sr = 32000) {
  const n = dur * sr | 0, out = [0, 1].map(c => { const o = new Float32Array(n), N = sr / f0 * (1 + c * .0006) - .5, L = Math.floor(N), fr = N - L, d = new Float32Array(L + 2); let lp = 0; for (let i = 0; i < d.length; i++) { lp += (R2() - lp) * clair; d[i] = lp; } let p = 0, y1 = 0; const M = d.length; for (let i = 0; i < n; i++) { const a = d[p], b = d[(p + 1) % M], s = a * (1 - fr) + b * fr, y = (s + y1) * .5 * ten; y1 = s; o[i] = a; d[p] = y; p = (p + 1) % M; } for (let i = 0; i < 900; i++) o[n - 1 - i] *= i / 900; return o; });
  return buf(ctx, crete(out, .6), sr);
}
/** peaux et bois : f avec chute de hauteur + bruit filtré */
export function peau(ctx, { f = 60, chute = .5, tc = .05, dec = .5, bruit = .3, bd = .05, lp = 900, hp = 0, m2 = .3, dur = 1.4 }, sr = 32000) {
  const n = dur * sr | 0, o = new Float32Array(n), k = 1 - Math.exp(-TAU * lp / sr), kh = 1 - Math.exp(-TAU * hp / sr); let p = 0, a = 0, b = 0, h = 0;
  for (let i = 0; i < n; i++) { const t = i / sr; p += TAU * f * (1 + chute * Math.exp(-t / tc)) / sr; a += (R2() - a) * k; b += (a - b) * k; h += (b - h) * kh; const nz = (hp ? b - h : b) * bruit * 5 * Math.exp(-t / bd); o[i] = (Math.sin(p) * Math.exp(-t / dec * 2.3) + m2 * Math.sin(p * 1.59 + .4) * Math.exp(-t / dec * 5) + nz) * Math.min(1, i / (sr * .002)) * Math.min(1, (n - i) / (sr * .03)); }
  return buf(ctx, crete([o], .85), sr);
}
/** bruits bouclables : blanc, rose, brun */
export function bruit(ctx, type, dur = 5) {
  const sr = 32000, n = dur * sr | 0, X = sr * .3 | 0, mk = () => { const o = new Float32Array(n + X); let a = 0, b = 0, c = 0, br = 0; for (let i = 0; i < n + X; i++) { const w = R2(); if (type === 'blanc') o[i] = w; else if (type === 'rose') { a = .99765 * a + w * .099046; b = .963 * b + w * .2965164; c = .57 * c + w * 1.0526913; o[i] = a + b + c + w * .1848; } else { br = br * .991 + w * .06; o[i] = br; } } for (let i = 0; i < X; i++) { const k = i / X; o[i] = o[i] * Math.sqrt(k) + o[n + i] * Math.sqrt(1 - k); } return o.slice(0, n); };
  const b = buf(ctx, norme([mk(), mk()], .2, 1), sr); b.boucle = true; return b;
}
/** grains semés au hasard : feu, coquilles, récif qui crépite */
export function grains(ctx, { dur = 6, n = 60, f = [1500, 5000], d = [.001, .006], q = .9, g = [.1, 1], boucle = true, env = null, bas = 0 }) {
  const sr = 32000, N = dur * sr | 0, o = [new Float32Array(N), new Float32Array(N)];
  for (let j = 0; j < n; j++) { const at = env ? (R() ** env) * dur * .9 : R() * dur, F = f[0] * (f[1] / f[0]) ** R(), D = d[0] * (d[1] / d[0]) ** R(), G = g[0] + (g[1] - g[0]) * R() ** 3, pan = .15 + .7 * R(), w = TAU * F / sr, L = D * 7 * sr | 0, i0 = at * sr | 0, ph = R() * 6; for (let i = 0; i < L; i++) { const e = Math.exp(-i / (D * sr)) * Math.min(1, i / 12), v = G * e * (q * Math.sin(w * i + ph) + (1 - q) * R2()), k = (i0 + i) % N; if (!boucle && i0 + i >= N) break; o[0][k] += v * (1 - pan); o[1][k] += v * pan; } if (bas) for (let i = 0; i < sr * .05; i++) { const k = (i0 + i) % N; o[0][k] += G * bas * Math.sin(TAU * 90 * i / sr) * Math.exp(-i / (sr * .012)); } }
  const b = buf(ctx, crete(o, .7), sr); b.boucle = boucle; return b;
}
/** insectes : stridulation tenue, en boucle de 4 s */
export function insectes(ctx, V) {
  const sr = 32000, N = 4 * sr, o = [new Float32Array(N), new Float32Array(N)];
  for (const { f, tr, ch, g, pan = .5, du = .5 } of V) { const F = Math.round(f * 4) / 4, T = Math.round(tr * 4) / 4, C = Math.round(ch * 4) / 4, p0 = R(); for (let i = 0; i < N; i++) { const t = i / sr, c = (t * C + p0) % 1, e = C ? (c < du ? Math.sin(Math.PI * c / du) ** .6 : 0) : .75 + .25 * Math.sin(TAU * t * .5); if (!e) continue; const a = .5 + .5 * Math.sin(TAU * T * t), v = g * e * a * a * (Math.sin(TAU * F * t) + .3 * Math.sin(TAU * F * 2 * t)); o[0][i] += v * (1 - pan); o[1][i] += v * pan; } }
  const b = buf(ctx, norme(o, .12, .7), sr); b.boucle = true; return b;
}
/** gosier : impulsions glottiques irrégulières + souffle turbulent → formants → saturation. C'est ce qui rend un cri « charnel ». */
export function gosier(ctx, { dur = 2, f = [[0, 80]], env = [[0, 0], [.1, 1], [2, 0]], jit = .04, sous = .4, formants = [[400, 4, 1], [900, 5, .6]], bouche = [[0, 1]], air = .4, drive = 2, voix2 = 0, r2 = 2.7, graves = 0, lp = 6000, oq = .55, rale = 0, vib = 0, vhz = 6 }, sr = 32000) {
  const n = dur * sr | 0, src = new Float32Array(n), o = new Float32Array(n);
  const V = (ratio, g) => { let p = 0, amp = 1, per = 1, k = 0; for (let i = 0; i < n; i++) { const t = i / sr; if (!(i & 15)) k = courbe(f, t) * ratio * (1 + vib * Math.sin(TAU * vhz * t)); p += k * per / sr; if (p >= 1) { p -= 1; const pair = amp < 0; amp = (1 - R() * .35) * (pair ? 1 : 1 - sous) * (pair ? 1 : -1); per = 1 + R2() * jit; } const a = Math.abs(amp), x = p < oq ? Math.sin(Math.PI * p / oq) ** 2 * (1 - p / oq * .3) : -.12; src[i] += g * a * (x + air * R2() * (.35 + .65 * Math.max(0, x))); } };
  V(1, 1); if (voix2) V(r2, voix2); let dc = 0; for (let i = 0; i < n; i++) { dc += (src[i] - dc) * .003; src[i] -= dc; }
  for (const [F, Q, G] of formants) { let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0 = 0, a1 = 0, a2 = 0; for (let i = 0; i < n; i++) { if (!(i & 63)) { const w = TAU * Math.min(sr * .45, F * courbe(bouche, i / sr)) / sr, al = Math.sin(w) / (2 * Q), a0 = 1 + al; b0 = al / a0; a1 = -2 * Math.cos(w) / a0; a2 = (1 - al) / a0; } const x = src[i], y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; o[i] += y * G; } }
  let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(o[i])); const kl = 1 - Math.exp(-TAU * lp / sr); let l = 0, ps = 0, hb = 0; const kh = 1 - Math.exp(-TAU * (graves > .3 ? 26 : 110) / sr); for (let i = 0; i < n; i++) { const t = i / sr, e = courbe(env, t) * (1 - rale * (.5 + .5 * Math.sin(TAU * 24 * t + 3 * Math.sin(TAU * 3.1 * t)))); if (!(i & 15)) ps += TAU * courbe(f, t) * .5 * 16 / sr; const s = graves * Math.sin(ps + (i & 15) * TAU * courbe(f, t) * .5 / sr); l += (Math.tanh((o[i] / m * drive + s) * e) - l) * kl; hb += (l - hb) * kh; o[i] = (l - hb) * Math.min(1, (n - i) / (sr * .04)); }
  return buf(ctx, crete([o], .85), sr);
}
/** réponse d'une salle immense et douce */
export function salle(ctx, dur = 3.2) { const sr = ctx.sampleRate, n = dur * sr | 0, ch = [0, 1].map(() => { const o = new Float32Array(n); let a = 0, b = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = 1 - Math.exp(-TAU * (7200 * Math.exp(-t * 1.35) + 350) / sr); a += (R2() - a) * k; b += (a - b) * k; o[i] = b * Math.exp(-t * 6.9 / dur * 1.05) * Math.min(1, t / .018) * (1 + .4 * Math.exp(-t * 14)); } return o; }); return buf(ctx, ch, sr); }

// ————— les instruments : note de référence la plus proche, calculée à la demande
const corps = (f, F) => { let s = .12; for (const [c, w, g] of F) { const x = (f - c) / w; s += g * Math.exp(-x * x); } return s; };
const INST = {
  cordes: { pas: 5, fab: (c, f) => nappe(c, f, (h, F) => h ** -1.15 / (1 + (F / 2300) ** 2.2) * corps(F, [[300, 160, .7], [600, 260, .9], [1300, 500, .7]]), 26, 1) },
  celli: { pas: 5, fab: (c, f) => nappe(c, f, (h, F) => h ** -.95 / (1 + (F / 1500) ** 2.4) * corps(F, [[220, 130, .9], [480, 200, .9], [950, 350, .5]]), 17, .9) },
  chaud: { pas: 6, fab: (c, f) => nappe(c, f, (h, F) => (h === 1 ? 1 : h ** -1.9) / (1 + (F / 1100) ** 2), 38, .8) },
  choeur: { pas: 4, fab: (c, f) => nappe(c, f, (h, F) => h ** -.55 * corps(F, [[390, 130, 1.2], [760, 170, .75], [2650, 330, .10], [3300, 400, .05]]) / (1 + (F / 3600) ** 4), 30, .85) },
  voix: { pas: 4, fab: (c, f) => nappe(c, f, (h, F) => h ** -.45 * corps(F, [[720, 190, 1.2], [1180, 230, .8], [2800, 380, .2], [3500, 400, .08]]) / (1 + (F / 4200) ** 4), 27, .85) },
  verre: { pas: 6, fab: (c, f) => nappe(c, f, (h, F) => [0, 1, .05, .32, .02, .12, 0, .05][h] ?? 0, 14, .7) },
  basse: { pas: 6, fab: (c, f) => nappe(c, f, (h, F) => [0, 1, .55, .28, .13, .06, .03][h] ?? 0, 9, .8) },
  piano: { pas: 5, fab: (c, f) => { const P = [], B = 3e-4 * (f / 260); for (let h = 1; h < 15; h++) P.push([h * Math.sqrt(1 + B * h * h), h ** -1.25 * Math.exp(-h * f / 1500) * (h === 7 ? .3 : 1), clamp(9 * (110 / f) ** .5 / (1 + .32 * h), .3, 9), .00045]); return additif(c, f, P, clamp(6 * (170 / f) ** .3, 2.6, 6), .007, [.09, .018, 700]); } },
  cloche: { pas: 7, fab: (c, f) => additif(c, f, [[1, 1, 4.5, .0007], [2.01, .42, 3, .0009], [2.98, .28, 2, 0], [4.17, .14, 1.2, 0], [5.43, .10, .7, 0], [6.79, .05, .4, 0]], 5, .003, null, 32000) },
  airain: { pas: 12, fab: (c, f) => additif(c, f, [[.5, .55, 9, .0008], [1, .9, 7, .0011], [1.19, .75, 5, .0009], [1.5, .3, 4, 0], [2, .8, 4.2, .0012], [2.52, .28, 2.6, 0], [2.66, .22, 2.2, 0], [3.01, .3, 1.8, 0], [4.1, .2, 1.1, 0], [5.4, .10, .6, 0]], 8, .004, [.05, .01, 3000]) },
  kalimba: { pas: 5, fab: (c, f) => additif(c, f, [[1, 1, 1.9, .0004], [2, .08, .8, 0], [5.4, .13, .22, 0], [8.9, .05, .09, 0]], 2.4, .003, [.10, .006, 1600], 32000) },
  marimba: { pas: 5, fab: (c, f) => additif(c, f, [[1, 1, 1.1, 0], [3.93, .22, .22, 0], [9.6, .07, .07, 0]], 1.6, .002, [.16, .008, 1100], 32000) },
  harpe: { pas: 5, fab: (c, f) => pincee(c, f, 3, .32, .9975) }, pizz: { pas: 5, fab: (c, f) => pincee(c, f, 1.1, .22, .985) },
  flute: { pas: 4, fab: (c, f) => vent(c, f, [1, .26, .10, .03], { vib: .0065, hz: 5.1, air: .55, mord: .03 }) },
  anche: { pas: 4, fab: (c, f) => vent(c, f, [.75, .62, .7, .34, .3, .16, .12, .07, .04].map((a, h) => a / (1 + ((h + 1) * f / 1500) ** 2)), { vib: .009, hz: 4.6, air: .22, mord: .05 }) }
};
const FIXES = {
  taiko: c => peau(c, { f: 52, chute: .75, tc: .045, dec: 1.1, bruit: .35, bd: .035, lp: 700, m2: .35, dur: 1.8 }), cadre: c => peau(c, { f: 88, chute: .3, tc: .03, dec: .55, bruit: .4, bd: .03, lp: 1500, m2: .45, dur: 1.1 }), main: c => peau(c, { f: 190, chute: .25, tc: .02, dec: .22, bruit: .35, bd: .02, lp: 2600, m2: .5, dur: .6 }), shaker: c => peau(c, { f: 20, chute: 0, dec: .001, bruit: 1, bd: .03, lp: 9000, hp: 3500, m2: 0, dur: .25 }), bois: c => peau(c, { f: 640, chute: .06, tc: .01, dec: .10, bruit: .25, bd: .006, lp: 3500, m2: .6, dur: .35 }), coeur: c => peau(c, { f: 46, chute: .55, tc: .03, dec: .34, bruit: .12, bd: .02, lp: 260, m2: .2, dur: .7 }),
  blanc: c => bruit(c, 'blanc'), rose: c => bruit(c, 'rose'), brun: c => bruit(c, 'brun'),
  feu: c => grains(c, { dur: 7, n: 95, f: [900, 5200], d: [.0008, .005], q: .55, bas: .25 }), recif: c => grains(c, { dur: 6, n: 420, f: [2200, 6500], d: [.0006, .002], q: .5, g: [.05, 1] }), feuilles: c => grains(c, { dur: 1.1, n: 90, f: [900, 4200], d: [.002, .010], q: .15, boucle: false, env: 1.4 }),
  coque: c => grains(c, { dur: .5, n: 26, f: [1300, 5200], d: [.002, .014], q: .72, g: [.25, 1], boucle: false, env: 3.2 }), os: c => grains(c, { dur: .4, n: 30, f: [500, 2200], d: [.003, .010], q: .45, g: [.2, 1], boucle: false, env: 2.2 }), gravats: c => grains(c, { dur: 5, n: 170, f: [180, 1500], d: [.006, .03], q: .4, g: [.1, 1], boucle: false, env: 1.5 }),
  grillons: c => insectes(c, [{ f: 4150, tr: 34, ch: 1.5, g: 1, pan: .3, du: .42 }, { f: 4620, tr: 41, ch: 1.25, g: .7, pan: .75, du: .5 }, { f: 3550, tr: 28, ch: .75, g: .5, pan: .55, du: .35 }]), jungle: c => insectes(c, [{ f: 5200, tr: 62, ch: 0, g: .55, pan: .2 }, { f: 3900, tr: 47, ch: .5, g: .8, pan: .8, du: .7 }, { f: 2750, tr: 19, ch: 1, g: .8, pan: .4, du: .3 }, { f: 6100, tr: 80, ch: .25, g: .5, pan: .6, du: .6 }]), marais: c => insectes(c, [{ f: 3100, tr: 23, ch: .5, g: .8, pan: .3, du: .3 }, { f: 4800, tr: 55, ch: .25, g: .5, pan: .75, du: .55 }]),
  // les cris
  trex: c => gosier(c, { dur: 3.7, f: [[0, 52], [.22, 78], [.55, 104], [1.0, 92], [1.5, 98], [2.2, 66], [3.0, 44], [3.7, 32]], env: [[0, 0], [.08, .35], [.20, .30], [.42, 1], [.95, .72], [1.35, .95], [2.0, .55], [2.8, .28], [3.7, 0]], jit: .15, sous: .6, formants: [[210, 2, .75], [430, 3, 1.1], [880, 3.4, 1], [1500, 4, .62], [2600, 4, .30], [3900, 4, .12]], bouche: [[0, .55], [.45, 1.2], [1.0, .95], [1.4, 1.12], [3.4, .55]], air: .95, drive: 2.6, voix2: .42, r2: 2.37, graves: .42, lp: 5200, rale: .5 }),
  felin: c => gosier(c, { dur: 1.9, f: [[0, 95], [.25, 165], [.7, 150], [1.9, 70]], env: [[0, 0], [.07, .8], [.3, 1], [1, .7], [1.9, 0]], jit: .10, sous: .45, formants: [[480, 3, 1], [1050, 4, .8], [2300, 4, .35], [3400, 4, .12]], bouche: [[0, .6], [.3, 1.15], [1.7, .6]], air: .8, drive: 2.8, voix2: .22, r2: 1.52, graves: .35, lp: 6500, rale: .5 }),
  barrit: c => gosier(c, { dur: 2.1, f: [[0, 260], [.12, 430], [.5, 520], [1.1, 470], [1.6, 300], [2.1, 170]], env: [[0, 0], [.06, .7], [.4, 1], [1.2, .85], [2.1, 0]], jit: .035, sous: .22, formants: [[520, 3, 1], [1150, 4, .9], [2100, 5, .5], [3300, 5, .2]], bouche: [[0, .7], [.5, 1.15], [2, .75]], air: .5, drive: 3.2, voix2: .5, r2: .247, graves: .15, lp: 6000, rale: .18 }),
  abysse: c => gosier(c, { dur: 3.4, f: [[0, 48], [.5, 82], [1.3, 66], [2.0, 74], [3.4, 34]], env: [[0, 0], [.30, .9], [1.0, .7], [1.7, 1], [3.4, 0]], jit: .09, sous: .45, formants: [[190, 3, .8], [360, 4, 1], [640, 4, .8], [1150, 5, .35]], bouche: [[0, .7], [.8, 1.25], [1.6, .9], [3.4, .6]], air: .45, drive: 2.2, voix2: .25, r2: 3.4, graves: .4, lp: 1700, rale: .35 }),
  grogne: c => gosier(c, { dur: 1.5, f: [[0, 60], [.4, 88], [1.5, 48]], env: [[0, 0], [.12, 1], [.8, .7], [1.5, 0]], jit: .16, sous: .5, formants: [[340, 4, 1], [780, 4, .6], [1700, 4, .3]], bouche: [[0, .8], [.5, 1.1], [1.5, .8]], air: 1, drive: 2, lp: 3800, rale: .6 }),
  mugit: c => gosier(c, { dur: 2.4, f: [[0, 95], [.5, 128], [1.5, 118], [2.4, 78]], env: [[0, 0], [.25, .9], [1.5, 1], [2.4, 0]], jit: .02, sous: .12, formants: [[260, 4, 1], [560, 5, .7], [1200, 5, .2]], bouche: [[0, .7], [.8, 1.1], [2.4, .7]], air: .25, drive: 1.6, lp: 2200, vib: .01, vhz: 5 }),
  rapace: c => gosier(c, { dur: 1.1, f: [[0, 1300], [.10, 2150], [.5, 1850], [1.1, 1250]], env: [[0, 0], [.04, 1], [.5, .7], [1.1, 0]], jit: .05, sous: .3, formants: [[1900, 3, 1], [3400, 4, .7], [5200, 4, .25]], air: .8, drive: 2, lp: 7000 }),
  singe: c => gosier(c, { dur: .62, f: [[0, 260], [.14, 430], [.35, 480], [.62, 280]], env: [[0, 0], [.06, .8], [.3, 1], [.62, 0]], jit: .02, sous: .08, formants: [[480, 5, 1], [950, 5, .6], [2300, 4, .15]], bouche: [[0, .8], [.3, 1.1], [.6, .8]], air: .35, drive: 1.5, lp: 3500 }),
  siffle: c => gosier(c, { dur: .5, f: [[0, 1500], [.08, 2600], [.25, 2350], [.5, 1700]], env: [[0, 0], [.03, 1], [.25, .8], [.5, 0]], jit: .012, sous: .05, formants: [[2200, 3, 1], [4300, 4, .3]], air: .3, drive: 1.2, lp: 7000 }),
  aboie: c => gosier(c, { dur: .26, f: [[0, 330], [.05, 560], [.26, 260]], env: [[0, 0], [.015, 1], [.10, .8], [.26, 0]], jit: .06, sous: .3, formants: [[650, 3, 1], [1400, 4, .8], [2700, 4, .3]], bouche: [[0, .7], [.07, 1.2], [.26, .7]], air: .7, drive: 2.4, lp: 5500 }),
  loup: c => gosier(c, { dur: 4.2, f: [[0, 260], [.7, 430], [2.6, 455], [3.5, 400], [4.2, 270]], env: [[0, 0], [.5, .8], [2.5, 1], [4.2, 0]], jit: .006, sous: .02, formants: [[450, 3, 1], [900, 4, .35]], air: .12, drive: 1.1, lp: 2200, vib: .008, vhz: 4.4 }),
  oiseauA: c => vent(c, 2600, [1, .1], { vib: .11, hz: 13, air: .05, dur: .55, mord: .3 }), oiseauB: c => vent(c, 3300, [1, .06], { vib: 0, hz: 1, air: .04, dur: .22, mord: -.25 }), colombe: c => vent(c, 430, [1, .12], { vib: .03, hz: 9, air: .15, dur: .8, mord: .15 })
};
export class Banque { // cache des timbres ; calcul dans un worker si possible, sinon sur place
  constructor(ctx, atelier = false) { this.ctx = ctx; this.m = new Map(); this.file = []; this.att = new Set(); this.manques = 0; if (atelier) try { this.w = new Worker(new URL('./fabrique.js', import.meta.url), { type: 'module' }); this.w.onmessage = e => { const { k, d, sr, boucle, err } = e.data; this.att.delete(k); if (err) return console.warn('timbre', k, err); const b = ctx.createBuffer(d.length, d[0].length, sr); d.forEach((c, i) => b.copyToChannel(c, i)); b.boucle = boucle; this._range(k, b); }; this.w.onerror = () => { this.w = null; this.att.clear(); }; } catch { this.w = null; } }
  _range(k, b) { this.m.set(k, b); if (this.m.size > 130) this.m.delete(this.m.keys().next().value); }
  _get(k, f, id) { let b = this.m.get(k); if (b) { this.m.delete(k); this.m.set(k, b); return b; } if (this.w) { this.manques++; this._demande(id); return null; } gr = 7 + ([...k].reduce((a, c) => a * 31 + c.charCodeAt(0) & 0xfffff, 17)); for (let i = 0; i < 5; i++) R(); b = f(); this._range(k, b); return b; }
  cle([i, m]) { return m == null ? i : i + this.ref(i, m); }
  _demande(id) { const k = this.cle(id); if (this.m.has(k) || this.att.has(k)) return; this.att.add(k); this.w.postMessage(id); }
  son(n) { return FIXES[n] ? this._get(n, () => FIXES[n](this.ctx), [n]) : null; }
  ref(inst, midi) { const p = INST[inst].pas; return Math.round((midi - 48) / p) * p + 48; }
  /** → {b: échantillon, k: transposition} ou null s'il n'est pas encore prêt */
  note(inst, midi) { const r = this.ref(inst, midi), b = this._get(inst + r, () => INST[inst].fab(this.ctx, mtof(r)), [inst, midi]); return b && { b, k: 2 ** ((midi - r) / 12) }; }
  /** prépare une liste de timbres [[inst, midi] | [nom]] */
  prevoir(L) { const vu = new Set(); for (const id of L) { const k = this.cle(id); if (vu.has(k) || this.m.has(k)) continue; vu.add(k); this.w ? this._demande(id) : this.file.push(id); } }
  avance(ms = 5) { const t = performance.now(); while (this.file.length && performance.now() - t < ms) { const [i, m] = this.file.shift(); m == null ? this.son(i) : this.note(i, m); } }
  get occupe() { return this.att.size + this.file.length; }
}
