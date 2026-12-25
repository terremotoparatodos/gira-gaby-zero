// Prueba de la tabla compartida contra el servidor local (puerto 8790): node pruebas/servidor.mjs
// Usa las llaves de privado/servidor.json y vacía la tabla local al empezar y al terminar. Nunca apuntarla al servidor de verdad.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import '../js/letra.js'; import '../js/catalogo.js'; import '../js/records.js';
const URL_ = 'http://127.0.0.1:8790/', S = JSON.parse(readFileSync(new URL('../privado/servidor.json', import.meta.url), 'utf8')), PAGINA = 'https://terremotoparatodos.github.io';
const pedir = async (x, { origen = PAGINA, metodo = 'POST', crudo } = {}) => { const r = await fetch(URL_, { method: metodo, headers: origen ? { Origin: origen } : {}, body: metodo === 'POST' ? crudo ?? JSON.stringify(x) : undefined }), t = await r.text(); return { estado: r.status, cab: r.headers, x: t ? JSON.parse(t) : null }; };
const con = (x, o) => pedir({ llave: S.llave, ...x }, o), admin = x => con({ admin: S.admin, ...x }), telefono = () => randomUUID();
const p = (puntos, o = {}) => ({ id: randomUUID(), cancion: 'web-tema', nivel: 'facil', nombre: 'GABY', puntos, precision: .9, racha: 40, estrellas: 4, fecha: Date.now() - 1000, ...o });
const lista = (r, c = 'web-tema', n = 'facil') => (r.x.tablas[c]?.[n] || []).map(f => [f[1], f[2]]);
let bien = 0; const ok = t => { bien++; console.log('OK  ', t); };

await admin({ borrar: 'todo' });
{ // quién puede entrar
  const buenos = { v: 0 }; assert.equal((await pedir(buenos)).estado, 403); assert.equal((await pedir({ ...buenos, llave: 'x' })).estado, 403); assert.equal((await pedir({ ...buenos, llave: { a: 1 } })).estado, 403); assert.equal((await con(buenos, { origen: 'https://otra.pagina.com' })).estado, 403); assert.equal((await con(buenos, { origen: 'null' })).estado, 403); assert.equal((await con(buenos, { metodo: 'GET' })).estado, 405);
  const r = await con(buenos); assert.equal(r.estado, 200); assert.equal(r.cab.get('access-control-allow-origin'), PAGINA); assert.equal((await con(buenos, { origen: 'http://localhost:5400' })).estado, 200); assert.equal((await con(buenos, { metodo: 'OPTIONS' })).estado, 204);
  assert.equal((await pedir(null, { crudo: '{mal' })).estado, 400); assert.equal((await pedir(null, { crudo: 'null' })).estado, 403); assert.equal((await pedir(null, { crudo: 'x'.repeat(40000) })).estado, 413); assert.equal((await con({ admin: 'x' })).estado, 403); assert.equal((await con({ admin: S.llave, borrar: 'todo' })).estado, 403); ok('sin la llave no entra nadie, y desde otra página tampoco');
}
const A = telefono(), B = telefono();
{ // mandar, repetir, cambiar el nombre
  const uno = p(5000, { nombre: 'ANÓNIMO' }); let r = await con({ v: 0, telefono: A, puntajes: [uno] }); assert.deepEqual(lista(r), [['ANÓNIMO', 5000]]); const v = r.x.v;
  r = await con({ v, telefono: A, puntajes: [uno] }); assert.deepEqual(r.x, { v }); ok('mandar dos veces lo mismo no lo repite ni cambia la versión');
  r = await con({ v, telefono: A, puntajes: [{ ...uno, nombre: 'PAPÁ', puntos: 9 }] }); assert.deepEqual(lista(r), [['PAPÁ', 5000]]); assert.ok(r.x.v > v); r = await con({ v: 0, telefono: B, puntajes: [{ ...uno, nombre: 'OTRO' }] }); assert.deepEqual(lista(r), [['PAPÁ', 5000]]); ok('el nombre lo cambia solo el mismo teléfono, y los puntos nadie');
  r = await con({ v: r.x.v }); assert.equal(r.x.tablas, undefined); r = await con({ v: 'cualquiera' }); assert.ok(r.x.tablas); assert.ok(!JSON.stringify(r.x).includes(A)); ok('si ya la tiene, contesta corto; la clave del teléfono no se muestra');
}
{ // orden, empates y límite
  const t0 = Date.now() - 1e6; await con({ telefono: B, puntajes: [p(7000, { nombre: 'TARDE', fecha: t0 + 5 }), p(7000, { nombre: 'ANTES', fecha: t0 })] }); let r = await con({ v: 0 }); assert.deepEqual(lista(r).map(x => x[0]), ['ANTES', 'TARDE', 'PAPÁ']);
  await con({ telefono: B, puntajes: Array.from({ length: 50 }, (_, i) => p(100 + i, { nombre: 'N' + i })) }); r = await con({ v: 0 }); assert.equal(lista(r).length, 10); assert.equal(lista(r)[3][1], 149); const g = (await admin({})).x.filas.filter(f => f.cancion === 'web-tema'); assert.equal(g.length, 40); assert.equal(Math.min(...g.map(f => f.puntos)), 113); ok('ordena, desempata por fecha, muestra diez y guarda cuarenta');
}
{ // lo que no va
  const antes = (await admin({})).x.filas.length, malos = [p(0), p(-5), p(4e6), p(NaN), p(10, { id: 'corto' }), p(10, { id: "x'; DROP TABLE puntajes;--" }), p(10, { cancion: 'otra' }), p(10, { cancion: 'web-con espacio' }), p(10, { nivel: 'propia' }), p(10, { nivel: '__proto__' }), null, 5, 'x']; const r = await con({ telefono: A, puntajes: malos }); assert.equal(r.estado, 200); assert.equal((await admin({})).x.filas.length, antes);
  assert.equal((await con({ puntajes: [p(10)] })).estado, 400); assert.equal((await con({ telefono: 'corta', puntajes: [p(10)] })).estado, 400); assert.equal((await con({ telefono: A, puntajes: Array.from({ length: 61 }, () => p(10)) })).estado, 400); assert.equal((await con({ telefono: A, puntajes: 'x', olvidar: 5 })).estado, 200); ok('lo inválido no se guarda');
  const n = async nombre => { const c = 'web-n' + Math.random().toString(36).slice(2, 9); return lista(await con({ v: 0, telefono: A, puntajes: [p(10, { cancion: c, nombre })] }), c)[0][0]; };
  assert.equal(await n('<b>hola</b>'), 'BHOLA/B'); assert.equal(await n('  año   nuevo largo '), 'AÑO NUEVO'); assert.equal(await n('🤘🤘'), 'ANÓNIMO'); assert.equal(await n(null), 'ANÓNIMO'); assert.equal(await n({ a: 1 }), 'ANÓNIMO'); assert.equal(await n('jose\u0301'), 'JOSÉ');
  const letras = [...new Set(Array.from({ length: 0xfff0 }, (_, i) => String.fromCharCode(i + 32)).filter(l => l !== ' ' && Records.sirve(l)).map(Records.limpiar))]; assert.ok(letras.length > 50); for (let i = 0; i < letras.length; i += 10) { const t = letras.slice(i, i + 10).join(''), q = Records.limpiar(t); assert.equal(await n(q), q); } ok(`las ${letras.length} letras que acepta el juego se guardan iguales`);
}
await new Promise(r => setTimeout(r, 61000 - Date.now() % 60000)); // el límite es por minuto
{ // borrar lo propio
  await admin({ borrar: 'todo' }); const a = p(100, { nombre: 'A' }), b = p(200, { nombre: 'B' }); await con({ telefono: A, puntajes: [a] }); let r = await con({ v: 0, telefono: B, puntajes: [b] }); assert.equal(lista(r).length, 2); const v = r.x.v;
  r = await con({ v, olvidar: [A] }); assert.deepEqual(lista(r), [['B', 200]]); r = await con({ v: r.x.v, olvidar: [A, 'x', 7] }); assert.equal(r.x.tablas, undefined); ok('cada teléfono borra solo lo suyo');
  r = await admin({ borrar: [b.id] }); assert.equal(r.x.filas.length, 0); assert.ok(r.x.v > v); ok('se puede borrar a mano con la otra llave');
}
{ // muchos a la vez
  const T = Array.from({ length: 40 }, telefono), r = await Promise.all(T.map((t, i) => con({ v: 0, telefono: t, puntajes: [p(1000 + i, { nombre: 'T' + i })] }))); assert.ok(r.every(x => x.estado === 200)); const f = (await admin({})).x.filas; assert.equal(f.length, 40); assert.equal(new Set(f.map(x => x.nombre)).size, 40); assert.equal(lista(await con({ v: 0 }))[0][1], 1039); ok('cuarenta teléfonos a la vez, no se pierde ninguno');
  let frenado = 0; for (let i = 0; i < 6; i++) if ((await con({ telefono: A, puntajes: Array.from({ length: 60 }, () => p(10)) })).estado === 429) frenado++; assert.ok(frenado > 0); assert.equal((await con({ v: 0 })).estado, 200); ok('si mandan demasiado por minuto, frena; leer sigue andando');
}
await admin({ borrar: 'todo' }); console.log(bien, 'bien');
