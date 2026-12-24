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
      this.busM = g(.86); this.busA = g(); this.busF = g(); this.duckM = g(); this.duckA = g(); this.sourd = c.createBiquadFilter(); this.sourd.type = 'lowpass'; this.sourd.frequency.value = 19000; this.sourd.Q.value = .3; this.busM.connect(this.duckM).connect(this.master); this.busA.connect(this.sourd); this.busF.connect(this.sourd); this.sourd.connect(this.duckA).connect(this.master);
      this.rev = c.createConvolver(); this.rev.normalize = true; this.rev.buffer = salle(c); this.sM = g(.35); this.sF = g(.16); this.duckM.connect(this.sM).connect(this.rev); this.busF.connect(this.sF).connect(this.rev); this.retR = g(1.5); this.rev.connect(this.retR).connect(this.master);
      this.ctx = c; this.pret = true; this.B.prevoir(COMMUNS); this._scene(this.id, true);
      if (!ctx) { this.it = setInterval(() => garde(() => this.pompe()), 90); c.resume?.()?.catch?.(() => {}); const ouvre = () => garde(() => { if (c.state !== 'running' && !document.hidden) c.resume()?.catch?.(() => {}); }); document.addEventListener('visibilitychange', () => garde(() => document.hidden ? c.suspend()?.catch?.(() => {}) : ouvre())); for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, ouvre, { passive: true }); }
    }); return this;
  }
  get volume() { return this._vol; } set volume(v) { this._vol = clamp(+v || 0); this._niveau(); }
  _niveau(d = .06) { if (this.pret) garde(() => this.master.gain.setTargetAtTime(this.coupe ? 0 : this._vol, this.ctx.currentTime, d)); }
  /** mute() bascule ; mute(bool) impose ; → true si coupé */
  mute(b) { this.coupe = b === undefined ? !this.coupe : !!b; this._niveau(); return this.coupe; }
  pause(on) { if (this.pret) garde(() => this.pauseG.gain.setTargetAtTime(on ? .25 : 1, this.ctx.currentTime, .12)); }
  /** change de lieu, fondu enchaîné */
  scene(id) { if (id === this.id && this.mus) return; this.id = id; if (this.pret) garde(() => this._scene(id)); }
  _scene(id, premier) {
    const c = this.ctx, t = c.currentTime, P = PART[id] || PART.titre, k = id === 'evolution' ? .9 : 1.5; this.eau = EAU.includes(id); this.micro = MICRO.includes(id); this.mineur = ['dor', 'eol', 'phr'].includes(P.mode); this.repas = 0; this.temps = 0; this.fini = false; this.muetFin = 0; this.muet = false; this.der = {}; if (id !== 'evolution') this.croissance = 0;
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
  /** ducking : la musique s'efface un instant */
  baisse(k, d) { if (this.muet) return; const t = this.ctx.currentTime, g = this.duckM.gain; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, .03); g.setTargetAtTime(1, t + d * .5, d * .4); }
  /** tout se tait ; → délai avant l'onde */
  silence(att, d) { const t = this.ctx.currentTime; for (const x of [this.duckM, this.duckA]) { x.gain.cancelScheduledValues(t); } this.duckM.gain.setTargetAtTime(0, t, .05); if (att) { this.duckA.gain.setTargetAtTime(0, t, .05); this.duckA.gain.setTargetAtTime(1, t + att - .05, .01); } else this.duckA.gain.setTargetAtTime(1, t, .01); this.muetFin = t + att + d; return att; }
  frame(g, dt) {
    if (!this.pret || !g) return; garde(() => {
      const c = this.ctx, t = c.currentTime, p = g.player, S = g.state, id = this.id; this.croissance += (clamp(g.growth || 0) - this.croissance) * Math.min(1, dt * 1.5); const T = S === 'play' ? clamp(g.tension || 0) : 0; this.tens += (T - this.tens) * Math.min(1, dt * (T > this.tens ? 4 : 1.2)); if (S === 'end' && id === 'fin') this.fini = true;
      // l'astéroïde : l'éclair d'abord, sans un bruit, jusqu'à l'onde de choc
      if (id === 'trex' && S === 'cine' && g.asteroideT) { const A = g.asteroideT(); if (A > 6.35 && A < 9.9 && !this.muet) { this.muet = true; this.duckM.gain.cancelScheduledValues(t); this.duckM.gain.setTargetAtTime(0, t, .10); this.duckA.gain.cancelScheduledValues(t); this.duckA.gain.setTargetAtTime(.05, t, .08); } else if (this.muet && A > 8.55 && A < 9.9 && !this.sol) { this.sol = true; this.duckA.gain.setTargetAtTime(.6, t, .3); } } else this.sol = false;
      if (this.muetFin && t > this.muetFin && S === 'play') { this.muetFin = 0; this.muet = false; this.duckM.gain.setTargetAtTime(1, t, 2); }
      // tête sous l'eau, ralenti, mort : tout se feutre
      const wy = g.world?.def?.atmos?.waterY, cy = g.camera?.position.y, sous = EAU.includes(id) || id !== 'evolution' && id !== 'fin' && p && wy > -1e3 && p.mode === 'swim' && cy < wy + .15; if (!MICRO.includes(id)) this.eau = !!sous || p?.mode === 'swim'; const f = S === 'dead' ? 380 : MICRO.includes(id) ? 2400 : EAU.includes(id) ? 4200 : sous ? 1500 : 19000; if (f !== this.fS) { this.fS = f; this.sourd.frequency.setTargetAtTime(f, t, .12); } const s = this.sc, m = S === 'dead' ? 260 : (g.slow || 1) < .7 && S === 'play' ? Math.min(s.lp0, 900) : s.lp0; if (m !== s.lpc) { s.lpc = m; s.lp.frequency.setTargetAtTime(m, t, S === 'dead' ? .25 : .4); }
      // pas : si l'étape n'en joue pas elle-même
      const C = p?.c; if (C && C.legs?.length && C.onStep !== this._w) { const o = C.onStep; let n; this._w = (...a) => { n = this.nPas; o?.(...a); if (this.nPas === n) this.pas(g, p); }; C.onStep = this._w; }
      // filet d'eau ou de vent qui suit la vitesse
      if (!this.mv) { const b = this.B.son('rose'); if (b) { const sr = c.createBufferSource(), F = c.createBiquadFilter(), G = c.createGain(); sr.buffer = b; sr.loop = true; F.type = 'bandpass'; F.Q.value = .8; F.frequency.value = 400; G.gain.value = 0; sr.connect(F).connect(G).connect(this.busF); sr.start(); this.mv = { F, G }; } } else if ((this.mt = (this.mt || 0) + dt) > .08) { this.mt = 0; const v = p && (S === 'play' || S === 'intro') ? clamp((p.sp || 0) / (p.maxSp || 1), 0, 1.5) : 0, nage = p?.mode === 'swim'; this.mv.G.gain.setTargetAtTime(v * v * (nage ? .11 : .035), t, .12); this.mv.F.frequency.setTargetAtTime((nage ? 240 : 420) + v * (nage ? 420 : 500), t, .15); }
    });
  }
  pas(g, p) { if (g.state === 'title' || (p.sp || 0) < .25) return; const L = p.len || 1; this.sfx('step', { size: this.id === 'trex' ? 3 + clamp(g.growth) * 1.5 : clamp(L * .55, .12, 2.2) }); }
}
