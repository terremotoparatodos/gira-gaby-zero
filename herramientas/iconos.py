# python herramientas/iconos.py: dibuja los íconos de la app (misma guitarra que js/escena.js).
import math, os
from PIL import Image, ImageDraw
CREMA, NEGRO, ROJO, OSCURO = (234, 223, 196), (13, 8, 7), (179, 32, 28), (124, 18, 19)
S = 1024; im = Image.new('RGB', (S, S), ROJO); d = ImageDraw.Draw(im); cx = cy = S / 2
for i in range(0, 28, 2):
    a, b = i / 28 * 2 * math.pi, (i + 1) / 28 * 2 * math.pi
    d.polygon([(cx, cy), (cx + S * math.cos(a), cy + S * math.sin(a)), (cx + S * math.cos(b), cy + S * math.sin(b))], fill=OSCURO)
ang, e = 0.62, 2.62; ox, oy = cx - 0.02 * S, cy + 0.02 * S
def P(x, y):
    y += 105; return (ox + e * (x * math.cos(ang) - y * math.sin(ang)), oy + e * (x * math.sin(ang) + y * math.cos(ang)))
def curva(ini, tramos):
    pts, p = [ini], ini
    for t in tramos:
        a, b, c = t[0:2], t[2:4], t[4:6]
        for i in range(1, 25):
            u = i / 24; v = 1 - u
            pts.append(tuple(v**3 * p[k] + 3 * v * v * u * a[k] + 3 * v * u * u * b[k] + u**3 * c[k] for k in (0, 1)))
        p = c
    return pts
def poli(pts, color, borde=0):
    q = [P(*p) for p in pts]
    if borde:
        d.line(q + q[:2], fill=NEGRO, width=borde, joint='curve')
    d.polygon(q, fill=color)
cuerpo = curva((-18, -52), [(-22, -66, -34, -94, -50, -88), (-64, -82, -56, -56, -48, -38), (-42, -22, -46, -10, -56, 8), (-72, 34, -66, 74, -30, 82), (-10, 87, 10, 87, 30, 82), (66, 74, 72, 34, 56, 8), (46, -10, 42, -22, 47, -38), (52, -54, 56, -74, 45, -77), (32, -80, 22, -64, 18, -52)])
poli(cuerpo, CREMA, 34)
poli(curva((-24, -44), [(-34, -20, -30, 10, -38, 30), (-10, 40, 26, 50, 42, 36), (38, 6, 30, -20, 24, -44)]), NEGRO)
poli([(-8, -222), (-15, -234), (-17, -284), (4, -294), (13, -272), (9, -236), (8, -222)], CREMA, 34)
poli([(-10, -226), (10, -226), (10, -38), (-10, -38)], NEGRO, 10)
y = -214
for i in range(14):
    poli([(-8, y), (8, y), (8, y + 2), (-8, y + 2)], CREMA); y += 17 * 0.955 ** i
for y in (-28, -6, 16): poli([(-17, y), (17, y), (17, y + 9), (-17, y + 9)], CREMA)
poli([(-19, 44), (19, 44), (19, 55), (-19, 55)], CREMA)
for a, b in ((36, 52), (42, 66)):
    x, y = P(a, b); d.ellipse([x - 13, y - 13, x + 13, y + 13], fill=ROJO)
n, c = 16, S / 16
for fila in range(2):
    for i in range(n): d.rectangle([i * c, S - (2 - fila) * c, (i + 1) * c, S - (1 - fila) * c], fill=CREMA if (i + fila) % 2 else NEGRO)
raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'iconos')
for t in (180, 192, 512): im.resize((t, t), Image.LANCZOS).save(os.path.join(raiz, f'icono-{t}.png'), optimize=True)
