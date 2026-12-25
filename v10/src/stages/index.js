// Ordre des 13 vies. Chaque fichier exporte par défaut la définition de l'étape (voir GUIDE.md).
export const IDS = ['molecule', 'luca', 'eucaryote', 'pikaia', 'eusthenopteron', 'tiktaalik', 'dimetrodon', 'trex', 'purgatorius', 'ekembo', 'toumai', 'sapiens', 'toi'];
export async function loadStages(prog, only) { let n = 0; const out = []; await Promise.all(IDS.map(async (id, i) => { if (only && !only.includes(id)) return; out[i] = (await import(`./${id}.js`)).default; prog?.(++n / (only?.length ?? IDS.length)); })); return out; }
