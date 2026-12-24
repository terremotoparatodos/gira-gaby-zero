// Tema original sintetizado, para poder jugar sin cargar nada. No usa ninguna canción existente.
(function () {
  function crear(sr = 22050) {
    const negra = 60 / 112, compases = 20, largo = compases * 4 * negra + 3, x = new Float32Array(Math.ceil(largo * sr));
    let semilla = 7; const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 1073741823.5) - 1;
    const hz = m => 440 * 2 ** ((m - 69) / 12), punteo = [];
    function cuerda(t, midi, dur, vol, brillo, sucia) {
      const p = Math.round(sr / hz(midi)), b = new Float32Array(p); for (let i = 0; i < p; i++) b[i] = azar();
      const i0 = Math.round(t * sr), n = Math.round(dur * sr); let ant = 0;
      for (let i = 0; i < n && i0 + i < x.length; i++) {
        const j = i % p, v = b[j]; b[j] = (v * brillo + ant * (1 - brillo)) * 0.9985; ant = v;
        const fin = Math.min(1, (n - i) / (0.04 * sr));
        x[i0 + i] += (sucia ? Math.tanh(v * 2.5) * 0.7 : v) * vol * fin;
      }
    }
    function golpe(t, dur, vol, f) { const i0 = Math.round(t * sr), n = Math.round(dur * sr); for (let i = 0; i < n && i0 + i < x.length; i++) x[i0 + i] += f(i / sr) * vol * (1 - i / n) ** 2; }
    const raices = [45, 41, 48, 43];                                   // La m, Fa, Do, Sol
    const frases = [                                                    // [corchea, nota, largo en corcheas]
      [[0, 69, 1], [1, 72, 1], [2, 76, 2], [4, 74, 1], [5, 72, 1], [6, 69, 2]],
      [[0, 65, 1], [1, 69, 1], [2, 72, 4], [6, 72, 1], [7, 74, 1]],
      [[0, 76, 2], [2, 79, 1], [3, 76, 1], [4, 74, 1], [5, 72, 1], [6, 67, 2]],
      [[0, 67, 1], [1, 71, 1], [2, 74, 5]],
    ];
    for (let c = 0; c < compases; c++) {
      const t0 = 0.2 + c * 4 * negra, r = raices[c % 4];
      for (let q = 0; q < 8; q++) {
        const t = t0 + q * negra / 2;
        cuerda(t, r - 12 + (q === 7 ? 7 : 0), negra / 2, 0.22, 0.5, false);
        if (c >= 2) golpe(t, 0.05, 0.07, azar);
        if (q % 4 === 0) golpe(t, 0.16, 0.5, s => Math.sin(2 * Math.PI * (50 * s + 6 * (1 - Math.exp(-s * 30)))));
        if (q % 4 === 2 && c >= 2) golpe(t, 0.14, 0.2, azar);
      }
      if (c >= 2) for (const [q, m, l] of frases[c % 4]) { const t = t0 + q * negra / 2; punteo.push(t); cuerda(t, m + (c >= 14 ? 12 : 0), l * negra / 2 * 0.95, 0.34, 0.62, true); }
    }
    cuerda(0.2 + compases * 4 * negra, 57, 2.4, 0.35, 0.6, true); punteo.push(0.2 + compases * 4 * negra);
    let pico = 0; for (const v of x) pico = Math.max(pico, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] *= 0.85 / pico;
    return { muestras: x, sr, punteo, bpm: 112 };
  }
  globalThis.Demo = { crear };
})();
