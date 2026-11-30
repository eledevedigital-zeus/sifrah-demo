/* Lúa: malla continua con huesos, hecha por secciones. */
(function (G) {
  'use strict';
  const T = G.THREE, PI = Math.PI, C = new T.Color();
  const HUESOS = [['cadera', -1, 0, .93, 0], ['torso', 0, 0, 1.08, 0], ['pecho', 1, 0, 1.24, 0], ['cuello', 2, 0, 1.41, -.01], ['cabeza', 3, 0, 1.48, 0],
    ['brI', 2, .145, 1.362, -.01], ['coI', 5, .192, 1.12, -.02], ['maI', 6, .222, .9, 0], ['brD', 2, -.145, 1.362, -.01], ['coD', 8, -.192, 1.12, -.02], ['maD', 9, -.222, .9, 0],
    ['muI', 0, .085, .9, 0], ['roI', 11, .088, .49, .012], ['piI', 12, .088, .09, -.01], ['muD', 0, -.085, .9, 0], ['roD', 14, -.088, .49, .012], ['piD', 15, -.088, .09, -.01],
    ['pe1', 4, 0, 1.56, -.09], ['pe2', 17, 0, 1.38, -.13], ['pe3', 18, 0, 1.22, -.14], ['faI', 0, .1, .88, 0], ['faD', 0, -.1, .88, 0]];
  const B = {}; HUESOS.forEach((h, i) => { B[h[0]] = i; });
  const st = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const mix = (a, b, t) => [[a, 1 - t], [b, t]];

  function crear(atu, peinado) {
    const M = [0, 1].map(() => ({ p: [], c: [], i: [], si: [], sw: [] }));
    const A = G.CONFIG.atuendos[atu], PIEL = 0xe9b596, PELO = 0x5a352c, PELO2 = 0x7a4a38, ORO = 0xf2c25e;
    const v = (m, x, y, z, col, w, k) => {
      C.setHex(col); k = k || 1; m.p.push(x, y, z); m.c.push(C.r * k, C.g * k, C.b * k);
      const q = w.slice().sort((a, b) => b[1] - a[1]).slice(0, 4), s = q.reduce((a, b) => a + b[1], 0) || 1;
      for (let j = 0; j < 4; j++) { m.si.push(q[j] ? q[j][0] : 0); m.sw.push(q[j] ? q[j][1] / s : 0); }
      return m.p.length / 3 - 1;
    };
    const V3 = (x, y, z) => new T.Vector3(x, y, z);
    // superficie por secciones
    const loft = (S, seg, m, fw) => {
      m = m || M[0]; const base = m.p.length / 3;
      S.forEach((s, r) => {
        for (let j = 0; j < seg; j++) {
          const t = j / seg * 2 * PI, e = s.e || 1, cx = Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), e), cz = Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), e), k = s.f ? s.f(t) : 1;
          let x, y, z;
          if (s.u) { x = s.c[0] + s.u.x * cx * s.a * k + s.v.x * cz * s.b * k; y = s.c[1] + s.u.y * cx * s.a * k + s.v.y * cz * s.b * k; z = s.c[2] + s.u.z * cx * s.a * k + s.v.z * cz * s.b * k; }
          else { x = s.c[0] + cx * s.a * k; y = s.c[1]; z = s.c[2] + cz * (cz > 0 && s.bf ? s.bf : s.b) * k; }
          v(m, x, y, z, typeof s.col === 'function' ? s.col(t) : s.col, fw ? fw(x, y, z) : s.w);
        }
      });
      for (let r = 0; r < S.length - 1; r++) for (let j = 0; j < seg; j++) { const a = base + r * seg + j, b = base + r * seg + (j + 1) % seg; m.i.push(a, b, a + seg, b, b + seg, a + seg); }
      const cap = (r, inv) => { const s = S[r], o = v(m, s.c[0], s.c[1], s.c[2], typeof s.col === 'function' ? s.col(0) : s.col, fw ? fw(s.c[0], s.c[1], s.c[2]) : s.w); for (let j = 0; j < seg; j++) { const a = base + r * seg + j, b = base + r * seg + (j + 1) % seg; if (inv) m.i.push(o, b, a); else m.i.push(o, a, b); } };
      cap(0, true); cap(S.length - 1, false);
    };
    const mechon = (P, a, b, n, seg, w, col) => {
      const cu = new T.CatmullRomCurve3(P.map(p => V3(...p))), S = [];
      for (let i = 0; i <= n; i++) { const t = i / n, p = cu.getPoint(t), d = cu.getTangent(t), u = V3(1, 0, 0).addScaledVector(d, -d.x).normalize(), q = V3().crossVectors(u, d).normalize(); S.push({ c: [p.x, p.y, p.z], a: a(t), b: b(t), u, v: q, w: w(t, p), col: typeof col === 'function' ? col(t) : col }); }
      loft(S, seg);
    };
    const elip = (x, y, z, a, b, c, col, w, m, seg, rot) => {
      m = m || M[0]; seg = seg || 10; const base = m.p.length / 3, h = Math.max(5, seg >> 1), E = rot ? new T.Euler(...rot) : null, V = V3();
      for (let i = 0; i <= h; i++) for (let j = 0; j < seg; j++) { const f = i / h * PI, t = j / seg * 2 * PI; V.set(Math.sin(f) * Math.cos(t) * a, Math.cos(f) * b, Math.sin(f) * Math.sin(t) * c); if (E) V.applyEuler(E); v(m, x + V.x, y + V.y, z + V.z, col, w); }
      for (let i = 0; i < h; i++) for (let j = 0; j < seg; j++) { const p = base + i * seg + j, q = base + i * seg + (j + 1) % seg; m.i.push(p, q, p + seg, q, q + seg, p + seg); }
    };
    const toro = (x, y, z, R, r, col, w, rot, sx, n) => {
      const m = M[1], base = m.p.length / 3, E = new T.Euler(...rot), V = V3(); n = n || 20;
      for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const a = i / n * 2 * PI, b = j / 6 * 2 * PI; V.set((R + r * Math.cos(b)) * Math.cos(a) * (sx || 1), (R + r * Math.cos(b)) * Math.sin(a), r * Math.sin(b)).applyEuler(E); v(m, x + V.x, y + V.y, z + V.z, col, w); }
      for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const i2 = (i + 1) % n, j2 = (j + 1) % 6, p = base + i * 6 + j, q = base + i2 * 6 + j, p2 = base + i * 6 + j2, q2 = base + i2 * 6 + j2; m.i.push(p, q, p2, q, q2, p2); }
    };
    const wT = y => y > 1.36 ? mix(B.pecho, B.cuello, st(1.385, 1.44, y)) : y > 1.14 ? mix(B.torso, B.pecho, st(1.14, 1.28, y)) : mix(B.cadera, B.torso, st(.98, 1.12, y));

    /* torso continuo con cuello */
    const VE = A.vestido;
    const tor = [[.93, .148, .112, .105], [.98, .142, .105, .1], [1.04, .118, .09, .088], [1.09, .104, .081, .08], [1.14, .108, .084, .083], [1.2, .124, .1, .09], [1.25, .135, .118, .095], [1.29, .142, .113, .097], [1.33, .147, .097, .095], [1.355, .142, .085, .088], [1.375, .118, .073, .077], [1.39, .087, .063, .066], [1.403, .064, .054, .058], [1.418, .05, .047, .05], [1.45, .044, .042, .044], [1.49, .043, .042, .044], [1.53, .045, .044, .045]];
    { const nue = []; tor.forEach(q => { nue.push(q); if (q[0] === 1.39) nue.push(q.slice()); }); let pas = 0; nue.forEach(q => { q[4] = q[0] > 1.39 || (q[0] === 1.39 && pas++) ? PIEL : VE; }); loft(nue.map(r => ({ c: [0, r[0], r[0] > 1.36 ? (1.36 - r[0]) * .1 : 0], a: r[1], bf: r[2], b: r[3], e: r[0] > 1.1 && r[0] < 1.38 ? .88 : 1, col: r[4], w: wT(r[0]) })), 26); }

    /* brazos: nacen dentro del torso; una sola superficie hasta la muñeca */
    for (const s of [1, -1]) {
      const H = s > 0 ? B.brI : B.brD, O = H + 1, N = H + 2;
      const L = [[.085, 1.378, -.005, .03, .04, 0], [.112, 1.372, -.006, .043, .052, .25], [.136, 1.352, -.008, .048, .055, .6], [.152, 1.322, -.01, .048, .054, .9], [.163, 1.28, -.012, .045, .05, 1], [.174, 1.22, -.015, .041, .046, 1], [.184, 1.165, -.018, .038, .042, 1.15], [.192, 1.12, -.02, .036, .04, 1.5], [.199, 1.075, -.018, .037, .039, 1.85], [.207, 1.02, -.012, .035, .037, 2], [.215, .955, -.006, .032, .034, 2], [.22, .915, -.002, .031, .033, 2.2]];
      loft(L.slice().reverse().map(q => ({ c: [s * q[0], q[1], q[2]], a: q[3], b: q[4], col: q[1] < .93 ? A.filo : VE, w: q[5] < 1 ? mix(B.pecho, H, q[5]) : q[5] < 2 ? mix(H, O, q[5] - 1) : mix(O, N, q[5] - 2) })), 14);
      loft([[.232, .765, .02, .006, .012], [.231, .785, .018, .013, .024], [.229, .815, .014, .017, .03], [.227, .85, .008, .018, .031], [.224, .88, .003, .016, .023], [.222, .91, 0, .017, .02], [.221, .935, 0, .017, .019]].map(q => ({ c: [s * q[0], q[1], q[2]], a: q[3], b: q[4], col: PIEL, w: [[N, 1]] })), 10);
      elip(s * .222, .838, .04, .009, .03, .01, PIEL, [[N, 1]], 0, 8, [-.35, 0, 0]);
    }
    /* piernas y zapatos */
    for (const s of [1, -1]) {
      const U = s > 0 ? B.muI : B.muD, K = U + 1, F = U + 2;
      const L = [[.95, .07, .085, .004], [.86, .078, .09, .004], [.75, .072, .08, .006], [.64, .06, .066, .01], [.55, .051, .056, .013], [.49, .047, .052, .014], [.43, .045, .05, .004], [.36, .047, .054, -.006], [.28, .042, .048, -.01], [.2, .032, .036, -.01], [.13, .027, .031, -.01], [.08, .029, .034, -.008], [.05, .028, .034, -.008]];
      loft(L.slice().reverse().map(q => ({ c: [s * .088, q[0], q[3]], a: q[1], b: q[2], col: PIEL, w: q[0] > .6 ? [[U, 1]] : q[0] > .4 ? mix(K, U, st(.42, .57, q[0])) : mix(F, K, st(.07, .15, q[0])) })), 14);
      loft([[-.062, .03, .016, .022], [-.045, .04, .031, .036], [0, .038, .033, .034], [.05, .03, .038, .027], [.09, .025, .04, .022], [.125, .021, .031, .017], [.143, .018, .012, .009]].map(q => ({ c: [s * .09, q[1] + .004, q[0]], a: q[2], b: q[3], u: V3(1, 0, 0), v: V3(0, 1, 0), col: A.zapato, w: [[F, 1]] })), 12);
      toro(s * .088, .118, -.01, .033, .004, ORO, [[F, 1]], [PI / 2, 0, 0], 1, 14);
    }
    /* falda al vuelo, con hueso propio por lado */
    {
      const fw = (x, y) => { const t = Math.max(0, Math.min(1, (.98 - y) / .46)), k = st(.02, .75, t) * .86, d = st(-.13, .13, x); return [[B.cadera, 1 - k], [B.faI, k * d], [B.faD, k * (1 - d)]]; };
      const S = [1.06, 1.03, .99, .95, .9, .84, .78, .72, .66, .6, .555, .53].map(y => { const t = (1.06 - y) / .53, a = .115 + .185 * Math.pow(t, .9) + .009 * Math.sin(PI * Math.min(1, t * 2.2)), pl = .05 * t * t; return { c: [0, y, 0], a, b: a * .88, f: q => 1 + pl * Math.cos(q * 11), col: y < .57 ? A.filo : A.falda }; }); { const k = S.findIndex(q => q.c[1] < .57); S.splice(k, 0, Object.assign({}, S[k], { col: A.falda })); }
      S.push({ c: [0, .54, 0], a: .28, b: .245, col: A.falda }, { c: [0, .8, 0], a: .16, b: .14, col: A.falda }); loft(S.reverse(), 44, M[0], fw);
      loft([[1.02, .132, .104], [1.03, .13, .102], [1.06, .121, .096], [1.07, .116, .092]].map(q => ({ c: [0, q[0], 0], a: q[1], b: q[2], col: A.filo, w: wT(q[0]) })), 24);
    }
    /* cabeza */
    const hw = [[B.cabeza, 1]];
    const K = [[1.452, .012, .06, .02], [1.458, .026, .078, .0], [1.472, .041, .087, -.025], [1.492, .056, .09, -.05], [1.515, .067, .091, -.07], [1.54, .074, .0915, -.085], [1.565, .078, .0905, -.094], [1.59, .08, .089, -.1], [1.615, .0795, .087, -.102], [1.64, .076, .082, -.098], [1.662, .067, .07, -.088], [1.68, .05, .051, -.07], [1.69, .03, .03, -.045], [1.694, .008, .01, -.02]];
    const at = y => { let i = 0; while (i < K.length - 2 && K[i + 1][0] < y) i++; const t = Math.max(0, Math.min(1, (y - K[i][0]) / (K[i + 1][0] - K[i][0]))); return [1, 2, 3].map(j => K[i][j] + (K[i + 1][j] - K[i][j]) * t); };
    const cara = (y, t, k) => { const [rx, zf, zb] = at(y); return [Math.cos(t) * rx * k, (zf + zb) / 2 + Math.sin(t) * (zf - zb) / 2 * k]; };
    const zEn = (x, y) => { const [rx, zf, zb] = at(y); return (zf + zb) / 2 + (zf - zb) / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / rx, 2 / .94)), .47); };
    loft(K.map(q => ({ c: [0, q[0], (q[2] + q[3]) / 2], a: q[1], b: (q[2] - q[3]) / 2, e: .94, col: t => { const a = Math.abs(Math.abs(t - PI / 2) - .72) / .42, b = Math.abs(q[0] - 1.532) / .026; return new T.Color(PIEL).lerp(new T.Color(0xf08d84), .55 * Math.max(0, 1 - a * a - b * b)).getHex(); }, w: q[0] < 1.48 ? mix(B.cuello, B.cabeza, .85) : hw })), 28);
    for (const s of [1, -1]) {
      const x = s * .032, y = 1.571, z = zEn(.032, y), ry = s * .34;
      elip(x, y, z - .001, .0192, .0132, .006, 0xfffaf6, hw, 0, 14, [0, ry, 0]); elip(x - s * .001, y, z + .0025, .0108, .0118, .004, 0x6b4330, hw, 0, 12, [0, ry, 0]); elip(x - s * .001, y, z + .0048, .0058, .0066, .0025, 0x22140f, hw, 0, 8); elip(x - s * .001 + .0028, y + .003, z + .0064, .0024, .0024, .001, 0xffffff, hw, 0, 6);
      elip(x + s * .001, y + .0128, z - .0002, .0212, .0028, .0075, 0x33211c, hw, 0, 12, [.1, ry, s * -.06]); elip(x + s * .018, y + .0142, z - .0035, .0078, .0024, .004, 0x33211c, hw, 0, 8, [0, ry, s * .5]);
      elip(x + s * .002, y + .0305, zEn(.034, y + .03) - .001, .0185, .0028, .004, 0x6b4636, hw, 0, 12, [0, ry, s * .08]);
      elip(s * .079, 1.552, -.006, .009, .021, .014, PIEL, hw, 0, 10);
    }
    elip(0, 1.542, .0885, .0065, .018, .0075, PIEL, hw, 0, 12, [-.22, 0, 0]); elip(0, 1.53, .0935, .0088, .0062, .0078, PIEL, hw, 0, 12);
    elip(0, 1.5, .0885, .0115, .0036, .0055, 0xd2667a, hw, 0, 12); elip(0, 1.4945, .087, .0115, .0048, .0065, 0xdf7b8c, hw, 0, 12); for (const s of [1, -1]) elip(s * .0125, 1.501, .0872, .0085, .0028, .005, 0xd2667a, hw, 0, 10, [0, s * .3, s * .42]); mechon([[-.0205, 1.5055, .0845], [-.012, 1.4995, .0915], [0, 1.4978, .0945], [.012, 1.4995, .0915], [.0205, 1.5055, .0845]], () => .0012, () => .0012, 10, 5, () => hw, 0x9c4356);
    /* pelo: casquete con línea de nacimiento */
    {
      const seg = 72, n = 16, m = M[0], base = m.p.length / 3, cy = 1.585, zc = -.008, A1 = .0905, A2 = .13, A3 = .109;
      const nac = a => 1.65 - .026 * st(.15, .9, a) - .05 * st(.75, 1.3, a) - .1 * st(1.3, 2.1, a);
      const pt = (y, t, k) => { const q = Math.max(Math.sqrt(Math.max(0, 1 - Math.pow((y - cy) / A2, 2))), y < cy ? 1 - .5 * Math.pow((cy - y) / A2, 1.5) : 0); return [Math.cos(t) * A1 * q * k, zc + Math.sin(t) * A3 * q * k]; };
      for (let i = 0; i <= n + 1; i++) for (let j = 0; j < seg; j++) { const t = j / seg * 2 * PI, a = Math.abs(((t - PI / 2 + 3 * PI) % (2 * PI)) - PI), fin = Math.acos(Math.max(-1, Math.min(1, (nac(a) - cy) / A2))), y = cy + A2 * Math.cos(fin * Math.min(i, n) / n), onda = .5 + .5 * Math.sin(t * 22 + i * .18); const p = pt(y, t, i > n ? .82 : i === n ? .985 : 1 + .012 * onda); v(m, p[0], y - (i > n ? .002 : 0), p[1], onda > .75 ? PELO2 : PELO, hw, (.86 + .2 * onda) * (i === n ? .9 : 1)); }
      for (let i = 0; i <= n; i++) for (let j = 0; j < seg; j++) { const p = base + i * seg + j, q = base + i * seg + (j + 1) % seg; m.i.push(p, q, p + seg, q, q + seg, p + seg); }
    }
    const wp = y => y > 1.5 ? mix(B.pe1, B.cabeza, st(1.5, 1.62, y)) : y > 1.34 ? mix(B.pe2, B.pe1, st(1.34, 1.48, y)) : mix(B.pe3, B.pe2, st(1.2, 1.36, y));
    if (peinado === 0) {
      const ond = (x0, z0, yf, amp, gr, c2) => mechon([[x0 * .6, 1.66, -.075], [x0, 1.56, -.1 + z0 * .3], [x0 * 1.2 + amp, 1.44, -.125 + z0], [x0 * 1.22 - amp, 1.33, -.14 + z0], [x0 * 1.1 + amp, 1.22, -.15 + z0], [x0 * .9 - amp * .6, yf, -.14 + z0]], t => gr * (1 + .25 * Math.sin(PI * t)) * (1 - Math.pow(t, 5) * .85), t => gr * .62 * (1 - Math.pow(t, 5) * .8), 16, 9, (t, p) => wp(p.y), c2);
      ond(0, -.005, 1.06, .01, .05, PELO); ond(.045, .01, 1.08, .012, .045, PELO2); ond(-.045, .01, 1.07, -.012, .045, PELO); ond(.085, .04, 1.12, .012, .036, PELO); ond(-.085, .04, 1.1, -.012, .036, PELO2); ond(.02, -.025, 1.1, -.012, .038, PELO2); ond(-.022, -.025, 1.09, .012, .038, PELO);
      for (const s of [1, -1]) mechon([[s * .014, 1.694, .05], [s * .058, 1.652, .078], [s * .086, 1.59, .056], [s * .093, 1.5, .04], [s * .1, 1.42, .05], [s * .108, 1.35, .075], [s * .096, 1.29, .085]], t => .0125 * (1 + .35 * Math.sin(PI * t)) * (1 - Math.pow(t, 4) * .85), t => .015 * (1 - Math.pow(t, 4) * .8), 18, 8, (t, p) => p.y > 1.46 ? hw : mix(B.pecho, B.cabeza, st(1.33, 1.46, p.y)), PELO2);
    } else if (peinado === 1) {
      for (const s of [1, -1]) mechon([[s * .014, 1.69, .05], [s * .06, 1.646, .074], [s * .089, 1.59, .03], [s * .083, 1.53, -.05], [s * .03, 1.49, -.1]], t => .014 * (1 - t * .3), () => .012, 12, 8, () => hw, PELO2);
      mechon([[0, 1.55, -.09], [0, 1.47, -.11], [0, 1.38, -.135]], () => .046, () => .032, 6, 10, (t, p) => wp(p.y), PELO);
      for (let i = 0; i < 11; i++) { const y = 1.47 - i * .04, k = 1 - i * .035, z = -.122 - Math.sin(Math.min(1, i / 5) * PI / 2) * .028; for (const s of [1, -1]) elip(s * .02 * k, y - (s > 0 ? .02 : 0), z, .035 * k, .027, .027 * k, s > 0 ? PELO : PELO2, wp(y), 0, 10, [0, 0, s * .75]); }
      toro(0, 1.03, -.15, .016, .005, ORO, [[B.pe3, 1]], [PI / 2, 0, 0], 1, 12); mechon([[0, 1.04, -.15], [.004, .99, -.15], [0, .94, -.145]], t => .02 * (1 - t * t * .9), t => .017 * (1 - t * t * .9), 6, 8, () => [[B.pe3, 1]], PELO2);
    } else {
      elip(0, 1.655, -.112, .034, .032, .028, PELO, hw, 0, 12); toro(0, 1.662, -.128, .023, .006, ORO, hw, [.9, 0, 0], 1, 14);
      const co = (dx, am, g, c) => mechon([[0, 1.655, -.11], [dx * .3, 1.69, -.155], [dx * .7, 1.65, -.2], [dx + am, 1.54, -.215], [dx - am, 1.42, -.2], [dx + am, 1.31, -.19], [dx * .5, 1.2, -.175]], t => g * (.75 + .5 * Math.sin(PI * t)) * (1 - Math.pow(t, 5) * .88), t => g * .72 * (1 - Math.pow(t, 5) * .85), 18, 9, (t, p) => t < .25 ? mix(B.cabeza, B.pe1, t * 4) : wp(Math.min(1.55, p.y)), c);
      co(0, .01, .04, PELO); co(.035, -.012, .032, PELO2); co(-.035, .012, .032, PELO);
      for (const s of [1, -1]) mechon([[s * .04, 1.67, .05], [s * .06, 1.652, .07], [s * .086, 1.6, .052], [s * .09, 1.53, .035], [s * .082, 1.46, .04]], t => .009 * (1 - t * .8), t => .008 * (1 - t * .8), 10, 6, () => hw, PELO2);
    }

    const geo = m => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(m.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(m.c, 3)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(m.si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(m.sw, 4)); g.setIndex(m.i); g.computeVertexNormals(); return g; };
    const hu = HUESOS.map(() => new T.Bone());
    HUESOS.forEach((h, i) => { const p = h[1] < 0 ? [0, 0, 0] : HUESOS[h[1]].slice(2); hu[i].position.set(h[2] - p[0], h[3] - p[1], h[4] - p[2]); if (h[1] >= 0) hu[h[1]].add(hu[i]); });
    const raiz = new T.Group(), giro = new T.Group(); raiz.add(giro); giro.add(hu[0]); raiz.updateMatrixWorld(true); const sk = new T.Skeleton(hu);
    const m0 = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), m1 = new T.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0xffe9b8, emissive: 0x6a4510, side: T.DoubleSide });
    m0.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float bo=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.5); totalEmissiveRadiance+=diffuseColor.rgb*.07+vec3(1.,.72,.62)*bo*.18+diffuseColor.rgb*pow(max(dot(normal,normalize(vec3(.25,.6,.75))),0.),18.)*.16;'); };
    const mallas = [new T.SkinnedMesh(geo(M[0]), m0), new T.SkinnedMesh(geo(M[1]), m1)];
    mallas.forEach(x => { x.frustumCulled = false; giro.add(x); x.bind(sk, new T.Matrix4()); });
    const H = {}; HUESOS.forEach((h, i) => { H[h[0]] = hu[i]; }); const base = HUESOS[0][3], E = { f: 0, v: 0, cele: 0, t: 0, lad: 0 };
    const bind = n => { const h = HUESOS[B[n]]; return V3(h[2], h[3], h[4]); }, PEC = bind('pecho'), q1 = new T.Quaternion(), q2 = new T.Quaternion(), va = V3(), vb = V3(), vc = V3(), vd = V3();
    const ARM = ['I', 'D'].map(k => { const S = bind('br' + k), O = bind('co' + k), N = bind('ma' + k); return { br: H['br' + k], co: H['co' + k], S: S.clone().sub(PEC), a: O.distanceTo(S), b: N.distanceTo(O), u: O.clone().sub(S).normalize(), f: N.clone().sub(O).normalize() }; });
    // lleva la muñeca a un punto (en el espacio del pecho) con el codo hacia "polo"
    const ik = (A, x, y, z, px, py, pz, k) => { if (k <= .001) return; va.set(x, y, z).sub(PEC).sub(A.S); let d = va.length(); const mx = (A.a + A.b) * .985; if (d > mx) { va.multiplyScalar(mx / d); d = mx; } vb.copy(va).divideScalar(d); const q = (A.a * A.a - A.b * A.b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, A.a * A.a - q * q)); vc.set(px, py, pz); vc.addScaledVector(vb, -vc.dot(vb)).normalize(); vd.copy(vb).multiplyScalar(q).addScaledVector(vc, h); q1.setFromUnitVectors(A.u, vb.copy(vd).normalize()); va.sub(vd).normalize().applyQuaternion(q2.copy(q1).invert()); q2.setFromUnitVectors(A.f, va); A.br.quaternion.slerp(q1, k); A.co.quaternion.slerp(q2, k); };
    const puestas = [];
    const L = {
      raiz, giro, H, tris: (M[0].i.length + M[1].i.length) / 3, recoger() { E.cele = 1.1; },
      pose(k) { E.pose = k; E.pt = 0; }, get posando() { return E.pose; }, carro(v) { E.carro = v; }, aire(h, vy) { E.h = h; E.vy = vy; },
      equipa(id, mat) { const o = G.Joyas.puesta(id); for (const n in o) { const x = new T.Mesh(o[n], mat), q = HUESOS[B[n]]; x.position.set(-q[2], -q[3], -q[4]); x.frustumCulled = false; H[n].add(x); puestas.push(x); } },
      anima(dt, vel, gv) {
        E.t += dt; E.v += (vel - E.v) * Math.min(1, dt * 9); E.lad += ((gv || 0) - E.lad) * Math.min(1, dt * 6);
        const w = Math.min(1, E.v / 1.2), r = st(6.4, 9, E.v); E.f += dt * (w > .01 ? (E.v * (1.45 - .32 * r) + .6) : 0);
        const s = Math.sin(E.f), c = Math.cos(E.f), q = Math.sin(E.t * 1.7); E.cele = Math.max(0, E.cele - dt); const ce = E.cele > 0 ? Math.sin((1.1 - E.cele) / 1.1 * PI) : 0;
        const amp = w * (.55 + .1 * r), pierna = (mu, ro, pi, S, Co) => { const fl = Math.max(0, Co); H[mu].rotation.x = -S * amp - .07 * w - .1 * r * w; H[ro].rotation.x = w * (.12 + (.75 + .55 * r) * fl * fl + .22 * r * Math.max(0, S)); H[pi].rotation.x = w * (.22 * S - .22 * fl + .1); };
        pierna('muI', 'roI', 'piI', s, c); pierna('muD', 'roD', 'piD', -s, -c);
        H.faI.rotation.x = H.muI.rotation.x * .78; H.faD.rotation.x = H.muD.rotation.x * .78; H.faI.rotation.z = .03 * w; H.faD.rotation.z = -.03 * w;
        H.cadera.position.y = base - .036 * w + Math.abs(c) * (.028 + .012 * r) * w + q * .002; H.cadera.rotation.set(.03 * w + .12 * r * w, s * .07 * w, c * .035 * w); H.torso.rotation.set(.015 * w + .03 * r, -s * .06 * w, -c * .025 * w + q * .006 * (1 - w)); H.pecho.rotation.set(q * .012 * (1 - w) - ce * .12, -s * .07 * w, -E.lad * .03);
        H.cuello.rotation.x = -.06 * r * w - ce * .12; H.cabeza.rotation.set(-.02 * w - .05 * r * w + q * .012, (1 - w) * Math.sin(E.t * .6) * .16, (1 - w) * Math.sin(E.t * .47) * .03);
        const ab = w * (.4 + .22 * r); H.brI.rotation.set(s * ab - ce * 2, 0, .075 + .04 * r + ce * .25); H.brD.rotation.set(-s * ab - ce * .5, 0, -.075 - .04 * r - ce * .15);
        H.coI.rotation.x = -.16 - w * (.14 + .9 * r) - Math.max(0, -s) * .22 * w - ce * .5; H.coD.rotation.x = -.16 - w * (.14 + .9 * r) - Math.max(0, s) * .22 * w - ce * .7; H.coI.rotation.y = H.coI.rotation.z = H.coD.rotation.y = H.coD.rotation.z = 0; H.maI.rotation.x = H.maD.rotation.x = -.08;
        const vu = w * (.1 + .24 * r), ba = Math.sin(E.f * 2 - .8) * .05 * w; H.pe1.rotation.set(vu * .55 + ba, 0, E.lad * .06); H.pe2.rotation.set(vu + ba + q * .015, 0, Math.sin(E.f - .6) * .05 * w + E.lad * .1); H.pe3.rotation.set(vu * .9 + Math.sin(E.f * 2 - 1.8) * .08 * w + q * .02, 0, Math.sin(E.f - 1.3) * .09 * w + E.lad * .1);
        // salto: piernas recogidas, falda y cabello con vuelo
        E.k = (E.k || 0) + ((E.h > .03 ? 1 : 0) - (E.k || 0)) * Math.min(1, dt * 14); if (E.k > .01) { const k = E.k, u = Math.max(-1, Math.min(1, (E.vy || 0) / 5)); H.muI.rotation.x += (-.75 - H.muI.rotation.x) * k * .8; H.roI.rotation.x += (1.15 - H.roI.rotation.x) * k * .8; H.muD.rotation.x += (.32 - H.muD.rotation.x) * k * .8; H.roD.rotation.x += (.55 - H.roD.rotation.x) * k * .8; H.piI.rotation.x = H.piD.rotation.x = .5 * k; H.faI.rotation.set(-.25 * k - u * .1, 0, (.28 - u * .2) * k); H.faD.rotation.set(.15 * k, 0, (-.28 + u * .2) * k); H.pe1.rotation.x -= u * .3 * k; H.pe2.rotation.x -= u * .5 * k; H.pe3.rotation.x -= u * .6 * k; ik(ARM[0], .46, 1.5, .02, 0, -1, -.4, k * .9); ik(ARM[1], -.46, 1.5, .02, 0, -1, -.4, k * .9); H.pecho.rotation.x -= .12 * k; }
        // poses: se mezclan con el paso, no lo frenan
        giro.rotation.y = 0; if (E.pose) { E.pt += dt; const D = .95, k = st(0, .13, E.pt) * st(D, D - .2, E.pt), os = Math.sin(E.pt * 9) * .012; if (E.pose === 'z') { ik(ARM[1], -.09, 1.315 + os, .165, -1, -.25, .25, k); ik(ARM[0], .2, 1.06, .04, 1, .1, -.5, k); H.cabeza.rotation.x -= .26 * k; H.cuello.rotation.x -= .16 * k; H.pecho.rotation.x -= .14 * k; H.pecho.rotation.y += .22 * k; H.cadera.rotation.z += .1 * k; }
          else if (E.pose === 'x') { ik(ARM[0], .15, 1.585 + os, .0, 1, .1, .35, k); ik(ARM[1], -.15, 1.585 - os, .0, -1, .1, .35, k); H.cabeza.rotation.z += .24 * k * Math.sin(E.pt * 6.6); H.cabeza.rotation.y += .3 * k * Math.sin(E.pt * 6.6); H.pecho.rotation.x -= .18 * k; H.pe1.rotation.x += .3 * k; H.pe2.rotation.x += .35 * k; }
          else { giro.rotation.y = st(.04, .8, E.pt) * 2 * PI; ik(ARM[0], .6, 1.5 + os, .12, .2, -1, -.2, k); ik(ARM[1], -.21, 1.06, .03, -1, .15, -.5, k); H.cabeza.rotation.y += .35 * k; H.faI.rotation.z += .32 * k; H.faD.rotation.z -= .32 * k; H.pecho.rotation.z -= .08 * k; } if (E.pt > D) E.pose = null; }
        E.ca = (E.ca || 0) + ((E.carro ? 1 : 0) - (E.ca || 0)) * Math.min(1, dt * 10); if (E.ca > .01 && !E.pose) { ik(ARM[1], -.3 + Math.sin(E.t * 5) * .1, 1.83, .1, -1, -.3, -.2, E.ca); ik(ARM[0], .22, 1.16, .27, 1, -.6, 0, E.ca); H.pecho.rotation.y += Math.sin(E.t * 2.5) * .08 * E.ca; H.pe2.rotation.x += .28 * E.ca; H.pe3.rotation.x += .25 * E.ca; }
      },
      fuera() { puestas.forEach(x => x.geometry.dispose()); mallas.forEach(x => { x.geometry.dispose(); x.material.dispose(); }); raiz.removeFromParent(); }
    };
    L.anima(0, 0, 0); return L;
  }
  G.Lua = { crear };
})(typeof window !== 'undefined' ? window : globalThis);
