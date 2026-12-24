// node pruebas/reglas.mjs — reglas del juego, reconocimiento de temas, etiquetas y archivo para llevar.
import assert from 'node:assert/strict';
import '../js/motor.js'; import '../js/catalogo.js'; import '../js/almacen.js';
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
