/* Base: texturas en capas, material único con luz por zonas y acumulador de geometría. Corre también en Node (bot). */
(function (G) {
  'use strict';
  const T = G.THREE, PI = Math.PI;
  const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  // capas de textura
  const L = { liso: 0, asf: 1, ver: 2, pla: 3, pas: 4, sil: 5, ado: 6, tej: 7, mad: 8, adq: 9, est: 10, hoja: 11, roca: 12, cor: 13, tro: 14, flor: 15, vid: 16 };
  const ESC = [2, 3, 2.4, 2.6, 2.6, 2.4, 2.4, 1.6, 1.4, 2, 2.6, 1, 14, 3.6, 1.2, 1, 2];   // metros por repetición
  const U = { uZ: { value: Array.from({ length: G.CONFIG.piezas }).map(() => new T.Vector4(0, 0, -20, 0)) }, uTodo: { value: 0 }, uG: { value: 0 }, uT: { value: 0 }, uJ: { value: new T.Vector3(0, -50, 0) }, uTex: { value: null }, uCiu: { value: 0 } };
  const GLCIELO = `
    uniform float uCiu;
    vec3 cieloC(vec3 n,float g){ float h=max(n.y,0.); float q=pow(smoothstep(0.,.85,h),.7);
      vec3 la=mix(vec3(.94,.90,.83),vec3(.64,.72,.84),smoothstep(0.,.6,h)); vec3 lb=mix(vec3(1.,.90,.74),vec3(.76,.80,.90),smoothstep(0.,.55,h)); vec3 Li=mix(la,lb,.3+.5*g);
      vec3 aa=mix(vec3(.72,.85,.97),vec3(.09,.29,.75),q); vec3 ab=mix(vec3(.76,.88,.98),vec3(.12,.35,.82),q); vec3 Ar=mix(aa,ab,.4+.6*g);
      return mix(Li,Ar,uCiu); }`;

  /* ---------- texturas: R = claroscuro, GB = relieve, A = brillo o recorte ---------- */
  function texturas(S, base) {
    const r = azar(3), NG = 64, gr = new Float32Array(NG * NG).map(() => r());
    const vn = (x, y, p) => { x = (x - Math.floor(x)) * p; y = (y - Math.floor(y)) * p; const i = x | 0, j = y | 0, u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (m, n) => gr[(n % p) * NG + (m % p)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
    const ru = (x, y) => vn(x, y, 8) * .5 + vn(x, y, 24) * .3 + vn(x, y, 60) * .2, ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
    // aparejo: [0 junta..1 bloque, azar del bloque]
    const bloq = (x, y, fi, co, j) => { const f = Math.floor(y * fi), cx = (x * co + (f % 2 ? .5 : 0)) % co, c = Math.floor(cx), u = cx - c, v = y * fi - f; return [ss(0, j, Math.min(u * fi / co, (1 - u) * fi / co, v, 1 - v)), gr[((f * 7 + 3) % NG) * NG + ((c * 13 + f * 5) % NG)]]; };
    const F = [];
    F[L.liso] = (x, y) => { const n = ru(x, y); return [n * .15, .44 + .06 * n, 0]; };
    F[L.asf] = (x, y) => { const n = vn(x, y, 60); return [n * .5, .4 + .16 * n, 0]; };
    F[L.ver] = (x, y) => { const b = bloq(x, y, 4, 4, .05); return [b[0] * .6, .34 + .09 * b[0] + .06 * b[1] + .05 * ru(x, y), 0]; };
    F[L.pla] = (x, y) => { const u = (x * 3) % 1, v = (y * 3) % 1, e = ss(0, .05, Math.min(u, 1 - u, v, 1 - v)), k = gr[(Math.floor(x * 3) * 11 + Math.floor(y * 3) * 5) % 900]; return [e * .6, .34 + .1 * e + .07 * k + .05 * ru(x, y), 0]; };
    F[L.pas] = (x, y) => [vn(x, y, 60), .36 + .22 * ru(x, y), 0];
    F[L.sil] = (x, y) => { const b = bloq(x, y, 6, 4, .06), n = ru(x, y); return [b[0] * .6 + .4 * n, .41 + .05 * b[0] + .07 * (b[1] - .4) + .07 * n - .08 * ss(.74, .84, vn(x, y, 44)), 0]; };
    F[L.ado] = (x, y) => { const b = bloq(x, y, 10, 6, .14), n = ru(x, y); return [b[0] * 1.1 + .4 * n, .27 + .17 * b[0] + .13 * (b[1] - .4) + .12 * n, 0]; };
    F[L.tej] = (x, y) => { const c = x * 8, u = c - Math.floor(c), f = y * 4, v = f - Math.floor(f), k = gr[(Math.floor(c) * 17 + Math.floor(f) * 29) % 3000], s = Math.sin(u * PI); return [s * 1.6 - v * .9, .24 + .2 * s + .12 * k - .09 * ss(.8, 1, v) + .04 * ru(x, y), 0]; };
    F[L.mad] = (x, y) => { const c = x * 6, u = c - Math.floor(c), k = gr[(Math.floor(c) * 31) % 900], g = vn(x, y * .25, 60) * .5 + vn(x * 3, y * .12, 40) * .5, e = ss(0, .08, Math.min(u, 1 - u)); return [e * .7 + g * .3, .3 + .12 * e + .16 * (g - .3) + .08 * k, 0]; };
    F[L.adq] = (x, y) => { const f = Math.floor(y * 9), cx = (x * 8 + (f % 2 ? .5 : 0)) % 8, u = cx - Math.floor(cx) - .5, v = y * 9 - f - .5, d = Math.pow(Math.pow(Math.abs(u) * 2, 3.2) + Math.pow(Math.abs(v) * 2, 3.2), 1 / 3.2), h = 1 - ss(.55, 1, d), k = gr[(f * 23 + Math.floor(cx) * 41) % 4000]; return [h * 2 + .2 * ru(x, y), .24 + .2 * h + .12 * (k - .3) + .06 * ru(x, y), 0]; };
    F[L.est] = (x, y) => { const n = ru(x, y); return [n * .7, .42 + .1 * n - .05 * ss(.62, .8, vn(x, y, 6)), 0]; };
    F[L.roca] = (x, y) => { const n = vn(x, y, 6) * .5 + vn(x, y, 14) * .3 + vn(x, y, 36) * .2, c = Math.abs(vn(x, y, 8) - .5) * 2; return [n * 2.4 + c, .28 + .38 * n + .06 * c, 0]; };
    F[L.cor] = (x, y) => { const u = (x * 3) % 1, v = (y * 2) % 1, mu = ss(.03, .05, Math.min(u, 1 - u)), an = ss(.1, .12, v) * ss(0, .015, 1 - v), g = mu * an, k = gr[(Math.floor(x * 3) * 37 + Math.floor(y * 2) * 91) % 4000]; return [(1 - g) * 1.2, g > .5 ? .26 + .2 * k : .62, g]; };
    F[L.tro] = (x, y) => { const n = vn(x, y * .35, 26) * .6 + vn(x, y, 50) * .4, c = ss(.35, .6, n); return [c * 1.8, .26 + .26 * c, 0]; };
    const dib = tipo => { if (!G.document) return null; const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), q = azar(tipo ? 9 : 5); x.translate(S / 2, S / 2); const n = tipo ? 24 : 50;
      for (let i = 0; i < n; i++) { const a = q() * 2 * PI, d = Math.sqrt((i + .3) / n) * S * .4, k = Math.floor(120 + 110 * ((i * 5 % 7) / 7)); x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.rotate(q() * 2 * PI);
        if (tipo) { for (let p = 0; p < 3; p++) { x.rotate(2 * PI / 3); x.fillStyle = `rgb(${k - p * 14},0,0)`; x.beginPath(); x.ellipse(S * .035, 0, S * .052, S * .04, 0, 0, 7); x.fill(); } x.fillStyle = '#fee'; x.beginPath(); x.arc(0, 0, S * .011, 0, 7); x.fill(); }
        else { x.fillStyle = `rgb(${k},0,0)`; x.beginPath(); x.moveTo(-S * .085, 0); x.quadraticCurveTo(0, -S * .056, S * .085, 0); x.quadraticCurveTo(0, S * .056, -S * .085, 0); x.fill(); } x.restore(); }
      return x.getImageData(0, 0, S, S).data; };
    const D = new Uint8Array(S * S * 4 * 16), H = new Float32Array(S * S), e = S / 150;
    F.forEach((f, k) => { const o = k * S * S * 4; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const v = f(i / S, j / S), p = o + (j * S + i) * 4; H[j * S + i] = v[0]; D[p] = Math.max(0, Math.min(255, v[1] * 255)); D[p + 3] = v[2] * 255; }
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const p = o + (j * S + i) * 4, dx = (H[j * S + (i + S - 1) % S] - H[j * S + (i + 1) % S]) * e, dy = (H[((j + S - 1) % S) * S + i] - H[((j + 1) % S) * S + i]) * e, l = 1 / Math.hypot(dx, dy, 1); D[p + 1] = 128 + 127 * dx * l; D[p + 2] = 128 + 127 * dy * l; } });
    for (const [k, t] of [[L.hoja, 0], [L.flor, 1]]) { const d = dib(t), o = k * S * S * 4; if (d) for (let i = 0; i < S * S; i++) { D[o + i * 4] = d[i * 4 + 3] > 20 ? d[i * 4] * .62 : 100; D[o + i * 4 + 1] = D[o + i * 4 + 2] = 128; D[o + i * 4 + 3] = d[i * 4 + 3]; } }
    const t = new T.DataArrayTexture(D, S, S, 16); t.format = T.RGBAFormat; t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = S > 300 ? 8 : 4; t.needsUpdate = true;
    // texturas CC0: si cargan, reemplazan a las dibujadas
    const lee = n => new Promise(ok => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.drawImage(im, 0, 0, S, S); try { ok(x.getImageData(0, 0, S, S).data); } catch (err) { ok(null); } }; im.onerror = () => ok(null); im.src = base + n + '.jpg'; });
    if (G.document) Promise.all([['asfalto', L.asf], ['vereda', L.ver], ['plaza', L.pla], ['pasto', L.pas]].map(async ([n, k]) => { const [a, b] = await Promise.all([lee(n), lee(n + '_n')]); if (!a || !b) return; let m = 0; const lu = i => a[i] * .3 + a[i + 1] * .6 + a[i + 2] * .1; for (let i = 0; i < a.length; i += 4) m += lu(i); m /= a.length / 4; const o = k * S * S * 4; for (let i = 0; i < a.length; i += 4) { D[o + i] = Math.max(0, Math.min(255, 116 * Math.pow(lu(i) / m, k === L.pas ? .8 : 1.2))); D[o + i + 1] = b[i]; D[o + i + 2] = b[i + 1]; } })).then(() => { t.needsUpdate = true; });
    return t;
  }

  /* ---------- material único ---------- */
  function material(o) {
    o = o || {}; const m = new T.MeshLambertMaterial({ vertexColors: true, side: o.doble ? T.DoubleSide : T.FrontSide }); m.defines = {}; if (o.recorte) m.defines.RECORTE = 1; if (o.barato) m.defines.BARATO = 1; if (o.ave) m.defines.AVE = 1;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aG; attribute float aM; attribute vec2 aU; uniform float uT;\n#ifdef AVE\nattribute vec4 aW; attribute vec4 aF; attribute float aL;\n#endif\n varying float vG; varying vec3 vP; varying vec2 vTu; flat out float vMt;')
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        #ifdef AVE
        if(aW.w>.5&&aW.w<1.5) objectNormal=normalize(mix(vec3(sign(position.x)*.9,.42,.12),objectNormal,aF.x));
        #endif`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef AVE
        if(aW.w>.5&&aW.w<1.5){ float ax=abs(position.x)-.03, an=aF.y*(.8+.35*smoothstep(0.,.4,ax)); vec3 o=vec3(sign(position.x)*(.03+cos(an)*ax),position.y+sin(an)*ax,position.z); transformed=mix(aW.xyz,o,aF.x); }
        else if(aW.w>1.5&&aW.w<2.5){ float p=aF.z*aW.x,c=cos(p),q=sin(p); vec2 d=transformed.yz-aW.yz; transformed.yz=aW.yz+vec2(d.x*c-d.y*q,d.x*q+d.y*c); p=aF.w*aW.x; c=cos(p); q=sin(p); d=vec2(transformed.x,transformed.z-aW.z); transformed.x=d.x*c+d.y*q; transformed.z=aW.z-d.x*q+d.y*c; }
        else if(aW.w>2.5){ float p=mix(aL*aW.x,1.4,aF.x),c=cos(p),q=sin(p); vec2 d=transformed.yz-aW.yz; transformed.yz=aW.yz+vec2(d.x*c-d.y*q,d.x*q+d.y*c); }
        #endif
        vec4 wP=vec4(transformed,1.); vTu=aU; vMt=aM;
        #ifdef USE_INSTANCING
        wP=instanceMatrix*wP;
        #endif
        wP=modelMatrix*wP; vP=wP.xyz; vG=max(aG,0.);
        if(aG<0.){ float k=-aG;
        #ifndef AVE
        float gu=.6+.4*sin(uT*.8+wP.x*.2+wP.z*.17); transformed.x+=gu*k*sin(uT*2.1+wP.x*.9+wP.y*1.3)*.16; transformed.z+=gu*k*cos(uT*1.7+wP.z*.8+wP.x)*.16; transformed.y+=gu*k*sin(uT*2.6+wP.x*1.1)*.03;
        #endif
        }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform vec4 uZ[${G.CONFIG.piezas}]; uniform float uTodo; uniform float uG; uniform float uT; uniform vec3 uJ; uniform sampler2DArray uTex; varying float vG; varying vec3 vP; varying vec2 vTu; flat in float vMt; vec4 tx; float lz; ${GLCIELO}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
        tx=texture(uTex,vec3(vTu,vMt>15.5?0.:vMt));
        #ifdef RECORTE
        if((abs(vMt-11.)<.5||abs(vMt-15.)<.5)&&tx.a<.45) discard;
        { vec3 a=vP-cameraPosition, j=uJ-cameraPosition; float L=length(j), t=dot(a,j)/max(L,.01); float q=length(a-j/max(L,.01)*t); float k=smoothstep(1.7,.8,q)*step(0.,t)*smoothstep(L-.2,L-1.,t); k=max(k,smoothstep(2.4,1.1,length(a))); if(L<30.&&k*.94>fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))) discard; }
        #endif
        lz=0.; float on=0.;
        for(int i=0;i<${G.CONFIG.piezas};i++){ float d=distance(vP.xz,uZ[i].xy); lz=max(lz,smoothstep(0.,7.,uZ[i].z-d)); if(uZ[i].w>0.){ float e=(d-uZ[i].z+1.5)/1.5; on+=uZ[i].w*exp(-e*e);} }
        lz=max(lz,max(uTodo,smoothstep(48.,70.,length(vP.xz))*uG));
        #ifdef AVE
        lz=max(lz,.55);
        #endif
        diffuseColor.rgb*=tx.r*2.12; { float ve=clamp((diffuseColor.g-max(diffuseColor.r,diffuseColor.b))*9.,0.,1.); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.88,.50),ve*.85); float cl=smoothstep(.55,.95,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b))); diffuseColor.rgb*=mix(vec3(1.),vec3(.88,.86,.80),cl); }
        { float gr=dot(diffuseColor.rgb,vec3(.3,.55,.15)); vec3 nt=mix(vec3(1.,.98,.94),vec3(.98,.99,1.),uCiu); vec3 apag=mix(vec3(gr)*nt,diffuseColor.rgb*nt*.97,.84); diffuseColor.rgb=mix(apag,diffuseColor.rgb*vec3(1.04,1.02,.98),lz); }`)
        .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        #ifndef BARATO
        if(vMt<15.5&&vMt!=11.&&vMt!=15.){ vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vTu),s1=dFdy(vTu); vec3 p1=cross(q1,normal),p0=cross(normal,q0); vec3 TT=p1*s0.x+p0*s1.x,BB=p1*s0.y+p0*s1.y; float de=max(dot(TT,TT),dot(BB,BB)); vec2 nx=(tx.gb*2.-1.); if(de>0.) normal=normalize(normal+(TT*nx.x+BB*nx.y)*inversesqrt(de)*.95); }
        #endif
        if(vMt>15.5&&vP.y<3.){ vec3 arr=inverseTransformDirection(normal,viewMatrix); if(arr.y>.9){ vec2 p=vP.xz; arr.xz+=.05*vec2(cos(p.x*5.+uT*1.7+sin(p.y*3.1+uT))+.6*cos(p.x*11.-p.y*7.+uT*2.6),cos(p.y*5.6-uT*1.4+sin(p.x*2.7-uT*.8))+.6*cos(p.y*12.+p.x*6.-uT*2.2)); normal=normalize((viewMatrix*vec4(arr,0.)).xyz); } }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=vColor.rgb*vG*(.16+lz*.5)+vec3(1.,.78,.5)*on*.4;
        { vec3 V=normalize(vViewPosition); float fr=1.-max(dot(V,normal),0.); float gl=vMt>15.5?1.:(vMt==13.?tx.a:0.);
          if(gl>0.){ vec3 nW=inverseTransformDirection(normal,viewMatrix); vec3 rr=reflect(normalize(vP-cameraPosition),nW); rr.y=abs(rr.y); vec3 sk=cieloC(rr,.5+.5*uG); float b=smoothstep(.02,.0,rr.y-.10-.06*sin(rr.x*17.)*step(.2,sin(rr.x*31.))); sk=mix(sk,vec3(.50,.40,.55),b*.55); if(vMt==13.) sk*=1.05+.4*sin(rr.x*5.+sin(rr.y*9.+vP.y*.11)*1.6+vP.y*.16)*sin(rr.z*4.+vP.y*.09+1.); float hz=step(.8,nW.y); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.62,.66),hz); totalEmissiveRadiance+=sk*gl*mix(.16+(vMt==13.?.16:0.)+.6*fr*fr,.11+.44*fr*fr*fr,hz)+vec3(1.,.85,.6)*pow(max(dot(rr,normalize(vec3(-.55,.2,-.82))),0.),40.)*gl*.6; }
          totalEmissiveRadiance+=diffuseColor.rgb*mix(vec3(1.,.90,.80)*.15,vec3(.80,.90,1.)*.2,uCiu)*fr*fr*fr; }`);
    };
    return m;
  }

  /* ---------- acumulador de geometría ---------- */
  const _v = new T.Vector3(), _n = new T.Vector3(), _c = new T.Color(), _nm = new T.Matrix3(), _nl = new T.Matrix3(), V3 = (x, y, z) => new T.Vector3(x, y, z);
  const bg = (P, N, uv) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g; };
  class Papel {
    constructor(lite) { this.p = []; this.n = []; this.c = []; this.g = []; this.u = []; this.t = []; this.base = new T.Matrix4(); this.lite = !!lite; this.tex = 0; }
    en(x, z, ry, f, y) { const a = this.base; this.base = a.clone().multiply(new T.Matrix4().makeRotationY(ry || 0).setPosition(x, y || 0, z)); f(); this.base = a; return this; }
    con(t, f) { const a = this.tex; this.tex = t; f(); this.tex = a; return this; }
    add(geo, m, col, o) {
      o = o || {}; const g = geo.index ? geo.toNonIndexed() : geo, id = m || new T.Matrix4(); if (o.plano) g.computeVertexNormals();
      const M = this.base.clone().multiply(id); _nm.getNormalMatrix(M); _nl.getNormalMatrix(id);
      const P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv; g.computeBoundingBox(); const y0 = g.boundingBox.min.y, dy = (g.boundingBox.max.y - y0) || 1;
      const gr = o.gr === undefined ? .8 : o.gr, fn = typeof col === 'function', t = o.t === undefined ? this.tex : o.t, es = 1 / ((o.es || 1) * ESC[t]); if (!fn) _c.setHex(col);
      let ax = 0, e = 1;
      for (let i = 0; i < P.count; i++) {
        _v.fromBufferAttribute(P, i); const tt = (_v.y - y0) / dy; if (fn) _c.setHex(col(_v, tt, i)); const k = gr + (1 - gr) * Math.min(1, tt * 1.25);
        if (o.uv) this.u.push(UV.getX(i), UV.getY(i)); else {
          if (i % 3 === 0) { let nx = 0, ny = 0, nz = 0; for (let q = 0; q < 3; q++) { nx += N.getX(i + q); ny += N.getY(i + q); nz += N.getZ(i + q); } _n.set(nx, ny, nz).applyMatrix3(_nl).normalize(); const a = Math.abs(_n.x), b = Math.abs(_n.y), c = Math.abs(_n.z); ax = b > .72 || (b >= a && b >= c) ? 1 : a > c ? 0 : 2; e = ax === 1 ? 1 / Math.max(.5, b) : 1; }
          _n.copy(_v).applyMatrix4(id); this.u.push((ax === 0 ? _n.z : _n.x) * es, (ax === 1 ? _n.z * e : _n.y) * es);
        }
        _v.applyMatrix4(M); this.p.push(_v.x, _v.y, _v.z); _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); this.n.push(_n.x, _n.y, _n.z); this.c.push(_c.r * k, _c.g * k, _c.b * k);
        this.g.push(o.mece !== undefined ? -(o.mece * (typeof o.meceT === 'function' ? o.meceT(P.getX(i), P.getY(i)) : 1)) : (o.luz || 0)); this.t.push(t);
      }
      return this;
    }
    mat(x, y, z, o) { const m = new T.Matrix4(); if (o && (o.ry || o.rx || o.rz)) m.makeRotationFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)); if (o && o.s) m.scale(V3(...o.s)); return m.setPosition(x, y, z); }
    box(x, y, z, w, h, d, col, o) { return this.add(new T.BoxGeometry(w, h, d), this.mat(x, y + h / 2, z, o), col, o); }
    bis(x, y, z, w, h, d, col, o) { // caja con cantos biselados
      o = o || {}; if (this.lite && !o.si) return this.box(x, y, z, w, h, d, col, o); const b = Math.min(o.b || .05, w * .45, h * .45, d * .45), X = [w / 2, h / 2, d / 2], P = [], N = [], K = {};
      const pt = (s, k) => [0, 1, 2].map(i => s[i] * (X[i] - (i === k ? 0 : b))), tri = (A, B, C) => { const a = V3(...A[0]), u = V3(...B[0]).sub(a), v = V3(...C[0]).sub(a); if (u.cross(v).dot(a) < 0) { const q = B; B = C; C = q; } for (const q of [A, B, C]) { P.push(...q[0]); N.push(...q[1]); } };
      for (const a of [-1, 1]) for (const c of [-1, 1]) for (const e of [-1, 1]) K[[a, c, e]] = [0, 1, 2].map(k => [pt([a, c, e], k), [k === 0 ? a : 0, k === 1 ? c : 0, k === 2 ? e : 0]]); const q4 = (A, B, C, D) => { tri(A, B, C); tri(A, C, D); };
      for (const s of [-1, 1]) { q4(K[[s, -1, -1]][0], K[[s, 1, -1]][0], K[[s, 1, 1]][0], K[[s, -1, 1]][0]); q4(K[[-1, s, -1]][1], K[[1, s, -1]][1], K[[1, s, 1]][1], K[[-1, s, 1]][1]); q4(K[[-1, -1, s]][2], K[[1, -1, s]][2], K[[1, 1, s]][2], K[[-1, 1, s]][2]);
        for (const c of [-1, 1]) { q4(K[[s, c, -1]][0], K[[s, c, 1]][0], K[[s, c, 1]][1], K[[s, c, -1]][1]); q4(K[[s, -1, c]][0], K[[s, 1, c]][0], K[[s, 1, c]][2], K[[s, -1, c]][2]); q4(K[[-1, s, c]][1], K[[1, s, c]][1], K[[1, s, c]][2], K[[-1, s, c]][2]); for (const e of [-1, 1]) tri(...K[[s, c, e]]); } }
      return this.add(bg(P, N), this.mat(x, y + h / 2, z, o), col, o);
    }
    cil(x, y, z, r1, r0, h, col, o) { o = o || {}; return this.add(new T.CylinderGeometry(r1, r0, h, o.seg || (this.lite ? 8 : 12), 1, !!o.abierto), this.mat(x, y + h / 2, z, o), col, o); }
    torno(x, y, z, pf, col, o) { o = o || {}; return this.add(new T.LatheGeometry(pf.map(p => new T.Vector2(Math.max(.0005, p[0]), p[1])), o.seg || (this.lite ? 8 : 14)), this.mat(x, y, z, o), col, o); }
    bola(x, y, z, r, col, o) {
      o = o || {}; const g = o.det === undefined ? new T.SphereGeometry(r, o.seg || (this.lite ? 8 : 12), o.seg ? Math.ceil(o.seg * .65) : this.lite ? 5 : 8) : new T.IcosahedronGeometry(r, o.det);
      if (o.det !== undefined && !o.plano) { const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) N.setXYZ(i, P.getX(i) / r, P.getY(i) / r, P.getZ(i) / r); }
      const m = new T.Matrix4(); if (o.ry || o.rx || o.rz) m.makeRotationFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0)); m.scale(V3(o.sx || 1, o.sy || 1, o.sz || 1)).setPosition(x, y, z); return this.add(g, m, col, o);
    }
    toro(x, y, z, R, r, col, o) { o = o || {}; return this.add(new T.TorusGeometry(R, r, o.ls || 8, o.seg || 24, o.arco || 2 * PI), this.mat(x, y, z, o), col, Object.assign({ gr: 1 }, o)); }
    disco(x, y, z, r, col, o) { return this.add(new T.CircleGeometry(r, (o && o.seg) || 28), new T.Matrix4().makeRotationX(-PI / 2).setPosition(x, y, z), col, Object.assign({ gr: 1 }, o)); }
    piso(x0, x1, z0, z1, y, col, o) { return this.add(new T.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-PI / 2), this.mat((x0 + x1) / 2, y, (z0 + z1) / 2, o), col, Object.assign({ gr: 1 }, o)); }
    tubo(pts, r, col, o) { o = o || {}; const c = new T.CatmullRomCurve3(pts.map(p => V3(...p)), !!o.cerrado); return this.add(new T.TubeGeometry(c, o.n || pts.length * 3, r, o.seg || 6, !!o.cerrado), o.m || null, col, o); }
    forma(s, prof, m, col, o) { o = o || {}; return this.add(new T.ExtrudeGeometry(s, { depth: prof, bevelEnabled: !!o.bev, bevelSize: o.bev || 0, bevelThickness: o.bev || 0, bevelSegments: 2, curveSegments: o.cs || (this.lite ? 7 : 12) }), m, col, o); }
    arcos(n, w, h, aw, ah, prof, col, o) {
      const s = new T.Shape(); s.moveTo(-w / 2, 0); const paso = w / n; for (let i = 0; i < n; i++) { const cx = -w / 2 + paso * (i + .5); s.lineTo(cx - aw / 2, 0); s.lineTo(cx - aw / 2, ah); s.absarc(cx, ah, aw / 2, PI, 0, true); s.lineTo(cx + aw / 2, 0); }
      s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath(); return this.forma(s, prof, (o && o.m) || null, col, o);
    }
    aro(x, y, z, R, g, p, col, o) { const s = new T.Shape(); s.absarc(0, 0, R + g, 0, PI, false); s.absarc(0, 0, R, PI, 0, true); s.closePath(); return this.forma(s, p, new T.Matrix4().setPosition(x, y, z), col, Object.assign({ gr: .95 }, o)); }
    rect(x, z, w, d, an, col, o) { // anillos rectangulares: cornisas, taludes, terrazas redondeadas. an = [[y, fuera]...]
      o = o || {}; const k = o.rad ? (this.lite ? 3 : 5) : 0, pt = f => { const X = w / 2 + f, Z = d / 2 + f, r = Math.max(0, (o.rad || 0) + f * .5), A = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI], [1, -1, 1.5 * PI]]) for (let i = 0; i <= k; i++) { const a = a0 + (k ? i / k : 0) * PI / 2; A.push(k ? [sx * (X - r) + Math.cos(a) * r, sz * (Z - r) + Math.sin(a) * r] : [sx * X, sz * Z]); } return A; };
      const P = [], I = [], R = an.map(a => pt(a[1])), m = R[0].length; R.forEach((A, j) => A.forEach(p => P.push(p[0], an[j][0], p[1]))); for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + (i + 1) % m; I.push(a, a + m, b, b, a + m, b + m); }
      let g = bg(P); g.setIndex(I); if (!o.rad) g = g.toNonIndexed(); g.computeVertexNormals(); this.add(g, this.mat(x, 0, z), col, o);
      if (!o.hueco) { const u = R[R.length - 1], Q = [], N = []; for (let i = 1; i < m - 1; i++) { Q.push(u[0][0], 0, u[0][1], u[i + 1][0], 0, u[i + 1][1], u[i][0], 0, u[i][1]); N.push(0, 1, 0, 0, 1, 0, 0, 1, 0); } this.add(bg(Q, N), this.mat(x, an[an.length - 1][0], z), o.tapa || col, Object.assign({}, o, { gr: 1, t: o.tt === undefined ? o.t : o.tt })); } return this;
    }
    cornisa(x, y, z, w, d, h, p, col, o) { return this.rect(x, z, w, d, [[y, 0], [y + h * .15, p * .25], [y + h * .45, p * .4], [y + h * .55, p * .8], [y + h * .85, p], [y + h, p], [y + h, 0]], col, Object.assign({ gr: .9 }, o)); }
    columna(x, y, z, r, h, col, o) { this.bis(x, y, z, r * 2.9, r * .8, r * 2.9, col, o); this.torno(x, y + r * .8, z, [[r * 1.35, 0], [r * 1.4, r * .25], [r * 1.1, r * .4], [r * 1.2, r * .6], [r, r * .8], [r * 1.02, h * .4], [r * .84, h - r * 2.9], [r * .98, h - r * 2.75], [r * .86, h - r * 2.6], [r * 1.3, h - r * 1.6]], col, Object.assign({ gr: .88, seg: this.lite ? 7 : 14 }, o)); return this.bis(x, y + h - r * .8, z, r * 2.8, r * .8, r * 2.8, col, o); }
    balustrada(x0, x1, y, z, col) { const n = Math.max(2, Math.round(Math.abs(x1 - x0) / (this.lite ? 1.5 : .55))); for (let i = 0; i < n; i++) this.lite ? this.box(x0 + (x1 - x0) * (i + .5) / n, y, z, .16, .46, .16, col) : this.torno(x0 + (x1 - x0) * (i + .5) / n, y, z, [[.06, 0], [.1, .16], [.05, .32], [.08, .46]], col, { seg: this.lite ? 4 : 7 }); this.box((x0 + x1) / 2, y + .46, z, Math.abs(x1 - x0), .12, .24, col); return this.box((x0 + x1) / 2, y - .06, z, Math.abs(x1 - x0), .08, .28, col); }
    cinta(pts, ancho, y, col, o) {
      const c = new T.CatmullRomCurve3(pts.map(p => V3(p[0], y, p[1])), !!(o && o.cerrado)), n = pts.length * 8, P = [], a = V3(), A2 = []; for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n); c.getTangent(i / n, a); const l = Math.hypot(a.x, a.z) || 1; A2.push([p.x - a.z / l * ancho / 2, p.z + a.x / l * ancho / 2, p.x + a.z / l * ancho / 2, p.z - a.x / l * ancho / 2]); }
      for (let i = 0; i < n; i++) { const A = A2[i], B = A2[i + 1]; P.push(A[0], y, A[1], B[0], y, B[1], A[2], y, A[3], B[0], y, B[1], B[2], y, B[3], A[2], y, A[3]); } const N = []; for (let i = 0; i < P.length; i += 3) N.push(0, 1, 0);
      for (let i = 0; i < P.length; i += 9) if ((P[i + 3] - P[i]) * (P[i + 8] - P[i + 2]) - (P[i + 5] - P[i + 2]) * (P[i + 6] - P[i]) > 0) for (let k = 0; k < 3; k++) { const q = P[i + 3 + k]; P[i + 3 + k] = P[i + 6 + k]; P[i + 6 + k] = q; } return this.add(bg(P, N), null, col, Object.assign({ gr: 1 }, o));
    }
    carta(c, u, v, w, h, n, col, o) { const a = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; return this.add(bg(a.flatMap(q => [c.x + u.x * q[0] * w + v.x * q[1] * h, c.y + u.y * q[0] * w + v.y * q[1] * h, c.z + u.z * q[0] * w + v.z * q[1] * h]), a.flatMap(() => [n.x, n.y, n.z]), a.flatMap(q => [q[0] * .5 + .5, q[1] * .5 + .5])), null, col, Object.assign({ uv: true, gr: 1 }, o)); }
    tris() { return this.p.length / 9; }
    geo(sel) {
      const b = this, n = sel ? sel.length * 3 : b.p.length / 3, P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint16Array(n * 4), g = new Float32Array(n), u = new Float32Array(n * 2), t = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) { const s = sel ? sel[(i / 3) | 0] * 3 + i % 3 : i; for (let k = 0; k < 3; k++) { P[i * 3 + k] = b.p[s * 3 + k]; N[i * 4 + k] = Math.round(b.n[s * 3 + k] * 127); C[i * 4 + k] = Math.min(65535, b.c[s * 3 + k] * 65535); } C[i * 4 + 3] = 65535; g[i] = b.g[s]; u[i * 2] = b.u[s * 2]; u[i * 2 + 1] = b.u[s * 2 + 1]; t[i * 4] = b.t[s]; }
      // une vértices iguales: menos trabajo de vértices
      const I = [P, N, C, g, u, t].map(a => new Int32Array(a.buffer)), K = [3, 1, 2, 1, 2, 1], tam = 1 << Math.ceil(Math.log2(n * 2 + 2)), tab = new Int32Array(tam).fill(-1), idx = new Uint32Array(n); let m = 0;
      for (let i = 0; i < n; i++) { let h = 0; for (let a = 0; a < 6; a++) for (let k = 0; k < K[a]; k++) h = Math.imul(h ^ I[a][i * K[a] + k], 0x9E3779B1), h ^= h >>> 15; h &= tam - 1; for (; ;) { const j = tab[h]; if (j < 0) { tab[h] = m; if (m !== i) for (let a = 0; a < 6; a++) for (let k = 0; k < K[a]; k++) I[a][m * K[a] + k] = I[a][i * K[a] + k]; idx[i] = m++; break; } let ig = true; for (let a = 0; a < 6 && ig; a++) for (let k = 0; k < K[a]; k++) if (I[a][j * K[a] + k] !== I[a][i * K[a] + k]) { ig = false; break; } if (ig) { idx[i] = j; break; } h = (h + 1) & (tam - 1); } }
      const corta = (a, k) => a.slice(0, m * k); { const X = [corta(P, 3), corta(N, 4), corta(C, 4), corta(g, 1), corta(u, 2), corta(t, 4)]; const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(X[0], 3)); q.setAttribute('normal', new T.BufferAttribute(X[1], 4, true)); q.setAttribute('color', new T.BufferAttribute(X[2], 4, true)); q.setAttribute('aG', new T.BufferAttribute(X[3], 1)); q.setAttribute('aU', new T.BufferAttribute(X[4], 2)); q.setAttribute('aM', new T.BufferAttribute(X[5], 4)); q.setIndex(new T.BufferAttribute(m < 65535 ? Uint16Array.from(idx) : idx, 1)); return q; }
    }
  }
  G.Base = { azar, L, U, GLCIELO, texturas, material, Papel, bg };
})(typeof window !== 'undefined' ? window : globalThis);
