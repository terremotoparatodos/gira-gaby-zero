// Tabla de récords compartida (Cloudflare Workers + un Durable Object con SQLite).
//
// Un solo objeto guarda los puntajes de todos los teléfonos, así nunca se pisan dos que llegan juntos. Se habla por POST con
// JSON. Hace falta una llave, que viaja cifrada junto con la lista de canciones: acá solo está su huella (SHA-256).
//   { llave, v, telefono, puntajes, olvidar }  →  { v, tablas }, o solo { v } si el teléfono ya tiene esa versión
//     v         versión de la tabla que ya tiene el teléfono
//     telefono  clave secreta de ese teléfono: con ella puede cambiar o borrar lo suyo, y nada más
//     puntajes  los nuevos; mandar dos veces el mismo id no lo repite
//     olvidar   claves de teléfonos que se borraron a sí mismos: se van sus puntajes
//   { llave, admin, borrar: [id…] | 'todo' }   →  para limpiar a mano; { llave, admin } lista todo
import { DurableObject } from 'cloudflare:workers';

const PUESTOS = 10, GUARDADOS = 40;                       // se muestran diez; el resto espera por si alguno se borra
const NIVELES = ['facil', 'normal', 'dificil'], MAX_PUNTOS = 3e6, MAX_CUERPO = 32 * 1024, MAX_PUNTAJES = 60, MAX_TABLAS = 600, POR_MINUTO = 200;
const ID = /^[a-z0-9-]{8,40}$/, CANCION = /^(demo|web-\w{1,80})$/, NO_VA = /[^A-ZÀ-ÖØ-Ý0-9 .,:;!¡?¿+\-/'()&·º°×★♥♪▶◀▲▼]/gu;

const entre = (x, a, b) => Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : a;
const nombreLimpio = n => (typeof n === 'string' ? n : '').slice(0, 60).normalize('NFC').toUpperCase().replace(NO_VA, '').replace(/ {2,}/g, ' ').slice(0, 10).trim() || 'ANÓNIMO';
const clave = x => typeof x === 'string' && ID.test(x);
const huella = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(t ?? ''))))].map(b => b.toString(16).padStart(2, '0')).join('');
function revisar(x, ahora) {
  if (!x || !clave(x.id) || !CANCION.test(x.cancion) || !NIVELES.includes(x.nivel) || !(x.puntos >= 1 && x.puntos <= MAX_PUNTOS)) return null;
  return [x.id, x.cancion, x.nivel, nombreLimpio(x.nombre), Math.round(x.puntos), entre(x.precision, 0, 1), Math.round(entre(x.racha, 0, 9999)), Math.round(entre(x.estrellas, 0, 5)), Math.round(entre(x.fecha, 0, ahora))];
}
function permitido(origen, env) {
  if (env.ORIGENES.split(',').includes(origen)) return true;
  try { return ['localhost', '127.0.0.1'].includes(new URL(origen).hostname); } catch { return false; }
}

export default {
  async fetch(pedido, env) {
    const origen = pedido.headers.get('Origin'), va = origen && permitido(origen, env);
    const cab = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', vary: 'Origin', ...(va ? { 'access-control-allow-origin': origen } : {}) }, decir = (estado, x) => new Response(JSON.stringify(x), { status: estado, headers: cab });
    if (pedido.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cab, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
    if (pedido.method !== 'POST') return decir(405, { error: 'metodo' }); if (origen && !va) return decir(403, { error: 'origen' });
    if (+pedido.headers.get('content-length') > MAX_CUERPO) return decir(413, { error: 'largo' }); const texto = await pedido.text(); if (texto.length > MAX_CUERPO) return decir(413, { error: 'largo' });
    let x; try { x = JSON.parse(texto); } catch { return decir(400, { error: 'json' }); }
    if (!x || typeof x !== 'object' || await huella(x.llave) !== env.LLAVE_SHA256) return decir(403, { error: 'llave' });
    const tabla = env.TABLA.get(env.TABLA.idFromName('gira'), { locationHint: 'sam' });
    if ('admin' in x) return await huella(x.admin) === env.ADMIN_SHA256 ? decir(200, await tabla.limpiar(x.borrar === 'todo' ? 'todo' : Array.isArray(x.borrar) ? x.borrar.filter(clave) : [])) : decir(403, { error: 'admin' });
    const lista = Array.isArray(x.puntajes) ? x.puntajes : [], olvidar = (Array.isArray(x.olvidar) ? x.olvidar : []).filter(clave).slice(0, 20), ahora = Date.now(), nuevos = lista.map(p => revisar(p, ahora)).filter(Boolean);
    if (lista.length > MAX_PUNTAJES || lista.length && !clave(x.telefono)) return decir(400, { error: 'pedido' });
    const r = await tabla.sincronizar(x.v, x.telefono, nuevos, olvidar); return r ? decir(200, r) : decir(429, { error: 'despacio' });
  },
};

export class Tabla extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.minuto = 0; this.cuenta = 0; this.lista = null;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS puntajes (id TEXT PRIMARY KEY, cancion TEXT NOT NULL, nivel TEXT NOT NULL, nombre TEXT NOT NULL, puntos INTEGER NOT NULL, precision REAL NOT NULL, racha INTEGER NOT NULL, estrellas INTEGER NOT NULL, fecha INTEGER NOT NULL, telefono TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS orden ON puntajes (cancion, nivel, puntos DESC, fecha, id); CREATE TABLE IF NOT EXISTS version (uno INTEGER PRIMARY KEY CHECK (uno = 1), v INTEGER NOT NULL)`);
    this.sql.exec('INSERT OR IGNORE INTO version VALUES (1, ?)', Date.now());
  }
  get version() { return this.sql.exec('SELECT v FROM version').one().v; }
  // Nunca repite un número, ni siquiera si se vacía todo: así cada teléfono se entera siempre.
  cambio() { this.sql.exec('UPDATE version SET v = MAX(v + 1, ?)', Date.now()); this.lista = null; }

  sincronizar(v, telefono, nuevos, olvidar) {
    if (nuevos.length || olvidar.length) {
      const m = Math.floor(Date.now() / 60000); if (m !== this.minuto) { this.minuto = m; this.cuenta = 0; } if ((this.cuenta += nuevos.length + olvidar.length) > POR_MINUTO) return null;
      this.ctx.storage.transactionSync(() => {
        let n = 0; const tocadas = new Map();
        for (const t of olvidar) n += this.sql.exec('DELETE FROM puntajes WHERE telefono = ?', t).rowsWritten;
        for (const p of nuevos) {
          if (this.sql.exec('SELECT COUNT(*) AS n FROM (SELECT DISTINCT cancion, nivel FROM puntajes)').one().n >= MAX_TABLAS && !this.sql.exec('SELECT 1 FROM puntajes WHERE cancion = ? AND nivel = ? LIMIT 1', p[1], p[2]).toArray().length) continue;
          n += this.sql.exec('INSERT INTO puntajes VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET nombre = excluded.nombre WHERE telefono = excluded.telefono AND nombre <> excluded.nombre', ...p, telefono).rowsWritten; tocadas.set(p[1] + p[2], [p[1], p[2]]);
        }
        for (const [c, k] of tocadas.values()) this.sql.exec('DELETE FROM puntajes WHERE id IN (SELECT id FROM puntajes WHERE cancion = ? AND nivel = ? ORDER BY puntos DESC, fecha, id LIMIT -1 OFFSET ?)', c, k, GUARDADOS);
        if (n) this.cambio();
      });
    }
    const ya = this.version; return v === ya ? { v: ya } : { v: ya, tablas: this.lista ??= this.leer() };
  }
  // { canción: { nivel: [[id, nombre, puntos, precisión, racha, estrellas, fecha]…] } }, de mayor a menor.
  leer() {
    const o = {}; for (const f of this.sql.exec('SELECT * FROM (SELECT *, ROW_NUMBER() OVER (PARTITION BY cancion, nivel ORDER BY puntos DESC, fecha, id) AS n FROM puntajes) WHERE n <= ? ORDER BY cancion, nivel, n', PUESTOS)) ((o[f.cancion] ??= {})[f.nivel] ??= []).push([f.id, f.nombre, f.puntos, f.precision, f.racha, f.estrellas, f.fecha]);
    return o;
  }
  limpiar(cuales) {
    if (cuales === 'todo') { this.sql.exec('DELETE FROM puntajes'); this.cambio(); } else if (cuales.length) { for (const id of cuales) this.sql.exec('DELETE FROM puntajes WHERE id = ?', id); this.cambio(); }
    return { v: this.version, filas: this.sql.exec('SELECT id, cancion, nivel, nombre, puntos, fecha, substr(telefono, 1, 6) AS telefono FROM puntajes ORDER BY fecha DESC').toArray() };
  }
}
