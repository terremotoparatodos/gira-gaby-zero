// El show: escenario, Gaby, público, mástil en seudo 3D, púas y marcadores. Todo se mide en puntos de la máquina (ver pantalla.js).
(function () {
  const { C, pal, num } = Pantalla, { TONOS } = Arte, K = 3.4, LEJOS = 1 / (1 + K), LETRAS = 'ASDFG';
  const quieto = matchMedia('(prefers-reduced-motion: reduce)'), conTeclado = matchMedia('(hover: hover) and (pointer: fine)');
  let g = null, fondo = null, gente = [], filaS = null, filaD = null, mensaje = null;

  // ---------- Colores que se mueven ----------
  const lista = (...h) => h.map(num), RAYO = lista('33000a', '4d000e', '700812'), RAYO_B = num('1a0006'), RAYO_SOLO = lista('994400', 'cc6600', 'ff9900'), RAYO_SOLO_B = num('551100');
  const BOMBITA = lista('ffee99', '7a3a00'), ARCO = lista('ffffff', 'ffff99', 'ffee00', 'ffbb00', 'ff8800', 'ff5500', 'ff8800', 'ffdd00'), LUZ = lista('ff7722', 'ffcc66', 'ffffff');
  const RUTA = lista('0c0c14', '181822', 'ff2211', 'ffffff', '8888a0'), RUTA_SOLO = lista('2a0c00', '441600', 'ffaa00', 'ffffff', 'ffdd88');
  function colores(ms, golpe = 0, solo = false) {
    const m = quieto.matches ? 0 : ms, f = Math.floor(m / (solo ? 60 : 110)), a = (solo ? RAYO_SOLO : RAYO)[golpe > 0.6 ? 2 : golpe > 0.25 ? 1 : 0], b = solo ? RAYO_SOLO_B : RAYO_B, r = solo ? RUTA_SOLO : RUTA;
    for (let i = 0; i < 16; i++) pal[C.rayo + i] = ((i + f) & 15) < 8 ? a : b;
    for (let i = 0, k = Math.floor(m / 140); i < 4; i++) pal[C.bombita + i] = BOMBITA[(i + k) & 3 ? 1 : 0];
    for (let i = 0, k = Math.floor(m / 60); i < 8; i++) pal[C.arco + i] = ARCO[(i + k) & 7];
    for (let i = 0; i < 5; i++) pal[C.ruta + i] = r[i];
    const l = Math.floor(m / 90) & 1; pal[C.llama] = l ? pal[C.oro] : pal[C.amarillo]; pal[C.llama + 1] = l ? pal[C.amarillo] : pal[C.crema];
    pal[C.led] = golpe > 0.3 ? pal[C.rojo] : pal[C.vino]; pal[C.contorno] = solo ? (l ? LUZ[2] : pal[C.amarillo]) : golpe > 0.35 ? LUZ[1] : LUZ[0];
  }

  // Rayos que giran cambiando de color: se calcula una sola vez a qué rayo pertenece cada punto.
  function rayos(cx, cy, y0, y1) { const { W } = Pantalla, P = Pantalla.puntos; for (let y = y0; y < y1; y++) for (let x = 0, o = y * W; x < W; x++) P[o + x] = C.rayo + (Math.floor((Math.atan2(y + 0.5 - cy, x + 0.5 - cx) / Math.PI + 1) * 64) & 15); }

  // ---------- Medidas y fondo fijo ----------
  function medir(canvas, carriles, margen) {
    Pantalla.abrir(canvas); const { W, H, escala } = Pantalla, m = { arriba: Math.ceil(margen.arriba / escala), der: Math.ceil(margen.der / escala), abajo: Math.ceil(margen.abajo / escala), izq: Math.ceil(margen.izq / escala) };
    const n = carriles, alto = H > W * 1.05, yGolpe = Math.round(H * (alto ? 0.8 : 0.82) - m.abajo * 0.5), yHud = m.arriba + (alto ? 42 : 4), yFrente = Math.round(Math.max(H * (alto ? 0.405 : 0.4), yHud + 92));
    const mitad = Math.min(W * (0.385 + 0.02 * n), H * 0.46 * (0.6 + 0.08 * n)), yFuga = (yFrente - yGolpe * LEJOS) / (1 - LEJOS), carril = mitad * 2 / n, wBoton = Math.round(carril * 0.9), aro = wBoton * 0.31, alza = Math.round(wBoton * 0.13);
    g = { W, H, n, m, alto, cx: W / 2, yGolpe, yHud, yFrente, yPiso: yFrente - 9, yFuga, mitad, carril, wBoton, alza, yPanel: Math.round(yGolpe + alza + aro + 4), altoGaby: yFrente - yHud - 10, figura: null, conFoto: null };
    filaS = new Float32Array(H); filaD = new Float32Array(H); for (let y = yFrente; y < H; y++) { const s = (y + 0.5 - yFuga) / (yGolpe - yFuga); filaS[y] = s; filaD[y] = (1 / s - 1) / K; }
    for (let w = 3; w <= carril * 1.4; w++) Arte.pua(w); for (let k = 0; k < 5; k++) Arte.estallido(Math.round(carril * 0.5), k); Arte.boton(wBoton, false); Arte.boton(wBoton, true);
    pintarFondo();
  }
  function pintarFondo() {
    const P = Pantalla, { W, H, yHud, yFrente, yPiso, cx } = g; P.limpiar(C.negro);
    rayos(cx, yFrente - g.altoGaby * 0.55, yHud, yFrente);
    // Paredes de equipos a los costados y el centro libre para él.
    const l = Math.max(34, Math.min(50, Math.round(g.altoGaby * 0.32))), cab = Math.round(l * 0.32), hueco = Math.max(58, l * 1.35);
    for (const lado of [-1, 1]) for (let i = 0; i < Math.ceil((W / 2 - hueco) / l); i++) {
      const x = Math.round(lado < 0 ? cx - hueco - (i + 1) * l : cx + hueco + i * l), pisos = i % 2 ? 2 : g.altoGaby > l * 3.4 ? 2 : 1; let y = yPiso; for (let k = 0; k < pisos; k++) { y -= l; Arte.caja(x, y, l); } Arte.cabezal(x + 1, y - cab, l - 2, cab);
    }
    // Estructura de luces.
    P.rect(0, yHud, W, 9, C.negro); P.rect(0, yHud, W, 1, C.plomo); P.rect(0, yHud + 7, W, 1, C.plomo); for (let x = 0; x < W + 8; x++) { const v = x % 14; P.punto(x, yHud + 1 + (v < 7 ? v : 13 - v), C.carbon); }
    for (let i = 0; i < 4; i++) { const x = Math.round(W * (0.14 + i * 0.24)); P.rect(x - 4, yHud + 8, 9, 5, C.carbon); P.rect(x - 3, yHud + 12, 7, 2, C.crema); }
    // Piso de tablas y borde con bombitas.
    for (let y = yPiso; y < yFrente; y++) for (let x = 0; x < W; x++) P.punto(x, y, y === yPiso ? C.cobre : Math.floor((x - cx) / (9 + (y - yPiso)) + 64) & 1 ? C.vino : C.brasa);
    P.rect(0, yFrente, W, 7, C.negro); P.rect(0, yFrente, W, 1, C.oro); for (let x = 3, k = 0; x < W; x += 8, k++) P.rect(x, yFrente + 3, 3, 3, C.bombita + (k & 3));
    // La luz que cae sobre el público.
    P.trama(0, yFrente + 7, W, 26, C.vino); P.trama(0, yFrente + 33, W, Math.max(0, H * 0.12), C.brasa);
    const L = H - yFrente; gente = [[0.035, 0.0125, C.vino, C.naranja], [0.17, 0.019, C.brasa, C.rojo], [0.37, 0.028, C.negro, C.sangre]].map(([y, r, cuerpo, luz], k) => { const R = Math.max(4, Math.round(r * (g.alto ? H : H * 1.7))); return { R, y: Math.round(yFrente + L * y), s: Arte.publico(W + R * 4, R, 31 + k * 17, cuerpo, luz, Math.round(L * (k === 2 ? 0.7 : 0.3))) }; });
    fondo = P.copia();
  }

  const xCarril = c => -1 + (2 * c + 1) / g.n;
  // x, y en puntos de la página.
  function carrilEn(px, py) { const x = px / Pantalla.escala, y = py / Pantalla.escala; if (y < g.yFrente + (g.yGolpe - g.yFrente) * 0.3) return -1; const s = Math.max(0.62, (y - g.yFuga) / (g.yGolpe - g.yFuga)); return Math.max(0, Math.min(g.n - 1, Math.floor(((x - g.cx) / (g.mitad * Math.min(1.06, s)) + 1) / 2 * g.n))); }
  // El solo se dispara tocando el escenario, en cualquier parte.
  const enEscenario = (px, py) => py / Pantalla.escala < g.yFrente + (g.yGolpe - g.yFrente) * 0.18;

  // ---------- Partes que se mueven ----------
  const HACES = [0, 1, 2, 3].map(() => [new Array(8).fill(0)]), GEL = [C.rojo, C.oro, C.oro, C.rojo];
  function luces(ms, animo, solo) {
    for (let i = 0; i < 4; i++) {
      const p = HACES[i][0], x = Math.round(g.W * (0.14 + i * 0.24)), y = g.yHud + 14, L = g.yFrente - y, a = (quieto.matches ? 0 : Math.sin(ms / (solo ? 700 : 1900) + i * 1.9)) * 0.42 + (1.5 - i) * 0.16, dx = Math.sin(a) * L, an = L * 0.17;
      p[0] = x - 2; p[1] = y; p[2] = x + 3; p[3] = y; p[4] = x + dx + an; p[5] = y + L; p[6] = x + dx - an; p[7] = y + L; Pantalla.poligono(HACES[i], solo ? C.amarillo : GEL[i], animo > 0.55 ? 1 : 2);
    }
  }
  // Digitalizado y animado como entonces: se corren y aprietan renglones de la misma figura, y el mango sube aparte.
  function bailar(s, x, pie, inclina, aplasta, mango) {
    const P = Pantalla.puntos, { W, H } = Pantalla, { w, h, d } = s, corte = Math.round(w * 0.5), banda = Math.round(h * 0.635), x0 = Math.round(x - w / 2);
    for (let j = 0; j < h; j++) {
      const k = 1 - j / h, dx = x0 + Math.round(inclina * k * k), y = pie - h + j + Math.round(aplasta * k); if (y < 0 || y >= H) continue;
      for (let i = 0, a = j * w; i < w; i++, a++) { const c = d[a]; if (!c) continue; const X = dx + i, Y = i > corte && j < banda && mango ? y - Math.round((i - corte) * mango) : y; if (X >= 0 && X < W && Y >= 0) P[Y * W + X] = c; }
    }
  }
  function figura() { const f = Arte.hayFotos(); if (g.conFoto !== f) { g.conFoto = f; g.figura = Arte.gaby('show', g.altoGaby) || Arte.guitarra(Math.min(110, g.altoGaby)); } return g.figura; }

  function mastil(e) {
    const P = Pantalla, { t, vista, pulsos: u } = e, { cx, mitad, n } = g, fin = u.length - 2; let i = Math.max(0, Math.min(fin, e.iPulso - 2));
    for (let y = Math.min(g.H, g.yPanel) - 1; y >= g.yFrente + 7; y--) {
      // Las franjas van con el pulso del tema: una por golpe.
      const s = filaS[y], z = t + filaD[y] * vista; while (i < fin && u[i + 1] <= z) i++; const f = (z - u[i]) / (u[i + 1] - u[i] || 0.5), v = Math.floor(f), par = (i + v) & 1, m = mitad * s, b = Math.max(1, Math.round(m * 0.05)), a1 = Math.round(cx - m), a2 = Math.round(cx + m);
      P.linea(y, a1, a2, C.ruta + par); const canto = C.ruta + 2 + (par ^ (f - v < 0.5 ? 0 : 1)); P.linea(y, a1 - b, a1, canto); P.linea(y, a2, a2 + b, canto); P.linea(y, a1 - b - 1, a1 - b, C.negro); P.linea(y, a2 + b, a2 + b + 1, C.negro);
      const gr = s > 1 ? 3 : s > 0.55 ? 2 : 1; for (let c = 0; c < n; c++) {
        const x = cx + xCarril(c) * m;
        if (e.pulsadas[c] && filaD[y] < 0.55) { const l = mitad / n * s * 0.94, A = Math.round(x - l), B = Math.round(x + l), q = C.cuerda + c * 4 + (filaD[y] < 0.18 ? 2 : 3); if (filaD[y] < 0.36) P.linea(y, A, B, q); else P.trama(A, y, B - A, 1, q); }
        const vib = e.partida.activas.has(c) && !quieto.matches ? ((y + (e.ms / 16 | 0)) & 3) - 1.5 : 0; P.linea(y, Math.round(x - gr / 2 + vib), Math.round(x - gr / 2 + vib) + gr, C.ruta + 4);
      }
    }
  }
  const yDe = d => g.yFuga + (g.yGolpe - g.yFuga) / (1 + K * d);
  function larga(e, nota, d1, d2, activa, perdida) {
    const P = Pantalla, b = C.cuerda + nota.c * 4, y0 = Math.max(g.yFrente + 7, Math.round(yDe(d2))), y1 = Math.min(g.yPanel, Math.round(yDe(d1))), solo = e.partida.enSolo, x0 = xCarril(nota.c) * g.mitad;
    for (let y = y0; y < y1; y++) { const s = filaS[y], x = g.cx + x0 * s, l = Math.max(1.5, g.carril * s * (activa ? 0.17 : 0.13)), a = Math.round(x - l), z = Math.round(x + l), on = activa && ((y - (e.ms / 14 | 0)) & 7) < 4; P.linea(y, a, z, perdida ? C.carbon : solo ? C.cobre : b + 2); P.linea(y, a + 1, z - 1, perdida ? C.plomo : on ? C.blanco : solo ? C.oro : b + 1); }
  }
  const TONO_GOLPE = [0, 1, 2, 3, 4].map(c => Uint8Array.from([0, C.blanco, C.cuerda + c * 4, C.cuerda + c * 4 + 1])), TONO_PERFECTA = Uint8Array.from([0, C.blanco, C.amarillo, C.oro]);
  function golpes(e) {
    const P = Pantalla, r = Math.round(g.carril * 0.5);
    for (let i = e.efectos.length - 1; i >= 0; i--) {
      const f = e.efectos[i], v = (e.ms - f.ms) / 340; if (v >= 1) { e.efectos.splice(i, 1); continue; } if (v < 0) continue;
      const x = g.cx + xCarril(f.c) * g.mitad, y = g.yGolpe - g.alza * 0.5, s = Arte.estallido(r, Math.min(4, Math.floor(v * 6))); if (v < 0.83) P.sprite(s, x - s.w / 2, y - s.h / 2, f.perfecta ? TONO_PERFECTA : TONO_GOLPE[f.c]);
      if (!quieto.matches) for (let q = 0; q < (f.perfecta ? 8 : 5); q++) { const a = -Math.PI / 2 + (q - (f.perfecta ? 3.5 : 2)) * 0.36, R = g.carril * (0.35 + v * (0.8 + (q * 37 % 10) / 14)), l = v < 0.5 ? 3 : 2; P.rect(x + Math.cos(a) * R, y + Math.sin(a) * R + v * v * g.carril * 0.7, l, l, v > 0.75 ? C.cobre : f.perfecta ? C.amarillo : C.cuerda + f.c * 4); }
    }
    const f = e.efectos[e.efectos.length - 1]; if (f && !e.grabando) P.cartel(f.perfecta ? '¡PERFECTO!' : 'BIEN', g.cx, g.yGolpe - g.carril * 0.95 - Math.min(1, (e.ms - f.ms) / 140) * 7, f.perfecta ? C.amarillo : C.cian, 1);
  }

  // ---------- Marcadores ----------
  const miles = n => { const s = String(Math.round(n)); return s.length < 4 ? s : miles(Math.floor(Math.round(n) / 1000)) + '.' + s.slice(-3); };
  const MULTI = [C.gris, C.gris, C.verde, C.amarillo, C.naranja]; let vistos = -1, puntosTxt = '0', recordDe = -1, recordTxt = '0';
  function marcadores(e) {
    const P = Pantalla, p = e.partida, { W, m, alto } = g, x = 8 + m.izq, xd = W - 8 - m.der, y = m.arriba + (alto ? 4 : 6), n = Math.round(p.puntos); if (n !== vistos) { vistos = n; puntosTxt = miles(n); } const rec = Math.max(e.record || 0, n); if (rec !== recordDe) { recordDe = rec; recordTxt = miles(rec); }
    if (e.grabando) { P.cartel('GRABANDO', x, y, (e.ms / 400 | 0) & 1 ? C.rojo : C.blanco, 2, 0); } else {
      P.cartel('PUNTOS', x, y, C.rojo, 1, 0); P.cartel(puntosTxt, x, y + 11, C.blanco, 2, 0); P.cartel('RÉCORD', xd - 38, y, C.rojo, 1, 1); P.cartel(recordTxt, xd - 38, y + 11, e.record && n > e.record ? C.arco : C.amarillo, 1, 1);
    }
    // Lo que va del tema.
    const a = alto ? x : g.cx - g.mitad * 0.7, L = alto ? xd - x : g.mitad * 1.4, yb = alto ? y + 32 : g.H - g.yPanel > 28 ? g.H - 6 : m.arriba + 1, v = Math.max(0, Math.min(1, e.t / e.dura)); P.rect(a, yb, L, 3, C.carbon); P.rect(a, yb, L * v, 3, C.rojo); P.rect(a + L * v - 1, yb - 1, 3, 5, C.blanco);
    if (e.grabando) return;
    // Multiplicador, con una lucecita por cada acierto que falta para subir.
    const y1 = alto ? g.yHud + 24 : y + 40, f = p.factor, k = p.multiplicador, c = p.enSolo ? C.arco : MULTI[k], lleno = k === 4 ? 10 : p.racha % 10; P.cartel('×' + f, x, y1, c, 3, 0); P.rect(x - 1, y1 + 29, 51, 6, C.negro); for (let i = 0; i < 10; i++) P.rect(x + i * 5, y1 + 30, 4, 4, i < lleno ? c : C.carbon);
    if (p.racha >= 5) { const t = String(p.racha); P.cartel(t, x, y1 + 40, C.blanco, 1, 0); P.cartel('AL HILO', x + t.length * 8 + 6, y1 + 40, C.gris, 1, 0); }
    // Energía del solo: una columna de luces como la de los equipos.
    const T = 12, w = 20, xv = xd - w, yv = y1 - (alto ? 0 : 6), on = p.enSolo || p.puedeSolo, tit = on && (e.ms / 180 | 0) & 1, enc = Math.round(p.energia * T); P.rect(xv - 3, yv - 3, w + 6, T * 6 + 5, C.negro); P.marco(xv - 3, yv - 3, w + 6, T * 6 + 5, on ? (tit ? C.amarillo : C.rojo) : C.plomo);
    for (let i = 0; i < T; i++) P.rect(xv, yv + (T - 1 - i) * 6, w, 5, i < enc ? (on && tit && !quieto.matches ? C.blanco : i > 8 ? C.rojo : i > 5 ? C.amarillo : C.verde) : i > 8 ? C.brasa : C.noche); P.rect(xv - 6, yv + 6 * 6 - 1, 3, 1, C.blanco);
    P.cartel('SOLO', xd, yv + T * 6 + 6, on ? (tit ? C.amarillo : C.blanco) : C.gris, 1, 1);
    if (p.puedeSolo && !mensaje && !e.demo) P.cartel('TOCÁ EL ESCENARIO', g.cx, g.yFrente + 12, tit ? C.amarillo : C.blanco, 1);
  }
  // Cartel grande en el medio. Los textos largos se parten en renglones.
  function avisar(texto, dura = 1600) { mensaje = texto ? { desde: performance.now(), dura, texto, partes: null } : null; }
  function cartelera(ms) {
    if (!mensaje) return; if (ms - mensaje.desde > mensaje.dura) { mensaje = null; return; } const e = mensaje.texto.length > 34 ? 1 : 2, r = mensaje.partes ||= Pantalla.renglones(mensaje.texto.toUpperCase(), Math.floor((g.W - 12) / 8 / e)), y = Math.round(g.yFrente + (g.yGolpe - g.yFrente) * 0.22), v = ms - mensaje.desde;
    r.forEach((t, i) => Pantalla.cartel(t, g.cx + (quieto.matches ? 0 : Math.max(0, 1 - (v - i * 60) / 160) * g.W), y + i * 12 * e, C.arco + ((i * 2) & 7), e));
  }

  // e: la partida en curso (ver juego.js): { t, ms, vista, partida, pulsos, iPulso, pulsadas, efectos, dura, record, grabando }
  // encima dibuja algo más antes de mostrar el cuadro.
  function dibujar(e, encima) {
    const P = Pantalla, { t, ms, vista, partida: p, pulsos: u } = e, n = g.n, calma = quieto.matches, b0 = u[e.iPulso] ?? 0, b1 = u[e.iPulso + 1] ?? b0 + 0.5, fase = Math.max(0, Math.min(1, (t - b0) / (b1 - b0))), golpe = t < b0 || calma ? 0 : Math.exp(-fase * 4.5), animo = Math.min(1, p.racha / 30) * 0.7 + (p.enSolo ? 0.5 : 0.15);
    colores(ms, golpe, p.enSolo); P.poner(fondo); luces(ms, animo, p.enSolo);
    { const s = figura(), k = s.h / 150, lado = e.iPulso & 1 ? 1 : -1; bailar(s, g.cx + (g.conFoto ? s.w * 0.13 : 0), g.yPiso + 5, calma ? 0 : lado * (2.5 + 6 * animo) * k * Math.sin(fase * Math.PI), golpe * (2 + 3 * animo) * k, calma || !g.conFoto ? 0 : golpe * (0.05 + 0.2 * animo)); }
    gente.forEach((f, i) => P.sprite(f.s, -f.R * 2 + (calma ? 0 : Math.sin(ms / 900 + i) * f.R * 0.5), f.y - (calma ? 0 : golpe * f.R * (0.25 + animo * 0.9) * (i & 1 ? 1 : 0.7))));
    mastil(e);
    // Botones; las púas pasan por arriba.
    for (let c = 0; c < n; c++) { const s = Arte.boton(g.wBoton, !!e.pulsadas[c]), x = g.cx + xCarril(c) * g.mitad, y = Math.round(g.yGolpe + g.alza - (s.h - g.wBoton * 0.31)); P.sprite(s, x - s.w / 2, y, e.pulsadas[c] ? TONOS.encendido[c] : TONOS.boton[c]); if (conTeclado.matches) P.centro(LETRAS[c], x, g.yGolpe - 8 + (e.pulsadas[c] ? g.alza - 1 : 0), C.negro, 2); }
    // Notas, de atrás para adelante.
    let fin = p.desde; while (fin < p.notas.length && p.notas[fin].t - t < vista * 0.99) fin++; let ini = Math.max(0, p.desde - 1); while (ini > 0 && p.notas[ini].t > t - 5) ini--;
    for (let i = fin - 1; i >= ini; i--) {
      const nota = p.notas[i], d = (nota.t - t) / vista, activa = p.activas.get(nota.c) === nota, perdida = nota.estado === Motor.PERDIDA, tocada = nota.estado === Motor.TOCADA;
      if (nota.d && !(tocada && !activa)) { const cola = Math.min(0.99, (nota.t + nota.d - t) / vista), d1 = activa ? 0 : Math.max(-0.085, d); if (cola > d1) larga(e, nota, d1, cola, activa, perdida); }
      if (tocada || d < -0.085) continue; const s = 1 / (1 + K * d), q = Arte.pua(g.carril * s * 0.94), x = g.cx + xCarril(nota.c) * g.mitad * s; P.sprite(q, x - q.w / 2, yDe(d) - q.h * 0.55 - g.alza * s * 0.5, perdida ? TONOS.perdida : p.enSolo ? TONOS.solo[nota.c] : TONOS.nota[nota.c], d > 0.95, g.yFrente + 7);
    }
    golpes(e);
    // Tablero de la máquina.
    if (g.yPanel < g.H) { P.rect(0, g.yPanel, g.W, g.H - g.yPanel, C.negro); P.rect(0, g.yPanel, g.W, 1, C.gris); P.rect(0, g.yPanel + 4, g.W, 4, C.rojo); P.rect(0, g.yPanel + 9, g.W, 4, C.naranja); P.rect(0, g.yPanel + 14, g.W, 4, C.amarillo); if (g.H - g.yPanel > 60) P.centro('GABY ZERO', g.cx, g.yPanel + 30, C.vino, 2); }
    marcadores(e); cartelera(ms); if (e.lema && !mensaje) e.lema.split('|').forEach((l, i) => P.cartel(l, g.cx, g.yFrente + 34 + i * 14, C.blanco, 1)); encima?.();
    P.mostrar();
  }
  // Baja la luz de lo último que se dibujó, para poner algo encima.
  function apagar() { Pantalla.trama(0, 0, Pantalla.W, Pantalla.H, C.negro); Pantalla.mostrar(); }
  globalThis.Escena = { medir, dibujar, carrilEn, enEscenario, avisar, apagar, colores, rayos, bailar, miles };
})();
