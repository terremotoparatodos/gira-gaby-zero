// La pantalla de la máquina: un cuadro chico con colores por número que se agranda sin suavizar, como el video de una placa
// de los 80. Lo que se anima cambiando la paleta (rayos, bombitas, letras) no cuesta nada, y el resto son sumas sobre un arreglo.
(function () {
  const FIJOS = {
    negro: '000000', blanco: 'ffffff', crema: 'ffeecc', gris: 'aaaabb', plomo: '666677', carbon: '2c2c38', noche: '111119',
    rojo: 'ff2211', sangre: 'aa0000', vino: '55000b', brasa: '28000a', amarillo: 'ffee00', oro: 'ffaa00', naranja: 'ff6600', cobre: '994400',
    cian: '00ddff', azul: '0077ff', marino: '0033bb', tinta: '001155', verde: '22ee33', bosque: '007711', rosa: 'ff55aa',
  };
  // Por cuerda: claro, base, oscuro y hondo.
  const CUERDAS = [['aaffaa', '22dd44', '008822', '003311'], ['ffaaaa', 'ff3322', 'aa0000', '440000'], ['ffffcc', 'ffdd00', 'bb7700', '553300'], ['99ddff', '2288ff', '0044bb', '001144'], ['ffddaa', 'ff8800', 'bb4400', '552200']];
  const num = h => { const n = parseInt(h, 16); return (0xff000000 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0; };
  const C = { nada: 0 }, pal = new Uint32Array(256).fill(num('ff00ff')); let libre = 1;
  const reservar = (nombre, colores) => { C[nombre] = libre; for (const h of colores) pal[libre++] = num(h); };
  for (const [k, h] of Object.entries(FIJOS)) reservar(k, [h]);
  reservar('cuerda', CUERDAS.flat());
  // Tramos animados: cada pantalla les cambia el color cuadro a cuadro.
  reservar('rayo', Array(16).fill('550000')); reservar('arco', Array(8).fill('ffffff')); reservar('bombita', Array(4).fill('553300')); reservar('led', ['ff2211']); reservar('llama', ['ffaa00', 'ffee00']);
  reservar('ruta', ['0c0c14', '16161f', 'ff2211', 'ffffff', '8888a0']);
  reservar('logo', ['ffffff', 'ffffbb', 'ffff66', 'ffee00', 'ffdd00', 'ffbb00', 'ff9900', 'ff7700', 'ff5500', 'ff3300', 'ee1100', 'cc0000', 'aa0000', '880000', 'bb1100', 'ff5500']);
  C.foto = 199; C.contorno = 224;                                          // 200 a 223: la paleta de los sprites digitalizados

  let cv = null, g = null, W = 0, H = 0, P = new Uint8Array(0), img = null, S = null, escala = 1;

  // Elige cuántos puntos de la pantalla real entran en cada punto de la máquina, siempre un número entero.
  function abrir(canvas) {
    const r = canvas.parentElement.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, fw = Math.max(1, Math.round(r.width * dpr)), fh = Math.max(1, Math.round(r.height * dpr));
    const u = Math.max(1, Math.round(Math.min(fw, fh) / 280)), w = Math.ceil(fw / u), h = Math.ceil(fh / u); escala = u / dpr;
    if (cv !== canvas || w !== W || h !== H) {
      cv = canvas; W = w; H = h; cv.width = W; cv.height = H; g = cv.getContext('2d', { alpha: false });
      img = g.createImageData(W, H); S = new Uint32Array(img.data.buffer); P = new Uint8Array(W * H);
    }
    cv.style.width = W * escala + 'px'; cv.style.height = H * escala + 'px';
  }
  function mostrar() { const p = P, s = S, q = pal; for (let i = 0, n = p.length; i < n; i++) s[i] = q[p[i]]; g.putImageData(img, 0, 0); }

  const limpiar = c => P.fill(c), copia = () => P.slice(), poner = f => P.set(f);
  function punto(x, y, c) { if (x >= 0 && y >= 0 && x < W && y < H) P[y * W + x] = c; }
  function rect(x, y, w, h, c) {
    x = Math.round(x); y = Math.round(y); const a = x < 0 ? 0 : x, b = Math.min(W, x + Math.round(w)), y1 = Math.min(H, y + Math.round(h)); if (b <= a) return;
    for (let j = y < 0 ? 0 : y; j < y1; j++) P.fill(c, j * W + a, j * W + b);
  }
  // Un renglón, de a hasta b sin incluirlo. Es lo que más se usa: el mástil entero son renglones.
  function linea(y, a, b, c) { a = a < 0 ? 0 : a; if (b > W) b = W; if (b > a) P.fill(c, y * W + a, y * W + b); }
  const marco = (x, y, w, h, c, e = 1) => { rect(x, y, w, e, c); rect(x, y + h - e, w, e, c); rect(x, y + e, e, h - 2 * e, c); rect(x + w - e, y + e, e, h - 2 * e, c); };
  // Un punto sí y uno no: la transparencia de aquella época.
  function trama(x, y, w, h, c) {
    x = Math.round(x); y = Math.round(y); const a = x < 0 ? 0 : x, b = Math.min(W, x + Math.round(w)), y1 = Math.min(H, y + Math.round(h));
    for (let j = y < 0 ? 0 : y; j < y1; j++) for (let i = a + ((a + j) & 1), o = j * W; i < b; i += 2) P[o + i] = c;
  }
  // Contornos como [x, y, x, y…]; los que quedan adentro de otro hacen de agujero. tramado: 1, la mitad de los puntos; 2, un cuarto.
  const cortes = [];
  function poligono(contornos, c, tramado = 0) {
    let y0 = Infinity, y1 = -Infinity; for (const k of contornos) for (let i = 1; i < k.length; i += 2) { if (k[i] < y0) y0 = k[i]; if (k[i] > y1) y1 = k[i]; }
    for (let y = Math.max(0, Math.ceil(y0 - 0.5)), fin = Math.min(H, Math.ceil(y1 - 0.5)); y < fin; y++) {
      if (tramado === 2 && y & 1) continue; const m = y + 0.5; cortes.length = 0;
      for (const k of contornos) for (let i = 0, n = k.length; i < n; i += 2) { const ax = k[i], ay = k[i + 1], j = i + 2 === n ? 0 : i + 2, bx = k[j], by = k[j + 1]; if (ay <= m !== by <= m) cortes.push(ax + (m - ay) / (by - ay) * (bx - ax)); }
      cortes.sort((a, b) => a - b);
      for (let q = 0; q + 1 < cortes.length; q += 2) { const a = Math.max(0, Math.ceil(cortes[q] - 0.5)), b = Math.min(W, Math.ceil(cortes[q + 1] - 0.5)), o = y * W; if (tramado) { for (let i = a + ((a + y) & 1); i < b; i += 2) P[o + i] = c; } else if (b > a) P.fill(c, o + a, o + b); }
    }
  }
  function elipse(cx, cy, rx, ry, c) { for (let y = Math.ceil(cy - ry - 0.5); y < cy + ry - 0.5; y++) { const v = (y + 0.5 - cy) / ry, m = rx * Math.sqrt(Math.max(0, 1 - v * v)), a = Math.ceil(cx - m - 0.5); rect(a, y, Math.ceil(cx + m - 0.5) - a, 1, c); } }

  // s: { w, h, d, lleno }. Desde la fila lleno es todo de un color. m cambia cada número por otro color; tramado lo deja a medio ver; techo es el primer renglón que se puede pisar.
  function sprite(s, x, y, m = null, tramado = false, techo = 0) {
    x = Math.round(x); y = Math.round(y); const x0 = x < 0 ? -x : 0, x1 = Math.min(s.w, W - x), y1 = Math.min(s.h, H - y), d = s.d, lleno = Math.min(y1, s.lleno ?? y1);
    if (x1 > x0) for (let j = Math.max(lleno, techo - y, -y); j < y1; j++) P.fill(d[j * s.w], (y + j) * W + x + x0, (y + j) * W + x + x1);
    for (let j = y < techo ? techo - y : 0; j < lleno; j++) for (let i = x0, a = j * s.w + x0, b = (y + j) * W + x + x0; i < x1; i++, a++, b++) { const c = d[a]; if (c && !(tramado && (i + j) & 1)) P[b] = m ? m[c] : c; }
  }
  // Dibuja en un cuadro aparte y lo devuelve como sprite.
  function tomar(w, h, dibujar) {
    w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h)); const a = [P, W, H], d = new Uint8Array(w * h); P = d; W = w; H = h;
    try { dibujar(d, w, h); } finally { [P, W, H] = a; } return { w, h, d };
  }

  function fila(f, x, y, c, e) { for (let i = 0; i < 8; i++) if (f >> (7 - i) & 1) { if (e === 1) punto(x + i, y, c); else rect(x + i * e, y, e, e, c); } }
  function texto(t, x, y, c, e = 1, sombra = 0) {
    x = Math.round(x); y = Math.round(y); if (sombra) texto(t, x + e, y + e, sombra, e);
    for (let i = 0; i < t.length; i++, x += 8 * e) { if (t[i] === ' ' || x > W || x < -8 * e) continue; const G = Letra.glifo(t[i]); for (let j = 0; j < 8; j++) if (G.filas[j]) fila(G.filas[j], x, y + j * e, c, e); if (G.tilde) { fila(G.tilde[0], x, y - 3 * e, c, e); fila(G.tilde[1], x, y - 2 * e, c, e); } }
  }
  const centro = (t, x, y, c, e = 1, sombra = 0) => texto(t, x - t.length * 4 * e, y, c, e, sombra);
  // Con borde negro alrededor, para leerse encima de cualquier cosa. lado: 0 arranca en x, 0.5 queda centrado, 1 termina en x.
  // Cada cartel se dibuja una vez y queda guardado: el marcador muestra los mismos casi todo el tiempo.
  const carteles = new Map();
  function cartel(t, x, y, c, e = 2, lado = 0.5) {
    const k = c + e * 256 + t; let s = carteles.get(k);
    if (!s) { if (carteles.size > 240) carteles.clear(); s = tomar((t.length * 8 + 3) * e, 14 * e, () => { for (const [a, b] of BORDE) texto(t, (a + 1) * e, (b + 4) * e, C.negro, e); texto(t, e, 4 * e, c, e); }); carteles.set(k, s); }
    sprite(s, Math.round(x - t.length * 8 * e * lado) - e, Math.round(y) - 4 * e);
  }
  const BORDE = [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [2, 2]];
  function renglones(t, largo) { const r = ['']; for (const p of t.split(' ')) { const u = r.length - 1; if (!r[u]) r[u] = p; else if (r[u].length + 1 + p.length <= largo) r[u] += ' ' + p; else r.push(p); } return r; }

  // Pinta un sprite en un <canvas> cualquiera de la página, a un punto por punto.
  function pintarEn(canvas, s, m = null) { canvas.width = s.w; canvas.height = s.h; const x = canvas.getContext('2d'), i = x.createImageData(s.w, s.h), d = new Uint32Array(i.data.buffer); for (let k = 0; k < d.length; k++) { const c = s.d[k]; d[k] = c ? pal[m ? m[c] : c] : 0; } x.putImageData(i, 0, 0); }

  globalThis.Pantalla = { C, pal, num, abrir, mostrar, limpiar, copia, poner, punto, linea, rect, marco, trama, poligono, elipse, sprite, tomar, texto, centro, cartel, renglones, pintarEn, get W() { return W; }, get H() { return H; }, get escala() { return escala; }, get puntos() { return P; } };
})();
