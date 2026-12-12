# Hintergrund (Desktop + Taskleiste), Untertitel-PNGs, Screenshots für die README
import json, glob, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont
proj, out = sys.argv[1], sys.argv[2]
here = os.path.dirname(os.path.abspath(__file__))
W, H, TB = 1080, 1350, 84
PX, PY = W - 605 - 26, H - TB - 14 - 983
font = lambda s, w='SemiBold': ImageFont.truetype(os.path.join(proj, 'assets', 'fonts', f'Mali-{w}.ttf'), s)

# Desktop: weicher Verlauf mit verschwommenen Farbflecken
bg = Image.new('RGB', (W, H), (238, 226, 216))
d = ImageDraw.Draw(bg)
for y in range(H):
    k = y / H
    d.line([(0, y), (W, y)], fill=(int(241 - 18 * k), int(231 - 22 * k), int(222 - 22 * k)))
blob = Image.new('RGBA', (W, H), (0, 0, 0, 0)); bd = ImageDraw.Draw(blob)
for (x, y, r, c) in [(160, 260, 260, (214, 179, 171, 120)), (900, 180, 220, (232, 210, 190, 140)), (260, 1050, 300, (201, 165, 150, 90)), (820, 900, 260, (245, 228, 214, 160))]:
    bd.ellipse((x - r, y - r, x + r, y + r), fill=c)
bg = Image.alpha_composite(bg.convert('RGBA'), blob.filter(ImageFilter.GaussianBlur(120)))
# Taskleiste
tb = Image.new('RGBA', (W, TB), (252, 247, 243, 215)); td = ImageDraw.Draw(tb)
td.line([(0, 0), (W, 0)], fill=(255, 255, 255, 255), width=2)
n, s, gap = 6, 40, 18
x0 = (W - (n * s + (n - 1) * gap)) // 2
cols = [(143, 113, 103), (214, 179, 171), (168, 144, 138), (201, 165, 150), (143, 113, 103), (230, 211, 201)]
for i in range(n):
    x = x0 + i * (s + gap); td.rounded_rectangle((x, (TB - s) // 2, x + s, (TB + s) // 2), 10, fill=cols[i] + (235,))
f = font(20, 'Medium')
td.text((W - 34, TB // 2 - 12), '10:30', font=f, fill=(108, 84, 77), anchor='rt')
td.text((W - 34, TB // 2 + 12), '09.12.2026', font=font(16, 'Regular'), fill=(108, 84, 77), anchor='rt')
bg.alpha_composite(tb, (0, H - TB))
bg.convert('RGB').save(os.path.join(here, 'backdrop.png'))

# Untertitel
m = json.load(open(os.path.join(here, 'marks.json'), encoding='utf-8'))
for i, mk in enumerate(m['marks']):
    c = Image.new('RGBA', (W, 200), (0, 0, 0, 0)); cd = ImageDraw.Draw(c)
    cd.text((W // 2, 60), 'Pawdo', font=font(30, 'Bold'), fill=(143, 113, 103), anchor='mm')
    words, lines, line, f = mk['text'].split(), [], '', font(44, 'SemiBold')
    for w_ in words:
        t = (line + ' ' + w_).strip()
        if cd.textlength(t, font=f) > W - 140 and line: lines.append(line); line = w_
        else: line = t
    lines.append(line)
    for j, l in enumerate(lines):
        cd.text((W // 2, 122 + j * 54), l, font=f, fill=(108, 84, 77), anchor='mm')
    c.save(os.path.join(here, f'cap{i}.png'))

# Screenshots: auf den Desktop gesetzt und auf den Bereich ums Panel zugeschnitten
os.makedirs(out, exist_ok=True)
box = (PX - 70, PY - 60, W, H)
for f_ in sorted(glob.glob(os.path.join(here, 'shot-*.png'))):
    im = Image.open(f_).convert('RGBA'); b = Image.open(os.path.join(here, 'backdrop.png')).convert('RGBA')
    b.alpha_composite(im, (PX, PY))
    b.crop(box).convert('RGB').save(os.path.join(out, os.path.basename(f_)[5:]), optimize=True)
print('panel at', PX, PY, 'caps', len(m['marks']))
