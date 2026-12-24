// Reglas del juego: aciertos, racha, multiplicador, solo y puntaje. Sin DOM ni audio.
(function () {
  const PERFECTA = 0.05, DRENAJE = 1 / 16;
  const PENDIENTE = 0, TOCADA = 1, PERDIDA = 2;

  class Partida {
    constructor(notas, nivel) {
      this.notas = notas.map(n => ({ ...n, estado: PENDIENTE })).sort((a, b) => a.t - b.t);
      this.ventana = nivel.ventana; this.estricta = !!nivel.estricta;
      this.puntos = 0; this.racha = 0; this.mejorRacha = 0; this.tocadas = 0; this.perfectas = 0; this.perdidas = 0;
      this.energia = 0; this.enSolo = false; this.desvios = []; this.activas = new Map(); this.desde = 0; this.t = -Infinity;
    }
    get multiplicador() { return Math.min(4, 1 + Math.floor(this.racha / 10)); }
    get factor() { return this.multiplicador * (this.enSolo ? 2 : 1); }
    get precision() { return this.notas.length ? this.tocadas / this.notas.length : 0; }
    get estrellas() { return [0.25, 0.5, 0.7, 0.85, 0.95].filter(m => this.precision >= m).length; }
    get puedeSolo() { return !this.enSolo && this.energia >= 0.5; }

    tocar(carril, t) {
      for (let i = this.desde; i < this.notas.length; i++) {
        const n = this.notas[i]; if (n.t - t > this.ventana) break;
        if (n.c !== carril || n.estado !== PENDIENTE || t - n.t > this.ventana) continue;
        const dt = t - n.t, perfecta = Math.abs(dt) <= PERFECTA;
        n.estado = TOCADA; this.tocadas++; this.racha++; this.mejorRacha = Math.max(this.mejorRacha, this.racha);
        if (perfecta) this.perfectas++;
        this.puntos += (perfecta ? 100 : 50) * this.factor; this.desvios.push(dt);
        this.energia = Math.min(1, this.energia + 1 / 40);
        if (n.d) { n.hasta = Math.max(t, n.t); this.activas.set(carril, n); }
        return { tipo: perfecta ? 'perfecta' : 'bien', nota: n, dt };
      }
      if (this.estricta) this.racha = 0;
      return { tipo: 'nada' };
    }
    soltar(carril, t) { this.sumarLarga(carril, t); this.activas.delete(carril); }
    sumarLarga(carril, t) {
      const n = this.activas.get(carril); if (!n) return;
      const fin = Math.min(t, n.t + n.d);
      if (fin > n.hasta) { this.puntos += (fin - n.hasta) * 100 * this.factor; n.hasta = fin; }
      if (t >= n.t + n.d) this.activas.delete(carril);
    }
    activarSolo() { if (!this.puedeSolo) return false; this.enSolo = true; return true; }
    avanzar(t) {
      const dt = this.t === -Infinity ? 0 : Math.max(0, t - this.t); this.t = t;
      if (this.enSolo) { this.energia = Math.max(0, this.energia - dt * DRENAJE); if (!this.energia) this.enSolo = false; }
      if (this.activas.size) for (const c of [...this.activas.keys()]) this.sumarLarga(c, t);
      let perdidas = 0;
      while (this.desde < this.notas.length && this.notas[this.desde].t < t - this.ventana) {
        const n = this.notas[this.desde++];
        if (n.estado === PENDIENTE) { n.estado = PERDIDA; this.perdidas++; this.racha = 0; perdidas++; }
      }
      return perdidas;
    }
    // Si toca siempre un poco tarde o temprano, la culpa es del retraso del audio, no suya.
    ajusteSugerido() {
      if (this.desvios.length < 15) return 0;
      const o = [...this.desvios].sort((a, b) => a - b), m = o[o.length >> 1];
      return Math.abs(m) >= 0.025 ? m : 0;
    }
  }
  globalThis.Motor = { Partida, PENDIENTE, TOCADA, PERDIDA };
})();
