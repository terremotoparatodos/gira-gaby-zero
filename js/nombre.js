// Carga del nombre letra por letra, como al entrar en la tabla de un fichín. Se puede tocar la grilla o escribir con el teclado.
(function () {
  const $ = s => document.querySelector(s), LETRAS = [...'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ', '´', '.', '!', '★', '♥', '♪', '&', ' '], DICE = { ' ': 'Espacio', '.': 'Punto', '´': 'Tilde', '!': 'Signo de admiración', '★': 'Estrella', '♥': 'Corazón', '♪': 'Nota musical', '&': 'Y' };
  const TILDE = { A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' }, PELADA = Object.fromEntries(Object.entries(TILDE).map(([a, b]) => [b, a]));
  let nombre = '', listo = null, seguro = false, tilde = false;

  const casillas = Array.from({ length: Records.LARGO }, () => document.createElement('span'));
  function pintar() {
    seguro = false; $('#n-fin').textContent = 'Fin';
    casillas.forEach((s, i) => { s.textContent = nombre[i] || (tilde && i === nombre.length ? '´' : ''); s.classList.toggle('aca', i === nombre.length); }); $('#n-letras').setAttribute('aria-label', nombre ? `Nombre: ${nombre}` : 'Nombre vacío');
    const lleno = nombre.length >= Records.LARGO; $('#n-fin').classList.toggle('arco', lleno);
  }
  function poner(l) { if (tilde) { l = TILDE[l] || l; tilde = false; } if (nombre.length >= Records.LARGO || l === ' ' && (!nombre || nombre.endsWith(' '))) { Sonidos.tocar('error'); return; } nombre += l; Sonidos.tocar('letra'); pintar(); }
  // La tilde se puede tocar antes o después de la vocal. Si ya estaba puesta, se saca.
  function acentuar() { const u = nombre[nombre.length - 1], v = TILDE[u] || PELADA[u]; if (v) nombre = nombre.slice(0, -1) + v; else if (nombre.length < Records.LARGO) tilde = !tilde; Sonidos.tocar(v || tilde ? 'letra' : 'borrar'); pintar(); }
  function borrar() { tilde = false; if (!nombre) { Sonidos.tocar('error'); return; } nombre = nombre.slice(0, -1); Sonidos.tocar('borrar'); pintar(); }
  // Sin ninguna letra pide un segundo toque: que nadie quede anónimo por apurado.
  function fin() { if (!listo) return; if (!nombre && !seguro) { seguro = true; $('#n-fin').textContent = '¿Anónimo?'; Sonidos.tocar('error'); return; } const f = listo, n = Records.limpiar(nombre) || Records.ANONIMO; listo = null; f(n); }

  function abrir({ recientes, alTerminar }) {
    nombre = ''; tilde = false; listo = alTerminar; $('#n-antes').hidden = !recientes.length;
    $('#n-antes').replaceChildren(...recientes.map(n => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chico'; b.textContent = n; b.onclick = () => { nombre = n; tilde = false; Sonidos.tocar('letra'); pintar(); }; return b; })); pintar();
  }
  $('#n-letras').replaceChildren(...casillas);
  $('#n-teclas').replaceChildren(...LETRAS.map(l => { const b = document.createElement('button'); b.type = 'button'; b.textContent = l === ' ' ? 'ESP' : l; if (l === ' ') b.className = 'chica'; if (DICE[l]) b.setAttribute('aria-label', DICE[l]); b.dataset.letra = l; b.onclick = () => l === '´' ? acentuar() : poner(l); return b; }));
  $('#n-borrar').onclick = borrar; $('#n-fin').onclick = fin;

  // Flechas para moverse por la grilla, letras y borrar para escribir. Al escribir, el foco queda en «Fin»: Enter termina.
  addEventListener('keydown', e => {
    if (!listo || $('#s-nombre').hidden || e.ctrlKey || e.metaKey || e.altKey) return; const teclas = [...$('#n-teclas').children], en = teclas.indexOf(document.activeElement), aFin = () => $('#n-fin').focus({ preventScroll: true });
    if (e.key === 'Backspace') { e.preventDefault(); borrar(); aFin(); }
    else if (e.key === 'Enter') { if (e.repeat) e.preventDefault(); }
    else if (e.key.startsWith('Arrow')) { e.preventDefault(); const col = getComputedStyle($('#n-teclas')).gridTemplateColumns.split(' ').length, d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -col, ArrowDown: col }[e.key], a = en < 0 ? 0 : en + d; if (a >= teclas.length) $('#n-fin').focus(); else if (a >= 0) teclas[a].focus(); Sonidos.tocar('mover'); }
    else if (e.key.length === 1 && !(e.key === ' ' && en >= 0) && Records.sirve(e.key)) { e.preventDefault(); const l = e.key.toUpperCase(), b = teclas.find(t => t.dataset.letra === l); poner(l); aFin(); if (b) { b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 110); } }
  });
  globalThis.Nombre = { abrir };
})();
