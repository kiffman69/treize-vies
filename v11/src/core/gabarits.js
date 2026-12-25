// Grossir pour avaler plus gros : pour chaque vie, ce qu'on peut manger et à partir de quelle croissance (0..1).
// k = [taille de départ, taille finale] × celles de l'étape ; v = réglage fin de la valeur des repas (1 = ≈ 28 repas ; la valeur vient du palier et de la taille, voir plaisir.js) ; r = prédateur de la revanche ; p = { id de spawn: [seuil, nom affiché] } ; max = plafond d'un repas (15 %) ; libre = ni plafond ni repas dégressifs.
// Un seuil > 0 rend comestible n'importe quel rôle (même un ancien prédateur, qui se met alors à fuir).
export const GABARITS = {
  molecule: { verbe: 'attraper', k: [.85, 1.35], v: 1.35, p: { nA: [0, 'Nucléotides'], grappe: [.18, 'Grappes'], rival: [.46, 'Brins rivaux'] } },
  luca: { verbe: 'dissoudre', k: [.8, 1.75], v: 1.1, r: 'phage', p: { mol0: [0, 'Molécules'], vesicule: [0, 'Vésicules'], coque: [0, 'Coques'], bacille: [.2, 'Bacilles'], rivale: [.42, 'Cellules rivales'], phage: [.65, 'Virus', 'découper'] } },
  eucaryote: { k: [.85, 2.25], v: 1, r: 'cilie', p: { chapelet: [0, 'Chapelets'], baton: [0, 'Bâtonnets'], spiro: [.2, 'Spirales'], cilie2: [.42, 'Petits ciliés'], cilie: [.7, 'Grands ciliés'] } },
  pikaia: { k: [.8, 1.8], v: 1.1, r: 'jeune', p: { plancton: [0, 'Plancton'], waptia: [0, 'Waptia'], marrella: [0, 'Marrella'], ver: [0, 'Ottoia'], trilobite: [.28, 'Trilobites'], hallu: [.42, 'Hallucigenia'], wiwaxia: [.5, 'Wiwaxia'], opabinia: [.58, 'Opabinia'], jeune: [.7, 'Jeune Anomalocaris'] } },
  eusthenopteron: { k: [.8, 2.2], v: 1.25, r: 'dunk', p: { trilobite: [0, 'Trilobites'], ammonoide: [0, 'Ammonoïdes'], orthocone: [.2, 'Orthocônes'], bothriolepis: [.36, 'Bothriolepis'], eurypteride: [.54, 'Scorpions de mer'], dunk: [.72, 'Dunkleosteus'] } },
  tiktaalik: { k: [.8, 1.75], v: 1.2, r: ['holo', 'holo2'], p: { petit: [0, 'Petits poissons'], trigo: [0, 'Trigonotarbides'], mille: [0, 'Mille-pattes'], bothrio: [.28, 'Bothriolepis'], scorp: [.5, 'Scorpions'], holo: [.7, 'Holoptychius'], holo2: [.7, 'Holoptychius'] } },
  dimetrodon: { k: [.8, 1.6], v: 1.12, r: 'rival', p: { captorhinus: [0, 'Captorhinus'], echoue: [0, 'Poissons échoués'], enterre: [0, 'Jeunes Diplocaulus'], libellule: [0, 'Meganeuropsis'], nageur: [.12, 'Diplocaulus'], eryops: [.32, 'Eryops'], rival: [.70, 'Ton rival'], edaphosaure: [.52, 'Edaphosaurus'] } },
  trex: { k: [.70, 1.4], v: 1, r: 'rival', p: { bebe: [0, 'Nouveau-nés'], ornithomimus: [0, 'Ornithomimus'], pachy: [.15, 'Pachycéphalosaures'], edmontosaurus: [.30, 'Edmontosaures'], triceratops: [.45, 'Tricératops'], rival: [.70, 'Le vieux T. rex'], ankylo: [.58, 'Ankylosaures'] } },
  moustique: { libre: true, p: {} }, /* une mission, pas un repas : l'étape règle elle-même sa jauge */
  purgatorius: { k: [.9, 1.55], v: 1, r: ['serpent', 'serpenteau'], p: { moustique: [0, 'Moustiques'], baie: [0, 'Baies'], larve: [0, 'Larves'], scarabee: [.10, 'Scarabées'], phalene: [.26, 'Papillons de nuit'], scolo: [.41, 'Scolopendres'], lezard: [.55, 'Lézards'], serpenteau: [.68, 'Les serpents'], serpent: [.68, 'Les serpents'] } },
  ekembo: { k: [.66, 1.4], v: 1.18, r: 'kichechia', p: { fruit: [0, 'Fruits'], tombe: [0, 'Fruits tombés'], insecte: [0, 'Scarabées'], cameleon: [0, 'Caméléons'], gros: [.10, 'Gros fruits'], rongeur: [.24, 'Rongeurs'], chevrotain: [.46, 'Chevrotains'], kichechia: [.70, 'Kichechia'] } },
  toumai: { k: [.62, 1.08], v: 1.12, p: { fruit: [0, 'Fruits'], pendu: [0, 'Fruits'], essaim: [0, 'Termites'], termites: [0, 'Termites'], oeufs: [0, 'Œufs'], lievre: [.18, 'Lièvres'], jeune: [.42, 'Jeunes antilopes'], antilope: [.76, 'Antilopes'] } }, sapiens: { libre: true, k: [.97, 1.03], v: 1.5, p: { lievre: [0, 'Lièvres'], saumon: [.12, 'Saumons'], renne: [.28, 'Rennes'], cheval: [.48, 'Chevaux'] } }, toi: { p: {} }
};
/** applique la table aux définitions d'une étape (une seule fois) ; les champs de l'étape gardent la priorité si elle pose `palier`.
 *  chef = prédateur principal de la vie (la revanche) : `r: 'id'` ou `r: ['id1','id2']` dans la table, sinon le plus haut palier parmi les prédateurs. */
export function regler(s, id) {
  if (s._gab) return s._gab; const T = GABARITS[id] || { p: {} }, G = s._gab = { v: T.v ?? 1, max: T.max ?? 15, libre: T.libre, paliers: [], table: T.p, chef: null };
  if (T.k && !s.player.croit) { const l = s.player.len; s.player.len = [l[0] * T.k[0], l[1] * T.k[1]]; }
  const vus = new Set(); for (const d of s.spawn || []) { const t = d.palier ?? T.p[d.id]; if (!t) continue; d.palier = t; d.value ??= 9 + 16 * t[0]; if (vus.has(t[1])) continue; vus.add(t[1]); if (t[0] > 0) G.paliers.push({ g: t[0], nom: t[1], verbe: t[2] ?? T.verbe }); }
  G.paliers.sort((a, b) => a.g - b.g); if (T.libre) return G;
  let L = T.r ? [].concat(T.r) : (s.spawn || []).filter(d => d.role === 'predator' && d.palier?.[0] > 0 && d.edible !== false).sort((a, b) => b.palier[0] - a.palier[0]).map((d, _, A) => d.palier[1] === A[0].palier[1] ? d.id : null).filter(Boolean); const t = L.length && ((s.spawn || []).find(d => d.id === L[0])?.palier ?? T.p[L[0]]), q = t && G.paliers.find(x => x.nom === t[1]); if (q) { q.ids = L; G.chef = q; } return G;
}
