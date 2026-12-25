// « La plongée » : de la planète telle qu'elle était jusqu'à la molécule, en un seul plan. Enchaîne la planète calculée en direct (planete.js) et le film (src/film/<id>_*.mp4), puis rend la main au jeu sans coupe.
// Les raccords sont cachés : planète → film dans le blanc du nuage ; film → jeu par un fondu sur une image déjà prête. Toute panne (film absent, lent, refusé) retombe sur l'ancien passage, jamais sur un écran d'attente.
// Pendant la vidéo le jeu ne dessine plus rien (g.noRender) : la carte graphique et le fil principal servent à préparer le monde suivant.
import * as THREE from '../../vendor/three.module.js';
import { STORY } from '../story.js';
import { clamp, smooth, lerp } from './noise.js';

const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k); return e; }, lg = Math.log10, CALME = matchMedia('(prefers-reduced-motion: reduce)').matches, dors = ms => new Promise(r => setTimeout(r, ms)), image = () => new Promise(r => requestAnimationFrame(r));
/** durée de la planète (s), diamètre de la Terre (m), attente maximale dans le nuage (s) */
export const TP = 5.5, TERRE = 12742e3, PATIENCE = 1.5, BASE = new URL('../film/', import.meta.url).href;
/** vies qui ont déjà leur propre entrée : passages minuscules (echelle.js) et aube d'après l'astéroïde */
const SANS = new Set(['luca', 'eucaryote', 'tiktaalik', 'moustique', 'purgatorius']), FILMS = { molecule: 'archeen', eusthenopteron: 'devonien' };

/** log10 de la largeur visible (m) à la seconde t du film : valeurs calculées par dev/montage.mjs, sinon droites entre les plans */
export function lgW(F, t) { t = clamp(t, 0, F.duree); if (F.lgW) { const x = t / F.pasW, i = Math.min(F.lgW.length - 2, Math.floor(x)); return lerp(F.lgW[i], F.lgW[i + 1], x - i); } const p = F.plans.find(q => t <= q.a) ?? F.plans.at(-1); return lerp(lg(p.W0), lg(p.W1), (t - p.de) / (p.a - p.de)); }
/** ce que la bande-son doit savoir à la seconde T de la séance entière (planète comprise) ; fonction pure, sert aussi à dev/plongee_son.html */
export function etatSon(F, T, tp = TP, lp = null) {
  const t = T - tp; if (t < 0 || !F) { const k = clamp(T / tp); return { ph: 'planete', t: T, lg: lp ?? lerp(7.4, 3.48, k ** 1.6), nuage: smooth(.62, 1, k), sous: 0, evts: [] }; }
  const S = F.sons ?? {}, fin = F.duree + (F.tenue ?? 0), rd = F.retour?.duree ?? 0, r = rd ? clamp((t - fin) / rd) : 0, ph = t < F.duree ? 'film' : r <= 0 ? 'tenue' : 'retour', cr = S.surface ?? 3, adn = S.adn ?? 1e9;
  return { ph, t, lg: ph === 'retour' ? lgW(F, lerp(F.duree, F.retour.vers, r)) : lgW(F, t), nuage: smooth(2.4, .5, t), sous: smooth(cr - .05, cr + .05, t), silence: r > 0 ? 1 : smooth(adn, adn + .9, t) * (F.vie === 'molecule' ? .72 : 1), coeur: F.vie !== 'molecule' && t > adn + 1.0 && r <= 0, retour: r,
    evts: [[tp + cr, 'surface'], ...F.plans.filter(p => p.W1 < 1e-3 && p.W1 > 1e-7).map(p => [tp + p.de + .15, 'membrane']), ...(F.vie === 'molecule' ? [[tp + adn + .8, 'cristal']] : []), ...(rd ? [[tp + fin, 'aspire'], [tp + fin + rd - .02, 'arrivee']] : [])] };
}
/** 12 742 km · 8,4 m · 84 µm · 2 nm. fixe : à l'arrêt, sans zéro inutile */
export function ecrit(m, fixe) { const [k, u] = m >= 1e3 ? [1e-3, 'km'] : m >= .9995 ? [1, 'm'] : m >= .00995 ? [100, 'cm'] : m >= .9995e-3 ? [1e3, 'mm'] : m >= .9995e-6 ? [1e6, 'µm'] : [1e9, 'nm'], x = m * k; if (m >= TERRE * .9995) return ['12\u202f742', 'km']; let s; if (x >= 999.5) s = String(Math.round(x / 100) * 100).replace(/(\d)(?=(\d{3})+$)/g, '$1\u202f'); else if (x >= 9.95) s = String(x >= 99.5 ? Math.round(x / 10) * 10 : Math.round(x)); else s = x.toFixed(1).replace('.', ','); return [fixe ? s.replace(/,0$/, '') : s, u]; }
/** « Il y a 385 millions d’années » */
export const quand = a => a <= 0 ? 'Aujourd’hui' : 'Il y a ' + (a >= 1e9 ? `${String(+(a / 1e9).toFixed(1)).replace('.', ',')} milliards d’années` : a >= 1e6 ? `${String(+(a / 1e6).toFixed(a < 1e7 ? 1 : 0)).replace('.', ',')} million${a >= 2e6 ? 's' : ''} d’années` : `${Math.round(a).toLocaleString('fr-FR')} ans`);

export class Plongee {
  constructor(g) { this.g = g; this.fiches = {}; this.stock = {}; this.vus = new Set(); this.seance = null; const v = document.createElement('video'); this.lit = !!v.canPlayType?.('video/mp4; codecs="avc1.640028"'); this.module = null; }
  /** 720p si petit écran, tactile, connexion lente ou économie de données */
  get def() { const c = navigator.connection, px = Math.max(innerWidth, innerHeight) * Math.min(devicePixelRatio || 1, 2); return px < 1500 || matchMedia('(hover: none) and (pointer: coarse)').matches || c && (c.saveData || /2g|3g/.test(c.effectiveType || '') || c.downlink < 6) || this.lent ? 720 : 1080; }
  fiche(id) { return this.fiches[id] ??= !this.lit ? Promise.resolve(null) : fetch(`${BASE}${id}.json`).then(r => r.ok ? r.json() : null).then(F => F?.octets ? F : null).catch(() => null); }
  /** film qui ouvre la vie j, s'il n'a pas déjà été vu */
  filmDe(j) { const f = FILMS[STORY[j]?.id]; return f && !this.vus.has(f) ? f : null; }
  /** la planète seule ouvre-t-elle la vie j ? */
  planeteDe(j) { const s = STORY[j]; return !!s && !SANS.has(s.id) && !this.vus.has('planete:' + s.id) && !(FILMS[s.id] && this.vus.has(FILMS[s.id])); }
  /** télécharge le film en arrière-plan, sans gêner : tout le fichier en mémoire, donc aucune saccade de réseau ensuite */
  async precharge(id) {
    this._planete(); if (this.stock[id]) return this.stock[id].p; const F = await this.fiche(id); if (!F || this.stock[id] || navigator.connection?.saveData) return null; const S = this.stock[id] = { F, def: this.def, ctl: new AbortController(), part: 0, url: {} };
    const un = async (nom, poids) => { const t0 = performance.now(), r = await fetch(BASE + nom, { signal: S.ctl.signal, priority: 'low' }); if (!r.ok) throw new Error(r.status + ' ' + nom); const L = +r.headers.get('content-length') || poids || 1, lec = r.body?.getReader(), m = []; if (!lec) m.push(await r.arrayBuffer()); else for (let n = 0; ;) { const { done, value } = await lec.read(); if (done) break; m.push(value); n += value.length; S.part = Math.max(S.part, Math.min(.99, n / L)); S.debit = n / Math.max(50, performance.now() - t0); S.reste = L - n; } return URL.createObjectURL(new Blob(m, { type: 'video/mp4' })); };
    return S.p = (async () => { try { if (F.retour) S.url.retour = await un(`${id}_retour_${S.def}.mp4`, F.octets['retour' + S.def]); S.part = 0; S.url.film = await un(`${id}_${S.def}.mp4`, F.octets[S.def]); S.part = 1; } catch (e) { if (e.name !== 'AbortError') console.warn('plongée, préchargement', e.message); } return S; })();
  }
  /** rend la mémoire d'un film */
  oublie(id) { const S = this.stock[id]; if (!S) return; delete this.stock[id]; S.ctl.abort(); S.p?.finally(() => Object.values(S.url).forEach(u => URL.revokeObjectURL(u))); }
  _planete() { return this.module ??= import('./planete.js').catch(e => (console.warn('planète absente :', e.message), null)); }
  /** charge les cartes et compile la planète de la vie j : à appeler pendant un écran calme (titre, début de métamorphose) */
  async prepare(j) { if (!(this.filmDe(j) || this.planeteDe(j))) return; try { const m = await this._planete(); await m?.prepare?.(this.g, j); } catch (e) { console.warn('planète, préparation :', e.message); } }
  /** joue une séance. o = {film, vie, depuis: 'noir'|'blanc', pendant(): travail à lancer sous le film}. → {issue: 'fini'|'passe'|'absent'|'quitte', leve(d)} ; l'écran reste couvert jusqu'à leve() */
  async joue(o) {
    if (this.seance) return { issue: 'absent', leve() {} }; const F = o.film ? await Promise.race([this.fiche(o.film), dors(900)]) || null : null; if (o.film && !F) return { issue: 'absent', leve() {} };
    const s = this.seance = new Seance(this, F, o), r = await s.promesse; if (o.film && r.issue !== 'absent') this.vus.add(o.film); if (r.issue !== 'absent' && o.vie != null) this.vus.add('planete:' + STORY[o.vie].id); return r;
  }
  /** la caméra du jeu descend du ciel jusqu'à l'animal, dans le fondu qui sort du nuage */
  descend() {
    const g = this.g, w = g.world, wy = w?.def?.atmos?.waterY ?? -1e5; if (CALME || !g.player || g.camFn) return; const eau = w?.def?.aquatic, H = eau ? Math.max(3, Math.min(9, wy - g.player.pos.y - .6)) : 46, D = 3.4, p = new THREE.Vector3(), q = new THREE.Quaternion(), bas = new THREE.Quaternion(), m = new THREE.Matrix4(), haut = new THREE.Vector3(), o = new THREE.Vector3(); let t = 0; const L = g.R.look, f0 = L.dof;
    const f = (C, dt) => { t += dt; const n = clamp(t / D), k = (1 - n) ** 3 * (1 + 2.2 * n); g.camFn = null; g.camUpdate(dt); if (!g.player) return; if (n >= 1 || !['intro', 'play'].includes(g.state)) { L.dof = f0; return; } g.camFn = f; p.copy(C.position); q.copy(C.quaternion); const a = g.cam.yaw; C.position.y += H * k; C.position.x -= Math.sin(a) * H * .42 * k; C.position.z -= Math.cos(a) * H * .42 * k; if (eau) C.position.y = Math.min(C.position.y, wy - .5); haut.set(Math.sin(a), .25, Math.cos(a)); m.lookAt(C.position, o.copy(g.player.pos), haut); bas.setFromRotationMatrix(m); C.quaternion.slerpQuaternions(q, bas, smooth(0, .55, k)); C.updateMatrixWorld(); };
    g.camFn = f;
  }
  /** sortie du film archéen : la caméra du jeu part de la dernière image (le brin dressé au centre, doré, sur fond flou bleu nuit, lueur orange à droite), puis recule et bascule derrière lui. Vu d'en haut, « devant » est déjà le haut de l'écran : aucun roulis. */
  brin() {
    const g = this.g, P0 = g.player; if (!P0 || g.camFn) return; const D = CALME ? .01 : 3.6, L = g.R.look, avant = { dof: L.dof, sat: L.sat, focusRange: L.focusRange }, lift0 = L.lift.clone(), fx = P0.c.fx?.value, teinte = P0.c.tint?.value, teinte0 = teinte?.clone(), corail = new THREE.Color('#ff8a34'), c = new THREE.Vector3(), o = new THREE.Vector3(), l = new THREE.Vector3(), q = new THREE.Vector3(); let t = 0; if (P0.c.wob != null) teinte?.copy(corail);
    const rend = () => { Object.assign(L, avant); L.lift.copy(lift0); if (fx) fx.w = 0; teinte?.copy(teinte0); }, f = (C, dt) => {
      t += dt; g.camFn = null; g.camUpdate(dt); const P = g.player; if (!P || P !== P0 || !['intro', 'play'].includes(g.state) || t > 6) return rend();
      const x = clamp((t - .9) / D), k = x * x * x * (x * (x * 6 - 15) + 10), nt = P.c.nt, n = nt?.length ?? 0; g.camFn = f; if (n && nt[0].w) { c.set(0, 0, 0); for (const b of nt) c.addScaledVector(b.w, 1 / n); o.copy(nt[0].w).sub(nt[n - 1].w); } else { c.copy(P.pos); o.set(Math.sin(P.yaw), 0, Math.cos(P.yaw)); }
      const cap = Math.atan2(o.x, o.z), long = Math.max(1.6, o.length() + .9), portrait = clamp(1 / C.aspect - .6), d0 = long * (1.62 + .9 * portrait); /* place de la caméra autour du brin : cap, hauteur, distance (en log) */ q.copy(C.position).sub(c); const d1 = q.length(), h1 = Math.asin(clamp(q.y / d1, -1, 1)), y1 = Math.atan2(-q.x, -q.z), h = lerp(1.36 - .05 * Math.min(t, 2), h1, k), y = cap + .16 + Math.atan2(Math.sin(y1 - cap - .16), Math.cos(y1 - cap - .16)) * k, d = d0 * (1 + .05 * t * (1 - k)) * (d1 / d0) ** k;
      l.copy(c); C.getWorldDirection(q); o.copy(C.position).addScaledVector(q, d1); l.lerp(o, k); C.position.set(l.x - Math.sin(y) * Math.cos(h) * d, l.y + Math.sin(h) * d, l.z - Math.cos(y) * Math.cos(h) * d); C.up.set(Math.sin(y) * Math.sin(h), Math.cos(h), Math.cos(y) * Math.sin(h)); C.lookAt(l); C.up.set(0, 1, 0); C.fov = lerp(38, C.fov, k); C.updateProjectionMatrix(); C.updateMatrixWorld();
      const r = 1 - smooth(1.5, 4.2, t); if (fx) fx.w = .82 * r; L.sat = avant.sat * (1 - .16 * r); L.dof = Math.max(avant.dof, 1.1 * (1 - k)); L.focus = d; L.lift.setRGB(lift0.r + .004 * r, lift0.g + .016 * r, lift0.b + .046 * r); L.focusRange = lerp(1.9, avant.focusRange, k); if (x >= 1 && r <= 0) { g.camFn = null; rend(); } };
    g.camFn = f;
  }
}

/** Planète de secours, si planete.js manque : un globe d'océan et de nuages, très simple. Même contrat que l'adaptateur. */
class GlobeSimple {
  constructor(g) { this.g = g; this.s = new THREE.Scene(); this.c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { k: { value: 0 }, a: { value: 1 }, R: { value: .6 }, tt: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 v; uniform float k,a,R,tt; float h(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float n(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); } float fb(vec3 p){ float s=0.,w=.5; for(int i=0;i<7;i++){ s+=w*n(p); p=p*2.03+1.7; w*=.52; } return s; }
    void main(){ vec2 p=vec2(v.x*a,v.y)/R; float r=length(p); vec3 L=normalize(vec3(-.6,.45,.55)), c=vec3(.002,.003,.006)+step(.9985,h(vec3(floor(v*420.),3.)))*.35; if(r<1.){ vec3 q=vec3(p,sqrt(1.-r*r)); float d=max(dot(q,L),0.); vec3 w=q+vec3(tt*.02,0.,0.); float o=smoothstep(.48,.72,fb(w*3.+fb(w*6.)*1.4)); c=mix(vec3(.01,.05,.10),vec3(.82,.86,.9),o)*(d*1.15+.004)+vec3(.25,.45,.8)*pow(1.-q.z,3.)*d*1.2; } else c+=vec3(.2,.42,.85)*exp(-(r-1.)*26.)*max(dot(normalize(vec3(p,.1)),L),0.); c=mix(c,vec3(.86,.89,.93),smoothstep(.55,1.,k)); gl_FragColor=vec4(pow(c,vec3(.4545)),1.); }` }); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m); this.q.frustumCulled = false; this.s.add(this.q); }
  /** k = 0..1 ; renvoie la largeur visible en mètres */
  get pret() { return true; }
  maj(k) { const W0 = TERRE * 2.9 * Math.max(1, innerWidth / innerHeight) / 1.78, W = W0 * (3000 / W0) ** (Math.max(0, k - .16) / .84) ** 1.5, r = this.g.R.r, u = this.m.uniforms; u.k.value = k; u.a.value = innerWidth / innerHeight; u.R.value = TERRE / W * innerWidth / innerHeight; u.tt.value += .016; r.setRenderTarget(null); r.render(this.s, this.c); return W; }
  fin() { this.m.dispose(); this.q.geometry.dispose(); }
}
/** relie planete.js au contrat {maj(k, dt) → largeur visible en m, fin()}. Elle prend la scène du moteur ; on la dessine donc avec g.R.render, bloom et étalonnage compris. */
class Planete {
  constructor(mod, g, o) { this.g = g; this.o = o; this.t = 0; this.p = mod.plongee(g, o.idx, { duree: o.duree, calme: o.calme, definition: o.definition }); this.p.fini.then(r => { if (r.erreur) { this.panne = true; console.warn('planète :', r.erreur.message ?? r.erreur); } }); }
  get pret() { return this.p.pret; }
  /** largeur visible : au départ à la distance du centre de la Terre (le trait mesure alors son vrai diamètre), puis au sol */
  maj(k, dt) { const { p, g, o } = this, R = g.R; if (!p.pret) return this.W || 2.4e7; if (o.calme) p.dessine(.5); else if (k < 1) p.update(dt); this.t += dt; if (o.nuage && k < 1) { /* la lumière de la planète glisse vers celle du nuage où commence le film : pas de blanc qui vire à l'ocre d'un coup */ const [a, b, c] = o.nuage.map(x => (x / 255) ** 2.2), m = .3 * a + .59 * b + .11 * c, n = smooth(.42, .84, k), T = R.look.tint; T.r *= lerp(1, a / m, n); T.g *= lerp(1, b / m, n); T.b *= lerp(1, c / m, n); } Object.assign(R.look, { flash: 0, bloom: .42, blur: 0, wave: 0, hurt: 0, dof: 0, rays: 0 }); /* la fin de métamorphose tourne encore derrière et rallume l'éclair */ R.enJeu = false; R.render(dt, this.t); const u = p.u, fov = 34 + 20 * smooth(.35, .85, u), d = p.altitude + 6371e3 * smooth(2.2e6, 11.6e6, p.altitude), W = 2 * Math.tan(fov * Math.PI / 360) * d * R.w / R.h; return this.W = W * (3000 * innerWidth / o.cadre() / (2 * Math.tan(27 * Math.PI / 180) * 2600 * R.w / R.h)) ** smooth(.55, 1, u); }
  fin() { this.p.dispose(!this.o.menage); }
}
async function ouvrePlanete(mod, g, o) { if (!mod?.plongee) return new GlobeSimple(g); try { return new Planete(mod, g, o); } catch (e) { console.warn('planète :', e); return new GlobeSimple(g); } }

let grain = null; /** tuile de grain argentique, fabriquée une fois */
function tuile() { if (grain) return grain; const c = document.createElement('canvas'), n = c.width = c.height = 220, x = c.getContext('2d'), I = x.createImageData(n, n), b = new Float32Array(n * n).map(() => (Math.random() + Math.random() + Math.random()) / 1.5 - 1); for (let i = 0; i < n * n; i++) { const v = 128 + 150 * (.62 * b[i] + .38 * (b[(i + 1) % (n * n)] + b[(i + n) % (n * n)]) * .7); I.data.set([v, v, v, 255], i * 4); } x.putImageData(I, 0, 0); return grain = c.toDataURL('image/png'); }

/** une projection, du premier noir au rendu de la main */
class Seance {
  constructor(P, F, o) {
    this.P = P; this.F = F; this.o = o; const g = this.g = P.g; this.vif = true; this.ph = 'ouvre'; this.t = 0; this.T = 0; this.TP = CALME ? 3.4 : o.film === 'archeen' ? 8 : o.film ? TP : 4 /* sans film, la planète ne fait que passer */; this.etat = g.state; this.N = TERRE; this.dit = new Set(); this.ans = F?.ans ?? STORY[o.vie]?.ans ?? 0; this.vieId = STORY[o.vie]?.id ?? F?.vie; this.promesse = new Promise(r => this.ok = r);
    // calques : image, voile de nuage, grain, vignettage, bandes, textes
    const d = this.dom = { im: el('div', 'plg-im'), vo: el('div', 'plg-vo'), gr: el('div', 'plg-gr'), txt: el('p', 'plg-t'), sous: el('p', 'plg-s'), num: el('span'), uni: el('small'), bar: el('i'), pas: el('p', 'plg-p', g.input?.doigt || matchMedia('(hover: none) and (pointer: coarse)').matches ? 'Touche l’écran pour passer' : 'Clic ou espace pour passer') }; d.co = el('div', 'plg-c', el('strong', '', d.num, d.uni), d.bar); d.gr.style.backgroundImage = `url(${tuile()})`;
    this.el = el('section', 'plg' + (CALME ? ' calme' : ''), d.im, d.vo, d.gr, el('div', 'plg-vg'), el('div', 'plg-h'), el('div', 'plg-b'), el('div', 'plg-tx', d.txt, d.sous), d.co, d.pas); this.el.setAttribute('aria-label', 'La plongée, film passable'); d.txt.setAttribute('aria-live', 'polite'); this._voile(o.depuis === 'blanc' ? [255, 247, 230] : [6, 6, 6], 1, 0); (document.getElementById('ui') ?? document.body).prepend(this.el);
    this.passe = e => { if (g.paused || document.hidden || this.T < .7 || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.type === 'keydown' && !['Space', 'Enter', 'ArrowRight'].includes(e.code) || e.target?.closest?.('button')) return; if (e.type === 'keydown') e.preventDefault(); this.saute(); }; addEventListener('pointerdown', this.passe); addEventListener('keydown', this.passe); this.cache = () => { if (!document.hidden || this.arret) return; this.arret = true; this.el.classList.add('arret'); this.son?.coupe(true); (this.ph === 'film' ? this.v : this.ph === 'retour' ? this.r : null)?.pause(); }; document.addEventListener('visibilitychange', this.cache);
    this.son = null; this.dernier = 0; this._ouvre().catch(e => { console.warn('plongée :', e); this.finit('absent'); }); requestAnimationFrame(t => this.tic(t));
  }
  async _ouvre() {
    const { g, P, F, o } = this; P._planete().then(m => this.mod = m); if (F) this._video(); const travail = o.avant?.(); if (travail) await Promise.race([travail, dors(PATIENCE * 1000)]); if (!this.vif) return;
    this.pl = await ouvrePlanete(await P._planete(), g, { idx: STORY.findIndex(s => s.id === this.vieId), calme: CALME, duree: this.TP, definition: g.input?.doigt ? .6 : 1, menage: !!g.input?.doigt, cadre: () => this.cadre, nuage: F?.nuage }); if (!this.vif) return this.pl?.fin(); for (let q = 0; q < PATIENCE * 1000 && !this.pl.pret && !this.pl.panne; q += 40) { await dors(40); if (!this.vif) return; } this.sansPl = !this.pl.pret; if (this.sansPl) { console.warn('planète pas prête : on commence dans le nuage'); if (!F) return this.finit('absent'); } g.noRender = true; this.ph = 'planete'; this.t = this.sansPl ? this.TP * .9 : 0; this.son = g.audio?.plongee?.() ?? null; this._son(0); await image(); if (!this.sansPl) { if (o.depuis === 'blanc' && !CALME) this._soleil(); else this._voile(null, 0, .75); } this.el.classList.add('on');
  }
  /** prépare les deux lecteurs : fichier déjà en mémoire, sinon lecture directe du réseau */
  _video() {
    const { P, F, o } = this, id = o.film, fait = (cle, nom) => { const S = P.stock[id], v = document.createElement('video'), vite = S && (S.url[cle] || S.reste && S.debit && S.reste / S.debit < 4500), direct = () => { if (v.direct || !this.vif) return; v.direct = true; v.src = `${BASE}${nom}_${P.def}.mp4`; v.load(); }; v.muted = v.defaultMuted = v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.disablePictureInPicture = true; v.disableRemotePlayback = true; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true'); v.onerror = () => { if (!this.vif || !v.getAttribute('src')) return; if (!v.direct) direct(); else v.panne = true; };
      if (vite && S.url[cle]) { v.src = S.url[cle]; v.load(); } else if (vite) S.p.then(() => { if (!this.vif) return; S.url[cle] ? (v.src = S.url[cle], v.load()) : direct(); }); else { if (S && cle === 'film') { if (S.debit && F.octets[P.def] / S.debit > (this.TP + F.duree * .6) * 1000) P.lent = true; /* ligne trop juste pour cette définition : lecture directe en 720p */ S.ctl.abort(); } direct(); } this.dom.im.append(v); return v; };
    this.v = fait('film', id); if (F.retour) this.r = fait('retour', id + '_retour');
  }
  _voile(c, a, d) { const s = this.dom.vo.style; if (c) this.dom.vo.classList.remove('soleil', 'part'), s.backgroundColor = `rgb(${c.join(',')})`; s.transition = d ? `opacity ${d}s ${a ? 'ease-in' : 'ease-out'}` : 'none'; s.opacity = a; }
  /** l'éclair blanc de la métamorphose se referme sur le soleil, au bord de la planète */
  async _soleil() { const v = this.dom.vo, c = this.mod?.lieu?.(STORY.findIndex(s => s.id === this.vieId))?.cote ?? 1; v.style.setProperty('--sx', 50 - 4.5 * c + '%'); v.style.setProperty('--sy', '39%'); v.style.backgroundColor = 'transparent'; v.classList.add('soleil'); await image(); await image(); v.classList.add('part'); await dors(1050); if (!this.vif || this.saut || this.ph !== 'planete') return; v.style.transition = 'none'; v.style.opacity = 0; v.classList.remove('soleil', 'part'); }
  /** place de l'image à l'écran : la vidéo couvre tout, centrée */
  get cadre() { const w = innerWidth, h = innerHeight; if (this._cw !== w || this._ch !== h) { this._cw = w; this._ch = h; this._c = Math.max(w, this.dom.im.offsetHeight * 16 / 9); } return this._c; }
  _montre(v) { for (const x of this.dom.im.children) x.classList.toggle('vu', x === v); }
  /** lance un lecteur et ne le montre qu'à sa première image vraiment dessinée */
  async _lance(v, puis) { let vu = false; const ok = () => { if (vu || !this.vif) return; vu = true; this._montre(v); puis?.(); }; v.requestVideoFrameCallback ? v.requestVideoFrameCallback(ok) : v.addEventListener('timeupdate', ok, { once: true }); try { await v.play(); } catch (e) { if (this.vif && e.name !== 'AbortError') { v.panne = true; console.warn('plongée, lecture :', e.name); } } }
  tic(now) {
    if (!this.vif) return; requestAnimationFrame(t => this.tic(t)); const g = this.g, dt = Math.min(.1, (now - (this.av ?? now)) / 1000); this.av = now; if (g.state !== this.etat) return this.finit('quitte'); if (this.ph === 'ouvre' || this.ph === 'leve') return;
    this.dtE = dt; const arret = !!(g.paused || document.hidden); if (arret !== !!this.arret) { this.arret = arret; this.el.classList.toggle('arret', arret); this.son?.coupe(arret); const v = this.ph === 'film' ? this.v : this.ph === 'retour' ? this.r : null; if (v) arret ? v.pause() : v.play().catch(() => {}); } if (arret) return;
    this.t += dt; this.T += dt; const F = this.F, t = this.t; let W = 1, px = innerWidth, k = 0;
    if (this.ph === 'planete' || this.ph === 'nuage') {
      const TP = this.TP, n = clamp(t / TP); if (!this.pl) return; W = this.W = this.pl.maj(this.ph === 'nuage' ? 1 : n, dt); this.lgP = lg(W); k = n; if (n > .86 && !this.blanc) { this.blanc = true; this._voile(F?.nuage ?? [236, 240, 244], 1, TP * .13); if (CALME) this.dom.vo.style.transitionDuration = '.7s'; } this._textes(t, [[TP * .16, TP * .74, quand(this.ans), this.ans > 5.4e8 ? 'Continents, ciel et Lune : une hypothèse' : '']]);
      if (t >= TP) { if (!F) return this.finit('fini'); if (this.ph === 'planete') { this.ph = 'nuage'; } if (CALME) { this.ph = 'fondu'; return this._fixes(); } if (this.v.panne || t > TP + PATIENCE) return this.finit(this.v.panne ? 'absent' : 'lent'); if ((this.v.readyState >= 3 || t > TP + .4 && this.v.readyState >= 1) && !this.lance) /* certains téléphones ne chargent la suite qu'une fois la lecture demandée ; l'image n'apparaît que quand elle est vraiment là */ { this.lance = true; this._lance(this.v, () => { this.ph = 'film'; this.pl.fin(); this.pl = null; this._voile(null, 0, .5); this.o.pendant && setTimeout(() => this.vif && this.o.pendant(), 3600); }); } }
    } else if (this.ph === 'film') {
      px = this.cadre; const v = this.v, c = v.currentTime; if (v.paused && !v.ended) v.play().catch(() => {}); if (c > (this.c ?? -1)) { this.c = c; this.gel = 0; } else if ((this.gel = (this.gel || 0) + dt) > PATIENCE && !v.ended) { console.warn('plongée : la vidéo ne suit pas'); return this.finit('passe'); } W = 10 ** lgW(F, c); this.tf = c; this._textes(c, F.textes); if (v.ended || c >= F.duree - .03) { this.ph = 'tenue'; this.t = 0; }
    } else if (this.ph === 'tenue') { px = this.cadre; this.tf = F.duree + t; W = 10 ** lgW(F, F.duree); this._textes(this.tf, F.textes); if (t >= (F.tenue ?? .5) && !this.lanceR) { this.lanceR = true; if (!this.r || this.r.panne || this.r.readyState < 3) return this.finit('fini'); this._lance(this.r, () => { this.ph = 'retour'; this.t = 0; this._textes(-1, []); this.son?.evt('aspire'); }); } if (t > (F.tenue ?? .5) + .8) return this.finit('fini');
    } else if (this.ph === 'retour') { px = this.cadre; const R = F.retour, u = clamp(this.r.currentTime / R.duree), e = u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2; this.tf = F.duree + (F.tenue ?? 0) + u * R.duree; W = 10 ** lgW(F, lerp(F.duree, R.vers, e)); if (this.r.ended || u > .985 || t > R.duree + 1) return this._compte(W, px, true), this._son(this.tf), this.finit('fini'); }
    else if (this.ph === 'fixe') { px = this.cadre; W = this.Wf; }
    this._compte(W, px); this._encre(); this._son(this.ph === 'planete' || this.ph === 'nuage' ? null : this.tf);
  }
  _son(tf) { if (!this.son) return; const e = etatSon(this.F, tf == null ? Math.min(this.t, this.TP - .001) : this.TP + (tf || 0), this.TP, tf == null ? this.lgP : null); for (const [q, n] of e.evts) if (tf != null && this.TP + tf >= q && n !== 'aspire' && !this.dit.has(n + q)) { this.dit.add(n + q); this.son.evt(n); } this.son.regle(e); }
  /** un seul nombre, et le trait qui a exactement cette longueur à l'image : du diamètre de la Terre à la largeur de l'ADN */
  _compte(W, px, fixe) {
    const d = this.dom, F = this.F, w = innerWidth, base = clamp(w * .2, 120, 300); let L; if (this.ph === 'planete' || this.ph === 'nuage') L = lerp(Math.min(TERRE / W * px, w * .86), base, smooth(.10, .42, this.t / this.TP)); else { const f = F.fin / 10 ** lgW(F, F.duree) * px, k = this.ph === 'retour' ? 1 - smooth(.2, .8, this.t / F.retour.duree) : smooth(F.duree - 5.5, F.duree - .6, this.tf ?? 0); L = lerp(base, f, k); } // en portrait l'ADN dépasse l'écran : le trait aussi, et le nombre reste juste
    let N = W * L / px; if (this.ph !== 'retour' && this.ph !== 'fixe') { N = Math.min(N, this.N); if (this.ph === 'planete' && this.t < this.TP * .12) N = TERRE; this.N = N; } else if (this.ph === 'retour') N = this.N = Math.max(N, this.N); const arr = fixe || this.ph === 'tenue' || this.ph === 'fixe' || this.ph === 'film' && this.F.duree - this.tf < .35, [n, u] = ecrit(N, arr); if (d.num.textContent !== n) d.num.textContent = n; if (d.uni.textContent !== u) d.uni.textContent = u; d.bar.style.width = L.toFixed(1) + 'px';
  }
  /** nombre et trait : toujours ivoire, sur un voile sombre très diffus d'autant plus présent que l'image est claire (mesurée au montage) ; encre sombre seulement dans le blanc du nuage, une fois, puis plus jamais */
  _encre() {
    const F = this.F, vol = this.ph === 'planete' || this.ph === 'nuage', n = this.t / this.TP, x = (this.tf ?? 0) / .25, q = i => F?.clair?.[Math.min(F.clair.length - 1, Math.max(0, i))] ?? .3, l = vol ? .3 + .5 * smooth(.62, .8, n) : this.ph === 'film' ? lerp(q(Math.floor(x)), q(Math.floor(x) + 1), x % 1) : this.ph === 'retour' ? .45 : q(1e9);
    if (vol && n > .905 && !this.sorti) this.nuee = true; else if (this.nuee && !vol && (l < .7 || this.tf > 1.2)) { this.nuee = false; this.sorti = true; } const c = !!this.nuee; if (c !== this.clair) this.el.classList.toggle('clair', this.clair = c); if (vol !== this.direct) this.el.classList.toggle('direct', this.direct = vol);
    const ec = vol ? n > .82 : this.ph === 'film' && Math.abs(this.tf - (F.sons?.surface ?? 3.1) - .3) < .75, but = c ? 0 : ec ? .48 : .36 + .64 * smooth(.22, .6, l), /* sur l'écume, unie, un voile plein ferait une tache */ v0 = this.voile ?? but, v = c ? 0 : +(v0 + (but - v0) * (1 - Math.exp(-(this.dtE ?? .016) * (but > v0 ? 9 : ec ? 7 : 1.4)))).toFixed(3); /* monte vite, redescend lentement : jamais de battement */ if (v !== this.voile) this.el.style.setProperty('--ve', this.voile = v);
  }
  _textes(t, L) { const x = L.find(q => t >= q[0] && t < q[1]), d = this.dom; if (x === this.tx) return; this.tx = x; if (!x) { d.txt.parentElement.classList.remove('on'); return; } d.txt.textContent = x[2]; d.sous.textContent = x[3] || ''; d.txt.parentElement.classList.add('on'); }
  /** mouvement réduit : une image fixe par plan, en fondu, sans aucun zoom */
  async _fixes() {
    if (this.fx) return; this.fx = true; const { F, o } = this; o.pendant?.(); this.pl?.fin(); this.pl = null; for (const p of F.plans) { const i = new Image(); i.src = `${BASE}${o.film}_${p.id}.jpg`; i.alt = ''; try { await Promise.race([i.decode(), dors(PATIENCE * 1000).then(() => { throw 0; })]); } catch { continue; } if (!this.vif) return; this.dom.im.append(i); await image(); await image(); this.ph = 'fixe'; const t = p.image ?? (p.de + p.a) / 2; this.Wf = 10 ** lgW(F, t); this.tf = t; this._montre(i); this._voile(null, 0, .7); const x = F.textes.find(q => q[0] < p.a && q[1] > p.de); this._textes(1, x ? [[0, 2, x[2]]] : []); for (let q = 0; q < 24; ) { await dors(100); if (!this.vif) return; if (!this.arret) q++; } } if (this.ph !== 'fixe') return this.finit('absent'); this.finit('fini'); }
  /** un seul appui passe toute la séance : voile rapide, puis la suite */
  saute() { if (this.saut || !this.vif || this.ph === 'leve') return; this.saut = true; this._voile(this.F && this.ph !== 'planete' && this.ph !== 'nuage' ? [6, 9, 12] : [236, 240, 244], 1, CALME ? .4 : .22); this._textes(-1, []); setTimeout(() => this.finit('passe'), CALME ? 420 : 240); }
  /** l'image reste couverte ; celui qui a lancé la séance prépare la suite puis appelle leve(durée) */
  finit(issue) {
    if (!this.vif || this.ph === 'leve') return; this._ote(); if (issue === 'quitte') { this.ferme(); return this.ok({ issue, leve() {} }); } this.ph = 'leve'; if (issue === 'absent' || issue === 'lent') { if (issue === 'lent') this.P.lent = true; issue = 'absent'; } this.dom.co.classList.add('part'); this.dom.pas.classList.add('part'); this.pl?.fin(); this.pl = null; this.g.noRender = false; this.g.input?.take?.();
    this.ok({ issue, leve: (d = .9) => this._leve(d) }); setTimeout(() => this.vif && !this.leveT && this._leve(.5), 20000); }
  async _leve(d) { if (this.leveT || !this.vif) return; this.leveT = true; for (let i = 0; i < 4; i++) await image(); this.son?.fin(d + .3); this.son = null; const s = this.el.style; s.transition = `opacity ${d}s cubic-bezier(.45,0,.3,1)`; this.el.classList.add('leve'); s.opacity = 0; await dors(d * 1000 + 60); this.ferme(); }
  _ote() { document.removeEventListener('visibilitychange', this.cache); removeEventListener('pointerdown', this.passe); removeEventListener('keydown', this.passe); }
  /** rend tout : écouteurs, décodeurs, mémoire vidéo */
  ferme() { if (!this.vif) return; this.vif = false; this._ote(); this.son?.fin(.3); this.pl?.fin(); this.pl = null; this.g.noRender = false; for (const v of [this.v, this.r]) if (v) { v.onerror = null; v.pause(); v.removeAttribute('src'); v.load(); } this.el.remove(); this.P.seance = null; if (this.o.film && !this.o.garde) this.P.oublie(this.o.film); }
}
