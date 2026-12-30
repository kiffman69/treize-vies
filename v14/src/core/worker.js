// Sculpte les créatures et les morphings hors du fil principal.
import { buildRaw, morphFrames } from './creature.js'; import { lire, muter } from './mutations.js';
const get = async (file, id) => { const [base, mut] = lire(id); return muter(await brut(file, base), mut); };
const brut = async (file, id) => { const m = await import(`../creatures/${file}.js`); return m.default?.id === id ? m.default : Object.values(m).find(s => s?.id === id); };
onmessage = async e => { const { key, file, id, res, mk, morph: q } = e.data; try { if (q) { const f = morphFrames(await get(...q.a), await get(...q.b), q.n, q.res); postMessage({ mk, morph: f }, f.flatMap(x => [x.pos.buffer, x.nor.buffer, x.idx.buffer])); return; } const raw = buildRaw(await get(file, id), res); postMessage({ key, raw }, [...new Set([raw.index.buffer, ...Object.values(raw.attrs).map(a => a.a.buffer)])]); } catch (x) { postMessage({ key, mk, err: String(x?.stack || x) }); } };
