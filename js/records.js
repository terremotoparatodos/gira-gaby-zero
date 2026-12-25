// Tablas de récords: diez puestos por tema y por nivel. Se juntan los puntajes de todos los teléfonos, que trae js/nube.js, con
// los de este que todavía no se mandaron, que están en cada canción (c.tablas). Sin DOM: se prueba con Node.
(function () {
  const PUESTOS = 10, LARGO = 10, ANONIMO = 'ANÓNIMO', SIN_NOTAS = { facil: 12000, normal: 24000, dificil: 40000 };
  // Nombres de fábrica, para que siempre haya a quién ganarle: sus bandas y lugares donde tocó.
  const CASA = ['KILLERTRIP', 'COVERHEADS', 'ZERO', 'GASOLINA', 'SATÉLITE68', 'ROLL', 'OBRAS', 'EL ROXY', 'GEBA', 'RÍO CUARTO'];
  const orden = (a, b) => b.puntos - a.puntos || !!a.casa - !!b.casa || (a.fecha || 0) - (b.fecha || 0) || (a.id > b.id) - (a.id < b.id);
  const NIVELES = Object.keys(SIN_NOTAS), nueva = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  let nube = {}, techos = {};                                   // lo que mandó el servidor: puntajes y primer puesto de fábrica de cada tema
  const compartible = (c, clave) => NIVELES.includes(clave) && /^(demo|web-\w{1,80})$/.test(c.id);
  const falta = x => x.enviado !== x.nombre;                    // todavía no se mandó, o se mandó con otro nombre
  // De lo ya mandado se guardan los diez mejores, para ofrecer esos nombres la próxima vez.
  function podar(l) { const s = [...l].sort(orden); return [...s.filter(falta).slice(0, PUESTOS), ...s.filter(x => !falta(x)).slice(0, PUESTOS)]; }

  // Lo que daría el tema tocado perfecto, sin usar el solo.
  const maximo = notas => notas.reduce((s, n, i) => s + (100 + (n.d || 0) * 100) * Math.min(4, 1 + Math.floor((i + 1) / 10)), 0);
  const escalera = techo => CASA.map((_, i) => Math.max(50, Math.round(techo * ((9 - i) / 9) ** 1.6 / 50) * 50));
  function casa(c, clave) {
    const notas = clave === 'propia' ? c.grabada : c.notas?.niveles?.[clave], puntos = escalera(techos[c.id]?.[NIVELES.indexOf(clave)] || (notas?.length ? maximo(notas) * 0.25 : SIN_NOTAS[clave] || 12000));
    const suya = CASA.find(n => Catalogo.plano(n).replace(/ /g, '') === Catalogo.plano(c.banda || '').replace(/ /g, '')), giro = [...(c.id + clave)].reduce((s, l) => s + l.charCodeAt(0), 0) % 10, resto = [...CASA.slice(giro), ...CASA.slice(0, giro)].filter(n => n !== suya);
    return (suya ? [suya, ...resto] : resto).map((nombre, i) => ({ nombre, puntos: puntos[i], casa: true }));
  }
  // Los puestos ganados de verdad: los de la tabla de todos y los de acá que faltan mandar.
  function propios(c, clave) { const mios = (c.tablas?.[clave] || []).filter(falta), ya = new Set(mios.map(x => x.id)); return [...mios, ...(nube[c.id]?.[clave] || []).filter(x => !ya.has(x.id))]; }
  // Cada puntaje de verdad saca a uno de fábrica: los primeros diez entran siempre.
  const completar = (mios, fabrica) => { const m = mios.sort(orden).slice(0, PUESTOS); return [...m, ...fabrica.slice(0, PUESTOS - m.length)].sort(orden); };
  const tabla = (c, clave) => completar(propios(c, clave), casa(c, clave));
  // Puesto que le tocaría a ese puntaje, o 0 si no entra.
  function puesto(c, clave, puntos) { if (!(puntos > 0)) return 0; const m = propios(c, clave); if (m.length >= PUESTOS && m.sort(orden)[PUESTOS - 1].puntos >= puntos) return 0; return completar([...m, { puntos, fecha: Infinity, este: true }], casa(c, clave)).findIndex(x => x.este) + 1; }
  // Lo guarda y devuelve el renglón, para poder ponerle el nombre después.
  function anotar(c, clave, dato) { if (!puesto(c, clave, dato.puntos)) return null; const x = { id: nueva(), nombre: ANONIMO, ...dato }; c.tablas = { ...c.tablas, [clave]: podar([...(c.tablas?.[clave] || []), x]) }; return x; }
  const quitar = (c, clave, x) => { c.tablas = { ...c.tablas, [clave]: (c.tablas?.[clave] || []).filter(y => y !== x) }; };
  const lugar = (c, clave, x) => tabla(c, clave).findIndex(y => y.id && y.id === x.id) + 1;
  const primero = (c, clave) => tabla(c, clave)[0].puntos;

  function todos(canciones) { return canciones.flatMap(c => [...new Set([...Object.keys(c.tablas || {}), ...Object.keys(nube[c.id] || {})])].flatMap(k => propios(c, k).map(x => ({ ...x, titulo: c.titulo, clave: k })))); }
  const general = canciones => completar(todos(canciones), escalera(20000).map((puntos, i) => ({ nombre: CASA[i], puntos, casa: true, titulo: '' })));
  const recientes = (canciones, n = 3) => [...new Set(canciones.flatMap(c => Object.values(c.tablas || {}).flat()).filter(x => x.fecha && x.nombre !== ANONIMO).sort((a, b) => b.fecha - a.fecha).map(x => x.nombre))].slice(0, n);

  const plana = l => Letra.IGUALES[l] || l, sirve = l => { const k = plana(l.toUpperCase()); return Letra.tiene(k) && !/[█©…«»|_#*=%"´\u00a0]/.test(k); };
  const limpiar = s => [...String(s || '').toUpperCase()].filter(sirve).map(plana).join('').replace(/ {2,}/g, ' ').slice(0, LARGO).trim();
  // Junta las tablas de dos copias de la misma canción (al traer un archivo de otro teléfono).
  function unir(a = {}, b = {}) { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const visto = new Set(); o[k] = podar([...(a[k] || []), ...(b[k] || [])].filter(x => { const h = x.id || `${x.fecha}|${x.puntos}|${x.nombre}`; return visto.has(h) ? false : visto.add(h); })); } return o; }

  // ---------- Tabla de todos ----------
  // tablas: { canción: { nivel: [[id, nombre, puntos, precisión, racha, estrellas, fecha]…] } }. fabrica: { canción: [fácil, normal, difícil] }.
  function compartir(tablas, fabrica) {
    techos = fabrica || {}; nube = {}; for (const [c, n] of Object.entries(tablas || {})) { nube[c] = {}; for (const [k, l] of Object.entries(n)) nube[c][k] = l.map(([id, nombre, puntos, precision, racha, estrellas, fecha]) => ({ id, nombre: limpiar(nombre) || ANONIMO, puntos, precision, racha, estrellas, fecha })); }
  }
  const pendientes = canciones => canciones.flatMap(c => NIVELES.filter(k => compartible(c, k)).flatMap(clave => (c.tablas?.[clave] || []).filter(falta).map(x => ({ c, clave, x }))));
  // Puntajes que vienen de otro teléfono o de una versión anterior: cada renglón recibe su clave y queda para mandar.
  // En las versiones viejas los récords no tenían nombre (c.records): pasan a la tabla como anónimos.
  function adoptar(c, vieja) {
    if (vieja) for (const [k, r] of Object.entries(c.records || {})) { const t = c.tablas?.[k] || []; if (r?.puntos > Math.max(0, ...t.map(x => x.puntos))) c.tablas = { ...c.tablas, [k]: [...t, { nombre: ANONIMO, ...r }] }; }
    for (const [k, t] of Object.entries(c.tablas || {})) c.tablas[k] = podar(t.map(({ enviado, ...x }) => ({ ...x, id: x.id || nueva() })));
  }
  globalThis.Records = { PUESTOS, LARGO, ANONIMO, maximo, tabla, puesto, lugar, anotar, quitar, primero, general, recientes, limpiar, sirve, unir, compartir, compartible, pendientes, adoptar };
})();
