# Google Play store images from the App Store set.
# Run: python3 scripts/play-assets.py   ->  docs/store-play/
#  - phone screenshots: Play allows at most 2:1, ours are 1320x2868 (2.17:1), so each is centred on a soft
#    blurred copy of itself at 1080x2160.
#  - feature graphic 1024x500 (required by Play): sky, icon, title and "Tower Defense".
import glob, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SRC, OUT = 'docs/store-screenshots', 'docs/store-play'
BOLD = '/System/Library/Fonts/Supplemental/Arial Rounded Bold.ttf'
os.makedirs(OUT, exist_ok=True)

W, H = 1080, 2160
for f in sorted(glob.glob(f'{SRC}/*.png')):
    im = Image.open(f).convert('RGB')
    back = im.resize((W, H)).filter(ImageFilter.GaussianBlur(40))
    h = H; w = round(im.width * h / im.height)
    back.paste(im.resize((w, h), Image.LANCZOS), ((W - w) // 2, 0))
    back.save(f'{OUT}/{os.path.basename(f)}', optimize=True)

# Feature graphic
FW, FH = 1024, 500
fg = Image.new('RGB', (FW, FH)); d = ImageDraw.Draw(fg)
top, bot = (92, 154, 214), (158, 210, 238)
for y in range(FH):
    t = y / FH
    d.line([(0, y), (FW, y)], fill=tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3)))
d.ellipse([-80, 380, FW + 80, 700], fill=(110, 178, 88))
icon = Image.open('public/icon-512.png').convert('RGBA').resize((300, 300), Image.LANCZOS)
mask = Image.new('L', icon.size, 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, 299, 299], 66, fill=255)
fg.paste(icon, (70, 100), mask)
def text(xy, s, size, fill, stroke):
    font = ImageFont.truetype(BOLD, size)
    d.text(xy, s, font=font, fill=fill, stroke_width=stroke, stroke_fill=(120, 40, 80))
text((420, 120), 'Mochi', 110, (255, 120, 170), 8)
text((420, 240), 'Guardians', 82, (255, 255, 255), 7)
text((424, 350), 'Cute Tower Defense', 44, (255, 236, 160), 5)
fg.save(f'{OUT}/feature-graphic.png', optimize=True)
Image.open('public/icon-512.png').convert('RGBA').save(f'{OUT}/icon-512.png')
print('ok', sorted(os.listdir(OUT)))
