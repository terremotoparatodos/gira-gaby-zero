// node pruebas/analisis.mjs — compara las notas detectadas con los tiempos reales del tema de prueba.
import assert from 'node:assert/strict';
import '../js/analisis.js'; import '../js/demo.js';
const d = Demo.crear(), t0 = Date.now(), r = await Analisis.analizar(d.muestras, d.sr);
console.log('análisis', Date.now() - t0, 'ms · bpm', r.bpm);
const todos = []; for (let q = 0; q < 160; q++) todos.push(0.2 + q * 60 / 224); todos.push(...d.punteo);
for (const [k, notas] of Object.entries(r.niveles)) {
  const err = notas.map(n => todos.reduce((m, t) => Math.abs(n.t - t) < Math.abs(m) ? n.t - t : m, 9));
  const media = err.reduce((a, b) => a + b, 0) / err.length, peor = Math.max(...err.map(Math.abs));
  const porCarril = Array(Analisis.NIVELES[k].carriles).fill(0); notas.forEach(n => porCarril[n.c]++);
  console.log(k, notas.length, 'notas · error medio', (media * 1e3).toFixed(1), 'ms · peor', (peor * 1e3).toFixed(1), 'ms · carriles', porCarril.join('/'), '· largas', notas.filter(n => n.d).length);
  assert(Math.abs(media) < 0.012 && err.filter(e => Math.abs(e) > 0.04).length < notas.length * 0.03);
  assert(porCarril.every(n => n > notas.length * 0.06));
  for (let i = 1; i < notas.length; i++) if (notas[i].t !== notas[i - 1].t) assert(notas[i].t - notas[i - 1].t >= Analisis.NIVELES[k].separacion - 0.002);
}
assert(Math.abs(r.bpm - 112) <= 3);
assert.deepEqual((await Analisis.analizar(new Float32Array(22050 * 3), 22050)).niveles.facil, []);
console.log('OK');
