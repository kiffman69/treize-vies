// La lignée : ce que la partie retient de chaque vie (une clé par vie), et ce que le corps suivant en garde. Aucun nom de bonus, aucun chiffre caché : seulement des corps.
import { STORY, FIN } from '../story.js';
import { compte, MAX } from './mutations.js';
/** les vies qui bifurquent, et leurs deux façons de vivre */
export const VOIES = { molecule: ['ample', 'serre'], tiktaalik: ['rive', 'chenal'], toumai: ['herbes', 'arbres'] };
export const TRAITS = ['muscles', 'machoire', 'peau', 'sens', 'camouflage', 'metabo'];
/** vie jouée → vies dont son corps porte la marque. Absents = rien (T. rex, moustique : une autre branche ne lègue rien) */
export const PORTE = { luca: ['molecule'], eucaryote: ['luca'], eusthenopteron: ['eucaryote'], tiktaalik: ['eusthenopteron'], dimetrodon: ['tiktaalik'], toumai: ['dimetrodon'], sapiens: ['toumai'], toi: ['tiktaalik', 'toumai'] };
/** corps déjà sculptés pour LUCA */
export const ALIAS = { ample: { muscles: 1 }, serre: { peau: 1 } };

const rang = id => STORY.findIndex(s => s.id === id), HERITEES = new Set(Object.values(PORTE).flat()), objet = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
const connue = (id, k) => HERITEES.has(id) && typeof k === 'string' && (VOIES[id] ?? TRAITS).includes(k), ajoute = (m, o) => { for (const k in o) m[k] = Math.min(MAX, (m[k] || 0) + o[k]); return m; };
/** ce qu'une clé fait au corps : une voie au niveau 1, un trait au niveau 2 */
const marque = (id, k) => !connue(id, k) ? {} : ALIAS[k] ?? { [k]: VOIES[id] ? 1 : 2 };
/** adresse d'essai : ?voie=tiktaalik:chenal,toumai:herbes et ?envie=rive */
const adresse = () => { try { const q = new URLSearchParams(location.search), lig = {}; for (const x of (q.get('voie') || '').split(',')) { const [id, k] = x.split(':'); if (connue(id, k)) lig[id] = k; } return { lig, envie: q.get('envie') || null }; } catch { return { lig: {}, envie: null }; } };

/** sauvegarde → la lignée des seules vies d'indice < i, clés connues, faits chiffrés ; vieille partie ou `lig` abîmée → {} */
export function lire(s, i) {
  const lig = {}, faits = {}, avant = id => { const n = rang(id); return n >= 0 && n < i; };
  for (const [id, k] of Object.entries(objet(s?.lig))) if (avant(id) && connue(id, k)) lig[id] = k;
  for (const [id, f] of Object.entries(objet(s?.faits))) if (avant(id)) { const n = Object.fromEntries(Object.entries(objet(f)).filter(([, x]) => Number.isFinite(x))); if (Object.keys(n).length) faits[id] = n; }
  return { lig, faits };
}
const pour = (s, i) => { const A = adresse(), L = lire(s, i); return { lig: { ...A.lig, ...L.lig }, faits: L.faits, envie: s?.envie ?? A.envie }; };
/** pose la lignée de la sauvegarde s à l'entrée de la vie i : dans boot (avant enter), partir et accueil */
export const poser = (g, s, i) => { Object.assign(g, pour(s, i), { voie: null }); };
const trie = o => JSON.stringify(Object.entries(o ?? {}).sort(([a], [b]) => a < b ? -1 : 1).map(([k, v]) => [k, v && typeof v === 'object' ? trie(v) : v]));
/** la lignée en mémoire est-elle celle de s ? Sinon le monde déjà posé derrière le titre ne peut pas resservir */
export const pareil = (g, s, i) => { const p = pour(s, i); return trie(g.lig) === trie(p.lig) && trie(g.faits) === trie(p.faits) && (g.envie ?? null) === p.envie; };

/** les bonus d'une vieille partie (version 12) portés dans la vie j ; une autre branche garde seulement les siens */
const anciens = (g, j) => { if (!g.mutList?.length) return {}; return STORY[j]?.lien === 'detour' ? compte(g.mutList.filter((_, n) => g.mutVies?.[n] === j)) : g.bonusA(j); };
/** tout ce que porte le corps de la vie j : { rive: 1 }, { peau: 2 }… (à donner à muter ou à une fabrique) */
export const traits = (g, j) => { const m = { ...anciens(g, j) }; for (const v of PORTE[STORY[j]?.id] ?? []) ajoute(m, marque(v, g.lig?.[v])); return m; };

const hasard = L => L[Math.random() * L.length | 0], melange = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; };
/** cette vie est-elle précédée d'une vraie bifurcation ? Sinon son corps suivant est tiré au sort */
export const parVoie = id => !!PORTE[id]?.every(v => VOIES[v]);
/** où s'écrit le trait du petit tiré au sort en route vers la vie `id` (null : rien ne s'écrit) */
export const memoireDe = id => PORTE[id] && !parVoie(id) ? PORTE[id][0] : null;
/** les trois petits du passage i → j : [{ cle, mut, vit }]. `cle` vaut une voie, un trait, une combinaison ou 'neutre' ; `mut` est le corps complet (bonus d'une vieille partie compris) ; un seul a `vit: true` */
export function petits(g, i, j) {
  const id = STORY[j].id, base = anciens(g, j), un = (cle, plus = {}, vit = false) => ({ cle, mut: ajoute({ ...base }, plus), vit }), neutres = () => { const n = Math.random() * 3 | 0; return [0, 1, 2].map(k => un('neutre', {}, k === n)); };
  if (!PORTE[id]) return neutres();
  if (parVoie(id)) { // le neutre au milieu, les deux opposés aux bords, côtés tirés au sort
    const L = PORTE[id].filter(v => connue(v, g.lig?.[v])); if (!L.length) return neutres(); const autre = v => VOIES[v].find(k => k !== g.lig[v]), corps = f => L.reduce((m, v) => ajoute(m, marque(v, f(v))), {}), T = [un(L.map(v => g.lig[v]).join('.'), corps(v => g.lig[v]), true), un('neutre'), un(L.map(autre).join('.'), corps(autre))]; return Math.random() < .5 ? T : T.reverse(); }
  const P = g.stages[j]?.player, S = P?.spec?.traits ?? P?.morph?.traits ?? {}, T = melange(TRAITS.filter(k => S[k] && (base[k] || 0) < MAX)).slice(0, 2); if (T.length < 2) return neutres();
  const R = melange([...T.map(k => un(k, { [k]: 2 })), un('neutre')]); hasard(R).vit = true; return R;
}
/** tous les corps à sculpter d'avance pour le passage vers j : la voie n'est pas encore connue à 30 % de la vie */
export function possibles(g, j) { const id = STORY[j].id, base = anciens(g, j), L = [{ ...base }]; if (parVoie(id) && PORTE[id].length === 1) for (const k of VOIES[PORTE[id][0]]) L.push(ajoute({ ...base }, marque(PORTE[id][0], k))); return L; }

/** ce que l'écran final raconte : chaque phrase saute si sa donnée manque ; '' = rien à dire.
 *  → { titre, vecu, autre, bif: [{ vie, i, cle, autre, question }] } (bif : les vies où la lignée s'est séparée, dans l'ordre) */
export function recit(g) {
  const R = FIN.recit, L = g.lig ?? {}, F = g.faits ?? {}, a = connue('tiktaalik', L.tiktaalik) ? L.tiktaalik : null, b = connue('toumai', L.toumai) ? L.toumai : null, dit = (t, n) => t && Number.isFinite(n) && n > 0 ? t.replace('[n]', String(Math.round(n))) : '';
  const A = !a ? '' : dit(R.vecu[a], F.tiktaalik?.[{ rive: 'sortie', chenal: 'tronc' }[a]]), B = !b ? '' : dit(R.vecu[b === 'arbres' && !F.toumai?.perche ? 'arbresSol' : b], F.toumai?.groupe);
  return { titre: R.titre[[a, b].filter(Boolean).join('+')] ?? R.titre.rien, vecu: [A, B || (F.toumai?.groupe > 1 && F.toumai.perche ? dit(R.vecu.arbres, F.toumai.groupe) : ''), F.sapiens?.prises > 1 ? dit(R.vecu.rennes, F.sapiens.prises) : ''].filter(Boolean).join(' '), autre: a ? R.autre[a] : '', bif: [['tiktaalik', a], ['toumai', b]].filter(x => x[1]).map(([vie, cle]) => ({ vie, i: rang(vie), cle, autre: VOIES[vie].find(k => k !== cle), question: R.question[cle] })) };
}
