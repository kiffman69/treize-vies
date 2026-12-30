// Atelier hors du fil principal : calcule les timbres et renvoie les échantillons bruts.
import { Banque } from './synth.js';
const faux = { sampleRate: 48000, createBuffer: (n, l, s) => { const d = Array(n); return { d, sr: s, copyToChannel(c, i) { d[i] = c; } }; } }, B = new Banque(faux);
onmessage = e => { const [i, m] = e.data; try { const b = m == null ? B.son(i) : B.note(i, m).b; B.m.clear(); const d = b.d.map(x => x.length === x.buffer.byteLength / 4 ? x : x.slice()); postMessage({ k: m == null ? i : i + B.ref(i, m), d, sr: b.sr, boucle: !!b.boucle }, d.map(x => x.buffer)); } catch (err) { postMessage({ k: m == null ? i : i + B.ref(i, m), err: String(err) }); } };
