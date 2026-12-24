// Grossir pour avaler plus gros : pour chaque vie, ce qu'on peut manger et à partir de quelle croissance (0..1).
// k = [taille de départ, taille finale] × celles de l'étape ; v = valeur des repas ; p = { id de spawn: [seuil, nom affiché] } ; max = plafond d'un repas (15 %) ; libre = ni plafond ni repas dégressifs.
// Un seuil > 0 rend comestible n'importe quel rôle (même un ancien prédateur, qui se met alors à fuir).
export const GABARITS = {
  molecule: { k: [.85, 1.35], v: 1.9, p: { grappe: [.25, 'Grappes'] } },
  luca: { k: [.8, 1.75], v: .92, p: { vesicule: [.12, 'Vésicules'], coque: [.27, 'Coques'], bacille: [.44, 'Bacilles'], phage: [.65, 'Virus'], rivale: [.83, 'Cellules rivales'] } },
  eucaryote: { k: [.85, 2.25], v: 1.25, p: { baton: [.13, 'Bâtonnets'], spiro: [.3, 'Spirales'], cilie2: [.62, 'Petits ciliés'], cilie: [.84, 'Grands ciliés'] } },
  pikaia: { k: [.8, 1.8], v: 1.0, p: { waptia: [.12, 'Waptia'], marrella: [.28, 'Marrella'], trilobite: [.45, 'Trilobites'], hallu: [.6, 'Hallucigenia'], wiwaxia: [.7, 'Wiwaxia'], opabinia: [.84, 'Opabinia'] } },
  eusthenopteron: { k: [.8, 1.7], v: 1.45, p: { ammonoide: [.14, 'Ammonoïdes'], orthocone: [.3, 'Orthocônes'], bothriolepis: [.45, 'Bothriolepis'], eurypteride: [.65, 'Scorpions de mer'] } },
  tiktaalik: { k: [.8, 1.75], v: .95, p: { petit: [0, 'Petits poissons'], trigo: [.12, 'Trigonotarbides'], mille: [.25, 'Mille-pattes'], bothrio: [.42, 'Bothriolepis'], scorp: [.6, 'Scorpions'], holo: [.83, 'Holoptychius'], holo2: [.83, 'Holoptychius'] } },
  dimetrodon: { k: [.8, 1.5], v: 1.1, p: { captorhinus: [0, 'Captorhinus'], enterre: [0, 'Jeunes Diplocaulus'], libellule: [.12, 'Meganeuropsis'], nageur: [.25, 'Diplocaulus'], eryops: [.42, 'Eryops'], edaphosaure: [.62, 'Edaphosaurus'], rival: [.83, 'Ton rival'] } },
  trex: { k: [.70, 1.3], v: 1.15, p: { ornithomimus: [0, 'Ornithomimus'], pachy: [.13, 'Pachycéphalosaures'], edmontosaurus: [.29, 'Edmontosaures'], triceratops: [.48, 'Tricératops'], ankylo: [.68, 'Ankylosaures'], rival: [.84, 'Le vieux T. rex'] } },
  purgatorius: { k: [.8, 1.4], v: 1.4, p: { graine: [0, 'Graines'], larve: [0, 'Larves'], scarabee: [.13, 'Scarabées'], phalene: [.28, 'Papillons de nuit'], scolo: [.44, 'Scolopendres'], lezard: [.62, 'Lézards'], serpenteau: [.82, 'Jeunes serpents'] } },
  ekembo: { k: [.66, 1.36], v: 1.3, p: { fruit: [0, 'Fruits'], tombe: [0, 'Fruits tombés'], insecte: [.1, 'Scarabées'], cameleon: [.24, 'Caméléons'], gros: [.38, 'Gros fruits'], rongeur: [.52, 'Rongeurs'], chevrotain: [.68, 'Chevrotains'], kichechia: [.84, 'Kichechia'] } },
  toumai: { k: [.62, 1.06], v: .8, p: { fruit: [0, 'Fruits'], pendu: [0, 'Fruits'], essaim: [.12, 'Termites'], termites: [.12, 'Termites'], oeufs: [.26, 'Œufs'], lievre: [.42, 'Lièvres'], jeune: [.60, 'Jeunes antilopes'], antilope: [.80, 'Antilopes'] } }, sapiens: { libre: true, k: [.97, 1.03], v: 1.5, p: { saumon: [.12, 'Saumons'], renne: [.28, 'Rennes'], cheval: [.48, 'Chevaux'] } }, toi: { p: {} }
};
/** applique la table aux définitions d'une étape (une seule fois) ; les champs de l'étape gardent la priorité si elle pose `palier` */
export function regler(s, id) {
  if (s._gab) return s._gab; const T = GABARITS[id] || { p: {} }, G = s._gab = { v: T.v ?? 1, max: T.max ?? 15, libre: T.libre, paliers: [] };
  if (T.k && !s.player.croit) { const l = s.player.len; s.player.len = [l[0] * T.k[0], l[1] * T.k[1]]; }
  const vus = new Set(); for (const d of s.spawn || []) { const t = d.palier ?? T.p[d.id]; if (!t) continue; d.palier = t; d.value ??= 9 + 16 * t[0]; if (vus.has(t[1])) continue; vus.add(t[1]); if (t[0] > 0) G.paliers.push({ g: t[0], nom: t[1] }); }
  G.paliers.sort((a, b) => a.g - b.g); return G;
}
