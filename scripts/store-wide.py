# Wider store screenshots (iPad, iPhone Duo, Android tablets) from the finished 1320x2868 iPhone set.
# The game is phone-only, so each shot keeps the real phone gameplay and headline; the sky/grass
# background is extended sideways to the wider size.
# Run: python3 scripts/store-wide.py <W> <H> <outDir>     e.g. 2064 2752 docs/store-ipad
import glob, os, sys
from PIL import Image, ImageDraw, ImageFilter

SRC = 'docs/store-screenshots'
W, H, OUT = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
SKY = [(92, 154, 214), (158, 210, 238)]; GRASS = [(110, 178, 88), (63, 120, 55)]
os.makedirs(OUT, exist_ok=True)

def bg():
    im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
    split = int(H * 0.62)
    for y in range(H):
        a, b, t = (SKY[0], SKY[1], y / split) if y < split else (GRASS[0], GRASS[1], (y - split) / (H - split))
        d.line([(0, y), (W, y)], fill=tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)))
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(glow)
    for x, y, s in [(70, 300, 0.9), (W - 330, 760, 0.8)]:
        for dx, dy, r in [(0, 0, 70), (70, -30, 90), (160, 0, 70)]:
            g.ellipse([x + dx * s - r * s, y + dy * s - r * s, x + dx * s + r * s, y + dy * s + r * s], fill=(255, 255, 255, 110))
    glow = glow.filter(ImageFilter.GaussianBlur(18))
    im.paste(glow, (0, 0), glow)
    return im

for f in sorted(glob.glob(f'{SRC}/*.png')):
    src = Image.open(f).convert('RGB')
    sw = round(src.width * H / src.height)
    src = src.resize((sw, H), Image.LANCZOS)
    # feather the left and right edges so the shot blends into the wider background
    fade = 70
    mask = Image.new('L', (sw, H), 255); md = ImageDraw.Draw(mask)
    for i in range(fade):
        v = int(255 * i / fade); md.line([(i, 0), (i, H)], fill=v); md.line([(sw - 1 - i, 0), (sw - 1 - i, H)], fill=v)
    im = bg(); im.paste(src, ((W - sw) // 2, 0), mask)
    im.save(f'{OUT}/{os.path.basename(f)}', optimize=True)
print('ok', W, H, sorted(os.listdir(OUT)))
