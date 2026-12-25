// Plaisir de jeu (v7) : ce qui se mange, ce que ça rapporte, les séries, la revanche, la proie dorée. Ajouté au Jeu par game.js.
import * as THREE from '../../vendor/three.module.js';
import { clamp, lerp, smooth, damp } from './noise.js'; import { barre } from '../stages/terre.js';
/** en dessous de ce rapport de silhouette, une bête a l'air petite : elle se mange, quel que soit son palier.
 *  .75 en largeur = un peu plus de la moitié de ta surface à l'écran ; au-dessus, l'œil hésite et le palier décide. */
export const PETIT = .75;
/** durée visée d'une vie (secondes de jeu) et temps de festin garanti après la revanche */
const VISEE = 52, FESTIN = 13;
const v = new THREE.Vector3(), rnd = (a, b) => a + (b - a) * Math.random(), TAU = Math.PI * 2, OR = '#ffc53d';
/** silhouette d'un corps rapportée à sa longueur : racine(longueur × seconde dimension) / longueur (une anguille compte moins qu'un crapaud) */
export function carrure(c) { const b = c.P?.bbox, e = c.P?.ext; if (!b || !e) return .62; const d = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z].sort((p, q) => q - p); return clamp(Math.sqrt(d[0] * d[1]) / e, .3, 1); }
let halo = null; const lueur = () => { if (!halo) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,214,120,.85)'); g.addColorStop(.35, 'rgba(255,180,60,.28)'); g.addColorStop(1, 'rgba(255,160,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); halo = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }); } const s = new THREE.Sprite(halo); s.userData.noReflect = true; s.renderOrder = 10; return s; };

export const Plaisir = {
  // ————— ce qui se mange
  /** nettement plus petit que toi, à l'œil */
  petit(b) { const p = this.player; return !!p && b.taille < p.taille * PETIT && !(this.growth < (this.gab?.chef?.g ?? 0) && this.estChef(b.d)); /* le chasseur de la vie attend sa revanche */ },
  /** à ta portée : palier atteint, ou simplement petit. Jamais un allié ni un figurant (`edible: false`) */
  prenable(b) { const d = b.d; if (d.edible === false || b.role === 'ally') return false; return !!d.palier && this.growth >= d.palier[0] || this.petit(b); },
  // ————— ce que ça rapporte (en % de la vie)
  /** petit gibier 2 à 3, gros gibier 4 à 7, revanche 3 à 10, proie dorée 7 ; l'allure de la vie règle le tout ; une proie devenue ridicule nourrit presque deux fois moins, jamais rien. `part` dans la définition impose une valeur ; vies `libre` : `value` de l'étape */
  valeur(b) {
    const d = b.d, G = this.gab, one = x => Array.isArray(x) ? rnd(x[0], x[1]) : x, m = 1 + .2 * (this.mut.metabo || 0); if (G.libre) return one(d.part ?? d.value ?? 7) * G.v * m; if (d.doree) return 7; if (this.vengeur(b)) return clamp((.87 - this.growth) * 100, 3, 10); /* il reste de quoi festoyer après */ const R = this.rv, s = this.t - (R?.t1 ?? this.t), fin = x => R?.fait && s < FESTIN ? clamp(Math.min(x, (1 - this.growth) * 100 / Math.max(1.2, (FESTIN - s) / 1.7)), .7, G.max) : clamp(x, 1.1, G.max); /* après la revanche, une douzaine de secondes de festin avant la fin */ if (d.part != null) return fin(one(d.part) * m); if (d.once && !d.palier) return one(d.value ?? 7);
    const t = d.palier?.[0] ?? 0, r = b.taille / this.player.taille; let x = lerp(2.5, 6, smooth(.05, .7, t)) * lerp(.85, 1.25, smooth(.15, .9, r)) * G.v * m; x *= lerp(1, .6, smooth(.25, .65, this.growth - t)) * this.allure(); return fin(x); },
  /** qui va trop vite gagne un peu moins par repas, qui traîne gagne un peu plus : une vie dure 40 à 65 s pour tout le monde, sans que manger devienne difficile */
  allure() { return lerp(1.4, .5, smooth(-.22, .2, this.growth - (this.tv || 0) / VISEE)); },
  /** plafond de la jauge : tant que la revanche n'est pas prise, la vie ne peut pas finir (une étape peut poser le sien) */
  plafond() { const s = this.stage?.plafond?.(this); if (s != null) return s; return this.gab?.chef && !this.rv?.fait ? .87 : 1; },
  /** appelé par eat() : série, micro-pause, coup de caméra, éclat à la mesure de la proie */
  savoure(b) {
    const p = this.player, B = this.bilan, S = this.serie, r = clamp(b.taille / p.taille, 0, 1.2); S.n = this.t - S.t < S.max ? S.n + 1 : 1; S.t = this.t; B.serie = Math.max(B.serie, S.n); B.repas = this.meals; const nom = b.d.palier?.[1] ?? b.d.nom; if (nom) B.noms.add(nom);
    this.sfx('eat', { size: b.len / p.len, serie: S.n }); if (r > .5 || this.vengeur(b)) this.sfx('festin', { size: r }); // le son monte d'un degré à chaque prise de la série
    const V = this.vengeur(b), g = b.d.doree || V; this.mouth(v); this.fx.burst(v, { n: 8 + 22 * r | 0, color: g ? OR : b.d.color ?? '#ffd9a0', speed: 1.1 + 2 * r, size: .07 + .09 * r, life: .5 + .3 * r, spread: p.len * .08 });
    if (r > .35 && !(this.slowT > 0)) this.arret = .03 + .06 * r; this.cam.coup = Math.max(this.cam.coup || 0, r > .3 ? r : .12); if (r > .55) this.kick(.12 + .25 * r); p.gonfle = 1; p.gk = .06 + .10 * r;
    if (S.n > 1 && S.n % 5 === 0) this.fx.ring(p.pos, { r: p.len * 1.6, color: '#ffd58a', dur: .6, alpha: .3 }); this.ui.serie?.(S.n, S.max);
    if (V) this._pris(b); else if (b.d.doree) this._or(b); },
  /** vitesse gagnée par une série en cours : +3 % par prise, 15 % au plus */
  elan() { const S = this.serie; return (this.t - S.t < S.max ? 1 + .03 * clamp(S.n - 1, 0, 5) : 1) * (this.orT > this.t ? 1.2 : 1); },
  // ————— la revanche
  vengeur(b) { return !!b.chef || !!this.rv && !this.rv.fait && this.estChef(b.d); },
  estChef(d) { const c = this.gab?.chef; return !!c && c.ids.includes(d.id); },
  /** le prédateur de la vie vient d'entrer dans tes cordes : on l'annonce, il hésite, il fuit, un repère le montre */
  vengeance(q) { this.rv = { nom: q.nom, t0: this.t, fait: false, b: null, t: 0, sec: 0 }; this.ui.revanche?.(q); this.sfx('revanche'); this.slowmo(.35, .7); this.kick(.35); const p = this.player; this.fx.ring(p.pos, { r: p.len * 2.6, color: OR, dur: .9, alpha: .28 }); this._cherche(true); },
  _cherche(force) { const R = this.rv; let best = null, bd = force ? 24 + this.player.len : 60; for (const b of this.beasts) if (this.estChef(b.d) && !b.eaten && !b.dead && b.state !== 'corpse' && b.d.edible !== false && b.dist < bd && !(force && this.voile(b))) { bd = b.dist; best = b; }
    if (!best) { const L = (this.stage.spawn || []).filter(d => this.estChef(d)), d = L[0]; if (d) best = this.pres(d, 11 + this.player.len, 18 + this.player.len, true); } if (best) { best.chef = true; if (force && best.dist < 45) best.hes = 1.2; } R.b = best; R.t = 1.5; R.sec = 0; },
  /** un gros obstacle le cache-t-il ? */
  voile(b) { const p = this.player.pos; return !!b.cache || barre(this, p.x, p.z, b.pos.x, b.pos.z); },
  /** huit secondes sans l'approcher : s'il est caché ou loin, il revient bien en vue ; s'il est devant toi, il s'essouffle */
  _rapproche(b) { const R = this.rv; v.copy(b.pos).project(this.camera); const vu = v.z < 1 && Math.abs(v.x) < .95 && Math.abs(v.y) < .95 && b.dist < 26 + this.player.len && !this.voile(b); R.sec = vu ? 3 : 0; b.las = this.t + 7; if (vu) { b.stun = Math.max(b.stun, .5); return; } const n = this.pres(b.d, 8 + this.player.len, 13 + this.player.len, true); if (n) { b.dead = true; b.chef = false; n.chef = true; n.las = this.t + 7; R.b = n; } },
  _pris(b) { const R = this.rv; b.chef = false; if (R) { R.fait = true; R.b = null; R.t1 = this.t; } this.savour = 1.7; this.bilan.rev = this.gab.chef?.nom ?? b.d.nom ?? null; this.revs = (this.revs || 0) + 1; const p = this.player; p.hp = p.hpMax; this.arret = 0; this.slowmo(.22, .6); this.kick(.7); this.cam.recul = 1; this.sfx('victoire'); this.fx.ring(p.pos, { r: p.len * 3, color: OR, dur: 1, alpha: .32 }); this.fx.burst(v, { n: 46, color: OR, speed: 3.4, up: 1, size: .15, life: .95, spread: p.len * .25 }); this.ui.trophee?.('Revanche prise', this.bilan.rev); this.emit('revanche', b); },
  // ————— la proie dorée : une par vie, facultative
  _doree() { const G = this.gab, s = this.stage; if (this.bilan.or !== null || G.libre || s.sansDoree || !G.paliers.length || this.growth < .22 || this.growth > .9) return; const L = (s.spawn || []).filter(d => ['prey', 'item'].includes(d.role) && !d.once && !d.placed && !d.crack && !d.hang && d.part == null && d.edible === undefined && d.mode !== 'air' && (d.palier?.[0] ?? 0) <= this.growth - .02 && this.growth >= (d.from ?? 0)); if (!L.length) return; this.bilan.or = false;
    L.sort((a, b) => (b.palier?.[0] ?? 0) - (a.palier?.[0] ?? 0)); const b = this.pres({ ...L[0], doree: true, n: 0, keep: 400, color: OR }, 12, 20, true); if (!b) { this.bilan.or = null; return; } this.or = b; this.orS = lueur(); this.scene.add(this.orS); this.sfx('bell'); this.ui.doree?.(b); },
  _or(b) { const p = this.player; this.bilan.or = true; this.orT = this.t + 5; p.hp = p.hpMax; this.sfx('bell'); this.kick(.25); this.fx.burst(v, { n: 34, color: OR, speed: 2.8, up: .8, size: .13, life: .9, spread: p.len * .2 }); this.fx.ring(p.pos, { r: p.len * 2.6, color: OR, dur: .8, alpha: .4 }); this.ui.trophee?.('Proie dorée', 'Cinq secondes de vitesse'); this.finOr(); },
  finOr() { this.orS?.removeFromParent(); this.orS = null; this.or = null; },
  /** pose une bête de définition d près du joueur (entre a et b mètres), plutôt dans le champ */
  pres(d, a, b, devant) { const p = this.player; for (let q = 0; q < 60; q++) { const w = devant ? this.cam.yaw + rnd(-1, 1) * (.5 + q * .05) : rnd(0, TAU), r = rnd(a, b) * (q > 40 ? 1.4 : 1), x = p.pos.x + Math.sin(w) * r, z = p.pos.z + Math.cos(w) * r, pt = { x, z }; if (Math.hypot(x, z) > this.world.R * .93 || !this.zoneOK({ d, len: Array.isArray(d.len) ? d.len[1] : d.len ?? d.r ?? 1 }, pt) || this.world.spawnOK && !this.world.spawnOK(x, z, d) || d.at && !d.at(x, z, this) || q < 48 && barre(this, p.pos.x, p.pos.z, x, z)) continue; return this.add(d, x, z); } return null; },
  /** à chaque image, en jeu */
  plaisir(dt) {
    const S = this.serie, R = this.rv; this.tv = (this.tv || 0) + dt; this._faim(dt); if (R && !R.fait && R.b && !R.b.dead && !R.b.eaten && this.gab?.chef) { const b = R.b, P = this.player; if (b.las > this.t) b.stam = Math.min(b.stam, 0); if (!(b.hes > 0)) { R.sec = b.dist < P.len * 1.5 + b.len * .5 + 1 ? Math.max(0, R.sec - dt) : R.sec + dt; if (R.sec > 8) this._rapproche(b); } } if (S.n && this.t - S.t >= S.max) { S.n = 0; this.ui.serie?.(0); } if (R && !R.fait && (R.t -= dt) <= 0 && (!R.b || R.b.dead || R.b.eaten || R.b.dist > 62)) { if (R.b && !R.b.eaten) R.b.dead = true; this._cherche(); }
    this._doree(); const o = this.or; if (o) { if (o.dead && !o.eaten) this.finOr(); else if (this.orS) { this.orS.position.copy(o.pos); if (o.role !== 'item' && o.mode !== 'swim') this.orS.position.y += o.len * .2; const k = .92 + .08 * Math.sin(this.t * 2.2); this.orS.scale.setScalar((o.role === 'item' ? o.len * 5 : o.len * 2.1) * k); if (Math.random() < dt * 9) this.fx.burst(o.pos, { n: 1, color: '#ffd878', speed: .25, up: .45, size: .08, life: 1.2, spread: o.len * .7 }); } } },
  /** jamais de désert : quatre secondes sans rien à manger à l'écran, et un petit groupe arrive devant toi */
  _faim(dt) { const N = this.nais ??= []; for (let i = N.length - 1; i >= 0; i--) { const n = N[i]; n.t += dt / .5; if (n.b.eaten || n.b.dead) { N.splice(i, 1); continue; } n.b.obj.scale.setScalar(n.s * smooth(0, 1, Math.max(.12, n.t))); if (n.t >= 1) N.splice(i, 1); }
    if ((this.fmT = (this.fmT ?? 0) - dt) > 0) return; this.fmT = .3; const G = this.gab, p = this.player; if (!G || G.libre || !G.paliers.length) return; const R = 13 + p.len * 3.2; let vu = false; for (const b of this.beasts) { if (b.dist > R || b.d.noAim || p.mode === 'ground' && b.pos.y - p.pos.y > p.len + 1.2 /* perché : ce n'est pas à portée */ || b.len < b.dist * .045 /* trop petit à cette distance pour qu'on le voie */ || !this.edible(b)) continue; v.copy(b.pos).project(this.camera); if (v.z < 1 && Math.abs(v.x) < .92 && Math.abs(v.y) < .92) { vu = true; break; } } this.fm = vu ? 0 : (this.fm || 0) + .3; if (this.fm < 3.6) return;
    const L = (this.stage.spawn || []).filter(d => ['prey', 'item'].includes(d.role) && !d.once && !d.placed && !d.crack && !d.hang && d.part == null && d.edible === undefined && d.mode !== 'air' && (d.palier?.[0] ?? 9) <= this.growth && this.growth >= (d.from ?? 0) && this.growth <= (d.until ?? 2)); if (!L.length) return; L.sort((a, b) => b.palier[0] - a.palier[0]); const d = L[Math.random() < .5 ? 0 : Math.random() * L.length | 0], n = d.palier[0] > .3 ? 2 : 4, a = this.pres(d, 6 + p.len, 10 + p.len * 1.4, true); this.fm = a ? 1.6 : 2.6; if (!a) return; N.push({ b: a, t: 0, s: a.obj.scale.x });
    for (let i = 1; i < n; i++) { const c = i * 2.4 + a.pos.x, e = .9 + a.len * .8, x = a.pos.x + Math.sin(c) * e, z = a.pos.z + Math.cos(c) * e; if (!this.zoneOK({ d, len: a.len }, { x, z }) || this.world.spawnOK && !this.world.spawnOK(x, z, d)) continue; const b = this.add(d, x, z); N.push({ b, t: 0, s: b.obj.scale.x }); } for (const q of N) q.b.obj.scale.setScalar(q.s * .02); },
  /** liseré : chaud = ça se mange, froid = trop gros, une demi-seconde quand tu t'y cognes, rouge = ça t'attaque ; fixe, plus marqué de près */
  lisere(b, ed, dt) { const f = b.c.fx.value, hot = b.state === 'chase' || b.state === 'charge'; if (b.d.doree) { b.c.tint.value.set(OR); f.y = damp(f.y, .3, 5, dt); f.w = damp(f.w, .28, 4, dt); f.x = damp(f.x, 0, 5, dt); return; }
    const pres = smooth(22, 7, b.dist - this.player.len * .5), gros = !ed && !hot && b.refus > this.t; b.c.tint.value.set(hot ? '#ff3b1f' : b.chef ? OR : ed ? '#ffdf96' : '#5f86ff'); f.y = damp(f.y, hot ? .3 : ed ? (b.chef ? .26 : .24) * pres : gros ? .34 : 0, gros ? 14 : 5, dt); f.x = damp(f.x, 0, 5, dt); }
};
