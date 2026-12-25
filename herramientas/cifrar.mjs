// node herramientas/cifrar.mjs: cifra las canciones y fotos de privado/ y las deja en musica/.
// En el repositorio público solo queda lo cifrado: se abre con el código de privado/codigo.txt, que viaja en el link.
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes, webcrypto as wc } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import '../js/letra.js'; import '../js/catalogo.js'; import '../js/analisis.js'; import '../js/records.js';
const P = 'privado/', S = 'musica/', LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789', VUELTAS = 250000; mkdirSync(S, { recursive: true });
if (!existsSync(P + 'codigo.txt')) { let c = ''; while (c.length < 16) { const b = randomBytes(1)[0]; if (b < 248) c += LETRAS[b % 31]; } writeFileSync(P + 'codigo.txt', c.match(/.{4}/g).join('-')); }
const codigo = readFileSync(P + 'codigo.txt', 'utf8').replace(/[^a-z0-9]/g, ''); if (!existsSync(S + 'sal.bin')) writeFileSync(S + 'sal.bin', randomBytes(16));
const base = await wc.subtle.importKey('raw', new TextEncoder().encode(codigo), 'PBKDF2', false, ['deriveKey']);
const clave = await wc.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: readFileSync(S + 'sal.bin'), iterations: VUELTAS }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const cifrar = async (nombre, datos) => { const iv = randomBytes(12), c = await wc.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(nombre) }, clave, datos); writeFileSync(S + nombre, Buffer.concat([iv, Buffer.from(c)])); };
const hechos = existsSync(P + 'hechos.json') ? JSON.parse(readFileSync(P + 'hechos.json')) : {}, usados = new Set(['sal.bin', 'indice.bin']);
async function sumar(ruta) { // si el archivo no cambió, se conserva el que ya estaba publicado
  const d = readFileSync(ruta), h = createHash('sha256').update(d).digest('hex'); if (!hechos[h] || !existsSync(S + hechos[h])) { hechos[h] = randomBytes(8).toString('hex') + '.bin'; await cifrar(hechos[h], d); } usados.add(hechos[h]); return { archivo: hechos[h], bytes: d.length };
}
// El puntaje de fábrica más alto de cada tema y nivel sale de sus notas. Va en el índice para que sea el mismo en todos los teléfonos.
async function aVencer(x) {
  if (x.casa) return x.casa; const o = spawnSync('ffmpeg', ['-v', 'error', '-i', P + 'canciones/' + x.mp3, '-ac', '1', '-ar', '22050', '-f', 'f32le', '-'], { maxBuffer: 1e9 }).stdout, r = await Analisis.analizar(new Float32Array(o.buffer.slice(o.byteOffset, o.byteOffset + o.length)), 22050);
  return x.casa = ['facil', 'normal', 'dificil'].map(k => Math.round(Records.maximo(r.niveles[k]) / 200) * 50);
}
const lista = JSON.parse(readFileSync(P + 'canciones.json', 'utf8')), casa = { demo: [6550, 6550, 14500] };
const canciones = []; for (const { mp3, titulo, banda = 'Killertrip', disco, lufs } of lista) canciones.push({ id: 'web-' + mp3.replace(/\W/g, ''), orden: canciones.length, titulo, banda, disco, volumen: +Math.min(1, 10 ** ((-14 - lufs) / 20)).toFixed(3), remoto: { ...await sumar(P + 'canciones/' + mp3), tipo: 'audio/mpeg' } });
for (const [i, x] of lista.entries()) casa[canciones[i].id] = await aVencer(x); writeFileSync(P + 'canciones.json', `[\n${lista.map(x => ' ' + JSON.stringify(x)).join(',\n')}\n]\n`);
// La tabla compartida: dirección y llave salen de privado/servidor.json. Sin ese archivo, los récords quedan en cada teléfono.
const servidor = existsSync(P + 'servidor.json') ? JSON.parse(readFileSync(P + 'servidor.json', 'utf8')) : {}, records = servidor.url ? { url: servidor.url, llave: servidor.llave, casa } : undefined;
const fotos = {}; for (const f of readdirSync(P + 'listas')) fotos[f.replace(/\.\w+$/, '')] = await sumar(P + 'listas/' + f);
await cifrar('indice.bin', new TextEncoder().encode(JSON.stringify({ canciones, fotos, records }))); writeFileSync(P + 'hechos.json', JSON.stringify(hechos)); for (const f of readdirSync(S)) if (!usados.has(f)) rmSync(S + f);
console.log(records ? 'con' : 'sin', 'tabla compartida;', canciones.length, 'canciones,', Object.keys(fotos).length, 'fotos,', (canciones.reduce((s, c) => s + c.remoto.bytes, 0) / 1048576).toFixed(0), 'MB');
