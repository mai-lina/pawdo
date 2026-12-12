# Weißen Hintergrund der Katze per Flood-Fill vom Rand transparent machen.
import sys
from collections import deque
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA'); w, h = im.size; px = im.load()
def bg(p): r,g,b,_ = p; return min(r,g,b) >= 240 and max(r,g,b)-min(r,g,b) <= 8
seen = set(); q = deque()
for x in range(w):
    for y in (0, h-1): q.append((x,y))
for y in range(h):
    for x in (0, w-1): q.append((x,y))
while q:
    x,y = q.popleft()
    if (x,y) in seen or not (0<=x<w and 0<=y<h): continue
    seen.add((x,y))
    if not bg(px[x,y]): continue
    px[x,y] = (255,255,255,0)
    q.extend([(x+1,y),(x-1,y),(x,y+1),(x,y-1)])
im = im.crop(im.getbbox())
im.save(dst)
small = im.resize((32, int(32*im.height/im.width))); 
ico = Image.new('RGBA',(32,32),(0,0,0,0)); ico.paste(small,(0,32-small.height)); ico.save(dst.replace('cat.png','tray.png'))
print(im.size)
