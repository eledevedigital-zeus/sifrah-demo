/* La Ruta del Brillo · todo lo editable está aquí. */
(function (G) {
  'use strict';
  G.CONFIG = {
    segundos: 90,
    piezas: 5,                                                // piezas por partida (una de cada zona del cuerpo)
    edadMinima: 13,
    // Guardado de datos. '' = DEMO: nada sale del navegador. Con valor (p. ej. '/api') se envían con POST JSON (ver servidor/LEEME.md).
    api: '',
    // Texto de consentimiento: DE EJEMPLO, el cliente debe validarlo con su área legal. Si se cambia el texto, subir la versión.
    consentimiento: { version: '2026-11-demo-1', texto: 'Acepto que Sifrah use mi nombre, correo y edad para el juego, el Club Brillo y para escribirme sobre sus novedades. Puedo pedir que borren mis datos cuando quiera.' },
    velocidad: { caminar: 6.4, correr: 10.2, impulso: 1.22, carro: 15 },
    energia: { gasto: 1 / 9, recarga: 1 / 3 },               // por segundo
    carro: { segundos: 20, recarga: 1 / 14 },
    puntos: { brillo: 10, pieza: 150, perfecta: 60, linda: 20, regalo: 50, guirnalda: 20, combo: 15, entrega: 200, segundo: 5 },
    mision: 'Esta noche tienes un evento y te faltan 5 piezas. Encuéntralas y llévalas a la vitrina Sifrah',
    // Premios DE EJEMPLO: solo puntos del Club Brillo.
    premios: {
      primero: { titulo: '1.er premio', puntos: 250, club: 'Club Brillo', codigo: 'DEMO-BRILLO250', piezas: 5, frase: '¡Las 5 piezas y a tiempo! La vitrina te aplaude.' },
      segundo: { titulo: '2.º premio', puntos: 150, club: 'Club Brillo', codigo: 'DEMO-BRILLO150', piezas: 3, frase: '¡Qué lindo look! Estuviste a un pasito del primer premio.' },
      ninguno: { titulo: '¡Casi, casi!', frase: 'Esta vez faltaron piezas. ¿Lo intentas otra vez? La ciudad te espera con todo su brillo.' }
    },
    textos: {
      insignia: 'DEMO · los datos no se guardan y los beneficios no tienen validez',
      propuesta: 'Propuesta conceptual no oficial',
      muestra: 'Beneficio de muestra, sin validez',
      consentimiento: 'Es una demo: tus datos no se guardan ni se envían',
      pie: 'Derechos reservados a Luciano De Vita, construido para Patagonia'
    },
    // cuatro atuendos: se combinan con las cuatro heroínas de js/lua.js
    atuendos: [
      { n: 'Satén perla', tipo: 'slip', vestido: 0xe6d3c0, falda: 0xe6d3c0, filo: 0xcdb296, zapato: 0xd9b27a, calzado: 'sandalia', una: 0xc9657a },
      { n: 'Sastre rosa', tipo: 'sastre', vestido: 0xd9788f, falda: 0xd9788f, filo: 0xb85c74, zapato: 0xb0566c, calzado: 'salon', una: 0xb84a62 },
      { n: 'Tul lila', tipo: 'tul', vestido: 0xb7a0d6, falda: 0xc3b0e2, filo: 0x9a82c2, zapato: 0xcfc0e4, calzado: 'sandalia', una: 0xa48ad0 },
      { n: 'Boho terracota', tipo: 'boho', vestido: 0xb9583c, falda: 0xb9583c, filo: 0x8a3c2c, zapato: 0x9c6440, calzado: 'ballerina', una: 0xc04a3c }
    ],
    ciudades: [
      { id: 'lima', n: 'Lima', lugar: 'San Isidro', carro: 'limusina' },
      { id: 'arequipa', n: 'Arequipa', lugar: 'Centro histórico', carro: 'calesa' }
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
