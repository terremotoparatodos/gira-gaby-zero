// Canciones y fotos que ya vienen en la web, cifradas. El código llega en el link (#c=...) o se escribe a mano.
(function () {
  const BASE = 'musica/', VUELTAS = 250000; let clave = null;
  const limpiar = c => (c || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  async function pedir(nombre, avance, total) {
    const r = await fetch(BASE + nombre, { cache: nombre === 'indice.bin' ? 'no-cache' : 'default' }); if (!r.ok) throw new Error('red ' + r.status);
    if (!avance || !r.body) return new Uint8Array(await r.arrayBuffer());
    const l = r.body.getReader(), partes = []; let n = 0; for (;;) { const { done, value } = await l.read(); if (done) break; partes.push(value); n += value.length; avance(Math.min(1, n / total)); }
    const b = new Uint8Array(n); let p = 0; for (const x of partes) { b.set(x, p); p += x.length; } return b;
  }
  const abrirArchivo = async (nombre, avance, total) => { const b = await pedir(nombre, avance, total); return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: new TextEncoder().encode(nombre) }, clave, b.subarray(12)); };
  // Devuelve { canciones, fotos }. Con un código equivocado, crypto.subtle tira OperationError.
  async function entrar(codigo) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(limpiar(codigo)), 'PBKDF2', false, ['deriveKey']);
    clave = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: await pedir('sal.bin'), iterations: VUELTAS }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return JSON.parse(new TextDecoder().decode(await abrirArchivo('indice.bin')));
  }
  const bajar = async (r, avance) => new Blob([await abrirArchivo(r.archivo, avance, r.bytes)], { type: r.tipo || 'image/jpeg' });
  globalThis.Musica = { entrar, bajar, limpiar, lista: () => !!clave };
})();
