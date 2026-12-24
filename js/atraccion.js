// Modo atracción: lo que muestra la máquina mientras espera una ficha. Título, tabla de los mejores y demostración, en ronda.
(function () {
  const { C, pal, num } = Pantalla, DURA = { titulo: 9500, tabla: 8500, demo: 15000 }, RONDA = ['titulo', 'tabla', 'titulo', 'demo'];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)'), LOGO = ['ffffff', 'ffffbb', 'ffff66', 'ffee00', 'ffdd00', 'ffbb00', 'ff9900', 'ff7700', 'ff5500', 'ff3300', 'ee1100', 'cc0000', 'aa0000', '880000', 'bb1100', 'ff5500'].map(num), FILAS = [C.blanco, C.amarillo, C.oro, C.naranja, C.rojo, C.rosa, C.cian, C.azul, C.verde, C.gris];
  let canvas = null, margen = null, datos = null, i = 0, desde = 0, llego = 0, primera = true, fondo = null, g = null, partida = null, ficha = 0;

  // d: { record, ultimo, tabla: [{ nombre, puntos, titulo }] }. Se puede actualizar mientras está andando.
  function entrar(cv, m, d) { canvas = cv; margen = m; datos = d; i = 0; ficha = 0; desde = llego = performance.now(); armar(); Maquina.poner(cuadro); }
  const actualizar = d => { datos = d; };
  function salir() { Maquina.sacar(cuadro); partida = null; primera = false; }
  const activa = () => Maquina.es(cuadro);

  function armar() {
    if (RONDA[i] === 'demo') { armarDemo(); return; }
    Pantalla.abrir(canvas); const P = Pantalla, { W, H, escala } = P, q = margen(), m = { arriba: Math.max(4, Math.ceil(q.arriba / escala)) + 5, der: Math.ceil(q.der / escala) + 8, abajo: Math.ceil(q.abajo / escala) + 4, izq: Math.ceil(q.izq / escala) + 8 }, alto = H > W * 1.05;
    g = { W, H, m, alto }; P.limpiar(C.negro); if (RONDA[i] === 'tabla') { fondo = P.copia(); return; }
    if (!alto) m.arriba += 3; const y0 = m.arriba + 24, piso = H - m.abajo - (alto ? 76 : 14), util = W - m.izq - m.der;
    g.logo = Arte.logo(Math.round(alto ? Math.min(util + 6, (H - y0) * 0.62) : Math.min(util * 0.5, (piso - y0 - 58) * 1.5))); g.piso = piso; g.y0 = y0;
    g.xLogo = alto ? Math.round((W - g.logo.w) / 2) : m.izq; g.yLogo = y0 + (alto ? 6 : 0); g.xGaby = alto ? W / 2 : Math.round((m.izq + g.logo.w + W - m.der) / 2); g.altoGaby = alto ? piso - g.yLogo - g.logo.h + 26 : piso - y0 + 4; g.xTexto = alto ? W / 2 : m.izq + g.logo.w / 2; g.yTexto = alto ? piso + 23 : piso - 48;
    Escena.rayos(g.xGaby, piso - g.altoGaby * 0.58, y0, piso);
    P.rect(0, y0 - 5, W, 5, C.negro); for (let x = 2, k = 0; x < W; x += 8, k++) P.rect(x, y0 - 4, 3, 3, C.bombita + (k & 3));
    // Escenario
    for (let y = piso; y < piso + 8; y++) for (let x = 0; x < W; x++) P.punto(x, y, y === piso ? C.oro : Math.floor((x - g.xGaby) / (12 + (y - piso) * 1.5) + 64) & 1 ? C.vino : C.brasa); P.rect(0, piso + 8, W, 1, C.oro); for (let x = 2, k = 3; x < W; x += 8, k += 3) P.rect(x, piso + 11, 3, 3, C.bombita + (k & 3));
    if (!alto) P.rect(0, piso + 9, W, H, C.negro);
    fondo = P.copia();
  }

  const sale = v => 1 - (1 - Math.max(0, Math.min(1, v))) ** 3;                  // arranca rápido y frena
  function brillo(ms) { const p = quieto.matches ? -9 : (ms / 42) % 78 - 4; for (let k = 0; k < 16; k++) pal[C.logo + k] = Math.abs(k - p) < 1.6 ? LOGO[0] : LOGO[k]; }
  function titulo(t, ms) {
    const P = Pantalla, { alto } = g, calma = quieto.matches, e = primera && i === 0 && !calma ? t : 99999; Escena.colores(ms, 0, false); brillo(ms); P.poner(fondo);
    const s = Arte.gaby('tapa', g.altoGaby) || Arte.guitarra(Math.min(190, g.altoGaby)), foto = Arte.hayFotos(); if (foto && !g.vino) g.vino = ms; const sube = calma ? 1 : sale((ms - (foto ? Math.max(g.vino, llego + 350) : llego)) / 520);
    if (e > 250) { Escena.bailar(s, g.xGaby + (foto ? s.w * 0.1 : 0), Math.round(g.piso + 5 + (1 - sube) * s.h), 0, calma ? 0 : (Math.sin(ms / 420) + 1) * 0.9, 0); if (sube < 1) { P.rect(0, g.piso + 9, g.W, g.H, C.negro); } }
    if (alto) { P.rect(0, g.piso + 8, g.W, g.H - g.piso - 8, C.negro); P.rect(0, g.piso + 8, g.W, 1, C.oro); for (let x = 2, k = 3; x < g.W; x += 8, k += 3) P.rect(x, g.piso + 11, 3, 3, C.bombita + (k & 3)); }
    P.sprite(g.logo, g.xLogo, g.yLogo - (1 - sale(e / 480)) * (g.logo.h + 80), null, false, g.y0);
    pedir(g.xTexto, g.yTexto, ms); const y = alto ? g.H - g.m.abajo - 22 : g.yTexto + 22; P.cartel('© 1981 GABY ZERO', g.xTexto, y, C.blanco, 1); P.cartel('INDUSTRIA ARGENTINA', g.xTexto, y + 12, C.cian, 1);
  }
  function pedir(x, y, ms) { const P = Pantalla; if (ficha) P.cartel('¡CRÉDITO 1!', x, y, C.arco, 2); else if ((ms / 480 | 0) % 3 < 2) P.cartel('PONÉ UNA FICHA', x, y, C.amarillo, 2); }
  function tabla(t, ms) {
    const P = Pantalla, { W, H, m, alto } = g, l = datos.tabla, y0 = m.arriba + (alto ? 46 : 26), paso = Math.min(alto ? 34 : 24, Math.floor((H - y0 - 24 - m.abajo - (alto ? 60 : 34)) / l.length)), doble = paso >= 20; Escena.colores(ms, 0, false); P.poner(fondo);
    P.centro('LOS MEJORES', W / 2, y0, C.arco, 2); const x = Math.round(W / 2 - 96);
    l.forEach((r, k) => { const v = quieto.matches ? 1 : sale((t - 250 - k * 90) / 260), y = y0 + (alto ? 28 : 23) + k * paso, d = (1 - v) * W, p = Escena.miles(r.puntos); P.texto((k + 1) + 'º', x + (k < 9 ? 8 : 0) + d, y, FILAS[k]); P.texto(p, x + 96 - p.length * 8 + d, y, FILAS[k]); P.texto(r.nombre, x + 112 + d, y, FILAS[k]); if (doble && r.titulo) P.texto(corto(r.titulo, 20), x + 32 + d, y + 11, C.plomo); });
    pedir(W / 2, H - m.abajo - (alto ? 26 : 18), ms);
  }
  const corto = (s, n) => s.length > n ? s.slice(0, n - 1).trim() + '…' : s;

  // Una partida que se toca sola, sin sonido.
  function armarDemo() {
    const az = Arte.azarDe(77), notas = [], pulsos = Array.from({ length: 60 }, (_, k) => k * 0.5); for (let k = 2; k < 58; k++) if (az() < 0.82) { const larga = az() < 0.18; notas.push({ t: k * 0.5, c: Math.floor(az() * 3), d: larga ? 0.9 : 0 }); if (larga) k += 2; }
    partida = { partida: new Motor.Partida(notas, { ventana: 0.17 }), pulsos, iPulso: 0, pulsadas: [false, false, false, false, false], suelta: [0, 0, 0], efectos: [], vista: 2.2, dura: 30, record: datos.record, demo: true, t: 0, ms: 0 }; partida.partida.energia = 0.2;
    Escena.medir(canvas, 3, margen()); Escena.avisar('');
  }
  function demo(tt, ms) {
    const j = partida, t = tt / 1000, p = j.partida; for (let k = p.desde; k < p.notas.length && p.notas[k].t <= t; k++) { const n = p.notas[k]; if (n.estado) continue; p.tocar(n.c, t); j.pulsadas[n.c] = true; j.suelta[n.c] = t + Math.max(0.12, n.d); j.efectos.push({ c: n.c, ms, perfecta: k % 4 > 0 }); }
    for (let c = 0; c < 3; c++) if (j.pulsadas[c] && t > j.suelta[c]) { j.pulsadas[c] = false; p.soltar(c, t); } if (t > 8.2 && !p.enSolo && p.energia >= 0.5) p.activarSolo();
    p.avanzar(t); while (j.iPulso < 58 && j.pulsos[j.iPulso + 1] <= t) j.iPulso++; j.t = t; j.ms = ms; j.lema = t < 6 ? 'TOCÁ EL BOTÓN|CUANDO LLEGA LA PÚA' : ''; Escena.dibujar(j, () => { if ((ms / 480 | 0) % 3 < 2 || ficha) Pantalla.cartel(ficha ? '¡CRÉDITO 1!' : 'PONÉ UNA FICHA', Pantalla.W / 2, Pantalla.H - Math.ceil(margen().abajo / Pantalla.escala) - 24, ficha ? C.arco : C.amarillo, 2); });
  }

  function cuadro(ms) {
    let t = ms - desde; if (t > DURA[RONDA[i]] && !ficha) { i = (i + 1) % RONDA.length; primera = false; desde = ms; t = 0; armar(); }
    const s = RONDA[i]; if (s === 'demo') { demo(t, ms); return; } (s === 'titulo' ? titulo : tabla)(t, ms);
    const P = Pantalla, { W, m } = g, y = m.arriba - 4, r = Escena.miles(datos.record), u = datos.ultimo ? Escena.miles(datos.ultimo) : '00';
    P.texto('1UP', m.izq + 8, y, (ms / 400 | 0) & 1 ? C.rojo : C.negro); P.texto(u, m.izq, y + 10, C.blanco); P.centro('RÉCORD', W / 2, y, C.rojo); P.centro(r, W / 2, y + 10, C.blanco); P.texto('CRÉDITO', W - m.der - 56, y, C.rojo); P.texto(ficha ? '1' : '0', W - m.der - 8, y + 10, C.blanco);
    P.mostrar();
  }
  globalThis.Atraccion = { entrar, salir, actualizar, activa, ficha: () => { ficha = 1; }, acomodar: () => { if (activa()) armar(); } };
})();
