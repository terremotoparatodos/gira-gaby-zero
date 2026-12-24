// Una canción en curso: audio, reloj, dedos, teclado y pausa. La interfaz recibe los avisos.
(function () {
  const VISTA = { facil: 2.3, normal: 1.95, dificil: 1.55, propia: 1.8 }, TECLAS = { KeyA: 0, KeyS: 1, KeyD: 2, KeyF: 3, KeyG: 4, Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4 };
  const auto = new URLSearchParams(location.hash.slice(1)).has('auto');           // toca solo: sirve para probar la sincronía
  let ctx, salida, j = null, dif = null, retraso = 0, raf = 0;

  // Hay que llamarlo dentro del toque: iOS no deja sonar nada si no.
  function audio() {
    if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (e) { console.warn(e); }
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); salida = ctx.createGain(); salida.connect(ctx.destination);
      ctx.onstatechange = () => { if (ctx.state !== 'running' && j && !j.pausa && j.src) pausar(); };
    }
    if (ctx.state !== 'running') ctx.resume();
    return ctx;
  }
  async function despierto() { for (let i = 0; i < 40 && ctx.state !== 'running'; i++) { ctx.resume(); await new Promise(r => setTimeout(r, 50)); } if (ctx.state !== 'running') throw new Error('sin-audio'); }

  function medirReloj() {
    const o = ctx.currentTime - performance.now() / 1000; dif = dif === null || Math.abs(o - dif) > 0.06 ? o : dif + (o - dif) * 0.04;
    const l = ctx.outputLatency || ctx.baseLatency || 0; retraso += (Math.min(0.4, l) - retraso) * 0.05;
  }
  const tiempo = ms => ms / 1000 + dif - j.cero - retraso - j.ajuste;
  const momento = e => { const a = performance.now(); return Math.abs(a - e.timeStamp) < 500 ? e.timeStamp : a; };

  function sonar(desde) {
    const src = ctx.createBufferSource(); src.buffer = j.buffer; src.connect(salida); salida.gain.cancelScheduledValues(0); salida.gain.setValueAtTime(j.volumen || 1, ctx.currentTime);
    const ya = ctx.currentTime + 0.08; j.cero = ya - desde; if (desde < 0) src.start(j.cero); else src.start(ya, desde); j.src = src; dif = null; retraso = Math.min(0.4, ctx.outputLatency || ctx.baseLatency || 0); medirReloj();
  }
  const callar = () => { if (j && j.src) { const s = j.src; j.src = null; s.stop(); s.disconnect(); } };

  // op: { canvas, buffer, notas, pulsos, nivel, clave, ajuste, margen, grabando, alCuadro, alPausar, alTerminar, alAcertar }
  async function empezar(op) {
    detener(); await despierto(); if (op.sigue && !op.sigue()) return; const partida = new Motor.Partida(op.notas, op.nivel);
    j = { ...op, partida, pausa: false, pulsadas: [], dedos: new Map(), efectos: [], iPulso: 0, vista: VISTA[op.clave], tomas: [], abiertas: {} };
    Escena.medir(op.canvas, op.nivel.carriles, op.margen()); sonar(-2.6); raf = requestAnimationFrame(cuadro);
  }
  function detener() { cancelAnimationFrame(raf); callar(); j = null; }

  function cuadro() {
    if (!j || j.pausa) return; medirReloj(); const ms = performance.now(), t = tiempo(ms), p = j.partida;
    if (auto && !j.grabando) for (let i = p.desde; i < p.notas.length && p.notas[i].t <= t; i++) if (!p.notas[i].estado) { apretar(p.notas[i].c, t); if (!p.notas[i].d) aflojar(p.notas[i].c, t); if (p.puedeSolo) p.activarSolo(); }
    p.avanzar(t); Escena.dibujar({ ...j, t, ms, iPulso: j.iPulso }); while (j.iPulso < j.pulsos.length - 2 && j.pulsos[j.iPulso + 1] <= t) j.iPulso++;
    j.alCuadro(p, t, j.buffer.duration);
    if (t > j.buffer.duration + 0.6) { const fin = j; for (let c = 0; c < 5; c++) aflojar(c, t); detener(); fin.alTerminar(fin.partida, fin.tomas, auto); return; }
    raf = requestAnimationFrame(cuadro);
  }

  function apretar(c, t) {
    if (j.pulsadas[c]) return; j.pulsadas[c] = true;
    if (j.grabando) { if (t > 0) { const n = { t: +t.toFixed(3), c, d: 0 }; j.abiertas[c] = n; j.tomas.push(n); j.efectos.push({ c, ms: performance.now(), perfecta: false }); } return; }
    const r = j.partida.tocar(c, t); if (r.nota) { j.efectos.push({ c, ms: performance.now(), perfecta: r.tipo === 'perfecta' }); j.alAcertar(j.partida); }
  }
  function aflojar(c, t) {
    if (!j.pulsadas[c]) return; j.pulsadas[c] = false;
    if (j.grabando) { const n = j.abiertas[c]; if (n) { const d = t - n.t; n.d = d > 0.55 ? +d.toFixed(3) : 0; delete j.abiertas[c]; } return; }
    j.partida.soltar(c, t);
  }

  function pausar() {
    if (!j || j.pausa) return; const ahora = tiempo(performance.now()); j.pausa = true; j.tPausa = ahora; for (let c = 0; c < 5; c++) aflojar(c, ahora); j.dedos.clear(); cancelAnimationFrame(raf); callar(); j.alPausar();
  }
  async function seguir() {
    if (!j || !j.pausa) return; audio(); await despierto(); if (!j) return;
    if (j.grabando) { const t = Math.max(0, j.tPausa - 2); j.tomas = j.tomas.filter(n => n.t < t); sonar(t); } else sonar(Math.max(-2.6, j.tPausa - 2));
    j.pausa = false; raf = requestAnimationFrame(cuadro);
  }

  function conectar(canvas) {
    const lugar = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    canvas.addEventListener('pointerdown', e => {
      if (!j || j.pausa) return; e.preventDefault(); const [x, y] = lugar(e);
      if (!j.grabando && Escena.enVu(x, y)) { j.partida.activarSolo(); return; }
      const c = Escena.carrilEn(x, y); if (c < 0) return; try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* el dedo ya se levantó */ } j.dedos.set(e.pointerId, c); apretar(c, tiempo(momento(e)));
    });
    const suelta = e => { if (!j || !j.dedos.has(e.pointerId)) return; const c = j.dedos.get(e.pointerId); j.dedos.delete(e.pointerId); if (![...j.dedos.values()].includes(c)) aflojar(c, tiempo(momento(e))); };
    canvas.addEventListener('pointerup', suelta); canvas.addEventListener('pointercancel', suelta);
    for (const t of ['touchstart', 'touchmove', 'touchend', 'contextmenu', 'gesturestart']) canvas.addEventListener(t, e => e.preventDefault(), { passive: false });
    addEventListener('keydown', e => {
      if (!j || j.pausa || e.repeat) return;
      if (e.code === 'Escape') { e.preventDefault(); pausar(); } else if (e.code === 'Space') { e.preventDefault(); j.partida.activarSolo(); }
      else if (TECLAS[e.code] < j.nivel.carriles) { e.preventDefault(); apretar(TECLAS[e.code], tiempo(momento(e))); }
    });
    addEventListener('keyup', e => { if (j && !j.pausa && TECLAS[e.code] !== undefined) aflojar(TECLAS[e.code], tiempo(momento(e))); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });
    addEventListener('blur', pausar);
    addEventListener('resize', () => { if (j) Escena.medir(canvas, j.nivel.carriles, j.margen()); });
  }
  globalThis.Juego = { audio, empezar, detener, pausar, seguir, conectar, activo: () => j };
})();
