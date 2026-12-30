// Vivre d'une façon ou d'une autre : le signal V, la bascule, les grandes scènes, la chasse de la vie. Ajouté au Jeu par game.js. Rien ici n'agit si l'étape ne le déclare pas (voie, gabarit.traque, ouvreScene). Mode d'emploi : dev/orchestre/notes_socle.md
import { clamp, lerp, smooth } from './noise.js'; import { PORTE, VOIES } from './lignee.js';
const signe = x => x > 0 ? 1 : x < 0 ? -1 : 0, PALIER1 = .5, PALIER2 = .75;

export const Voie = {
  /** remise à zéro, dans enter() */
  _voieNeuve() { this.voie = null; this.tVoie = 0; this.scn = null; this.scnFaite = false; this.trq = null; this.res = 0; this.mainT = 0; this.ap = 1; this.vTenu = 0; this.vCote = 0; this.ditsFaits = new Set(); const C = this.stage?.voie, n = C ? C.cles.indexOf(this.envie) : -1; this.V = n < 0 ? 0 : n ? -5 : 5; },
  // ————— la façon de vivre
  /** un geste compte : n > 0 vers la première clé, n < 0 vers la seconde */
  signal(n) { if (!this.voie) this.V = (this.V || 0) + n; },
  /** la vie bifurque : une seule fois. Écrit la lignée, émet `voie`. Une étape sans bloc `voie` peut l'appeler elle-même. Rend false si c'est déjà fait ou si la clé est inconnue */
  engage(cle) {
    const id = this.story?.id; if (this.voie || !(VOIES[id] ?? this.stage?.voie?.cles)?.includes(cle)) return false; this.voie = cle; this.tVoie = this.tv || 0; (this.lig ??= {})[id] = cle; if (['averti', 'charge'].includes(this.trq?.ph)) this._finTraque('coupee');
    if (this.gab?.dose) { const p = this.player; this.growth = Math.max(this.growth, .55); if (p) { p.gonfle = 1; p.gk = .18; } } /* le corps prend sa taille d'un coup : tailles[…, .55] */
    this.emit('voie', cle); return true; },
  /** la première chasse est-elle passée (ou la vie n'en a pas) ? */
  chasseFaite() { return !this.gab?.traque || !!this.trq && this.trq.n > 0 && this.trq.ph === 'attend'; },
  _signal(dt) {
    const C = this.stage?.voie; if (!C || this.voie) return; const tv = this.tv || 0, l = +C.lieu?.(this) || 0, s = signe(l); if (s) { this.vTenu = s === this.vCote ? this.vTenu + dt : 0; this.vCote = s; } else this.vTenu = 0;
    if (tv >= (C.debut ?? 8)) this.V = this.V * (1 - dt / (C.oubli ?? 14)) + l * (C.poids?.[l > 0 ? 0 : 1] ?? 1) * dt;
    const chasse = ['averti', 'charge'].includes(this.trq?.ph), pret = !chasse && (C.pret?.(this) ?? true), sV = signe(this.V), fort = Math.abs(this.V) >= (C.seuil ?? 3), a = C.a ?? 32, de = this.growth >= PALIER1 - .002 && this.chasseFaite() ? C.avance ?? C.de : C.de ?? 26;
    if (tv < a ? tv >= de && pret && fort && s === sV && this.vTenu >= (C.tenue ?? 1.2) : pret || tv >= a + 4) { const q = tv < a || fort ? sV : s || sV || this.vCote || (Math.random() < .5 ? 1 : -1); this.engage(C.cles[q > 0 ? 0 : 1]); } },
  /** au repas : ce qu'on mange compte aussi */
  _signalRepas(b) { const C = this.stage?.voie, n = C?.repas?.[b.d.id]; if (n && (this.tv || 0) >= (C.debut ?? 8)) this.signal(n); },
  /** phrase de STORY.dits, une fois par vie : selon la voie de cette vie, sinon selon celle dont le corps porte la marque, sinon la même pour tous. Rend true si elle est dite */
  dire(cle, d = 5) {
    const st = this.story, D = st?.dits; if (!D || this.ditsFaits?.has(cle)) return false; const bon = x => typeof x === 'string' || Array.isArray(x); let t = D[this.voie]?.[cle]; if (!bon(t)) for (const v of PORTE[st.id] ?? []) { const x = D[this.lig?.[v]]?.[cle]; if (bon(x)) { t = x; break; } } if (!bon(t)) t = D[cle]; if (!bon(t)) return false;
    this.ditsFaits.add(cle); this.ui.say?.(Array.isArray(t) ? t[+!!this.ui.tact] : t, d); return true; },
  // ————— les grandes scènes
  /** { id, max, force(g), annule(g), revanche? } : le moteur se tait (ni apparition, ni chasse, ni proie dorée, ni palier) jusqu'à fermeScene */
  ouvreScene(o) {
    if (this.scn) return false; if (this.trq && this.trq.ph !== 'attend') this._finTraque('coupee'); this.finOr(); this.scn = o; o.t = o.reel = 0; o.forcee = false; for (const b of this.beasts) if (['chase', 'charge'].includes(b.state)) { b.state = 'wander'; b.cd = 6; b.t = 0; } this.emit('sceneOuvre', o.id); return true; },
  /** { revanche: 'nom' } : la vie peut finir ; la revanche est comptée ici, une fois */
  fermeScene(o = {}) {
    const S = this.scn; if (!S) return false; this.scn = null; this.scnFaite = true; this._rendsBouton(); if (this.player && !(this.player.hp > .35)) this.player.hp = .35; if (this.gab?.dose) this.res = Math.max(0, PALIER2 - this.growth); /* la jauge monte à .75, puis `apres` repas */
    const nom = o.revanche ?? S.revanche; if (nom && !this.rv?.fait) { const p = this.player; this.rv = { nom, fait: true, b: null, t0: this.t, t1: this.t }; this.revs = (this.revs || 0) + 1; this.bilan.rev = nom; p.hp = p.hpMax; this.sfx('victoire'); this.slowmo(.22, .6); this.kick(.5); this.cam.recul = 1; if (!this.story.muet) this.ui.trophee?.('Revanche prise', nom); }
    this.emit('scene', S.id); return true; },
  /** étape passée, quittée, mort : l'étape remet lumière, caméra, bêtes et commandes */
  annuleScene() { const S = this.scn; if (!S) return; this.scn = null; try { S.annule?.(this); } catch (e) { console.error('scène annulée', e); } for (const b of this.beasts) b.scene = null; if (this.player) this.player.scene = null; this._rendsBouton(); this.emit('sceneAnnulee', S.id); },
  _rendsBouton() { this.ui.nomPv?.(this.story?.pouvoir?.[0] ?? ''); },
  _scene(dt, dt0) { const S = this.scn; if (S) { S.t += dt; S.reel += dt0; const M = S.max ?? 24; if (!S.forcee && S.reel >= M) { S.forcee = true; try { S.force?.(this); } catch (e) { console.error('scène forcée', e); } } if (this.scn === S && S.reel >= M + 2) this.fermeScene(); return; }
    if (this.gab?.dose && this.stage?.voie && this.voie && !this.scnFaite && (this.tv || 0) - this.tVoie > 45) { console.warn('aucune scène 45 s après la bascule : la jauge est libérée'); this.scnFaite = true; } },
  // ————— la jauge à deux paliers (vies `dose`)
  _plafondDose() { return !this.stage?.voie && !this.voie ? 1 : !this.voie ? PALIER1 : !this.scnFaite ? PALIER2 : 1; },
  _jauge(dt) { if (!this.gab?.dose) return; if (this.res > 0) { const d = Math.min(this.res, .08 * dt, Math.max(0, this.plafond() - this.growth)); this.growth += d; this.res = this.res - d < 1e-6 ? 0 : this.res - d; } if (this.growth > .96 && !this.scn && this.t - this.serie.t > 5) this.growth = 1; },
  // ————— la chasse de la vie : jamais avant `de`, au plus tôt ensuite, `max` au plus avant la bascule
  /** l'étape a mené la chasse à sa façon : elle compte, et `traqueFin` est émis */
  traqueFaite(issue) { const T = this._trq(); if (T.ph !== 'attend') return this._finTraque(issue, true); T.n++; T.L.push({ t: +(this.tv || 0).toFixed(1), id: 'etape', min: 0, fin: issue }); this.emit('traqueFin', issue); },
  _trq() { return this.trq ??= { ph: 'attend', n: 0, t: 0, go: 0, st: 0, b: null, L: [] }; },
  _finTraque(r, compte) {
    const T = this.trq, b = T.b, p = this.player, K = T.L.at(-1), C = this.gab.traque; K.fin = r; K.dur = +((this.tv || 0) - K.t).toFixed(1); const vaine = !compte && r !== 'mordu' && K.min > 5; if (vaine) { T.n--; K.vaine = true; } /* jamais passée à moins de 5 m : elle n'a pas fait peur, elle ne compte pas */
    T.ph = 'attend'; T.go = (this.tv || 0) + (vaine ? 2.5 : C?.pause ?? 15); if (b && p) { const a = Math.atan2(b.pos.x - p.pos.x, b.pos.z - p.pos.z); b.trq = b.scene ? null : { ph: 'part', t: 2.6, sp: r === 'pierres' ? 7.5 : 4.5, yaw: a, turn: 3.5 }; b.state = 'wander'; b.cd = 6; if (r === 'pierres') b.fear = 4; }
    if (!vaine) this.emit('traqueFin', r); else this.emit('traqueVaine', r); },
  _traque(dt) {
    const C = this.gab?.traque, p = this.player; for (const b of this.beasts) if (b.trq?.ph === 'part' && (b.trq.t -= dt) <= 0) b.trq = null; if (!C) return; const T = this._trq(), tv = this.tv || 0, eau = p.mode === 'swim';
    if (this.rv || this.scn || p.scene) { if (T.ph !== 'attend') this._finTraque('coupee'); return; }
    if (T.ph === 'attend') { if (this.puissant) return;
      if (T.n >= (C.max ?? 1) || this.voie) return; T.st = T.mil === eau ? T.st + dt : 0; T.mil = eau; const plein = this.growth >= this.plafond() - .002, go = T.go || (plein ? 11 : C.de); if (tv < go || T.st < .8 || p.inv > 0 || C.pret && !C.pret(this)) return;
      const B = this.world.bosquet, dehors = (x, z) => B ? !B(x, z, .5) : (this.zone(x, z) === 'water') === eau; if (!dehors(p.pos.x, p.pos.z)) return; const tard = tv > C.a || plein, D = tard ? 4.5 : 7; let o = 0; for (let i = 0; i < 8; i++) if (dehors(p.pos.x + Math.sin(i * .785) * D, p.pos.z + Math.cos(i * .785) * D)) o++; if (o < (tard ? 4 : 6)) return; const id = eau ? C.eau : C.terre; if (!id) return;
      let b = null, bd = C.loin[1] + 6; for (const q of this.beasts) if (q.d.id === id && !q.eaten && !q.dead && !q.scene && q.state !== 'corpse' && q.dist > C.loin[0] - 3 && q.dist < bd && this.zoneOK(q, p.pos)) { bd = q.dist; b = q; }
      if (!b) { if ((T.ess = (T.ess ?? 0) - dt) > 0) return; T.ess = .4; const d = this.stage.spawn.find(d => d.id === id); b = d && this.pres(d, C.loin[0], C.loin[1], true); if (!b) return; }
      if (!this.zoneOK(b, p.pos)) return; T.b = b; T.ph = 'averti'; T.t = C.averti ?? 1.2; T.n++; T.px = 0; b.fear = 0; b.state = 'wander'; T.L.push({ t: +tv.toFixed(1), id, d: +b.dist.toFixed(1), min: 99 }); b.c.act?.('roar', T.t); this.sfx('roar', { size: 1 }); this.emit('traque', b);
      for (const q of this.beasts) if (q.role === 'prey' && !q.d.make && Math.hypot(q.pos.x - b.pos.x, q.pos.z - b.pos.z) < 9) { q.state = 'flee'; q.t = 1.6; } return; }
    const b = T.b, K = T.L.at(-1); if (!b || b.dead || b.eaten || b.scene || !this.beasts.includes(b)) { T.b = null; K.fin = 'perdue'; T.n--; T.ph = 'attend'; T.go = tv + 3; return; }
    T.t -= dt; const a = Math.atan2(p.pos.x - b.pos.x, p.pos.z - b.pos.z); K.min = Math.min(K.min, +b.dist.toFixed(1));
    if (T.ph === 'averti') { b.trq = { ph: 'averti', yaw: a, sp: b.dist > 7 ? 2.2 : 0, turn: 5 }; if (T.t <= 0) { T.ph = 'charge'; T.t = C.dur ?? 5; T.hp = b.hp; this.kick(.2); this.emit('chase', b); } return; }
    const lead = clamp(b.dist / 12, 0, .45), w = Math.atan2(p.pos.x + p.vel.x * lead - b.pos.x, p.pos.z + p.vel.z * lead - b.pos.z), k = lerp(C.v?.[0] ?? 1.08, C.v?.[1] ?? 2, smooth(3, 10, b.dist)); b.trq = { ph: 'charge', yaw: w, sp: b.stun > 0 ? 0 : p.maxSp * k, turn: C.tourne ?? 2.1 };
    if (C.pierres && b.hp < T.hp) { T.px += T.hp - b.hp; T.hp = b.hp; if (!(T.st2 > tv)) { b.stun = .6; T.st2 = tv + 1.2; } if (T.px >= C.pierres) return this._finTraque('pierres'); }
    const r = C.refuge?.(this) ?? (!this.zoneOK(b, p.pos) || this.world.bosquet?.(p.pos.x, p.pos.z, .5) ? 'refuge' : null); if (r) return this._finTraque(r); if (p.hidden) return this._finTraque('seme');
    if (b.dist < p.len * .32 + b.len * .42) { b.c.act?.('bite', .5); if (p.inv <= 0) { this.hurt(C.dmg ?? b.d.dmg ?? 1, b); p.slow = .6; this.serie.n = 0; for (const q of this.beasts) if (q.role === 'prey' && q.dist < 12 && !q.scene) { q.state = 'flee'; q.t = 2.4; q.stam = 2; } this._finTraque('mordu'); } return; }
    if (T.t <= 0) this._finTraque('seme'); },
  /** pendant une scène et pendant la première chasse, on est blessé, on ne meurt pas */
  intouchable() { return !!this.scn || ['averti', 'charge'].includes(this.trq?.ph) && this.trq.n <= 1; }
};

