// node pruebas/hacer_mp3.mjs: arma pruebas/tmp/*.mp3 con el tema de práctica, para probar la carga (necesita ffmpeg).
import { writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import '../js/demo.js';
const d = Demo.crear(44100); writeFileSync('pruebas/tmp/demo.f32', Buffer.from(d.muestras.buffer));
const mp3 = (nombre, ...et) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '44100', '-ac', '1', '-i', 'pruebas/tmp/demo.f32', '-b:a', '160k', '-id3v2_version', '3', ...et.flatMap(e => ['-metadata', e]), 'pruebas/tmp/' + nombre]);
mp3('KILLERTRIP - Volando bajo.mp3'); mp3('pista 7.mp3', 'title=Cañón de luz', 'artist=Banda de prueba', 'album=Álbum'); writeFileSync('pruebas/tmp/roto.mp3', 'esto no es audio');
