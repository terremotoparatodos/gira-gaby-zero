// Pantallas: portada, lista de temas, partida, puntaje, nombre, récords, gira, servicio y canciones.
(async function () {
  const V = new URL(document.currentScript.src).search, $ = s => document.querySelector(s), lienzo = $('#lienzo');
  const nuevo = (t, props = {}, ...hijos) => { const e = Object.assign(document.createElement(t), props); e.append(...hijos); return e; }, esperar = ms => new Promise(r => setTimeout(r, ms));
  const NIVELES = { ...Analisis.NIVELES, propia: { nombre: 'Tuya', carriles: 5, ventana: 0.12 } }, COLOR_CUERDA = ['#22dd44', '#ff3322', '#ffdd00', '#2288ff', '#ff8800'];
  const DEMO = { id: 'demo', titulo: 'Prueba de sonido', banda: 'Tema de práctica', disco: '', archivo: null, records: {} };
  const FRASES = ['La próxima sale', 'Prueba de sonido', 'Fue tomando forma', 'Buen show', 'Noche redonda', '¡Se vino abajo el lugar!'];
  const VERSION_NOTAS = 2;
  let canciones = [], sel = 'demo', nivel = 'facil', ajuste = 0, foto = null, cache = null, ocupado = false, tomas = null, turno = 0, fotos = {}, nota = '', ultimo = 0, puntajes = {}, cambio = 0;

  const cancion = () => canciones.find(c => c.id === sel) || canciones[0];
  const mejor = c => Math.max(0, ...Object.values(c.records || {}).map(r => r.estrellas));
  const total = () => canciones.reduce((s, c) => s + mejor(c), 0);
  const margen = () => { const s = getComputedStyle($('#margenes')); return { arriba: parseFloat(s.paddingTop), der: parseFloat(s.paddingRight), abajo: parseFloat(s.paddingBottom), izq: parseFloat(s.paddingLeft) }; };

  // Los puntajes se guardan aparte del audio: anotar un nombre es escribir unos pocos bytes, y no se toca el archivo del tema.
  const guardarPuntajes = (...l) => { for (const c of l) puntajes[c.id] = { records: c.records || {}, tablas: c.tablas || {} }; return Almacen.anotar('puntajes', puntajes); };

  // ---------- Pantallas ----------
  // La letra mide siempre una cantidad entera de puntos reales por cada punto del dibujo, si no se ve borrosa.
  function medidas() {
    Pantalla.abrir(lienzo); const d = devicePixelRatio || 1, u = Math.round(Pantalla.escala * d), s = document.documentElement.style, px = (k, v) => s.setProperty(k, v / d + 'px');
    px('--p', u); px('--d', 1); px('--l1', 8 * u); px('--l15', 8 * Math.floor(u * 1.5)); px('--l2', 16 * u); px('--lt', 8 * Math.max(1, Math.min(Math.floor(u * 1.5), Math.floor((Math.min(innerWidth * d, Pantalla.H * u * 1.2) - 30 * u) / 184)))); s.setProperty('--marquesina', Fondos.altoMarquesina() ? (Fondos.altoMarquesina() + 9) * Pantalla.escala + 'px' : '0px'); s.setProperty('--arte', Fondos.altoArte() * Pantalla.escala + 'px');
  }
  const FONDO = { temas: 'menu', nombre: 'liso', tabla: 'liso', gira: 'gira', servicio: 'liso', canciones: 'liso', grabado: 'liso' }, FOCO = { portada: '#b-ficha', temas: '#lista input:checked', nombre: '#n-teclas button', tabla: '#b-otra', grabado: '#r-guardar' };
  let donde = '';
  function ir(a) {
    donde = a; cambio = performance.now(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); document.querySelectorAll('.pantalla').forEach(s => { s.hidden = s.id !== 's-' + a; });
    if (a === 'portada') Atraccion.entrar(lienzo, margen, vidriera()); else { Atraccion.salir(); if (FONDO[a]) Fondos.entrar(lienzo, margen, FONDO[a]); }
    const c = document.querySelector(`#s-${a} .cuerpo`); if (c) c.scrollTop = 0; if (a === 'temas') centrarElegida(); const f = FOCO[a] && $(FOCO[a]); if (f) f.focus({ preventScroll: true });
  }
  const vidriera = () => { const t = Records.general(canciones); return { record: t[0].puntos, ultimo, tabla: t }; };
  function cartel(texto) { $('#a-texto').textContent = texto; Sonidos.tocar('error'); $('#d-cartel').showModal(); }

  // ---------- Lista de temas ----------
  const grupo = c => c.banda || 'Otras canciones';
  function pintarLista() {
    let g = null; $('#lista').replaceChildren(...canciones.flatMap(c => {
      const r = nuevo('input', { type: 'radio', name: 'tema', value: c.id, checked: c.id === cancion().id }), n = mejor(c), e = nuevo('span', { className: 'est' }, '★'.repeat(n), nuevo('s', { textContent: '★'.repeat(5 - n) })); e.setAttribute('role', 'img'); e.setAttribute('aria-label', n + ' de 5 estrellas');
      r.onchange = () => { sel = c.id; Almacen.anotar('sel', sel); Sonidos.tocar('mover'); pintarNiveles(); };
      r.setAttribute('aria-label', [c.titulo, grupo(c), c.disco].filter(Boolean).join(', ')); const fila = nuevo('label', {}, r, nuevo('b', { textContent: c.titulo }), nuevo('small', { textContent: c.disco || (c.id === 'demo' ? 'Para practicar' : '') }), n ? e : '');
      if (grupo(c) === g) return [fila]; g = grupo(c); return [nuevo('h3', { textContent: g }), fila];
    }));
    $('#e-total').textContent = '★' + total(); pintarNota(); pintarNiveles();
  }
  function centrarElegida() { const e = $('#lista input:checked')?.parentElement, l = $('#lista'); if (e) l.scrollTop = e.offsetTop - l.offsetTop - (l.clientHeight - e.offsetHeight) / 2; }
  // Lo que se lee debajo de la lista mientras solo está la prueba de sonido.
  function pintarNota(txt = nota) { nota = txt; $('#vacio').hidden = canciones.length > 1; $('#vacio').textContent = nota || 'Por ahora está solo la prueba de sonido. Podés sumar canciones desde Servicio.'; }
  function pintarNiveles() {
    const hay = Object.keys(NIVELES).filter(k => k !== 'propia' || cancion().grabada); if (!hay.includes(nivel)) nivel = 'facil';
    $('#niveles').replaceChildren($('#niveles legend'), ...hay.map(k => {
      const r = nuevo('input', { type: 'radio', name: 'nivel', value: k, checked: k === nivel }), q = nuevo('span', { className: 'cuerdas' }, ...COLOR_CUERDA.slice(0, NIVELES[k].carriles).map(c => { const i = nuevo('i'); i.style.setProperty('--c', c); return i; })); q.setAttribute('aria-hidden', 'true'); r.setAttribute('aria-label', `${NIVELES[k].nombre}, ${NIVELES[k].carriles} cuerdas`);
      r.onchange = () => { nivel = k; Almacen.anotar('nivel', k); Sonidos.tocar('mover'); }; return nuevo('label', {}, r, nuevo('span', { textContent: NIVELES[k].nombre }), q);
    }));
  }

  // ---------- La gira ----------
  function pintarGira(elegida) {
    const s = total(), G = Catalogo.GIRA, abiertas = G.filter(f => f.estrellas <= s).length, prox = G[abiertas]; elegida ??= abiertas - 1;
    $('#g-estado').textContent = prox ? `Tenés ${s} ${s === 1 ? 'estrella' : 'estrellas'}. La próxima fecha se abre con ${prox.estrellas}.` : `Completaste la gira con ${s} estrellas.`;
    $('#fechas').replaceChildren(...G.map((f, i) => { const b = nuevo('button', { type: 'button' }, String(f.anio), nuevo('br'), i < abiertas ? `Nº ${i + 1}`.replace('Nº ', '#') : '★' + f.estrellas); b.setAttribute('aria-pressed', i === elegida); b.setAttribute('aria-label', i < abiertas ? `${f.anio}: ${f.titulo}` : `${f.anio}, cerrada: se abre con ${f.estrellas} estrellas`); b.onclick = () => { Sonidos.tocar(i < abiertas ? 'mover' : 'error'); pintarGira(i); $('#fechas').children[i].firstChild.focus({ preventScroll: true }); }; return nuevo('li', { className: i < abiertas ? 'abierta' : '' }, b); }));
    const f = G[elegida], falta = f.estrellas - s; Fondos.poner({ solo: falta > 0 || !fotos[f.foto] }); $('#g-texto').replaceChildren(nuevo('strong', { textContent: falta > 0 ? 'Fecha cerrada' : f.titulo }), falta > 0 ? `Te ${falta === 1 ? 'falta 1 estrella' : `faltan ${falta} estrellas`} para llegar a ${f.anio}.` : f.texto);
    ponerFoto(falta > 0 ? '' : f.foto, f.pie); lugarGira();
  }
  function lugarGira() { const r = $('#s-gira .cuadro').getBoundingClientRect(); Fondos.poner({ techo: r.bottom / Pantalla.escala, cx: (r.left + r.right) / 2 / Pantalla.escala }); }
  // Las fotos se ven digitalizadas: pocos puntos y pocos colores, con la trama de aquella época.
  let pedida = ''; async function ponerFoto(clave, pie) {
    const c = $('#g-foto'), u = clave && fotos[clave]; pedida = clave; c.hidden = !u; if (!u) return; c.setAttribute('aria-label', pie); let img; try { img = await cargarImagen(u); } catch (e) { console.warn(e); c.hidden = true; return; } if (pedida !== clave) return;
    const w = Math.min(280, Math.round(Pantalla.W - 40)), h = Math.round(w * img.naturalHeight / img.naturalWidth); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h), p = d.data, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let i = 0, k = 0; i < p.length; i += 4, k++) { const t = (B[(k % w & 3) + ((k / w | 0) & 3) * 4] / 16 - 0.47) * 40; for (let q = 0; q < 3; q++) p[i + q] = Math.round(Math.max(0, Math.min(255, (p[i + q] - 128) * 1.12 + 132 + t)) / 42.5) * 42.5; } x.putImageData(d, 0, 0);
  }

  // ---------- Audio y notas ----------
  async function traer(c, avance) { if (c.remoto && !c.archivo) { if (!Musica.lista()) await Musica.entrar(await Almacen.leer('codigo')); const b = await Musica.bajar(c.remoto, avance); c.archivo = b; try { await Almacen.guardar(c); } catch (e) { console.warn('Sin lugar para guardarla:', e); } } }
  const decodificar = async b => new OfflineAudioContext(1, 1, 44100).decodeAudioData(await b.arrayBuffer());
  async function abrirAudio(c, avance) {
    if (cache && cache.id === c.id) return cache.buffer; cache = null; let buffer;
    if (c.id === 'demo') { const d = Demo.crear(); buffer = new OfflineAudioContext(1, 1, d.sr).createBuffer(1, d.muestras.length, d.sr); buffer.getChannelData(0).set(d.muestras); }
    else try { buffer = await decodificar(c.archivo); } catch (e) { // el teléfono puede perder un archivo guardado: si vino de la web, se baja de nuevo
      if (!c.remoto) throw e; console.warn('Se vuelve a bajar:', e); c.archivo = null; await traer(c, avance); buffer = await decodificar(c.archivo);
    }
    cache = { id: c.id, buffer }; return buffer;
  }
  // Las notas se arman en otro hilo, para que la pantalla de carga siga a 60 cuadros. Si no se puede, acá mismo.
  function analizar(x, sr, avance) {
    return new Promise((ok, mal) => {
      const aca = () => Analisis.analizar(x, sr, avance).then(ok, mal); let o; try { o = new Worker('js/obrero.js' + V); } catch (e) { console.warn(e); aca(); return; }
      o.onmessage = e => { if (e.data.r) { o.terminate(); ok(e.data.r); } else avance?.(e.data.avance); }; o.onerror = e => { console.warn('Sin otro hilo:', e.message); o.terminate(); aca(); }; o.postMessage({ x, sr });
    });
  }
  async function sacarNotas(buffer, avance) {
    const o = new OfflineAudioContext(1, Math.ceil(buffer.duration * 22050), 22050), s = o.createBufferSource(); s.buffer = buffer; s.connect(o.destination); s.start();
    return analizar((await o.startRendering()).getChannelData(0), 22050, avance);
  }

  // ---------- Partida ----------
  function avisar(txt, ms = 1600) { Escena.avisar(txt, ms); $('#aviso').textContent = txt; }
  async function tocar(grabando = false) {
    if (ocupado) return; ocupado = true; Juego.audio(); Sonidos.tocar('empezar'); const c = cancion(), clave = grabando ? 'propia' : nivel, mio = ++turno, sigue = () => mio === turno, desde = performance.now();
    ir('juego'); Nube.sincronizar(); Escena.avisar(''); Fondos.entrar(lienzo, margen, 'carga', { titulo: c.titulo, avance: null, texto: 'REBOBINANDO LA CINTA' });
    try {
      const bajando = v => { if (sigue()) Fondos.poner({ texto: 'BAJANDO EL TEMA', avance: v }); };
      await traer(c, bajando); if (!sigue()) return; Fondos.poner({ texto: 'REBOBINANDO LA CINTA', avance: null });
      const buffer = await abrirAudio(c, bajando); if (!sigue()) return;
      if (!c.notas || c.version !== VERSION_NOTAS) { c.notas = await sacarNotas(buffer, v => { if (sigue()) Fondos.poner({ texto: 'ARMANDO LAS NOTAS', avance: v }); }); c.version = VERSION_NOTAS; await Almacen.guardar(c).catch(console.warn); if (!sigue()) return; }
      await esperar(Math.max(0, 800 - (performance.now() - desde))); if (!sigue()) return;     // que el sonido de empezar no pise el tema
      const notas = grabando ? [] : clave === 'propia' ? c.grabada : c.notas.niveles[clave], novato = !grabando && !total(); Fondos.salir();
      await Juego.empezar({ canvas: lienzo, buffer, notas, pulsos: c.notas.pulsos, nivel: NIVELES[clave], clave, ajuste, margen, grabando, volumen: c.volumen, sigue, record: grabando ? 0 : Records.primero(c, clave), cartel: c.titulo, lema: novato ? 'TOCÁ EL BOTÓN|CUANDO LLEGA LA PÚA' : grabando ? 'TOCÁ LAS CUERDAS|COMO QUIERAS' : '', alAcertar, alPausar: () => { $('#p-tema').textContent = c.titulo; $('#d-pausa').showModal(); }, alTerminar: (p, t, auto) => grabando ? finGrabar(t) : terminar(c, clave, p, auto) });
    } catch (e) { if (!sigue()) return; console.error(e); salir(); cartel(e.message === 'sin-audio' ? 'El teléfono no dejó arrancar el sonido. Tocá «¡A tocar!» otra vez.' : c.remoto && !c.archivo ? 'No se pudo bajar el tema. Revisá la conexión y probá otra vez.' : 'No se pudo abrir esta canción. Probá cargarla de nuevo.'); }
    finally { if (sigue()) ocupado = false; }
  }
  function alAcertar(p) { if (p.tocadas === 6) { const j = Juego.activo(); if (j) j.lema = ''; } if (p.racha === 25 || p.racha === 50 || (p.racha && p.racha % 100 === 0)) avisar(`¡${p.racha} al hilo!`, 1100); }
  function salir() { turno++; ocupado = false; Juego.detener(); Fondos.salir(); pintarLista(); ir('temas'); }

  // ---------- Puntaje, nombre y tabla ----------
  let apurar = null;
  async function terminar(c, clave, p, auto) {
    const mio = ++turno, puntos = Math.round(p.puntos), antes = total(), n = p.estrellas, viejo = c.records[clave]; let renglon = null, puesto = 0; ocupado = false;
    if (!auto && puntos > 0) {   // se guarda ya, sin nombre: si cierran el juego acá, el puntaje no se pierde
      renglon = Records.anotar(c, clave, { puntos, precision: p.precision, racha: p.mejorRacha, estrellas: n, fecha: Date.now() }); ultimo = puntos;
      c.records[clave] = { puntos: Math.max(puntos, viejo?.puntos || 0), estrellas: Math.max(n, viejo?.estrellas || 0), precision: Math.max(p.precision, viejo?.precision || 0), racha: Math.max(p.mejorRacha, viejo?.racha || 0) }; Nube.retener(renglon); await guardarPuntajes(c).catch(console.warn); Nube.sincronizar();
    }
    if (mio !== turno) return; ir('final'); Fondos.entrar(lienzo, margen, 'final', { estrellas: n }); Sonidos.tocar(n >= 4 ? 'aplauso5' : n >= 2 ? 'aplauso3' : 'aplauso1');
    $('#t-final').textContent = FRASES[n]; $('#f-tema').textContent = `${c.titulo} · ${NIVELES[clave].nombre}`; $('#f-estrellas').replaceChildren(...'★★★★★'.split('').map(e => nuevo('span', { textContent: e }))); $('#f-estrellas').setAttribute('aria-label', n + ' de 5 estrellas');
    const filas = [['Puntos', puntos], ['Aciertos', Math.round(p.precision * 100), ' %'], ['Perfectas', p.perfectas], ['Mejor racha', p.mejorRacha]].map(([k, v, u = '']) => { const dd = nuevo('dd', { textContent: '0' + u }); return { dd, v, u, fila: nuevo('div', {}, nuevo('dt', { textContent: k }), dd) }; }); $('#f-datos').replaceChildren(...filas.map(f => f.fila));
    const f = [...Catalogo.GIRA].reverse().find(f => f.estrellas > antes && f.estrellas <= total()), d = auto ? 0 : p.ajusteSugerido(), b = $('#f-seguir'); $('#f-record').hidden = $('#f-fecha').hidden = $('#f-ajuste').hidden = true;
    b.textContent = renglon ? 'Grabar tu nombre' : 'Seguir'; b.disabled = true; b.onclick = () => { if (renglon) pedirNombre(c, clave, renglon, puesto); else verTabla(c, clave, null, true); };
    // El conteo: primero las estrellas y después los números. Tocar la pantalla lo apura.
    let ya = false; apurar = () => { ya = true; }; const sigue = () => mio === turno && donde === 'final', pausa = async ms => { for (const t = performance.now(); !ya && performance.now() - t < ms;) await esperar(20); };
    await pausa(500); for (let i = 0; i < n; i++) { if (!sigue()) return; $('#f-estrellas').children[i].className = 'on'; Sonidos.tocar('estrella'); await pausa(240); }
    for (const x of filas) { if (!sigue()) return; await contar(x, x === filas[0] ? 900 : 320, () => ya || !sigue()); }
    if (!sigue()) return; apurar = null;
    // Mientras contaba llegó la tabla de todos: recién ahora se sabe el puesto.
    if (renglon) { puesto = Records.lugar(c, clave, renglon); if (!puesto) { Records.quitar(c, clave, renglon); renglon = null; Nube.retener(null); b.textContent = 'Seguir'; await guardarPuntajes(c).catch(console.warn); if (!sigue()) return; } }
    if (puesto === 1) { $('#f-record').hidden = false; $('#f-record').className = 'arco'; $('#f-record').textContent = '¡Récord nuevo!'; } else if (!auto && puntos > 0 && !puesto) { $('#f-record').hidden = false; $('#f-record').className = ''; const x = Records.tabla(c, clave)[Records.PUESTOS - 1].puntos - puntos + 1; $('#f-record').textContent = `Para entrar en la tabla ${x === 1 ? 'faltó 1 punto' : `faltaron ${Escena.miles(x)} puntos`}`; }
    if (f) { $('#f-fecha').hidden = false; $('#f-fecha').textContent = `¡Se abrió una fecha de la gira! ${f.anio}: ${f.titulo}`; }
    if (d) { $('#f-ajuste').hidden = false; $('#b-ajustar').hidden = false; $('#f-ajuste p').textContent = `Tocaste casi siempre ${Math.round(Math.abs(d) * 1000)} ms ${d > 0 ? 'tarde' : 'temprano'}. Puede ser el retraso del sonido.`; $('#b-ajustar').onclick = () => { fijarAjuste(ajuste + d); Sonidos.tocar('elegir'); $('#f-ajuste p').textContent = 'Listo, sincronía corregida.'; $('#b-ajustar').hidden = true; }; }
    b.disabled = false; cambio = performance.now(); b.classList.toggle('arco', !!renglon); b.focus({ preventScroll: true });
  }
  function contar({ dd, v, u }, dura, corta) {
    return new Promise(listo => { const t0 = performance.now(); let tic = 0; (function paso(ms) { const x = corta() ? 1 : Math.min(1, Math.max(0, ms - t0) / dura); dd.textContent = Escena.miles(v * x) + u; if (x < 1 && ms - tic > 60) { tic = ms; Sonidos.tocar('conteo'); } if (x < 1) requestAnimationFrame(paso); else listo(); })(t0); });
  }
  function pedirNombre(c, clave, renglon, puesto) {
    $('#t-nombre').textContent = puesto === 1 ? '¡Primer puesto!' : '¡Entraste en la tabla!'; $('#n-puesto').textContent = `${puesto}º puesto\n${Escena.miles(renglon.puntos)} puntos`; ir('nombre'); Sonidos.tocar('tabla');
    Nombre.abrir({ recientes: Records.recientes(canciones), alTerminar: async n => { renglon.nombre = n; Nube.retener(null); Sonidos.tocar('listo'); verTabla(c, clave, renglon, true); await guardarPuntajes(c).catch(e => { console.error(e); cartel('No se pudo guardar el nombre en este teléfono.'); }); Nube.sincronizar(); } });
  }
  const COLORES = ['#fff', '#ffee00', '#ffaa00', '#ff6600', '#ff4433', '#ff55aa', '#00ddff', '#3399ff', '#22ee33', '#aaaabb'];
  function verTabla(c, clave, renglon, despues) {
    const hay = Object.keys(NIVELES).filter(k => k !== 'propia' || c.grabada); $('#b-tema').textContent = c.titulo + (despues ? ` · ${NIVELES[clave].nombre}` : '');
    $('#b-niveles').hidden = !!despues; $('#b-niveles').replaceChildren(...hay.map(k => { const b = nuevo('button', { type: 'button', className: 'chico', textContent: NIVELES[k].nombre }); b.setAttribute('aria-pressed', k === clave); b.onclick = () => { Sonidos.tocar('mover'); verTabla(c, k, null, false); }; return b; }));
    viendo = { c, clave, renglon }; pintarTabla(true);
    $('#b-otra').textContent = despues ? 'Otra vez' : '¡A tocar!'; $('#b-lista-temas').textContent = despues ? 'Elegir otro tema' : 'Volver'; $('#b-otra').onclick = () => { if (!despues) { nivel = clave; Almacen.anotar('nivel', nivel); } tocar(); }; if (donde !== 'tabla') ir('tabla');
  }
  // Al abrirla entran todos los renglones. Después, solo los que lleguen de otro teléfono.
  let viendo = null, filas = new Set();
  function pintarTabla(entera) {
    const { c, clave, renglon } = viendo, l = Records.tabla(c, clave), quien = r => r.id || r.nombre, antes = filas; filas = new Set(l.map(quien)); $('#b-estado').textContent = Nube.estado(c, clave);
    $('#b-lista').replaceChildren(...l.map((r, i) => { const f = nuevo('li', { className: [renglon && quien(r) === renglon.id && 'nueva', !entera && antes.has(quien(r)) && 'quieta'].filter(Boolean).join(' ') }, nuevo('span', { textContent: `${i + 1}º` }), nuevo('span', { textContent: Escena.miles(r.puntos) }), nuevo('span', { textContent: r.nombre })); f.style.setProperty('--c', COLORES[i]); f.style.setProperty('--i', entera ? i : 0); return f; }));
  }
  function llegaronRecords() { if (donde === 'tabla') pintarTabla(false); else if (Atraccion.activa()) Atraccion.actualizar(vidriera()); }
  function finGrabar(t) { tomas = [...t].sort((a, b) => a.t - b.t); $('#r-texto').textContent = tomas.length ? `Grabaste ${tomas.length} notas de ${cancion().titulo}.` : 'No tocaste ninguna nota.'; $('#r-guardar').hidden = !tomas.length; ocupado = false; ir('grabado'); }

  // ---------- Canciones ----------
  const decir = txt => { $('#c-estado').textContent = txt; };
  async function cargar(archivos) {
    if (ocupado) return; ocupado = true; const fallas = [], listas = []; navigator.storage?.persist?.().catch(() => {});
    for (const [i, a] of [...archivos].entries()) {
      const pre = archivos.length > 1 ? `${i + 1} de ${archivos.length}: ` : ''; decir(`${pre}abriendo ${a.name}…`);
      try {
        const bytes = await a.arrayBuffer(), archivo = new Blob([bytes], { type: a.type || 'audio/mpeg' }), datos = Catalogo.reconocer(a.name, await Almacen.etiquetas(archivo));
        if (canciones.some(c => c.archivo && c.archivo.size === archivo.size && c.titulo === datos.titulo)) { fallas.push(`${datos.titulo}: ya estaba en la lista.`); continue; }
        const buffer = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes); if (buffer.duration < 8) throw new Error('corta');
        const notas = await sacarNotas(buffer, v => decir(`${pre}armando las notas de ${datos.titulo}, ${Math.round(v * 100)} %`));
        const c = { id: crypto.randomUUID ? crypto.randomUUID() : 'c' + Date.now() + i, ...datos, archivo, notas, version: VERSION_NOTAS, records: {} }; await Almacen.guardar(c); canciones.splice(canciones.length - 1, 0, c); sel = c.id; Almacen.anotar('sel', sel); listas.push(c.titulo);
      } catch (e) { console.error(a.name, e); fallas.push(e.name === 'QuotaExceededError' ? `${a.name}: no queda espacio en el teléfono.` : e.message === 'corta' ? `${a.name}: dura muy poco.` : `${a.name}: no se pudo leer. Probá con MP3, M4A o WAV.`); }
    }
    ocupado = false; decir([listas.length ? `${listas.length === 1 ? 'Lista para tocar' : 'Listas para tocar'}: ${listas.join(', ')}.` : '', ...fallas].filter(Boolean).join('\n')); pintarTodo();
  }
  function pintarCanciones() {
    $('#c-lista').replaceChildren(...canciones.map(c => {
      const d = nuevo('details', {}, nuevo('summary', {}, nuevo('span', { textContent: c.titulo }, nuevo('small', { textContent: [c.banda, c.disco].filter(Boolean).join(' · ') }))));
      if (c.archivo && !c.remoto) for (const [k, et] of [['titulo', 'Título'], ['banda', 'Banda']]) { const i = nuevo('input', { value: c[k], maxLength: 80, autocomplete: 'off' }); i.onchange = async () => { const v = i.value.trim(); if (!v && k === 'titulo') { i.value = c.titulo; return; } c[k] = v; await Almacen.guardar(c); d.querySelector('summary span').firstChild.data = c.titulo; d.querySelector('small').textContent = [c.banda, c.disco].filter(Boolean).join(' · '); pintarLista(); }; d.append(nuevo('label', { className: 'campo' }, et, i)); }
      const g = nuevo('button', { type: 'button', className: 'secundario', textContent: c.grabada ? 'Volver a grabar tus notas' : 'Grabar tus propias notas' }); g.onclick = () => { sel = c.id; tocar(true); }; d.append(nuevo('p', { textContent: 'Suena el tema, tocás las cuerdas y eso queda como un nivel más.' }), g);
      if (c.archivo && !c.remoto) d.append(conSeguro('Borrar canción', 'Tocá otra vez para borrarla', async () => { await Almacen.borrar(c.id); canciones = canciones.filter(x => x !== c); if (cache?.id === c.id) cache = null; pintarTodo(); }));
      return d;
    }));
    pintarBajar(); const tengo = new Set(canciones.filter(c => !/^Demo/.test(c.disco)).map(c => Catalogo.plano(c.titulo))), faltan = Catalogo.DISCOS.map(d => ({ ...d, temas: d.temas.filter(t => !tengo.has(Catalogo.plano(t))) })).filter(d => d.temas.length);
    $('#c-faltan').hidden = !faltan.length || canciones.some(c => c.remoto); $('#c-faltan summary').textContent = `Temas de la discografía que faltan (${faltan.reduce((s, d) => s + d.temas.length, 0)})`;
    $('#c-faltan div').replaceChildren(...faltan.map(d => nuevo('div', { className: 'disco' }, nuevo('strong', { textContent: `${d.disco}, ${d.banda} (${d.anio})` }), nuevo('span', { textContent: d.temas.join(', ') + '. ' }), nuevo('a', { href: d.link, target: '_blank', rel: 'noopener', textContent: d.bajable ? 'Ver en el SoundCloud de la banda' : 'Escuchar el disco' }))));
  }
  // Botón que pide un segundo toque antes de borrar algo.
  function conSeguro(texto, pregunta, hacer, b = nuevo('button', { type: 'button', className: 'secundario' })) { let seguro = 0; b.textContent = texto; b.onclick = async () => { if (!seguro) { Sonidos.tocar('error'); b.textContent = pregunta; seguro = setTimeout(() => { seguro = 0; b.textContent = texto; }, 4000); return; } clearTimeout(seguro); seguro = 0; b.textContent = texto; await hacer(b); }; return b; }

  // ---------- Canciones que ya vienen en la web ----------
  async function entrar(codigo) {
    const x = await Musica.entrar(codigo), hay = new Map((await Almacen.canciones()).map(c => [c.id, c]));
    for (const n of x.canciones) {
      const v = hay.get(n.id); if (v && Object.keys(n).every(k => JSON.stringify(v[k]) === JSON.stringify(n[k]))) continue;   // al día: no se reescribe el audio guardado
      await Almacen.guardar(v?.remoto?.archivo === n.remoto.archivo ? { ...v, ...n } : { ...n, archivo: null, records: v?.records || {}, tablas: v?.tablas || {} });
    }
    for (const c of hay.values()) if (c.remoto && !x.canciones.some(n => n.id === c.id)) await Almacen.borrar(c.id);   // lo que se sacó de la web también se va del teléfono
    await Almacen.anotar('codigo', Musica.limpiar(codigo)); await leerCanciones(); Nube.conectar(x.records); return x;
  }
  async function traerFotos(lista) {
    const antes = await Almacen.leer('fotos') || {}, ahora = {};
    for (const [k, r] of Object.entries(lista).sort(([a]) => a === 'sprites' ? -1 : 1)) try { const igual = antes[k]?.archivo === r.archivo; ahora[k] = igual ? antes[k] : { archivo: r.archivo, blob: await Musica.bajar(r) }; if (!igual || !tengoFoto(k)) await mostrarFoto(k, ahora[k].blob); } catch (e) { console.warn('Foto', k, e); }
    await Almacen.anotar('fotos', ahora); if (donde === 'gira') pintarGira();
  }
  const tengoFoto = k => k === 'sprites' ? Arte.hayFotos() : !!fotos[k];
  async function mostrarFoto(k, blob) { if (k === 'sprites') Arte.ponerSprites(await blob.arrayBuffer()); else fotos[k] = URL.createObjectURL(blob); }
  // Con onload y no con decode(): decode() puede quedar esperando si la pantalla está oculta.
  const cargarImagen = u => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error('imagen')); i.src = u; });
  function pintarBajar() { const f = canciones.filter(c => c.remoto && !c.archivo), b = $('#b-bajar'); b.hidden = !f.length || !Musica.lista(); b.textContent = `Guardar ${f.length === canciones.filter(c => c.remoto).length ? `las ${f.length} en el teléfono` : f.length === 1 ? 'la que falta' : `las ${f.length} que faltan`} (${Math.ceil(f.reduce((s, c) => s + c.remoto.bytes, 0) / 1048576)} MB)`; $('#c-codigo').hidden = canciones.some(c => c.remoto); }
  async function bajarTodas() {
    if (ocupado) return; ocupado = true; const f = canciones.filter(c => c.remoto && !c.archivo), prendida = await navigator.wakeLock?.request('screen').catch(() => null);
    try { for (const [i, c] of f.entries()) await traer(c, v => decir(`${i + 1} de ${f.length}: ${c.titulo}, ${Math.round(v * 100)} %`)); decir('Listo: quedaron guardadas.'); } catch (e) { console.error(e); decir('Se cortó la bajada. Revisá la conexión y probá otra vez.'); }
    prendida?.release(); ocupado = false; pintarBajar();
  }

  async function exportar() {
    decir('Preparando el archivo…'); const b = await Almacen.empaquetar(canciones.filter(c => c.archivo || c.id === 'demo'), { ajuste, foto, version: 8 }), f = new File([b], 'gira-gaby-zero.gira', { type: 'application/octet-stream' });
    try { if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); decir('Listo.'); return; } } catch (e) { if (e.name === 'AbortError') { decir(''); return; } console.warn(e); }
    const u = URL.createObjectURL(b), a = nuevo('a', { href: u, download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); decir('Archivo guardado en Descargas.');
  }
  async function importar(a) {
    decir('Abriendo el archivo…'); try { const x = await Almacen.desempaquetar(a); for (const c of x.canciones) { Records.adoptar(c, !(x.ajustes.version >= 8)); const v = canciones.find(y => y.id === c.id); if (v) { c.records = { ...c.records, ...v.records }; c.tablas = Records.unir(c.tablas, v.tablas); } await Almacen.guardar(c); } await guardarPuntajes(...x.canciones); await leerCanciones(); decir(`Listo: ${x.canciones.filter(c => c.archivo).length} canciones.`); pintarTodo(); Nube.sincronizar(); }
    catch (e) { console.error(e); decir('Ese archivo no se pudo abrir. Tiene que ser el que termina en .gira.'); }
  }

  // ---------- Modo servicio ----------
  function fijarAjuste(v) { ajuste = Math.max(-0.15, Math.min(0.35, Math.round(v * 200) / 200)); Almacen.anotar('ajuste', ajuste); $('#i-ajuste').value = ajuste * 1000; $('#o-ajuste').textContent = Math.round(ajuste * 1000) + ' ms'; }
  function fijarSonidos(si) { Sonidos.prender(si); $('#b-sonidos').textContent = si ? 'Prendidos' : 'Apagados'; $('#b-sonidos').setAttribute('aria-pressed', si); }
  async function deCero() { await Nube.olvidarme(); for (const c of canciones) { c.records = {}; c.tablas = {}; } await guardarPuntajes(...canciones); ultimo = 0; Sonidos.tocar('volver'); pintarTodo(); Nube.sincronizar(); }

  const pintarTodo = () => { pintarLista(); pintarCanciones(); pintarGira(); if (Atraccion.activa()) Atraccion.actualizar(vidriera()); };
  async function leerCanciones() { const hay = new Map(canciones.map(c => [c.id, c])), l = (await Almacen.canciones()).map(c => hay.has(c.id) ? Object.assign(hay.get(c.id), c) : c), d = l.find(c => c.id === 'demo') || DEMO; for (const c of [...l, d]) if (puntajes[c.id]) Object.assign(c, puntajes[c.id]); canciones = [...l.filter(c => c.id !== 'demo').sort((a, b) => (a.orden ?? 999) - (b.orden ?? 999) || grupo(a).localeCompare(grupo(b), 'es') || a.titulo.localeCompare(b.titulo, 'es')), d]; }

  // ---------- Conexiones ----------
  $('#b-ficha').onclick = async () => { if (!Atraccion.activa()) return; Juego.audio(); Sonidos.tocar('ficha'); Atraccion.ficha(); const mio = ++turno; await esperar(620); if (mio !== turno || donde !== 'portada') return; pintarLista(); ir('temas'); };
  $('#b-tocar').onclick = () => { Juego.audio(); };   // iOS solo deja sonar si se pide dentro del toque
  $('#elegir').onsubmit = e => { e.preventDefault(); tocar(); };
  $('#b-records').onclick = () => { Sonidos.tocar('elegir'); verTabla(cancion(), nivel, null, false); Nube.sincronizar(); };
  $('#b-gira').onclick = () => { Sonidos.tocar('elegir'); ir('gira'); pintarGira(); };
  $('#b-servicio').onclick = () => { Sonidos.tocar('elegir'); fijarAjuste(ajuste); ir('servicio'); };
  $('#b-canciones').onclick = () => { Sonidos.tocar('elegir'); decir(''); pintarCanciones(); ir('canciones'); };
  const volver = a => { if (ocupado) return; Sonidos.tocar('volver'); if (a === 'temas') pintarLista(); ir(a); };
  document.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => volver(b.dataset.ir));
  $('#b-lista-temas').onclick = () => volver('temas');
  $('#s-final').addEventListener('pointerdown', () => { if (performance.now() - cambio > 600) apurar?.(); });
  // Un toque doble no cuenta para la pantalla que recién aparece: así nadie pasa de largo la carga del nombre.
  document.addEventListener('click', e => { if (e.isTrusted && performance.now() - cambio < 300) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  $('#a-listo').onclick = () => $('#d-cartel').close();
  $('#i-audio').onchange = async e => { await cargar(e.target.files); e.target.value = ''; };
  $('#i-paquete').onchange = async e => { if (e.target.files[0]) await importar(e.target.files[0]); e.target.value = ''; };
  $('#i-ajuste').oninput = e => fijarAjuste(e.target.value / 1000);
  $('#b-sonidos').onclick = () => { fijarSonidos(!Sonidos.prendidos); Almacen.anotar('sonidos', Sonidos.prendidos); Sonidos.tocar('elegir'); };
  conSeguro('Borrar mis récords y estrellas', 'Tocá otra vez: se borra lo tuyo', async b => { await deCero(); b.textContent = 'Listo, todo en cero'; }, $('#b-cero'));
  $('#b-exportar').onclick = exportar; $('#b-bajar').onclick = bajarTodas;
  $('#c-codigo').onsubmit = async e => { e.preventDefault(); decir('Buscando tus canciones…'); try { const x = await entrar($('#i-codigo').value); decir(`Listo: ${x.canciones.length} canciones.`); pintarTodo(); traerFotos(x.fotos); } catch (x) { console.error(x); decir(x.name === 'OperationError' ? 'Ese código no es. Fijate en el link que te pasaron.' : 'No se pudo conectar. Probá otra vez.'); } };
  addEventListener('hashchange', () => location.reload());
  $('#b-pausa').onclick = () => Juego.activo() ? Juego.pausar() : salir();
  const seguir = () => { $('#d-pausa').close(); Juego.seguir().catch(() => $('#d-pausa').showModal()); };
  $('#p-seguir').onclick = seguir; $('#d-pausa').addEventListener('cancel', e => { e.preventDefault(); seguir(); });
  $('#p-otra').onclick = () => tocar(!!Juego.activo()?.grabando); $('#p-salir').onclick = () => { Sonidos.tocar('volver'); salir(); };
  $('#r-guardar').onclick = async () => { const c = cancion(); c.grabada = tomas; delete c.records.propia; if (c.tablas) delete c.tablas.propia; await Almacen.guardar(c); await guardarPuntajes(c); nivel = 'propia'; Almacen.anotar('nivel', nivel); Sonidos.tocar('listo'); salir(); };
  $('#r-otra').onclick = () => tocar(true); $('#r-descartar').onclick = () => { Sonidos.tocar('volver'); salir(); };
  addEventListener('keydown', e => { if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return; const a = { temas: 'portada', gira: 'temas', servicio: 'temas', canciones: 'servicio', tabla: 'temas' }[donde]; if (a) volver(a); });
  addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); if (Juego.activo() || ocupado || !e.dataTransfer.files.length) return; if (donde !== 'canciones') $('#b-canciones').click(); cargar(e.dataTransfer.files); });
  // Se rearma solo si cambió el tamaño o los márgenes. El iPhone a veces avisa antes de terminar de girar, por eso también se los vigila.
  let forma = ''; const comoEsta = () => { const r = lienzo.parentElement.getBoundingClientRect(); return [r.width, r.height, devicePixelRatio, ...Object.values(margen())].join(); };
  function acomodar() { const f = comoEsta(); if (f === forma) return; forma = f; medidas(); Atraccion.acomodar(); Fondos.acomodar(); Juego.acomodar(); if (donde === 'temas') centrarElegida(); if (donde === 'gira') lugarGira(); }
  addEventListener('resize', acomodar); { const ojo = new ResizeObserver(acomodar); ojo.observe(lienzo.parentElement); ojo.observe($('#margenes'), { box: 'border-box' }); }
  document.addEventListener('touchstart', () => {}, { passive: true });   // sin esto el iPhone no muestra los botones apretados
  Juego.conectar(lienzo);

  // ---------- Arranque ----------
  forma = comoEsta(); medidas(); const guarda = await Almacen.abrir(); puntajes = await Almacen.leer('puntajes') || {}; await leerCanciones();
  await Nube.abrir({ canciones: () => canciones, guardar: guardarPuntajes, alCambiar: llegaronRecords, mirando: () => ['juego', 'nombre'].includes(donde) ? null : ['portada', 'tabla'].includes(donde) });
  sel = await Almacen.leer('sel') || canciones[0].id; nivel = await Almacen.leer('nivel') || 'facil'; ajuste = await Almacen.leer('ajuste') || 0; foto = await Almacen.leer('foto') || null; fijarSonidos(await Almacen.leer('sonidos') ?? true);
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent); $('#pista-ios').hidden = !ios || navigator.standalone === true;
  const codigo = new URLSearchParams(location.hash.slice(1)).get('c') || await Almacen.leer('codigo');
  if (codigo) nota = 'Trayendo las canciones de Gaby…'; else if (!guarda) nota = 'Este navegador no deja guardar: los récords se pierden al cerrar. Salí del modo privado.';
  // Primero lo guardado en el teléfono; las canciones de la web se piden aparte, sin esperar a las fotos.
  const guardadas = (async () => { for (const [k, x] of Object.entries(await Almacen.leer('fotos') || {})) if (k === 'sprites' || /volando|sanpablo|roxy/.test(k)) await mostrarFoto(k, x.blob).catch(console.warn); })();
  await Promise.race([guardadas, esperar(400)]); pintarTodo(); ir('portada');
  if (codigo) entrar(codigo).then(x => { if (!canciones.some(c => c.id === sel) || sel === 'demo' && !total()) sel = canciones[0].id; if (!Juego.activo() && !ocupado) { pintarTodo(); if (donde === 'temas') centrarElegida(); } return guardadas.then(() => traerFotos(x.fotos)); }).catch(e => { console.error(e); pintarNota(e.name === 'OperationError' ? 'El código del link no es válido. Pedí el link completo.' : 'No se pudieron traer las canciones. Revisá la conexión y volvé a abrir.'); });
})();
