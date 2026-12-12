# Store screenshots: headline + real gameplay capture, 1320x2868 (App Store 6.9").
# Run: python3 scripts/store-compose.py <rawDir> <outDir>   (raw captures from scripts/store-shots.mjs)
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

RAW, OUT = sys.argv[1], sys.argv[2]
W, H = 1320, 2868
BOLD = '/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf'
SHOTS = [
    ('battle', 'Defend the\nSnack Jars', 'Tap a pad, place a mochi'),
    ('boss', 'Big boss every\n10 waves', 'Team up on The Glutton'),
    ('upgrade', 'Level up and\npick a path', 'Frost, splash, long range'),
    ('team', 'Collect and\ngrow your mochi', 'Every mochi has its own skill'),
    ('coop', 'Co-op with\na friend', 'Two lanes, one shared middle'),
    ('challenge', '200-Wave\nChallenge', 'How far can you hold?'),
    ('home', '100 stages\nto clear', 'Easy, Hard and Hell'),
]
SKY = [(92, 154, 214), (158, 210, 238)]; GRASS = [(110, 178, 88), (63, 120, 55)]

def bg():
    im = Image.new('RGB', (W, H)); d = ImageDraw.Draw(im)
    split = int(H * 0.62)
    for y in range(H):
        a, b, t = (SKY[0], SKY[1], y / split) if y < split else (GRASS[0], GRASS[1], (y - split) / (H - split))
        d.line([(0, y), (W, y)], fill=tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)))
    # soft clouds and sun
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(glow)
    g.ellipse([W - 360, 60, W - 60, 360], fill=(255, 244, 196, 150))
    for x, y, s in [(60, 210, 1.0), (880, 520, 0.8), (240, 640, 0.6)]:
        for dx, dy, r in [(0, 0, 70), (70, -30, 90), (160, 0, 70)]:
            g.ellipse([x + dx * s - r * s, y + dy * s - r * s, x + dx * s + r * s, y + dy * s + r * s], fill=(255, 255, 255, 120))
    im.paste(glow.filter(ImageFilter.GaussianBlur(18)), (0, 0), glow.filter(ImageFilter.GaussianBlur(18)))
    return im

def rounded(im, r):
    m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, im.size[0] - 1, im.size[1] - 1], r, fill=255)
    out = im.convert('RGBA'); out.putalpha(m); return out

def text(d, xy, s, font, fill, stroke=0, sfill=None, anchor='ma', spacing=10):
    d.multiline_text(xy, s, font=font, fill=fill, anchor=anchor, align='center', spacing=spacing, stroke_width=stroke, stroke_fill=sfill)

for i, (name, head, sub) in enumerate(SHOTS, 1):
    im = bg(); d = ImageDraw.Draw(im)
    text(d, (W // 2, 150), head, ImageFont.truetype(BOLD, 132), (255, 255, 255), stroke=10, sfill=(70, 52, 120), spacing=14)
    text(d, (W // 2, 520), sub, ImageFont.truetype(BOLD, 62), (255, 248, 222), stroke=6, sfill=(70, 52, 120))
    shot = Image.open(f'{RAW}/{name}.png').convert('RGB')
    sw = int(W * 0.84); sh = int(shot.size[1] * sw / shot.size[0])
    shot = rounded(shot.resize((sw, sh), Image.LANCZOS), 70)
    x, y = (W - sw) // 2, 680
    frame = Image.new('RGBA', (sw + 36, sh + 36), (0, 0, 0, 0))
    ImageDraw.Draw(frame).rounded_rectangle([0, 0, sw + 35, sh + 35], 86, fill=(255, 250, 238, 255))
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([x - 18, y + 10, x + sw + 18, y + sh + 46], 90, fill=(30, 40, 30, 120))
    shadow = shadow.filter(ImageFilter.GaussianBlur(30))
    im = Image.alpha_composite(im.convert('RGBA'), shadow)
    im.alpha_composite(frame, (x - 18, y - 18)); im.alpha_composite(shot, (x, y))
    im.convert('RGB').save(f'{OUT}/{i:02d}-{name}.png', optimize=True)
    print('saved', f'{i:02d}-{name}.png')
