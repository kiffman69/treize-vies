// Carnet : ce que tu as mangé, vie par vie, et tes meilleures séries. Rien à remplir, rien à perdre.
import { STORY, TROUVAILLES } from '../story.js';
import { GABARITS } from '../core/gabarits.js';
import { h, memoire } from './dom.js';
/** espèces mangeables d'une vie, dans l'ordre des paliers */
export const especes = id => [...new Set(Object.values(GABARITS[id]?.p ?? {}).sort((a, b) => a[0] - b[0]).map(x => x[1]))];
export class Carnet {
  constructor(ui) { this.ui = ui; this.d = memoire.lire('carnet', {}) || {}; this.corps = h('div', { class: 'ca-c2' }); this.tete = h('p', {});
    this.el = h('section', { class: 'frise carnet', role: 'dialog', 'aria-label': 'Carnet' }, h('header', {}, h('h2', {}, 'Carnet'), this.tete, h('button', { type: 'button', class: 'lien', on: { click: () => this.ferme() } }, 'Fermer')), this.corps); }
  vie(id) { return this.d[id] ??= { e: [], s: 0, r: 0, o: 0 }; }
  _garde() { memoire.ecrire('carnet', this.d); }
  /** nouvelle espèce goûtée → true la première fois */
  mange(id, nom) { if (!id || !nom) return false; const V = this.vie(id); if (V.e.includes(nom)) return false; V.e.push(nom); this._garde(); return true; }
  /** trouvaille ramassée → nombre d'époques où tu as la tienne */
  trouve(id) { this.vie(id).f = 1; this._garde(); return Object.keys(TROUVAILLES).filter(k => this.d[k]?.f).length; }
  /** fin d'une vie : records → true si meilleure série */
  note(id, B) { if (!id || !B) return false; const V = this.vie(id), mieux = B.serie > V.s && V.s > 0; V.s = Math.max(V.s, B.serie); if (B.rev) V.r++; if (B.or) V.o++; this._garde(); return mieux; }
  ouvre() { const vu = this.ui.vu; this.retour = document.activeElement; let n = 0; const L = STORY.map((s, i) => [s, i]).sort((a, b) => b[0].ans - a[0].ans).map(([s, i]) => { const V = this.d[s.id], E = s.cachee ? [] : especes(s.id), Q = s.annexe ? null : TROUVAILLES[s.id]; if (!E.length && !V?.e?.length && !Q) return null; /* une vie qu'on ne joue plus n'apparaît que si tu l'as vécue */ const pris = E.filter(x => V?.e.includes(x)); for (const x of V?.e ?? []) if (!E.includes(x)) pris.push(x); n += pris.length; const connu = i <= vu || pris.length || V?.f;
      return h('li', { class: connu ? '' : 'non' }, h('b', {}, s.titre), h('p', {}, !connu ? 'Pas encore vécue' : [...pris.map(x => h('span', {}, x)), ...E.filter(x => !pris.includes(x)).map(x => h('i', {}, x))].flatMap((e, k) => k ? [', ', e] : [e])), Q && connu && h('p', { class: V?.f ? 'tr' : 'tr non' }, V?.f ? [h('span', {}, Q.nom + '. '), Q.dit] : 'Quelque chose est caché ici.'), h('em', {}, [V?.s > 1 && `série de ${V.s}`, V?.r && 'revanche prise', V?.o && 'proie dorée'].filter(Boolean).join(', '))); }).filter(Boolean);
    this.tete.textContent = n ? `${n} espèce${n > 1 ? 's' : ''} goûtée${n > 1 ? 's' : ''}. En gris, ce qu’il te reste à goûter.` : 'Rien pour l’instant. Il se remplit tout seul quand tu manges.'; { const T = Object.keys(TROUVAILLES), k = T.filter(x => this.d[x]?.f).length; this.tete.textContent += ` Trouvailles : ${k} sur ${T.length}.`; } this.corps.replaceChildren(h('ul', {}, L)); this.ouvert = true; this.el.classList.add('on'); this.el.scrollTop = 0; this.el.querySelector('button')?.focus({ preventScroll: true, focusVisible: false }); }
  ferme(sec) { if (!this.ouvert) return; this.ouvert = false; this.el.classList.remove('on'); if (!sec) this.retour?.focus?.({ preventScroll: true }); }
}
