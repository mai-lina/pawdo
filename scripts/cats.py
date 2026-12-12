# Katzen-Stimmungen freistellen und auf gleiche Körperbreite/Position bringen.
# Ergebnis: assets/mood-<name>.png, alle gleich groß, Körper unten links gleich ausgerichtet.
from collections import deque
from PIL import Image, ImageFilter

def cutout(im, bg, tol=13):
    im = im.convert('RGBA'); w, h = im.size; px = im.load()
    def isbg(p): return sum(abs(p[i]-bg[i]) for i in range(3)) <= tol*3 and max(abs(p[i]-bg[i]) for i in range(3)) <= tol
    seen = bytearray(w*h); q = deque()
    for x in range(w): q.append((x, 0))
    for y in range(h): q.append((0, y)); q.append((w-1, y))
    for x in range(w): q.append((x, h-1))
    while q:
        x, y = q.popleft()
        if not (0 <= x < w and 0 <= y < h) or seen[y*w+x]: continue
        seen[y*w+x] = 1
        if not isbg(px[x, y]): continue
        px[x, y] = (0, 0, 0, 0)
        q.extend([(x+1, y), (x-1, y), (x, y+1), (x, y-1)])
    # Kante leicht weich: halbtransparente Randpixel neben entfernten
    a = im.getchannel('A').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    im.putalpha(Image.eval(Image.merge('LA', (a, im.getchannel('A'))).getchannel(0), lambda v: v))
    return im

def dark(p): return p[3] > 200 and sum(p[:3]) < 480

def ears(im):
    # Ohrspitzen = oberste Umrisspixel links bzw. rechts (Sprechblase/Zzz liegen weiter außen/oben)
    px = im.load(); w, h = im.size
    def top(x0, x1, ymin=0):
        for y in range(ymin, h):
            for x in range(int(x0*w), int(x1*w)):
                if dark(px[x, y]): return x, y
    l = top(.08, .45)
    r = top(.55, .76, ymin=max(0, l[1]-12))
    return l, r

EAR_D, EAR_L, CW, CH = 300, (110, 150), 640, 560
def normalize(im, name):
    (lx, ly), (rx, ry) = ears(im)
    s = EAR_D / (rx - lx)
    im = im.resize((round(im.width*s), round(im.height*s)), Image.LANCZOS)
    ox, oy = round(EAR_L[0] - lx*s), round(EAR_L[1] - ly*s)
    canvas = Image.new('RGBA', (CW, CH), (0, 0, 0, 0))
    canvas.paste(im, (ox, oy), im)
    canvas.save(f'assets/mood-{name}.png')
    print(name, 'ears', (lx, ly), (rx, ry), 'scale', round(s, 3), 'bottom', oy + im.height)

neutral = Image.open('assets/cat.png').convert('RGBA')
normalize(neutral, 'neutral')
for n in ['wave', 'sleep', 'think']:
    im = Image.open(f'assets/originals/{n}.webp').convert('RGB')
    bg = im.getpixel((5, 5))
    normalize(cutout(im, bg, tol=6), n)

# hängende Katze (hat schon Transparenz)
hang = Image.open('assets/originals/hang.webp').convert('RGBA')
hang = hang.crop(hang.getbbox()); hang.thumbnail((480, 480), Image.LANCZOS); hang.save('assets/hang.png'); print('hang', hang.size)
