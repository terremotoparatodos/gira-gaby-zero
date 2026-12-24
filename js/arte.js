// Los dibujos de la máquina, hechos con código: logo, púas, botones, equipos, público y estallidos. También guarda los
// sprites digitalizados de Gaby. Púas y botones salen en tonos del 1 al 5; el color de la cuerda se elige al dibujarlos.
(function () {
  const { C, tomar, poligono, elipse, rect, marco } = Pantalla;
  const azarDe = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);

  // ---------- Logo ----------
  // Letras en una grilla de 20×24; el segundo contorno es el agujero. La Z es un rayo.
  const LETRAS = {
    G: [[4, 0, 20, 0, 17.5, 6, 8, 6, 6, 8, 6, 16, 8, 18, 14, 18, 14, 14.5, 10, 14.5, 10, 9.5, 20, 9.5, 20, 20, 16, 24, 4, 24, 0, 20, 0, 4]],
    A: [[7, 0, 13, 0, 20.5, 24, 13.8, 24, 12.6, 19.5, 7.4, 19.5, 6.2, 24, -0.5, 24], [10, 6.5, 11.7, 14.5, 8.3, 14.5]],
    B: [[0, 0, 15, 0, 19, 4, 19, 9, 16.8, 11.7, 20, 15, 20, 20, 16, 24, 0, 24], [6, 5.5, 12, 5.5, 13, 6.5, 13, 8.4, 12, 9.4, 6, 9.4], [6, 14.4, 13, 14.4, 14, 15.4, 14, 17.5, 13, 18.5, 6, 18.5]],
    Y: [[-0.5, 0, 6.5, 0, 10, 8, 13.5, 0, 20.5, 0, 13, 14.5, 13, 24, 7, 24, 7, 14.5]],
    Z: [[2, 0, 20, 0, 20, 5, 13, 10.4, 17.8, 10.4, 8.8, 18, 20.5, 18, 17, 24, -1.5, 24, -1.5, 19, 6.6, 13.4, 1.8, 13.4, 10.8, 6, 4.5, 6]],
    E: [[0, 0, 20, 0, 17.5, 6, 6, 6, 6, 9.2, 15.5, 9.2, 15.5, 14.8, 6, 14.8, 6, 18, 20, 18, 17.5, 24, 0, 24]],
    R: [[0, 0, 15.5, 0, 19.5, 4, 19.5, 11, 16, 14.6, 20.5, 24, 13.6, 24, 9.8, 15.6, 6, 15.6, 6, 24, 0, 24], [6, 5.5, 12.4, 5.5, 13.6, 6.7, 13.6, 9, 12.4, 10.2, 6, 10.2]],
    O: [[4, 0, 16, 0, 20, 4, 20, 20, 16, 24, 4, 24, 0, 20, 0, 4], [8, 6, 6, 8, 6, 16, 8, 18, 12, 18, 14, 16, 14, 8, 12, 6]],
  };
  function dilatar(m, w, h, r) { const o = new Uint8Array(m.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 1 && x + i >= 0 && x + i < w && y + j >= 0 && y + j < h) o[(y + j) * w + x + i] = 1; return o; }
  const logos = new Map();
  function logo(ancho) {
    if (logos.has(ancho)) return logos.get(ancho); const PASO = 22.4, LARGO = 20 + 3 * PASO, CURVA = 0.3, ALTO = 0.82, M = 9, e = (ancho - M * 2 - 5) / LARGO, t = 24 * ALTO * e, sep = 3.4 * e, estira = x => 1 + CURVA * Math.abs((x - LARGO / 2) / (LARGO / 2)) ** 1.7;
    const w = ancho, h = Math.ceil(M * 2 + 5 + t * (1 + CURVA) * 2 + sep), base = M + t * (1 + CURVA);
    // Las dos líneas se tocan derechas en el medio y se agrandan hacia las puntas.
    const cara = tomar(w, h, () => ['GABY', 'ZERO'].forEach((palabra, k) => [...palabra].forEach((l, i) => poligono(LETRAS[l].map(p => {
      const s = []; for (let q = 0; q < p.length; q += 2) { const r = (q + 2) % p.length; for (let v = 0; v < 8; v++) { const x = p[q] + (p[r] - p[q]) * v / 8 + i * PASO, y = p[q + 1] + (p[r + 1] - p[q + 1]) * v / 8; s.push(M + x * e, k ? base + sep + y * ALTO * e * estira(x) : base - (24 - y) * ALTO * e * estira(x)); } } return s;
    }), 1)))).d;
    const borde = dilatar(cara, w, h, 2), d = new Uint8Array(w * h), lleno = new Uint8Array(w * h);
    for (let k = 6; k >= 1; k--) for (let y = k; y < h; y++) for (let x = k; x < w; x++) if (borde[(y - k) * w + x - k]) { d[y * w + x] = k > 3 ? C.tinta : C.marino; lleno[y * w + x] = 1; }
    for (let i = 0; i < d.length; i++) if (borde[i]) { d[i] = C.negro; lleno[i] = 1; }
    const afuera = dilatar(lleno, w, h, 1); for (let i = 0; i < d.length; i++) if (afuera[i] && !lleno[i]) d[i] = C.cian;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (cara[y * w + x]) {
      const u = (x - M) / e, a = t * estira(u), v = y < base ? 1 - (base - y) / a : (y - base - sep) / a, filo = !cara[(y - 1) * w + x] || !cara[y * w + x - 1];
      d[y * w + x] = filo ? C.blanco : C.logo + Math.max(0, Math.min(15, Math.floor(v * 16)));
    }
    const s = { w, h, d }; logos.set(ancho, s); return s;
  }

  // ---------- Púas y botones ----------
  const PUA = (() => { const c = (a, b, p, q) => { const o = []; for (let i = 0; i < 8; i++) { const t = i / 8, u = 1 - t; o.push(u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * p[0] + t * t * t * q[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * p[1] + t * t * t * q[1]); } return o; }; return [...c([0, 0.6], [-0.25, 0.6], [-0.62, -0.06], [-0.6, -0.32]), ...c([-0.6, -0.32], [-0.57, -0.55], [-0.2, -0.57], [0, -0.57]), ...c([0, -0.57], [0.2, -0.57], [0.57, -0.55], [0.6, -0.32]), ...c([0.6, -0.32], [0.62, -0.06], [0.25, 0.6], [0, 0.6])]; })();
  const forma = (cx, cy, rx, ry) => { const o = new Array(PUA.length); for (let i = 0; i < PUA.length; i += 2) { o[i] = cx + PUA[i] / 0.605 * rx; o[i + 1] = cy + PUA[i + 1] / 0.585 * ry; } return [o]; };
  const puas = [];
  function pua(w) {
    w = Math.max(3, Math.round(w)); if (puas[w]) return puas[w]; const r = w / 2, ry = Math.max(1.5, w * 0.31), g = Math.max(1, Math.round(w * 0.075)), b = w > 40 ? 3 : w > 20 ? 2 : w > 9 ? 1 : 0.6;
    return puas[w] = tomar(w, Math.ceil(ry * 2) + g, () => {
      poligono(forma(r, ry + g, r, ry), 5); poligono(forma(r, ry, r, ry), 1); if (w < 6) { poligono(forma(r, ry, r - 0.6, ry - 0.6), 2); return; }
      poligono(forma(r, ry, r - b, ry - b * 0.8), 4); poligono(forma(r, ry - ry * 0.14, r - b - w * 0.02, ry * 0.86 - b * 0.8), 2);
      if (w > 13) elipse(r - w * 0.06, ry * 0.46, r * 0.5, ry * 0.17, 3);
    });
  }
  const botones = [];
  function boton(w, hundido) {
    const k = w * 2 + (hundido ? 1 : 0); if (botones[k]) return botones[k]; const r = w / 2, ry = w * 0.31, alza = hundido ? 1 : Math.round(w * 0.13);
    return botones[k] = tomar(w, ry * 2 + Math.round(w * 0.13) + 2, (d, W, H) => {
      const cy = H - ry; elipse(r, cy, r, ry, 6); elipse(r, cy, r - 1.5, ry - 1.2, 5); for (let i = 0; i <= alza; i++) elipse(r, cy - i, r * 0.8, ry * 0.78, i === alza ? 2 : 4);
      elipse(r, cy - alza - ry * 0.05, r * 0.72, ry * 0.66, 3); elipse(r, cy - alza + ry * 0.05, r * 0.7, ry * 0.62, 2);
    });
  }
  // Tonos: 0 nada, 1 filo, 2 base, 3 claro, 4 oscuro, 5 hondo, 6 aro del botón.
  const q = c => C.cuerda + c * 4, tonos = f => [0, 1, 2, 3, 4].map(c => Uint8Array.from(f(q(c))));
  const TONOS = {
    nota: tonos(b => [0, C.blanco, b + 1, b, b + 2, b + 3, C.negro]), solo: tonos(b => [0, b + 1, C.crema, C.blanco, C.oro, C.cobre, C.negro]), perdida: Uint8Array.from([0, C.plomo, C.carbon, C.plomo, C.noche, C.negro, C.negro]),
    blanco: tonos(b => [0, b + 1, C.noche, C.carbon, C.negro, b + 3, C.negro]), apretado: tonos(b => [0, C.blanco, b, C.blanco, b + 1, b + 2, C.negro]),
    boton: tonos(b => [0, b + 1, b + 1, b, b + 2, b + 3, C.plomo]), encendido: tonos(b => [0, C.blanco, b, C.blanco, b + 1, b + 2, C.blanco]),
  };

  // ---------- Escenario ----------
  // Caja con su cabezal, para armar paredes. l: lado en puntos.
  function caja(x, y, l, h = l) {
    rect(x, y, l, h, C.negro); marco(x, y, l, h, C.carbon); marco(x + 2, y + 2, l - 4, h - 4, C.gris); const a = x + 4, b = y + 4, w = l - 8, k = h - 8, R = w * 0.215;
    for (let j = 0; j < k; j++) for (let i = 0; i < w; i++) { const dx = (i + 0.5) % (w / 2) - w / 4, dy = (j + 0.5) % (k / 2) - k / 4, r = Math.hypot(dx, dy), aro = Math.abs(r - R) < 0.8; Pantalla.punto(a + i, b + j, aro ? C.negro : (i + j) & 1 ? (r < R ? C.noche : C.carbon) : (j & 3) === 0 && (i & 3) === 0 && r > R ? C.plomo : r < R * 0.35 ? C.carbon : C.noche); }
  }
  function cabezal(x, y, l, h) {
    rect(x, y, l, h, C.negro); marco(x, y, l, h, C.carbon); marco(x + 2, y + 2, l - 4, h - 4, C.gris); const p = Math.max(3, Math.round(h * 0.36)), y0 = y + h - 4 - p; rect(x + 4, y0, l - 8, p, C.cobre); rect(x + 4, y0, l - 8, 1, C.oro);
    for (let i = x + 7; i < x + l - 12; i += 4) rect(i, y0 + 1, 2, Math.min(2, p - 1), C.crema); rect(x + l - 9, y0 + 1, 3, Math.min(2, p - 1), C.led); if (h > 13) rect(x + l / 2 - 7, y + 4, 14, 2, C.blanco);
  }
  // Fila de gente: cabezas, hombros y manos levantadas, con la luz del escenario en el borde de arriba.
  function publico(ancho, r, semilla, cuerpo, luz, alto) {
    const az = azarDe(semilla), encendedores = []; const s = tomar(ancho, r * 5 + alto, () => {
      for (let x = 0; x < ancho; x += Math.round(r * (2 + az() * 0.8))) {
        const y = r * (3.8 + az() * 0.9), k = r * (0.85 + az() * 0.22); elipse(x, y, k * 0.86, k, cuerpo); elipse(x, y + r * 2.3, r * 1.5, r * 1.45, cuerpo); rect(x - r * 1.5, y + r * 2.2, r * 3, alto + r, cuerpo);
        if (az() > 0.55) { const l = az() > 0.5 ? 1 : -1, mx = Math.round(x + l * r * (1.1 + az() * 0.4)), my = Math.round(y - r * (1.9 + az() * 0.9)), g = Math.max(2, r * 0.5), a = x + l * r * 0.9, b = y + r * 1.8; poligono([[a - g / 2, b, a + g / 2, b, mx + g / 2, my, mx - g / 2, my]], cuerpo); elipse(mx, my, r * 0.45, r * 0.45, cuerpo); const f = az(); if (f > 0.62) { const e = Math.max(1, Math.round(r * 0.18)); rect(mx - r * 0.42, my - r * 0.95, e, r, cuerpo); rect(mx + r * 0.42 - e, my - r * 0.95, e, r, cuerpo); } else if (f < 0.3) encendedores.push([mx, Math.round(my - r * 0.7)]); }
      }
    });
    for (let y = s.h - 1; y > 0; y--) for (let x = 0; x < s.w; x++) if (s.d[y * s.w + x] && !s.d[(y - 1) * s.w + x]) s.d[y * s.w + x] = luz;
    for (const [x, y] of encendedores) { if (x < 1 || x > s.w - 2 || y < 2) continue; s.d[y * s.w + x] = C.llama; s.d[(y - 1) * s.w + x] = C.llama + 1; s.d[(y + 1) * s.w + x] = C.cobre; }
    // De acá para abajo es todo cuerpo: esas filas se pintan de una sola vez.
    s.lleno = s.h; while (s.lleno && s.d.subarray((s.lleno - 1) * s.w, s.lleno * s.w).every(c => c === cuerpo)) s.lleno--; return s;
  }
  // Estrella de puntas, cuadro por cuadro.
  const estallidos = new Map();
  function estallido(r, k) {
    const id = r * 8 + k; if (estallidos.has(id)) return estallidos.get(id); const R = r * [0.45, 0.8, 1, 1.12, 1.2][k], n = 9, punta = (a, b, giro) => { const o = []; for (let i = 0; i < n * 2; i++) { const g = Math.PI * i / n + giro, q = i & 1 ? b : a; o.push(r * 1.25 + Math.cos(g) * q, r + Math.sin(g) * q * 0.8); } return o; };
    const s = tomar(r * 2.5, r * 2, () => { if (k < 3) { poligono([punta(R, R * 0.5, k * 0.2)], 2); poligono([punta(R * 0.72, R * 0.36, k * 0.2)], 1); if (k > 1) elipse(r * 1.25, r, R * 0.3, R * 0.24, 0); } else { poligono([punta(R, R * 0.55, k * 0.2), punta(R * (k === 3 ? 0.7 : 0.86), R * (k === 3 ? 0.36 : 0.5), k * 0.2)], 3, k === 4); } }); estallidos.set(id, s); return s;
  }

  // ---------- Gaby ----------
  let fotos = null;                                                        // { 'show-100': { w, h, d }, … }
  function ponerSprites(datos) {
    const b = new Uint8Array(datos), n = new DataView(datos).getUint32(0, true), x = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n))), o = 4 + n; fotos = {};
    x.paleta.forEach((h, i) => { Pantalla.pal[C.foto + 1 + i] = Pantalla.num(h); });
    for (const [k, [w, h, p]] of Object.entries(x.sprites)) { const d = b.slice(o + p, o + p + w * h); for (let i = 0; i < d.length; i++) if (d[i]) d[i] = d[i] === x.contorno ? C.contorno : C.foto + d[i]; fotos[k] = { w, h, d }; }
  }
  // El más grande de esa pose que entre en el alto pedido.
  const gaby = (pose, alto) => { if (!fotos) return null; const a = Object.keys(fotos).filter(k => k.startsWith(pose + '-')).map(k => +k.split('-')[1]).sort((x, y) => x - y); return fotos[`${pose}-${a.filter(h => h <= alto).pop() ?? a[0]}`] || null; };
  // Sin las fotos queda su guitarra, de pie.
  const guitarras = new Map();
  function guitarra(h) {
    if (guitarras.has(h)) return guitarras.get(h); const e = h / 100, p = (...a) => a.map((v, i) => i & 1 ? v * e : (v + 24) * e);
    const s = tomar(48 * e, h, () => { const cuerpo = p(-5, 55, -9, 51, -15, 50, -17, 56, -14, 64, -17, 70, -20, 78, -20, 88, -14, 97, -5, 99, 5, 99, 14, 97, 20, 88, 20, 78, 17, 70, 14, 64, 17, 56, 15, 50, 9, 51, 5, 55), centroX = 24 * e; poligono([cuerpo], C.amarillo); poligono([p(-4, 60, 9, 58, 12, 70, 15, 84, 7, 88, 3, 76, -4, 74)], C.negro); rect(centroX - 2 * e, 16 * e, 4 * e, 48 * e, C.cobre); for (let y = 20; y < 60; y += 5) rect(centroX - 2 * e, y * e, 4 * e, Math.max(1, 0.6 * e), C.crema); poligono([p(-4, 0, 4, 2, 4, 16, -4, 16)], C.negro); for (let i = 0; i < 3; i++) { rect(centroX - 6 * e, (3 + i * 4) * e, 2 * e, 1.6 * e, C.crema); rect(centroX + 4 * e, (4 + i * 4) * e, 2 * e, 1.6 * e, C.crema); } for (const y of [66, 78]) rect(centroX - 5 * e, y * e, 10 * e, 4 * e, C.negro); rect(centroX - 6 * e, 88 * e, 12 * e, 2 * e, C.gris); });
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const i = y * s.w + x; if (s.d[i] && s.d[i] !== C.contorno && (!x || !y || x === s.w - 1 || y === s.h - 1 || !s.d[i - 1] || !s.d[i + 1] || !s.d[i - s.w] || !s.d[i + s.w])) s.d[i] = C.contorno; } guitarras.set(h, s); return s;
  }
  globalThis.Arte = { azarDe, logo, pua, boton, TONOS, caja, cabezal, publico, estallido, ponerSprites, gaby, guitarra, hayFotos: () => !!fotos };
})();
