// La partition : UN thème de 8 notes. Deux notes sourdes dans la molécule, une de plus au fil des vies, entier seulement avec l'humain.
import { clamp } from './synth.js';
const M = { ion: [0, 2, 4, 5, 7, 9, 11], lyd: [0, 2, 4, 6, 7, 9, 11], mix: [0, 2, 4, 5, 7, 9, 10], dor: [0, 2, 3, 5, 7, 9, 10], eol: [0, 2, 3, 5, 7, 8, 10], phr: [0, 1, 3, 5, 7, 8, 10] };
/** [temps, degré, durée] sur 4 mesures à 4 temps : ré la… sol fa# la | ré' … si la */
export const THEME = [[0, 0, 2], [2, 4, 3], [5, 3, .5], [5.5, 2, .5], [6, 4, 2], [8, 7, 3], [11, 5, 1], [12, 4, 4]];
const CODA = [[12, 4, 1], [13, 3, 1], [14, 2, 1], [15, 1, 1], [16, 0, 5]]; // la réponse, réservée à la parade
// n = notes du thème connues · lead [instrument, octave, force] · echo = 2e voix · nappe [instrument, force, bas du registre] · arp {i, pas, m, v, o, p} · perc [[peau, temps, force, seuil de croissance]]
export const PART = {
  titre: { bpm: 50, ton: 62, mode: 'dor', n: 2, acc: [0, 3, 0, 6], lead: ['piano', 0, .5], echo: ['cloche', 12, .16], nappe: ['choeur', .34, 50], basse: 0.22, lp: 5000, rev: .5 },
  molecule: { bpm: 46, ton: 38, mode: 'dor', n: 2, acc: [0, 0, 0, 4], quinte: true, lead: ['piano', 0, 1.0], nappe: ['chaud', .34, 45], basse: 0.25, lp: 620, rev: .55 },
  luca: { bpm: 52, ton: 50, mode: 'dor', n: 2, acc: [0, 0, 3, 3], lead: ['piano', 0, .85], echo: ['verre', 12, .30], nappe: ['chaud', .36, 50], basse: 0.22, perc: [['coeur', [0, .6], .30, 0]], lp: 1500, rev: .5 },
  eucaryote: { bpm: 56, ton: 53, mode: 'lyd', n: 3, acc: [0, 1, 0, 1, 5, 1, 4, 0], lead: ['cloche', 12, .42], echo: ['verre', 0, .34], nappe: ['chaud', .32, 53], basse: 0.22, arp: { i: 'harpe', pas: 1, m: [0, 2, 4, 2], v: .13, o: 12, p: .75 }, lp: 3200, rev: .45 },
  pikaia: { vol: 1.12, bpm: 72, ton: 55, mode: 'mix', n: 4, acc: [0, 5, 3, 0, 0, 3, 6, 0], lead: ['kalimba', 12, .50], echo: ['celli', -12, .28], nappe: ['verre', .22, 55], basse: 0.22, arp: { i: 'marimba', pas: .5, m: [0, 2, 4, 6, 4, 2, 1, 2], v: .20, o: 0, p: .8 }, perc: [['bois', [1.5, 3.5], .07, .35]], lp: 4200, rev: .34 },
  eusthenopteron: { bpm: 76, ton: 57, mode: 'dor', n: 4, acc: [0, 4, 3, 0, 6, 3, 4, 0], lead: ['celli', 0, .62], echo: ['harpe', 12, .34], nappe: ['cordes', .24, 52], basse: 0.27, arp: { i: 'harpe', pas: .5, m: [0, 2, 4, 7, 4, 2, 4, 2], v: .19, o: 0, p: .9 }, perc: [['cadre', [0, 2.5], .16, .3]], lp: 4200, rev: .34 },
  tiktaalik: { bpm: 70, ton: 60, mode: 'mix', n: 5, acc: [0, 5, 3, 0, 3, 0, 6, 4], lead: ['flute', 0, .36], echo: ['celli', -12, .34], nappe: ['cordes', .24, 52], basse: 0.24, arp: { i: 'kalimba', pas: .5, m: [0, 4, 2, 7, 4, 2], v: .15, o: 0, p: .75 }, perc: [['main', [0, 1.5, 3], .13, .3], ['shaker', [.5, 1.5, 2.5, 3.5], .05, .5]], lp: 7000, rev: .28 },
  dimetrodon: { bpm: 58, ton: 52, mode: 'phr', n: 5, acc: [0, 0, 5, 0, 1, 0, 6, 0], pedale: true, lead: ['anche', 0, .30], echo: ['celli', -12, .32], nappe: ['celli', .24, 45], basse: 0.27, arp: { i: 'harpe', pas: 1.5, m: [0, 4, 1, 2], v: .15, o: 0, p: .5 }, perc: [['cadre', [0, 1.5, 3], .20, .1], ['shaker', [2, 2.5], .05, .45]], lp: 7500, rev: .32 },
  trex: { vol: 0.86, bpm: 80, ton: 48, mode: 'eol', n: 5, acc: [0, 2, 5, 4, 0, 6, 5, 4], lead: ['celli', 0, .75], echo: ['choeur', 12, .34], octave: -12, nappe: ['celli', .27, 43], basse: 0.31, arp: { i: 'pizz', pas: .5, m: [0, 0, 4, 0, 2, 0, 4, 2], v: .26, o: 0, p: 1 }, perc: [['taiko', [0, 1.5, 3], .40, 0], ['cadre', [2, 3.5], .17, .25], ['taiko', [2.5], .22, .6]], lp: 6500, rev: .30 },
  // le dernier soir : des cordes pincées qui volettent, un pouls dessous (le sien, énorme), presque pas de nappe : l'aile doit s'entendre
  moustique: { vol: 1.35, bpm: 100, ton: 50, mode: 'dor', n: 5, acc: [0, 0, 6, 0, 3, 0, 4, 0], pedale: true, lead: ['pizz', 12, .62], echo: ['kalimba', 24, .15], nappe: ['verre', .13, 50], basse: 0.20, arp: { i: 'pizz', pas: .5, m: [0, 4, 2, 7, 4, 2, 6, 4], v: .22, o: 12, p: .72 }, perc: [['coeur', [0, .5], .26, 0], ['shaker', [1.5, 3.5], .045, .2], ['bois', [2.5], .05, .5]], lp: 7000, rev: .30 },
  purgatorius: { vol: 1.3, bpm: 54, ton: 57, mode: 'eol', n: 6, acc: [0, 5, 3, 4, 0, 2, 5, 4], lead: ['piano', 12, .62], nappe: ['verre', .16, 52], basse: 0.12, arp: { i: 'piano', pas: 1, m: [0, 4, 7, 4], v: .17, o: -12, p: .55 }, lp: 5200, rev: .50 },
  loutre: { vol: 1.35, bpm: 112, ton: 55, mode: 'mix', n: 6, acc: [0, 5, 3, 0, 3, 0, 6, 4], lead: ['kalimba', 12, .50], echo: ['flute', 12, .20], nappe: ['cordes', .16, 55], basse: 0.22, arp: { i: 'pizz', pas: .5, m: [0, 2, 4, 2, 6, 4, 2, 4], v: .30, o: 12, p: .85 }, perc: [['main', [0, 1.5, 2, 3.5], .20, 0], ['shaker', [0, .5, 1, 1.5, 2, 2.5, 3, 3.5], .06, .1], ['bois', [1, 3], .09, .3]], lp: 10000, rev: .22 },
  ekembo: { vol: 1.35, bpm: 104, ton: 55, mode: 'mix', n: 6, acc: [0, 5, 3, 0, 3, 0, 6, 4], lead: ['kalimba', 12, .50], echo: ['flute', 12, .20], nappe: ['cordes', .16, 55], basse: 0.22, arp: { i: 'pizz', pas: .5, m: [0, 2, 4, 2, 6, 4, 2, 4], v: .30, o: 12, p: .85 }, perc: [['main', [0, 1.5, 2, 3.5], .20, 0], ['shaker', [0, .5, 1, 1.5, 2, 2.5, 3, 3.5], .06, .1], ['bois', [1, 3], .09, .3]], lp: 10000, rev: .22 },
  toumai: { vol: 1.2, bpm: 92, ton: 62, mode: 'mix', n: 7, acc: [0, 5, 3, 4, 3, 0, 6, 0], lead: ['flute', 0, .38], echo: ['voix', -12, .26], nappe: ['cordes', .18, 50], basse: 0.25, arp: { i: 'marimba', pas: .5, m: [0, 4, 2, 4, 7, 4, 2, 1], v: .27, o: -12, p: .9 }, perc: [['main', [0, .75, 1.5, 2, 3, 3.5], .24, 0], ['cadre', [0, 2.5], .24, .15], ['shaker', [.5, 1.5, 2.5, 3.5], .07, .3]], lp: 11000, rev: .24 },
  sapiens: { bpm: 70, ton: 62, mode: 'dor', n: 8, acc: [0, 4, 3, 0, 6, 3, 4, 0], lead: ['flute', 12, .36], echo: ['voix', 0, .36], nappe: ['choeur', .28, 50], basse: 0.27, arp: { i: 'harpe', pas: .5, m: [0, 4, 7, 4, 2, 4], v: .15, o: -12, p: .7 }, perc: [['cadre', [0, 1.5, 2], .32, 0], ['taiko', [0], .24, .3], ['shaker', [1, 3], .06, .3]], lp: 11000, rev: .40 },
  toi: { bpm: 74, ton: 62, mode: 'ion', n: 8, acc: [0, 5, 3, 0, 5, 3, 1, 4], lead: ['piano', 0, .85], echo: ['cordes', 12, .24], nappe: ['cordes', .24, 50], basse: 0.24, arp: { i: 'piano', pas: .5, m: [0, 2, 4, 7, 4, 2, 4, 2], v: .20, o: -12, p: .95 }, perc: [['cadre', [0, 2.5], .10, .4]], lp: 14000, rev: .32 },
  fin: { bpm: 66, ton: 62, mode: 'ion', n: 8, acc: [0, 5, 3, 0, 5, 3, 1, 4, 0, 5, 3, 4, 0, 0, 3, 0], lead: ['piano', 0, .80], echo: ['voix', 0, .34], nappe: ['cordes', .26, 50], basse: 0.27, arp: { i: 'harpe', pas: .5, m: [0, 4, 7, 9, 7, 4, 2, 4], v: .17, o: 0, p: .95 }, perc: [['taiko', [0], .22, 0], ['cadre', [0, 2, 3.5], .16, 0]], lp: 15000, rev: .46, tutti: true },
  evolution: { vol: 1.2, bpm: 60, ton: 62, mode: 'lyd', n: 2, acc: [0, 1, 0, 5], lead: ['cloche', 12, .22], nappe: ['verre', .24, 57], echo: ['choeur', 0, .26], basse: 0.18, arp: { i: 'cloche', pas: .5, m: [0, 2, 4, 6, 7, 9, 11, 9], v: .08, o: 12, p: .6 }, lp: 9000, rev: .62 }
};
export const ORDRE = ['molecule', 'luca', 'eucaryote', 'pikaia', 'eusthenopteron', 'tiktaalik', 'dimetrodon', 'trex', 'moustique', 'ekembo', 'toumai', 'sapiens', 'toi'];

export class Musique {
  constructor(eng, id, t0, sortie) { const P = this.P = PART[id] || PART.titre; Object.assign(this, { eng, id, o: sortie, t: t0 + .15, n: 0, q: 60 / P.bpm, ev: [], h: 0 }); }
  /** degré (0 = tonique) → midi */
  deg(d, o = 0) { const g = M[this.P.mode], k = Math.floor(d / 7); return this.P.ton + g[d - 7 * k] + 12 * k + o; }
  accord(n) { const P = this.P, r = P.acc[n % P.acc.length], bas = P.nappe[2], pl = (d, b) => { let m = this.deg(d) % 12; while (m < b) m += 12; return m; }; if (P.quinte) return { r, notes: [pl(r, bas), pl(r + 4, bas), pl(r, bas + 12)] }; const neuf = this.deg(r + 8) - this.deg(r) === 13 ? 6 : 8; return { r, notes: [...[0, 2, 4].map(k => pl(r + k, bas)).sort((x, y) => x - y), pl(r + neuf, bas + 12)] }; }
  basseDe(r) { const P = this.P; let m = this.deg(P.pedale ? 0 : r) % 12 + 24; while (m < 33) m += 12; return m; }
  /** timbres dont cette vie aura besoin */
  static besoins(id) { const P = PART[id]; if (!P) return []; const S = new Musique(null, id, 0, null), L = []; for (let i = 0; i < P.acc.length; i++) { const a = S.accord(i); for (const m of a.notes) L.push([P.nappe[0], m]); L.push(['basse', S.basseDe(a.r)]); if (P.arp) for (const d of P.arp.m) L.push([P.arp.i, S.deg(a.r + d, P.arp.o - (P.ton + P.arp.o > 58 ? 12 : 0))]); } for (let i = 0; i < P.n; i++) { L.push([P.lead[0], S.deg(THEME[i][1], P.lead[1])]); if (P.octave) L.push([P.lead[0], S.deg(THEME[i][1], P.lead[1] + P.octave)]); if (P.echo) L.push([P.echo[0], S.deg(THEME[i][1], P.echo[1])]); } for (const p of P.perc || []) L.push([p[0]]); if (P.tutti) for (const c of CODA) L.push(['cordes', S.deg(c[1], 12)], ['piano', S.deg(c[1])]); L.push(['taiko'], ['celli', 38]); return L; }
  jusqua(T) { let g = 0; while (g++ < 400) { if (!this.ev.length) { this.mesure(this.n++, this.t); this.t += 4 * this.q; } if (this.ev[0][0] > T) return; const e = this.ev.shift(); if (e[2] || e[0] > this.eng.ctx.currentTime - .12) e[1](e[0]); } }
  /** écrit une mesure ; tout est ensuite joué au fil de l'eau */
  mesure(n, t0) {
    const P = this.P, q = this.q, E = this.eng, c = n % 8, cyc = Math.floor(n / 8), A = this.accord(n), add = (b, f, tard) => this.ev.push([t0 + b * q, f, tard]) /* tard : à jouer même en retard (nappes) */, hum = () => (Math.random() - .5) * .018, vol = () => .92 + Math.random() * .16, g = () => P.tutti ? [.2, .75, 1, .1, .3][ph] : E.croissance, ph = n < 16 ? n >> 2 : 4, kn = P.tutti ? [.7, 1, 1.25, .6, .7][ph] : 1;
    // nappe : la voix intérieure respire
    add(0, t => { const e = (1 + .25 * g()) * kn; A.notes.forEach((m, i) => E.note(P.nappe[0], m, t + i * .05, 4 * q + .25, P.nappe[1] * e * [.8, .62, .62, .5][i], this.o, { a: Math.min(1.6, q * 1.7), r: Math.min(1.7, q * 2), pos: Math.random() * 4 })); }, true);
    add(0, t => E.note('basse', this.basseDe(A.r), t, 4 * q - .1, P.basse * kn, this.o, { a: .12, r: .7, pos: Math.random() * 4 }), true);
    // thème : mesures 0–3, réponse 4–7
    const thm = (dec, cible, inst, oct, v, leg, k = P.n, fin) => { for (const [b, d, L] of fin || THEME.slice(0, k)) { if (Math.floor(b / 4) !== dec) continue; add(b % 4, t => E.note(inst, this.deg(d, oct), t + (fin ? 0 : hum()), L * q * leg, v * vol() * (b % 4 ? .92 : 1), cible, { a: leg > 1 ? .09 : .004, r: leg > 1 ? .5 : 1.2, tenu: leg <= 1 })); } };
    const tenu = i => ['celli', 'cordes', 'choeur', 'voix', 'verre', 'flute', 'anche'].includes(i) ? 1.02 : 1;
    if (P.tutti) { // piano seul · la file se découvre : le chœur · tout le monde, puis la réponse qui manquait · retour aux deux notes du début
      const V = [[['piano', 0, .85]], [['piano', 0, .8], ['voix', 0, .34], ['celli', -12, .30]], [['piano', 0, .85], ['voix', 0, .36], ['cordes', 12, .32], ['celli', -12, .36], ['cloche', 12, .20]], [['piano', -12, .7]], c < 4 ? [['piano', 0, .6]] : [['cloche', 0, .22]]][ph], h = c % 4;
      for (const [i, o, v] of V) { if (ph === 2 && h === 3) thm(3, this.o, i, o, v, tenu(i), 8, CODA); else thm(h, this.o, i, o, v, tenu(i), ph === 3 ? 2 : ph === 4 && c > 3 ? 4 : 8); }
      if (n === 12) for (const [i, o, v] of [['piano', 0, .85], ['voix', 0, .34], ['cordes', 12, .28], ['celli', -12, .34], ['cloche', 12, .20]]) add(0, t => E.note(i, this.deg(0, o), t, 4 * q, v, this.o, { a: .06, r: 2.4 }));
    } else {
      if (c < 4) { thm(c, this.o, P.lead[0], P.lead[1], P.lead[2], tenu(P.lead[0])); if (P.octave) thm(c, this.o, P.lead[0], P.lead[1] + P.octave, P.lead[2] * .8, tenu(P.lead[0])); }
      else if (P.echo) thm(c - 4, this.o, P.echo[0], P.echo[1], P.echo[2], tenu(P.echo[0]));
      else if (c < 6) thm(c - 4, this.o, P.lead[0], P.lead[1] - 12, P.lead[2] * .55, 1);
      if (P.echo && c < 4 && g() > .55) thm(c, this.o, P.echo[0], P.echo[1], P.echo[2] * .6, tenu(P.echo[0]));
    }
    if (P.arp) { const a = P.arp, N = Math.round(4 / a.pas), o = a.o - (P.ton + a.o > 58 ? 12 : 0); for (let i = 0; i < N; i++) { const b = i * a.pas; if (b >= 4) break; const d = a.m[(i + n * (N % a.m.length)) % a.m.length]; add(b, t => { if (Math.random() < a.p * (.72 + .4 * g())) E.note(a.i, this.deg(A.r + d, o), t + hum(), a.pas * q * 2.5, a.v * vol() * (b % 2 ? .75 : 1) * (.75 + .4 * g()), this.o, { tenu: true, r: .9 }); }); } }
    for (const [p, B, v, seuil] of P.perc || []) for (const b of B) add(b, t => { const k = clamp((g() - seuil) * 8 + (seuil ? 0 : 1)); if (k > .02) E.frappe(p, t + hum() * .5, v * vol() * k * (b ? .82 : 1), this.o); });
    // tension : cœur grave + cordes serrées, à la demi-pulsation
    const dem = P.bpm > 90 ? 1 : .5; for (let b = 0; b < 4; b += dem) add(b, t => { const T = E.tens; if (T < .12) return; const fort = b % 1 === 0; E.frappe('taiko', t, .34 * T * (fort ? 1 : .55), this.o, .92); if (T > .3) { const m = this.basseDe(0) + 12; E.note('celli', m + (b % 2 === 1.5 ? 1 : 0), t, .12, .55 * T * (fort ? 1 : .7), this.o, { a: .02, r: .12, pos: Math.random() * 4 }); } if (T > .55 && b === 0) { const m = this.deg(4, P.ton > 56 ? 0 : 12); E.note('cordes', m, t, 4 * q, .17 * T, this.o, { a: .7, r: .6 }); E.note('cordes', m + 1, t, 4 * q, .12 * T, this.o, { a: 1.1, r: .6 }); } });
    this.ev.sort((a, b) => a[0] - b[0]);
  }
  /** note agréable dans l'accord du moment (repas, temps forts) */
  monte(k) { const g = [0, 1, 2, 4, 5], n = Math.min(k, 11); return this.deg(g[n % 5] + 7 * Math.floor(n / 5), this.P.ton > 56 ? 0 : 12); } /* série de repas : gamme à cinq sons, deux octaves au plus */
  douce(k) { const g = [0, 2, 4, 7, 9, 11, 14]; return this.deg(g[k % g.length], this.P.ton > 56 ? 0 : 12); }
}
