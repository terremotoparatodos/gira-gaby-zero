// Pantallas: lista de temas, carga de canciones, gira, ajustes y resultados.
(async function () {
  const $ = s => document.querySelector(s), nuevo = (t, props = {}, ...hijos) => { const e = Object.assign(document.createElement(t), props); e.append(...hijos); return e; };
  const NIVELES = { ...Analisis.NIVELES, propia: { nombre: 'Tu versión', carriles: 5, ventana: 0.12 } };
  const DEMO = { id: 'demo', titulo: 'Prueba de sonido', banda: 'Tema de práctica', disco: '', archivo: null, records: {} };
  const FRASES = ['La próxima sale', 'Prueba de sonido', 'Fue tomando forma', 'Buen show', 'Noche redonda', 'Se vino abajo el lugar'];
  const VERSION_NOTAS = 2;
  let canciones = [], sel = 'demo', nivel = 'facil', ajuste = 0, foto = null, cache = null, ocupado = false, tomas = null;

  const cancion = () => canciones.find(c => c.id === sel) || canciones[0];
  const mejor = c => Math.max(0, ...Object.values(c.records || {}).map(r => r.estrellas));
  const total = () => canciones.reduce((s, c) => s + mejor(c), 0);
  const estrellas = n => '★'.repeat(n) + '☆'.repeat(5 - n);
  const margen = () => { const s = getComputedStyle($('#margenes')); return { arriba: parseFloat(s.paddingTop), der: parseFloat(s.paddingRight), abajo: parseFloat(s.paddingBottom), izq: parseFloat(s.paddingLeft) }; };

  // ---------- Inicio ----------
  function pintarLista() {
    $('#lista').replaceChildren(...canciones.map(c => {
      const r = nuevo('input', { type: 'radio', name: 'tema', value: c.id, checked: c.id === cancion().id }), n = mejor(c), e = nuevo('span', { className: 'est', textContent: n ? estrellas(n) : '' }); if (n) { e.setAttribute('role', 'img'); e.setAttribute('aria-label', n + ' de 5 estrellas'); }
      r.onchange = () => { sel = c.id; Almacen.anotar('sel', sel); pintarNiveles(); };
      return nuevo('label', {}, r, nuevo('b', { textContent: c.titulo }), nuevo('small', { textContent: [c.banda, c.disco].filter(Boolean).join(' · ') }), e);
    }));
    $('#vacio').hidden = canciones.length > 1; pintarNiveles();
  }
  function pintarNiveles() {
    const hay = Object.keys(NIVELES).filter(k => k !== 'propia' || cancion().grabada); if (!hay.includes(nivel)) nivel = 'facil';
    $('#niveles').replaceChildren($('#niveles legend'), ...hay.map(k => { const r = nuevo('input', { type: 'radio', name: 'nivel', value: k, checked: k === nivel }); r.onchange = () => { nivel = k; Almacen.anotar('nivel', k); }; return nuevo('label', {}, r, nuevo('span', { textContent: NIVELES[k].nombre }), nuevo('small', { textContent: NIVELES[k].carriles + ' cuerdas' })); }));
  }
  function pintarGira(elegida) {
    const s = total(), G = Catalogo.GIRA, abiertas = G.filter(f => f.estrellas <= s).length, prox = G[abiertas]; elegida ??= abiertas - 1;
    $('#g-estado').textContent = prox ? `Tenés ${s} ${s === 1 ? 'estrella' : 'estrellas'}. La próxima fecha se abre con ${prox.estrellas}.` : `Completaste la gira con ${s} estrellas.`;
    $('#fechas').replaceChildren(...G.map((f, i) => { const b = nuevo('button', { type: 'button', textContent: f.anio }); b.setAttribute('aria-pressed', i === elegida); b.onclick = () => { const x = $('#fechas').scrollLeft; pintarGira(i); $('#fechas').scrollLeft = x; $('#fechas').children[i].firstChild.focus({ preventScroll: true }); }; return nuevo('li', { className: i < abiertas ? 'abierta' : '' }, b); }));
    $('#fechas').scrollLeft = Math.max(0, elegida - 3) * 74;
    const f = G[elegida], falta = f.estrellas - s; $('#g-texto').replaceChildren(nuevo('strong', { textContent: falta > 0 ? 'Fecha cerrada' : f.titulo }), falta > 0 ? `Te ${falta === 1 ? 'falta 1 estrella' : `faltan ${falta} estrellas`} para llegar a ${f.anio}.` : f.texto);
  }
  const pintarEmblema = () => Escena.emblema($('#aro'), $('#centro'));

  // ---------- Audio y notas ----------
  async function abrirAudio(c) {
    if (cache && cache.id === c.id) return cache.buffer; let buffer;
    if (!c.archivo) { const d = Demo.crear(); buffer = new OfflineAudioContext(1, 1, d.sr).createBuffer(1, d.muestras.length, d.sr); buffer.getChannelData(0).set(d.muestras); }
    else buffer = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await c.archivo.arrayBuffer());
    cache = { id: c.id, buffer }; return buffer;
  }
  async function sacarNotas(buffer, avance) {
    const o = new OfflineAudioContext(1, Math.ceil(buffer.duration * 22050), 22050), s = o.createBufferSource(); s.buffer = buffer; s.connect(o.destination); s.start();
    return Analisis.analizar((await o.startRendering()).getChannelData(0), 22050, avance);
  }

  // ---------- Partida ----------
  let avisoT; const avisar = (txt, ms = 1600) => { const a = $('#aviso'); clearTimeout(avisoT); a.textContent = txt; a.classList.add('ver'); if (ms) avisoT = setTimeout(() => a.classList.remove('ver'), ms); };
  async function tocar(grabando = false) {
    if (ocupado) return; ocupado = true; Juego.audio(); const c = cancion(), clave = grabando ? 'propia' : nivel;
    document.querySelectorAll('dialog[open]').forEach(d => d.close()); $('#inicio').hidden = true; $('#juego').hidden = false; $('#juego').classList.toggle('grabando', grabando);
    $('#h-puntos').textContent = grabando ? 'Grabando' : '0'; $('#h-titulo').textContent = c.titulo; $('#h-progreso i').style.transform = 'scaleX(0)'; avisar('Afinando…', 0);
    try {
      const buffer = await abrirAudio(c); if (!c.notas || c.version !== VERSION_NOTAS) { c.notas = await sacarNotas(buffer); c.version = VERSION_NOTAS; await Almacen.guardar(c); }
      const notas = grabando ? [] : clave === 'propia' ? c.grabada : c.notas.niveles[clave];
      await Juego.empezar({ canvas: $('#pista'), buffer, notas, pulsos: c.notas.pulsos, nivel: NIVELES[clave], clave, ajuste, margen, grabando, alCuadro, alAcertar, alPausar: () => { $('#p-tema').textContent = c.titulo; $('#d-pausa').showModal(); }, alTerminar: (p, t, auto) => grabando ? finGrabar(t) : terminar(c, clave, p, auto) });
      avisar(grabando ? 'Tocá las cuerdas como quieras que salgan las notas' : total() ? c.titulo : 'Tocá la cuerda cuando la púa llega a su lugar', 3200);
    } catch (e) { console.error(e); salir(); alert(e.message === 'sin-audio' ? 'El teléfono no dejó arrancar el sonido. Tocá «¡A tocar!» otra vez.' : 'No se pudo abrir esta canción. Probá cargarla de nuevo.'); }
    ocupado = false;
  }
  let puntosVistos = -1; function alCuadro(p, t, dur) { const n = Math.round(p.puntos); if (n !== puntosVistos && !$('#juego').classList.contains('grabando')) { puntosVistos = n; $('#h-puntos').textContent = n.toLocaleString('es-AR'); } $('#h-progreso i').style.transform = `scaleX(${Math.max(0, Math.min(1, t / dur))})`; }
  function alAcertar(p) { if (p.racha === 25 || p.racha === 50 || (p.racha && p.racha % 100 === 0)) avisar(`¡${p.racha} seguidas!`, 1100); }
  function salir() { Juego.detener(); $('#juego').hidden = true; $('#inicio').hidden = false; puntosVistos = -1; pintarLista(); pintarGira(); }

  async function terminar(c, clave, p, auto) {
    const antes = total(), n = p.estrellas, viejo = c.records[clave], record = !auto && p.puntos > 0 && (!viejo || p.puntos > viejo.puntos);
    if (!auto && p.puntos > 0) { c.records[clave] = { puntos: Math.max(Math.round(p.puntos), viejo?.puntos || 0), estrellas: Math.max(n, viejo?.estrellas || 0), precision: Math.max(p.precision, viejo?.precision || 0), racha: Math.max(p.mejorRacha, viejo?.racha || 0) }; await Almacen.guardar(c); }
    $('#t-final').textContent = FRASES[n]; $('#f-tema').textContent = `${c.titulo}, ${NIVELES[clave].nombre.toLowerCase()}${record && viejo ? '. Récord nuevo.' : ''}`;
    $('#f-estrellas').replaceChildren('★'.repeat(n), nuevo('span', { textContent: '★'.repeat(5 - n) })); $('#f-estrellas').setAttribute('aria-label', n + ' de 5 estrellas');
    $('#f-datos').replaceChildren(...[['puntos', Math.round(p.puntos).toLocaleString('es-AR')], ['aciertos', Math.round(p.precision * 100) + '%'], ['mejor racha', p.mejorRacha]].map(([k, v]) => nuevo('div', {}, nuevo('dt', { textContent: k }), nuevo('dd', { textContent: v }))));
    const f = [...Catalogo.GIRA].reverse().find(f => f.estrellas > antes && f.estrellas <= total()); $('#f-fecha').hidden = !f; if (f) $('#f-fecha').replaceChildren(nuevo('strong', { textContent: `${f.anio}: ${f.titulo}` }), f.texto);
    const d = p.ajusteSugerido(); $('#f-ajuste').hidden = !d; $('#f-ajuste p').textContent = `Tocaste casi siempre ${Math.round(Math.abs(d) * 1000)} ms ${d > 0 ? 'tarde' : 'temprano'}. Puede ser el retraso del sonido.`;
    $('#b-ajustar').onclick = () => { fijarAjuste(ajuste + d); $('#f-ajuste p').textContent = 'Listo, sincronía corregida.'; $('#b-ajustar').hidden = true; }; $('#b-ajustar').hidden = false;
    $('#d-final').showModal();
  }
  function finGrabar(t) { tomas = [...t].sort((a, b) => a.t - b.t); $('#r-texto').textContent = tomas.length ? `Grabaste ${tomas.length} notas de ${cancion().titulo}.` : 'No tocaste ninguna nota.'; $('#r-guardar').hidden = !tomas.length; $('#d-grabado').showModal(); }

  // ---------- Canciones ----------
  const decir = (txt, donde = '#c-estado') => { $(donde).textContent = txt; };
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
      if (c.archivo) for (const [k, et] of [['titulo', 'Título'], ['banda', 'Banda']]) { const i = nuevo('input', { value: c[k], maxLength: 80, autocomplete: 'off' }); i.onchange = async () => { const v = i.value.trim(); if (!v && k === 'titulo') { i.value = c.titulo; return; } c[k] = v; await Almacen.guardar(c); d.querySelector('summary span').firstChild.data = c.titulo; d.querySelector('small').textContent = [c.banda, c.disco].filter(Boolean).join(' · '); pintarLista(); }; d.append(nuevo('label', { className: 'campo' }, et, i)); }
      const g = nuevo('button', { type: 'button', className: 'secundario', textContent: c.grabada ? 'Volver a grabar tus notas' : 'Grabar tus propias notas' }); g.onclick = () => { sel = c.id; tocar(true); }; d.append(nuevo('p', { textContent: 'Suena el tema, tocás las cuerdas y eso queda como un nivel más.' }), g);
      if (c.archivo) { const b = nuevo('button', { type: 'button', className: 'secundario', textContent: 'Borrar canción' }); let seguro = false; b.onclick = async () => { if (!seguro) { seguro = true; b.textContent = 'Tocá otra vez para borrarla'; setTimeout(() => { seguro = false; b.textContent = 'Borrar canción'; }, 4000); return; } await Almacen.borrar(c.id); canciones = canciones.filter(x => x !== c); if (cache?.id === c.id) cache = null; pintarTodo(); }; d.append(b); }
      return d;
    }));
    const tengo = new Set(canciones.map(c => Catalogo.plano(c.titulo))), faltan = Catalogo.DISCOS.map(d => ({ ...d, temas: d.temas.filter(t => !tengo.has(Catalogo.plano(t))) })).filter(d => d.temas.length);
    $('#c-faltan').hidden = !faltan.length; $('#c-faltan summary').textContent = `Temas de la discografía que faltan (${faltan.reduce((s, d) => s + d.temas.length, 0)})`;
    $('#c-faltan div').replaceChildren(...faltan.map(d => nuevo('div', { className: 'disco' }, nuevo('strong', { textContent: `${d.disco}, ${d.banda} (${d.anio})` }), nuevo('span', { textContent: d.temas.join(', ') + '. ' }), nuevo('a', { href: d.link, target: '_blank', rel: 'noopener', textContent: d.bajable ? 'Ver en el SoundCloud de la banda' : 'Escuchar el disco' }))));
  }
  async function exportar() {
    decir('Preparando el archivo…'); const b = await Almacen.empaquetar(canciones, { ajuste, foto }), f = new File([b], 'gira-gaby-zero.gira', { type: 'application/octet-stream' });
    try { if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); decir('Listo.'); return; } } catch (e) { if (e.name === 'AbortError') { decir(''); return; } console.warn(e); }
    const u = URL.createObjectURL(b), a = nuevo('a', { href: u, download: f.name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); decir('Archivo guardado en Descargas.');
  }
  async function importar(a) {
    decir('Abriendo el archivo…'); try { const x = await Almacen.desempaquetar(a); for (const c of x.canciones) { const v = canciones.find(y => y.id === c.id); if (v) c.records = { ...c.records, ...v.records }; await Almacen.guardar(c); } if (x.foto && !foto) await fijarFoto(x.foto); await leerCanciones(); decir(`Listo: ${x.canciones.filter(c => c.archivo).length} canciones.`); pintarTodo(); }
    catch (e) { console.error(e); decir('Ese archivo no se pudo abrir. Tiene que ser el que termina en .gira.'); }
  }

  // ---------- Ajustes ----------
  function fijarAjuste(v) { ajuste = Math.max(-0.15, Math.min(0.35, Math.round(v * 200) / 200)); Almacen.anotar('ajuste', ajuste); $('#i-ajuste').value = ajuste * 1000; $('#o-ajuste').textContent = Math.round(ajuste * 1000) + ' ms'; }
  async function fijarFoto(blob) {
    if (!blob) { foto = null; Escena.ponerFoto(null); await Almacen.anotar('foto', null); }
    else {
      const u = URL.createObjectURL(blob), img = new Image(); img.src = u; try { await img.decode(); } finally { URL.revokeObjectURL(u); }
      const e = Math.min(1, 900 / Math.min(img.naturalWidth, img.naturalHeight)), c = nuevo('canvas', { width: Math.round(img.naturalWidth * e), height: Math.round(img.naturalHeight * e) }); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      Escena.ponerFoto(c); foto = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.88)); await Almacen.anotar('foto', foto);
    }
    $('#b-quitar-foto').hidden = !foto; pintarEmblema();
  }

  const pintarTodo = () => { pintarLista(); pintarCanciones(); pintarGira(); };
  async function leerCanciones() { const l = await Almacen.canciones(), d = l.find(c => c.id === 'demo') || DEMO; canciones = [...l.filter(c => c.id !== 'demo').sort((a, b) => a.titulo.localeCompare(b.titulo, 'es')), d]; }

  // ---------- Conexiones ----------
  $('#b-tocar').onclick = () => { Juego.audio(); };   // iOS solo deja sonar si se pide dentro del toque
  $('#elegir').onsubmit = e => { e.preventDefault(); tocar(); };
  $('#b-canciones').onclick = () => { decir(''); pintarCanciones(); $('#d-canciones').showModal(); };
  $('#b-ajustes').onclick = () => { decir('', '#a-estado'); fijarAjuste(ajuste); $('#d-ajustes').showModal(); };
  document.querySelectorAll('[data-cerrar]').forEach(b => b.onclick = () => b.closest('dialog').close());
  $('#d-canciones').addEventListener('cancel', e => { if (ocupado) e.preventDefault(); });
  $('#i-audio').onchange = async e => { await cargar(e.target.files); e.target.value = ''; };
  $('#i-paquete').onchange = async e => { if (e.target.files[0]) await importar(e.target.files[0]); e.target.value = ''; };
  $('#i-foto').onchange = async e => { try { if (e.target.files[0]) { await fijarFoto(e.target.files[0]); decir('Foto puesta en el emblema.', '#a-estado'); } } catch (x) { console.error(x); decir('Esa imagen no se pudo abrir.', '#a-estado'); } e.target.value = ''; };
  $('#b-quitar-foto').onclick = () => { fijarFoto(null); decir('Foto quitada.', '#a-estado'); };
  $('#i-ajuste').oninput = e => fijarAjuste(e.target.value / 1000);
  $('#b-exportar').onclick = exportar;
  $('#b-pausa').onclick = Juego.pausar;
  const seguir = () => { $('#d-pausa').close(); Juego.seguir().catch(() => $('#d-pausa').showModal()); };
  $('#p-seguir').onclick = seguir; $('#d-pausa').addEventListener('cancel', e => { e.preventDefault(); seguir(); });
  $('#p-otra').onclick = () => tocar(!!Juego.activo()?.grabando); $('#p-salir').onclick = () => { $('#d-pausa').close(); salir(); };
  $('#f-otra').onclick = () => tocar(); const alaLista = () => { $('#d-final').close(); salir(); }; $('#f-lista').onclick = alaLista; $('#d-final').addEventListener('cancel', e => { e.preventDefault(); alaLista(); });
  $('#r-guardar').onclick = async () => { const c = cancion(); c.grabada = tomas; delete c.records.propia; await Almacen.guardar(c); nivel = 'propia'; Almacen.anotar('nivel', nivel); $('#d-grabado').close(); salir(); };
  $('#r-otra').onclick = () => tocar(true); $('#r-descartar').onclick = () => { $('#d-grabado').close(); salir(); }; $('#d-grabado').addEventListener('cancel', e => e.preventDefault());
  addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); if (Juego.activo() || !e.dataTransfer.files.length) return; if (!$('#d-canciones').open) $('#b-canciones').click(); cargar(e.dataTransfer.files); });
  Juego.conectar($('#pista'));

  // ---------- Arranque ----------
  const guarda = await Almacen.abrir(); await leerCanciones();
  sel = await Almacen.leer('sel') || canciones[0].id; nivel = await Almacen.leer('nivel') || 'facil'; ajuste = await Almacen.leer('ajuste') || 0;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent); $('#pista-ios').hidden = !ios || navigator.standalone === true;
  pintarTodo(); if (!guarda) { $('#vacio').hidden = false; $('#vacio').textContent = 'Este navegador no deja guardar: las canciones se pierden al cerrar. Salí del modo privado.'; }
  const f = await Almacen.leer('foto'); if (f) await fijarFoto(f).catch(console.error);
  await Promise.race([document.fonts.load('40px "Russo One"', 'GABY'), new Promise(r => setTimeout(r, 2500))]).catch(() => {}); pintarEmblema();
})();
