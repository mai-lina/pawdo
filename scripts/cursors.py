# Mauszeiger-Vorlagen (Pfeil mit Pfote) auf Cursor-Größe bringen.
# Beide Zeiger bekommen denselben Maßstab, die Pfeilspitze liegt bei beiden an derselben Stelle.
from PIL import Image
def load(f):
    im = Image.open(f).convert('RGBA')
    a = im.getchannel('A').point(lambda v: 255 if v > 20 else 0)
    return im, a.getbbox()
def tip(im, box):
    # Pfeilspitze = deckendes Pixel mit kleinstem x+y (oben links)
    px = im.load(); x0, y0, x1, y1 = box
    best = None
    for y in range(y0, min(y1, y0 + 200)):
        for x in range(x0, min(x1, x0 + 200)):
            if px[x, y][3] > 128 and (best is None or x + y < best[0] + best[1]): best = (x, y)
    return best
norm, nb = load('assets/originals/cursor.png')
pet, pb = load('assets/originals/cursor-pet.webp')
nt, pt = tip(norm, nb), tip(pet, pb)
for base, name in ((32, ''), (64, '@2x')):
    s = (base - 2) / (nb[3] - nb[1])                      # Pfeil füllt die Höhe
    for im, b, t, out in ((norm, nb, nt, 'cursor-paw'), (pet, pb, pt, 'cursor-pet')):
        # Ausschnitt ab der Pfeilspitze, damit beide Spitzen gleich sitzen
        crop = im.crop((t[0] - 2/s, t[1] - 2/s, t[0] + (base - 1) / s, t[1] + (base - 1) / s))
        crop = crop.resize((base, base), Image.LANCZOS)
        crop.save(f'assets/{out}{name}.png')
print('hotspot (1x): 2,2')
