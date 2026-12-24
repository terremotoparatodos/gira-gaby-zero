"""python herramientas/letra.py: arma letra.woff2 con los dibujos de js/letra.js, así el lienzo y la página usan la misma letra."""
import json, re, subprocess
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

U = 100                                  # unidades por punto: el cuerpo de la letra son 8 puntos
js = "require('./js/letra.js'); console.log(JSON.stringify(Letra))"
d = json.loads(subprocess.run(['node', '-e', js], capture_output=True, check=True).stdout.decode('utf-8'))

def puntos(filas, y0=0):                 # y crece hacia arriba; la fila 6 apoya en el renglón
    return {(x, 6 - (y + y0)) for y, h in enumerate(re.findall('..', filas)) for x in range(8) if int(h, 16) >> (7 - x) & 1}

def contornos(p):                        # bordes de los puntos unidos en polígonos, sin costuras internas
    lados = {}
    for x, y in p:
        for vecino, a, b in (((x, y + 1), (x, y + 1), (x + 1, y + 1)), ((x + 1, y), (x + 1, y + 1), (x + 1, y)), ((x, y - 1), (x + 1, y), (x, y)), ((x - 1, y), (x, y), (x, y + 1))):
            if vecino not in p: lados.setdefault(a, []).append(b)
    salida = []
    while lados:
        a = next(iter(lados)); camino = [a]; ant = None
        while True:
            op = lados[camino[-1]]; actual = camino[-1]
            if len(op) > 1 and ant:      # dos puntos que se tocan en diagonal: doblar siempre para el mismo lado
                dx, dy = actual[0] - ant[0], actual[1] - ant[1]
                op.sort(key=lambda b: (b[0] - actual[0], b[1] - actual[1]) != (dy, -dx))
            b = op.pop(0)
            if not op: del lados[actual]
            ant = actual
            if b == a: break
            camino.append(b)
        n = len(camino)
        salida.append([c for i, c in enumerate(camino) if (camino[i - 1][0] - c[0]) * (camino[(i + 1) % n][1] - c[1]) != (camino[i - 1][1] - c[1]) * (camino[(i + 1) % n][0] - c[0])])
    return salida

def dibujo(p):
    pluma = TTGlyphPen(None)
    for c in contornos(p):
        pluma.moveTo((c[0][0] * U, c[0][1] * U)); [pluma.lineTo((x * U, y * U)) for x, y in c[1:]]; pluma.closePath()
    return pluma.glyph()

formas = {c: puntos(h) for c, h in d['DIBUJOS'].items()}
for c, t in d['TILDES'].items(): formas[c] = formas[t[0]] | puntos(t[1:], -3)
for c, k in d['IGUALES'].items(): formas[c] = formas[k]
nombres = {c: f'uni{ord(c):04X}' for c in formas}; mapa = {ord(c): n for c, n in nombres.items()}
for c in list(formas):
    if len(c.lower()) == 1 and c.lower() != c: mapa.setdefault(ord(c.lower()), nombres[c])
caja = {(x, y) for x in range(7) for y in range(7) if x in (0, 6) or y in (0, 6)}
f = FontBuilder(8 * U, isTTF=True); f.setupGlyphOrder(['.notdef', *nombres.values()]); f.setupCharacterMap(mapa)
f.setupGlyf({'.notdef': dibujo(caja), **{nombres[c]: dibujo(p) for c, p in formas.items()}})
f.setupHorizontalMetrics({g: (8 * U, getattr(f.font['glyf'][g], 'xMin', 0)) for g in f.font.getGlyphOrder()}); f.setupHorizontalHeader(ascent=10 * U, descent=-2 * U)
f.setupNameTable({'familyName': 'Fichin', 'styleName': 'Regular'}); f.setupOS2(sTypoAscender=10 * U, sTypoDescender=-2 * U, sTypoLineGap=0, usWinAscent=10 * U, usWinDescent=2 * U, sCapHeight=7 * U, sxHeight=7 * U, fsSelection=0x40 | 0x80, version=4); f.setupPost(isFixedPitch=1)
f.font.flavor = 'woff2'; f.save('letra.woff2')
print(len(formas), 'caracteres,', __import__('os').path.getsize('letra.woff2'), 'bytes')
