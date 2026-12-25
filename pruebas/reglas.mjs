// node pruebas/reglas.mjs — reglas del juego, tabla de récords, letra, reconocimiento de temas, etiquetas y archivo para llevar.
import assert from 'node:assert/strict'; import { existsSync, readFileSync, readdirSync } from 'node:fs';
import '../js/motor.js'; import '../js/catalogo.js'; import '../js/almacen.js'; import '../js/letra.js'; import '../js/records.js';
const { Partida } = Motor, nivel = { ventana: 0.1 };
{ const p = new Partida(Array.from({ length: 40 }, (_, i) => ({ t: i, c: i % 3, d: 0 })), nivel);
  for (let i = 0; i < 40; i++) { p.avanzar(i); assert.equal(p.tocar(i % 3, i + 0.03).tipo, 'perfecta'); if (i === 19) assert(p.puedeSolo); }
  p.avanzar(45); assert.equal(p.estrellas, 5); assert.equal(p.multiplicador, 4); assert.equal(p.perdidas, 0);
  assert.equal(p.puntos, 100 * (9 + 10 * 2 + 10 * 3 + 11 * 4)); assert(Math.abs(p.ajusteSugerido() - 0.03) < 1e-9); }
{ const p = new Partida([{ t: 1, c: 0, d: 0 }, { t: 2, c: 1, d: 0 }], nivel);
  assert.equal(p.tocar(1, 1).tipo, 'nada'); assert.equal(p.tocar(0, 0.85).tipo, 'nada'); assert.equal(p.tocar(0, 1.09).tipo, 'bien');
  assert.equal(p.tocar(0, 1.09).tipo, 'nada', 'no se cobra dos veces'); assert.equal(p.avanzar(3), 1); assert.equal(p.racha, 0); assert.equal(p.precision, 0.5); }
{ const larga = s => { const p = new Partida([{ t: 1, c: 0, d: 2 }], nivel); p.tocar(0, 1); for (let t = 1; t < s; t += 0.016) p.avanzar(t); p.soltar(0, s); p.avanzar(5); return Math.round(p.puntos); };
  assert.equal(larga(2), 200); assert.equal(larga(4), 300, 'no suma más allá del final'); }
{ const p = new Partida([], nivel); p.energia = 0.5; assert(p.activarSolo()); assert.equal(p.factor, 2); p.avanzar(0); p.avanzar(9); assert(!p.enSolo); assert.equal(p.estrellas, 0); }
// Récords
{ const c = { id: 'x', titulo: 'Tema', banda: 'ZERO', records: {}, notas: { niveles: { facil: Array.from({ length: 100 }, (_, i) => ({ t: i, c: 0, d: 0 })) } } }, de = () => Records.tabla(c, 'facil'), baja = t => t.every((x, i) => !i || t[i - 1].puntos >= x.puntos);
  assert.equal(de().length, 10); assert(de().every(x => x.casa) && baja(de())); assert.equal(de()[0].nombre, 'ZERO', 'la banda del tema arranca primera'); assert.equal(Records.puesto(c, 'facil', 0), 0);
  for (let i = 1; i <= 10; i++) { assert(Records.puesto(c, 'facil', i) > 0, 'los primeros diez entran siempre'); const x = Records.anotar(c, 'facil', { puntos: i, fecha: i }); assert.equal(x.nombre, Records.ANONIMO); x.nombre = 'N' + i; assert(de().some(y => y.nombre === 'N' + i), 'el nombre se puede poner después'); assert.equal(de().length, 10); assert(baja(de())); }
  assert(!de().some(x => x.casa)); assert.equal(Records.puesto(c, 'facil', 1), 0, 'empatar con el último no alcanza'); assert.equal(Records.anotar(c, 'facil', { puntos: 1, fecha: 11 }), null); assert.equal(Records.puesto(c, 'facil', 2), 10); assert.equal(Records.puesto(c, 'facil', 999), 1);
  assert(Records.tabla(c, 'normal').every(x => x.casa), 'cada nivel tiene su tabla'); assert.deepEqual(Records.recientes([c], 2), ['N10', 'N9']); assert.equal(Records.general([c]).length, 10);
  assert.equal(Records.unir(c.tablas, structuredClone(c.tablas)).facil.length, 10, 'unir dos copias no repite'); assert.equal(Records.unir({ facil: [{ puntos: 5, fecha: 1 }] }, { facil: [{ puntos: 9, fecha: 2 }], normal: [{ puntos: 1, fecha: 3 }] }).facil[0].puntos, 9); }
{ const v = { id: 'web-v', banda: 'Roll', records: { facil: { puntos: 5000, estrellas: 3 } }, tablas: { normal: [{ nombre: 'YO', puntos: 700, fecha: 5 }] } }; Records.adoptar(v, true); const t = Records.tabla(v, 'facil').filter(x => !x.casa); assert.deepEqual(t.map(x => [x.nombre, x.puntos]), [[Records.ANONIMO, 5000]], 'un récord de la versión anterior no se pierde');
  assert.equal(Records.pendientes([v]).length, 2, 'y queda para mandar'); assert(Records.pendientes([v]).every(p => /^[0-9a-f]{32}$/.test(p.x.id))); Records.adoptar(v, false); assert.equal(Records.pendientes([v]).length, 2); }
// La tabla de todos: se juntan los puntajes del servidor con los de este teléfono que faltan mandar.
{ const c = { id: 'web-t', banda: 'ZERO', records: {} }, fila = (id, nombre, puntos, fecha = 1) => [id, nombre, puntos, .9, 10, 4, fecha], mios = () => Records.tabla(c, 'facil').filter(x => !x.casa).map(x => x.nombre + x.puntos);
  Records.compartir({ 'web-t': { facil: [fila('a', 'ANA', 900), fila('b', 'BETO', 800)] } }, { 'web-t': [20000, 30000, 40000] }); assert.deepEqual(mios(), ['ANA900', 'BETO800']); assert.equal(Records.primero(c, 'facil'), 20000); assert.equal(Records.primero(c, 'dificil'), 40000);
  const x = Records.anotar(c, 'facil', { puntos: 850, fecha: 9 }); assert.equal(Records.lugar(c, 'facil', x) > 0, true); assert.deepEqual(mios(), ['ANA900', 'ANÓNIMO850', 'BETO800']); x.nombre = 'YO'; assert.equal(Records.pendientes([c]).length, 1);
  // Llegó al servidor pero todavía no se anotó acá: no aparece dos veces.
  Records.compartir({ 'web-t': { facil: [fila('a', 'ANA', 900), fila(x.id, 'YO', 850, 9), fila('b', 'BETO', 800)] } }, {}); assert.deepEqual(mios(), ['ANA900', 'YO850', 'BETO800']); x.enviado = 'YO'; assert.deepEqual(mios(), ['ANA900', 'YO850', 'BETO800']); assert.equal(Records.pendientes([c]).length, 0); assert.equal(Records.lugar(c, 'facil', x) > 0, true);
  // Si en el servidor se borró, acá tampoco se ve, pero el nombre se sigue ofreciendo.
  Records.compartir({}, {}); assert.deepEqual(mios(), []); assert.deepEqual(Records.recientes([c]), ['YO']); assert.equal(Records.lugar(c, 'facil', x), 0);
  // Con diez mejores de otros teléfonos no se entra, y no queda nada para mandar.
  Records.compartir({ 'web-t': { facil: Array.from({ length: 10 }, (_, i) => fila('z' + i, 'N' + i, 5000 + i)) } }, {}); assert.equal(Records.puesto(c, 'facil', 5000), 0); assert.equal(Records.anotar(c, 'facil', { puntos: 4000 }), null); assert.equal(Records.puesto(c, 'facil', 5001) > 0, true); assert.equal(Records.general([c])[0].puntos, 5009, 'diez puntajes de verdad sacan a todos los de fábrica');
  const y = Records.anotar(c, 'facil', { puntos: 6000 }); Records.quitar(c, 'facil', y); assert.equal(Records.pendientes([c]).length, 0);
  // Lo propio (notas grabadas o canciones del teléfono) no se comparte.
  const mia = { id: '3f1c-mia', banda: '', records: {}, tablas: {} }; Records.anotar(mia, 'facil', { puntos: 100 }); Records.anotar(c, 'propia', { puntos: 100 }); assert.equal(Records.pendientes([c, mia]).length, 0); assert.equal(Records.compartible(mia, 'facil'), false);
  // Los nombres que llegan de afuera se limpian igual que los de acá.
  Records.compartir({ 'web-t': { normal: [fila('q', '<img src=x onerror=1>', 5)] } }, {}); assert.equal(Records.tabla(c, 'normal').find(r => !r.casa).nombre, 'IMG SRCX O'); Records.compartir({}, {}); }
assert.equal(Records.limpiar('D’Angelo–“x”'), "D'ANGELO-X");
assert.equal(Records.limpiar('  papá   zero <b>2026'), 'PAPÁ ZERO'); assert.equal(Records.limpiar('Ñandú ★♥♪'), 'ÑANDÚ ★♥♪'); assert.equal(Records.limpiar('😀«»_´'), '');
// Todo lo que se muestra tiene dibujo en la letra de la máquina.
{ const falta = (t, de) => { const f = [...new Set(t)].filter(l => !/\s/.test(l) && !Letra.tiene(l)); assert.deepEqual(f, [], 'sin dibujo en ' + de); };
  falta(JSON.stringify([Catalogo.DISCOS.map(d => [d.disco, d.banda, d.temas]), Catalogo.GIRA.map(f => [f.titulo, f.texto, f.pie])]).replace(/[[\]{}\\]/g, ''), 'el catálogo'); falta(readFileSync('index.html', 'utf8').replace(/<script[^]*?<\/script>|<head[^]*?<\/head>|<[^>]+>/g, ''), 'la página');
  for (const f of readdirSync('js')) falta([...readFileSync('js/' + f, 'utf8').replace(/\/\/ .*/g, '')].filter(l => l > '\x7f' && !'…'.includes(l)).join(''), f);
  if (existsSync('privado/canciones.json')) falta(JSON.parse(readFileSync('privado/canciones.json', 'utf8')).map(c => [c.titulo, c.banda, c.disco].join('')).join(''), 'los títulos'); }
const r = (a, e) => { const x = Catalogo.reconocer(a, e); return [x.titulo, x.banda, x.disco].join('|'); };
assert.equal(r('KILLERTRIP - Ramiro - 03 - Pretexto (demo).mp3'), 'Pretexto (demo)|Killertrip|Demos');
assert.equal(r('KILLERTRIP - Marcelo - 04 - White dragon (demo).mp3'), 'White dragon (demo)|Killertrip|Demos');
assert.equal(r('Tu Luz - Pretexto.mp3'), 'Tu luz|Killertrip|Pretexto');
assert.equal(r('Pretexto - Pretexto.mp3'), 'Pretexto|Killertrip|Pretexto');
assert.equal(r('03 - Criminal Story.mp3'), 'Criminal Story|ZERO|Criminal Story');
assert.equal(r('09. Sunset Avenue.flac'), 'Sunset Avenue|ZERO|Criminal Story');
assert.equal(r('Sin Domar (Solo Gaby)- Rockodromo.mp3'), 'Sin Domar (Solo Gaby)- Rockodromo||');
assert.equal(r('Sin Domar (Solo Gaby) - Rockodromo.mp3'), 'Sin domar (solo)|Killertrip|Rockódromo');
assert.equal(r('AC_DC - 1974.mp3'), 'AC DC||');
assert.equal(r('track.mp3', { titulo: 'Billy the Kid', artista: 'Coverheads' }), 'Billy The Kid|Coverheads|1000 Vidas');
assert.equal(r('Otra - Cosa.mp3'), 'Cosa|Otra|');
{ const marco = (id, cod, bytes) => [...Buffer.from(id), 0, 0, 0, bytes.length + 1, 0, 0, cod, ...bytes];
  const cuerpo = [...marco('TIT2', 1, [0xff, 0xfe, ...Buffer.from('Rockódromo', 'utf16le')]), ...marco('TPE1', 0, [...Buffer.from('Señal', 'latin1')])];
  const e = await Almacen.etiquetas(new Blob([new Uint8Array([0x49, 0x44, 0x33, 3, 0, 0, 0, 0, 0, cuerpo.length, ...cuerpo])]));
  assert.deepEqual(e, { titulo: 'Rockódromo', artista: 'Señal' }); assert.deepEqual(await Almacen.etiquetas(new Blob(['RIFFxxxxWAVE'])), {}); }
{ const l = [{ id: 'a', titulo: 'Ñandú', archivo: new Blob(['hola'], { type: 'audio/mpeg' }) }, { id: 'demo', titulo: 'D', archivo: null }];
  const x = await Almacen.desempaquetar(await Almacen.empaquetar(l, { ajuste: 0.03, foto: new Blob(['jpg'], { type: 'image/jpeg' }) }));
  assert.equal(x.canciones[0].titulo, 'Ñandú'); assert.equal(await x.canciones[0].archivo.text(), 'hola'); assert.equal(x.canciones[1].archivo, null); assert.equal(await x.foto.text(), 'jpg'); assert.equal(x.ajustes.ajuste, 0.03);
  await assert.rejects(Almacen.desempaquetar(new Blob(['basura cualquiera']))); }
console.log('OK');
