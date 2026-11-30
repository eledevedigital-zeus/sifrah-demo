/* Mundo: ciudades de papel, colisiones y luz por zonas. Corre también en Node (bot). */
(function (G) {
  'use strict';
  const T = G.THREE, PI = Math.PI;
  const R0 = 0.34;                      // radio de Lúa
  const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let rnd = azar(7);

  /* ---------- material único con luz por zonas ---------- */
  const U = { uZ: { value: [0, 1, 2, 3, 4].map(() => new T.Vector4(0, 0, -20, 0)) }, uTodo: { value: 0 }, uG: { value: 0 }, uT: { value: 0 }, uJ: { value: new T.Vector3(0, -50, 0) } };
  function material(doble) {
    const m = new T.MeshLambertMaterial({ vertexColors: true, side: doble ? T.DoubleSide : T.FrontSide });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aG; uniform float uT; varying float vG; varying vec3 vP;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 wP=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wP=instanceMatrix*wP;
        #endif
        wP=modelMatrix*wP; vP=wP.xyz; vG=max(aG,0.);
        if(aG<0.){ float k=-aG; transformed.x+=k*sin(uT*2.1+wP.x*.9+wP.y*1.3)*.16; transformed.z+=k*cos(uT*1.7+wP.z*.8+wP.x)*.16; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform vec4 uZ[5]; uniform float uTodo; uniform float uG; uniform vec3 uJ; varying float vG; varying vec3 vP;
        float h3(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.71)))*43758.5);}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        #ifdef USE_INSTANCING
        { vec3 a=vP-cameraPosition, j=uJ-cameraPosition; float L=length(j), t=dot(a,j)/max(L,.01); float q=length(a-j/max(L,.01)*t); float k=smoothstep(1.9,.9,q)*step(0.,t)*smoothstep(L-.2,L-1.,t); k=max(k,smoothstep(2.6,1.2,length(a))); if(L<30.&&k*.92>fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))) discard; }
        #endif
        float lz=0.; float on=0.;
        for(int i=0;i<5;i++){ float d=distance(vP.xz,uZ[i].xy); lz=max(lz,smoothstep(0.,7.,uZ[i].z-d)); on+=uZ[i].w*exp(-pow((d-uZ[i].z+1.5)/1.5,2.)); }
        lz=max(lz,uTodo); lz=max(lz,smoothstep(48.,70.,length(vP.xz))*uG);
        float gr=dot(diffuseColor.rgb,vec3(.3,.55,.15));
        vec3 apag=mix(vec3(gr)*vec3(.70,.69,.83),diffuseColor.rgb*vec3(.70,.67,.80),.42);
        float pap=.975+.05*h3(floor(vP*14.));
        diffuseColor.rgb=mix(apag,diffuseColor.rgb*vec3(1.05,1.03,1.04),lz)*pap;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=vColor*vG*(.10+lz*.6)+vec3(1.,.78,.5)*on*.55;`);
    };
    return m;
  }

  /* ---------- acumulador de geometría ---------- */
  const _v = new T.Vector3(), _n = new T.Vector3(), _c = new T.Color(), _nm = new T.Matrix3();
  class Papel {
    constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.base = new T.Matrix4(); }
    en(x, z, ry, f, y) { const a = this.base; this.base = a.clone().multiply(new T.Matrix4().makeRotationY(ry || 0).setPosition(x, y || 0, z)); f(); this.base = a; }
    add(geo, m, col, o) {
      o = o || {}; let g = geo.index ? geo.toNonIndexed() : geo; if (o.plano) g.computeVertexNormals();
      const M = this.base.clone().multiply(m || new T.Matrix4()); _nm.getNormalMatrix(M);
      const P = g.attributes.position, N = g.attributes.normal; g.computeBoundingBox(); const y0 = g.boundingBox.min.y, dy = (g.boundingBox.max.y - y0) || 1;
      const gr = o.gr === undefined ? .84 : o.gr, fn = typeof col === 'function';
      if (!fn) _c.setHex(col);
      for (let i = 0; i < P.count; i++) {
        _v.fromBufferAttribute(P, i); const t = (_v.y - y0) / dy; if (fn) _c.setHex(col(_v, t));
        const k = (gr + (1 - gr) * t); _v.applyMatrix4(M); _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize();
        this.p.push(_v.x, _v.y, _v.z); this.n.push(_n.x, _n.y, _n.z); this.c.push(_c.r * k, _c.g * k, _c.b * k);
        this.g.push(o.mece !== undefined ? -(o.mece * (typeof o.meceT === 'function' ? o.meceT(g.attributes.position.getX(i), g.attributes.position.getY(i)) : 1)) : (o.luz || 0));
      }
      return this;
    }
    box(x, y, z, w, h, d, col, o) { const m = new T.Matrix4(); if (o && (o.ry || o.rx || o.rz)) m.makeRotationFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)); m.setPosition(x, y + h / 2, z); return this.add(new T.BoxGeometry(w, h, d), m, col, o); }
    cil(x, y, z, r1, r0, h, col, o) { o = o || {}; const g = new T.CylinderGeometry(r1, r0, h, o.seg || 10, 1, !!o.abierto); const m = new T.Matrix4(); if (o.ry) m.makeRotationY(o.ry); m.setPosition(x, y + h / 2, z); return this.add(g, m, col, o); }
    bola(x, y, z, r, col, o) { o = o || {}; const g = o.det === undefined ? new T.SphereGeometry(r, 10, 7) : new T.IcosahedronGeometry(r, o.det); const m = new T.Matrix4().makeScale(o.sx || 1, o.sy || 1, o.sz || 1).setPosition(x, y, z); return this.add(g, m, col, o); }
    disco(x, y, z, r, col, o) { return this.add(new T.CircleGeometry(r, (o && o.seg) || 28), new T.Matrix4().makeRotationX(-PI / 2).setPosition(x, y, z), col, Object.assign({ gr: 1 }, o)); }
    tubo(pts, r, col, o) { o = o || {}; const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))); return this.add(new T.TubeGeometry(c, o.n || pts.length * 3, r, o.seg || 5), null, col, o); }
    forma(s, prof, m, col, o) { return this.add(new T.ExtrudeGeometry(s, { depth: prof, bevelEnabled: false, curveSegments: (o && o.cs) || 8 }), m, col, o); }
    // pared de n arcos: de x=-w/2 a w/2, base y=0, frente en z=prof
    arcos(n, w, h, aw, ah, prof, col, o) {
      const s = new T.Shape(); s.moveTo(-w / 2, 0); const paso = w / n;
      for (let i = 0; i < n; i++) { const cx = -w / 2 + paso * (i + .5); s.lineTo(cx - aw / 2, 0); s.lineTo(cx - aw / 2, ah); s.absarc(cx, ah, aw / 2, PI, 0, true); s.lineTo(cx + aw / 2, 0); }
      s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
      return this.forma(s, prof, (o && o.m) || null, col, o);
    }
    cinta(pts, ancho, y, col, o) { // camino plano y sinuoso
      const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], y, p[1])), !!(o && o.cerrado)), n = pts.length * 8, P = [], a = new T.Vector3();
      const L = []; for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n); c.getTangent(i / n, a); const nx = -a.z, nz = a.x, l = Math.hypot(nx, nz) || 1; L.push([p.x + nx / l * ancho / 2, p.z + nz / l * ancho / 2, p.x - nx / l * ancho / 2, p.z - nz / l * ancho / 2]); }
      for (let i = 0; i < n; i++) { const A = L[i], B = L[i + 1]; P.push(A[0], y, A[1], B[0], y, B[1], A[2], y, A[3], B[0], y, B[1], B[2], y, B[3], A[2], y, A[3]); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
      for (let i = 0; i < P.length / 3; i++) g.attributes.normal.setXYZ(i, 0, 1, 0);
      // asegurar cara hacia arriba
      const ar = g.attributes.position, cross = (ar.getX(1) - ar.getX(0)) * (ar.getZ(2) - ar.getZ(0)) - (ar.getZ(1) - ar.getZ(0)) * (ar.getX(2) - ar.getX(0));
      if (cross > 0) for (let i = 0; i < ar.count; i += 3) { const x = ar.getX(i + 1), z = ar.getZ(i + 1); ar.setXYZ(i + 1, ar.getX(i + 2), y, ar.getZ(i + 2)); ar.setXYZ(i + 2, x, y, z); }
      return this.add(g, null, col, { gr: 1 });
    }
    geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aG', new T.Float32BufferAttribute(this.g, 1)); return g; }
  }

  /* ---------- plantillas ---------- */
  function rugoso(r, det, f) { const g = new T.IcosahedronGeometry(r, det), P = g.attributes.position; for (let i = 0; i < P.count; i++) { _v.fromBufferAttribute(P, i); const k = 1 + f * Math.sin(_v.x * 5.1 / r + _v.y * 3.7 / r) * Math.cos(_v.z * 4.3 / r + _v.y * 2.1 / r); P.setXYZ(i, _v.x * k, _v.y * k, _v.z * k); } g.computeVertexNormals(); return g; }
  function tronco(b, pts, rad, col, tor) {
    const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n = 12, s = 10, P = [], I = [];
    for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPoint(t), r = rad(t); for (let j = 0; j < s; j++) { const a = j / s * 2 * PI, k = r * (1 + .28 * Math.sin(3 * a + tor * t)); P.push(p.x + Math.cos(a) * k, p.y, p.z + Math.sin(a) * k); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) { const a = i * s + j, q = i * s + (j + 1) % s; I.push(a, a + s, q, q, a + s, q + s); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); b.add(g, null, col, { gr: .7 });
  }
  function hojas(b, cx, cy, cz, r, n, cols, tam) {
    const P = []; for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1, a = rnd() * 2 * PI, q = Math.sqrt(1 - u * u); _v.set(q * Math.cos(a), u * .8, q * Math.sin(a)); const c = _v.clone().multiplyScalar(r * (.95 + rnd() * .16)).add(new T.Vector3(cx, cy, cz));
      const t1 = new T.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).cross(_v).normalize(), t2 = t1.clone().cross(_v).normalize(), L = tam * (.7 + rnd() * .6);
      const g = new T.BufferGeometry(), A = c.clone().addScaledVector(t1, L), B = c.clone().addScaledVector(t2, L * .42).addScaledVector(_v, L * .3), D = c.clone().addScaledVector(t1, -L), E = c.clone().addScaledVector(t2, -L * .42).addScaledVector(_v, L * .3);
      g.setAttribute('position', new T.Float32BufferAttribute([A, B, D, A, D, E].flatMap(v => [v.x, v.y, v.z]), 3));
      const N = []; for (let k = 0; k < 6; k++) N.push(_v.x, _v.y * .7 + .4, _v.z); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
      b.add(g, null, cols[i % cols.length], { gr: 1, mece: .25 });
    }
  }
  const olivo = v => { rnd = azar(31 + v); const b = new Papel(), l = v % 2 ? 1 : -1;
    tronco(b, [[0, -.1, 0], [.18 * l, .6, .1], [-.16 * l, 1.25, -.12], [.1 * l, 1.9, .05]], t => .52 - .3 * t + .22 * Math.pow(1 - t, 4), 0x8d7a6c, 5 * l);
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + v, r = 1 + .2 * (i % 2); tronco(b, [[.1 * l, 1.55, .03], [Math.cos(a) * .45 * r, 2.1, Math.sin(a) * .45 * r], [Math.cos(a) * 1.15 * r, 2.75, Math.sin(a) * 1.15 * r]], t => .17 - .11 * t, 0x8d7a6c, 4); }
    const B = [[0, 3.35, 0, 1.15], [1.15, 2.95, .4, .85], [-1.05, 3, -.5, .9], [.3, 2.9, -1.15, .8], [-.4, 2.85, 1.15, .85]];
    B.forEach((q, i) => { b.add(rugoso(q[3] * .93, 1, .12), new T.Matrix4().makeScale(1, .74, 1).setPosition(q[0], q[1], q[2]), [0x86a07c, 0x93ab86, 0x7d9875][i % 3], { gr: .7 }); hojas(b, q[0], q[1], q[2], q[3], 44, [0xa9bd98, 0xc3d1b0, 0x8fa985, 0xd5dec4], .17); });
    return b.geo(); };
  const jacaranda = () => { rnd = azar(77); const b = new Papel(); tronco(b, [[0, -.1, 0], [.08, 1, .05], [-.05, 2.2, 0]], t => .22 - .09 * t, 0x84706e, 2);
    [[.9, .2], [-.8, .5], [.1, -.9]].forEach(q => tronco(b, [[-.03, 1.9, 0], [q[0] * .5, 2.6, q[1] * .5], [q[0], 3.2, q[1]]], t => .11 - .06 * t, 0x84706e, 2));
    [[0, 4, 0, 1.15], [.95, 3.5, .2, .9], [-.9, 3.55, .5, .9], [.1, 3.45, -1, .9]].forEach((q, i) => { b.add(rugoso(q[3] * .92, 1, .1), new T.Matrix4().makeScale(1, .72, 1).setPosition(q[0], q[1], q[2]), [0xab90d8, 0xb9a0e2][i % 2], { gr: .74 }); hojas(b, q[0], q[1], q[2], q[3], 40, [0xc9b4ee, 0xd9c8f6, 0xb59ce0, 0xeadcfb], .16); });
    return b.geo(); };
  const palmera = () => { const b = new Papel(); tronco(b, [[0, -.1, 0], [.06, 2.4, 0], [0, 5.2, .05]], t => .24 - .09 * t + (t > .9 ? .06 : 0), 0xa58a74, 0);
    for (let i = 0; i < 11; i++) { const a = i / 11 * 2 * PI + (i % 2) * .2, up = i % 2 ? .5 : .15; for (const s of [-1, 1]) { const P = []; let pv = null; for (let k = 0; k <= 6; k++) { const t = k / 6, r = t * 2.15, y = 5.25 + up * Math.sin(t * 2.2) - t * t * (1.5 - up), w = .3 * Math.sin(PI * Math.min(1, t * .88 + .12)); const c = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), e = new T.Vector3(c.x - Math.sin(a) * w * s, y - w * .55, c.z + Math.cos(a) * w * s); if (pv) P.push(pv[0], c, pv[1], c, e, pv[1]); pv = [c, e]; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute((s > 0 ? P : P.slice()).flatMap(v => [v.x, v.y, v.z]), 3)); g.computeVertexNormals(); const N = g.attributes.normal; for (let q = 0; q < N.count; q++) if (N.getY(q) < 0) N.setXYZ(q, -N.getX(q), -N.getY(q), -N.getZ(q)); b.add(g, null, s > 0 ? 0x7fa27c : 0x93b488, { gr: 1, mece: .3 }); } }
    return b.geo(); };
  const farol = () => { const b = new Papel(); b.cil(0, 0, 0, .12, .2, .3, 0x6b5f74, { seg: 8 }).cil(0, .3, 0, .045, .07, 2.5, 0x6b5f74, { seg: 8 }); b.box(0, 2.72, 0, 1.0, .05, .05, 0x6b5f74);
    for (const s of [-.46, .46]) { b.cil(s, 2.62, 0, .16, .1, .34, 0xffd58c, { seg: 6, luz: 1 }).cil(s, 2.96, 0, .02, .21, .16, 0x6b5f74, { seg: 6 }).cil(s, 2.56, 0, .1, .06, .06, 0x6b5f74, { seg: 6 }); } return b.geo(); };
  const banca = () => { const b = new Papel(); for (let i = 0; i < 3; i++) b.box(0, .42, -.18 + i * .18, 1.7, .05, .15, 0xb98c72); for (let i = 0; i < 2; i++) b.box(0, .62 + i * .2, -.3 - i * .03, 1.7, .14, .05, 0xb98c72); for (const s of [-.7, .7]) b.box(s, 0, 0, .07, .42, .5, 0x6b5f74).box(s, .42, -.3, .06, .5, .06, 0x6b5f74); return b.geo(); };
  const paloma = () => { const b = new Papel(); b.bola(0, 0, 0, .13, 0xe9dfe6, { sx: .75, sy: .8, sz: 1.5, gr: 1 }).bola(0, .1, .17, .07, 0xdccfdb, { gr: 1 }).add(new T.ConeGeometry(.02, .07, 5), new T.Matrix4().makeRotationX(PI / 2).setPosition(0, .1, .26), 0xd79a78, { gr: 1 });
    const ala = s => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, .03, .12, s * .42, .24, -.02, 0, .03, -.16, 0, .03, -.16, s * .42, .24, -.02, s * .28, .14, -.2], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); return g; };
    b.add(ala(1), null, 0xf6eef2, { gr: 1 }).add(ala(-1), null, 0xf6eef2, { gr: 1 }); const c = new T.BufferGeometry(); c.setAttribute('position', new T.Float32BufferAttribute([0, 0, -.15, .09, 0, -.36, -.09, 0, -.36], 3)); c.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); b.add(c, null, 0xc6b7cb, { gr: 1 }); return b.geo(); };

  /* ---------- ciudad ---------- */
  function crear(id) {
    rnd = azar(id === 'lima' ? 11 : 23);
    const b = new Papel(), lej = new Papel(), W = { id, cajas: [], circ: [], losas: [], calles: [], lim: 43.2, inst: {}, guirn: [] };
    const VEREDA = .14;
    const pon = (k, x, z, s, ry, r) => { (W.inst[k] = W.inst[k] || []).push([x, sueloBase(x, z), z, s || 1, ry === undefined ? rnd() * 6.28 : ry]); if (r) W.circ.push({ x, z, r, h: 2 }); };
    const caja = (x0, x1, z0, z1, h) => W.cajas.push({ x0, x1, z0, z1, h: h || 8 });
    const sueloBase = (x, z) => { for (const c of W.calles) if (x > c[0] && x < c[1] && z > c[2] && z < c[3]) return 0; let h = VEREDA; for (const l of W.losas) if (x >= l.x0 && x <= l.x1 && z >= l.z0 && z <= l.z1) { const t = l.eje === 'z' ? (z - l.z0) / (l.z1 - l.z0) : 0; h = Math.max(h, l.eje ? l.h0 + (l.h1 - l.h0) * t : l.h0); } return h; };
    W.suelo = sueloBase;
    const bloque = (x0, x1, z0, z1, col, cen) => { // vereda con cordón claro y baldosas
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; b.box(cx, -.3, cz, w, .44, d, 0xfff6ea, { gr: 1 }); b.box(cx, .02, cz, w - .5, .13, d - .5, col, { gr: 1 });
      if (cen) b.box(cx, .05, cz, w - 5, .12, d - 5, cen, { gr: 1 }); };
    const lineas = (x0, x1, z0, z1, paso, col) => { for (let x = x0; x <= x1; x += paso) b.box(x, .145, (z0 + z1) / 2, .05, .012, z1 - z0, col, { gr: 1 }); for (let z = z0; z <= z1; z += paso) b.box((x0 + x1) / 2, .145, z, x1 - x0, .012, .05, col, { gr: 1 }); };
    const cebra = (x, z, w, d, gira) => { for (let i = -2; i <= 2; i++) gira ? b.box(x, .004, z + i * 1.0, w, .012, .5, 0xfdf3ea, { gr: 1 }) : b.box(x + i * 1.0, .004, z, .5, .012, d, 0xfdf3ea, { gr: 1 }); };
    const vent = (x, y, z, w, h, o) => { o = o || {}; b.box(x, y - .07, z - .02, w + .16, h + .14, .1, o.marco || 0xfffaf2, { gr: 1 }); b.box(x, y, z, w, h, .1, rnd() < .7 ? 0xffcf86 : 0xffb9a6, { luz: .75, gr: 1 }); b.box(x, y, z + .05, .04, h, .03, o.marco || 0xfffaf2, { gr: 1 }).box(x, y + h / 2, z + .05, w, .04, .03, o.marco || 0xfffaf2, { gr: 1 }); };
    const flores = (x, y, z, w, cols) => { const n = Math.ceil(w / .2); for (let i = 0; i < n; i++) { const fx = x - w / 2 + (i + .5) * w / n; b.bola(fx, y + rnd() * .12, z + rnd() * .12, .1 + rnd() * .07, i % 3 ? cols[(rnd() * cols.length) | 0] : 0x86a878, { det: 0, plano: true, gr: .85 }); } };
    const balcon = (x, y, z, w) => { b.box(x, y, z + .35, w, .12, .8, 0xfff4e6); for (let i = 0; i <= Math.round(w / .22); i++) b.box(x - w / 2 + .06 + i * (w - .12) / Math.round(w / .22), y + .12, z + .7, .03, .55, .03, 0x6b5f74); b.box(x, y + .66, z + .7, w, .06, .07, 0x6b5f74); flores(x, y + .3, z + .78, w, [0xf27fa6, 0xff9fb8, 0xe86a8f, 0xfff0f4]); flores(x, y + .7, z + .68, w, [0xff9fb8, 0xd9b6f0, 0xf7c0cf]); };
    const balconMadera = (x, y, z, w) => { b.box(x, y, z + .42, w, 1.9, .85, 0x8c5f4c).box(x, y + 1.9, z + .45, w + .25, .12, 1.0, 0x74493b).box(x, y - .1, z + .45, w + .2, .1, .95, 0x74493b); const n = Math.round(w / .45); for (let i = 0; i < n; i++) { const q = x - w / 2 + (i + .5) * w / n; b.box(q, y + .85, z + .85, w / n - .12, .85, .03, 0xffc987, { luz: .6, gr: 1 }); b.box(q, y + .12, z + .86, w / n - .12, .55, .03, 0xa87a60); } for (let k = 1; k < 4; k++) b.box(x, y + .85 + k * .21, z + .87, w, .03, .02, 0x74493b); };
    const dos = (w, h, d, col) => { // techo a dos aguas, cumbrera a lo largo de x
      const s = new T.Shape(); s.moveTo(-d / 2 - .4, 0); s.lineTo(0, h); s.lineTo(d / 2 + .4, 0); s.closePath(); return [s, w + .5, col]; };
    const techo = (y, w, h, d, col) => { const [s, l] = dos(w, h, d); b.forma(s, l, new T.Matrix4().makeRotationY(PI / 2).setPosition(-l / 2, y, 0), col, { gr: .9 }); for (let k = 1; k < 5; k++) for (const q of [-1, 1]) b.box(0, y + h * k / 5 - .02, q * (d / 2 + .4) * (1 - k / 5), l, .05, .12, 0xfff0e2, { gr: 1 }); };
    const casa = (x, z, w, d, h, ry, tipo, col) => {
      b.en(x, z, ry, () => {
        b.box(0, 0, 0, w, h, d, col, { gr: .88 }); b.box(0, .1, 0, w + .15, .45, d + .15, 0xfbeee0);
        const f = d / 2, n = Math.max(2, Math.round(w / 2.6));
        if (tipo === 'tudor') { techo(h, w, 2.4, d, 0x96707a); const s = new T.Shape(); s.moveTo(-1.7, 0); s.lineTo(1.7, 0); s.lineTo(0, 2.5); s.closePath(); b.forma(s, .5, new T.Matrix4().setPosition(-w / 4, h, f), 0xfdf0e0);
          b.box(-w / 4, h + 1.2, f + .3, 2.2, .1, .5, 0x7a5a58); for (const q of [-1, 1]) b.box(-w / 4 + q * .92, h + .02, f + .38, .14, 3.1, .3, 0x7a5a58, { rz: q * .598, gr: 1 }); vent(-w / 4, h + .3, f + .46, .7, .7, { marco: 0x7a5a58 });
          for (let i = 0; i <= n; i++) b.box(-w / 2 + i * w / n, .5, f, .16, h - .5, .12, 0x7a5a58); b.box(0, h * .5, f, w, .16, .12, 0x7a5a58).box(0, h - .16, f, w, .16, .12, 0x7a5a58);
          for (let i = 0; i < n; i++) { const q = -w / 2 + (i + .5) * w / n; vent(q, h * .5 + .6, f + .04, w / n * .46, 1.05, { marco: 0x7a5a58 }); if (i !== (n >> 1)) { vent(q, 1.1, f + .04, w / n * .46, 1.1, { marco: 0x7a5a58 }); flores(q, .95, f + .16, w / n * .5, [0xf27fa6, 0xfff0f4]); } else { b.box(q, .2, f + .04, 1.1, 2.1, .12, 0x8c5f4c); } } b.box(w / 4, h + 1, -.5, .7, 2.2, .7, 0xb98c82);
        } else { techo(h, w, 1.15, d, 0xd98f78); b.box(0, h - .22, 0, w + .4, .22, d + .4, 0xfffaf0);
          for (let i = 0; i < n; i++) { const q = -w / 2 + (i + .5) * w / n, p = i === (n >> 1); if (!p) { b.arcos(1, 1.3, 2.3, .86, 1.5, .14, 0xfffaf0, { m: new T.Matrix4().setPosition(q, .5, f), gr: 1 }); b.box(q, .6, f + .02, .86, 1.75, .06, 0xffcf86, { luz: .7, gr: 1 }); }
            else { b.arcos(1, 1.9, 2.8, 1.2, 1.8, .2, 0xfffaf0, { m: new T.Matrix4().setPosition(q, .1, f), gr: 1 }); b.box(q, .1, f + .02, 1.2, 2.2, .08, 0x8c5f4c); }
            if (p) balconMadera(q, h * .5 + .25, f, 2); else { vent(q, h * .5 + .55, f, .8, 1.15); balcon(q, h * .5 + .2, f, 1.5); } } }
      });
      const q = Math.abs(Math.sin(ry)) > .5; caja(x - (q ? d : w) / 2 - .1, x + (q ? d : w) / 2 + .1, z - (q ? w : d) / 2 - .1, z + (q ? w : d) / 2 + .1, h + 1);
    };
    const edificio = (x, z, w, d, h, col, o) => { o = o || {}; b.en(x, z, o.ry || 0, () => { b.box(0, 0, 0, w, h, d, col, { gr: .86 }); const nx = Math.round(w / (o.px || 1.9)), ny = Math.floor((h - 1) / 2.1); for (let j = 0; j < ny; j++) { for (let i = 0; i < nx; i++) { b.box(-w / 2 + (i + .5) * w / nx, 1 + j * 2.1, d / 2, w / nx * .6, 1.25, .06, rnd() < .65 ? 0xffd08a : 0xf9b7c4, { luz: .7, gr: 1 }); } b.box(0, .6 + j * 2.1, d / 2, w + .1, .1, .16, 0xfff6ee, { gr: 1 }); } b.box(0, h, 0, w + .3, .3, d + .3, 0xfff6ee); }); };
    const bandera = (x, z, y0, alto) => { y0 = y0 === undefined ? sueloBase(x, z) : y0; alto = alto || 6; b.cil(x, y0, z, .04, .07, alto, 0xf7efe6, { seg: 8 }).bola(x, y0 + alto, z, .1, 0xe8c274); const L = 1.9, A = 1.25; for (let k = 0; k < 3; k++) { const g = new T.PlaneGeometry(L / 3, A, 3, 1); b.add(g, new T.Matrix4().setPosition(x + .06 + L / 3 * (k + .5), y0 + alto - A / 2 - .1, z), k === 1 ? 0xfffaf6 : 0xe0314a, { gr: 1, mece: .9, meceT: px => ((k + .5 + px / (L / 3)) / 3) }); } W.circ.push({ x, z, r: .2, h: 1 }); };
    const guirnalda = (x0, y0, z0, x1, y1, z1, n) => { n = n || 14; const P = []; for (let i = 0; i <= n; i++) { const t = i / n, s = 4 * t * (1 - t); P.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - s * .9, z0 + (z1 - z0) * t]); } b.tubo(P, .018, 0x8a7a88, { n: n, seg: 3, gr: 1 }); P.forEach((p, i) => { if (i % 1 === 0 && i && i < n) b.bola(p[0], p[1] - .1, p[2], .1, [0xffdf9c, 0xffb6c8, 0xe0c8ff][i % 3], { det: 0, luz: 1, gr: 1 }); }); };
    const maceta = (x, z, cols) => { const y = sueloBase(x, z); b.cil(x, y, z, .34, .24, .45, 0xc97f66, { seg: 8 }); for (let i = 0; i < 7; i++) { const a = i * .9; b.bola(x + Math.cos(a) * .2, y + .55 + rnd() * .16, z + Math.sin(a) * .2, .13, i % 2 ? cols[i % cols.length] : 0x7fa277, { det: 0, plano: true }); } W.circ.push({ x, z, r: .3, h: 1 }); };
    const fuente = (x, z, r) => { W.circ.push({ x, z, r: r + .1, h: 1 }); };
    const kiosko = (x, z) => { const y = VEREDA; W.kiosko = { x, z };
      b.en(x, z, 0, () => { b.cil(0, y, 0, 1.75, 1.9, .16, 0xfff4e8, { seg: 8, ry: PI / 8 }); for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; b.cil(Math.cos(a) * 1.5, y, Math.sin(a) * 1.5, .05, .06, 2.7, 0xfffaf4, { seg: 6 }); b.bola(Math.cos(a) * 1.75, y + 2.55, Math.sin(a) * 1.75, .1, 0xffe0a0, { det: 1, luz: 1 }); }
        b.cil(0, y + .1, 0, 1.15, 1.05, .95, 0xf7c3d0, { seg: 8, ry: PI / 8 }).cil(0, y + 1.05, 0, 1.28, 1.28, .08, 0xfffaf4, { seg: 8, ry: PI / 8 });
        for (let k = 0; k < 3; k++) b.cil(0, y + 2.7 + k * .42, 0, 1.32 - k * .5, 2.05 - k * .52, .42, k % 2 ? 0xfff4ee : 0xf2a7bd, { seg: 8, ry: PI / 8, plano: true, gr: .92 }); for (let i = 0; i < 16; i++) { const a = i * PI / 8; b.cil(Math.cos(a) * 1.93, y + 2.52, Math.sin(a) * 1.93, .2, .02, .2, i % 2 ? 0xfff4ee : 0xf2a7bd, { seg: 4 }); }
        b.add(new T.OctahedronGeometry(.3), new T.Matrix4().makeScale(.8, 1.3, .8).setPosition(0, y + 4.35, 0), 0xffd98a, { luz: .8, plano: true, gr: 1 }); b.box(0, y + 1.98, 1.72, 2.3, .56, .08, 0xfffaf4, { gr: 1 }); });
      W.circ.push({ x, z, r: 1.35, h: 3 }); for (let i = 0; i < 4; i++) maceta(x + Math.cos(i * 1.57 + .78) * 2.5, z + Math.sin(i * 1.57 + .78) * 2.5, [0xf27fa6, 0xd9b6f0]); };

    /* base */
    const asfalto = id === 'lima' ? 0x8f88a6 : 0x9a8f9e;
    b.box(0, -.32, 0, 260, .3, 260, asfalto, { gr: 1 });

    if (id === 'lima') {
      W.calles = [[7, 13, -60, 60], [-60, 60, -24, -18], [13, 60, 20, 26]];
      const VER = 0xf3dcd0, VERD = 0xa9bf95;
      bloque(-60, 7, -60, -24, VER); bloque(-60, 7, -18, 60, VER); bloque(13, 60, -60, -24, VER); bloque(13, 60, -18, 20, 0xead3bd); bloque(13, 60, 26, 60, VER);
      lineas(-43, 6, -34, -24.8, 2, 0xe2c6ba); lineas(14, 43, -34, -24.8, 2, 0xe2c6ba); lineas(14, 43, 26.8, 36, 2, 0xe2c6ba); lineas(3, 6.5, -17, 43, 1.75, 0xe2c6ba);
      b.box(-21, .06, 13, 46, .1, 59, VERD, { gr: 1 });                                             // pasto del Olivar
      for (const z of [-38, -30, -12, -4, 4, 12, 32, 40]) b.box(10, .003, z, .16, .012, 3, 0xfff1dc, { gr: 1 }); for (let x = -40; x < 44; x += 7) if (x < 4 || x > 16) b.box(x, .003, -21, 3, .012, .16, 0xfff1dc, { gr: 1 });
      cebra(10, 14, 0, 1, 0); for (const z of [-16.6, 18.4]) for (let i = -2; i <= 2; i++) b.box(10 + i * 1.1, .006, z, .6, .012, 2.2, 0xfdf3ea, { gr: 1 }); for (let i = -2; i <= 2; i++) { b.box(4.5, .006, -21 + i * 1.1, 2.2, .012, .6, 0xfdf3ea, { gr: 1 }); b.box(16, .006, -21 + i * 1.1, 2.2, .012, .6, 0xfdf3ea, { gr: 1 }); b.box(24, .006, 23 + i * 1.1, 2.2, .012, .6, 0xfdf3ea, { gr: 1 }); }
      // caminos sinuosos
      const CAM = 0xf4e2c8; [[[3, 34], [-6, 30], [-12, 22], [-12, 13], [-6, 6], [2, 5]], [[-12, 22], [-22, 25], [-32, 20], [-34, 8], [-30, -2], [-22, -8], [-12, -10], [-2, -13], [3, -16]], [[-12, 13], [-14, 2], [-18, -6], [-22, -8]], [[-32, 20], [-38, 26], [-36, 36], [-24, 38], [-10, 38], [3, 34]]].forEach(c => b.cinta(c, 2.4, .167, CAM));
      // laguna
      b.disco(-22, .172, 8, 6.6, 0xfff0dc, { seg: 40 }).disco(-22, .186, 8, 6, 0x9cc9d6, { seg: 40 }).disco(-22, .192, 8, 4.4, 0xaed6df, { seg: 36 }).disco(-22, .198, 8, 2.7, 0xc2e2e6, { seg: 30 });
      for (let i = 0; i < 34; i++) { const a = i / 34 * 2 * PI; b.bola(-22 + Math.cos(a) * 6.3, .2, 8 + Math.sin(a) * 6.3, .3, i % 2 ? 0xf2e4d4 : 0xe0d0c4, { det: 0, plano: true, sy: .6 }); } W.circ.push({ x: -22, z: 8, r: 6.5, h: .5 });
      b.cil(-22, .2, 8, .9, 1.1, .4, 0xf6ebdd, { seg: 14 }).cil(-22, .6, 8, .12, .18, .7, 0xf6ebdd); const CH = 0xe6f5fa; for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; const P = []; for (let k = 0; k <= 6; k++) { const t = k / 6; P.push([-22 + Math.cos(a) * 1.9 * t, 1.2 + 4.4 * t * (1 - t) * 1.1 - t * .95, 8 + Math.sin(a) * 1.9 * t]); } b.tubo(P, .035, CH, { n: 8, seg: 4, gr: 1, luz: .25 }); } b.tubo([[-22, 1.2, 8], [-22, 2, 8], [-22, 2.9, 8.02]], .05, CH, { n: 4, seg: 4, luz: .25 });
      for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 3.2 + (i % 3) * .7; b.disco(-22 + Math.cos(a) * r, .21, 8 + Math.sin(a) * r, .36, 0x86ad86, { seg: 9 }); if (i % 2) b.bola(-22 + Math.cos(a) * r, .27, 8 + Math.sin(a) * r, .12, 0xf7a9c2, { det: 0, plano: true }); }
      // olivos
      [[-40, 34], [-31, 31], [-28, 14], [-40, 15], [-38, 0], [-40, -10], [-31, -13], [-16, -14], [-8, -5], [-10, 1], [-20, 18], [-18, 30], [-12, 34], [-28, 35], [-33, 26], [-26, -3], [-6, 12], [-5, 20], [-6, 26], [-40, 40], [-20, 41], [-8, 42], [-36, 8], [-15, 25]].forEach((q, i) => pon('olivo' + i % 3, q[0], q[1], .95 + rnd() * .35, undefined, .55));
      pon('olivo0', -24, -11.5, 1.75, .6, .95); for (let i = 0; i < 10; i++) { const a = i * .63; b.bola(-24 + Math.cos(a) * 1.7, .2, -11.5 + Math.sin(a) * 1.7, .16, i % 2 ? 0xd9b6f0 : 0xf7a9c2, { det: 0, plano: true }); }
      // Huaca Huallamarca
      const A1 = 0xd6a77e, A2 = 0xdfb389, A3 = 0xe6bf97; const nivel = (x0, x1, z0, z1, y0, y1, col) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; const g = new T.BoxGeometry(w, y1 - y0, d); const P = g.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) < 0) P.setXYZ(i, P.getX(i) + Math.sign(P.getX(i)) * .35, P.getY(i), P.getZ(i) + Math.sign(P.getZ(i)) * .35); g.computeVertexNormals(); b.add(g, new T.Matrix4().setPosition(cx, (y0 + y1) / 2, cz), col, { gr: .8 }); W.losas.push({ x0, x1, z0, z1, h0: y1 });
        const filas = Math.round((y1 - y0) / .4); for (let j = 0; j < filas; j++) { const yy = y0 + .08 + j * .4, o = .35 * (1 - (j + .5) / filas) - .02; for (let k = 0; k < w / 1.05 - 1; k++) for (const s of [-1, 1]) if (rnd() < .75) b.box(x0 + .5 + k * 1.05 + (j % 2) * .5, yy, cz + s * (d / 2 + o), .85, .28, .12, rnd() < .5 ? 0xc99670 : 0xe9c49c, { gr: 1 }); for (let k = 0; k < d / 1.05 - 1; k++) for (const s of [-1, 1]) if (rnd() < .75) b.box(cx + s * (w / 2 + o), yy, z0 + .5 + k * 1.05 + (j % 2) * .5, .12, .28, .85, rnd() < .5 ? 0xc99670 : 0xe9c49c, { gr: 1 }); } b.box(cx, y1 - .06, cz, w + .12, .1, d + .12, 0xf1d2ac, { gr: 1 }); };
      nivel(18, 42, -11, 11, .1, 1.6, A1); nivel(20.5, 39.5, -8.5, 8.5, 1.6, 3.1, A2); nivel(23, 37, -6, 6, 3.1, 4.5, A3);
      const rampa = (x0, x1, za, zb, gr) => { const L = Math.abs(zb - za), s = new T.Shape(); s.moveTo(0, 0); s.lineTo(L, 0); s.lineTo(L, 4.4); s.lineTo(0, .06); s.closePath(); const w = x1 - x0; b.forma(s, w, new T.Matrix4().makeRotationY(zb < za ? PI / 2 : -PI / 2).setPosition(zb < za ? x0 : x1, .1, za), 0xeec8a0, { gr: .95 }); for (const x of [x0 + .12, x1 - .12]) for (let k = 0; k < 12; k++) { const t = (k + .5) / 12; b.box(x, .14 + 4.36 * t - .25, za + (zb - za) * t, .26, .48, L / 12 + .06, 0xd9ab82, { gr: 1 }); } for (let k = 1; k < 16; k++) { const t = k / 16; b.box((x0 + x1) / 2, .12 + 4.36 * t - .02, za + (zb - za) * t, w - .5, .06, .08, 0xdcb186, { gr: 1 }); } W.losas.push({ x0, x1, z0: Math.min(za, zb), z1: Math.max(za, zb), eje: 'z', h0: zb < za ? 4.5 : .14, h1: zb < za ? .14 : 4.5 }); };
      rampa(27.4, 32.6, 17.5, 6); rampa(27.4, 32.6, -17.3, -6);
      b.box(24.4, 4.5, 0, 1.6, .5, 3.4, 0xdcae84).box(35.6, 4.5, 0, 1.6, .5, 3.4, 0xdcae84); caja(23.5, 25.3, -1.8, 1.8, 5); caja(34.7, 36.5, -1.8, 1.8, 5);
      for (const q of [[15.5, 15], [15.5, -14], [42, 15], [42, -14]]) pon('jaca', q[0], q[1], .9, undefined, .3);
      bandera(34, 4.6, 4.5, 4.5);
      // distrito financiero
      [[17, -41, 6, 7, 19, 0xbcc6e0], [24.5, -42, 7, 7, 27, 0xd7c6e6], [32, -41, 6, 7, 21, 0xf0d2d6], [39.5, -42, 7, 7, 30, 0xc3cfe6]].forEach(q => { edificio(q[0], q[1], q[2], q[3], q[4], q[5], { px: 1.5 }); caja(q[0] - q[2] / 2, q[0] + q[2] / 2, q[1] - 5, q[1] + q[3] / 2, q[4]); });
      for (const q of [[17, 19], [32, 21]]) b.box(q[0], q[1] + .3, -41, 3, 1.6, 3, 0xfff6ee); b.cil(24.5, 27.3, -42, .04, .12, 5, 0xfff6ee).cil(39.5, 30.3, -42, .3, 2.4, 3, 0xe9dcec, { seg: 4 });
      [[-70, -58, 12, 8, 24], [-52, -64, 10, 8, 18], [-30, -62, 9, 8, 26], [-12, -60, 10, 8, 20], [4, -66, 9, 8, 33], [20, -60, 9, 8, 38], [34, -64, 10, 8, 34], [50, -58, 10, 8, 28], [66, -56, 12, 8, 20]].forEach((q, i) => edificio(q[0], q[1], q[2], q[3], q[4], [0xc3b9da, 0xd9c3d6, 0xbcc3de][i % 3], { px: 1.8 }));
      for (let i = 0; i < 4; i++) { const x = 18 + i * 7.5; b.box(x, .14, -33.4, 2.6, .4, .9, 0xfff4e8); flores(x, .62, -33.5, 2.4, [0xf7a9c2, 0xd9b6f0, 0xfff0f4]); caja(x - 1.3, x + 1.3, -33.9, -32.9, .6); }
      bandera(29, -33.2); bandera(6, -30);
      guirnalda(14.5, 4, -26, 22, 4, -33); guirnalda(22, 4, -33, 30, 4, -26); guirnalda(30, 4, -26, 40, 4, -33); for (const q of [[14.5, -26], [22, -33], [30, -26], [40, -33]]) { b.cil(q[0], .14, q[1], .05, .07, 3.9, 0x6b5f74, { seg: 6 }); W.circ.push({ x: q[0], z: q[1], r: .15, h: 1 }); }
      // casas
      casa(-37, -39, 9, 7, 5.6, 0, 'tudor', 0xfbeede); casa(-26, -39, 9, 7, 5.8, 0, 'col', 0xf6cfc9); casa(-15, -39, 9, 7, 5.6, 0, 'tudor', 0xf6ead6); casa(-4, -39, 9, 7, 6, 0, 'col', 0xf8e0b8);
      casa(17.5, 40, 8, 7, 5.8, PI, 'col', 0xf5c6c9); casa(27, 40, 9, 7, 6.2, PI, 'col', 0xd9c8ec); casa(37.5, 40, 9, 7, 5.6, PI, 'tudor', 0xfbeede);
      for (let i = 0; i < 8; i++) { const z = -36 + i * 10.6; if (Math.abs(z + 21) > 5) casa(-49, z, 9, 7, 5.5, PI / 2, i % 2 ? 'col' : 'tudor', [0xf8e0b8, 0xe6d6f0, 0xf6cfc9][i % 3]); if (Math.abs(z + 21) > 5 && Math.abs(z - 23) > 5) casa(49, z, 9, 7, 5.6, -PI / 2, i % 2 ? 'tudor' : 'col', [0xf6cfc9, 0xfbeede, 0xd9c8ec][i % 3]); }
      for (let i = 0; i < 5; i++) casa(-38 + i * 10, 49, 9, 7, 5.6, PI, i % 2 ? 'tudor' : 'col', [0xe6d6f0, 0xf8e0b8, 0xf6cfc9][i % 3]);
      guirnalda(14.5, 4.2, 35.5, 22, 4.2, 27); guirnalda(22, 4.2, 27, 32, 4.2, 35.5); guirnalda(32, 4.2, 35.5, 41, 4.2, 27); for (const q of [[22, 27], [41, 27], [14.5, 35.5], [32, 35.5]]) { b.cil(q[0], .14, q[1], .05, .07, 4.1, 0x6b5f74, { seg: 6 }); W.circ.push({ x: q[0], z: q[1], r: .15, h: 1 }); }
      caja(13.5, 42, 36.6, 44, 7); caja(-41.6, .6, -44, -35.4, 7);
      for (const q of [[19, 34.9], [24, 34.9], [30, 34.9], [35, 34.9], [-32, -34], [-20, -34], [-9, -34]]) maceta(q[0], q[1], [0xf27fa6, 0xff9fb8, 0xfff0f4]);
      kiosko(1, 8); bandera(4.6, 13);
      [[5.8, 36], [5.8, 24], [5.8, 0], [5.8, -10], [14.2, 10], [14.2, 0], [14.2, -10], [-36, -25.2], [-24, -25.2], [-12, -25.2], [-2, -25.2], [20, -25.2], [36, -25.2], [17, 27.2], [28, 27.2], [37, 27.2], [-15, 8], [-22, 16], [-30, 4], [-20, -8], [-33, -5], [-13, 18], [-30, 22], [-8, 32], [-26, 38], [24, 18.6], [36, 18.6]].forEach(q => pon('farol', q[0], q[1], 1, rnd() * .4, .18));
      [[-14.2, 10.5, -PI / 2], [-14.3, 5, -PI / 2], [-22, 16.8, PI], [-29.5, 12, PI / 2], [4.2, 20, -PI / 2], [4.2, -4, -PI / 2], [-16, 36, PI], [-4, 36.2, PI]].forEach(q => { pon('banca', q[0], q[1], 1, q[2]); const a = Math.abs(Math.sin(q[2])) > .5; caja(q[0] - (a ? .4 : .9), q[0] + (a ? .4 : .9), q[1] - (a ? .9 : .4), q[1] + (a ? .9 : .4), .6); });
      for (const q of [[-3, -27], [-18, -28], [-30, -28], [17, 30.5], [39, 32]]) pon('jaca', q[0], q[1], .85, undefined, .3);
      W.piezas = [[26, 31, 'Balcones en flor'], [-14.2, 14.2, 'Laguna del Olivar'], [-21.5, -8.3, 'Olivo centenario'], [30, 0, 'Huaca Huallamarca'], [26, -29, 'Distrito financiero']]; W.inicio = [1, 36, PI];
      W.colHor = [0x9d93b0, 0xffc9b0];
      // cerros lejanos en capas de papel
      for (let k = 0; k < 3; k++) { const s = new T.Shape(); s.moveTo(-260, -10); for (let i = 0; i <= 26; i++) s.lineTo(-260 + i * 20, 12 + k * 9 + Math.sin(i * 1.3 + k * 2) * 6 + Math.sin(i * .5 + k) * 5); s.lineTo(260, -10); s.closePath(); b.forma(s, 1, new T.Matrix4().setPosition(0, 0, -150 - k * 45), [0xb59fc4, 0xc8b0cf, 0xdcc0d4][k], { gr: .9 }); }
    } else {
      const SIL = 0xfffcf8, SIL2 = 0xf5ebe2, VER = 0xe2d2d4;
      W.calles = [[-24, -18, -60, 60], [18, 24, -60, 60], [-60, 60, -20, -14], [-60, 60, 18, 24]];
      for (const X of [[-60, -24], [-18, 18], [24, 60]]) for (const Z of [[-60, -20], [-14, 18], [24, 60]]) bloque(X[0], X[1], Z[0], Z[1], X[0] === -18 && Z[0] === -14 ? 0xecd3d0 : VER);
      lineas(-17, 17, -13, 17, 2, 0xdfc6bc); lineas(-17, 17, -25.5, -20.8, 1.6, 0xd6c8c2); lineas(-17, 17, 25, 43, 2, 0xd6c8c2);
      for (let x = -42; x < 44; x += 3) for (const z of [-17, 21]) b.box(x, .002, z, 1.4, .012, .12, 0xb5a9b6, { gr: 1 }); for (let z = -42; z < 44; z += 3) for (const x of [-21, 21]) b.box(x, .002, z, .12, .012, 1.4, 0xb5a9b6, { gr: 1 });
      for (const z of [-17, 21]) for (const x of [-15, 0, 15]) for (let i = -2; i <= 2; i++) b.box(x + i, .006, z, .5, .012, 5, 0xfdf3ea, { gr: 1 }); for (const x of [-21, 21]) for (const z of [-11, 2, 15]) for (let i = -2; i <= 2; i++) b.box(x, .006, z + i, 5, .012, .5, 0xfdf3ea, { gr: 1 });
      // catedral de sillar
      b.en(0, -26, 0, () => {
        b.box(0, 0, -7, 36, 8.6, 13.6, SIL, { gr: .88 }); b.box(0, 0, -.3, 36.4, .7, 1, SIL2); b.box(0, 5.6, -.2, 36.3, .4, 1, 0xfffaf2).box(0, 8.4, -.2, 36.6, .5, 1.2, 0xfffaf2);
        for (let i = 0; i < 18; i++) { const x = -17 + i * 2; if (Math.abs(x) < 2.4) continue; b.cil(x, .7, .2, .24, .28, 4.8, 0xfffaf2, { seg: 9 }).box(x, 5.2, .2, .7, .35, .7, 0xfffaf2).box(x, .6, .2, .72, .4, .72, SIL2); b.cil(x, 6, .1, .18, .2, 2.3, 0xfffaf2, { seg: 8 }); }
        for (let i = 0; i < 17; i++) { const x = -16 + i * 2; if (Math.abs(x) < 3) continue; b.arcos(1, 1.3, 2.9, .84, 1.7, .2, 0xfffaf2, { m: new T.Matrix4().setPosition(x, 1.6, -.1), gr: 1 }); b.box(x, 1.7, -.1, .84, 2.1, .1, 0xffce88, { luz: .75, gr: 1 }); b.box(x, 6.4, -.1, .7, 1.4, .16, 0xffce88, { luz: .6, gr: 1 }); }
        b.box(0, 0, .4, 7.4, 9.2, 1.4, SIL, { gr: .9 }); for (const x of [-3.2, -1.6, 1.6, 3.2]) b.cil(x, .5, 1.25, .25, .3, 6, 0xfffaf2, { seg: 9 }); b.arcos(1, 2.8, 5, 1.9, 3.1, .3, 0xfffaf2, { m: new T.Matrix4().setPosition(0, .1, 1), gr: 1 }); b.box(0, .1, 1.02, 1.9, 3.9, .1, 0x9a6a54); b.box(0, 6.6, 1, 7.6, .5, .8, 0xfffaf2);
        const s = new T.Shape(); s.moveTo(-4, 0); s.lineTo(4, 0); s.lineTo(0, 2.4); s.closePath(); b.forma(s, 1.2, new T.Matrix4().setPosition(0, 9.2, 0), SIL); b.add(new T.CircleGeometry(.7, 18), new T.Matrix4().setPosition(0, 7.95, 1.13), 0xffce88, { luz: .8, gr: 1 }); b.box(0, 11.5, .6, .12, 1.3, .12, 0xe8c274).box(0, 12.2, .6, .6, .12, .12, 0xe8c274);
        for (let x = -17.5; x <= 17.5; x += .7) if (Math.abs(x) > 4) b.cil(x, 8.9, 0, .08, .1, .6, 0xfffaf2, { seg: 5 }); for (const q of [-1, 1]) b.box(q * 11, 9.5, 0, 14, .12, .3, 0xfffaf2);
        for (const q of [-1, 1]) b.en(q * 11.5, 0, 0, () => { b.box(0, 0, -1.2, 5, 9.6, 5, SIL, { gr: .9 }).box(0, 9.4, -1.2, 5.6, .45, 5.6, 0xfffaf2); const cuerpo = (y, w, h) => { for (const r of [0, PI / 2, PI, -PI / 2]) b.en(0, -1.2, r, () => { b.arcos(1, w, h, w * .42, h * .5, .3, SIL, { m: new T.Matrix4().setPosition(0, y, w / 2 - .3), gr: .95 }); b.box(0, y + .1, w / 2 - .9, w * .5, h * .72, .05, 0xffc987, { luz: .7, gr: 1 }); for (const k of [-1, 1]) b.cil(k * w * .38, y, w / 2 + .1, .14, .17, h, 0xfffaf2, { seg: 8 }); }); b.box(0, y + h, -1.2, w + .7, .35, w + .7, 0xfffaf2); }; cuerpo(9.8, 4.2, 3.6); cuerpo(13.7, 3.1, 2.8); b.cil(0, 16.8, -1.2, 1.0, 1.5, .9, SIL, { seg: 8 }).cil(0, 17.7, -1.2, .06, 1.15, 2.6, 0xfffaf2, { seg: 8, plano: true }); b.box(0, 20.2, -1.2, .1, 1.1, .1, 0xe8c274).box(0, 20.8, -1.2, .5, .1, .1, 0xe8c274); for (const a of [-1, 1]) for (const c of [-1, 1]) b.cil(a * 1.9, 13.5, -1.2 + c * 1.9, .03, .22, 1.3, SIL2, { seg: 6 }); });
      }); caja(-18.3, 18.3, -41, -25.3, 10); caja(-3.8, 3.8, -26, -24.7, 9); caja(-14.2, -8.8, -26, -24.5, 12); caja(8.8, 14.2, -26, -24.5, 12);
      for (let k = 1; k < 3; k++) b.box(0, .14, -23.9 + k * .0, 7 - k, .01, 1, 0xfff4ea, { gr: 1 });
      // portales
      const portal = (x, z, w, ry, n) => { b.en(x, z, ry, () => { b.arcos(n, w, 4.4, w / n * .66, 1.9, .9, SIL, { m: new T.Matrix4().setPosition(0, .1, -.9), gr: .88 }); for (let i = 0; i <= n; i++) { const q = -w / 2 + i * w / n; b.box(q, .1, .05, .5, .5, .25, SIL2).box(q, 1.85, .05, .6, .16, .25, 0xfffaf2); } b.box(0, 4.4, -2.3, w + .3, .35, 5, 0xfffaf2); b.arcos(n, w, 3.9, w / n * .5, 1.8, .6, 0xfaeee0, { m: new T.Matrix4().setPosition(0, 4.7, -1.2), gr: .92 }); for (let i = 0; i < n; i++) { const q = -w / 2 + (i + .5) * w / n; b.box(q, 4.8, -1.4, w / n * .5, 2.6, .1, 0xffcf86, { luz: .7, gr: 1 }); b.box(q, 4.95, -.6, w / n * .56, .5, .05, 0x6b5f74); flores(q, 5.35, -.55, w / n * .5, [0xf27fa6, 0xff9fb8, 0xfff0f4]); b.box(q, .3, -4.1, 1.5, 2.2, .08, 0xffcf86, { luz: .6, gr: 1 }); } b.box(0, 8.6, -2.6, w + .4, .4, 4.4, 0xfffaf2); for (let q = -w / 2; q <= w / 2; q += .8) b.cil(q, 9, -.6, .08, .1, .5, 0xfffaf2, { seg: 5 }); b.box(0, 9.5, -.6, w, .1, .25, 0xfffaf2); b.box(0, .1, -6.5, w, 8.6, 4.6, 0xf7e9da, { gr: .9 }); });
        const c = Math.round(Math.cos(ry)), s = Math.round(Math.sin(ry)); const r = (a0, a1, d0, d1, h) => { const P = [[a0, d0], [a1, d1]].map(p => [x + p[0] * c + p[1] * s, z - p[0] * s + p[1] * c]); caja(Math.min(P[0][0], P[1][0]), Math.max(P[0][0], P[1][0]), Math.min(P[0][1], P[1][1]), Math.max(P[0][1], P[1][1]), h); }; r(-w / 2 - .2, w / 2 + .2, -9, -4.1, 9); const an = w / n * .17 + .05; for (let i = 0; i <= n; i++) { const q = -w / 2 + i * w / n; r(Math.max(-w / 2, q - an), Math.min(w / 2, q + an), -.9, 0, 4); } };
      portal(28, 2, 28, -PI / 2, 8); portal(-28, 2, 28, PI / 2, 8); portal(-9, 44.4, 14, PI, 4); portal(9, 44.4, 14, PI, 4);
      // plaza: tuturutu
      b.cil(0, .1, 2, 3.4, 3.5, .5, 0xeadfd4, { seg: 8, ry: PI / 8 }).cil(0, .5, 2, 3.05, 3.05, .14, 0xa9d3de, { seg: 8, ry: PI / 8, luz: .1 }); b.cil(0, .5, 2, .3, .55, 1.0, 0xcdbfae).cil(0, 1.5, 2, 1.5, .5, .35, 0xd9cbb8, { seg: 14 }).cil(0, 1.82, 2, 1.36, 1.36, .05, 0xb5dce6, { seg: 14 }).cil(0, 1.8, 2, .16, .26, .9, 0xcdbfae).cil(0, 2.7, 2, .9, .3, .26, 0xd9cbb8, { seg: 12 }).cil(0, 2.9, 2, .1, .16, .6, 0xcdbfae).cil(0, 3.45, 2, .42, .14, .18, 0xd9cbb8, { seg: 10 });
      const BR = 0x8f7a5e; b.bola(0, 3.72, 2, .12, BR).cil(0, 3.65, 2, .09, .13, .5, BR, { seg: 8 }).bola(0, 4.28, 2, .1, BR).cil(.07, 3.6, 2, .05, .04, .25, BR).tubo([[.08, 4.06, 2], [.25, 4.12, 2.05], [.22, 4.27, 2.12]], .035, BR, { n: 5 }).tubo([[.08, 4.26, 2.08], [.28, 4.32, 2.3], [.46, 4.38, 2.5]], .025, 0xe8c274, { n: 5 }).tubo([[-.08, 4.06, 2], [-.2, 3.9, 2.02], [-.12, 3.8, 2.1]], .035, BR, { n: 5 });
      for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI, P = [], Q = []; for (let k = 0; k <= 5; k++) { const t = k / 5; P.push([Math.cos(a) * (1.4 + t * .9), 1.9 - t * t * 1.35, 2 + Math.sin(a) * (1.4 + t * .9)]); Q.push([Math.cos(a) * (.85 + t * .4), 2.95 - t * t * 1.05, 2 + Math.sin(a) * (.85 + t * .4)]); } b.tubo(P, .03, 0xe6f5fa, { n: 6, seg: 4, luz: .25, gr: 1 }).tubo(Q, .025, 0xe6f5fa, { n: 6, seg: 4, luz: .25, gr: 1 }); } W.circ.push({ x: 0, z: 2, r: 3.5, h: 1.2 });
      // jardineras
      for (const q of [[-11, -7], [11, -7], [-11, 11], [11, 11]]) { b.box(q[0], .1, q[1], 8, .28, 5, 0xfff4ea).box(q[0], .14, q[1], 7.5, .28, 4.5, 0xa2bd90, { gr: 1 }); for (const s of [-1, 1]) { flores(q[0], .5, q[1] + s * 1.9, 7, [0xf27fa6, 0xff9fb8, 0xd9b6f0, 0xfff0f4]); } caja(q[0] - 4, q[0] + 4, q[1] - 2.5, q[1] + 2.5, .5); for (const s of [-2.4, 2.4]) { W.circ.push({ x: q[0] + s, z: q[1], r: .3, h: 1 }); (W.inst.palma = W.inst.palma || []).push([q[0] + s, .35, q[1], .85 + rnd() * .25, rnd() * 6]); } }
      for (const q of [[-16, 0], [16, 0], [-16, 4], [16, 4]]) pon('palma', q[0], q[1], .95, undefined, .3);
      kiosko(8.6, 27.5); bandera(-6, 15.6); bandera(6, 15.6); bandera(-6.5, -21.5); bandera(6.5, -21.5);
      // Santa Catalina
      const RO = 0xc7563f, AZ = 0x4357a8; const muro = (x0, x1, z0, z1, col, h) => { b.box((x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, h, z1 - z0, col, { gr: .8 }); b.box((x0 + x1) / 2, h, (z0 + z1) / 2, x1 - x0 + .2, .18, z1 - z0 + .2, 0xfff0e0); caja(x0, x1, z0, z1, h); };
      muro(25, 32, -43.5, -24, RO, 5); muro(37.4, 44, -43.5, -24, AZ, 5); muro(32, 37.4, -43.5, -42.6, 0xd9704c, 5.6);
      for (let i = 0; i < 5; i++) { const z = -25.8 - i * 3.6; b.en(32, z, PI / 2, () => { if (i % 2) { b.arcos(1, 2, 3.2, 1.2, 1.7, .14, 0xf7e3cf, { m: new T.Matrix4().setPosition(0, .1, -.02), gr: 1 }); b.box(0, .1, 0, 1.2, 2.2, .05, 0x7a4a3c); } else vent(0, 1.7, 0, .8, 1.1, { marco: 0xf7e3cf }); flores(0, 4.3, .1, 1.6, [0xff6f7f, 0xff9fb8, 0xe84a63]); for (const k of [-1.1, 1.1]) { b.cil(k, 2.1, .2, .16, .11, .24, 0xe0926c, { seg: 7 }); flores(k, 2.45, .2, .34, [0xff5f74, 0xff8fa0, 0xe84a63]); } }); b.en(37.4, z, -PI / 2, () => { if (i % 2 === 0) { b.arcos(1, 2, 3.2, 1.2, 1.7, .14, 0xf1e6f4, { m: new T.Matrix4().setPosition(0, .1, -.02), gr: 1 }); b.box(0, .1, 0, 1.2, 2.2, .05, 0x7a4a3c); } else vent(0, 1.7, 0, .8, 1.1, { marco: 0xf1e6f4 }); flores(0, 4.3, .1, 1.6, [0xff6f7f, 0xff9fb8, 0xfff0f4]); for (const k of [-1.1, 1.1]) { b.cil(k, 2.1, .2, .16, .11, .24, 0xe0926c, { seg: 7 }); flores(k, 2.45, .2, .34, [0xff5f74, 0xff8fa0, 0xe84a63]); } }); }
      b.arcos(1, 5.4, 5.6, 3.6, 2.2, .8, RO, { m: new T.Matrix4().setPosition(34.7, .1, -36.4), gr: .85 }); b.box(34.7, 5.6, -36, 5.6, .2, 1, 0xfff0e0); caja(32, 32.9, -36.4, -35.6, 4); caja(36.5, 37.4, -36.4, -35.6, 4);
      b.arcos(1, 5.4, 6, 3.6, 2.4, .7, 0xd9704c, { m: new T.Matrix4().setPosition(34.7, .1, -24.7), gr: .85 }); b.box(34.7, 6, -24.3, 5.7, .2, 1, 0xfff0e0); caja(32, 32.9, -24.7, -24, 4); caja(36.5, 37.4, -24.7, -24, 4);
      b.box(34.7, .13, -33.5, 5.3, .03, 18, 0xd9b8a6, { gr: 1 }); for (const q of [[32.6, -30], [36.8, -31], [32.6, -39], [36.8, -39.5]]) maceta(q[0], q[1], [0xff5f74, 0xff8fa0, 0xe84a63]); guirnalda(32, 4.6, -27, 37.4, 4.6, -27, 10); guirnalda(32, 4.6, -33, 37.4, 4.6, -33, 10);
      // Mirador de Yanahuara
      b.box(-32, 0, 34, 15, .42, 16.5, 0xf0dfd0, { gr: 1 }); W.losas.push({ x0: -39.5, x1: -24.5, z0: 25.75, z1: 42.25, h0: .42 }); for (let x = -38.5; x < -25; x += 1.6) b.box(x, .415, 34, .05, .014, 16, 0xdfc6b4, { gr: 1 });
      b.arcos(5, 14, 5.6, 2, 2.6, 1.1, SIL, { m: new T.Matrix4().setPosition(-32, .4, 27.6), gr: .9 }); b.box(-32, 6, 28.15, 14.6, .35, 1.6, 0xfffaf2); for (let i = 0; i < 6; i++) { const q = -39 + i * 2.8; b.box(q, .4, 28.15, .75, 1, 1.35, SIL2).box(q, 2.85, 28.15, .85, .18, 1.35, 0xfffaf2); caja(q - .5, q + .5, 27.5, 28.8, 6); b.cil(q, 6.3, 28.15, .04, .28, 1.2, SIL2, { seg: 6 }); } for (let i = 0; i < 5; i++) { const q = -37.6 + i * 2.8; b.add(new T.TorusGeometry(1.12, .09, 5, 14, PI), new T.Matrix4().setPosition(q, 3.0, 28.75), 0xfffaf2, { gr: 1 }); }
      for (let i = 0; i < 5; i++) guirnalda(-39 + i * 2.8, 5.2, 28.9, -36.2 + i * 2.8, 5.2, 28.9, 6); for (const q of [[-38, 31], [-26, 31], [-38, 40], [-26, 40]]) maceta(q[0], q[1], [0xf27fa6, 0xff9fb8]);
      for (const q of [[-38, 36], [-26.2, 36], [-42, 30], [-42, 38], [12, 33], [-12, 33], [-12, 28], [14, 38]]) pon('jaca', q[0], q[1], .85, undefined, .3);
      // manzanas NW, SE y entorno de sillar
      const sillar = (x, z, w, d, h, ry) => { b.en(x, z, ry, () => { b.box(0, 0, 0, w, h, d, [SIL, 0xf9e6d4, 0xf3e6ee][(rnd() * 3) | 0], { gr: .88 }); b.box(0, h, 0, w + .3, .3, d + .3, 0xfffaf2).box(0, h * .5, 0, w + .12, .16, d + .12, 0xfffaf2); const n = Math.round(w / 2.4); for (let i = 0; i < n; i++) { const q = -w / 2 + (i + .5) * w / n; b.arcos(1, 1.4, 2.6, .9, 1.6, .12, 0xfffaf2, { m: new T.Matrix4().setPosition(q, .2, d / 2), gr: 1, cs: 5 }); b.box(q, .2, d / 2 + .01, .9, 1.9, .05, i === (n >> 1) ? 0x8c5f4c : 0xffcf86, { luz: i === (n >> 1) ? 0 : .7, gr: 1 }); vent(q, h * .5 + .5, d / 2, .8, 1.15); if (i % 2) balcon(q, h * .5 + .18, d / 2, 1.4); } }); const q = Math.abs(Math.sin(ry)) > .5; caja(x - (q ? d : w) / 2, x + (q ? d : w) / 2, z - (q ? w : d) / 2, z + (q ? w : d) / 2, h); };
      sillar(-34, -34, 17, 12, 6.4, 0); sillar(33, 36, 16, 14, 6.6, PI); for (let i = 0; i < 5; i++) { const x = -40 + i * 20; sillar(x, -52, 15, 8, 6, 0); sillar(x, 54, 16, 8, 6.2, PI); sillar(-51, x * .95, 15, 8, 6, PI / 2); sillar(51, x * .95, 15, 8, 6, -PI / 2); }
      [[-17, -13], [17, -13], [-17, 17], [17, 17], [-5.5, 8], [5.5, 8], [-5.5, -4], [5.5, -4], [-16, -21], [16, -21], [-25, -8], [-25, 4], [-25, 14], [25, -8], [25, 2], [25, 14], [-12, 25], [-5, 25], [14, 25], [-25.4, 25], [27, -21.5], [42, -21.5], [-28, -22], [-40, -22], [28, 26], [40, 26], [-10, 38], [8, 38]].forEach(q => pon('farol', q[0], q[1], 1, rnd() * .4, .18));
      [[-5, 12.4, PI], [5, 12.4, PI], [-5, -8, 0], [5, -8, 0], [-9.5, 2, PI / 2], [9.5, 2, -PI / 2]].forEach(q => { pon('banca', q[0], q[1], 1, q[2]); const a = Math.abs(Math.sin(q[2])) > .5; caja(q[0] - (a ? .4 : .9), q[0] + (a ? .4 : .9), q[1] - (a ? .9 : .4), q[1] + (a ? .9 : .4), .6); });
      guirnalda(-17, 3.2, 17, -5.5, 3.2, 8); guirnalda(17, 3.2, 17, 5.5, 3.2, 8); guirnalda(-17, 3.2, -13, -5.5, 3.2, -4); guirnalda(17, 3.2, -13, 5.5, 3.2, -4); guirnalda(-12, 3.2, 25, -5, 3.2, 25);
      W.piezas = [[26.2, 5, 'Portales de la Plaza'], [0, -22.6, 'Catedral de sillar'], [-30.5, 32, 'Mirador de Yanahuara'], [34.7, -30.5, 'Santa Catalina'], [0, 8.2, 'Fuente del Tuturutu']]; W.inicio = [0, 37, PI];
      W.colHor = [0x9a94b8, 0xffc4a8];
      // volcanes
      const monte = (x, z, r, h, nieve, pico, sem) => { const n = 40, m = 16, P = [], C = [], f = (a, t) => r * Math.pow(1 - t, pico) * (1 + .07 * Math.sin(a * 7 + sem) * (1 - t) + .04 * Math.sin(a * 17 + t * 9)) + (1 - 0) * r * .035; const cr = new T.Color(), pt = (i, j) => { const a = i / n * 2 * PI, t = j / m; return [x + Math.cos(a) * f(a, t), h * t - 2, z + Math.sin(a) * f(a, t), t, a]; }; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const A = pt(i, j), B2 = pt(i + 1, j), D = pt(i, j + 1), E = pt(i + 1, j + 1); for (const q of [A, D, B2, B2, D, E]) { P.push(q[0], q[1], q[2]); } }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); b.add(g, null, v => { const t = (v.y + 2) / h, a = Math.atan2(v.z - z, v.x - x), l = nieve + .09 * Math.sin(a * 9 + sem) + .05 * Math.sin(a * 23); return t > l ? 0xfff6f6 : t > .5 ? 0xb192b4 : t > .22 ? 0xa987a6 : 0xb793a2; }, { gr: 1 }); };
      monte(42, -205, 120, 92, .74, 1.12, 1); monte(-110, -225, 90, 58, .72, 1.05, 2); monte(-165, -215, 85, 50, .76, 1, 3); monte(-65, -230, 70, 42, .84, 1, 5); monte(165, -190, 90, 46, .86, .95, 4); monte(225, -170, 80, 38, .92, .9, 6); monte(130, -205, 60, 34, .95, .95, 7);
    }
    b.en(0, 0, 0, () => { // seto perimetral bajo
      for (const s of [-1, 1]) { b.box(0, 0, s * 44.3, 89, .9, .7, 0x8faa86).box(s * 44.3, 0, 0, .7, .9, 89, 0x8faa86); } });
    // nubes de papel recortado (en capas)
    for (let i = 0; i < 9; i++) { const s = new T.Shape(), w = 16 + (i % 3) * 8; s.moveTo(-w, 0); let x = -w; while (x < w - .1) { const r = 2 + (Math.abs(Math.sin(x + i)) * 2.6); const e = Math.min(w, x + r * 2); s.absarc((x + e) / 2, 0, (e - x) / 2, PI, 0, true); x = e; } s.closePath(); const a = -2.6 + i * .64; b.forma(s, .6, new T.Matrix4().makeRotationY(-a).setPosition(Math.sin(a) * 190, 62 + (i * 37 % 34), -Math.cos(a) * 190), [0xffe3dc, 0xffd3d8, 0xf6e0f2][i % 3], { gr: 1, luz: .25, cs: 6 }); }

    /* física */
    const lim = W.lim;
    W.ok = (x, z, y) => { if (Math.abs(x) > lim || Math.abs(z) > lim) return false; for (let i = 0; i < 8; i++) { const a = i * PI / 4; if (W.suelo(x + Math.cos(a) * R0, z + Math.sin(a) * R0) - y > .42) return false; } return Math.abs(W.suelo(x, z) - y) <= .42; };
    W.choca = (x, z, y, r) => { r = r === undefined ? R0 : r; for (const c of W.circ) if (c.h + 0 > y - .3 || y < 1) { const d = Math.hypot(x - c.x, z - c.z); if (d < c.r + r) return true; } for (const c of W.cajas) if (c.h > y + .2) { const px = Math.max(c.x0, Math.min(x, c.x1)), pz = Math.max(c.z0, Math.min(z, c.z1)); if (Math.hypot(x - px, z - pz) < r) return true; } return false; };
    const empuja = p => { for (const c of W.circ) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + R0; if (d < m) { const k = d > 1e-4 ? m / d : 0; p.x = c.x + (d > 1e-4 ? dx * k : m); p.z = c.z + dz * k; } }
      for (const c of W.cajas) { if (c.h <= p.y + .2) continue; const px = Math.max(c.x0, Math.min(p.x, c.x1)), pz = Math.max(c.z0, Math.min(p.z, c.z1)); const dx = p.x - px, dz = p.z - pz, d = Math.hypot(dx, dz); if (d === 0) { const a = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], k = a.indexOf(Math.min(...a)); if (k === 0) p.x = c.x0 - R0; else if (k === 1) p.x = c.x1 + R0; else if (k === 2) p.z = c.z0 - R0; else p.z = c.z1 + R0; } else if (d < R0) { p.x = px + dx / d * R0; p.z = pz + dz / d * R0; } } };
    const pasa = (x, z, y) => W.ok(x, z, y) && W.ok(x, z, W.suelo(x, z));
    W.mover = (p, dx, dz) => { const L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / .12)); dx /= n; dz /= n; for (let i = 0; i < n; i++) { const ox = p.x, oz = p.z; if (pasa(p.x + dx, p.z + dz, p.y)) { p.x += dx; p.z += dz; } else if (pasa(p.x + dx, p.z, p.y)) p.x += dx; else if (pasa(p.x, p.z + dz, p.y)) p.z += dz; empuja(p); empuja(p); if (!W.ok(p.x, p.z, p.y) || !W.ok(p.x, p.z, W.suelo(p.x, p.z))) { p.x = ox; p.z = oz; } p.y = W.suelo(p.x, p.z); } };
    W.piezas = W.piezas.map(q => ({ x: q[0], z: q[1], lugar: q[2], y: W.suelo(q[0], q[1]) }));
    // destellos a lo largo de las rutas
    W.brillos = []; const nodos = [...W.piezas, { x: W.inicio[0], z: W.inicio[1] }, W.kiosko]; rnd = azar(5);
    for (let i = 0; i < nodos.length; i++) for (let j = i + 1; j < nodos.length; j++) { const A = nodos[i], B2 = nodos[j], L = Math.hypot(A.x - B2.x, A.z - B2.z), n = Math.floor(L / 6.5); for (let k = 1; k < n; k++) { const t = k / n, x = A.x + (B2.x - A.x) * t + (rnd() - .5) * 2, z = A.z + (B2.z - A.z) * t + (rnd() - .5) * 2, y = W.suelo(x, z); if (Math.abs(x) > 41 || Math.abs(z) > 41 || y > .5 || W.choca(x, z, y, .9) || !W.ok(x, z, y)) continue; if (W.brillos.some(q => Math.hypot(q.x - x, q.z - z) < 4.2)) continue; if (W.piezas.some(q => Math.hypot(q.x - x, q.z - z) < 2.5)) continue; W.brillos.push({ x, z, y: y + .8 }); } }
    W.papel = b;
    return W;
  }

  /* ---------- escena (solo navegador; también cuenta triángulos en Node) ---------- */
  function montar(W, escena, sombras) {
    const m = material(false), md = material(true), g = new T.Group(); g.name = 'mundo';
    // se separa en franjas para que el recorte de cámara ahorre trabajo
    const B = W.papel, nT = B.p.length / 9, cub = [[], [], [], [], []]; for (let i = 0; i < nT; i++) { const x = (B.p[i * 9] + B.p[i * 9 + 3] + B.p[i * 9 + 6]) / 3, z = (B.p[i * 9 + 2] + B.p[i * 9 + 5] + B.p[i * 9 + 8]) / 3; cub[Math.max(Math.abs(x), Math.abs(z)) > 46 ? 4 : (x > 0 ? 1 : 0) + (z > 4 ? 2 : 0)].push(i); }
    cub.forEach((L, k) => { const geo = new T.BufferGeometry(); for (const [n, src, s] of [['position', B.p, 3], ['normal', B.n, 3], ['color', B.c, 3], ['aG', B.g, 1]]) { const A = new Float32Array(L.length * 3 * s); L.forEach((t, i) => { for (let q = 0; q < 3 * s; q++) A[i * 3 * s + q] = src[t * 3 * s + q]; }); geo.setAttribute(n, new T.BufferAttribute(A, s)); } const me = new T.Mesh(geo, k === 4 ? md : md); me.castShadow = sombras && k < 4; me.receiveShadow = sombras && k < 4; g.add(me); });
    W.papel = null;
    const pl = { olivo0: () => olivo(0), olivo1: () => olivo(1), olivo2: () => olivo(2), jaca: jacaranda, palma: palmera, farol, banca }; const q = new T.Quaternion(), e = new T.Euler(), M = new T.Matrix4(), P = new T.Vector3(), S = new T.Vector3();
    for (const k in W.inst) { const im = new T.InstancedMesh(pl[k](), md, W.inst[k].length); W.inst[k].forEach((v, i) => im.setMatrixAt(i, M.compose(P.set(v[0], v[1], v[2]), q.setFromEuler(e.set(0, v[4], 0)), S.setScalar(v[3])))); im.castShadow = sombras; im.receiveShadow = false; im.frustumCulled = false; g.add(im); }
    const av = new T.InstancedMesh(paloma(), md, 16); av.frustumCulled = false; W.aves = av; g.add(av); escena.add(g); W.grupo = g;
    W.estAves = Array.from({ length: 16 }, (_, i) => { const p = W.piezas[i % 5], a = i * 2.1, r = 2.6 + (i % 4) * .7; let x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, y = W.suelo(x, z); const suelo = i < 11 && Math.abs(y - p.y) < .3 && !W.choca(x, z, y, .3); return { x, z, y, a, suelo, t: 0, r: 8 + i % 5 * 4, h: 7 + i % 4 * 2, v: .25 + i % 3 * .08, vuela: !suelo }; });
    return g;
  }
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
  function aves(W, t, dt, jx, jz) { W.estAves.forEach((a, i) => { let x, y, z, ry, fl; if (a.suelo && !a.vuela) { if (Math.hypot(jx - a.x, jz - a.z) < 3) { a.vuela = true; a.t = 0; } x = a.x; z = a.z; y = a.y + .13; ry = a.a; fl = .12; _e.set(Math.max(0, Math.sin(t * 3 + i * 2)) * .35, ry, 0); } else { a.t += dt; const k = a.suelo ? Math.min(1, a.t / 3) : 1, an = a.a + (a.suelo ? a.t : t) * a.v * (1.4 - .4 * k), r = a.r * k; x = a.x + Math.cos(an) * r; z = a.z + Math.sin(an) * r; y = a.y + .13 + a.h * k * k * (3 - 2 * k); ry = -an; fl = Math.sin(t * 13 + i); _e.set(0, ry, .2); } _m.compose(_p.set(x, y, z), _q.setFromEuler(_e), _s.set(1, fl === .12 ? 1 : fl, 1)); if (fl === .12) _m.compose(_p, _q, _s.set(.55, .8, 1)); W.aves.setMatrixAt(i, _m); }); W.aves.instanceMatrix.needsUpdate = true; }

  G.Mundo = { crear, montar, aves, U, R0, azar, Papel, material };
})(typeof window !== 'undefined' ? window : globalThis);
