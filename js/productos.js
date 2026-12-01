/* Productos reales de Sifrah que aparecen en el juego (datos en el propio script, sin fetch).
   n = nombre exacto · h = handle (foto assets/productos/<h>.webp · ficha sifrah.com/products/<h>)
   c = categoría de interés · m = modelo 3D (js/joyas.js) · t = etiquetas para el título del look */
(function (G) {
  'use strict';
  const BASE = 'https://sifrah.com';
  const L = [
    { n: "Aretes Trendy Pétalos Rojo y Dorado", h: "aretes-trendy-petalos-rojo-y-dorado-1000057141", c: 'aretes', m: 'p01', t: ['rojo', 'oro'] },
    { n: "Aretes Premium Bañado en Oro Daisy", h: "aretes-premium-banado-en-oro-daisy-1000060375", c: 'aretes', m: 'p02', t: ['oro', 'flor'] },
    { n: "Aretes Argolla Premium Bañado en Oro Essential", h: "aretes-argolla-premium-banado-en-oro-essential-1000060381", c: 'aretes', m: 'p03', t: ['oro'] },
    { n: "Aretes Trendy Matisse Azul y Dorado", h: "aretes-trendy-matisse-azul-y-dorado-1000057172", c: 'aretes', m: 'p04', t: ['azul', 'oro'] },
    { n: "Set Collar + Arete Trendy Pearl Dorado", h: "set-collar-y-arete-trendy-pearl-dorado-1000058426", c: 'collares', m: 'p05', t: ['oro', 'perla'] },
    { n: "Set Collar + Arete Trendy Maxi Flores Dorado", h: "set-collar-y-arete-trendy-maxi-flores-dorado-1000058449", c: 'collares', m: 'p06', t: ['flor', 'oro'] },
    { n: "Set Collar + Arete Trendy Mariposas Rosa", h: "set-collar-y-arete-trendy-mariposas-rosa-1000058442", c: 'collares', m: 'p07', t: ['rosa', 'oro'] },
    { n: "Pulsera Trendy Corazón Dorado", h: "pulsera-trendy-corazon-dorado-1000057071", c: 'pulseras', m: 'p08', t: ['rojo', 'rosa'] },
    { n: "Pulsera Trendy Perlas Dorado", h: "pulsera-trendy-perlas-dorado-1000057074", c: 'pulseras', m: 'p09', t: ['perla', 'flor'] },
    { n: "Pulsera Rígida Brazalete Trendy Luxo Dorado", h: "pulsera-rigida-brazalete-trendy-luxo-dorado-1000057078", c: 'pulseras', m: 'p10', t: ['oro'] },
    { n: "Cartera Vanité Sobre Glow Dorado", h: "cartera-vanite-sobre-glow-dorado-1000057011", c: 'carteras', m: 'crossbody:4', t: ['oro', 'neutro'] },
    { n: "Cartera Mini Trendy Rojo", h: "cartera-mini-trendy-rojo-1000056898", c: 'carteras', m: 'bolso:3', t: ['rojo'] },
    { n: "Cartera Baguette Lúa Dorado", h: "cartera-baguette-lua-dorado-1000057974", c: 'carteras', m: 'bolso:4', t: ['neutro', 'oro'] },
    { n: "Cartera Hobo Chloe Beige", h: "cartera-hobo-chloe-beige-1000057947", c: 'carteras', m: 'bolso:5', t: ['neutro'] },
    { n: "Gancho Trendy Flor Rosa", h: "gancho-trendy-flor-rosa-1000057702", c: 'cabello', m: 'p15', t: ['flor', 'rosa'] },
    { n: "Gancho Trendy Lazo Blanco", h: "gancho-trendy-lazo-blanco-1000057770", c: 'cabello', m: 'p16', t: ['neutro'] },
    { n: "Vincha Rígida Diadema Rojo", h: "vincha-rigida-diadema-rojo-1000056842", c: 'cabello', m: 'p17', t: ['rojo'] },
    { n: "Vincha Rígida Lazo Azul", h: "vincha-rigida-lazo-azul-1000056840", c: 'cabello', m: 'p18', t: ['azul'] },
    { n: "Anillo Trendy Flor Relieve Dorado", h: "anillo-trendy-flor-relieve-dorado-1000058204", c: 'anillos', m: 'p19', t: ['flor', 'oro'] },
    { n: "Anillo Premium Zircón Bañado en Oro Rosa", h: "anillo-premium-zircon-banado-en-oro-rosa-1000057220", c: 'anillos', m: 'p20', t: ['flor', 'rosa'] },
    { n: "Lentes de Sol Cat Eye Oversize Rojo", h: "lentes-de-sol-cat-eye-oversize-rojo-1000056466", c: 'lentes', m: 'p21', t: ['rojo'] },
    { n: "Lentes de Sol Cuadradas Negro", h: "lentes-de-sol-cuadradas-negro-1000057389", c: 'lentes', m: 'p22', t: ['negro'] },
    { n: "Sombrero de Rafia Summer Camel", h: "sombrero-de-rafia-summer-camel-1000058086", c: 'cabello', m: 'sombrero:3', t: ['neutro'] },
    { n: "Pashmina Primavera Hojas Rosa", h: "pashmina-primavera-hojas-rosa-1000055911", c: 'chalinas', m: 'chalina:3', t: ['rosa', 'flor'] }
  ];
  L.forEach((p, i) => { p.i = i; p.foto = 'assets/productos/' + p.h + '.webp'; p.url = BASE + '/products/' + p.h; });
  // categorías de interés: nombre, foto representativa (índice de L) y zona del cuerpo (las que comparten zona no se pisan)
  const CATS = [
    { id: 'aretes', n: 'Aretes', f: 0, z: 'oreja' }, { id: 'collares', n: 'Collares', f: 6, z: 'cuello' }, { id: 'pulseras', n: 'Pulseras', f: 8, z: 'muneca' }, { id: 'anillos', n: 'Anillos', f: 18, z: 'dedo' },
    { id: 'carteras', n: 'Carteras', f: 11, z: 'bolsa' }, { id: 'cabello', n: 'Cabello', f: 14, z: 'cabeza' }, { id: 'lentes', n: 'Lentes de sol', f: 20, z: 'cabeza' }, { id: 'chalinas', n: 'Chalinas', f: 23, z: 'cuello' }
  ];
  CATS.forEach(c => { c.foto = L[c.f].foto; });
  L.forEach(p => { p.cn = CATS.find(c => c.id === p.c).n; });
  // 5 piezas de categorías distintas que no se pisan en el cuerpo (una por zona)
  function elige(R, n) {
    n = n || G.CONFIG.piezas; const zonas = [...new Set(CATS.map(c => c.z))];
    for (let i = zonas.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [zonas[i], zonas[j]] = [zonas[j], zonas[i]]; }
    const r = [];
    for (const z of zonas.slice(0, n)) { const cs = CATS.filter(c => c.z === z), c = cs[(R() * cs.length) | 0], ps = L.filter(p => p.c === c.id); r.push(ps[(R() * ps.length) | 0]); }
    return r;
  }
  // título del look según lo que encontró
  function titulo(ps) {
    const T = {}; ps.forEach(p => p.t.forEach(t => { T[t] = (T[t] || 0) + 1; })); const g = k => T[k] || 0;
    if (!ps.length) return 'Look en construcción';
    if (g('rojo') >= 2) return 'Pasión en rojo';
    if (g('flor') + g('rosa') >= 4) return 'Romántica';
    if (g('oro') >= 3) return 'Alma dorada';
    if (g('rosa') + g('flor') >= 2) return 'Delicada y floral';
    if (g('perla') >= 1 && g('oro') >= 1) return 'Elegancia de perla';
    if (g('neutro') >= 2) return 'Elegante natural';
    if (g('azul') >= 1) return 'Noche azul';
    if (g('negro') >= 1) return 'Chic de ciudad';
    return 'Brillo propio';
  }
  G.Productos = { lista: L, cats: CATS, elige, titulo, sitio: BASE, tiendas: BASE + '/pages/nuestras-tiendas' };
})(typeof window !== 'undefined' ? window : globalThis);
