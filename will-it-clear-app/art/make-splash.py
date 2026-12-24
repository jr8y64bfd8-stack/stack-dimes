# Makes the launch image from art.html (the title screen's sunset, square, for every screen size).
# Run from anywhere: python3 will-it-clear-app/art/make-splash.py   (needs Playwright with Chrome or Chromium, and Pillow)
# The app icon is separate: see make-icons.py.
import base64, io, os, threading, functools, http.server
from PIL import Image
from playwright.sync_api import sync_playwright
HERE=os.path.dirname(os.path.abspath(__file__)); REPO=os.path.dirname(os.path.dirname(HERE))
ASSETS=os.path.join(HERE,'..','ios','App','App','Assets.xcassets')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
Handler=functools.partial(Quiet,directory=REPO)
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler);threading.Thread(target=srv.serve_forever,daemon=True).start()
def img(url):return Image.open(io.BytesIO(base64.b64decode(url.split(',',1)[1]))).convert('RGB')
chrome=os.environ.get('CHROME','/usr/bin/google-chrome')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=chrome if os.path.exists(chrome) else None)
    pg=b.new_page();pg.goto(f'http://127.0.0.1:{srv.server_port}/will-it-clear-app/art/art.html');pg.wait_for_function('window.ready')
    splash=img(pg.evaluate('splash()'))
    b.close()
srv.shutdown()
# 391 px scaled 7x with square pixels, trimmed to Apple's 2732 x 2732.
big=splash.resize((391*7,391*7),Image.NEAREST);off=(big.width-2732)//2;big=big.crop((off,off,off+2732,off+2732))
for f in ('splash-2732x2732.png','splash-2732x2732-1.png','splash-2732x2732-2.png'):big.save(os.path.join(ASSETS,'Splash.imageset',f))
print('launch image written')
