/* La Ruta del Brillo · todo lo editable está aquí. */
(function (G) {
  'use strict';
  G.CONFIG = {
    segundos: 90,
    edadMinima: 13,
    velocidad: { caminar: 6.75, correr: 10.8, impulso: 1.22, carro: 15 },
    energia: { gasto: 1 / 9, recarga: 1 / 3 },               // por segundo
    carro: { segundos: 20, recarga: 1 / 14 },
    puntos: { brillo: 10, pieza: 150, perfecta: 60, linda: 20, regalo: 50, guirnalda: 20, combo: 15, entrega: 200, segundo: 5 },
    mision: 'Arma el look completo: encuentra 5 piezas y llévalas a la vitrina Sifrah',
    // Premios DE EJEMPLO: solo puntos del Club Brillo.
    premios: {
      primero: { titulo: '1.er premio', puntos: 50, club: 'Club Brillo', codigo: 'DEMO-BRILLO50', piezas: 5, frase: '¡Look completo y a tiempo! La vitrina te aplaude.' },
      segundo: { titulo: '2.º premio', puntos: 30, club: 'Club Brillo', codigo: 'DEMO-BRILLO30', piezas: 3, frase: '¡Qué lindo look! Estuviste a un pasito del primer premio.' },
      ninguno: { titulo: '¡Casi, casi!', frase: 'Esta vez faltaron piezas. ¿Lo intentas otra vez? La ciudad te espera con todo su brillo.' }
    },
    textos: {
      insignia: 'DEMO · los datos no se guardan y los beneficios no tienen validez',
      propuesta: 'Propuesta conceptual no oficial',
      muestra: 'Beneficio de muestra, sin validez',
      consentimiento: 'Es una demo: tus datos no se guardan ni se envían',
      pie: 'Derechos reservados a Luciano De Vita, construido para Patagonia'
    },
    atuendos: [
      { n: 'Blanco', vestido: 0xfdf6ee, falda: 0xf8ece0, filo: 0xe3bd74, zapato: 0xe6c9a0 },
      { n: 'Rosa', vestido: 0xf29bb4, falda: 0xf7b6c6, filo: 0xfff3ee, zapato: 0xd98299 },
      { n: 'Lila', vestido: 0xb59be0, falda: 0xc7b3ea, filo: 0xf7e6c0, zapato: 0x9079c4 }
    ],
    peinados: ['Suelto', 'Trenza', 'Cola alta'],
    ciudades: [
      { id: 'lima', n: 'Lima', lugar: 'San Isidro', carro: 'limusina' },
      { id: 'arequipa', n: 'Arequipa', lugar: 'Centro histórico', carro: 'calesa' }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
