// Fondos de los menús: la marquesina, el casete que se rebobina mientras carga y el escenario del final.
(function () {
  const { C } = Pantalla, quieto = matchMedia('(prefers-reduced-motion: reduce)'); let canvas, margen, g = null, fondo = null, tipo = '', d = {}, nuevo = true;
  const medidas = () => { Pantalla.abrir(canvas); const { W, H, escala } = Pantalla, q = margen(); return { W, H, alto: H > W * 1.05, m: { arriba: Math.ceil(q.arriba / escala), der: Math.ceil(q.der / escala), abajo: Math.ceil(q.abajo / escala), izq: Math.ceil(q.izq / escala) } }; };
  function entrar(cv, m, cual, datos = {}) { canvas = cv; margen = m; tipo = cual; d = datos; armar(); Maquina.poner(cuadro); }
  function armar() { g = medidas(); Pantalla.limpiar(C.negro); ({ menu: armarMenu, carga: armarCarga, final: armarFinal, gira: armarGira, liso: () => {} })[tipo](); fondo = Pantalla.copia(); nuevo = true; }
  const bombitas = (y, x0, x1) => { for (let x = x0, k = 0; x < x1; x += 8, k++) Pantalla.rect(x, y, 3, 3, C.bombita + (k & 3)); };

  // ---------- Marquesina ----------
  // Alto en puntos; la página deja ese lugar libre arriba de la lista.
  const altoMarquesina = () => { const e = Pantalla.escala, h = Pantalla.H; return h > 420 ? 78 : 0; };
  function armarMenu() {
    const P = Pantalla, h = altoMarquesina(); g.h = h; if (!h) return; const y0 = g.m.arriba, w = g.alto ? g.W : g.W; g.cx = w * 0.8; Escena.rayos(g.cx, y0 + h * 0.62, 0, y0 + h); g.logo = Arte.logo(Math.min(150, Math.round(w * 0.5)));
    P.rect(0, y0 + h, g.W, 8, C.negro); P.rect(0, y0 + h, g.W, 1, C.oro); bombitas(y0 + h + 3, 2, g.W); P.rect(0, y0 + h + 8, g.W, 1, C.oro);
  }
  function menu(ms) {
    const P = Pantalla; if (!g.h) return; const pulso = 60000 / 112, k = Math.floor(ms / pulso), f = ms / pulso - k, golpe = quieto.matches ? 0 : Math.exp(-f * 4.5), y = g.m.arriba + g.h; Escena.colores(ms, golpe, false);
    const s = Arte.gaby('show', 64) || Arte.guitarra(64); Escena.bailar(s, g.cx + (Arte.hayFotos() ? 8 : 0), y + 1, quieto.matches ? 0 : (k & 1 ? 1 : -1) * 3 * Math.sin(f * Math.PI), golpe * 2, golpe * 0.16); P.sprite(g.logo, Math.round(g.W * 0.31 - g.logo.w / 2) + 2, y - g.h + Math.round((g.h - g.logo.h) / 2));
  }

  // ---------- Casete ----------
  function armarCarga() {
    const P = Pantalla, w = 196, h = 124, x = Math.round((g.W - w) / 2), y = Math.round((g.H - h) / 2 - (g.alto ? 40 : 24)); Object.assign(g, { x, y, w, h });
    P.rect(x + 2, y, w - 4, h, C.carbon); P.rect(x, y + 2, w, h - 4, C.carbon); P.marco(x + 2, y + 2, w - 4, h - 4, C.plomo); for (const [a, b] of [[7, 7], [w - 11, 7], [7, h - 11], [w - 11, h - 11]]) { P.rect(x + a, y + b, 4, 4, C.negro); P.rect(x + a + 1, y + b + 1, 2, 2, C.gris); }
    P.rect(x + 16, y + 10, w - 32, 84, C.crema); P.rect(x + 16, y + 40, w - 32, 7, C.rojo); P.rect(x + 16, y + 47, w - 32, 7, C.naranja); P.rect(x + 16, y + 54, w - 32, 7, C.amarillo); P.rect(x + 16, y + 61, w - 32, 7, C.crema);
    P.rect(x + 21, y + 14, 11, 11, C.negro); P.texto('A', x + 23, y + 16, C.crema); if (P.renglones(d.titulo, 16).length < 3) { P.rect(x + 36, y + 24, w - 58, 1, C.azul); P.rect(x + 36, y + 36, w - 58, 1, C.azul); } { const r = P.renglones(d.titulo.toUpperCase(), 16); r.slice(0, 3).forEach((t, i) => P.texto(t, x + 38, y + (r.length > 2 ? 12 + i * 9 : 15 + i * 12), C.tinta)); }
    P.rect(x + 36, y + 46, w - 72, 36, C.negro); P.marco(x + 35, y + 45, w - 70, 38, C.plomo); P.poligono([[x + 36, y + h - 2, x + 46, y + h - 24, x + w - 46, y + h - 24, x + w - 36, y + h - 2]], C.noche); P.rect(x + 62, y + h - 14, 5, 5, C.negro); P.rect(x + w - 67, y + h - 14, 5, 5, C.negro); P.texto('C-60', x + w - 54, y + 85, C.sangre); P.texto('TIPO I', x + 21, y + 85, C.plomo);
  }
  function carga(ms) {
    const P = Pantalla, v = Math.max(0, Math.min(1, d.avance ?? 0)), { x, y, w, h } = g, cy = y + 64, giro = quieto.matches ? 0 : ms / 130; Escena.colores(ms, 0, false);
    const ventana = (cx, r) => { P.elipse(cx, cy, r, Math.min(17, r), C.cobre); P.elipse(cx, cy, r - 1, Math.min(16, r - 1), C.brasa); };
    ventana(x + 62, 26 - v * 12); ventana(x + w - 62, 14 + v * 12);
    for (const cx of [x + 62, x + w - 62]) { P.elipse(cx, cy, 10, 10, C.blanco); P.elipse(cx, cy, 7, 7, C.negro); for (let k = 0; k < 6; k++) { const a = giro + k * Math.PI / 3; P.rect(cx + Math.cos(a) * 6 - 1, cy + Math.sin(a) * 6 - 1, 3, 3, C.blanco); } }
    const T = 20, a = Math.round(g.W / 2 - T * 4), b = y + h + 20, n = Math.round(v * T); P.marco(a - 3, b - 3, T * 8 + 5, 14, C.plomo); for (let i = 0; i < T; i++) P.rect(a + i * 8, b, 7, 8, i < n ? (i > 16 ? C.rojo : i > 12 ? C.amarillo : C.verde) : i === n && (ms / 200 | 0) & 1 ? C.gris : C.noche);
    P.centro(d.texto || 'REBOBINANDO LA CINTA', g.W / 2, b + 22, C.blanco); if (d.avance != null) P.centro(Math.round(v * 100) + ' %', g.W / 2, b + 38, C.amarillo, 2);
  }

  // ---------- Final ----------
  const altoArte = () => { const { W, H } = Pantalla; return H > W * 1.05 ? Math.round(H * (H < 520 ? 0.27 : 0.36)) : 0; };
  // d: { estrellas }. La página ocupa la parte de abajo.
  function armarFinal() {
    const P = Pantalla, h = altoArte() || g.H, piso = h - 10; g.piso = piso; g.cx = g.alto ? g.W / 2 : g.W * 0.2 + g.m.izq * 0.5; g.h = h; Escena.rayos(g.cx, piso - 80, 0, piso);
    P.rect(0, piso, g.W, h - piso, C.brasa); P.rect(0, piso, g.W, 1, C.oro); if (g.alto) { P.rect(0, h, g.W, g.H - h, C.negro); P.rect(0, h, g.W, 1, C.oro); bombitas(h + 3, 2, g.W); }
  }
  function final(ms) {
    const n = d.estrellas ?? 0, pose = n >= 4 ? 'show' : n >= 2 ? 'gorra' : 'parado', alto = g.piso - g.m.arriba - 4, s = Arte.gaby(pose, alto) || Arte.guitarra(Math.min(120, alto)), pulso = 540, k = Math.floor(ms / pulso), f = ms / pulso - k, golpe = quieto.matches ? 0 : Math.exp(-f * 4.5); Escena.colores(ms, golpe, n >= 4);
    const fiesta = n >= 4 && !quieto.matches; Escena.bailar(s, g.cx + (n >= 4 && Arte.hayFotos() ? s.w * 0.13 : 0), g.piso + 4, fiesta ? (k & 1 ? 1 : -1) * 7 * Math.sin(f * Math.PI) : 0, golpe * (fiesta ? 4 : 1), fiesta ? golpe * 0.2 : 0);
    if (fiesta) for (let i = 0; i < 26; i++) { const v = (ms / 1000 * (40 + i * 37 % 30) + i * 53) % (g.piso + 10), x = (i * 97 + Math.sin(ms / 400 + i) * 6) % g.W; Pantalla.rect(x, v, 2, (ms / 120 + i | 0) & 1 ? 3 : 1, C.cuerda + (i % 5) * 4 + 1); }
  }

  // La gira: él espera abajo, en el borde del escenario, si queda lugar. d: { solo, techo, cx }
  function armarGira() { g.piso = g.H - g.m.abajo - 12; }
  function gira(ms) { Escena.colores(ms, 0, false); const lugar = g.piso - (d.techo ?? g.H) - 10, s = lugar >= 100 && Arte.hayFotos() && (lugar >= 150 ? Arte.gaby('gorra', 150) : Arte.gaby('show', lugar)); if (!s || !d.solo) return; Pantalla.rect(0, g.piso, g.W, 8, C.brasa); Pantalla.rect(0, g.piso, g.W, 1, C.oro); Pantalla.rect(0, g.piso + 7, g.W, 1, C.oro); bombitas(g.piso + 10, 2, g.W); Escena.bailar(s, d.cx ?? g.W / 2, g.piso + 4, 0, quieto.matches ? 0 : (Math.sin(ms / 420) + 1) * 0.8, 0); }

  const PINTAR = { menu, carga, final, gira, liso: () => {} };
  function cuadro(ms) { if (tipo === 'liso' && !nuevo) return; nuevo = false; Pantalla.poner(fondo); PINTAR[tipo](ms); Pantalla.mostrar(); }
  globalThis.Fondos = { entrar, poner: x => Object.assign(d, x), salir: () => Maquina.sacar(cuadro), acomodar: () => { if (Maquina.es(cuadro)) armar(); }, activo: () => Maquina.es(cuadro), altoMarquesina, altoArte };
})();
