// Tablas de récords: diez puestos por tema y por nivel, guardados dentro de cada canción (c.tablas). Sin DOM: se prueba con Node.
(function () {
  const PUESTOS = 10, LARGO = 10, ANONIMO = 'ANÓNIMO', SIN_NOTAS = { facil: 12000, normal: 24000, dificil: 40000 };
  // Nombres de fábrica, para que siempre haya a quién ganarle: sus bandas y lugares donde tocó.
  const CASA = ['KILLERTRIP', 'COVERHEADS', 'ZERO', 'GASOLINA', 'SATÉLITE68', 'ROLL', 'OBRAS', 'EL ROXY', 'GEBA', 'RÍO CUARTO'];
  const orden = (a, b) => b.puntos - a.puntos || !!a.casa - !!b.casa || (a.fecha || 0) - (b.fecha || 0);

  // Lo que daría el tema tocado perfecto, sin usar el solo.
  const maximo = notas => notas.reduce((s, n, i) => s + (100 + (n.d || 0) * 100) * Math.min(4, 1 + Math.floor((i + 1) / 10)), 0);
  const escalera = techo => CASA.map((_, i) => Math.max(50, Math.round(techo * ((9 - i) / 9) ** 1.6 / 50) * 50));
  function casa(c, clave) {
    const notas = clave === 'propia' ? c.grabada : c.notas?.niveles?.[clave], puntos = escalera(notas?.length ? maximo(notas) * 0.25 : SIN_NOTAS[clave] || 12000);
    const suya = CASA.find(n => Catalogo.plano(n).replace(/ /g, '') === Catalogo.plano(c.banda || '').replace(/ /g, '')), giro = [...(c.id + clave)].reduce((s, l) => s + l.charCodeAt(0), 0) % 10, resto = [...CASA.slice(giro), ...CASA.slice(0, giro)].filter(n => n !== suya);
    return (suya ? [suya, ...resto] : resto).map((nombre, i) => ({ nombre, puntos: puntos[i], casa: true }));
  }
  // Los puestos ganados de verdad. Un récord de antes de que hubiera nombres entra como anónimo.
  function propios(c, clave) { const t = c.tablas?.[clave] || [], v = c.records?.[clave]?.puntos || 0; return v > Math.max(0, ...t.map(x => x.puntos)) ? [{ nombre: ANONIMO, puntos: v }, ...t] : [...t]; }
  // Cada puntaje de verdad saca a uno de fábrica: los primeros diez entran siempre.
  const completar = (mios, fabrica) => { const m = mios.sort(orden).slice(0, PUESTOS); return [...m, ...fabrica.slice(0, PUESTOS - m.length)].sort(orden); };
  const tabla = (c, clave) => completar(propios(c, clave), casa(c, clave));
  // Puesto que le tocaría a ese puntaje, o 0 si no entra.
  function puesto(c, clave, puntos) { if (!(puntos > 0)) return 0; const m = propios(c, clave); if (m.length >= PUESTOS && m.sort(orden)[PUESTOS - 1].puntos >= puntos) return 0; return completar([...m, { puntos, fecha: Infinity, este: true }], casa(c, clave)).findIndex(x => x.este) + 1; }
  // Lo guarda y devuelve el renglón, para poder ponerle el nombre después.
  function anotar(c, clave, dato) { if (!puesto(c, clave, dato.puntos)) return null; const x = { nombre: ANONIMO, ...dato }; c.tablas = { ...c.tablas, [clave]: [...(c.tablas?.[clave] || []), x].sort(orden).slice(0, PUESTOS) }; return x; }
  const primero = (c, clave) => tabla(c, clave)[0].puntos;

  function todos(canciones) { return canciones.flatMap(c => [...new Set([...Object.keys(c.tablas || {}), ...Object.keys(c.records || {})])].flatMap(k => propios(c, k).map(x => ({ ...x, titulo: c.titulo, clave: k })))); }
  const general = canciones => completar(todos(canciones), escalera(20000).map((puntos, i) => ({ nombre: CASA[i], puntos, casa: true, titulo: '' })));
  const recientes = (canciones, n = 3) => [...new Set(todos(canciones).filter(x => x.fecha && x.nombre !== ANONIMO).sort((a, b) => b.fecha - a.fecha).map(x => x.nombre))].slice(0, n);

  const sirve = l => Letra.tiene(l) && !/[█©…«»|_#*=%"´\u00a0]/.test(l);
  const limpiar = s => [...String(s || '').toUpperCase()].filter(sirve).join('').replace(/ {2,}/g, ' ').slice(0, LARGO).trim();
  // Junta las tablas de dos copias de la misma canción (al traer un archivo de otro teléfono).
  function unir(a = {}, b = {}) { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const visto = new Set(); o[k] = [...(a[k] || []), ...(b[k] || [])].filter(x => { const h = `${x.fecha}|${x.puntos}|${x.nombre}`; return visto.has(h) ? false : visto.add(h); }).sort(orden).slice(0, PUESTOS); } return o; }
  globalThis.Records = { PUESTOS, LARGO, ANONIMO, maximo, tabla, puesto, anotar, primero, general, recientes, limpiar, sirve, unir };
})();
