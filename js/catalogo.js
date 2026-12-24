// Discografía y fechas de Gaby Zero. Fuentes: killertrip.com.ar (sitio oficial), heavyharmonies.com,
// la página de Coverheads en Spotify, mariskalrock.com y Wikipedia (Twelve Shots on the Rocks). Si algo está mal, se corrige acá.
(function () {
  const SC = 'https://soundcloud.com/killertrip/';
  const DISCOS = [
    { banda: 'ZERO', disco: 'Criminal Story', anio: 2004, link: 'https://open.spotify.com/album/2fBEJFfhQuMqJdbZzfVs8h',
      temas: ['Shining In The Dark', 'Thanxx U', 'Criminal Story', 'Liquid Dreams', 'Roll Away The Stone', "Ain't It Alright", 'Whispers In The Night', 'Oscuridad', 'Sunset Avenue', 'The Real World'] },
    { banda: 'Killertrip', disco: 'Pretexto', anio: 2009, link: SC + 'sets/killertrip-pretexto', bajable: true,
      temas: ['Rompiendo el hielo', 'Dejame alcanzarte', 'Por siempre', 'Pretexto', 'Tu luz', 'Cuando salgas del dolor', 'Hacer las cosas mal', 'Ahora o nunca', 'Lado izquierdo', 'Se va a desmoronar', 'Brujas', 'Tigre'] },
    { banda: 'Killertrip', disco: 'Rockódromo', anio: 2012, link: SC + 'sets/killertrip-rockodromo', bajable: true,
      temas: ['Buscando el milagro', 'Volando bajo', 'Pateando puertas', 'En tu honor', 'Respirar', 'Sin domar', 'Vas muy mal', 'Vienen por vos', 'Que griten', 'Actitud'] },
    { banda: 'Killertrip', disco: 'Okitsuka', anio: 2013, link: 'https://www.youtube.com/playlist?list=PL6ktkj3l5n8PPc-KZNYzeNvpJutZpBHtl', temas: ['Cuz I love you', 'Screaming hunger', 'Ella'] },
    { banda: 'Coverheads', disco: 'Rock Cinco Estrellas', anio: 2012, link: 'https://open.spotify.com/album/0i7T6jXbwDT85iT2Vis06i',
      temas: ['Mujer de fuego', 'Nunca será', 'Creo en milagros', 'Qué me queda', 'Juego cruel', 'Flores muertas', 'Rebel Yell', 'Acá tenés', 'Dame tu amor', 'Helter Skelter', 'Qué hacés por dinero, nena', 'No te vayas mal'] },
    { banda: 'Coverheads', disco: '1000 Vidas', anio: 2016, link: 'https://open.spotify.com/album/3iLVJcqqq0TNMzUsv5LE0D',
      temas: ['Mil vidas', 'Amadeus', 'Billy The Kid', 'M.O.B.Y.', 'Solo vos (sabés)', 'Cada vez que te vas', 'Prisión', 'No golpees a mi puerta', 'Hombre sin nombre', 'El lugar más extraño', 'No voy a soltar', 'S.O.A.'] },
    { banda: 'Coverheads', disco: 'Singles', anio: '2019 a 2022', link: 'https://open.spotify.com/artist/4QtHE540B0R3NREWskQJcA', temas: ['Leni', 'Siglos', 'Dos planetas'] },
  ];

  // Cada fecha se abre al juntar esa cantidad de estrellas.
  const GIRA = [
    { estrellas: 0, anio: 1981, titulo: 'Río Cuarto', texto: 'Escuchás a KISS y empezás a tocar la guitarra con compañeros del colegio.' },
    { estrellas: 1, anio: 1985, titulo: 'ZERO', texto: 'El grupo que armaste con Hernán Cotelo pasa a llamarse ZERO. Tocan hasta 1989.' },
    { estrellas: 2, anio: 1990, titulo: 'ROLL', texto: 'Se separa ZERO y entrás a ROLL, a tocar y a cantar.' },
    { estrellas: 4, anio: 1994, titulo: 'Obras, con Scorpions', texto: '2 de abril: Gasolina telonea a Scorpions en el estadio Obras.' },
    { estrellas: 6, anio: 1995, titulo: 'Satélite 68', texto: 'Se termina Gasolina y fundan Satélite 68 con Hernán.' },
    { estrellas: 8, anio: 2000, titulo: 'Con Michael Monroe', texto: 'Vuelve ZERO para ser la banda del cantante de Hanoi Rocks en sus dos shows de julio.' },
    { estrellas: 10, anio: 2002, titulo: 'Hanoi Rocks graba un tema de ZERO', texto: '«Oscuridad» se convierte en «Obscured», con letra en inglés, en el disco del regreso de Hanoi Rocks. Tu nombre está en los créditos.' },
    { estrellas: 12, anio: 2004, titulo: 'Criminal Story', texto: 'Sale el disco de ZERO: diez temas.' },
    { estrellas: 14, anio: 2009, titulo: 'Pretexto', texto: 'Killertrip graba su primer disco. «Brujas» es el primer corte.' },
    { estrellas: 17, anio: 2012, titulo: 'Rockódromo', foto: 'volando', pie: 'Gaby Zero en el video de «Volando bajo»', texto: 'Segundo disco de Killertrip, con «Volando bajo» como primer corte.' },
    { estrellas: 20, anio: 2015, titulo: 'San Pablo, con Slash', foto: 'sanpablo', pie: 'El show de San Pablo, el 22 de marzo de 2015', texto: 'De gira por Sudamérica en la banda de Gilby Clarke. El 22 de marzo, Slash sube a tocar con ustedes.' },
    { estrellas: 23, anio: 2016, titulo: '1000 Vidas', foto: 'roxy', pie: 'Gaby Zero, Hernán Cotelo y Dukke en el Roxy Live, en 2017', texto: 'En diciembre, Coverheads saca un disco de canciones propias. Y al año siguiente, en el Roxy Live, vuelven a compartir escenario con Hernán y Dukke.' },
    { estrellas: 26, anio: 2019, titulo: 'GEBA, con Slash', texto: 'Coverheads toca en el show de Slash en Buenos Aires.' },
  ];

  const plano = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(.*?\)|\[.*?\]/g, ' ').replace(/[^a-z0-9ñ]+/g, ' ').trim();
  const TEMAS = DISCOS.flatMap(d => d.temas.map(t => ({ titulo: t, banda: d.banda, disco: d.disco, clave: plano(t) })));
  const NOMBRES = new Set(DISCOS.map(d => plano(d.disco)));

  // Reconoce el tema por el nombre del archivo y las etiquetas del MP3.
  function reconocer(archivo, etiquetas = {}) {
    const base = archivo.replace(/\.[^.]+$/, '').replace(/_/g, ' ');
    const partes = base.split(/\s+[-–—]\s+/).map(p => p.trim().replace(/^\d{1,2}[\s.)-]+(?=\D)/, '')).filter(p => p && !/^\d+$/.test(p));
    const pistas = [etiquetas.titulo, ...partes].filter(Boolean);
    const halladas = pistas.map(p => ({ p, tema: TEMAS.find(t => t.clave === plano(p)) })).filter(h => h.tema);
    const h = halladas.find(h => !NOMBRES.has(h.tema.clave)) || halladas[0];
    const demo = /\bdemo\b/i.test(base);
    if (h) return { titulo: h.tema.titulo + (demo ? ' (demo)' : /solo/i.test(base) && h.tema.clave === 'sin domar' ? ' (solo)' : ''), banda: h.tema.banda, disco: demo ? 'Demos' : h.tema.disco };
    const banda = etiquetas.artista || (partes.length > 1 ? partes[0] : '');
    const propia = DISCOS.find(d => plano(d.banda) === plano(banda));
    return { titulo: etiquetas.titulo || partes[partes.length - 1] || base, banda: propia ? propia.banda : banda, disco: demo ? 'Demos' : etiquetas.disco || '' };
  }

  globalThis.Catalogo = { DISCOS, GIRA, reconocer, plano };
})();
