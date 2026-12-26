// Aides communes aux vies aquatiques : le corps vire et se met à la hauteur de la proie visée, la nourriture arrive par bancs, les chasseurs laissent un répit au début. (Aspiration et revanche : core/game.js et core/plaisir.js.)
import { angDiff, clamp, smooth } from '../core/noise.js';
const rnd = (a, b) => a + (b - a) * Math.random(), un = x => Array.isArray(x) ? rnd(x[0], x[1]) : x;

export const debut = g => { g.eau = { t: 0, tf: 0, nes: [] }; };
const libre = (g, d, x, z) => { const w = g.world; return Math.hypot(x, z) < w.R * .92 && (!w.spawnOK || w.spawnOK(x, z, d)) && g.zoneOK({ d, len: un(d.len ?? d.r ?? 1) }, { x, z }); };
/** naissance en douceur : la bête grossit en une demi-seconde au lieu d'apparaître d'un coup */
function naitre(g, b) { b.nk = 0; b.ns = b.obj.scale.x; b.obj.scale.setScalar(b.ns * .02); g.eau.nes.push(b); }
/** un petit groupe de n bêtes à la distance r, à l'angle a du regard ; rend celles qui ont trouvé leur place */
export function semer(g, d, n, r, a = 0, o = {}) {
  const P = g.player, L = []; for (let q = 0; q < 14; q++) { const k = a + (q ? rnd(-.12, .12) * q : 0), x = P.pos.x + Math.sin((o.cap ?? g.cam.yaw) + k) * r, z = P.pos.z + Math.cos((o.cap ?? g.cam.yaw) + k) * r; if (!libre(g, d, x, z)) continue;
    for (let i = 0; i < n; i++) { const e = o.ecart ?? 1.6, c = i * 2.4 + a * 5, X = x + Math.sin(c) * e * Math.sqrt(i / n), Z = z + Math.cos(c) * e * Math.sqrt(i / n); if (!libre(g, d, X, Z)) continue; const b = g.add(d, X, Z, d.floor || d.zone ? undefined : Math.max(P.pos.y + rnd(-.6, .6) * (o.haut ?? 1), g.world.hAt(X, Z) + .6)); if (o.doux !== false) naitre(g, b); L.push(b); } break; }
  return L;
}
/** le festin ne s'arrête pas : un petit groupe sort de la brume à intervalle régulier, tout de suite s'il n'y a plus rien devant toi.
 *  petites (avant 45 %) : par deux ou trois ; grosses (après) : une à la fois, les petites se font rares ; rien de neuf pendant la revanche, pour qu'elle reste l'événement, ni pendant une grande scène.
 *  o : pivot, r, loin, rythme, rythmeG ; n = petites voulues devant toi (5), nG = grosses (2), lot = petites par groupe, grignote = secondes entre deux petites une fois gros (une seule alors) */
export function festin(g, dt, petites, grosses, o = {}) {
  const E = g.eau, P = g.player; if (g.state !== 'play' || g.scn) return; E.tf -= dt; E.tp = (E.tp ?? 0) - dt; if ((E.tc = (E.tc ?? 0) - dt) > 0) return; E.tc = .4;
  const gros = g.growth >= (o.pivot ?? .45), R = (o.r ?? 15) + P.len * 1.5, cap = g.cam.yaw, rv = g.rv && !g.rv.fait && g.t - g.rv.t0 < 16; let n = 0, m = 0, G = 0;
  for (const b of g.beasts) { if (b.eaten || b.dead || b.role === 'ally') continue; const p = petites.includes(b.d) || !!b.d.banc; if (grosses.includes(b.d)) G++; if (b.dist > R || !g.edible(b)) continue; if (p) m++; if ((!gros || !p) && Math.abs(angDiff(cap, Math.atan2(b.pos.x - P.pos.x, b.pos.z - P.pos.z))) < 1) n++; }
  const L = (o.loin ?? 12) + P.len * 1.3, tire = A => { const C = A.filter(d => g.growth >= (d.palier?.[0] ?? 0)); return C[Math.random() * C.length | 0]; }, sorte = (A, k) => { for (let q = 0; q < 3; q++) { const d = tire(A); if (d && semer(g, d, k, L, rnd(-.6, .6), { ecart: 2.6 }).length) return true; } };
  if (!gros) { if (n < (o.n ?? 5) && (E.tf <= 0 || n < 1) && sorte(petites, o.lot ?? (Math.random() < .6 ? 2 : 3))) E.tf = o.rythme ?? 4.2; return; }
  if (!rv && G < 5 && n < (o.nG ?? 2) && (E.tf <= 0 || !n) && sorte(grosses, 1)) E.tf = o.rythmeG ?? 4.5;
  if (E.tp <= 0 && m < 1) { E.tp = o.grignote ?? 6; sorte(petites, o.grignote ? 1 : 2); } // toujours de quoi grignoter
}
/** à appeler en fin de tick : temps passé, naissances, coup de pouce vers la proie visée */
export function aider(g, dt, o = {}) {
  const E = g.eau, P = g.player; if (!E || !P) return; for (let i = E.nes.length - 1; i >= 0; i--) { const b = E.nes[i]; b.nk += dt / .55; if (b.eaten || b.dead || b.nk >= 1) { if (!b.eaten) b.obj.scale.setScalar(b.ns); E.nes.splice(i, 1); } else b.obj.scale.setScalar(b.ns * Math.max(.02, smooth(0, 1, b.nk))); }
  P.cible = null; if (g.state !== 'play' || P.scene) return; E.t += dt;
  // vingt secondes de paix (moins si tu as déjà bien grossi), puis une première poursuite : sans elle, la revanche n'aurait pas de sens
  const paix = E.t < 12 || E.t < 20 && g.growth < .28; for (const b of g.beasts) { if (b.role !== 'predator' || b.vaincu) continue; if (b.state === 'chase') E.chasse = true; else if (paix) b.cd = Math.max(b.cd, .6); else if (!g.gab?.traque && !g.scn && !E.chasse && g.estChef?.(b.d) && b.dist > 7) { b.want = Math.atan2(P.pos.x - b.pos.x, P.pos.z - b.pos.z); b.t = 1; b.cd = Math.min(b.cd, 0); } }
  // la proie de la revanche ne s'éloigne jamais trop : elle rôde, elle t'a si longtemps suivi
  const c = g.rv && !g.rv.fait && g.rv.b; if (c && c.vaincu && !(c.hes > 0) && !c.eaten) { const loin = c.dist > 13 + P.len; if (!c.elan && c.state === 'flee') { c.elan = true; c.stam = 3.5; } c.force = loin ? { yaw: Math.atan2(P.pos.x - c.pos.x, P.pos.z - c.pos.z) + Math.sin(g.t * .8) * .4, sp: P.maxSp * .6 } : c.state === 'flee' ? { sp: P.maxSp * (c.stam > 0 ? .9 : .5) } : null; if (c.mode === 'swim' && !c.d.floor) c.ty = P.pos.y; }
  // nez contre un rocher ou une éponge : le corps glisse autour au lieu de rester planté (les obstacles sont des cylindres sans sommet)
  if (E.px !== undefined && P.sp > 1.5 && !P.hidden && dt > 0) { const dx = P.pos.x - E.px, dz = P.pos.z - E.pz, s = Math.sin(P.yaw), c = Math.cos(P.yaw), av = (dx * s + dz * c) / (P.sp * dt), lat = (dx * c - dz * s) / (P.sp * dt); E.bl = av < .5 && (av > -.5 || E.bl > .7) ? (E.bl ?? 0) + dt : 0; if (E.bl > .12) { if (!E.cote) E.cote = Math.abs(lat) > .05 ? Math.sign(lat) : Math.random() < .5 ? 1 : -1; const k = E.cote * P.sp * .75 * dt, r = E.bl > .7 ? P.sp * 1.5 * dt : 0; P.pos.x += c * k - s * r; P.pos.z -= s * k + c * r; if (E.bl > 1.1) { E.bl = .13; E.cote *= -1; } } /* coincé entre deux : il recule, puis essaie l'autre côté */ else if (!E.bl) E.cote = 0; }
  E.px = P.pos.x; E.pz = P.pos.z;
  if (P.hidden) return; const cap = P.wantYaw ?? P.yaw, bouge = P.sp > .8; let best = null, bs = 4 + P.len * 2.2;
  for (const b of g.beasts) { if (b.eaten || b.dead || b.dist > 6 + P.len * 2.2 + b.len || !g.edible(b)) continue; const a = Math.abs(angDiff(cap, Math.atan2(b.pos.x - P.pos.x, b.pos.z - P.pos.z)));
    if (a < 1.25) { const s = b.dist * (1 + a * .9); if (s < bs) { bs = s; best = b; } }
  }
  P.cible = best; if (!best || !bouge || g.danger && g.danger.dist < 9) return;
  const d = angDiff(P.yaw, Math.atan2(best.pos.x - P.pos.x, best.pos.z - P.pos.z)), k = clamp(1.4 - best.dist / (4 + P.len * 1.6)); P.yaw += clamp(d, -1, 1) * Math.min(1, dt * 3.2 * k * (g.gab?.dose ? .25 + .75 * (g.ap ?? 1) : 1)); if (Math.abs(d) > .55 && best.dist < 2 + P.len) P.sp *= Math.exp(-2.6 * dt); // vire serré au lieu de tourner autour
}
