// El reloj de la máquina: un solo bucle de dibujo, con una pantalla activa por vez.
(function () {
  let dibujar = null, raf = 0;
  // Se usa la hora del cuadro y no la de la llamada: así todo avanza parejo aunque el teléfono arranque tarde.
  function paso(ms) { raf = 0; if (!dibujar) return; raf = requestAnimationFrame(paso); dibujar(ms); }
  function poner(f) { dibujar = f; if (f && !raf) raf = requestAnimationFrame(paso); }
  const sacar = f => { if (dibujar === f) dibujar = null; };
  globalThis.Maquina = { poner, sacar, es: f => dibujar === f };
})();
