// Le récit : 13 vies (plus Purgatorius, montré mais jamais joué), dont 8 à la suite ; `annexe: true` = hors parcours, jouable depuis « Choisir une époque ». Un seul narrateur, tutoiement, phrases courtes. ans = années avant aujourd'hui.
//
// Champs de toujours (même sens, mêmes clés) : id, annexe, titre, latin, ans, date, lieu, lien, taille, intro, but, pouvoir, beats, danger, herite, traits.
//   taille : lue par evolve.js et echelle.js, format « nombre espace unité » (mm, cm, m) à ne pas changer.
//   beats : les clés déclenchent aussi du jeu (copie, rideau de poissons, étoile, éruption, station debout, grotte). Changer le texte, jamais la clé.
//   intro : une seule phrase, dite pendant l'arrivée. Deux pour la première vie, qui rend la main plus tard.
// Champs ajoutés, tous facultatifs (absent = l'écran se passe de la ligne) :
//   periode  nom de l'époque, en grand, toujours au même endroit : sur la planète, ou sur la fiche si la planète n'est pas montrée
//   monde    ce que la planète a de particulier, 6 mots au plus, sous la période
//   parente  ta parenté avec cet animal, à la place de LIENS[lien]
//   gener    générations depuis la vie précédente du parcours, ordre de grandeur estimé (après le T. rex : depuis Dimetrodon) ; sous le compteur d'années
//   fait     [[ans, texte]…] repères croisés pour ARRIVER à cette vie, 1,5 s chacun au moins ; remplace FAITS (ui.js)
//            un 3e élément 'part' : une autre branche se détache du corps, en bleu, au moment où la phrase s'affiche
//   dits     phrases dites une seule fois par g.dire(clé) : une phrase, [souris, doigt], ou { voie: { clé: phrase } } selon la façon de vivre
//   muet     aucune annonce du moteur : paliers, « Bientôt à ta taille », « trop gros », proie dorée, conseil de danger, revanche
//   nu       interface cachée jusqu'à g.ui.montre(…) ; attente = secondes avant de rendre la main
//   saut     [ce qui change, pourquoi] : pendant la métamorphose qui mène à cette vie
//   ferme    dit quand cette bête ferme les yeux pour la dernière fois ; regard = dit quand on ouvre les siens ; vision = ce que voit son œil (regard.js)
//   par      id d'une espèce de STORY montrée au passage (Purgatorius, entre le T. rex et Toumaï) ; cachee = jamais jouée ni listée
//   depart   [fichier, id] du corps d'où part la métamorphose, si ce n'est pas celui de la vie précédente
export const STORY = [
  { id: 'molecule', titre: 'Brin d’ARN', latin: 'Chimie, pas encore vie', ans: 4.3e9, date: '− 4,3 milliards d’années', lieu: 'Océan primitif', lien: 'ancetre', taille: '0,000 01 mm',
    periode: 'Hadéen', monde: 'Une Terre toute neuve', parente: 'Peut-être le tout début',
    nu: true, muet: true, attente: 1.9, intro: ['Peut-être le tout début.'],
    but: '', pouvoir: ['Attraction', 'Tes bases attirent leurs partenaires.'],
    beats: { .35: 'Tu te copies. Et parfois, tu te trompes.', .7: '' },
    dits: { avance: ['Z pour avancer.', 'Glisse le pouce.'], casse: 'L’eau bouillante te casse.', ample: { apres: 'Déplié, tu te copies mieux.' }, serre: { apres: 'Replié, tu tiens mieux.' } },
    danger: 'L’eau bouillante te casse.', herite: ['Ton ARN', 'Tes cellules en lisent en ce moment même.'], traits: { vitesse: 1, force: 0, sens: 0, ruse: 0 } },
  { id: 'luca', annexe: true, titre: 'LUCA', latin: 'Dernier ancêtre commun universel', ans: 4.2e9, date: '− 4,2 milliards d’années', lieu: 'Même océan', lien: 'ancetre', taille: '0,001 mm',
    periode: 'Hadéen', monde: 'De l’eau, presque partout', parente: 'L’ancêtre de tout ce qui vit',
    intro: ['Le fil a sa bulle : tu es une cellule, parmi beaucoup d’autres.'],
    but: 'Absorbe ce qui flotte. Fuis les virus, pour l’instant.', pouvoir: ['Propulsion', 'Une accélération brève.'],
    beats: { .3: 'Le chêne, la mouche, ta mère : tous viendront de toi, et de toi seule.', .75: 'Certaines de tes sœurs savent découper les virus. Ce sont elles qui restent.' },
    danger: 'Les virus te chassent.', herite: ['Ton code génétique', 'La laitue et toi, vous lisez le même.'], traits: { vitesse: 2, force: 1, sens: 1, ruse: 0 } },
  { id: 'eucaryote', annexe: true, titre: 'Cellule à noyau', latin: 'Eucaryote primitif', ans: 1.8e9, date: 'Vers − 1,8 milliard d’années', lieu: 'Mer peu profonde', lien: 'ancetre', taille: '0,05 mm',
    periode: 'Protérozoïque', monde: 'De l’oxygène, et des microbes', fait: [[2.4e9, 'L’oxygène envahit l’air']],
    intro: ['Deux milliards d’années de microbes. Puis une cellule qui avale les autres.'],
    but: 'Avale les bactéries. Cherche la dorée.', pouvoir: ['Engloutir', 'Tu aspires ce qui est devant toi.'],
    beats: { .3: 'Tu n’as pas de forme. Tu coules vers ta proie.', .55: 'La dorée respire l’oxygène. Avale-la.' },
    danger: 'Une cellule plus grosse a eu la même idée.', herite: ['Celle qui respire pour toi', 'Tes mitochondries, descendantes de la bactérie dorée. Elles te donnent ton énergie.', 'tes mitochondries'], traits: { vitesse: 1, force: 3, sens: 1, ruse: 1 } },
  { id: 'pikaia', annexe: true, titre: 'Pikaia', parente: 'Un cousin de ton ancêtre', latin: 'Pikaia gracilens', ans: 508e6, date: '− 508 millions d’années', lieu: 'Mer chaude', lien: 'cousin-proche', taille: '4 cm',
    periode: 'Cambrien', monde: 'La mer se remplit d’animaux', fait: [[575e6, 'Premiers grands corps mous']],
    intro: ['Autour, des yeux, des pinces, des carapaces. Toi, une corde dans le dos.'],
    but: 'Mange le plancton et les vers. Fuis les pinces.', pouvoir: ['S’enfouir', 'Tu disparais dans le sable.'],
    beats: { .35: 'Tu es mou, petit, et souple.', .7: 'Autour d’une corde comme la tienne, d’autres feront une colonne.' },
    danger: 'Anomalocaris chasse ici.', herite: ['Ta colonne vertébrale', 'Le cœur mou de tes disques vient de cette corde.'], traits: { vitesse: 3, force: 0, sens: 1, ruse: 3 } },
  { id: 'eusthenopteron', annexe: true, titre: 'Eusthenopteron', parente: 'Un cousin de ton ancêtre', latin: 'Eusthenopteron foordi', ans: 380e6, date: '− 380 millions d’années', lieu: 'Mer côtière', lien: 'cousin-proche', taille: '1,5 m',
    periode: 'Dévonien', monde: 'L’âge des poissons', gener: 'des milliards de générations', fait: [[52e7, 'La mer se remplit d’animaux']],
    regard: 'Tu ouvres de vrais yeux. Ils voient sans doute une couleur de plus que les tiens.', ferme: 'Tes yeux n’ont pas de paupières. Ta famille va en inventer.', vision: 'poisson',
    intro: ['Ton ancêtre exact, on ne l’a jamais retrouvé. Voici un de ses cousins.'],
    but: 'Chasse les bancs de poissons. Attaque de près.', pouvoir: ['Attaque éclair', 'Un coup de queue, et tu fonds.'],
    beats: { .35: 'Tu n’es presque plus celui qu’on mange.', .7: 'Un os, puis deux. Comme dans ton bras.' },
    danger: 'Dunkleosteus. Un jeune, et déjà une guillotine.', herite: ['Ton bras', 'Un os jusqu’au coude, deux jusqu’au poignet. Déjà dans cette nageoire.'], traits: { vitesse: 4, force: 3, sens: 2, ruse: 1 } },
  { id: 'tiktaalik', titre: 'Tiktaalik', parente: 'Un cousin de ton ancêtre', latin: 'Tiktaalik roseae', ans: 375e6, date: '− 375 millions d’années', lieu: 'Delta tropical', lien: 'cousin-proche', taille: '2 m',
    periode: 'Dévonien', monde: 'Les premières forêts', gener: 'des milliards de générations', fait: [[52e7, 'La mer se remplit d’animaux']],
    saut: ['Des nageoires qui portent', 'L’eau manque d’air et la rive grouille de proies. Ceux qui se hissent mangent sans doute mieux.'], regard: 'Des yeux sur le dessus du crâne. Hors de l’eau, tu vois bien plus loin.', ferme: 'Cligner des yeux : ça a sans doute commencé sur la rive.', vision: 'rive',
    muet: true, intro: ['Sur la rive, presque personne avec des os.'],
    but: 'Mange, grandis.', pouvoir: ['Se hisser', 'Un effort bref, sur terre ou dans l’eau.'],
    beats: { .4: '', .75: '' },
    dits: { air: 'Tu respires l’air.', rive: { scene: 'Il est venu trop loin.', fin: 'Devant toi, des forêts. Presque aucun gros animal.' },
      chenal: { lieu: 'Sous le tronc.', scene: 'Attends.', fin: 'On peut marcher sans sortir de l’eau.' } },
    danger: 'Les grands poissons chassent jusqu’au bord.', herite: ['Ton cou', 'Tu tournes la tête sans tourner le corps.'], traits: { vitesse: 2, force: 3, sens: 2, ruse: 2 } },
  { id: 'dimetrodon', titre: 'Dimetrodon', parente: 'Un cousin de ton ancêtre', latin: 'Dimetrodon limbatus', ans: 290e6, date: '− 290 millions d’années', lieu: 'Plaine rouge', lien: 'cousin-proche', taille: '3 m',
    periode: 'Permien', monde: 'Presque un seul continent', gener: 'environ 25 millions de générations', fait: [[32e7, 'Ta famille et celle du T. rex se séparent', 'part']],
    saut: ['L’œuf qui ne sèche plus', 'Avant, il fallait retourner pondre dans l’eau. Maintenant, toute la terre est à toi.'], regard: 'Tu vois peut-être aussi la nuit. Tes proies ne le savent pas.', vision: 'nuit',
    intro: ['Pas un dinosaure. Tu es plus proche d’un humain que d’un lézard.'],
    but: 'Chasse. Reste au soleil pour recharger ta voile.', pouvoir: ['Bain de soleil', 'La chaleur devient de la vitesse.'],
    beats: { .35: 'Ta voile te chauffe. Peut-être : on en débat encore.', .7: 'Dans 38 millions d’années, presque tout mourra. Ta famille passera de justesse.' },
    dits: { rive: { depart: 'Tes pattes te portent loin.' }, chenal: { depart: 'L’eau te porte.' } },
    danger: 'Un rival plus gros que toi rôde.', herite: ['Tes canines', 'Petites dents devant, longues sur les côtés. Ton sourire suit encore ce plan.'], traits: { vitesse: 3, force: 4, sens: 2, ruse: 1 } },
  { id: 'trex', titre: 'Tyrannosaure', latin: 'Tyrannosaurus rex', ans: 66.05e6, date: '− 66 millions d’années', lieu: 'Hell Creek, Amérique du Nord', lien: 'detour', taille: '12 m',
    periode: 'Crétacé', monde: 'Les continents s’écartent', depart: ['permien', 'captorhinus'], fait: [[230e6, 'Premiers dinosaures']],
    saut: ['Une autre branche', 'Le même ancêtre au départ. Mais eux deviennent des géants.'], regard: 'Une vue sans doute bien plus perçante que la tienne.', vision: 'rapace',
    intro: ['Une autre branche. Ta vraie famille se cache sous les feuilles.'],
    but: 'Grandis. Un vieux mâle tient ce territoire.', pouvoir: ['Gronder', 'Tout ce qui t’entend se fige.'],
    beats: { .3: 'Ta mâchoire broie les os.', .6: 'Une nouvelle étoile. Plus forte chaque soir.', .85: 'Tu n’as peur de rien. Tu as tort.' },
    danger: 'Prends le Tricératops par derrière.', herite: ['Une grand-mère en commun', 'Vous tenez vos os du bras du même animal, il y a 320 millions d’années.'], traits: { vitesse: 3, force: 5, sens: 4, ruse: 1 } },
  { id: 'moustique', titre: 'Moustique', aide: ['Vise à la souris. Z avance, E monte, A descend.', 'Glisse le pouce pour voler. Les flèches : monter, descendre.'], latin: 'Culicidae', ans: 66.02e6, date: '− 66 millions d’années', lieu: 'Hell Creek, le dernier soir', lien: 'detour', taille: '6 mm',
    periode: 'Le dernier soir', monde: 'Le dernier soir', parente: 'Une branche très lointaine', regard: 'Des centaines de petites lentilles. Flou, mais presque tout autour de toi.', vision: 'facettes',
    intro: ['Douze mètres de muscles. Et toi, tu cherches juste un endroit où piquer.'],
    but: 'Suis son souffle.', pouvoir: ['Piquer', 'Pose-toi là où le sang est chaud.'],
    beats: {},
    danger: 'Les libellules chassent en vol.', herite: ['Le gène de tes yeux', 'Le même gène lance la fabrication de ses yeux et des tiens. Il a plus de 500 millions d’années.'], traits: { vitesse: 5, force: 0, sens: 5, ruse: 3 } },
  { id: 'ekembo', annexe: true, titre: 'Ekembo', parente: 'Un cousin de ton ancêtre', latin: 'Ekembo nyanzae', ans: 18e6, date: '− 18 millions d’années', lieu: 'Au pied d’un volcan, Kenya', lien: 'cousin-proche', taille: '70 cm',
    periode: 'Miocène', monde: 'Des forêts et des singes', gener: 'environ 10 millions de générations', fait: [[25e6, 'Une erreur de copie, et plus de queue']],
    intro: ['Des mains qui serrent, des yeux devant, et plus de queue.'],
    but: 'Mange, grandis, et monte dès qu’on te chasse.', pouvoir: ['Bondir', 'Regarde une branche et saute.'],
    beats: { .3: 'Tu marches sur les branches, à plat sur tes paumes.', .55: 'Le volcan gronde. Ses cendres garderont tes os jusqu’à nous.' },
    danger: 'Kichechia, puis Anasinopa. Monte.', herite: ['Ta queue, disparue', 'Il en reste ton coccyx : quelques petites vertèbres soudées.'], traits: { vitesse: 3, force: 2, sens: 4, ruse: 4 } },
  { id: 'toumai', titre: 'Toumaï', parente: 'Un cousin de ton ancêtre', par: 'purgatorius', latin: 'Sahelanthropus tchadensis', ans: 7e6, date: '− 7 millions d’années', lieu: 'Lisière de forêt, Tchad', lien: 'cousin-proche', taille: '1,2 m',
    periode: 'Miocène', monde: 'En Afrique, forêts et savanes mêlées', gener: 'environ 10 millions de générations', fait: [[8e6, 'Ta branche et celle des chimpanzés se séparent', 'part']],
    saut: ['Les géants ont disparu', 'La petite bête des feuilles sort au grand jour. Sa famille grimpe aux arbres, puis se redresse.'], regard: 'Le rouge est revenu. Tes ancêtres de la nuit l’avaient perdu.', vision: 'rouge',
    muet: true, intro: ['Chez les tiens, certains marchent debout. On en débat encore.'],
    but: 'Mange, grandis.', pouvoir: ['Lancer', 'Une pierre, vers ce que tu regardes.'],
    beats: { .35: '', .7: '' },
    dits: { chasse: 'Grimpe, ou reste avec eux.', debout: 'Tu vois loin. On te voit de loin.',
      herbes: { scene: 'Approchez à plusieurs. Criez, lancez.', fin: 'Personne ici n’aurait pu, seul.' },
      arbres: { scene: 'Fais tomber tout ce que tu peux.', fin: 'Vous étiez cinq. Vous êtes cinq.' } },
    danger: 'Le machairodus, un félin à dents de sabre.', herite: ['Tes mains libres', 'Quand deux jambes suffisent pour marcher, les mains portent.'], traits: { vitesse: 2, force: 2, sens: 4, ruse: 5 } },
  { id: 'sapiens', titre: 'Homo sapiens', latin: 'Homo sapiens', ans: 35e3, date: '− 35 000 ans', lieu: 'Roche de Solutré, vallée de la Saône', lien: 'ancetre', taille: '1,75 m',
    periode: 'Paléolithique', monde: 'Un âge glaciaire', parente: 'Ton espèce', gener: 'environ 300 000 générations',
    fait: [[32e5, 'Lucy marche debout, petite tête'], [3e5, 'Sapiens en Afrique, d’autres humains ailleurs'], [47e3, 'Sapiens et Néandertal ont des enfants']],
    saut: ['Un cerveau trois fois plus gros', 'Des outils, du feu, de la viande cuite. Et des enfants qu’on élève longtemps, à plusieurs.'], regard: 'Du blanc autour de l’iris : les tiens voient où tu regardes.', vision: 'humain',
    intro: ['Pas de griffes, pas de crocs. Mais tu n’es jamais seul.'],
    but: 'Chasse avec ton clan. Le mammouth se gagne à plusieurs.', pouvoir: ['Sagaie', 'Ton clan t’imite.'],
    beats: { .35: 'Autour du feu, on se raconte la journée.', .7: 'Quelqu’un souffle de l’ocre sur sa main. On ne sait pas pourquoi.' },
    danger: 'Le lion des cavernes.', herite: ['Les histoires', 'Tu viens d’en suivre une.'], traits: { vitesse: 3, force: 2, sens: 3, ruse: 6 } },
  { id: 'toi', titre: 'Toi', latin: 'Homo sapiens, toujours', ans: 0, date: 'Aujourd’hui', lieu: 'Lyon', lien: 'ancetre', taille: '1,75 m',
    periode: 'Aujourd’hui', monde: 'Une seule sorte d’humains', parente: 'C’est toi', gener: 'environ 1 300 générations', fait: [[10500, 'On sème du blé'], [5200, 'On invente l’écriture']],
    saut: ['Le même corps, un autre monde', 'Ce qui change le plus, ce n’est plus ton corps. C’est ce que vous vous transmettez.'], regard: 'Ouvre les yeux.', vision: 'humain',
    intro: ['Même vallée. Presque le même corps.'],
    but: 'Marche jusqu’en haut de la colline.', pouvoir: ['Marcher', 'Tu as tout ton temps.'],
    beats: { .3: 'Ton repas ne court plus. Il est sous vitrine.', .65: 'Aucun de tes ancêtres n’est mort sans enfant. Pas un seul.' },
    dits: { rive: 'La Saône. Cette fois, tu restes au sec.', chenal: 'La Saône. Tu te demandes ce qui attend dessous.', herbes: 'Il t’a volé ton croissant.', arbres: 'Il attend que ça tombe.' },
    danger: '', herite: ['Tout le reste', ''], traits: { vitesse: 2, force: 1, sens: 2, ruse: 6 } },
  { id: 'purgatorius', cachee: true, titre: 'Purgatorius', latin: 'Purgatorius', ans: 65.9e6, date: '− 65,9 millions d’années', lieu: 'Le monde d’après', lien: 'cousin-proche', taille: '15 cm',
    periode: 'Paléocène', monde: 'Le monde d’après', parente: 'Peut-être ton ancêtre', fait: [[210e6, 'Ta famille a des poils et du lait']],
    intro: ['Trois espèces sur quatre ont disparu. La petite bête des feuilles est restée.'],
    but: 'Croque les insectes et les baies. Cache-toi des oiseaux.', pouvoir: ['Se tapir', 'Immobile, tu deviens invisible.'],
    beats: { .35: 'Être minuscule est devenu une chance.', .7: 'Les fleurs reviennent. Les insectes aussi.' },
    danger: 'Des oiseaux et des serpents ont survécu aussi.', herite: ['Ta chair de poule', 'Quand tu as froid, tes poils gonflent une fourrure que tu n’as plus.'], traits: { vitesse: 4, force: 0, sens: 4, ruse: 4 } }
];
export const FIN = {
  parade: ['Retourne-toi.', 'Ils sont tous là, cousins compris.'],
  eau: ['Il y a de l’eau dans ce verre.', 'Ses atomes ont traversé des océans, des nuages, et sans doute un dinosaure.', 'Maintenant, ils sont à toi.'],
  dernier: 'À toi de jouer.',
  /** l'écran final : phrases assemblées par recit(g) (core/lignee.js) ; [n] = le nombre retenu ; un nombre manque, la phrase saute */
  recit: {
    titre: { 'rive+arbres': 'À terre, puis là-haut', 'rive+herbes': 'Toujours à découvert', 'chenal+arbres': 'Cachés, puis perchés', 'chenal+herbes': 'Cachés, puis à découvert', rive: 'Sorti de l’eau', chenal: 'Caché sous l’eau', arbres: 'Perché', herbes: 'À découvert', rien: 'Te voilà.' },
    vecu: { rive: 'Dehors en [n] secondes.', chenal: '[n] secondes sous le tronc.', arbres: 'Un soir, vous étiez [n] dans un arbre.', arbresSol: 'Un soir, à [n], vous avez fait partir le félin.', herbes: 'Plus tard, à [n], vous avez fait partir le félin.' },
    autre: { rive: 'D’autres sont restés dans l’eau. Certains aussi ont eu des petits.', chenal: 'D’autres sont sortis avant toi. Certains aussi ont eu des petits.' },
    question: { rive: 'Et si tu restais dans l’eau ?', chenal: 'Et si tu sortais ?', herbes: 'Et si tu grimpais ?', arbres: 'Et si tu restais en bas ?' }
  }
};
export const ASTEROIDE = ['Dix kilomètres de roche.', 'Ici, c’est le printemps.', 'En quelques heures, le ciel chauffe comme un gril.', 'Puis la nuit. Elle dure des mois.'];
/** après une mort : la lignée continue par un autre, né un peu différent, parfois juste plus chanceux */
export const MORTS = ['Ta sœur a survécu. Tu la suis.', 'Un autre, né un peu différent, prend la suite.', 'Celui-ci n’est pas meilleur. Il a eu de la chance.', 'Fin de cette vie. Pas de la lignée.', 'Plus de 99 % des espèces ont disparu. Pas ta lignée.'];
/** bonus : [nom si l'espèce n'en donne pas, effet à la 3e personne (on parle du petit que tu regardes), ''] ; l'effet sert à TOUTES les espèces */
export const MUTATIONS = {
  muscles: ['Fibres rapides', 'Plus rapide', ''], machoire: ['Grande gueule', 'Attrape de plus loin', ''], metabo: ['Métabolisme efficace', 'Grossit plus vite', ''], peau: ['Peau épaisse', 'Survit à une blessure de plus', ''], reflexes: ['Nerfs rapides', 'Son pouvoir revient plus vite', ''], camouflage: ['Camouflage', 'Se fait moins repérer', ''], sens: ['Sens aiguisés', 'Repère ses proies', ''] };
// ————— ajouts
/** les trois petits (evolve.js) : une phrase, sur quatre passages seulement ; clé = la vie qui vient. Pour les vies à deux chemins, dite seulement si le chemin est connu */
export const PORTEE = { eucaryote: 'Celui-ci n’est pas meilleur. Il a eu de la chance.', dimetrodon: 'Nés différents. Ici, celui-ci s’en sort mieux.', trex: 'Pas ta famille, cette fois.', sapiens: 'Nés différents. Ici, celui-ci s’en sort mieux.' };
/** textes du grand saut d'échelle (echelle.js, PASSAGES[k].textes) : mêmes instants, mêmes clés */
export const ECHELLES = {
  'molecule>luca': [[.1, 'Un cent-millième de millimètre'], [2.05, 'Une bulle, et des milliers de fils comme toi'], [4.0, 'Quatre-vingts bulles dans un cheveu'], [6.0, 'Tu es la bulle']],
  'molecule>tiktaalik': [[.05, 'Ton fil se copie, des milliards de fois'], [2.45, 'Des cellules restent ensemble'], [5.0, 'Des os dans les nageoires']],
  'luca>eucaryote': [[.1, 'Un millième de millimètre'], [2.1, 'Deux milliards d’années plus tard, ta descendante'], [3.95, 'La moitié d’un cheveu'], [5.75, 'Tu es celle-ci']],
  'eucaryote>eusthenopteron': [[.05, 'Des cellules restent ensemble'], [5.0, 'Des os dans les nageoires']]
};
/** phrases dites par les étapes (stages/*.js) quand elles portent la lignée ; le fichier et la ligne à relier sont dans le cahier */
export const SCENES = {
  virus: 'Tu es née avec de quoi découper les virus.',
  division: 'Tu te coupes en deux. L’une des deux continue.',
  mitochondrie: 'Par chance, tu ne la digères pas. Elle respire pour toi.',
  air: 'Tu respires l’air.',
  feuilles: 'Sous les feuilles, ta vraie famille.',
  croque: 'Un petit mammifère. Heureusement pour toi, il avait déjà eu des petits.',
  aube: [[.35, 'Aucun géant ne s’en sort.', 2.4], [7.45, 'La petite bête des feuilles. Ta famille.', 3.0]],
  crane: 'Le T. rex, c’était l’autre branche. Elle continue : les oiseaux.',
  lyon: { croissant: ['Un croissant. Il n’a pas essayé de fuir.', 'Encore un croissant.'], cafe: ['Du lait dans ton café. Il y a 10 000 ans, presque aucun adulte n’en digérait.', 'Encore un café.'], mandarine: ['Tu la vois orange. Tes ancêtres singes ont vu ça avant toi.', 'Du sucre au bout d’une branche.'], tarte: ['De la praline. Quatre canines, et rien à tuer.', 'Encore de la praline.'] }
};
// ————— version Claude : une trouvaille cachée par époque (core/nerf.js). nom, dit = ce qu'on en sait vraiment, forme = objet simple [géométrie, couleur, position, rotation, échelle]
const OS = '#e9dcc0', PI = Math.PI;
export const TROUVAILLES = {
  molecule: { nom: 'Un grain d’argile', dit: 'En laboratoire, l’argile aide des brins comme toi à s’assembler.', taille: 1.1, forme: T => [0, 1, 2, 3].map(i => [new T.CylinderGeometry(.5 - i * .06, .55 - i * .06, .09, 6), ['#b9916c', '#cda985', '#a97f5c', '#d8bb98'][i], [i * .05, i * .11, i * .03], [.05 * i, i * .5, 0]]) },
  tiktaalik: { nom: 'Des empreintes', dit: 'En Pologne, des traces de pas ont environ 390 millions d’années. Plus vieilles que toi. Qui marchait déjà ? On en débat.', taille: .7, forme: T => [[new T.CylinderGeometry(.62, .7, .1, 20), '#8d6f55'], ...[-.4, -.13, .13, .4].map((x, i) => [new T.SphereGeometry(.12, 10, 8), '#3a2a20', [x * .8, .05, .28 - Math.abs(x) * .4], [0, 0, 0], [.8, .35, 1.5]]), [new T.SphereGeometry(.2, 12, 8), '#3a2a20', [0, .05, -.18], [0, 0, 0], [1.2, .3, 1]]] },
  dimetrodon: { nom: 'Une épine de requin', dit: 'Un requin d’eau douce, au Texas. Les Dimetrodon en mangeaient : leurs dents sont mêlées à ses os.', taille: .8, forme: T => [[new T.ConeGeometry(.09, 1.3, 8), OS, [0, .25, 0], [0, 0, 1.15]], ...[-.3, -.1, .1, .3].map(x => [new T.ConeGeometry(.035, .16, 5), OS, [x * .9, .36 + x * -.38, 0], [0, 0, -.5]])] },
  trex: { nom: 'Un os rongé', dit: 'Un os de T. rex, avec des marques de dents. Celles d’un autre T. rex.', taille: .7, forme: T => [[new T.CylinderGeometry(.12, .12, 1.1, 10), OS, [0, .15, 0], [0, 0, PI / 2]], ...[[-.58, .1], [-.58, -.1], [.58, .1], [.58, -.1]].map(([x, z]) => [new T.SphereGeometry(.17, 12, 10), OS, [x, .15, z]]), ...[-.12, .02, .16].map(x => [new T.BoxGeometry(.03, .05, .2), '#4a3526', [x, .26, 0], [0, .4, 0]])] },
  toumai: { nom: 'Un fémur', dit: 'Le tien. Trouvé au Tchad en 2001, étudié en détail seulement vingt ans plus tard. Marchais-tu debout ? On en débat encore.', taille: .55, forme: T => [[new T.CylinderGeometry(.09, .11, 1.3, 10), OS, [0, .14, 0], [0, .15, PI / 2]], [new T.SphereGeometry(.16, 12, 10), OS, [-.68, .2, .1]], [new T.SphereGeometry(.17, 12, 10), OS, [.66, .14, .08]], [new T.SphereGeometry(.17, 12, 10), OS, [.66, .14, -.12]]] },
  sapiens: { nom: 'Une flûte', dit: 'Taillée dans un os de vautour. Les plus vieilles qu’on connaisse ont environ 40 000 ans.', taille: .45, forme: T => [[new T.CylinderGeometry(.07, .09, 1.4, 12), '#e6d3ac', [0, .14, 0], [0, 0, PI / 2]], ...[-.35, -.12, .1, .32].map(x => [new T.CylinderGeometry(.035, .035, .03, 8), '#2c1d12', [x, .215, 0]])] },
  toi: { nom: 'Un morceau de bronze', dit: 'En 1528, un Lyonnais trouve dans sa vigne un discours de l’empereur Claude, gravé dans le bronze.', taille: .4, forme: T => [[new T.BoxGeometry(1, .07, .75), '#8a6a34', [0, .16, 0], [.25, 0, .06]], ...[-.22, -.1, .02, .14, .26].map(z => [new T.BoxGeometry(.8, .02, .03), '#3d2d14', [0, .205 - z * .25, z], [.25, 0, .06]])] }
};
