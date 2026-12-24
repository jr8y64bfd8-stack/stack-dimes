# Makes every other icon from the app icon: its dark and tinted versions, and the web version's icons.
# The normal icon, ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png (1024 x 1024,
# no transparency), is the master. It is AI art made with Higgsfield on 2026-12-23 and picked by the
# owner ("AI 1"). After replacing it, run:
#   python3 will-it-clear-app/art/make-icons.py        (needs Pillow)
import os
from PIL import Image, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
SET = os.path.join(HERE, '..', 'ios', 'App', 'App', 'Assets.xcassets', 'AppIcon.appiconset')
WEB = os.path.join(HERE, '..', '..', 'will-it-clear-arcade')
master = os.path.join(SET, 'AppIcon-512@2x.png')

light = Image.open(master)
if light.size != (1024, 1024):
    raise SystemExit(f'{master} is {light.size[0]} x {light.size[1]}; Apple needs 1024 x 1024')
if light.mode != 'RGB':
    # Apple refuses an icon with transparency, so flatten it onto the night sky and save it back.
    flat = Image.new('RGB', light.size, (5, 1, 13))
    flat.paste(light, mask=light.convert('RGBA').split()[3])
    light = flat
    light.save(master)

# Dark: the same picture with a deeper sky and road. A power curve darkens the middle tones far more
# than the brightest ones, so the neon line, the spark and the headlights stay bright.
curve = [round(255 * (i / 255) ** 1.45) for i in range(256)]
light.point(curve * 3).save(os.path.join(SET, 'AppIcon-dark.png'))

# Tinted: iOS colours this one itself, so it is grey, stretched to use the full range.
tinted = ImageOps.autocontrast(ImageOps.grayscale(light), cutoff=1)
tinted.convert('RGB').save(os.path.join(SET, 'AppIcon-tinted.png'))

# The web version's icons: 256 colours keeps them small for the offline download.
def web(im, name):
    im.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(
        os.path.join(WEB, name), optimize=True)
for size, names in ((180, ['icon-180.png']), (192, ['icon-192.png', 'icon.png']), (512, ['icon-512.png'])):
    small = light.resize((size, size), Image.LANCZOS)
    for name in names:
        web(small, name)
# Android cuts "maskable" icons to a circle or squircle, so the picture sits in the safe middle part.
mask = Image.new('RGB', (512, 512), (14, 8, 34))
mask.paste(light.resize((420, 420), Image.LANCZOS), (46, 46))
web(mask, 'icon-maskable-512.png')

print('dark, tinted and web icons written')
