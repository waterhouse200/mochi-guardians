# App Store product page header (3840x1646) and search results art (3840x2560).
# Mochi come from scripts/store-art.mjs (real game drawings). Keep the title and tagline centred:
# the App Store crops headers to different shapes per device.
# Run: python3 scripts/store-header.py <spritesDir> <outDir>
import math, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SP, OUT = sys.argv[1], sys.argv[2]
BOLD = '/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf'
INK = (86, 46, 110)
TAGLINE = 'Tiny mochi. Mighty defense!'
os.makedirs(OUT, exist_ok=True)

def sprite(k, h):
    im = Image.open(f'{SP}/{k}.png').convert('RGBA'); im = im.crop(im.getbbox())
    return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)

def scene(W, H, ground):
    im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
    top, bot = (98, 166, 228), (190, 228, 247)
    for y in range(H):
        t = y / H; d.line([(0, y), (W, y)], fill=tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3)))
    fx = Image.new('RGBA', (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(fx)
    s = H / 1646
    sx, sy, r = W * 0.86, H * 0.2, 150 * s  # sun
    for k in range(14):
        a = k * math.pi / 7
        g.line([(sx + math.cos(a) * r * 1.35, sy + math.sin(a) * r * 1.35), (sx + math.cos(a) * r * 1.85, sy + math.sin(a) * r * 1.85)], fill=(255, 236, 160, 200), width=int(22 * s))
    g.ellipse([sx - r, sy - r, sx + r, sy + r], fill=(255, 240, 170, 255))
    # clouds stay out of the middle band where the title sits
    for cx, cy, cs in [(0.05, 0.14, 1.1), (0.20, 0.40, 0.7), (0.72, 0.42, 0.65), (0.94, 0.50, 0.7)]:
        for dx, dy, cr in [(0, 0, 90), (95, -45, 120), (210, 0, 95), (105, 25, 100)]:
            x, y, rr = W * cx + dx * cs * s, H * cy + dy * cs * s, cr * cs * s
            g.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(255, 255, 255, 215))
    im.paste(fx, (0, 0), fx)
    # two rolling hills, then a flower-dotted meadow
    hills = Image.new('RGBA', (W, H), (0, 0, 0, 0)); h = ImageDraw.Draw(hills)
    gy = H * ground
    h.ellipse([-W * 0.2, gy - H * 0.17, W * 0.62, gy + H * 0.5], fill=(146, 204, 110, 255))
    h.ellipse([W * 0.38, gy - H * 0.13, W * 1.25, gy + H * 0.5], fill=(132, 194, 98, 255))
    h.rectangle([0, gy + H * 0.06, W, H], fill=(104, 172, 80, 255))
    for i in range(160):
        x = (i * 9973) % W; y = gy + H * 0.08 + ((i * 7919) % int(H * (1 - ground) * 0.85 + 1))
        if y < H - 10:
            rr = 9 * s; col = [(255, 255, 255), (255, 182, 206), (255, 236, 150)][i % 3]
            h.ellipse([x - rr, y - rr, x + rr, y + rr], fill=col + (235,))
    im.paste(hills, (0, 0), hills)
    return im

def text(im, xy, s, size, fill, stroke, anchor='mm'):
    d = ImageDraw.Draw(im)
    d.text(xy, s, font=ImageFont.truetype(BOLD, size), fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=INK)

def title_block(im, cx, cy, scale):
    text(im, (cx, cy - 150 * scale), 'Mochi', int(250 * scale), (255, 120, 170), int(16 * scale))
    text(im, (cx, cy + 50 * scale), 'GUARDIANS', int(150 * scale), (255, 214, 92), int(13 * scale))
    text(im, (cx, cy + 210 * scale), TAGLINE, int(96 * scale), (255, 255, 255), int(10 * scale))

def lineup(im, row, base_y, sizes):
    W = im.width
    shadow = Image.new('RGBA', im.size, (0, 0, 0, 0))
    for (k, fx), sz in zip(row, sizes):
        sp = sprite(k, sz)
        x = int(W * fx - sp.width / 2); y = int(base_y - sp.height)
        im.paste(sp, (x, y), sp)

def make(W, H, ground, rows, cy, scale, name, out_size=None):
    im = scene(W, H, ground).convert('RGBA')
    for row, base, sizes in rows: lineup(im, row, H * base, sizes)
    title_block(im, W / 2, H * cy, scale)
    if out_size: im = im.resize(out_size, Image.LANCZOS)
    im.convert('RGB').save(f'{OUT}/{name}', optimize=True)
    print('saved', name, im.size)

# Header 3840x1646: title in the middle, mochi gathered on both sides of the meadow.
make(3840, 1646, 0.62,
     [([('kuri', 0.04), ('saku', 0.13), ('mitsu', 0.27), ('yuki', 0.73), ('sobe', 0.87), ('macchi', 0.965)], 0.80, [300, 330, 300, 340, 330, 290]),
      ([('taro', 0.10), ('ichi', 0.21), ('pip', 0.33), ('mimi', 0.67), ('goma', 0.79), ('wabi', 0.90)], 0.97, [400, 440, 380, 440, 450, 400])],
     0.36, 1.0, 'header.png')

# Google Play feature graphic 1024x500: the header scene drawn at 3840x1875 (same shape), then scaled down.
make(3840, 1875, 0.60,
     [([('kuri', 0.05), ('saku', 0.14), ('mitsu', 0.27), ('yuki', 0.73), ('sobe', 0.86), ('macchi', 0.955)], 0.79, [340, 370, 340, 380, 370, 330]),
      ([('taro', 0.10), ('ichi', 0.21), ('pip', 0.33), ('mimi', 0.67), ('goma', 0.79), ('wabi', 0.90)], 0.97, [460, 500, 440, 500, 510, 460])],
     0.35, 1.1, 'play-feature.png', (1024, 500))

# Search results 3840x2560: title up top, a big crowd of mochi on the meadow below.
make(3840, 2560, 0.55,
     [([('kina', 0.07), ('saku', 0.20), ('kuri', 0.33), ('yomo', 0.50), ('yuki', 0.67), ('sobe', 0.80), ('macchi', 0.93)], 0.70, [360, 380, 360, 380, 400, 380, 340]),
      ([('taro', 0.12), ('ichi', 0.27), ('pip', 0.42), ('mimi', 0.58), ('goma', 0.73), ('wabi', 0.88)], 0.93, [520, 580, 500, 560, 600, 520])],
     0.25, 1.25, 'search.png')
