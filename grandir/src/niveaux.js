// Les trois niveaux : décor, corps du joueur, et tout ce qui se mange (ou te mange), du plus petit au plus gros.
import merMicrobes from './worlds/mer_microbes.js'; import cambrien from './worlds/cambrien.js'; import recif from './worlds/recif.js';
import { cellule } from './creatures/heros.js'; import pikaia from './creatures/pikaia.js'; import eus from './creatures/eusthenopteron.js';
import { Chapelet, Batonnet, Spiro, Cilie } from './creatures/cellules.js'; import * as C from './creatures/cambrien.js'; import * as D from './creatures/devonien.js';

/** len : taille au monde. k : silhouette (un ver long et fin compte moins). On avale ce dont len×k ≤ ta taille.
 *  n : [au début, à la fin]. mord : attaque plus petit que lui. fond : vit au sol. chef : la grosse bête du niveau. */
export const NIVEAUX = [
  { monde: merMicrobes, son: 'eucaryote', heros: cellule, date: '−1,5 milliard d’années', nom: 'Une goutte d’eau de mer', phrase: 'Tu es une cellule. Avale ce qui est plus petit que toi.', grain: ['#ffd37a', .13], brume: '#12404a', vmax: 5.6, corps: 1, mesure: [.05, .6, 'mm'],
    betes: [
      { nom: 'Bacille', make: () => new Batonnet(), len: [.5, .72], k: .8, n: [18, 8], v: 1.7, col: '#ffc79a' },
      { nom: 'Chapelet', make: () => new Chapelet(), len: [1.05, 1.5], k: .82, n: [8, 9], v: 1.5, col: '#a8f0dc' },
      { nom: 'Spirille', make: () => new Spiro(), len: [2.0, 2.9], k: .68, n: [4, 9], v: 2.9, col: '#f0c4ec' },
      { nom: 'Petit cilié', make: () => new Cilie(), len: [2.2, 2.8], k: .92, n: [3, 6], v: 3.5, mord: true, col: '#ffb09a' },
      { nom: 'Grand cilié', make: () => new Cilie({ col: '#7f4fc0', col2: '#24103f' }), len: [4.6, 4.6], k: 1, n: [1, 1], v: 4.4, mord: true, chef: true, col: '#d9b0ff' } ] },
  { monde: cambrien, cote: -1, son: 'pikaia', heros: pikaia, date: '−508 millions d’années', nom: 'La mer du Cambrien', phrase: 'Te voilà avec un dos et une queue. Et tout petit, à nouveau.', grain: ['#ffa850', .14], brume: '#2f7f8c', vmax: 6.2, corps: 1.4, mesure: [.8, 6, 'cm'],
    betes: [
      { nom: 'Waptia', spec: C.waptia, res: 48, len: [.52, .72], k: .9, n: [20, 9], v: 2.7, banc: true, col: '#ffb070' },
      { nom: 'Marrella', spec: C.marrella, res: 52, len: [.9, 1.15], k: .95, n: [10, 11], v: 2.6, col: '#d8a8ff' },
      { nom: 'Hallucigenia', spec: C.hallucigenia, res: 60, len: [1.4, 1.8], k: .85, n: [5, 8], v: 1.0, fond: true, col: '#ffd0a0' },
      { nom: 'Trilobite', spec: C.trilobite, res: 40, len: [1.9, 2.4], k: .95, n: [3, 8], v: 1.7, fond: true, col: '#ffe6b0' },
      { nom: 'Opabinia', spec: C.opabinia, res: 70, len: [2.6, 3.0], k: .92, n: [3, 6], v: 3.8, mord: true, col: '#ffc0a0' },
      { nom: 'Anomalocaris', spec: C.anomalocaris, res: 84, len: [5.0, 5.0], k: 1, n: [1, 1], v: 4.8, mord: true, chef: true, col: '#ff9a70' } ] },
  { monde: recif, son: 'eusthenopteron', heros: eus, date: '−375 millions d’années', nom: 'Le grand récif', phrase: 'Tu as des mâchoires. Sers-t’en.', grain: ['#ffb648', .15], brume: '#2a7fa8', vmax: 7, corps: 1.25, mesure: [12, 160, 'cm'],
    betes: [
      { nom: 'Acanthodien', spec: D.acanthodien, res: 44, len: [.6, .85], k: .85, n: [22, 10], v: 3.3, banc: true, col: '#e6f2f5' },
      { nom: 'Ammonoïde', spec: D.ammonoide, res: 60, len: [1.05, 1.35], k: 1, n: [9, 10], v: 2.2, col: '#f0d0a0' },
      { nom: 'Bothriolepis', spec: D.bothriolepis, res: 64, len: [1.9, 2.3], k: .85, n: [4, 8], v: 2.2, fond: true, col: '#e8b070' },
      { nom: 'Orthocône', spec: D.orthocone, res: 64, len: [2.7, 3.3], k: .78, n: [2, 7], v: 3.2, col: '#f0d0a0' },
      { nom: 'Euryptéride', spec: D.eurypteride, res: 70, len: [2.8, 3.2], k: .9, n: [3, 6], v: 4.0, mord: true, fond: true, col: '#e0a860' },
      { nom: 'Dunkleosteus', spec: D.dunkleosteus, res: 76, len: [6.0, 6.0], k: 1, n: [1, 1], v: 5.4, mord: true, chef: true, col: '#bfe0ff' } ] },
];
/** les morceaux de corps qu'on gagne ; le dessin change avec l'espèce, l'effet reste le même */
export const PARTIES = {
  machoire: { effet: 'Tu avales des proies plus grosses', nom: ['Crochets', 'Longs tentacules', 'Crocs'] },
  muscles: { effet: 'Tu nages plus vite', nom: ['Grands flagelles', 'Grandes voiles', 'Nageoires géantes'] },
  peau: { effet: 'Une vie de plus, et qui te mord se blesse', nom: ['Piquants', 'Plaques dorsales', 'Cuirasse d’os'] },
  metabo: { effet: 'Chaque bouchée te fait grossir davantage', nom: ['Gros ventre', 'Branchies en panache', 'Ventre large'] },
};
