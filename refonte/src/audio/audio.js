// Moteur sonore : bus, espace, mixage, enchaînement des scènes. Rien n'existe avant init() (clic). Aucune erreur ne remonte jamais au jeu.
import { Banque, salle, clamp } from './synth.js'; import { Musique, PART, ORDRE } from './musique.js'; import { Ambiance } from './ambiance.js'; import { FX, Jet, COMMUNS, PROPRES, REGLE, METAMORPHOSE } from './effets.js';
import { STORY } from '../story.js';
const AVANCE = .45, MICRO = ['molecule', 'luca', 'eucaryote'], EAU = [...MICRO, 'pikaia', 'eusthenopteron'], garde = f => { try { return f(); } catch (e) { if (!garde.dit) { garde.dit = true; console.warn('son :', e); } } };
export class AudioEngine {
  constructor(o = {}) { Object.assign(this, { ctx: null, pret: false, muet: false, coupe: false, id: 'titre', croissance: .3, tens: 0, vifs: 0, repas: 0, temps: 0, eau: false, micro: false, mus: null, amb: null, scenes: [], der: {}, _vol: 1, o }); }
  /** au premier geste de l'utilisateur */
  init(ctx) {
    if (this.ctx) { garde(() => this.ctx.state === 'suspended' && this.ctx.resume?.()?.catch?.(() => {})); return this; }
    garde(() => {
      const C = globalThis.AudioContext || globalThis.webkitAudioContext; if (!ctx && !C) return; const c = ctx || new C({ latencyHint: 'interactive' }); this.B = new Banque(c, !ctx); const g = (v = 1) => { const n = c.createGain(); n.gain.value = v; return n; };
      // sortie : volume → compresseur → limiteur doux (jamais au-delà de −1 dBFS)
      this.master = g(this.coupe ? 0 : this._vol); this.pauseG = g(); const cp = c.createDynamicsCompressor(); cp.threshold.value = -9; cp.ratio.value = 6; cp.knee.value = 8; cp.attack.value = .004; cp.release.value = .22; const post = g(.80), lim = c.createWaveShaper(), N = 4097, K = new Float32Array(N); for (let i = 0; i < N; i++) { const x = (i / (N - 1) * 2 - 1) * 1, a = Math.abs(x); K[i] = Math.sign(x) * (a < .6 ? a : .6 + .28 * Math.tanh((a - .6) / .28)); } lim.curve = K;
      this.master.connect(this.pauseG).connect(cp).connect(post).connect(lim).connect(c.destination);
      // bus et espace commun
      this.busM = g(.86 * (this.vM ?? 1)); this.busA = g(this.vF ?? 1); this.busF = g(this.vF ?? 1); this.duckM = g(); this.duckA = g(); this.sourd = c.createBiquadFilter(); this.sourd.type = 'lowpass'; this.sourd.frequency.value = 19000; this.sourd.Q.value = .3; this.busM.connect(this.duckM).connect(this.master); this.busA.connect(this.sourd); this.busF.connect(this.sourd); this.sourd.connect(this.duckA).connect(this.master);
      this.rev = c.createConvolver(); this.rev.normalize = true; this.rev.buffer = salle(c); this.sM = g(.35); this.sF = g(.16); this.duckM.connect(this.sM).connect(this.rev); this.busF.connect(this.sF).connect(this.rev); this.retR = g(1.5); this.rev.connect(this.retR).connect(this.master);
      this.ctx = c; this.pret = true; this.B.prevoir(COMMUNS); this._scene(this.id, true);
      if (!ctx) { this.it = setInterval(() => garde(() => this.pompe()), 90); c.resume?.()?.catch?.(() => {}); const ouvre = () => garde(() => { if (c.state !== 'running' && !document.hidden) c.resume()?.catch?.(() => {}); }); document.addEventListener('visibilitychange', () => garde(() => document.hidden ? c.suspend()?.catch?.(() => {}) : ouvre())); for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, ouvre, { passive: true }); }
    }); return this;
  }
  /** réglages du joueur, 0..1 : musique ; bruits et ambiance */
  parts(m, f) { this.vM = m; this.vF = f; if (this.pret) garde(() => { const t = this.ctx.currentTime; this.busM.gain.setTargetAtTime(.86 * m, t, .05); this.busA.gain.setTargetAtTime(f, t, .05); this.busF.gain.setTargetAtTime(f, t, .05); }); }
  get volume() { return this._vol; } set volume(v) { this._vol = clamp(+v || 0); this._niveau(); }
  _niveau(d = .06) { if (this.pret) garde(() => this.master.gain.setTargetAtTime(this.coupe ? 0 : this._vol, this.ctx.currentTime, d)); }
  /** mute() bascule ; mute(bool) impose ; → true si coupé */
  mute(b) { this.coupe = b === undefined ? !this.coupe : !!b; this._niveau(); return this.coupe; }
  pause(on) { if (this.pret) garde(() => this.pauseG.gain.setTargetAtTime(on ? .25 : 1, this.ctx.currentTime, .12)); }
  /** change de lieu, fondu enchaîné */
  scene(id) { if (id === this.id && this.mus) return; this.id = id; if (this.pret) garde(() => this._scene(id)); }
  _scene(id, premier) {
    this.base = 1; this._finAile(); const c = this.ctx, t = c.currentTime, P = PART[id] || PART.titre, k = id === 'evolution' ? .9 : 1.5; this.eau = EAU.includes(id); this.micro = MICRO.includes(id); this.mineur = ['dor', 'eol', 'phr'].includes(P.mode); this.repas = 0; this.temps = 0; this.fini = false; this.muetFin = 0; this.muet = false; this.der = {}; if (id !== 'evolution') this.croissance = 0;
    for (const s of this.scenes) if (!s.fin) { s.fin = t + k * 2.2; for (const g of [s.gm, s.ga]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, k * .4); } }
    const B = this.B, L = [...Musique.besoins(id), ...Ambiance.besoins(id), ...(PROPRES[id] || []).map(x => [x])]; B.prevoir(L); const i = ORDRE.indexOf(id), suite = id === 'toi' ? 'fin' : ORDRE.slice(i + 1).find(x => !STORY.find(s => s.id === x)?.annexe); this.apres = i >= 0 ? [...METAMORPHOSE, ...Musique.besoins('evolution'), ...(suite ? [...Musique.besoins(suite), ...Ambiance.besoins(suite), ...(PROPRES[suite] || []).map(x => [x])] : [])] : null;
    const gm = c.createGain(), ga = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .4; lp.frequency.value = P.lp; gm.gain.value = ga.gain.value = 0; lp.connect(gm).connect(this.busM); ga.connect(this.busA); const s = { id, gm, ga, lp, lp0: P.lp, k, t0: t }; this.scenes.push(s); this.sM.gain.setTargetAtTime(P.rev, t, .8); this.sF.gain.setTargetAtTime({ toi: .12, molecule: .34, luca: .3, eucaryote: .26, pikaia: .2, eusthenopteron: .24, trex: .18, evolution: .5, fin: .4, sapiens: .2 }[id] ?? .13, t, .8);
    for (const d of [this.duckM, this.duckA]) { d.gain.cancelScheduledValues(t); d.gain.setTargetAtTime(1, t, .3); } this.sc = s; s.d = t + (this.B.w ? 2.5 : 0); this.mus = new Musique(this, id, t, lp); this.amb = null;
  }
  /** la musique d'une scène ne part que quand ses timbres sont prêts (≤ 2,5 s) */
  _lance(s, t) { s.on = true; const c = this.ctx; if (s === this.sc) { this.mus.t = t + .12; this.amb = new Ambiance(this, s.id, t, s.ga); s.mus = this.mus; s.amb = this.amb; s.gm.gain.setTargetAtTime(PART[s.id]?.vol ?? 1, t, s.k * .42); s.ga.gain.setTargetAtTime(1, t, s.k * .42); if (this.apres && this.B.w) { this.B.prevoir(this.apres); this.apres = null; } } }
  /** écrit la suite de la partition jusqu'à maintenant + avance */
  pompe(T = this.ctx.currentTime + (this.id === 'evolution' ? 2.4 : AVANCE), now = this.ctx.currentTime) { // plus d'avance quand le monde suivant se construit (fil principal occupé)
    if (!this.B.w) this.B.avance(6); if (this.ctx.state === 'suspended' && !this.o.hors) return;
    for (let i = this.scenes.length - 1; i >= 0; i--) { const s = this.scenes[i]; if (!s.on && !s.fin && (now >= s.d || !this.B.occupe || now > s.t0 + .1 && !this.B.w)) this._lance(s, now); if (s.fin && now > s.fin) { s.amb?.lache(); s.lp.disconnect(); s.gm.disconnect(); s.ga.disconnect(); this.scenes.splice(i, 1); } else if (s.on && !(s.fin && T > s.fin)) { if (!this.muet) { if (s.mus.t < now - 1) { s.mus.ev = []; s.mus.t = now + .1; } s.mus.jusqua(T); } s.amb.jusqua(T); } }
  }
  /** joue une note d'instrument (2 nœuds) */
  note(inst, midi, t, d, v, out, { a = .01, r = .4, pos = 0 } = {}) { const N = this.B.note(inst, midi); if (!N || !out) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); t = Math.max(t, c.currentTime + .003); a = Math.min(a, d * .8); s.buffer = N.b; s.playbackRate.value = N.k; s.loop = !!N.b.boucle; const f = t + d; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, f); g.gain.setTargetAtTime(0, f, r / 4); s.connect(g).connect(out); s.start(t, pos % N.b.duration); s.stop(f + r * 1.7); this.vifs += 2; s.onended = () => { s.disconnect(); g.disconnect(); this.vifs -= 2; }; }
  frappe(nom, t, v, out, k = 1) { const b = this.B.son(nom); if (!b) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = k * (.98 + Math.random() * .04); g.gain.value = v; s.connect(g).connect(out); s.start(Math.max(t, c.currentTime + .003)); this.vifs += 2; s.onended = () => { s.disconnect(); g.disconnect(); this.vifs -= 2; }; }
  /** effet ponctuel, sur n'importe quelle sortie */
  joue(nom, o = {}, t = this.ctx.currentTime + .004, out = this.busF, niv = 1) { const f = FX[nom]; if (!f || this.vifs > 260) return; const s = Math.max(.05, +(o?.size ?? 1) || 1), J = new Jet(this, out, t, { v: (o?.vol ?? 1) * niv, pan: o?.pan ?? 0 }); f(J, s, this); }
  sfx(nom, o) {
    if (!this.pret || !FX[nom]) return; garde(() => { const t = this.ctx.currentTime, [d, niv] = REGLE[nom] || [.05, .6]; if (this.ctx.state === 'suspended' && !this.o.hors || t - (this.der[nom] ?? -9) < d) return; this.der[nom] = t; if (nom === 'step' || nom === 'splash') this.nPas = (this.nPas || 0) + 1; if (['hurt', 'death', 'thunder'].includes(nom) || nom === 'impact') this.baisse(nom === 'death' ? .3 : .6, nom === 'death' ? 2.4 : .7); this.serie = o?.serie ?? 0; this.joue(nom, { ...o, pan: o?.pan ?? (Math.random() - .5) * .24 }, t + .004, this.busF, niv * (.93 + Math.random() * .12)); });
  }
  /** le vol du moustique, à rappeler à chaque image : v 0..1,3 = effort (0 = posé), alt 0..1 = charge (plus grave). Sans rappel pendant 0,2 s (pause, fin de vie), il se tait seul */
  aile(v = 0, alt = 0) {
    if (!this.pret) return; garde(() => { const c = this.ctx, t = c.currentTime; let A = this.ail; v = clamp(v, 0, 1.3); if (A && t - A.t < .028 || !A && v < .02) return;
      if (!A) { A = this.ail = { f: 420, h: Math.random() * 9 }; const g = x => { const n = c.createGain(); n.gain.value = x; return n; }, o = (type, k, x) => { const s = c.createOscillator(), n = g(x); s.type = type; s.frequency.value = 420 * k; A.v.connect(s.detune); s.connect(n).connect(A.F); s.start(); return { s, k, n }; }; A.g = g(0); A.v = g(9); /* vibrato, en centièmes de demi-ton */ A.l = c.createOscillator(); A.l.frequency.value = 6.3; A.l.connect(A.v); A.l.start(); A.F = c.createBiquadFilter(); A.F.type = 'lowpass'; A.F.frequency.value = 1500; A.F.Q.value = .6; A.F.connect(A.g).connect(this.busF); A.o = [o('triangle', 1, .62), o('sawtooth', 1.004, .16), o('sine', 2.006, .20)]; }
      A.t = t; A.h += .03; const vagues = 1 + .012 * Math.sin(A.h * 1.7) + .009 * Math.sin(A.h * 4.1), but = (365 + 175 * Math.min(1.3, v)) * (1 - .24 * clamp(alt)) * vagues; for (const o of A.o) o.s.frequency.setTargetAtTime(but * o.k, t, .055); A.F.frequency.setTargetAtTime(1000 + 1100 * v, t, .08); A.g.gain.cancelScheduledValues(t); A.g.gain.setTargetAtTime(v < .02 ? 0 : .046 + .040 * Math.min(1, v), t, .05); A.g.gain.setTargetAtTime(0, t + .2, .05); });
  }
  _finAile() { const A = this.ail; if (!A) return; this.ail = null; const t = this.ctx.currentTime; A.g.gain.cancelScheduledValues(t); A.g.gain.setTargetAtTime(0, t, .06); for (const s of [A.l, ...A.o.map(o => o.s)]) s.stop(t + .5); A.l.onended = () => { A.g.disconnect(); A.F.disconnect(); A.v.disconnect(); }; }
  /** refonte : le niveau de la musique (m) et du monde (a), jusqu'au prochain appel ; un vrai silence se demande ici */
  nappe(m = 1, a = 1, d = .8) { if (!this.pret) return; garde(() => { const t = this.ctx.currentTime; for (const [x, v] of [[this.duckM, m], [this.duckA, a]]) { x.gain.cancelScheduledValues(t); x.gain.setTargetAtTime(v, t, d); } this.base = m; }); }
  /** ducking : la musique s'efface un instant */
  baisse(k, d) { if (this.muet) return; const t = this.ctx.currentTime, g = this.duckM.gain; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, .03); g.setTargetAtTime(this.base ?? 1, t + d * .5, d * .4); }
  /** tout se tait ; → délai avant l'onde */
  silence(att, d) { const t = this.ctx.currentTime; for (const x of [this.duckM, this.duckA]) { x.gain.cancelScheduledValues(t); } this.duckM.gain.setTargetAtTime(0, t, .05); if (att) { this.duckA.gain.setTargetAtTime(0, t, .05); this.duckA.gain.setTargetAtTime(1, t + att - .05, .01); } else this.duckA.gain.setTargetAtTime(1, t, .01); this.muetFin = t + att + d; return att; }
  frame(g, dt) {
    if (!this.pret || !g) return; garde(() => {
      const c = this.ctx, t = c.currentTime, p = g.player, S = g.state, id = this.id; this.croissance += (clamp(g.growth || 0) - this.croissance) * Math.min(1, dt * 1.5); const T = S === 'play' ? clamp(g.tension || 0) : 0; this.tens += (T - this.tens) * Math.min(1, dt * (T > this.tens ? 4 : 1.2)); if (S === 'end' && id === 'fin') this.fini = true;
      // l'astéroïde : l'éclair d'abord, sans un bruit, jusqu'à l'onde de choc
      this.aster = S === 'cine' && !!g.asteroideT; if ((id === 'trex' || id === 'moustique') && this.aster) { const A = g.asteroideT(); if (A > 6.35 && A < 9.9 && !this.muet) { this.muet = true; this.duckM.gain.cancelScheduledValues(t); this.duckM.gain.setTargetAtTime(0, t, .10); this.duckA.gain.cancelScheduledValues(t); this.duckA.gain.setTargetAtTime(.05, t, .08); } else if (this.muet && A > 8.55 && A < 9.9 && !this.sol) { this.sol = true; this.duckA.gain.setTargetAtTime(.6, t, .3); } } else this.sol = false;
      if (this.muetFin && t > this.muetFin && S === 'play') { this.muetFin = 0; this.muet = false; this.duckM.gain.setTargetAtTime(1, t, 2); }
      // tête sous l'eau, ralenti, mort : tout se feutre
      const wy = g.world?.def?.atmos?.waterY, cy = g.camera?.position.y, sous = EAU.includes(id) || id !== 'evolution' && id !== 'fin' && p && wy > -1e3 && p.mode === 'swim' && cy < wy + .15; if (!MICRO.includes(id)) this.eau = !!sous || p?.mode === 'swim'; const f = S === 'dead' ? 380 : MICRO.includes(id) ? 2400 : EAU.includes(id) ? 4200 : sous ? 1500 : 19000; if (f !== this.fS) { this.fS = f; this.sourd.frequency.setTargetAtTime(f, t, .12); } const s = this.sc, m = S === 'dead' ? 260 : (g.slow || 1) < .7 && S === 'play' ? Math.min(s.lp0, 900) : s.lp0; if (m !== s.lpc) { s.lpc = m; s.lp.frequency.setTargetAtTime(m, t, S === 'dead' ? .25 : .4); }
      // pas : si l'étape n'en joue pas elle-même
      const C = p?.c; if (C && C.legs?.length && C.onStep !== this._w) { const o = C.onStep; let n; this._w = (...a) => { n = this.nPas; o?.(...a); if (this.nPas === n) this.pas(g, p); }; C.onStep = this._w; }
      // filet d'eau ou de vent qui suit la vitesse
      if (!this.mv) { const b = this.B.son('rose'); if (b) { const sr = c.createBufferSource(), F = c.createBiquadFilter(), G = c.createGain(); sr.buffer = b; sr.loop = true; F.type = 'bandpass'; F.Q.value = .8; F.frequency.value = 400; G.gain.value = 0; sr.connect(F).connect(G).connect(this.busF); sr.start(); this.mv = { F, G }; } } else if ((this.mt = (this.mt || 0) + dt) > .08) { this.mt = 0; const v = p && (S === 'play' || S === 'intro') ? clamp((p.sp || 0) / (p.maxSp || 1), 0, 1.5) : 0, nage = p?.mode === 'swim'; this.mv.G.gain.setTargetAtTime(v * v * (nage ? .11 : .035), t, .12); this.mv.F.frequency.setTargetAtTime((nage ? 240 : 420) + v * (nage ? 420 : 500), t, .15); }
    });
  }
  /** son de cinéma de « La plongée » : renvoie {regle, evt, coupe, fin} ; muet et sans effet si le son n'est pas prêt */
  plongee(o) { try { return new SonPlongee(this, o); } catch (e) { console.warn('son :', e); return { regle() {}, evt() {}, coupe() {}, fin() {} }; } }
  pas(g, p) { if (g.state === 'title' || (p.sp || 0) < .25) return; const L = p.len || 1; this.sfx('step', { size: this.id === 'trex' ? 3 + clamp(g.growth) * 1.5 : clamp(L * .55, .12, 2.2) }); }
}

/** Bande-son de la plongée, entièrement calculée. Rien n'est écrit d'avance : chaque image donne l'état du film (regle), les instants forts passent par evt. Une pause ou un film qui attend ne décale donc rien.
 *  Le bourdon est une gamme de Shepard : sept octaves empilées qui descendent avec le zoom et se renouvellent par le haut. On tombe sans jamais toucher le fond ; quand le zoom s'arrête, la note s'arrête. */
class SonPlongee {
  constructor(E, o = {}) { this.E = E; this.o = o; this.fini = false; this.tr = 0; this.bat = 0; if (!E.pret) return; this._monte(); }
  _monte() {
    const E = this.E, c = E.ctx, t = c.currentTime, G = (v = 0) => { const n = c.createGain(); n.gain.value = v; this.nd.push(n); return n; }, F = (type, f, q = .5) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; this.nd.push(n); return n; }; this.nd = []; this.src = [];
    // sortie : tout passe par « l'eau » (un filtre qui se ferme quand on crève la surface), puis salle immense
    this.g = G(0); this.eau = F('lowpass', 18000, .3); this.eau.connect(this.g); this.g.connect(E.master); this.salle = G(.4); this.g.connect(this.salle).connect(E.rev); this.sec = G(1); this.sec.connect(this.g); this.g.gain.setTargetAtTime(1, t, .25);
    // bourdon sans fin
    this.bour = G(0); const lp = this.lpB = F('lowpass', 420, .4); lp.connect(this.bour).connect(this.g); this.osc = Array.from({ length: 7 }, (_, i) => { const s = c.createOscillator(), v = G(0); s.type = i < 4 ? 'triangle' : 'sine'; s.detune.value = (i % 2 ? 1 : -1) * 4; s.connect(v).connect(lp); s.start(); this.src.push(s); return { s, v }; });
    // souffles : [bruit, filtre, fréquence, q, vers l'eau ?]
    this.bruits = {}; this.G = G; this.F = F; this._bruits(); this._musique(0);
  }
  _bruits() { const E = this.E, c = E.ctx; for (const [n, src, type, f, q, sortie] of [['espace', 'brun', 'lowpass', 70, .8, 'g'], ['vent', 'rose', 'bandpass', 420, .7, 'g'], ['fond', 'brun', 'lowpass', 240, .5, 'eau'], ['fremit', 'rose', 'bandpass', 900, 1.4, 'g'], ['aspire', 'rose', 'bandpass', 200, 1.1, 'g']]) { if (this.bruits[n]) continue; const b = E.B.son(src); if (!b) continue; const s = c.createBufferSource(), fl = this.F(type, f, q), v = this.G(0); s.buffer = b; s.loop = true; s.playbackRate.value = n === 'espace' ? .5 : 1; s.connect(fl).connect(v).connect(this[sortie]); s.start(0, Math.random() * 3); this.src.push(s); this.bruits[n] = { s, fl, v }; } }
  /** la musique et l'ambiance du jeu s'effacent, et reviennent à la fin */
  _musique(k, d = .5) { const t = this.E.ctx.currentTime; for (const x of [this.E.duckM, this.E.duckA]) { x.gain.cancelScheduledValues(t); x.gain.setTargetAtTime(k, t, d); } }
  /** état du film : {ph: 'planete'|'film'|'tenue'|'retour', t, lg: log10(largeur visible en m), nuage: 0..1, sous: 0..1 sous l'eau, silence: 0..1, retour: 0..1} */
  regle(e, now = performance.now()) {
    if (this.fini || !this.E.pret) return; if (!this.nd) this._monte(); if (now - this.tr < 45) return; const dt = Math.min(.2, (now - this.tr) / 1000); this.tr = now;
    garde(() => { this._bruits(); if (!this.duck) { this.duck = true; this._musique(0); } const t = this.E.ctx.currentTime, set = (p, v, d = .12) => p.setTargetAtTime(v, t, d), sil = 1 - (e.silence || 0), B = this.bruits, lg = e.lg, petit = clamp((-2 - lg) / 6), ciel = clamp((lg - 3) / 3.5);
      // hauteur : une octave par 2,4 ordres de grandeur, poids en cloche autour de 65 Hz, un peu plus grave à mesure qu'on descend
      const ph = lg / 2.4, c0 = 2.75 - .55 * petit; this.osc.forEach((o, i) => { const oc = ((i + ph) % 7 + 7) % 7, f = 27.5 * 2 ** (oc - .5), w = .34 * Math.exp(-(((oc - c0) / 1.15) ** 2)) * Math.min(1, oc * 3); if (o.oc === undefined || Math.abs(o.oc - oc) > 3) { /* sorti par le bas, il revient par le haut, muet */ o.s.frequency.cancelScheduledValues(t); o.s.frequency.setValueAtTime(f, t); o.v.gain.cancelScheduledValues(t); o.v.gain.setValueAtTime(0, t); } o.oc = oc; set(o.s.frequency, f, .06); set(o.v.gain, w, .1); });
      const vit = e.ph === 'retour' ? 0 : 1; set(this.bour.gain, sil * vit * (.13 + .15 * ciel + .20 * petit * (1 - (e.nuage || 0))), .25); set(this.lpB.frequency, 420 + 900 * (1 - petit), .3);
      if (B.espace) { set(B.espace.v.gain, sil * .42 * ciel, .5); set(B.espace.fl.frequency, 62 + 26 * Math.sin(t * .5), .3); }
      if (B.vent) { set(B.vent.v.gain, sil * .95 * (e.nuage || 0) ** 1.4, .10); set(B.vent.fl.frequency, 300 + 700 * (e.nuage || 0) + 160 * Math.sin(t * 2.7), .1); }
      if (B.fond) { set(B.fond.v.gain, sil * (e.sous || 0) * .30 * (1 - .8 * petit), .25); set(B.fond.fl.frequency, 170 + 110 * Math.sin(t * .8), .3); }
      if (B.fremit) { const m = petit * (e.ph === 'film' || e.ph === 'tenue' ? 1 : 0); set(B.fremit.v.gain, sil * m * (.055 + .03 * Math.sin(t * 5.3) * Math.sin(t * 3.1)), .06); set(B.fremit.fl.frequency, 700 + 2100 * petit, .3); }
      if (B.aspire) { const k = e.retour || 0; set(B.aspire.v.gain, k > 0 && k < 1 ? .06 + 1.5 * k ** 2.6 : 0, k ? .03 : .05); set(B.aspire.fl.frequency, 180 + 3600 * k ** 2, .03); }
      const e0 = e.sous > .5 ? 520 : 18000; if (e0 !== this.fe) { this.fe = e0; set(this.eau.frequency, e0, .05); } set(this.salle.gain, .28 + .5 * petit, .4);
      // battement, seul, dans le silence
      if (e.coeur && (this.bat -= dt) <= 0) { this.bat = 1.08; this.E.joue('heart', { vol: .5 }, t + .01, this.g, .8); } });
  }
  /** instants forts : surface, ecaille, pore, adn, arrivee */
  evt(n) { const E = this.E; if (this.fini || !E.pret || E.ctx.state === 'suspended' && !E.o.hors) return; garde(() => { const t = E.ctx.currentTime + .005, J = new Jet(E, this.g, t, { v: 1 });
    if (n === 'surface') { J.ton([[0, 92], [.06, 58], [1.6, 26]], [[0, 0], [.008, 1], [1.7, 0]]).bruit('blanc', [[0, 0], [.012, .75], [.35, .22], [1.1, 0]], [[0, 5200], [.25, 1500], [1.1, 260]], { ft: 'lowpass', q: .4 }).bruit('brun', [[0, 0], [.05, .9], [2.4, 0]], [[0, 700], [2.4, 110]], { ft: 'lowpass', q: .6 }); for (let i = 0; i < 26; i++) { const a = .12 + Math.random() ** 1.6 * 2.6, f = 260 + Math.random() * 900; J.ton([[0, f], [.09, f * 2.1]], [[0, 0], [.008, .16 * (1 - a / 3.2)], [.09, 0]], { at: a }); } }
    else if (n === 'membrane') J.ton([[0, 120], [.22, 48]], [[0, 0], [.02, .5], [.6, 0]]).bruit('rose', [[0, 0], [.16, .22], [.7, 0]], [[0, 300], [.2, 1100], [.7, 260]], { q: 1.4 });
    else if (n === 'cristal') { [62, 69, 74].forEach((m, i) => J.note('cloche', m, .13 - i * .03, { at: i * .22, d: 3 })); }
    else if (n === 'aspire') J.bruit('blanc', [[0, 0], [1.1, .16], [1.24, .5], [1.3, 0]], [[0, 300], [1.3, 7000]], { q: 1.2 }).ton([[0, 40], [1.3, 210]], [[0, 0], [1.2, .45], [1.3, 0]]);
    else if (n === 'arrivee') J.ton([[0, 120], [.07, 62], [1.3, 30]], [[0, 0], [.006, .9], [1.4, 0]]).bruit('brun', [[0, 0], [.02, .8], [1.6, 0]], [[0, 900], [1.6, 120]], { ft: 'lowpass', q: .5 }); }); }
  /** pause ou onglet caché */
  coupe(on) { if (this.g && !this.fini) garde(() => { const t = this.E.ctx.currentTime; this.g.gain.cancelScheduledValues(t); this.g.gain.setTargetAtTime(on ? 0 : 1, t, on ? .05 : .25); }); }
  /** s'efface en d secondes, rend la musique, libère tout */
  fin(d = .9) { if (this.fini) return; this.fini = true; if (!this.nd) return; garde(() => { const t = this.E.ctx.currentTime; this.g.gain.cancelScheduledValues(t); this.g.gain.setTargetAtTime(0, t, d / 3.5); this._musique(1, d * .6); setTimeout(() => garde(() => { this.src.forEach(s => { try { s.stop(); } catch {} s.disconnect(); }); this.nd.forEach(n => n.disconnect()); this.src = this.nd = []; }), d * 1000 + 700); }); }
}
