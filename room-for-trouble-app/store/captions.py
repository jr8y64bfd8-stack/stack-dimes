# Puts a caption over each picture from make-shots.mjs. Needs Pillow, fonttools and brotli. Writes 2868 x 1320 pictures next to this file.
import io, os
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont
here = os.path.dirname(os.path.abspath(__file__)); fonts = os.path.join(here, '../../room-for-trouble/fonts')
def font(name, size):
    f = TTFont(os.path.join(fonts, name)); f.flavor = None; b = io.BytesIO(); f.save(b); b.seek(0); return ImageFont.truetype(b, size)
W, H = 2868, 1320; big = font('marker.woff2', 118)
CAPTIONS = [('1-doors', 'Paint two doors. Walk in one, out the other.'), ('2-flop', 'He slaps. You fly.'), ('3-goat', 'She faints. You need that.'),
            ('4-outside', 'Finish 15 stops and the exit opens up.'), ('5-catapult', 'Take the catapult to the next island.'), ('6-gear', 'Pick who goes.')]
for name, words in CAPTIONS:
    src = os.path.join(here, 'raw', name + '.png')
    if not os.path.exists(src): print('no picture for', name); continue
    page = Image.new('RGB', (W, H)); d = ImageDraw.Draw(page)
    for y in range(H): t = y / H; d.line([(0, y), (W, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip((18, 42, 74), (52, 20, 78))))
    shot = Image.open(src).convert('RGB'); w = 2290; h = round(w * shot.height / shot.width); shot = shot.resize((w, h), Image.LANCZOS); mask = Image.new('L', (w, h), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, w, h], 70, fill=255)
    x, y = (W - w) // 2, 222; d.rounded_rectangle([x - 14, y - 14, x + w + 14, y + h + 14], 84, fill=(239, 232, 210)); page.paste(shot, (x, y), mask)
    size = d.textbbox((0, 0), words, font=big); d.text(((W - size[2] + size[0]) // 2, 40), words, font=big, fill=(255, 210, 63))
    page.save(os.path.join(here, name + '.jpg'), quality=88, optimize=True); print(name, page.size)
