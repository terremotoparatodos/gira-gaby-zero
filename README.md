# Gaby Zero: la gira

Juego de guitarra para el navegador, pensado para celular, con las canciones de Gaby Zero (ZERO, Killertrip, Coverheads).

- Las canciones se cargan en cada teléfono (MP3, M4A, WAV, FLAC) y quedan guardadas ahí. **No hay música en este repositorio ni se sube a ningún lado.**
- El juego escucha cada archivo y arma las notas: Fácil (3 cuerdas), Normal (4) y Difícil (5). También se pueden grabar notas propias.
- Con las estrellas se abren las fechas de su carrera.

Sin dependencias ni compilación: se abre `index.html` con cualquier servidor estático.

| Archivo | Qué hace |
| --- | --- |
| `js/analisis.js` | Audio a notas: ataques, pulso, altura y notas largas |
| `js/motor.js` | Reglas: aciertos, racha, solo y puntaje |
| `js/juego.js` | Partida: reloj de audio, dedos, teclado y pausa |
| `js/escena.js` | Dibujo del escenario y el mástil |
| `js/almacen.js` | Guardado local, etiquetas y archivo `.gira` |
| `js/catalogo.js` | Discografía y fechas, con sus fuentes |
| `js/app.js` | Pantallas |

Pruebas: `node pruebas/analisis.mjs` y `node pruebas/reglas.mjs`. Con `#auto` en la dirección el juego toca solo.
