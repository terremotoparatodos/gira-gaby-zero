// Récords compartidos: una sola tabla para todos los teléfonos (el servidor está en servidor/). Cada puntaje se guarda primero acá
// y después se manda; sin conexión queda esperando. Repetir un envío no lo duplica: cada puntaje lleva su propia clave.
(function () {
  const POR_ENVIO = 50, ESPERA = 10000, CADA = 15000;
  let s = { servidor: null, telefono: '', olvidar: [], v: 0, tablas: {} }, o = null, yendo = null, otra = false, sinNombre = null, falla = false;

  const clave = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  const guardarme = () => Almacen.anotar('nube', s).catch(e => console.warn('No se guardó la tabla:', e)), aplicar = () => Records.compartir(s.tablas, s.servidor?.casa);
  const pendientes = () => Records.pendientes(o.canciones()).filter(p => p.x.id !== sinNombre), firma = () => [!!s.servidor, falla, s.v, pendientes().length].join();

  // op: { canciones(), guardar(...canciones), alCambiar(), mirando() }. Lo último que se vio queda guardado: sin conexión se muestra igual.
  async function abrir(op) {
    o = op; const g = await Almacen.leer('nube'); s = { ...s, ...g, telefono: g?.telefono || clave() }; aplicar();
    if (!g) { const l = o.canciones().filter(c => Object.keys({ ...c.records, ...c.tablas }).length); for (const c of l) Records.adoptar(c, true); await Promise.resolve(o.guardar(...l)).catch(console.warn); await guardarme(); }   // primera vez en este teléfono
    addEventListener('online', sincronizar); document.addEventListener('visibilitychange', () => { if (!document.hidden && o.mirando() !== null) sincronizar(); }); setInterval(() => { if (!document.hidden && o.mirando()) sincronizar(); }, CADA);
    sincronizar();
  }
  // servidor: { url, llave, casa } viene cifrado con la lista de canciones. Si no viene, los récords quedan en el teléfono.
  async function conectar(servidor) { const antes = firma(); if (JSON.stringify(servidor || null) !== JSON.stringify(s.servidor)) { s.servidor = servidor || null; aplicar(); await guardarme(); } await sincronizar(); if (firma() !== antes) o.alCambiar(); }

  // Manda lo que falta y trae la tabla si cambió. Nunca tira error: si no se puede, se vuelve a probar más tarde.
  function sincronizar() {
    if (!s.servidor) return Promise.resolve(false); if (yendo) { otra = true; return yendo; }
    return yendo = (async () => {
      const antes = firma(); try { do { otra = false; await vuelta(); } while (otra || pendientes().length); falla = false; } catch (e) { falla = true; console.info('Récords compartidos:', e.message); }
      yendo = null; if (firma() !== antes) o.alCambiar(); return !falla;
    })();
  }
  async function vuelta() {
    const van = pendientes().slice(0, POR_ENVIO), nombres = van.map(p => p.x.nombre), viejos = s.olvidar, corte = new AbortController(), reloj = setTimeout(() => corte.abort(), ESPERA); let r;
    try {   // sin tipo de contenido: así el navegador no pregunta permiso antes de cada envío
      const q = await fetch(s.servidor.url, { method: 'POST', signal: corte.signal, body: JSON.stringify({ llave: s.servidor.llave, v: s.v, telefono: s.telefono, olvidar: viejos, puntajes: van.map(({ c, clave, x }) => ({ id: x.id, cancion: c.id, nivel: clave, nombre: x.nombre, puntos: x.puntos, precision: x.precision, racha: x.racha, estrellas: x.estrellas, fecha: x.fecha || 0 })) }) });
      if (!q.ok) throw new Error('respuesta ' + q.status); r = await q.json(); if (!(r?.v > 0)) throw new Error('respuesta que no es de la tabla');
    } finally { clearTimeout(reloj); }
    if (r.tablas) { s.v = r.v; s.tablas = r.tablas; aplicar(); } s.olvidar = s.olvidar.filter(t => !viejos.includes(t)); van.forEach((p, i) => { p.x.enviado = nombres[i]; });
    if (r.tablas || viejos.length) await guardarme(); if (van.length) await o.guardar(...new Set(van.map(p => p.c))).catch(e => console.warn('No se anotó el envío:', e));
  }
  // Mientras se está por escribir el nombre, ese puntaje no se manda. Si cierran ahí, sale como anónimo la próxima vez.
  const retener = x => { sinNombre = x?.id ?? null; };
  // Al empezar de cero también se saca de la tabla lo que mandó este teléfono. Lo de los demás queda.
  async function olvidarme() {
    const mios = new Set(o.canciones().flatMap(c => Object.values(c.tablas || {}).flat().map(x => x.id))); for (const c of Object.values(s.tablas)) for (const k of Object.keys(c)) c[k] = c[k].filter(f => !mios.has(f[0]));
    s.olvidar = [...s.olvidar, s.telefono].slice(-20); s.telefono = clave(); sinNombre = null; aplicar(); await guardarme();
  }
  const estado = (c, clave) => !s.servidor || !Records.compartible(c, clave) ? 'Récords de este teléfono' : !falla ? 'Récords compartidos' : pendientes().length ? 'Se manda cuando haya señal' : 'Sin conexión: última tabla';
  globalThis.Nube = { abrir, conectar, sincronizar, retener, olvidarme, estado };
})();
