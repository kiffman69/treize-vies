// Jouer bien rapporte (v14) : coup parfait, série qui multiplie, repas sous la menace, esquive, toute-puissance, fantôme de ta meilleure vie. Ajouté au Jeu par game.js.
// Principe : la main lente finit toujours sa vie comme avant ; la main adroite mange deux à trois fois moins souvent pour le même résultat.
import * as THREE from '../../vendor/three.module.js';
import { clamp, lerp, smooth, damp, angDiff } from './noise.js';
/** fenêtre du coup parfait (s avant la morsure), anneau visible (s avant), pardon (s après), durée de la toute-puissance, défi après une esquive */
export const FEN = .26, VOIR = 1.0, PARDON = .13, PUISSANCE = 8, DEFI = 5;
const v = new THREE.Vector3(), OR = '#ffc53d';
let texA = null; const anneau = () => { if (!texA) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.lineWidth = 9; x.strokeStyle = '#fff'; x.beginPath(); x.arc(128, 128, 118, 0, 7); x.stroke(); texA = new THREE.CanvasTexture(c); } const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texA, transparent: true, depthWrite: false, depthTest: false, fog: false })); s.userData.noReflect = true; s.renderOrder = 30; return s; };

export const Adresse = {
  _adresseNeuve() { this.vis = null; this.visN = null; this.defiT = -9; this.dern = null; this.tot = -9; this.fant = this.ui.carnet?.d?.[this.story.id]?.f ?? null; this.trace = [0]; this.puisD = 0; this.puisN = 0; this.ui.puissance?.(0, 0); this.anS?.removeFromParent(); this.anS = null; Object.assign(this.bilan, { parf: 0, esq: 0 }); },
  /** le coup parfait existe-t-il dans cette vie ? (ni la toute première, qui apprend à bouger, ni le moustique, ni Lyon) */
  adroit() { const s = this.story?.id; return this.state === 'play' && !this.scn && !this.player.scene && !['molecule', 'moustique', 'toi'].includes(s) && !!this.gab && !this.stage.regle; },
  get puissant() { return this.orT > this.t; },
  /** on mange à côté de ce qui peut te tuer, ou juste après l'avoir esquivé */
  menace() { return this.defiT > this.t || !!this.danger && this.danger.dist < 9 + this.player.len * 1.5; },
  /** appelé pour chaque bête comestible à chaque image : D = distance à la bouche, rr = distance où elle se mange */
  _vise(b, D, rr, dt) {
    if (dt <= 0) return; const e = b._vD === undefined ? 0 : (b._vD - D) / dt; b._vD = D; b._vC = damp(b._vC ?? 0, clamp(e, -20, 40), 14, dt); if (b.state === 'corpse' || b.hang) return; const p = this.player, a = Math.abs(angDiff(p.yaw, Math.atan2(b.pos.x - p.pos.x, b.pos.z - p.pos.z))); if (a > 1.1 || b._vC < .4) return;
    const eta = (D - rr) / b._vC, N = this.visN; if (eta < VOIR && (!N || eta < N.eta)) this.visN = { b, eta: Math.max(0, eta) }; },
  /** fin de la boucle des bêtes : la cible de cette image, son anneau */
  _anneau(dt) {
    const C = this.vis = this.adroit() ? this.visN : null; this.visN = null; const p = this.player; let S = this.anS; if (!C) { if (S) { S.material.opacity = damp(S.material.opacity, 0, 16, dt); if (S.material.opacity < .02) S.visible = false; } return; }
    if (!S) { S = this.anS = anneau(); S.material.opacity = 0; this.scene.add(S); } const b = C.b, bon = C.eta <= FEN, u = clamp((C.eta - FEN) / (VOIR - FEN)), T = Math.max((b.taille || b.len) * 1.25, p.len * .22); S.visible = true; S.position.copy(b.pos); if (b.role !== 'item' && b.mode !== 'swim') S.position.y += b.len * .2; S.scale.setScalar(T * lerp(1, 2.5, u) * (bon ? 1.06 : 1)); S.material.color.set(bon ? OR : '#fff'); S.material.opacity = damp(S.material.opacity, bon ? 1 : .5 * (1 - u * .75), bon ? 40 : 14, dt);
    if (!this.bilan.parf && (this.tv || 0) > 7 && !this.appris_?.has(this.story.id) && (this.appris_ ??= new Set()).size < 2) { this.appris_.add(this.story.id); this.ui.hint?.(this.ui.tact ? 'Anneau doré autour de ta proie : touche le bouton rond. Repas ×3.' : 'Anneau doré autour de ta proie : clic ou Espace. Repas ×3.', 6); } },
  /** le joueur presse : vrai si le coup est parfait (le pouvoir n'est alors pas dépensé) */
  coup() {
    if (!this.adroit()) return false; const d = this.dern; if (d && this.t - d.t < PARDON && !d.parf) { d.parf = true; this.gain(this._borne(d.v * 2), d.b.d); this._bravo(d.b, d.k * 3); return true; } /* un cheveu trop tard : compté quand même */
    const C = this.vis; if (!C || C.b.eaten || C.b.dead) return false; if (C.eta > FEN) { this.tot = this.t; return false; } if (this.t - this.tot < .3) return false; /* marteler le bouton ne marche pas */
    const b = C.b; if (b.role !== 'item' && b.hp > 1 && b.state !== 'corpse' && !this.petit(b) && !this.puissant) { this.player.biteT = .45; this.player.c.act?.('bite', .42); this.strike(b, 3); this._bravo(b, 3, 'coup'); if (b.hp <= 0) this.after(.2, () => !b.eaten && !b.dead && this.eat(b)); return true; }
    this.eat(b, true); return true; },
  _borne(x) { return Math.min(x, this.gab?.parf ?? (this.gab?.dose ? 16 : 20)); /* `parf` : plafond d'un seul repas dans cette vie, en % */ },
  /** ce que vaut ce repas : série, menace, coup parfait se multiplient entre eux */
  multi(b, parf) { if (!this.adroit()) return 1; const n = this.t - this.serie.t < this.serie.max ? this.serie.n : 0, s = 1 + .1 * clamp(n - 1, 0, 8), m = this.menace() && !this.puissant ? 2 : 1; this.kM = m; this.kS = s; return s * m * (parf ? 3 : 1); },
  _bravo(b, k, quoi) { const p = this.player; this.bilan.parf++; this.ui.coup?.(quoi ? 'Coup parfait' : 'Parfait', quoi ? '' : k); this.sfx('bell', { size: .5, vol: .55 }); this.mouth(v); this.fx.burst(v, { n: 22, color: OR, speed: 2.6, up: .5, size: .11, life: .6, spread: p.len * .1 }); this.fx.ring(p.pos, { r: p.len * 1.5, color: OR, dur: .45, alpha: .4 }); this.cam.coup = 1; if (!this.calme) { this.kick(.18); this.arret = Math.max(this.arret, .06); } },
  /** un prédateur a mordu dans le vide */
  esquive(b) { b.stun = 1.2; b.cd = 5; this.defiT = this.t + DEFI; this.bilan.esq++; this.ui.coup?.('Esquivé', '', `repas ×2 pendant ${DEFI} s`); this.sfx('clac', { size: 1 }); this.slowmo(.4, .22); this.fx.ring(this.player.pos, { r: this.player.len * 1.8, color: '#bfe3ff', dur: .5, alpha: .4 }); },
  /** proie dorée avalée : pendant huit secondes, c'est toi le danger */
  _puissance() { this.orT = this.t + PUISSANCE; this.puisN = 4; this.sfx('choir'); if (this.trq && this.trq.ph !== 'attend') this._finTraque('seme'); for (const b of this.beasts) if (['chase', 'charge'].includes(b.state)) { b.state = 'wander'; b.arme = 0; b.cd = 4; } },
  mangeTout(b) { const d = b.d; return this.puissant && ['prey', 'predator', 'neutral', 'geant'].includes(b.role) && d.edible !== false && !(d.crack && !b.open) && !this.estChef(d) && b.taille < this.player.taille * 2.4; },
  _adresse(dt) {
    const p = this.player, f = p.c.fx?.value, L = this.trace, s = Math.floor(this.tv || 0); while (L.length <= s && L.length < 400) L.push(Math.round(this.growth * 1000));
    const r = this.orT - this.t; if (r > 0) { this.puisD = 1; for (const b of this.beasts) if (b.role === 'predator' && b.dist < 26 + p.len) b.fear = Math.max(b.fear || 0, .4); if (f) { p.c.tint?.value.set(OR); f.y = damp(f.y, r < 3 ? .08 + .16 * (Math.sin(r * 14) > 0) : .2, 14, dt); } if (Math.random() < dt * 14) this.fx.burst(p.pos, { n: 1, color: '#ffd878', speed: .4, up: .7, size: .1, life: .9, spread: p.len * .5 }); const n = Math.ceil(r); if (n <= 3 && n < this.puisN) { this.puisN = n; this.sfx('beat'); } this.ui.puissance?.(r / PUISSANCE, n); }
    else if (this.puisD) { this._finPuissance(); this.sfx('no'); } },
  _finPuissance() { this.puisD = 0; const f = this.player?.c.fx?.value; if (f) f.y = 0; this.ui.puissance?.(0, 0); },
  /** secondes d'avance (> 0) sur ta meilleure vie, à taille égale ; null sans record */
  ecart() { const F = this.fant; if (!F?.length) return null; const g = this.growth * 1000; if (g < 15) return null; let i = F.findIndex(x => x >= g); if (i < 0) return null; const a = F[i - 1] ?? 0, t = i - 1 + (F[i] > a ? (g - a) / (F[i] - a) : 1); return t - (this.tv || 0); },
  /** où en était ta meilleure vie à la même seconde, 0..1 */
  fantome() { const F = this.fant; if (!F?.length) return null; const t = this.tv || 0, i = Math.min(F.length - 1, Math.floor(t)), a = F[i], b = F[i + 1] ?? 1000; return clamp((i >= F.length - 1 ? lerp(a, 1000, Math.min(1, t - i)) : lerp(a, b, t - i)) / 1000); }
};
