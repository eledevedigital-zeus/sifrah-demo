/* Datos: envío OPCIONAL de la partida. Con CONFIG.api === '' (demo) no hace nada: nada sale del navegador.
   Con CONFIG.api = '/api' (u otra ruta) envía por POST JSON: al empezar la partida y luego eventos.
   Nunca bloquea ni rompe el juego: todo va en try/catch, con keepalive y reintentos. */
(function (G) {
  'use strict';
  const C = G.CONFIG;
  let id = '', cadena = Promise.resolve();
  const activo = () => typeof C.api === 'string' && C.api.trim() !== '';
  const hex = n => { try { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (_) { let s = ''; for (let i = 0; i < n * 2; i++) s += ((Math.random() * 16) | 0).toString(16); return s; } };
  const esp = ms => new Promise(r => setTimeout(r, ms));
  const base = () => C.api.trim().replace(/\/+$/, '');
  // un envío con hasta 4 intentos; resuelve siempre (jamás rechaza)
  async function post(ruta, cuerpo) {
    const txt = JSON.stringify(cuerpo);
    for (let i = 0; i < 4; i++) {
      try {
        const r = await fetch(base() + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: txt, keepalive: true, credentials: 'omit', cache: 'no-store' });
        if (r.ok || (r.status >= 400 && r.status < 500 && r.status !== 429)) return r.ok;   // los errores de validación no se reintentan
      } catch (_) { /* sin red: se reintenta */ }
      await esp(1200 * Math.pow(2, i));
    }
    return false;
  }
  function utm() { const o = {}; try { const q = new URLSearchParams(location.search); for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) { const v = q.get(k); if (v) o[k.slice(4)] = v.slice(0, 80); } } catch (_) { } return o; }
  const Datos = {
    get activo() { return activo(); },
    get id() { return id; },
    // al empezar: {nombre, correo, edad, ciudad, look}
    empieza(d) {
      id = hex(12); if (!activo()) return id;
      try { const cuerpo = { id, nombre: d.nombre, correo: d.correo, edad: d.edad, consentimiento: true, version: C.consentimiento.version, ciudad: d.ciudad, look: d.look, utm: utm() }; cadena = cadena.then(() => post('/partida', cuerpo)).catch(() => { }); } catch (_) { }
      return id;
    },
    // eventos: fin, intereses, clic, compartir
    evento(tipo, datos) {
      if (!activo() || !id) return; const p = id;
      try { const cuerpo = { partida: p, tipo, datos: datos || {} }; cadena = cadena.then(() => post('/evento', cuerpo)).catch(() => { }); } catch (_) { }
    }
  };
  G.Datos = Datos;
})(typeof window !== 'undefined' ? window : globalThis);
