# Modèles scannés — `src/modeles/`
Scans réels Poly Haven (CC0), allégés par `dev/blender/nature.py`. Galerie : `dev/modeles.html` ; dans un vrai décor, sans le modifier : `dev/modeles.html?monde=cretace`. 18 modèles, 6,7 Mo. Toutes les plantes viennent de scans, mais les touffes d'herbe, deux fougères et le sapin sont **recomposés** (plusieurs touffes ou branches scannées réunies).

## S'en servir dans un monde
```js
import { poser } from '../modeles/charge.js';
// dans build(w), après w.terrain :
const pierres = place({ T, n: 24, R: 90, r0: 8, min: 4, sMin: .6, sMax: 1.6 });
poser(w, 'rochers_moussus', pierres, { sink: .15, align: T, tilt: .3 });
w.solid(pierres, 1);
poser(w, 'fougere', place({ T, n: 300, R: 60, min: .8 }), { loin: 55, sink: .02 });
```
`poser` ajoute le semis, choisit les niveaux de détail à chaque image, envoie les textures à la carte graphique et fait attendre `w.pret()` (6 s au plus). Rien ne rejette : fichier absent = avertissement + `repli`, ou à défaut un décor dessiné de même gabarit (roches, troncs, arbres : les collisions restent justes ; plantes basses simplement absentes). Sur téléphone, `poser` règle lui-même détail ×.6 et textures 512.

**Options** : `v:[0,2]` variantes permises · `ech` échelle (1 unité = 1 m ; `cendres` = 10) · `sink` enfoncement en mètres du modèle · `align: terrain`, `tilt` · `teinte:.18` écart clair/foncé entre exemplaires · `couleur:'#686460', force:.7` ramène la roche à la palette du monde en gardant la photo · `mousse:0..1`, `teinteMousse` · `vent` (0 = figé) · `grain:1` détail fin ajouté aux roches à moins de 12 m · `clair:1.5` luminosité du feuillage, `trans:1` lumière à travers les feuilles · `loin` distance d'affichage (m) · `detail` (.6 = bascule plus tôt) · `ombre:false` ou `'pres'` (ombre du niveau proche seulement) · `reflet:false` hors des reflets d'eau · `bois:'#hex'` teinte du tronc quand `couleur` ne vise que les feuilles · `clairLoin` luminosité des feuilles lointaines (à baisser si elles font des taches pâles) · `proche` fondu devant la caméra (arbres : oui d'office) · `hook: m => …` complète la matière (fonction nommée) · `repli: () => Object3D`.
Une fiche de semis accepte `{x,y,z,s,ry,r,v,rx,rz,sx,sy,sz}` (sortie de `place()`).

**Autres fonctions** : `semer(nom, items, o)` (sans monde : appeler `g.maj(camera)`), `objet(nom,{v,ech})` → un seul exemplaire, `modele(nom)` → géométries brutes, `charger([...])`, `reglerModeles({detail, aniso})` pour les téléphones.

## En place depuis le 24/12/2026
| Monde | Modèles |
|---|---|
| delta | rochers_moussus, troncs_morts, branches_mortes |
| permien | bloc_rouge, bloc_fauve, troncs_morts, branches_mortes, fougere |
| cretace | rochers_moussus, troncs_morts, fougere, sapin (fond) |
| cendres | bloc_fauve, branches_mortes, ecorces, fougere (poussent avec l'onde verte) |
| rusinga | rochers_moussus, troncs_morts, branches_mortes, fougere, arbuste |
| lisiere | bloc_ocre, branches_mortes, herbe_steppe, herbe_verte, arbuste, arbre_noueux |
| solutre | bloc_ocre, herbe_steppe, arbuste, arbre_feuillu, sapin |
| lyon | arbre_feuillu, arbre_noueux, arbuste, herbe_verte |

Ils remplacent les éléments dessinés : plus aucune herbe avant le Miocène, sauf les pousses de `cendres`. Les panneaux lointains (l2) pâlissent dans un sous-bois : monter `detail` (rusinga : 3) plutôt que d'assombrir.

## Quel modèle dans quel monde
| Modèle | Taille réelle | Variantes | Mondes | À savoir |
|---|---|---|---|---|
| bloc_ocre, bloc_fauve | 3,1 / 2,5 m | 1 | cambrien, recif (avec `couleur`), delta, permien, cretace, cendres, riviere, lisiere, solutre | ocre : granite clair ; fauve : brun, ton calmé. Enterrer de 25 % (`sink:.4`), incliner (`tilt:.35`) |
| bloc_rouge | 1,8 m | 1 | delta, permien, cretace, lisiere | grès rouge (roche brune du scan reteintée). Base en pointe : `sink:.28` |
| falaise_blocs | 8,3 m | 1 | permien, cretace, riviere, lisiere | dos ouvert : adosser au relief et noyer chaque bord de 0,5 à 1 m |
| falaise_strates | 5 m | 1 | permien, cretace, riviere, solutre | dos ouvert |
| falaise_cote | 41 m | 1 | delta, riviere, solutre, lyon | dos et bouts ouverts : noyer 1,5 à 2 m de chaque côté ; à garder à plus de 15 m du joueur |
| rochers_moussus | 2–3,4 m | 4 | delta, cretace, riviere, solutre, lyon | mousse peinte par le script sur les faces du dessus ; deux gris, deux bruns ; `sink` ≥ .25 |
| troncs_morts | 4 / 3 m | 2 | delta, permien, cretace, cendres, riviere, lisiere, solutre | |
| branches_mortes | 0,8–1,3 m | 3 | delta → lyon | |
| ecorces | 0,4–0,6 m | 4 | permien → solutre | |
| fougere | 0,55–0,9 m | 4 | permien, cretace, cendres, riviere, lyon | 14 à 20 frondes |
| herbe_verte | 0,3–0,4 m | 3 | riviere, lisiere, solutre, lyon | touffe d'environ 200 brins ; **jamais avant le Miocène du jeu** |
| herbe_steppe | 0,4–0,55 m | 3 | riviere, lisiere, solutre | blonde ; mêmes époques ; pas d'épis plumeux |
| arbuste | 1,7–2,3 m | 2 | riviere, lisiere, lyon | sert aussi de buisson avec `ech:.5` |
| sapin | 5,9–8,8 m | 2 | cretace (fond), solutre (rare, abrité) | branches du scan doublées pour un port plus fourni ; pas au Permien |
| arbre_noueux | 5 m | 1 | riviere, lisiere, lyon | |
| arbre_feuillu | 4,6 m | 1 | cretace, riviere, lisiere, lyon | |
| coquillage | 14 cm | 1 | aucun d'office | *Lambis*, mer tropicale depuis le Miocène : ni Cambrien, ni Dévonien, ni Solutré |

Retirés le 24/12/2026 car trop peu crédibles : souches, racines (buttes de terre), buisson (rameaux épars), bruyere (autre plante, sans fleurs).

Pas de fougère dans `delta` : au Dévonien ces frondes n'existent pas encore. Rien pour les trois mondes microscopiques.

## Règles
- 3 à 6 modèles par monde : environ 13 Mo de mémoire graphique par modèle en texture 1024, libérés en quittant le monde.
- Niveaux : l0 de près, l1 au-delà d'environ 11 rayons (roches) ou 24 (plantes, puis 3 profils photographiés), l2 = deux panneaux photo pour les arbres lointains.
- Appels de dessin : un par variante × niveau visible (× 2 pour les arbres), autant en ombre. Limiter `v` si le budget est serré.
- Un `.glb` contient des nœuds `v<variante>_l<niveau>`, +Y haut, origine au centre de la base.

## Refaire ou ajouter
`dev/blender/nature.sh <nom>` après avoir téléchargé le glTF 1k dans le dossier de travail. Cotes, budgets et sources : `dev/blender/nature_cotes.json` ; écarts mesurés avec les scans : `nature_mesures.json`.
