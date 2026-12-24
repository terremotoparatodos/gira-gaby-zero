"""python herramientas/pixelar.py: digitaliza las fotos de privado/fotos como se hacía en los 80 y deja privado/listas/sprites.bin.
Todas comparten una paleta de 24 colores. El último índice es el contorno: el juego lo pinta según la luz del escenario.
Después hay que correr herramientas/cifrar.mjs, porque las fotos nunca se publican sin cifrar."""
import json, struct, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

F, SALIDA, COLORES = 'privado/fotos/', 'privado/listas/sprites.bin', 24
PESO = np.array([.35, .5, .25])

def recortar(archivo, lum, sat, piso=None, sombra=None, partes=1):
    """Saca el fondo blanco del estudio: lo claro y sin color que llega hasta el borde de la foto."""
    a = np.asarray(Image.open(F + archivo).convert('RGB')).astype(np.float32); mx, mn = a.max(2), a.min(2)
    fondo = (mn > lum) & (mx - mn < sat)
    if piso: y, l = piso; fondo[y:] |= (mn[y:] > l) & ((mx - mn)[y:] < sat)
    if sombra:                                             # la sombra lisa que deja contra la pared
        x, l, g = sombra; m = (mn > l) & (mx - mn < 18) & (nd.gaussian_gradient_magnitude(a.mean(2), 1.2) < g); m[:, x:] = False; fondo |= nd.binary_closing(m, iterations=2) & (mn > l - 25)
    et, _ = nd.label(fondo); borde = np.setdiff1d(np.unique(np.r_[et[0], et[:, 0], et[:, -1]]), 0)
    p = nd.binary_opening(~np.isin(et, borde), iterations=1); et, n = nd.label(p, np.ones((3, 3)))
    p = nd.binary_fill_holes(np.isin(et, 1 + np.argsort(nd.sum(p, et, range(1, n + 1)))[::-1][:partes]))
    e = max(1, round(p.any(1).sum() / 420)); p = nd.binary_erosion(p, iterations=e)
    d, (iy, ix) = nd.distance_transform_edt(~nd.binary_erosion(p, iterations=2 * e), return_indices=True)
    a = a[iy, ix]                                          # el borde toma el color de adentro: se va el halo blanco
    ys, xs = np.where(p); return np.dstack([a, p * 255.])[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def achicar(o, alto):
    h, w = o.shape[:2]; ancho = round(w * alto / h); al = o[..., 3:] / 255; pm = np.dstack([o[..., :3] * al, al]).astype(np.float32)
    r = np.dstack([np.asarray(Image.fromarray(pm[..., k], 'F').resize((ancho, alto), Image.BOX if alto < h / 2 else Image.LANCZOS)) for k in range(4)])
    c = r[..., :3] / r[..., 3:].clip(1e-3); c = c + .45 * (c - nd.gaussian_filter(c, (1, 1, 0)))   # un poco de filo
    v = (c.clip(0, 255) / 255) ** .9; m = v.mean(-1, keepdims=True); v = m + (v - m) * 1.38
    return (((v - .42) * 1.22 + .46).clip(0, 1) * 255), r[..., 3] > .5

def paleta(px, n):
    az = np.random.default_rng(5); c = px[az.choice(len(px), n, replace=False)].astype(np.float32)
    for _ in range(50):
        d = ((px[:, None] - c[None]) ** 2 * PESO).sum(-1).argmin(1)
        for k in range(n): q = px[d == k]; c[k] = q.mean(0) if len(q) else px[az.integers(len(px))]
    return np.unique((np.round(c / 17) * 17).clip(0, 255), axis=0)      # 4 bits por color, como las placas de entonces

def digitalizar(color, dentro, pal):
    d = ((color[:, :, None] - pal[None, None]) ** 2 * PESO).sum(-1).argmin(-1).astype(np.uint8) + 1
    orilla = dentro & ~nd.binary_erosion(dentro, border_value=0); oscuro = (color * PESO / PESO.sum()).sum(-1) < 96
    d[orilla & oscuro] = COLORES + 1; d[~dentro] = 0; return d

FOTOS = {
    'show': (recortar('14-gaby.jpg', 186, 30, (470, 118)), [64, 76, 88, 100, 112, 124, 150]),
    'tapa': (recortar('gaby_despedida.jpg', 182, 24, (1050, 105), (215, 118, 5.5), 2), [130, 155, 180, 205, 230]),
    'parado': (recortar('13-gaby.jpg', 176, 24, (470, 120)), [100, 150]),
    'gorra': (recortar('15-gaby.jpg', 200, 24, (520, 125)), [100, 150]),
}
if __name__ == '__main__':
    hechos = {f'{k}-{h}': achicar(o, h) for k, (o, altos) in FOTOS.items() for h in altos}
    muestra = np.concatenate([c[p][:: 3 if h > 1.6e4 else 1] for c, p in hechos.values() for h in [p.sum()]]); pal = paleta(muestra, COLORES)
    datos, indice = b'', {}
    for k, (c, p) in hechos.items():
        s = digitalizar(c, p, pal); indice[k] = [s.shape[1], s.shape[0], len(datos)]; datos += s.tobytes()
    cab = json.dumps({'paleta': ['%02x%02x%02x' % tuple(int(v) for v in x) for x in pal], 'contorno': COLORES + 1, 'sprites': indice}).encode()
    open(SALIDA, 'wb').write(struct.pack('<I', len(cab)) + cab + datos); print(len(pal), 'colores,', len(indice), 'sprites,', (len(cab) + len(datos)) // 1024, 'KB')
    if len(sys.argv) > 1:                                  # vista previa: python herramientas/pixelar.py salida.png
        Z = 3; ver = ['show-100', 'tapa-205', 'show-150', 'gorra-150', 'parado-150', 'show-64']; lut = np.vstack([[[0, 0, 0]], np.pad(pal, ((0, COLORES - len(pal)), (0, 0))), [[255, 120, 30]]]).astype(np.uint8)
        m = Image.new('RGB', (sum(indice[k][0] for k in ver) * Z + 20 * len(ver) + 20, 205 * Z + 20), (90, 0, 8)); x = 10
        for k in ver:
            w, h, o = indice[k]; s = np.frombuffer(datos[o:o + w * h], np.uint8).reshape(h, w); im = Image.fromarray(np.dstack([lut[s], (s > 0) * np.uint8(255)]), 'RGBA').resize((w * Z, h * Z), Image.NEAREST); m.paste(im, (x, 205 * Z + 10 - h * Z), im); x += w * Z + 20
        m.save(sys.argv[1])
