// Bêtes de la ville : pigeon biset (ailes repliées au sol, déployées en vol) et chien fauve qui t'adopte.
// Le chien obéit à l'étape : c.mouille (0..1, pelage collé et sombre), c.ebroue (secondes restantes, il se secoue du nez à la queue), c.assis (0..1).
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), cl = x => Math.max(0, Math.min(1, x)), sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const pigeon = {
  id: 'pigeon', file: 'ville', skin: 'feather', col: '#8b95a5', rough: .62, res: 60, k: .016, bump: .5, rim: .5,
  anim: { stride: 1.5, bob: .05, crouch: .02, lift: .35, breath: 3, eatDown: 1.9, lookK: .5, tailSway: 0, legSway: 0 },
  preview: { faceD: .12, faceZ: .03 },
  build(c) {
    c.bone('root', null, [0, .108, -.01]);
    c.tube([[0, .098, -.150, .012, 1.5], [0, .104, -.085, .036, 1.12], [0, .112, -.01, .056, 1.02], [0, .128, .058, .050, 1]], { bones: ['spine', 'chest'], at: [0, 2], parent: 'root', seg: 4 });
    c.tube([[0, .140, .066, .043, 1], [0, .172, .088, .026, 1], [0, .198, .096, .020, 1]], { bones: ['neck1'], parent: 'chest', seg: 3 });
    c.bone('head', 'neck1', [0, .198, .096]); c.ell([0, .208, .108], [.0195, .0205, .026], { bone: 'head', k: .012 });
    c.spike([0, .206, .128], [0, .196, .157], .0062, { bone: 'head', col: '#3b3638', bend: [0, .004, .004] }); c.ell([0, .210, .131], [.0065, .004, .006], { bone: 'head', k: .003, col: '#e9e6e0' });
    c.eye([.0172, .212, .114], .0052, { bone: 'head', iris: '#e2571a', look: [.95, .1, .3] });
    // aile repliée (sculptée) + aile déployée (nappe, masquée au sol)
    c.ell([.042, .122, -.022], [.017, .036, .092], { bone: 'spine', m: true, k: .010, rot: [-.10, -.10, .16] });
    for (const s of ['wL', 'wR']) { } c.bone('wL_0', 'chest', [.040, .142, .022], true); c.bone('wL_1', 'wL_0', [.150, .150, .030], true);
    c.fin([[.034, .142, .048], [.090, .148, .062], [.155, .150, .058], [.235, .149, .030], [.315, .147, -.030]], [[.034, .136, -.070], [.095, .140, -.085], [.160, .142, -.090], [.235, .142, -.095], [.322, .145, -.050]], { bones: ['wL_0', 'wL_0', 'wL_1', 'wL_1'], nu: 22, nv: 5, col: '#a7b0bc', col2: '#4b515c', rays: 26, ragged: true, flutter: .05, m: true, rough: .7 });
    c.bone('tail', 'spine', [0, .100, -.13]); c.fin([[-.020, .102, -.125], [0, .106, -.125], [.020, .102, -.125]], [[-.044, .092, -.226], [0, .096, -.236], [.044, .092, -.226]], { bone: 'tail', nu: 10, nv: 4, col: '#8a93a2', col2: '#2b2e36', rays: 11, flutter: 0, rough: .7 });
    c.leg({ name: 'H', parent: 'root', type: 'planti', pts: [[.026, .080, -.004, .018], [.029, .046, .016, .0055], [.029, .010, -.004, .0032], [.029, .004, .020, .0036]], k: .006, gk: .012, col: '#a8574e', fur: 0, toes: { n: 3, len: .028, r: .0032, spread: 1.3, claw: .005, clawR: .0016 } });
    c.front = []; c.back = []; c.neck = ['neck1', 'head'];
  },
  paint(p, n, c, w) { if (w.mat || p[1] < .06) return c; const [x, y, z] = p, W = sm(.030, .040, Math.abs(x)) * sm(.085, .10, y) * (1 - sm(.045, .07, z)); let k = mix([.50, .545, .61], [.60, .645, .70], sm(.1, .15, y)); k = mix(k, [.70, .735, .78], W); const bar = W * (sm(-.062, -.056, z + (y - .12) * .5) * (1 - sm(-.046, -.040, z + (y - .12) * .5)) + sm(-.092, -.086, z + (y - .12) * .5) * (1 - sm(-.078, -.072, z + (y - .12) * .5))); k = mix(k, [.12, .125, .15], cl(bar)); k = mix(k, [.33, .36, .42], sm(.178, .195, y)); const nk = sm(.135, .155, y) * (1 - sm(.176, .19, y)) * sm(.03, .06, z); k = mix(k, mix([.42, .32, .46], [.24, .41, .38], sm(-.35, .45, n[1] + (z - .07) * -4)), nk * .7); return k; },
  animate(c, dt, s) { const B = s.B, air = s.mode === 'air', f = c.fl = (c.fl ?? 0) + ((air ? 1 : 0) - (c.fl ?? 0)) * Math.min(1, dt * 14), k = Math.max(.001, f); for (const n of ['wL_0', 'wR_0']) B[n]?.scale.setScalar(k); if (f > .02) { const p = c.t * 34, a = Math.sin(p) * .95, b = Math.sin(p - .9) * .7; s.rz(B.wL_0, a + .15); s.rz(B.wR_0, -a - .15); s.rz(B.wL_1, b * .8); s.rz(B.wR_1, -b * .8); c.list[0].position.y -= Math.sin(p) * .012; } else if (s.sp > .05) { const u = (c.cycle * 2) % 1, h = u < .7 ? .5 - u / .7 : -.5 + (u - .7) / .3; B.neck1.position.z += h * .026; } }
};
export const chien = {
  id: 'chien', file: 'ville', skin: 'fur', col: '#a8703c', rough: .75, res: 84, k: .05, bump: .5, fur: { len: .026, density: 280, droop: .75 }, fine: { min: [-.15, .60, .36], max: [.15, .92, .70], k: 2 },
  anim: { stride: 1.7, bob: .05, gallop: true, crouch: .03, jawOpen: .45, jawIdle: .16, tailSway: .1, lift: .22, lookK: .8 }, preview: { faceD: .3, faceZ: .10 },
  build(c) {
    c.bone('root', null, [0, .50, -.22]);
    c.tube([[0, .505, -.33, .098, .95], [0, .515, -.16, .108, .92], [0, .495, .04, .130, .90], [0, .500, .20, .134, .88], [0, .535, .29, .108, .9]], { bones: ['spine', 'chest'], at: [0, 2], parent: 'root', seg: 3 });
    c.tube([[0, .555, .26, .100, .95], [0, .655, .355, .078, .98], [0, .735, .415, .072, 1]], { bones: ['neck1'], parent: 'chest', seg: 3 });
    c.bone('head', 'neck1', [0, .735, .415]);
    c.ell([0, .772, .452], [.074, .068, .082], { bone: 'head', k: .04, fur: .55 }); c.ell([0, .742, .552], [.036, .034, .078], { bone: 'head', k: .03, fur: .25, col: '#e8dcc8' }); c.ell([.034, .752, .475], [.030, .034, .040], { bone: 'head', m: true, k: .03, fur: .4 });
    c.bone('jaw', 'head', [0, .722, .490]); c.ell([0, .706, .550], [.026, .012, .064], { bone: 'jaw', g: 'jaw', gk: .015, fur: .2, col: '#e8dcc8' }); c.ell([0, .719, .575], [.026, .0045, .050], { sub: true, k: .005, bone: 'jaw', col: '#7a3230', mat: 'flesh', fur: 0 }); c.ell([0, .717, .580], [.015, .005, .046], { bone: 'jaw', g: 'jaw', gk: .01, k: .006, col: '#d8707a', mat: 'flesh', fur: 0 });
    c.ell([0, .762, .628], [.017, .013, .013], { bone: 'head', k: .006, col: '#171312', mat: 'flesh', fur: 0, rough: .2 }); c.ell([.047, .787, .510], [.019, .017, .017], { bone: 'head', m: true, k: .012, fur: 0, col: '#3a2415' }); c.eye([.0535, .789, .518], .0128, { bone: 'head', iris: '#4a2a12', look: [.55, .15, .82] });
    c.tube([[.050, .826, .425, .022, .6], [.082, .826, .420, .030, .45], [.106, .775, .432, .032, .4], [.104, .715, .445, .016, .4]], { bones: ['oL_0', 'oL_1'], at: [0, 2], parent: 'head', m: true, k: .015, fur: .5, col: '#7a4a26', seg: 3 });
    c.tube([[0, .545, -.36, .046, 1], [0, .625, -.470, .042, 1], [0, .735, -.520, .040, 1], [0, .830, -.470, .014, 1]], { bones: ['t0', 't1', 't2'], parent: 'root', seg: 3, fur: 1.6 });
    const toes = { n: 4, r: .014, spread: .8, claw: .012, clawR: .005, len: .062 };
    c.leg({ name: 'F', front: true, parent: 'chest', pts: [[.080, .470, .205, .068], [.088, .305, .150, .036], [.088, .135, .180, .022], [.088, .030, .172, .021], [.088, .016, .228, .018]], gk: .07, k: .03, toes });
    c.leg({ name: 'H', parent: 'root', pts: [[.076, .470, -.275, .086], [.092, .305, -.200, .046], [.092, .160, -.338, .022], [.092, .032, -.300, .021], [.092, .016, -.242, .018]], gk: .08, k: .03, toes });
    c.front = ['spine', 'chest']; c.back = ['t0', 't1', 't2']; c.neck = ['neck1', 'head'];
  },
  paint(p, n, c, w) { if (w.mat) return c; const [x, y, z] = p, wh = [.93, .89, .81]; let k = mix([.66, .49, .33], [.42, .29, .19], sm(.52, .62, y) * (1 - sm(.22, .34, z))); k = mix(k, wh, sm(.25, .33, z) * (1 - sm(.62, .70, y)) * sm(.2, -.3, n[1])); k = mix(k, wh, (1 - sm(.13, .20, y))); k = mix(k, wh, sm(-.1, -.55, n[1]) * sm(.3, .4, y) * (1 - sm(.55, .6, y)) * .7); if (z < -.42) k = mix(k, wh, sm(.74, .79, y)); if (y > .68 && z > .38) k = mix(k, wh, Math.max(sm(.52, .56, z), (1 - sm(.010, .024, Math.abs(x))) * sm(.44, .48, z))); return w.fur < .12 ? mix(k, [.20, .13, .09], .8) : k; },
  animate(c, dt, s) { const B = s.B, w = Math.sin(c.t * (s.sp > 2 ? 8 : 13)) * (c.joie ?? .8); s.ry(B.t0, w * .35); s.ry(B.t1, w * .4); s.ry(B.t2, w * .35); const f = Math.sin(c.cycle * Math.PI * 4) * .18 * Math.min(1, s.sp); s.rz(B.oL_0, f); s.rz(B.oR_0, -f);
    if (c.mouille !== undefined && c.furMat) { const m = c.mouille, u = c.furMat.furU.value; u.x = .026 * (1 - .52 * m); u.w = .75 + .22 * m; c.furMat.roughness = .75 - .42 * m; c.fx.value.w = .40 * m; }
    if (c.ebroue > 0) { c.ebroue -= dt; const k = Math.min(1, c.ebroue * 3, (1.5 - c.ebroue) * 6), p = c.t * 46; ['head', 'neck1', 'chest', 'spine', 't0', 't1'].forEach((n, i) => s.rz(B[n], k * [.62, .34, -.10, .30, .4, .5][i] * Math.sin(p - i * .75))); s.rz(B.oL_0, k * Math.sin(p - .6) * 1.3); s.rz(B.oR_0, k * Math.sin(p - .6) * 1.3); s.rx(B.neck1, k * .30); }
    c.kA = (c.kA ?? 0) + ((c.assis || 0) - (c.kA ?? 0)) * Math.min(1, dt * 7); if (c.kA > .01) { const k = c.kA, vers = (n, a) => { const b = B[n], q = b?.quaternion; if (!q) return; const w = Math.cos(a / 2), x = Math.sin(a / 2), d = q.x * x + q.w * w < 0 ? -1 : 1; q.set(q.x + (x * d - q.x) * k, q.y * (1 - k), q.z * (1 - k), q.w + (w * d - q.w) * k).normalize(); }; c.list[0].position.y -= .25 * k; s.rx(c.list[0], -.62 * k); for (const c of ['L', 'R']) { vers(`H${c}_0`, -.90); vers(`H${c}_1`, 1.14); vers(`H${c}_2`, -.57); vers(`H${c}_3`, .95); vers(`F${c}_0`, .62); vers(`F${c}_1`, 0); vers(`F${c}_2`, 0); vers(`F${c}_3`, 0); } s.rx(B.neck1, .34 * k); s.rx(B.t0, -.35 * k); } }
};
export default pigeon;
