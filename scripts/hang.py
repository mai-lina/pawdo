# Hängende Katze aus der Zeichnung mit eingezeichneter Panel-Ecke freistellen.
# Gemessen: Randlinien 24 px dick, äußere Ecke bei (223, 495), Rundung ~185 px.
# Die geraden Linienstücke ohne Katze daneben werden entfernt; die App zeichnet den Rand selbst.
from PIL import Image
im = Image.open('assets/originals/hang-corner.webp').convert('RGBA'); px = im.load(); w, h = im.size
X0, X1, Y0, Y1 = 223, 246, 495, 518
clear = lambda p: p[3] < 30
for x in range(w):            # obere Kante
    if clear(px[x, Y0-6]) and clear(px[x, Y1+6]):
        for y in range(Y0-3, Y1+4): px[x, y] = (0, 0, 0, 0)
for y in range(h):            # linke Kante
    if clear(px[X0-6, y]) and clear(px[X1+6, y]):
        for x in range(X0-3, X1+4): px[x, y] = (0, 0, 0, 0)
im.save('assets/hang.png')
