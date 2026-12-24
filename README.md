# Gaby Zero: la gira

Juego de guitarra para el navegador, pensado para celular, con las canciones de Gaby Zero (ZERO, Killertrip, Coverheads).

- Con el **link privado** (`…/#c=<código>`) ya vienen canciones y fotos. En este repositorio están **cifradas** (`musica/`, AES-256-GCM): sin el código no se pueden abrir. Lo que va después del `#` no se manda al servidor.
- Sin el código, el juego trae solo un tema de práctica. También se pueden sumar canciones propias (MP3, M4A, WAV, FLAC): esas quedan en el teléfono y no se suben.
- El juego escucha cada archivo y arma las notas: Fácil (3 cuerdas), Normal (4) y Difícil (5). También se pueden grabar notas propias.
- Tiene la forma de un fichín de los 80: ficha, demostración que se toca sola, diez puestos por tema y por nivel, y carga del nombre letra por letra. Los récords quedan en cada teléfono.
- Con las estrellas se abren las fechas de su carrera.

Sin dependencias ni compilación: se abre `index.html` con cualquier servidor estático.

| Archivo | Qué hace |
| --- | --- |
| `js/analisis.js`, `js/obrero.js` | Audio a notas: ataques, pulso, altura y notas largas. El segundo lo corre en otro hilo |
| `js/motor.js` | Reglas: aciertos, racha, solo y puntaje |
| `js/juego.js` | Partida: reloj de audio, dedos, teclado y pausa |
| `js/pantalla.js` | La pantalla de la máquina: puntos grandes, colores por número y dibujo básico |
| `js/letra.js` | Letra de 8×8 dibujada a mano, para el lienzo y para la página |
| `js/arte.js` | Logo, púas, botones, equipos, público y figuras de Gaby |
| `js/escena.js` | Dibujo del escenario y el mástil durante la partida |
| `js/atraccion.js`, `js/fondos.js` | Portada con demostración, y fondos de los menús |
| `js/maquina.js` | El bucle de dibujo: uno solo, con la hora de cada cuadro |
| `js/records.js`, `js/nombre.js` | Tabla de récords y carga del nombre |
| `js/sonidos.js` | Sonidos de la máquina, generados por código |
| `js/almacen.js` | Guardado local, etiquetas y archivo `.gira` |
| `js/catalogo.js` | Discografía y fechas, con sus fuentes |
| `js/musica.js` | Canciones y fotos cifradas: código, descarga y descifrado |
| `js/app.js` | Pantallas |
| `herramientas/cifrar.mjs` | Cifra lo que hay en `privado/` y lo deja en `musica/` |
| `herramientas/letra.py` | Arma `letra.woff2` con los dibujos de `js/letra.js` |
| `herramientas/pixelar.py` | Arma las figuras en píxeles con las fotos de `privado/` |

## Sumar canciones al link

`privado/` no se sube (está en `.gitignore`) y tiene los originales: `canciones/*.mp3`, `canciones.json` (título, banda, disco y volumen en LUFS, en el orden de la lista), `listas/` (fotos y figuras en píxeles) y `codigo.txt` (el código del link).

1. Copiar el MP3 a `privado/canciones/` y agregarlo en `privado/canciones.json`.
2. `node herramientas/cifrar.mjs`: cifra solo lo nuevo y actualiza el índice.
3. Publicar. El link sigue siendo el mismo. Si cambió algún `.js` o `.css`, subir el `?v=` en `index.html`.

Pruebas: `node pruebas/analisis.mjs` y `node pruebas/reglas.mjs`. Con `#auto` (o `&auto` al final del link) en la dirección el juego toca solo.
