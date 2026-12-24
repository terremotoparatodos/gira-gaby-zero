// Convierte audio (mono, Float32Array) en notas jugables. No usa el DOM: se prueba con Node.
(function () {
  const N = 1024, SALTO = 256;
  // La ventana "ve" el ataque un poco antes de que llegue a su centro. Medido en pruebas/analisis.mjs.
  const CORRECCION = 0.012;

  const NIVELES = {
    facil:   { nombre: 'Fácil',   carriles: 3, separacion: 0.52, acordes: false, ventana: 0.17 },
    normal:  { nombre: 'Normal',  carriles: 4, separacion: 0.30, acordes: false, ventana: 0.135 },
    dificil: { nombre: 'Difícil', carriles: 5, separacion: 0.155, acordes: true, ventana: 0.105, estricta: true },
  };

  function crearFFT(n) {
    const bits = Math.log2(n), rev = new Uint32Array(n);
    for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); rev[i] = r; }
    const cos = new Float64Array(n / 2), sen = new Float64Array(n / 2);
    for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sen[i] = -Math.sin(2 * Math.PI * i / n); }
    return (re, im) => {
      for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { const t = re[i]; re[i] = re[j]; re[j] = t; } }
      im.fill(0);
      for (let tam = 2; tam <= n; tam <<= 1) {
        const m = tam >> 1, paso = n / tam;
        for (let i = 0; i < n; i += tam) for (let j = 0, k = 0; j < m; j++, k += paso) {
          const a = i + j, b = a + m;
          const tr = re[b] * cos[k] - im[b] * sen[k], ti = re[b] * sen[k] + im[b] * cos[k];
          re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        }
      }
    };
  }

  const ceder = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });

  async function espectro(x, sr, avance) {
    const cuadros = Math.max(1, Math.floor((x.length - N) / SALTO) + 1);
    const bins = Math.min(N / 2, Math.ceil(8000 * N / sr));
    const mags = new Float32Array(cuadros * bins), flujo = new Float32Array(cuadros);
    const fft = crearFFT(N), re = new Float64Array(N), im = new Float64Array(N), vent = new Float64Array(N);
    for (let i = 0; i < N; i++) vent[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    const peso = new Float32Array(bins);
    for (let k = 1; k < bins; k++) { const f = k * sr / N; peso[k] = f < 200 ? 0.7 : f < 3000 ? 1 : 0.45; }
    let pico = 1e-6; for (let i = 0; i < x.length; i += 3) pico = Math.max(pico, Math.abs(x[i]));
    let ultimo = Date.now();
    for (let c = 0; c < cuadros; c++) {
      for (let i = 0; i < N; i++) re[i] = (x[c * SALTO + i] || 0) / pico * vent[i];
      fft(re, im);
      let s = 0; const base = c * bins;
      for (let k = 1; k < bins; k++) {
        const m = Math.log1p(8 * Math.hypot(re[k], im[k]));
        mags[base + k] = m;
        if (c) { const d = m - mags[base - bins + k]; if (d > 0) s += d * peso[k]; }
      }
      flujo[c] = s;
      if (Date.now() - ultimo > 30) { avance && avance(c / cuadros); await ceder(); ultimo = Date.now(); }
    }
    return { mags, flujo, cuadros, bins };
  }

  // Resta la media local y divide por la energía local: así las partes suaves también dan notas.
  function normalizar(f, fps) {
    const n = f.length, r = Math.round(fps * 0.4), R = Math.round(fps * 4), ac = new Float64Array(n + 1), sal = new Float32Array(n);
    for (let i = 0; i < n; i++) ac[i + 1] = ac[i] + f[i];
    const media = (i, w) => { const a = Math.max(0, i - w), b = Math.min(n, i + w + 1); return (ac[b] - ac[a]) / (b - a); };
    const global = ac[n] / n || 1;
    for (let i = 0; i < n; i++) sal[i] = Math.max(0, f[i] - media(i, r)) / (media(i, R) + 0.35 * global);
    return sal;
  }

  function tempo(nov, fps) {
    let mejor = 0, lag = Math.round(fps * 0.5);
    for (let L = Math.round(fps * 60 / 190); L <= Math.round(fps * 60 / 55); L++) {
      let s = 0; for (let i = L; i < nov.length; i++) s += nov[i] * nov[i - L];
      s /= nov.length - L;
      const o = Math.log2(60 * fps / L / 112); s *= Math.exp(-0.5 * (o / 0.7) ** 2);
      if (s > mejor) { mejor = s; lag = L; }
    }
    return lag;
  }

  // Seguimiento de pulso por programación dinámica (idea de Ellis, 2007).
  function pulsos(nov, lag) {
    const n = nov.length, p = new Float64Array(n), prev = new Int32Array(n).fill(-1);
    for (let i = 0; i < n; i++) {
      let m = 0, q = -1;
      for (let j = Math.max(0, i - 2 * lag); j <= i - (lag >> 1); j++) {
        const v = p[j] - 60 * Math.log((i - j) / lag) ** 2 * 0.25;
        if (v > m) { m = v; q = j; }
      }
      p[i] = nov[i] + m; prev[i] = q;
    }
    let i = Math.max(0, n - lag); for (let j = i; j < n; j++) if (p[j] > p[i]) i = j;
    const sal = []; while (i >= 0) { sal.push(i); i = prev[i]; }
    return sal.reverse();
  }

  function altura(e, sr, c) {
    const a = Math.floor(150 * N / sr), b = Math.ceil(2000 * N / sr);
    let mk = a, mv = -1, sp = 0, sw = 0;
    const en = (cc, k) => (cc < 0 || cc >= e.cuadros) ? 0 : e.mags[cc * e.bins + k];
    for (let k = a; k <= b; k++) {
      const v = Math.max(0, en(c + 3, k) + en(c + 5, k) - 0.8 * (en(c - 3, k) + en(c - 4, k)));
      if (v > mv) { mv = v; mk = k; }
      const w = v ** 3; sp += Math.log2(k) * w; sw += w;
    }
    return { tono: sw ? sp / sw : Math.log2(mk), bin: mk };
  }

  function duracion(e, c, bin, fps) {
    const nivel = q => { let m = 0; for (let k = bin - 1; k <= bin + 1; k++) m = Math.max(m, e.mags[q * e.bins + k]); return m; };
    let pico = 0; for (let q = c; q < Math.min(e.cuadros, c + 8); q++) pico = Math.max(pico, nivel(q));
    let q = c + 4, bajos = 0;
    while (q < e.cuadros && q - c < fps * 4) { bajos = nivel(q) < pico * 0.6 ? bajos + 1 : 0; if (bajos > 3) break; q++; }
    // Tiene que sobresalir de la mezcla: si no, es ruido de fondo y no una nota sostenida.
    const m = Math.min(e.cuadros - 1, (c + q) >> 1), a = Math.max(1, bin - 24), b = Math.min(e.bins, bin + 25); let s = 0; for (let k = a; k < b; k++) s += e.mags[m * e.bins + k];
    return nivel(m) > 1.7 * s / (b - a) ? (q - c) / fps : 0;
  }

  // Cada tanto una nota sostenida de la melodía le gana a los golpes que tiene encima y queda larga.
  function sostener(sel, pulso, separacion) {
    const sal = []; let libre = 0;
    for (let i = 0; i < sel.length; i++) {
      const o = sel[i]; if (o.t < libre - 1e-6 && sal.length && sal[sal.length - 1].fijo) continue;
      if (o.dur >= 0.85 && o.t >= libre + 5) {
        const largo = Math.min(2.4, Math.max(2, Math.floor(o.dur / pulso * 2 + 0.2)) * pulso / 2), fin = o.t + largo;
        if (largo >= 0.8 && !sel.some(x => x.t > o.t && x.t < fin && x.fuerza > o.fuerza * 1.6)) { sal.push({ ...o, fijo: largo - 0.08 }); libre = fin + Math.min(0.12, separacion / 3); continue; }
      }
      sal.push(o);
    }
    return sal;
  }

  function elegir(ataques, separacion) {
    // Primero las más fuertes, respetando la separación mínima del nivel.
    const orden = [...ataques].sort((a, b) => b.peso - a.peso), sal = [];
    const celdas = new Map();
    for (const o of orden) {
      const c = Math.floor(o.t / separacion);
      let ok = true;
      for (let d = -1; d <= 1 && ok; d++) for (const p of celdas.get(c + d) || []) if (Math.abs(p.t - o.t) < separacion) ok = false;
      if (!ok) continue;
      celdas.has(c) ? celdas.get(c).push(o) : celdas.set(c, [o]); sal.push(o);
    }
    return sal.sort((a, b) => a.t - b.t);
  }

  function repartir(sel, nivel) {
    const L = nivel.carriles, notas = []; let ant = null, iguales = 0;
    const fuerte = [...sel].map(o => o.fuerza).sort((a, b) => b - a)[Math.floor(sel.length * 0.12)] || Infinity;
    sel.forEach((o, i) => {
      let menores = 0, total = 0;
      for (let j = Math.max(0, i - 7); j <= Math.min(sel.length - 1, i + 7); j++) {
        const d = sel[j].tono - o.tono; total++; menores += d < -0.04 ? 1 : d > 0.04 ? 0 : 0.5;
      }
      let c = Math.min(L - 1, Math.floor(menores / total * L));
      if (ant) {
        const d = o.tono - ant.tono;
        if (c === ant.c && Math.abs(d) > 0.08) { c += Math.sign(d); if (c < 0) c = 1; if (c >= L) c = L - 2; }
        iguales = c === ant.c ? iguales + 1 : 0;
        if (iguales >= 4) { c = c + 1 < L ? c + 1 : c - 1; iguales = 0; }
      }
      const sig = sel[i + 1] ? sel[i + 1].t - o.t : 4;
      const dur = o.fijo ? Math.min(o.fijo, sig - 0.1) : 0;
      notas.push({ t: +o.t.toFixed(3), c, d: +dur.toFixed(3) });
      if (nivel.acordes && o.fuerza >= fuerte && sig > 0.28) notas.push({ t: +o.t.toFixed(3), c: c + 2 < L ? c + 2 : c - 2, d: +dur.toFixed(3) });
      ant = { c, tono: o.tono };
    });
    return notas;
  }

  async function analizar(x, sr, avance) {
    const fps = sr / SALTO, e = await espectro(x, sr, avance), nov = normalizar(e.flujo, fps);
    const aTiempo = c => (c * SALTO + N / 2) / sr + CORRECCION;
    const lag = tempo(nov, fps), gr = pulsos(nov, lag), ataques = [];
    let g = 0;
    for (let c = 3; c < e.cuadros - 6; c++) {
      const v = nov[c]; if (v < 0.35) continue;
      let max = true; for (let d = -4; d <= 4; d++) if (d && (nov[c + d] > v || (nov[c + d] === v && d < 0))) { max = false; break; }
      if (!max) continue;
      while (g < gr.length - 2 && gr[g + 1] <= c) g++;
      let bono = 1;
      if (gr.length > 1) {
        const largo = gr[g + 1] - gr[g], f = (c - gr[g]) / largo, tol = 4 / largo;
        const cerca = q => Math.abs(f - q) < tol;
        bono = cerca(0) || cerca(1) ? 1.7 : cerca(0.5) ? 1.3 : 1;
      }
      const a = altura(e, sr, c);
      ataques.push({ t: Math.max(0, aTiempo(c)), fuerza: v, peso: v * bono, tono: a.tono, dur: duracion(e, c, a.bin, fps) });
    }
    const niveles = {};
    for (const k in NIVELES) niveles[k] = repartir(sostener(elegir(ataques, NIVELES[k].separacion), lag / fps, NIVELES[k].separacion), NIVELES[k]);
    avance && avance(1);
    return { bpm: Math.round(60 * fps / lag), pulsos: gr.map(c => +aTiempo(c).toFixed(3)), niveles };
  }

  globalThis.Analisis = { analizar, NIVELES };
})();
