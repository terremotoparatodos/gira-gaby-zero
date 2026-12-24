// Letra de la máquina: 8×8 puntos por carácter, dibujada a mano. La usan el lienzo (Pantalla.texto) y la página:
// herramientas/letra.py arma letra.woff2 con estos mismos dibujos. Cada par hexadecimal es una fila, de arriba hacia abajo.
(function () {
  const DIBUJOS = {
    'A': '386cc6c6fec6c600', 'B': 'fcc6c6fcc6c6fc00', 'C': '3c66c0c0c0663c00', 'D': 'f8ccc6c6c6ccf800', 'E': 'fec0c0fcc0c0fe00', 'F': 'fec0c0fcc0c0c000',
    'G': '3e60c0cec6663e00', 'H': 'c6c6c6fec6c6c600', 'I': '7e18181818187e00', 'J': '1e060606c6c67c00', 'K': 'c6ccd8f0f8dcce00', 'L': '6060606060607e00',
    'M': 'c6eefefed6c6c600', 'N': 'c6e6f6fedecec600', 'O': '7cc6c6c6c6c67c00', 'P': 'fcc6c6c6fcc0c000', 'Q': '7cc6c6c6decc7a00', 'R': 'fcc6c6cef8dcce00',
    'S': '78ccc07c06c67c00', 'T': '7e18181818181800', 'U': 'c6c6c6c6c6c67c00', 'V': 'c6c6c6ee7c381000', 'W': 'c6c6d6fefeeec600', 'X': 'c6ee7c387ceec600',
    'Y': '6666663c18181800', 'Z': 'fe0e1c3870e0fe00',
    '0': '384cc6c6c6643800', '1': '1838181818187e00', '2': '7cc60e3c78e0fe00', '3': '7e0c183c06c67c00', '4': '1c3c6cccfe0c0c00',
    '5': 'fcc0fc0606c67c00', '6': '3c60c0fcc6c67c00', '7': 'fec60c1830303000', '8': '7cc6c67cc6c67c00', '9': '7cc6c67e060c7800',
    ' ': '0000000000000000', '.': '0000000000181800', ',': '0000000000181830', ':': '0018180000181800', ';': '0018180000181830', '!': '183c3c1818001800', '¡': '180018183c3c1800',
    '?': '7cc60e1c18001800', '¿': '30003070c0c67c00', '-': '0000007e00000000', '+': '0018187e18180000', '=': '00007e007e000000', '/': '02060c183060c000', "'": '1818300000000000', '´': '060e1c3830000000', '"': '6c6c480000000000',
    '(': '0c18303030180c00', ')': '30180c0c0c183000', '%': 'c2c4081020468600', '&': '386c3876dccc7600', '#': '6cfe6c6cfe6c0000', '*': '00663cff3c660000', '_': '000000000000fe00', '|': '1818181818181800',
    '·': '0000001818000000', 'º': '386c38007c000000', '«': '001b366c361b0000', '»': '00d86c366cd80000', '…': '0000000000dbdb00', '©': '3c4299a1a199423c', '×': '00c66c386cc60000',
    '★': '1038fe7c386c4400', '♥': '6cfefefe7c381000', '♪': '0e0a080838783000', '▶': '80e0f8fef8e08000', '◀': '020e3efe3e0e0200', '▲': '1038387c7cfefe00', '▼': 'fefe7c7c38381000', '█': 'ffffffffffffffff',
  };
  // Tildes: dos filas que van por encima de la letra, con una fila libre en el medio.
  const TILDES = { 'Á': 'A0c18', 'É': 'E0c18', 'Í': 'I0c18', 'Ó': 'O0c18', 'Ú': 'U0c18', 'Ñ': 'N6498', 'Ü': 'U006c', 'Ç': 'C0000' };
  const IGUALES = { '☆': '★', '•': '·', '–': '-', '—': '-', '−': '-', '°': 'º', '’': "'", '‘': "'", '“': '"', '”': '"', 'À': 'Á', 'È': 'É', 'Ò': 'Ó', 'Ö': 'O', '\u00a0': ' ' };

  const filas = h => Uint8Array.from(h.match(/../g), x => parseInt(x, 16)), listo = new Map();
  // Devuelve { filas: 8 bytes, tilde: 2 bytes o null }. Las minúsculas salen en mayúscula, como en las máquinas.
  function glifo(c) {
    let g = listo.get(c); if (g) return g; let k = c.toUpperCase(); k = IGUALES[k] || k; const t = TILDES[k];
    g = t ? { filas: filas(DIBUJOS[t[0]]), tilde: filas(t.slice(1)) } : { filas: filas(DIBUJOS[k] || DIBUJOS['?']), tilde: null }; listo.set(c, g); return g;
  }
  const tiene = c => { const k = c.toUpperCase(); return !!(DIBUJOS[k] || TILDES[k] || IGUALES[k]); };
  globalThis.Letra = { DIBUJOS, TILDES, IGUALES, glifo, tiene };
})();
