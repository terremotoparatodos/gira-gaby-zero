// Guarda canciones, notas y récords en este navegador (IndexedDB) y arma el archivo para llevarlos a otra compu.
(function () {
  let db = null; const memoria = { canciones: new Map(), ajustes: new Map() };
  const pedir = r => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });

  async function abrir() {
    try {
      const r = indexedDB.open('gira-gaby-zero', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('canciones', { keyPath: 'id' }); r.result.createObjectStore('ajustes'); };
      db = await pedir(r); return true;
    } catch (e) { console.warn('Sin almacenamiento, solo memoria:', e); return false; }
  }
  const tienda = (n, modo) => db.transaction(n, modo).objectStore(n);
  const canciones = async () => db ? pedir(tienda('canciones', 'readonly').getAll()) : [...memoria.canciones.values()];
  const guardar = async c => { if (db) await pedir(tienda('canciones', 'readwrite').put(c)); else memoria.canciones.set(c.id, c); };
  const borrar = async id => { if (db) await pedir(tienda('canciones', 'readwrite').delete(id)); else memoria.canciones.delete(id); };
  const leer = async k => db ? pedir(tienda('ajustes', 'readonly').get(k)) : memoria.ajustes.get(k);
  const anotar = async (k, v) => { if (db) await pedir(tienda('ajustes', 'readwrite').put(v, k)); else memoria.ajustes.set(k, v); };

  // Título, artista y disco de las etiquetas ID3v2.3 / 2.4 de un MP3.
  async function etiquetas(archivo) {
    const cab = new Uint8Array(await archivo.slice(0, 10).arrayBuffer());
    if (cab[0] !== 0x49 || cab[1] !== 0x44 || cab[2] !== 0x33 || cab[3] < 3) return {};
    const suave = (b, i) => (b[i] << 21) | (b[i + 1] << 14) | (b[i + 2] << 7) | b[i + 3];
    const b = new Uint8Array(await archivo.slice(10, 10 + suave(cab, 6)).arrayBuffer()), sal = {};
    const campos = { TIT2: 'titulo', TPE1: 'artista', TALB: 'disco' };
    for (let i = 0; i + 10 < b.length && b[i];) {
      const id = String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
      const n = cab[3] === 4 ? suave(b, i + 4) : ((b[i + 4] << 24) | (b[i + 5] << 16) | (b[i + 6] << 8) | b[i + 7]) >>> 0;
      if (!n || i + 10 + n > b.length) break;
      if (campos[id]) {
        const cod = ['windows-1252', 'utf-16', 'utf-16be', 'utf-8'][b[i + 10]] || 'utf-8';
        const txt = new TextDecoder(cod).decode(b.subarray(i + 11, i + 10 + n)).split('\0')[0].trim(); if (txt) sal[campos[id]] = txt;
      }
      i += 10 + n;
    }
    return sal;
  }

  const MARCA = 'GIRA1';
  async function empaquetar(lista, ajustes) {
    const partes = [], cab = { ajustes: { ...ajustes, foto: undefined }, canciones: [] };
    for (const c of lista) { const { archivo, ...resto } = c; cab.canciones.push({ ...resto, bytes: archivo ? archivo.size : 0, tipo: archivo ? archivo.type : '' }); if (archivo) partes.push(archivo); }
    if (ajustes.foto) { cab.foto = { bytes: ajustes.foto.size, tipo: ajustes.foto.type }; partes.push(ajustes.foto); }
    const json = new TextEncoder().encode(JSON.stringify(cab)), largo = new Uint32Array([json.length]);
    return new Blob([MARCA, largo, json, ...partes], { type: 'application/octet-stream' });
  }
  async function desempaquetar(blob) {
    if (await blob.slice(0, 5).text() !== MARCA) throw new Error('No es un archivo de la gira');
    const n = new DataView(await blob.slice(5, 9).arrayBuffer()).getUint32(0, true), cab = JSON.parse(await blob.slice(9, 9 + n).text());
    let p = 9 + n; const cortar = (bytes, tipo) => { if (p + bytes > blob.size) throw new Error('El archivo está incompleto'); const b = blob.slice(p, p + bytes, tipo); p += bytes; return b; };
    const lista = [];
    for (const { bytes, tipo, ...c } of cab.canciones) lista.push({ ...c, archivo: bytes ? new Blob([await cortar(bytes, tipo).arrayBuffer()], { type: tipo }) : null });
    const foto = cab.foto ? new Blob([await cortar(cab.foto.bytes, cab.foto.tipo).arrayBuffer()], { type: cab.foto.tipo }) : null;
    return { canciones: lista, ajustes: cab.ajustes, foto };
  }
  globalThis.Almacen = { abrir, canciones, guardar, borrar, leer, anotar, etiquetas, empaquetar, desempaquetar };
})();
