// Décodage des matières photo : 2 webp → 2 couches RGBA. Tourne dans un worker, ou sur le fil principal en secours.
const lire = async (url, w, h) => { const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url); const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); let c; if (typeof OffscreenCanvas !== 'undefined') c = new OffscreenCanvas(w, h); else { c = document.createElement('canvas'); c.width = w; c.height = h; } const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; return { b, x, d: (sx, sy, sw, sh, S) => { x.drawImage(b, sx, sy, sw, sh, 0, 0, S, S); return x.getImageData(0, 0, S, S).data; } }; };
/** c = RVB + hauteur (A) ; r = normale xy + rugosité (B) + occlusion (A) */
export async function decode(base, S) {
  const [C, R] = await Promise.all([lire(base + '_c.webp', S, S), lire(base + '_r.webp', S, S)]), c = new Uint8Array(C.d(0, 0, 1024, 1024, S).buffer), r = new Uint8Array(S * S * 4), n = S * S * 4;
  const met = (o, k, sx, sy, t) => { const d = R.d(sx, sy, t, t, S); for (let i = 0; i < n; i += 4) o[i + k] = d[i]; };
  met(r, 0, 0, 0, 1024); met(r, 1, 1024, 0, 1024); met(r, 2, 0, 1024, 512); met(r, 3, 512, 1024, 512); met(c, 3, 1024, 1024, 512); C.b.close(); R.b.close(); return { c, r };
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) onmessage = async e => { const { k, base, S } = e.data; try { const o = await decode(base, S); postMessage({ k, ...o }, [o.c.buffer, o.r.buffer]); } catch (x) { postMessage({ k, err: String(x?.message || x) }); } };
