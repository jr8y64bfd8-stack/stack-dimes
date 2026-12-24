# Makes the App Store screenshots: real game screens with a caption on top, at Apple's sizes.
# iPhone 6.9" (1320 x 2868) and iPad 13" (2064 x 2752), saved as JPEG in store/iphone and store/ipad,
# plus iap-review.jpg, the Full Game screen Apple asks for with the in-app purchase.
# Run from anywhere: python3 will-it-clear-app/store/make-store-shots.py   (needs Playwright with Chrome or Chromium, and Pillow)
import functools, http.server, io, os, tempfile, threading, urllib.parse
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(os.path.dirname(HERE))
DEVICES = {'iphone': dict(viewport={'width': 440, 'height': 956}, device_scale_factor=3, size=(1320, 2868)),
           'ipad': dict(viewport={'width': 1032, 'height': 1376}, device_scale_factor=2, size=(2064, 2752))}
# How long after LOCK IN GUESS each action picture is taken: the BULLSEYE stamp with its points,
# and the WRONG CALL stamp with the debris still flying.
ACTION_MS = {'close': 1800, 'crash': 1200}
# (file name, game screen, caption, small line)
SHOTS = [('1-title', 'title', 'Eyeball the gap', 'Will the truck clear the bridge?'),
         ('2-call', 'call', 'Call it to the half inch', 'Slide left if it hits, right if it clears'),
         ('3-exact', 'close', 'Get it exact for 100', 'Stay within an inch to build a streak'),
         ('4-crash', 'crash', 'Get it wrong and it hits', 'A big miss costs you a heart'),
         ('5-garage', 'garage', 'Spend your bolts', 'Rides, paint, horns and neon themes'),
         ('6-modes', 'menu', 'Six ways to play', 'Arcade and Daily Run free, four more in the Full Game')]
# The app as a new player sees it: the Full Game not bought yet (a pretend store stands in for Apple's).
SHOP = ("window.ClearNative={store:{status:async()=>({owned:false,refunded:false}),price:async()=>({price:'$0.99'}),"
        "buy:async()=>({owned:false,state:'cancelled'}),restore:async()=>({owned:false}),onChange:()=>{}}};")

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=REPO))
threading.Thread(target=srv.serve_forever, daemon=True).start()
GAME = f'http://127.0.0.1:{srv.server_port}/will-it-clear-arcade/'

def save(seed, rnd):
    """A saved Arcade run partway in, so the screen shows a score, a streak and hearts."""
    return {'version': 2, 'seed': seed, 'round': rnd, 'total': 1240, 'best': 2310, 'guess': 0, 'phase': 'guess', 'sound': False,
            'music': True, 'lives': 3, 'streak': 3, 'bestStreak': 4, 'startBest': 2310, 'peeks': 3, 'peeked': False,
            'history': 'PGPG'[:rnd - 1], 'last': None, 'over': False}

def capture(browser, device, screen, out):
    d = DEVICES[device]
    ctx = browser.new_context(has_touch=True, is_mobile=True, viewport=d['viewport'], device_scale_factor=d['device_scale_factor'])
    pg = ctx.new_page()
    pg.add_init_script(SHOP)
    errors = []
    pg.on('pageerror', lambda e: errors.append(str(e)))
    pg.goto(GAME)
    pg.evaluate("()=>{localStorage.clear();localStorage.setItem('will-it-clear.sound','off')}")
    # Seeds picked for the pictures: 258 round 5 is an ice cream truck at Palm Lagoon, 212 round 5 clears
    # by half an inch at Neon Skyline, 121 round 4 hits by five inches.
    setup = {'call': (258, 5, 1.5), 'close': (212, 5, 0.5), 'crash': (121, 4, 2), 'garage': (258, 5, None), 'menu': (258, 5, None), 'iap': (258, 5, None)}
    if screen in setup:
        seed, rnd, _ = setup[screen]
        pg.evaluate("s=>localStorage.setItem('will-it-clear.arcade.v2',JSON.stringify(s))", save(seed, rnd))
    pg.goto(GAME + ('' if screen == 'title' else '?play'))
    pg.wait_for_timeout(2500 if screen == 'title' else 1800)
    if screen == 'title':  # PRESS START blinks; catch it lit
        pg.add_style_tag(content='.title-start span{animation:none!important}'); pg.wait_for_timeout(100)
    if screen == 'crash':  # keep the store pictures free of the cartoon blood splats
        pg.evaluate("()=>{const b=document.getElementById('blood');if(b.checked)b.click();}")
    if screen in ('call', 'close', 'crash'):
        pg.evaluate("g=>{const r=document.getElementById('guess');r.value=g;r.dispatchEvent(new Event('input',{bubbles:true}));}", setup[screen][2])
        pg.wait_for_timeout(400)
    if screen in ACTION_MS:
        pg.evaluate("()=>document.getElementById('action').click()")
        pg.wait_for_timeout(ACTION_MS[screen])
    if screen == 'iap':  # the Full Game screen, for Apple's in-app purchase review
        pg.evaluate("()=>document.getElementById('launch-rush').click()"); pg.wait_for_timeout(900)
    if screen in ('garage', 'menu'):
        pg.click('#menu'); pg.wait_for_timeout(600)
        if screen == 'garage':
            pg.click('#tab-garage'); pg.wait_for_timeout(600)
    pg.screenshot(path=out)
    ctx.close()
    if errors:
        raise SystemExit(f'{device} {screen}: {errors}')

def compose(browser, device, raw, big, small, out):
    d = DEVICES[device]
    ctx = browser.new_context(viewport=d['viewport'], device_scale_factor=d['device_scale_factor'])
    pg = ctx.new_page()
    q = urllib.parse.urlencode({'device': device, 'img': 'file://' + raw, 'big': big, 'small': small})
    pg.goto('file://' + os.path.join(HERE, 'compose.html') + '?' + q)
    pg.wait_for_function('window.ready')
    im = Image.open(io.BytesIO(pg.screenshot())).convert('RGB')
    ctx.close()
    assert im.size == d['size'], (out, im.size)
    im.save(out, quality=92, optimize=True)

chrome = os.environ.get('CHROME', '/usr/bin/google-chrome')
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as p:
    b = p.chromium.launch(executable_path=chrome if os.path.exists(chrome) else None,
                          args=['--allow-file-access-from-files'])
    for device in DEVICES:
        os.makedirs(os.path.join(HERE, device), exist_ok=True)
        for name, screen, big, small in SHOTS:
            raw = os.path.join(tmp, f'{device}-{screen}.png')
            capture(b, device, screen, raw)
            compose(b, device, raw, big, small, os.path.join(HERE, device, f'{name}.jpg'))
            print(device, name)
    # The in-app purchase review picture: the Full Game screen as it shows in the app, no caption.
    raw = os.path.join(tmp, 'iap.png')
    capture(b, 'iphone', 'iap', raw)
    Image.open(raw).convert('RGB').save(os.path.join(HERE, 'iap-review.jpg'), quality=92)
    print('iap-review')
    b.close()
srv.shutdown()
