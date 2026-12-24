// Point d'entrée : charge les étapes présentes (une étape absente est sautée), puis titre ou accès direct (?only=id,id · ?start=id) ; ?seul=id = titre avec ces seules étapes.
import { Game } from './core/game.js'; import { UI } from './ui/ui.js'; import { AudioEngine } from './audio/audio.js'; import { IDS } from './stages/index.js';
const q = new URLSearchParams(location.search), only = q.get('only')?.split(',').filter(Boolean), start = q.get('start'), seul = q.get('seul') ? q.get('seul').split(',') : null, ui = new UI(document.getElementById('ui'));

/** charge chaque étape ; celle qui manque reste vide */
async function etapes(prog) { const out = Array(IDS.length).fill(null); let n = 0; const L = IDS.filter(id => !(only ?? seul) || (only ?? seul).includes(id)); await Promise.all(L.map(async id => { try { out[IDS.indexOf(id)] = (await import(`./stages/${id}.js`)).default; } catch (e) { console.warn(`étape ${id} absente :`, e.message); } prog(++n / L.length); })); return out; }
/** l'évolution saute les étapes absentes ; après la dernière, écran final */
function enchaine(g) { const E = g.evo, run = E.run.bind(E), prep = E.prepare.bind(E), next = i => { let j = i + 1; while (j < g.stages.length && !g.stages[j]) j++; return j; }; g.next = next;
  E.prepare = (i, j = next(i)) => prep(i, j); E.run = (i, j, o) => { j = next(i); return j < g.stages.length ? run(i, j, o) : ui.end(g); }; }

(async () => {
  const game = window.game = new Game(document.getElementById('c'), ui, new AudioEngine(), { quality: ui.qualite() }); ui.attach(game);
  game.stages = await etapes(p => ui.progress(p * .6)); enchaine(game); const id = only?.[0] ?? start, i = id ? IDS.indexOf(id) : -1;
  if (i >= 0 && game.stages[i]) { await ui.direct(i); game.start(); window.READY = true; return; }
  if (!game.stages.some(Boolean)) throw new Error('aucune étape trouvée');
  await ui.boot(game); game.start(); window.READY = true;
})().catch(e => { console.error(e); ui.fatal(e); });
