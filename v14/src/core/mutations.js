// Corps mutants : une espèce + les bonus choisis = une vraie variante sculptée (même code, autre corps).
// Dans une espèce : `traits: { muscles: { nom, effet } , … }` = bonus proposés quand on DEVIENT cette espèce ;
// `build(c)` lit c.mut (ex. c.mut.muscles = 0..3) pour changer le corps ; `variante(mut) → {champs du spec à remplacer}` pour la peau (paint, glsl, col, anim…).
export const CLES = ['muscles', 'machoire', 'peau', 'sens', 'camouflage', 'metabo', 'rive', 'chenal', 'herbes', 'arbres'], MAX = 3;
/** compte les bonus d'une liste → { muscles: 2, … } */
export const compte = L => L.reduce((o, k) => (o[k] = (o[k] || 0) + 1, o), {});
/** variante d'une espèce ; renvoie l'espèce telle quelle si rien ne la change */
export function muter(spec, mut = {}) {
  if (!spec || spec.souche || !spec.traits) return spec; const m = {}; for (const k of CLES) if (mut[k] && (spec.traits[k] || spec.lit?.includes(k))) m[k] = Math.min(MAX, mut[k]);
  const s = Object.keys(m).map(k => k + m[k]).join('.'); if (!s) return spec; const C = spec._var ??= new Map(); if (C.has(s)) return C.get(s);
  const v = { ...spec, ...(spec.variante?.(m) || {}), id: spec.id + '~' + s, file: spec.file ?? spec.id, souche: spec, mut: m }; delete v._var; C.set(s, v); return v;
}
/** 'trex~muscles2.peau1' → ['trex', {muscles:2, peau:1}] (côté worker) */
export const lire = id => { const [b, s] = id.split('~'), m = {}; if (s) for (const q of s.split('.')) m[q.slice(0, -1)] = +q.slice(-1); return [b, m]; };
