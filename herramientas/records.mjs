// Mirar y limpiar la tabla compartida de verdad. Las llaves salen de privado/servidor.json.
//   node herramientas/records.mjs                lista todos los puntajes, del más nuevo al más viejo
//   node herramientas/records.mjs borrar <id>…   borra esos puntajes de la tabla de todos
import { readFileSync } from 'node:fs';
const { url, llave, admin } = JSON.parse(readFileSync(new URL('../privado/servidor.json', import.meta.url), 'utf8')), [que, ...ids] = process.argv.slice(2);
if (que && (que !== 'borrar' || !ids.length || ids.includes('todo'))) { console.log('Uso: node herramientas/records.mjs [borrar <id>…]'); process.exit(1); }
const r = await fetch(url, { method: 'POST', body: JSON.stringify({ llave, admin, borrar: ids }) }), x = await r.json(); if (!r.ok) throw new Error(`${r.status} ${x.error}`);
for (const f of x.filas) console.log(f.id, new Date(f.fecha).toLocaleString('es-AR').padEnd(24), String(f.puntos).padStart(7), f.nombre.padEnd(11), f.nivel.padEnd(8), f.cancion, '· teléfono', f.telefono); console.log(x.filas.length, 'puntajes');
