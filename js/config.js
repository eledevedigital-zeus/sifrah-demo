/* La Ruta del Brillo · todo lo editable está aquí. */
(function (G) {
  'use strict';
  G.CONFIG = {
    segundos: 90,
    velocidad: { caminar: 5, correr: 7.2 },
    energia: { gasto: 1 / 9, recarga: 1 / 3.5 },          // por segundo
    puntos: { brillo: 10, pieza: 150, taller: 200, segundo: 5 },
    niveles: [                                              // de mayor a menor
      { nombre: 'Diamante', desde: 1300, frase: 'Tu luz alcanza para toda la ciudad.' },
      { nombre: 'Estrella', desde: 800, frase: 'Brillas con luz propia.' },
      { nombre: 'Brilla', desde: 0, frase: 'Tu brillo acaba de despertar.' }
    ],
    // Tres beneficios DE EJEMPLO (no son promociones reales). Se elige uno.
    beneficios: [
      { titulo: 'Grabado de inicial', texto: 'Tu letra en un dije de la línea zodiaco.', codigo: 'DEMO-INICIAL' },
      { titulo: 'Día de brillo', texto: 'Limpieza y cuidado para tu joya favorita.', codigo: 'DEMO-CUIDADO' },
      { titulo: 'Club Brillo', texto: 'Acceso anticipado a una colección.', codigo: 'DEMO-CLUB' }
    ],
    intenciones: [
      { id: 'amor', nombre: 'Amor', color: 0xff8fb0, frase: 'El amor vuelve a encender esta calle.',
        estrellas: [[.5, .84], [.2, .46], [.32, .2], [.5, .36], [.68, .2], [.8, .46]], cierra: true },
      { id: 'calma', nombre: 'Calma', color: 0xb9a4ee, frase: 'Respira: la calma ya está contigo.',
        estrellas: [[.64, .14], [.36, .26], [.27, .52], [.4, .78], [.68, .86]] },
      { id: 'suerte', nombre: 'Suerte', color: 0x8fd0b4, frase: 'La suerte florece en cada balcón.',
        estrellas: [[.5, .88], [.5, .52], [.22, .4], [.5, .16], [.78, .4]] },
      { id: 'fuerza', nombre: 'Fuerza', color: 0xf0a46c, frase: 'Tu fuerza sostiene toda esta luz.',
        estrellas: [[.14, .8], [.38, .34], [.5, .52], [.66, .16], [.88, .8]] },
      { id: 'alegria', nombre: 'Alegría', color: 0xffce6b, frase: 'La alegría hace cantar a la ciudad.',
        estrellas: [[.18, .34], [.4, .74], [.5, .18], [.62, .74], [.82, .34]] }
    ],
    // Constelaciones simplificadas: e = estrellas (0..1), l = uniones.
    signos: [
      { n: 'Aries', s: '♈', e: [[.12, .34], [.5, .4], [.76, .54], [.86, .7]], l: [[0, 1], [1, 2], [2, 3]] },
      { n: 'Tauro', s: '♉', e: [[.1, .14], [.4, .46], [.52, .6], [.62, .5], [.9, .16], [.66, .84]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5]] },
      { n: 'Géminis', s: '♊', e: [[.32, .1], [.68, .14], [.3, .42], [.66, .44], [.22, .86], [.4, .8], [.62, .84], [.8, .78]], l: [[0, 2], [1, 3], [2, 3], [2, 4], [2, 5], [3, 6], [3, 7]] },
      { n: 'Cáncer', s: '♋', e: [[.5, .1], [.5, .42], [.56, .56], [.2, .84], [.84, .8]], l: [[0, 1], [1, 2], [2, 3], [2, 4]] },
      { n: 'Leo', s: '♌', e: [[.78, .16], [.62, .1], [.54, .28], [.64, .42], [.7, .62], [.26, .6], [.1, .74], [.28, .46]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 3]] },
      { n: 'Virgo', s: '♍', e: [[.2, .12], [.34, .34], [.54, .4], [.62, .62], [.4, .66], [.24, .86], [.84, .34], [.8, .82]], l: [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [2, 6], [3, 7]] },
      { n: 'Libra', s: '♎', e: [[.5, .12], [.22, .4], [.76, .42], [.2, .8], [.72, .84]], l: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4]] },
      { n: 'Escorpio', s: '♏', e: [[.82, .1], [.9, .28], [.78, .22], [.62, .38], [.54, .56], [.46, .78], [.28, .88], [.14, .76], [.2, .62]], l: [[0, 2], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]] },
      { n: 'Sagitario', s: '♐', e: [[.5, .12], [.36, .36], [.6, .38], [.28, .62], [.56, .68], [.82, .54], [.74, .86]], l: [[0, 1], [0, 2], [1, 2], [1, 3], [3, 4], [2, 4], [2, 5], [5, 4], [4, 6]] },
      { n: 'Capricornio', s: '♑', e: [[.1, .26], [.34, .34], [.9, .2], [.76, .52], [.54, .8], [.3, .66]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] },
      { n: 'Acuario', s: '♒', e: [[.1, .4], [.32, .26], [.46, .38], [.62, .22], [.7, .5], [.56, .66], [.82, .84], [.3, .78]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 7], [4, 6]] },
      { n: 'Piscis', s: '♓', e: [[.16, .12], [.1, .28], [.24, .28], [.3, .56], [.44, .86], [.62, .7], [.78, .56], [.92, .48], [.86, .36]], l: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 6]] }
    ],
    atuendos: [
      { n: 'Blanco', vestido: 0xfdf6ee, falda: 0xf8ece0, filo: 0xe3bd74, zapato: 0xe6c9a0 },
      { n: 'Rosa', vestido: 0xf29bb4, falda: 0xf7b6c6, filo: 0xfff3ee, zapato: 0xd98299 },
      { n: 'Lila', vestido: 0xb59be0, falda: 0xc7b3ea, filo: 0xf7e6c0, zapato: 0x9079c4 }
    ],
    peinados: ['Suelto', 'Trenza', 'Cola alta'],
    ciudades: [
      { id: 'lima', n: 'Lima', lugar: 'San Isidro', texto: 'Olivos centenarios, una huaca de adobe y balcones en flor.' },
      { id: 'arequipa', n: 'Arequipa', lugar: 'Centro histórico', texto: 'Sillar blanco, portales y el Misti al fondo.' }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
