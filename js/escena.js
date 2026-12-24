// Todo lo que se dibuja: escenario, público, mástil en perspectiva, púas, perilla y vúmetro.
(function () {
  const COLORES = ['#27a350', '#e23a2e', '#f0bd2b', '#2c7be5', '#ef7d22'], LETRAS = 'ASDFG';
  const CREMA = '#eadfc4', NEGRO = '#0d0807', ROJO = '#b3201c', K = 3.4, TITULO = '"Russo One", Impact, sans-serif';
  const quieto = matchMedia('(prefers-reduced-motion: reduce)'), conTeclado = matchMedia('(hover: hover) and (pointer: fine)');
  let cv, g, W = 0, H = 0, geo = null, fondo, filas = [], aro, centro, puas = [], foto = null;

  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const azarDe = s => () => ((s = (s * 16807) % 2147483647) / 2147483647);

  // ---------- Emblema: aro con su nombre y, en el centro, la foto o una guitarra ----------
  function dibujarAro(R) {
    const c = lienzo(R * 2, R * 2), x = c.getContext('2d'); x.translate(R, R);
    x.beginPath(); x.arc(0, 0, R * 0.985, 0, 7); x.arc(0, 0, R * 0.74, 0, 7, true); x.fillStyle = NEGRO; x.fill();
    x.strokeStyle = CREMA; for (const [r, w] of [[0.97, 0.022], [0.75, 0.022]]) { x.lineWidth = R * w; x.beginPath(); x.arc(0, 0, R * r, 0, 7); x.stroke(); }
    x.fillStyle = CREMA; x.font = `${R * 0.155}px ${TITULO}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    const letras = [...'GABY ZERO • GABY ZERO • GABY ZERO • '], anchos = letras.map(l => x.measureText(l).width + R * 0.012), total = anchos.reduce((a, b) => a + b, 0);
    let a = 0; letras.forEach((l, i) => { const paso = anchos[i] / total * Math.PI * 2; x.save(); x.rotate(a + paso / 2); x.fillText(l, 0, -R * 0.855); x.restore(); a += paso; });
    return c;
  }
  function guitarra(x) {
    x.lineJoin = 'round';
    x.beginPath(); x.moveTo(-18, -52); x.bezierCurveTo(-22, -66, -34, -94, -50, -88); x.bezierCurveTo(-64, -82, -56, -56, -48, -38);
    x.bezierCurveTo(-42, -22, -46, -10, -56, 8); x.bezierCurveTo(-72, 34, -66, 74, -30, 82); x.bezierCurveTo(-10, 87, 10, 87, 30, 82);
    x.bezierCurveTo(66, 74, 72, 34, 56, 8); x.bezierCurveTo(46, -10, 42, -22, 47, -38); x.bezierCurveTo(52, -54, 56, -74, 45, -77); x.bezierCurveTo(32, -80, 22, -64, 18, -52); x.closePath();
    x.fillStyle = CREMA; x.fill(); x.strokeStyle = NEGRO; x.lineWidth = 5; x.stroke();
    x.beginPath(); x.moveTo(-24, -44); x.bezierCurveTo(-34, -20, -30, 10, -38, 30); x.bezierCurveTo(-10, 40, 26, 50, 42, 36); x.bezierCurveTo(38, 6, 30, -20, 24, -44); x.closePath(); x.fillStyle = NEGRO; x.fill();
    x.beginPath(); x.moveTo(-8, -222); x.lineTo(-15, -234); x.lineTo(-17, -284); x.lineTo(4, -294); x.lineTo(13, -272); x.lineTo(9, -236); x.lineTo(8, -222); x.closePath(); x.fillStyle = CREMA; x.fill(); x.lineWidth = 4; x.stroke();
    x.fillStyle = NEGRO; x.fillRect(-9, -224, 18, 186);
    x.strokeStyle = CREMA; x.lineWidth = 1.6; for (let i = 0, y = -214; i < 14; i++) { x.beginPath(); x.moveTo(-8, y); x.lineTo(8, y); x.stroke(); y += 17 * 0.955 ** i; }
    x.fillStyle = CREMA; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(-22, -242 - i * 8, 3.2, 0, 7); x.fill(); }
    for (const y of [-28, -6, 16]) { x.fillStyle = CREMA; x.fillRect(-17, y, 34, 9); }
    x.fillRect(-19, 44, 38, 11); x.fillStyle = ROJO; for (const [a, b] of [[36, 50], [42, 64], [30, 68]]) { x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(179,32,28,.85)'; x.lineWidth = 0.9; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(-6 + i * 2.4, -224); x.lineTo(-13 + i * 5.2, 48); x.stroke(); }
  }
  function dibujarCentro(R) {
    const c = lienzo(R * 2, R * 2), x = c.getContext('2d'); x.translate(R, R); x.beginPath(); x.arc(0, 0, R * 0.76, 0, 7); x.clip();
    x.fillStyle = ROJO; x.fillRect(-R, -R, R * 2, R * 2); x.fillStyle = '#7c1213';
    for (let i = 0; i < 28; i += 2) { const a = i / 28 * Math.PI * 2; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, R, a, a + Math.PI / 14); x.fill(); }
    if (foto) x.drawImage(foto, -R * 0.76, -R * 0.76, R * 1.52, R * 1.52);
    else { x.rotate(0.62); const e = R / 275; x.scale(e, e); x.translate(0, 105); guitarra(x); }
    return c;
  }
  // Foto en dos tonos (negro y crema), como la gráfica del disco. A mano porque Safari no soporta ctx.filter.
  function ponerFoto(img, tal) {
    if (!img) foto = null;
    else if (tal) foto = img;   // el retrato oficial ya viene con su gráfica
    else {
      const L = 520, c = lienzo(L, L), x = c.getContext('2d'), w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, e = L / Math.min(w, h);
      x.drawImage(img, (L - w * e) / 2, Math.min(0, (L - h * e) * 0.3), w * e, h * e);
      const d = x.getImageData(0, 0, L, L), p = d.data;
      for (let i = 0; i < p.length; i += 4) { let v = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / 255; v = Math.min(1, Math.max(0, (v - 0.5) * 1.45 + 0.52)); p[i] = 13 + 221 * v; p[i + 1] = 8 + 215 * v; p[i + 2] = 7 + 189 * v; }
      x.putImageData(d, 0, 0); foto = c;
    }
    centro = null;
  }
  function emblema(cAro, cCentro) { const R = cAro.width / 2; cAro.getContext('2d').clearRect(0, 0, R * 2, R * 2); cAro.getContext('2d').drawImage(dibujarAro(R), 0, 0); const x = cCentro.getContext('2d'); x.clearRect(0, 0, R * 2, R * 2); x.drawImage(dibujarCentro(R), 0, 0); }

  // ---------- Púas ----------
  function trazoPua(x, r) { x.beginPath(); x.moveTo(0, r * 0.6); x.bezierCurveTo(-r * 0.24, r * 0.6, -r * 0.62, -r * 0.06, -r * 0.6, -r * 0.32); x.bezierCurveTo(-r * 0.57, -r * 0.55, -r * 0.2, -r * 0.57, 0, -r * 0.57); x.bezierCurveTo(r * 0.2, -r * 0.57, r * 0.57, -r * 0.55, r * 0.6, -r * 0.32); x.bezierCurveTo(r * 0.62, -r * 0.06, r * 0.24, r * 0.6, 0, r * 0.6); x.closePath(); }
  function hacerPua(color, letra, borde = CREMA) {
    const c = lienzo(200, 150), x = c.getContext('2d'); x.translate(100, 66); x.scale(1, 0.68); const r = 150;
    x.save(); x.translate(0, 18); trazoPua(x, r); x.fillStyle = 'rgba(0,0,0,.75)'; x.fill(); x.restore();
    trazoPua(x, r); x.fillStyle = borde; x.fill(); trazoPua(x, r * (borde === CREMA ? 0.86 : 0.7)); const d = x.createLinearGradient(0, -80, 0, 90); d.addColorStop(0, color); d.addColorStop(1, color); x.fillStyle = d; x.fill();
    x.save(); trazoPua(x, r * 0.86); x.clip(); x.fillStyle = 'rgba(255,255,255,.26)'; x.beginPath(); x.ellipse(-14, -62, 70, 30, -0.12, 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.ellipse(0, 82, 80, 46, 0, 0, 7); x.fill(); x.restore();
    if (letra) { x.fillStyle = NEGRO; x.font = `62px ${TITULO}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(letra, 0, -8); }
    return c;
  }

  // ---------- Escenario ----------
  function hacerFondo() {
    fondo = lienzo(W, H); const x = fondo.getContext('2d'), a = azarDe(11);
    const d = x.createLinearGradient(0, 0, 0, H); d.addColorStop(0, '#160607'); d.addColorStop(0.42, '#4d0c0e'); d.addColorStop(0.62, '#7a1714'); d.addColorStop(0.8, '#4a0e0d'); d.addColorStop(1, '#120606'); x.fillStyle = d; x.fillRect(0, 0, W, H);
    const lado = Math.max(74, Math.min(W / 5, H * 0.15)), n = Math.ceil(W / lado) + 1, x0 = (W - n * lado) / 2, y0 = H * 0.5 - lado * 2.28;
    for (let i = 0; i < n; i++) {
      const px = x0 + i * lado, m = lado * 0.03;
      const caja = (y, h) => { x.fillStyle = '#120d0c'; x.fillRect(px + m, y, lado - m * 2, h); x.strokeStyle = 'rgba(234,223,196,.42)'; x.lineWidth = Math.max(1, lado * 0.014); x.strokeRect(px + lado * 0.09, y + lado * 0.07, lado * 0.82, h - lado * 0.14); };
      for (const f of [0, 1]) { const y = y0 + lado * 0.36 + f * lado * 0.97; caja(y, lado * 0.94); x.fillStyle = 'rgba(234,223,196,.10)'; const p = lado / 15; for (let u = 2; u < 13; u++) for (let v = 2; v < 13; v++) x.fillRect(px + u * p + p * 0.3, y + v * p, p * 0.42, p * 0.42); }
      caja(y0, lado * 0.33); x.fillStyle = CREMA; x.globalAlpha = 0.7; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(px + lado * (0.2 + k * 0.095), y0 + lado * 0.165, lado * 0.025, 0, 7); x.fill(); } x.globalAlpha = 1;
      x.fillStyle = a() > 0.25 ? '#ff4a32' : '#5a1712'; x.beginPath(); x.arc(px + lado * 0.82, y0 + lado * 0.165, lado * 0.03, 0, 7); x.fill();
    }
    const s = x.createLinearGradient(0, y0, 0, H * 0.62); s.addColorStop(0, 'rgba(20,4,5,.15)'); s.addColorStop(1, 'rgba(110,20,17,.72)'); x.fillStyle = s; x.fillRect(0, y0, W, H * 0.62 - y0);
    filas = [[0.565, 0.02, '#4a0f0f'], [0.68, 0.029, '#260909'], [0.83, 0.042, '#0d0505']].map(([y, r, color], k) => {
      const R = r * H, alto = R * 5.4 + H * (1 - y) * (k === 2 ? 1 : 0.6), c = lienzo(W + R * 4, alto), q = c.getContext('2d'), az = azarDe(31 + k * 17); q.fillStyle = q.strokeStyle = color; q.lineCap = 'round';
      for (let px = 0; px < W + R * 4; px += R * (1.9 + az() * 0.7)) {
        const by = R * (4.1 + az() * 0.7); q.beginPath(); q.arc(px, by, R * (0.86 + az() * 0.2), 0, 7); q.fill(); q.beginPath(); q.ellipse(px, by + R * 2.5, R * 1.5, R * 1.7, 0, 0, 7); q.fill();
        if (az() > 0.52) { const l = az() > 0.5 ? 1 : -1, hx = px + l * R * (1 + az() * 0.5), hy = by - R * (2 + az() * 0.9); q.lineWidth = R * 0.52; q.beginPath(); q.moveTo(px + l * R * 0.9, by + R * 1.6); q.lineTo(hx, hy); q.stroke(); q.beginPath(); q.arc(hx, hy, R * 0.42, 0, 7); q.fill(); if (az() > 0.45) { q.lineWidth = R * 0.2; for (const dx of [-0.3, 0.3]) { q.beginPath(); q.moveTo(hx + dx * R, hy); q.lineTo(hx + dx * R * 1.25, hy - R * 0.92); q.stroke(); } } }
      }
      q.fillRect(0, R * 7, W + R * 4, alto); return { c, y: y * H - R * 4.6, R };
    });
  }

  function medir(canvas, carriles, margen) {
    cv = canvas; const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = carriles, alto = H > W * 1.05, mitad = Math.min(W * (0.385 + 0.02 * n), H * 0.46 * (0.6 + 0.08 * n)), cx = W / 2, yHit = H * (alto ? 0.79 : 0.83) - margen.abajo * 0.5, yv = alto ? H * 0.05 + margen.arriba * 0.6 : -H * 0.02;
    const costado = !alto && W / 2 - mitad > 190, vw = costado ? 170 : Math.min(124, W * 0.31), vh = vw * 0.66;
    geo = { n, cx, mitad, yHit, yv, alto,
      vu: costado ? { x: cx + mitad * 1.08 + 14, y: yHit - vh * 0.7, w: vw, h: vh } : { x: W - vw - 12 - margen.der, y: margen.arriba + 84, w: vw, h: vh },
      perilla: costado ? { x: cx - mitad * 1.08 - 78, y: yHit - 22, r: 50 } : { x: 12 + margen.izq + 40, y: margen.arriba + 84 + vh / 2 - 6, r: 32 },
      aroR: alto ? Math.min(W * 0.2, H * 0.12) : H * 0.2, aroY: alto ? margen.arriba + H * 0.225 : H * 0.25 };
    hacerFondo(); aro = dibujarAro(geo.aroR * 1.5); centro = dibujarCentro(geo.aroR * 1.5);
    puas = COLORES.map((c, i) => hacerPua(c, conTeclado.matches ? LETRAS[i] : '')); puas.oro = COLORES.map((c, i) => hacerPua('#fff3cf', conTeclado.matches ? LETRAS[i] : '', c)); puas.gris = hacerPua('#4a423f', '');
  }
  const pt = (x, d) => { const s = 1 / (1 + K * d); return [geo.cx + x * geo.mitad * s, geo.yv + (geo.yHit - geo.yv) * s, s]; };
  const xCarril = c => -1 + (2 * c + 1) / geo.n;
  function franja(x1, x2, d1, d2) { const a = pt(x1, d1), b = pt(x2, d1), c = pt(x2, d2), d = pt(x1, d2); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); }
  function carrilEn(px, py) { if (py < geo.yv + (geo.yHit - geo.yv) * 0.42) return -1; const s = Math.max(0.62, (py - geo.yv) / (geo.yHit - geo.yv)), x = (px - geo.cx) / (geo.mitad * Math.min(1.06, s)); return Math.max(0, Math.min(geo.n - 1, Math.floor((x + 1) / 2 * geo.n))); }
  const enVu = (px, py) => { const v = geo.vu; return px > v.x - 14 && px < v.x + v.w + 14 && py > v.y - 14 && py < v.y + v.h + 14; };

  function vumetro(p, ms) {
    const v = geo.vu, lista = p.puedeSolo, on = p.enSolo; g.save(); g.translate(v.x, v.y);
    if (lista || on) { g.shadowColor = '#ff5a35'; g.shadowBlur = 16 + (quieto.matches ? 0 : Math.sin(ms / 130) * 8); }
    g.fillStyle = NEGRO; g.beginPath(); g.roundRect(0, 0, v.w, v.h, 7); g.fill(); g.shadowBlur = 0;
    g.fillStyle = lista || on ? '#fff0c9' : '#c9bc9c'; g.beginPath(); g.roundRect(4, 4, v.w - 8, v.h - 8, 4); g.fill(); g.beginPath(); g.rect(4, 4, v.w - 8, v.h - 8); g.clip();
    const cx = v.w / 2, cy = v.h * 1.02, R = v.h * 0.72, A = 0.95, an = e => -Math.PI / 2 - A + e * A * 2;
    g.lineWidth = v.h * 0.03; g.strokeStyle = NEGRO; g.beginPath(); g.arc(cx, cy, R, an(0), an(0.5)); g.stroke(); g.lineWidth = v.h * 0.075; g.strokeStyle = ROJO; g.beginPath(); g.arc(cx, cy, R, an(0.5), an(1)); g.stroke();
    g.strokeStyle = NEGRO; g.lineWidth = v.h * 0.034; const a = an(p.energia); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R * 1.1, cy + Math.sin(a) * R * 1.1); g.stroke();
    g.strokeStyle = lista || on ? '#fff0c9' : '#c9bc9c'; g.lineWidth = v.h * 0.09; g.lineJoin = 'round';
    g.fillStyle = lista || on ? ROJO : 'rgba(13,8,7,.62)'; g.font = `${v.h * 0.2}px ${TITULO}`; g.textAlign = 'center'; const txt = on ? '¡SOLO!' : lista ? 'TOCÁ: SOLO' : 'SOLO'; g.strokeText(txt, cx, v.h * 0.8, v.w * 0.86); g.fillText(txt, cx, v.h * 0.8, v.w * 0.86); g.restore();

  }
  function perilla(p) {
    const k = geo.perilla, m = p.multiplicador, an = i => Math.PI * (0.75 + 0.5 * (i - 1)); g.save(); g.translate(k.x, k.y);
    g.fillStyle = NEGRO; g.beginPath(); g.arc(0, 0, k.r * 0.72, 0, 7); g.fill(); g.strokeStyle = p.enSolo ? '#ffb347' : CREMA; g.lineWidth = k.r * 0.07; g.stroke();
    g.strokeStyle = ROJO; g.lineWidth = k.r * 0.13; g.beginPath(); g.arc(0, 0, k.r * 0.86, an(1), an(m === 4 ? 4 : m + (p.racha % 10) / 10)); g.stroke();
    g.font = `${k.r * 0.3}px ${TITULO}`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i <= 4; i++) { g.fillStyle = i <= m ? CREMA : 'rgba(234,223,196,.4)'; g.fillText(i, Math.cos(an(i)) * k.r * 1.17, Math.sin(an(i)) * k.r * 1.17); }
    g.fillStyle = CREMA; g.font = `${k.r * 0.62}px ${TITULO}`; g.fillText('x' + p.factor, 0, k.r * 0.04);
    if (p.racha >= 5) { g.font = `${Math.max(12, k.r * 0.3)}px ${TITULO}`; g.fillText(p.racha + ' seguidas', 0, k.r * 1.55); } g.restore();
  }

  // e: { t, ms, vista, partida, pulsos, pulsadas, efectos, cartel }
  function dibujar(e) {
    const { t, ms, vista, partida: p } = e, n = geo.n, calma = quieto.matches; // e es una copia: iPulso avanza en juego.js
    while (e.iPulso < e.pulsos.length - 2 && e.pulsos[e.iPulso + 1] <= t) e.iPulso++;
    const b0 = e.pulsos[e.iPulso] ?? 0, b1 = e.pulsos[e.iPulso + 1] ?? b0 + 0.5, golpe = t < b0 || calma ? 0 : Math.exp(-Math.min(1, (t - b0) / (b1 - b0)) * 4.5), animo = Math.min(1, p.racha / 30) * 0.7 + (p.enSolo ? 0.5 : 0.15);
    g.drawImage(fondo, 0, 0, W, H);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) { const x0 = W * (0.12 + i * 0.253), a = (calma ? 0 : Math.sin(ms / 2300 + i * 1.9)) * 0.32 + (i - 1.5) * -0.13, L = H * 0.72, x1 = x0 + Math.sin(a) * L, y1 = Math.cos(a) * L, an = H * 0.1, l = g.createLinearGradient(x0, 0, x1, y1), f = (0.1 + 0.2 * golpe * animo + 0.13 * animo).toFixed(3); l.addColorStop(0, p.enSolo ? `rgba(255,205,130,${f})` : `rgba(255,70,45,${f})`); l.addColorStop(1, 'rgba(255,60,40,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(x0 - 5, 0); g.lineTo(x0 + 5, 0); g.lineTo(x1 + an, y1); g.lineTo(x1 - an, y1); g.fill(); }
    g.restore();
    { const R = geo.aroR * (1 + golpe * 0.03 * (0.4 + animo)); g.save(); g.translate(geo.cx, geo.aroY); g.drawImage(centro, -R, -R, R * 2, R * 2); if (!calma) g.rotate(ms / 9000); g.drawImage(aro, -R, -R, R * 2, R * 2); g.restore(); }
    filas.forEach((f, i) => { const salto = calma ? 0 : golpe * f.R * (0.25 + animo * 0.9) * (i % 2 ? 1 : 0.7); g.drawImage(f.c, -f.R * 2 + (calma ? 0 : Math.sin(ms / 900 + i) * f.R * 0.4), f.y - salto); });

    // Mástil
    const yL = pt(0, 1)[1], tapa = g.createLinearGradient(0, yL, 0, geo.yHit); tapa.addColorStop(0, 'rgba(13,8,7,0)'); tapa.addColorStop(0.1, 'rgba(18,10,9,.9)'); tapa.addColorStop(1, p.enSolo ? 'rgba(64,16,10,.96)' : 'rgba(24,14,12,.96)'); franja(-1, 1, 1, -0.09); g.fillStyle = tapa; g.fill();
    const celda = 0.15, k0 = Math.floor((t - vista * 0.09) / celda), borde = [[-1.1, -1.05], [-1.05, -1], [1, 1.05], [1.05, 1.1]];
    franja(-1.1, -1, 0.97, -0.09); g.fillStyle = NEGRO; g.fill(); franja(1, 1.1, 0.97, -0.09); g.fill(); g.fillStyle = p.enSolo ? '#ffd58a' : CREMA;
    for (let k = k0; (k * celda - t) / vista < 0.93; k++) { const d1 = Math.max(-0.09, (k * celda - t) / vista), d2 = ((k + 1) * celda - t) / vista; if (d2 <= d1) continue; g.globalAlpha = Math.min(1, (0.97 - d1) * 5); borde.forEach(([a, b], i) => { if ((k + i) & 1) { franja(a, b, d1, d2); g.fill(); } }); }
    g.globalAlpha = 1;
    for (let i = Math.max(0, e.iPulso - 1); i < e.pulsos.length; i++) { const d = (e.pulsos[i] - t) / vista; if (d > 0.96) break; if (d < -0.07) continue; const a = pt(-1, d), b = pt(1, d); g.globalAlpha = Math.min(1, (1 - d) * 3) * 0.42; g.strokeStyle = CREMA; g.lineWidth = Math.max(1, 3.4 * a[2]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    g.globalAlpha = 1;
    for (let c = 0; c < n; c++) {
      const x = xCarril(c), m = 1 / n;
      if (e.pulsadas[c]) { const l = g.createLinearGradient(0, geo.yHit, 0, geo.yHit - H * 0.3); l.addColorStop(0, COLORES[c] + 'aa'); l.addColorStop(1, COLORES[c] + '00'); g.fillStyle = l; franja(x - m, x + m, 0.5, -0.09); g.fill(); }
      const a = pt(x, 0.97), b = pt(x, -0.09), l = g.createLinearGradient(0, a[1], 0, b[1]); l.addColorStop(0, 'rgba(214,205,190,0)'); l.addColorStop(0.2, 'rgba(214,205,190,.75)'); l.addColorStop(1, 'rgba(236,228,212,.95)'); g.fillStyle = l;
      const gr = (0.0045 + 0.0022 * (n - c)), vib = p.activas.has(c) && !calma ? Math.sin(ms / 9) * 0.006 : 0; franja(x - gr + vib, x + gr + vib, 0.97, -0.09); g.fill();
    }

    // Blancos
    const ancho = geo.mitad * 2 / n;
    for (let c = 0; c < n; c++) { const [x, y] = pt(xCarril(c), 0), r = ancho * 0.78; g.save(); g.translate(x, y); g.scale(1, 0.68); trazoPua(g, r); g.fillStyle = e.pulsadas[c] ? COLORES[c] : 'rgba(8,5,5,.86)'; g.fill(); g.strokeStyle = COLORES[c]; g.lineWidth = Math.max(3, ancho * 0.05); g.stroke(); trazoPua(g, r * 0.5); g.globalAlpha = e.pulsadas[c] ? 0.9 : 0.35; g.strokeStyle = CREMA; g.lineWidth = 2; g.stroke(); g.restore(); }

    // Notas, de atrás para adelante
    let fin = p.desde; while (fin < p.notas.length && p.notas[fin].t - t < vista * 0.98) fin++;
    let ini = Math.max(0, p.desde - 1); while (ini > 0 && p.notas[ini].t > t - 5) ini--;
    for (let i = fin - 1; i >= ini; i--) {
      const nota = p.notas[i], d = (nota.t - t) / vista, x = xCarril(nota.c), activa = p.activas.get(nota.c) === nota, perdida = nota.estado === Motor.PERDIDA, tocada = nota.estado === Motor.TOCADA;
      if (nota.d) { const cola = (nota.t + nota.d - t) / vista, d1 = activa ? 0 : Math.max(-0.09, d), cortada = tocada && !activa; if (cola > d1 && !cortada) { g.globalAlpha = perdida ? 0.3 : activa ? 1 : 0.8; const l = 0.2 / n + (activa && !calma ? Math.sin(ms / 28) * 0.03 / n : 0); g.fillStyle = perdida ? '#5b514d' : p.enSolo || activa ? '#fff0c4' : COLORES[nota.c]; franja(x - l, x + l, Math.min(0.97, cola), d1); g.fill(); } }
      if (tocada || d < -0.085) { g.globalAlpha = 1; continue; }
      const [px, py, s] = pt(x, d), w = ancho * s * 1.02, h = w * 0.75; g.globalAlpha = Math.min(1, (1 - d) * 6) * (perdida ? 0.4 : 1); g.drawImage(perdida ? puas.gris : p.enSolo ? puas.oro[nota.c] : puas[nota.c], px - w / 2, py - h * 0.45, w, h); g.globalAlpha = 1;
    }

    // Chispas al acertar
    for (let i = e.efectos.length - 1; i >= 0; i--) {
      const f = e.efectos[i], v = (ms - f.ms) / 380; if (v >= 1) { e.efectos.splice(i, 1); continue; }
      const [x, y] = pt(xCarril(f.c), 0), r = ancho * (0.8 + v * 0.55), col = f.perfecta ? '#fff3cf' : COLORES[f.c]; g.save(); g.translate(x, y); g.globalAlpha = (1 - v) ** 1.4; g.globalCompositeOperation = 'lighter';
      const l = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.8); l.addColorStop(0, col); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(-r, -r, r * 2, r * 2);
      if (!calma) { g.fillStyle = col; for (let q = 0; q < (f.perfecta ? 9 : 5); q++) { const a = -Math.PI / 2 + (q - (f.perfecta ? 4 : 2)) * 0.27 + ((f.ms * (q + 3)) % 7 - 3) * 0.05, R = ancho * (0.25 + v * (0.9 + (q * 37 % 10) / 14)); g.beginPath(); g.arc(Math.cos(a) * R, Math.sin(a) * R + v * v * ancho * 0.5, ancho * 0.045 * (1 - v * 0.6), 0, 7); g.fill(); } } g.restore();
    }
    if (!e.grabando) { perilla(p); vumetro(p, ms); }
  }
  globalThis.Escena = { COLORES, medir, dibujar, carrilEn, enVu, ponerFoto, emblema };
})();
