// Arma las notas fuera del hilo de la pantalla: así la animación de carga no se traba.
importScripts('analisis.js' + location.search);
onmessage = async e => { const r = await Analisis.analizar(e.data.x, e.data.sr, avance => postMessage({ avance })); postMessage({ r }); };
