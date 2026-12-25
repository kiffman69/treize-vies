// Le lieu : lits de bruit qui respirent, boucles de bêtes, petits événements au hasard. ~3 nœuds par couche.
const rnd = (a, b) => a + Math.random() * (b - a);
// couche [bruit, filtre, [hz min, max], q, [gain min, max], [période min, max]] · boucle [son, gain, vitesse] · ev [[délai min, max], effet, opts]
const eauLent = ['brun', 'lowpass', [110, 190], .5, [.30, .48], [3, 7]], LIEU = {
  titre: { c: [['brun', 'lowpass', [120, 220], .5, [.16, .28], [4, 8]]] },
  evolution: { c: [['rose', 'bandpass', [500, 1500], .8, [.04, .10], [1.5, 3]]] },
  molecule: { c: [['brun', 'lowpass', [90, 160], .7, [.32, .48], [3, 6]], ['rose', 'bandpass', [260, 620], .8, [.14, .30], [.5, 1.6]]], ev: [[[1.2, 3.2], 'bubble', { size: 1.6, vol: .30 }], [[9, 16], 'gronde', { vol: .55 }]] },
  luca: { c: [eauLent], ev: [[[1.5, 4.5], 'bubble', { size: .8, vol: .26 }], [[5, 11], 'perle', { vol: .20 }]] },
  eucaryote: { c: [['brun', 'lowpass', [160, 320], .5, [.24, .40], [2.5, 6]], ['rose', 'bandpass', [600, 1100], .7, [.012, .04], [2, 5]]], ev: [[[2, 6], 'bubble', { size: .7, vol: .22 }], [[4, 9], 'perle', { vol: .22 }]] },
  pikaia: { c: [['rose', 'lowpass', [260, 620], .4, [.10, .24], [2.2, 4.5]]], b: [['recif', .13, .8]], ev: [[[4, 9], 'bubble', { size: .6, vol: .25 }]] },
  eusthenopteron: { c: [['brun', 'lowpass', [170, 420], .4, [.26, .48], [2, 4.5]], ['rose', 'bandpass', [420, 900], .6, [.02, .06], [2, 4]]], b: [['recif', .20, 1]], ev: [[[5, 11], 'bubble', { size: 1, vol: .24 }]] },
  tiktaalik: { c: [['rose', 'bandpass', [420, 1100], .9, [.10, .28], [.8, 2.2]]], b: [['marais', .07, 1]], ev: [[[3, 7], 'clapot', { vol: .30 }], [[8, 15], 'thunder', { size: .35, vol: .12 }]] },
  dimetrodon: { c: [['rose', 'bandpass', [260, 620], 1.8, [.16, .50], [1.8, 4.5]], ['blanc', 'highpass', [3800, 6500], .5, [.006, .026], [1.5, 4]]], b: [['grillons', .02, .8]], ev: [[[9, 18], 'wing', { size: .35, vol: .14 }]] },
  trex: { c: [['rose', 'bandpass', [700, 1500], .6, [.06, .16], [2, 5]]], b: [['jungle', .075, .85]], ev: [[[2.5, 6], 'coasse', { vol: .16 }], [[7, 14], 'lointain', { vol: .22 }], [[5, 11], 'oiseau', { vol: .05, size: 1.6 }]] },
  moustique: { c: [['rose', 'bandpass', [420, 980], .6, [.05, .14], [2.5, 6]]], b: [['grillons', .045, .92], ['jungle', .020, .7]], ev: [[[2, 5], 'coasse', { vol: .13 }], [[8, 16], 'lointain', { vol: .20 }], [[6, 13], 'goutte', { vol: .10 }]] },
  purgatorius: { c: [['rose', 'lowpass', [140, 330], .6, [.09, .24], [3, 7]]], ev: [[[2.5, 7], 'goutte', { vol: .16 }], [[7, 15], 'gravats', { vol: .06 }]] },
  loutre: { c: [['rose', 'bandpass', [800, 1500], .5, [.18, .32], [.6, 1.8]], ['blanc', 'bandpass', [2200, 4200], .7, [.022, .055], [.4, 1.2]]], b: [['grillons', .014, 1.15]], ev: [[[1.4, 4.5], 'oiseau', { vol: .12 }], [[2, 5], 'clapot', { vol: .22 }], [[9, 16], 'colombe', { vol: .10 }]] },
  ekembo: { c: [['rose', 'bandpass', [600, 1300], .6, [.05, .15], [2, 5]]], b: [['jungle', .085, 1]], ev: [[[1.6, 4.5], 'oiseau', { vol: .11 }], [[6, 13], 'colombe', { vol: .11 }], [[14, 26], 'gronde', { vol: .22 }]] },
  toumai: { c: [['rose', 'bandpass', [450, 1000], .7, [.07, .26], [2, 5]], ['blanc', 'highpass', [2600, 4200], .4, [.006, .026], [1.5, 4]]], b: [['grillons', .048, 1]], ev: [[[3, 8], 'oiseau', { vol: .10, size: 1.2 }], [[6, 12], 'colombe', { vol: .12 }]] },
  sapiens: { c: [['rose', 'bandpass', [380, 950], 3.2, [.05, .22], [1.6, 4]], ['brun', 'lowpass', [120, 260], .5, [.10, .22], [3, 6]]], b: [['feu', .24, 1]], ev: [[[16, 32], 'loup', { vol: .12 }]] },
  toi: { c: [['brun', 'lowpass', [130, 260], .5, [.18, .36], [3, 7]], ['rose', 'bandpass', [420, 780], .8, [.012, .035], [2, 5]]], ev: [[[2.2, 6], 'oiseau', { vol: .09 }], [[5, 11], 'colombe', { vol: .10 }], [[13, 24], 'volee', { vol: .12 }]] },
  fin: { c: [['rose', 'bandpass', [320, 760], .8, [.05, .15], [3, 6]]], ev: [[[6, 12], 'oiseau', { vol: .05 }]] }
};
export class Ambiance {
  constructor(eng, id, t0, sortie) {
    const c = eng.ctx, L = LIEU[id] || LIEU.titre; this.eng = eng; this.o = sortie; this.nd = []; this.ev = (L.ev || []).map(([d, n, o], i) => ({ d, n, o, t: t0 + rnd(.4, d[1] * .7) + i * .3 })); this.fil = []; this.t0 = t0;
    const pose = () => { for (const [b, ft, hz, q, g, tps] of L.c || []) { const B = eng.B.son(b); if (!B) { this.att = true; return; } const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(); s.buffer = B; s.loop = true; f.type = ft; f.frequency.value = (hz[0] + hz[1]) / 2; f.Q.value = q; v.gain.value = (g[0] + g[1]) / 2; s.connect(f).connect(v).connect(sortie); s.start(t0, rnd(0, 4)); this.nd.push(s, f, v); this.fil.push({ f: f.frequency, v: v.gain, hz, g, tps, t: t0 }); } for (const [b, g, k] of L.b || []) { const B = eng.B.son(b); if (!B) { this.att = true; return; } const s = c.createBufferSource(), v = c.createGain(); s.buffer = B; s.loop = true; s.playbackRate.value = k; v.gain.value = g; s.connect(v).connect(sortie); s.start(t0, rnd(0, 3)); this.nd.push(s, v); } this.att = false; };
    this.pose = pose; pose();
  }
  static besoins(id) { const L = LIEU[id]; return L ? [...(L.c || []), ...(L.b || [])].map(x => [x[0]]) : []; }
  jusqua(T) { if (this.att) { this.lache(); this.pose(); } for (const l of this.fil) while (l.t < T) { const d = rnd(...l.tps), k = Math.random(), u = .6 * k + .4 * Math.random(); l.v.setTargetAtTime(l.g[0] + (l.g[1] - l.g[0]) * k, l.t, d * .42); l.f.setTargetAtTime(l.hz[0] * (l.hz[1] / l.hz[0]) ** u, l.t, d * .42); l.t += d; } for (const e of this.ev) if (e.t < T) { this.eng.joue(e.n, { ...e.o, pan: rnd(-.75, .75) }, e.t, this.o); e.t += rnd(...e.d); } }
  lache() { for (const n of this.nd) { try { n.stop?.(); } catch {} n.disconnect(); } this.nd = []; this.fil = []; }
}
