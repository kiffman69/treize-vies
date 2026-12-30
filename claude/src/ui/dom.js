// Petits outils d'interface : création d'éléments, nombres en français, l'horloge de la Terre (4,5 milliards d'années = 24 h).
import { STORY } from '../story.js';
export const TERRE = 4.5e9;
/** numéro de la dernière vie jouable */
export const DERNIERE = STORY.reduce((n, s, i) => s.cachee ? n : i, 0);
export function h(tag, a = {}, ...kids) { const e = document.createElement(tag); for (const k in a) { const v = a[k]; if (v == null || v === false) continue; if (k === 'on') for (const n in v) e.addEventListener(n, v[n]); else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...kids.flat().filter(x => x != null && x !== false)); return e; }
export const S = (tag, a = {}, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in a) e.setAttribute(k, a[k]); e.append(...kids); return e; };
export const nb = n => Math.round(n).toLocaleString('fr-FR').replace(/\s/g, '\u00a0');
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const frac = ans => clamp((TERRE - ans) / TERRE);
/** heure sur 24 h : « 1 h 04 », « 23 h 59 min 59 s » */
export function heure(ans, sec) { if (ans <= 0) return 'Minuit'; const s = Math.min(86399, Math.floor(frac(ans) * 86400)), H = Math.floor(s / 3600), M = Math.floor(s / 60) % 60, q = s % 60, p = x => String(x).padStart(2, '0'); return sec ?? H >= 23 ? `${H} h ${p(M)} min ${p(q)} s` : `${H} h ${p(M)}`; }
export function duree(s) { s = Math.round(s); const m = Math.floor(s / 60), q = s % 60; return m ? `${m} min ${String(q).padStart(2, '0')} s` : `${q} s`; }
/** grand nombre en mots : 4,3 milliards */
export function mots(n) { const f = (x, u) => { const v = x >= 100 ? Math.round(x) : Math.round(x * 10) / 10; return `${String(v).replace('.', ',')} ${u}${v >= 2 ? 's' : ''}`; }; return n >= 1e9 ? f(n / 1e9, 'milliard') : n >= 1e6 ? f(n / 1e6, 'million') : nb(n); }
/** durée géologique, trois chiffres utiles : « 4,9 millions d’années », « 583 000 années » */
export const annees = n => n >= 1e6 ? mots(n) + ' d’années' : nb(+n.toPrecision(3)) + ' années';
/** Cadran de 24 h : arc écoulé + aiguille. set(ans) */
export function cadran() { const R = 27, C = 2 * Math.PI * R, arc = S('circle', { cx: 32, cy: 32, r: R, class: 'cad-arc', 'stroke-dasharray': C, 'stroke-dashoffset': C, transform: 'rotate(-90 32 32)' }), aig = S('line', { x1: 32, y1: 36, x2: 32, y2: 10, class: 'cad-aig' }), g = S('g', {}, aig), el = S('svg', { viewBox: '0 0 64 64', class: 'cadran', 'aria-hidden': 'true' }, S('circle', { cx: 32, cy: 32, r: R, class: 'cad-fond' }), arc); for (let i = 0; i < 24; i += 6) el.append(S('line', { x1: 32, y1: 9, x2: 32, y2: 13, class: 'cad-tic', transform: `rotate(${i * 15} 32 32)` })); el.append(g); return { el, set(ans) { const f = frac(ans); arc.setAttribute('stroke-dashoffset', C * (1 - f)); g.setAttribute('transform', `rotate(${f * 360} 32 32)`); } }; }
/** Place dans la famille : sur le tronc (ancêtre), sur une branche proche (cousin) ou lointaine (détour) */
export function branche(lien) { const e = S('svg', { viewBox: '0 0 40 40', class: 'branche', 'aria-hidden': 'true' }, S('path', { d: 'M12 38V2', class: 'br-tronc' })); const [d, x, y] = lien === 'ancetre' ? ['', 12, 15] : lien === 'cousin-proche' ? ['M12 26C12 19 21 20 21 12', 21, 11] : ['M12 36C12 26 34 30 34 12', 34, 11]; if (d) e.append(S('path', { d, class: 'br-cote' })); e.append(S('circle', { cx: x, cy: y, r: 4.2, class: 'br-point' })); return e; }
export const LIENS = { ancetre: 'Ton ancêtre direct', 'cousin-proche': 'Un cousin de ton ancêtre', detour: 'Une autre branche' };
/** mémoire locale, sans jamais casser */
export const memoire = { lire(k, d) { try { return JSON.parse(localStorage.getItem('treizevies-claude.' + k)) ?? d; } catch { return d; } }, ecrire(k, v) { try { localStorage.setItem('treizevies-claude.' + k, JSON.stringify(v)); } catch {} } };
