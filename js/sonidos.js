// Sonidos de la máquina: ondas cuadradas y ruido, como en las placas de entonces. No suenan nunca arriba de un tema.
(function () {
  const SR = 22050, hz = n => 440 * 2 ** ((n - 69) / 12); let prendidos = true; const buffers = {};
  const cinta = s => new Float32Array(Math.ceil(s * SR));
  // Una nota: onda cuadrada con ancho de pulso, caída y, si hace falta, deslizamiento hasta otra frecuencia.
  function nota(x, t, f, dura, vol = 0.16, { ancho = 0.5, hasta = f, caida = 2, trino = 0 } = {}) {
    const i0 = Math.round(t * SR), n = Math.round(dura * SR); let fase = 0;
    for (let i = 0; i < n && i0 + i < x.length; i++) { const v = i / n; fase += (f + (hasta - f) * v) * (trino && Math.floor(i / SR * 28) & 1 ? trino : 1) / SR; x[i0 + i] += (fase % 1 < ancho ? 1 : -1) * vol * (1 - v) ** caida * Math.min(1, i / 30); }
  }
  function melodia(notas, paso, vol, op) { return (x, t = 0) => { for (const [n, l] of notas) { if (n) nota(x, t, hz(n), l * paso * 0.96, vol, op); t += l * paso; } }; }
  // Aplausos: muchas palmadas sueltas de ruido, más un fondo de gente.
  function ovacion(fuerza) {
    const dura = 1.4 + fuerza * 0.5, x = cinta(dura); let s = 9; const az = () => (s = s * 16807 % 2147483647) / 2147483647, sube = t => Math.min(1, t / 0.25) * Math.min(1, (dura - t) / (dura * 0.55));
    for (let k = 0; k < dura * (40 + fuerza * 60); k++) { const t = az() * dura, i0 = Math.round(t * SR), n = Math.round((0.006 + az() * 0.012) * SR), v = (0.05 + az() * 0.1) * sube(t); let a = 0; for (let i = 0; i < n && i0 + i < x.length; i++) { const r = az() * 2 - 1; x[i0 + i] += (r - a) * v * (1 - i / n) ** 2; a = r * 0.6; } }
    let b = 0; for (let i = 0; i < x.length; i++) { b += ((az() * 2 - 1) - b) * 0.12; x[i] += b * 0.05 * fuerza / 5 * sube(i / SR); } return x;
  }
  const RECETAS = {
    ficha: () => { const x = cinta(0.55); nota(x, 0, 784, 0.06, 0.16, { ancho: 0.25 }); nota(x, 0.06, 1175, 0.06, 0.16, { ancho: 0.25 }); nota(x, 0.12, 1568, 0.42, 0.18, { ancho: 0.25 }); return x; },
    mover: () => { const x = cinta(0.05); nota(x, 0, 520, 0.045, 0.1); return x; },
    elegir: () => { const x = cinta(0.3); [72, 76, 79, 84].forEach((n, i) => nota(x, i * 0.05, hz(n), i === 3 ? 0.15 : 0.05, 0.14)); return x; },
    volver: () => { const x = cinta(0.16); nota(x, 0, hz(67), 0.06, 0.12); nota(x, 0.06, hz(60), 0.09, 0.12); return x; },
    empezar: () => { const x = cinta(0.75); melodia([[57, 1], [64, 1], [69, 1], [73, 1], [76, 1], [81, 4]], 0.075, 0.13, { ancho: 0.25 })(x); nota(x, 0.375, hz(45), 0.35, 0.1); return x; },
    letra: () => { const x = cinta(0.07); nota(x, 0, 988, 0.06, 0.12, { ancho: 0.25 }); return x; },
    borrar: () => { const x = cinta(0.09); nota(x, 0, 330, 0.08, 0.12, { hasta: 220 }); return x; },
    error: () => { const x = cinta(0.22); nota(x, 0, 116, 0.2, 0.16, { caida: 1 }); return x; },
    conteo: () => { const x = cinta(0.03); nota(x, 0, 1320, 0.025, 0.08, { ancho: 0.25 }); return x; },
    estrella: () => { const x = cinta(0.4); nota(x, 0, hz(83), 0.05, 0.13); nota(x, 0.05, hz(88), 0.33, 0.14, { ancho: 0.25 }); return x; },
    // Entró en la tabla.
    tabla: () => { const x = cinta(2); melodia([[69, 1], [69, 1], [69, 1], [73, 2], [69, 1], [73, 1], [76, 2], [73, 1], [76, 1], [81, 6]], 0.1, 0.12, { ancho: 0.25 })(x); melodia([[61, 3], [64, 3], [69, 3], [69, 2], [73, 6]], 0.1, 0.07)(x); melodia([[45, 1], [0, 1], [45, 1], [45, 1], [0, 1], [45, 1], [40, 1], [0, 1], [40, 1], [40, 1], [40, 1], [45, 6]], 0.1, 0.1)(x); return x; },
    listo: () => { const x = cinta(1); melodia([[76, 1], [78, 1], [80, 1], [81, 5]], 0.09, 0.13, { ancho: 0.25 })(x); melodia([[57, 3], [57, 5]], 0.09, 0.09)(x); return x; },
    aplauso1: () => ovacion(1), aplauso3: () => ovacion(3), aplauso5: () => ovacion(5),
  };
  // ctx ya tiene que estar andando: lo prende Juego.audio() dentro de un toque.
  function tocar(nombre, ctx = Juego.audio()) {
    if (!prendidos || !ctx || !RECETAS[nombre]) return; const b = buffers[nombre] ||= (() => { const x = RECETAS[nombre](), b = ctx.createBuffer(1, x.length, SR); b.getChannelData(0).set(x); return b; })();
    const s = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 1.7; s.buffer = b; s.connect(g); g.connect(ctx.destination); s.start();
  }
  globalThis.Sonidos = { tocar, RECETAS, prender: v => { prendidos = v; }, get prendidos() { return prendidos; } };
})();
