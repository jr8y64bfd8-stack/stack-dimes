"""The loading screen: slow, broken, no 3D, Reduce Motion, skipping it, and coming back.
Needs Python Playwright and Chromium or Chrome. SPOOK_CAPTURE_DIR saves pictures."""
import os
import shutil
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

here = Path(__file__).parent.resolve()


class Server(SimpleHTTPRequestHandler):
    slow, broken = {}, None

    def log_message(self, *a): pass

    def do_GET(self):
        for part, seconds in Server.slow.items():
            if part in self.path: time.sleep(seconds)
        if Server.broken and Server.broken in self.path: return self.send_error(503)
        try: super().do_GET()
        except (BrokenPipeError, ConnectionResetError): pass


server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Server, directory=str(here)))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
shots = os.getenv('SPOOK_CAPTURE_DIR')
GONE = "!document.getElementById('boot')"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'), args=['--enable-unsafe-swiftshader'])

    def visit(slow=None, broken=None, script=None, **kw):
        for old in browser.contexts: old.close()  # software 3D is heavy, so one page at a time
        Server.slow, Server.broken = slow or {}, broken
        page = browser.new_context(viewport={'width': 390, 'height': 844}, **kw).new_page()
        page.set_default_timeout(60000)
        page.errors = []
        page.on('pageerror', lambda e: page.errors.append(str(e)))
        if script: page.add_init_script(script)
        page.goto(url, wait_until='commit')
        return page

    def snap(page, name):
        if shots: page.screenshot(path=str(Path(shots)/f'{name}.png'))
    progress = "+document.getElementById('bootBar').ariaValueNow"
    # Slow: it shows right away, moves with real files, and nothing behind it can be pressed.
    page = visit(slow={'three.module': 2.5, 'three.core': 1})
    page.wait_for_selector('#bootBar')
    page.wait_for_timeout(400)
    first = page.evaluate(progress)
    assert first < 30 and page.evaluate("document.querySelector('main').inert")
    snap(page, 'loading')
    height = "document.getElementById('bootSun').getBoundingClientRect().top"
    low = page.evaluate(height)
    page.wait_for_function(f'{progress}>{first+15}')
    page.wait_for_function(f'{height}<{low-20}')  # the sun really climbs
    page.wait_for_function('!!window.__spook')
    assert not page.evaluate("document.querySelector('main').inert")
    page.wait_for_function(GONE)
    assert page.is_visible('#goThumb') and not page.errors, page.errors
    # Fast: it's gone within a second and a half of the game being ready.
    page = visit()
    page.wait_for_function('!!window.__spook')
    ready = time.time()
    page.wait_for_function(GONE)
    assert time.time()-ready < 1.5
    # A tap skips the ending and doesn't press Play underneath.
    page = visit()
    page.wait_for_function("window.__spook&&document.getElementById('boot')")
    page.mouse.click(195, 700)
    page.wait_for_function(GONE)
    assert page.evaluate('__spook.s.phase') == 'title'
    # Broken: says so, and Try again works once the connection is back.
    for part in ['three.core', 'hunt.js']:
        page = visit(broken=part)
        page.wait_for_selector('#bootRetry:not([hidden])')
        assert "didn't load" in page.inner_text('#bootSay')
        snap(page, 'loading-failed')
        page.wait_for_timeout(700)  # later errors don't cover the useful message
        assert "didn't load" in page.inner_text('#bootSay') and page.evaluate(progress) < 100
        Server.broken = None
        page.click('#bootRetry')
        page.wait_for_function('!!window.__spook')
        page.wait_for_function(GONE)
        assert page.is_visible('#goThumb')
    # No 3D: the loader steps aside so the message on the title can be read.
    page = visit(script="HTMLCanvasElement.prototype.getContext=(g=>function(t,...a){return /webgl/.test(t)?null:g.call(this,t,...a)})(HTMLCanvasElement.prototype.getContext)")
    page.wait_for_function(GONE)
    assert '3D' in page.inner_text('#pitch')
    # The phone drops its 3D while loading: it starts over once by itself and gets in.
    lose = """sessionStorage.setItem('loads',1+ +(sessionStorage.getItem('loads')||0));const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){const c=g.call(this,t,...a);
      if(/webgl/.test(t)&&this.id==='view'&&(ALWAYS||!sessionStorage.getItem('dropped'))){sessionStorage.setItem('dropped','1');c.getExtension('WEBGL_lose_context')?.loseContext()}return c}"""
    page = visit(script=lose.replace('ALWAYS', 'false'))
    page.wait_for_function('!!window.__spook')
    page.wait_for_function(GONE)
    assert page.is_visible('#goThumb') and page.evaluate("sessionStorage.getItem('loads')+sessionStorage.getItem('spook-retry')") == '2null'
    # If it keeps happening it stops after one try and says so.
    page = visit(script=lose.replace('ALWAYS', 'true'))
    page.wait_for_function("sessionStorage.getItem('loads')==='2'")
    page.wait_for_function(GONE)
    assert '3D' in page.inner_text('#pitch') and page.evaluate("sessionStorage.getItem('loads')") == '2'
    # An error that arrives as a failed promise, as in Safari, still gets a message.
    page = visit(slow={'three.module': 3})
    page.wait_for_selector('#bootBar i')
    page.evaluate("Promise.reject(new Error('late'));0")
    page.wait_for_selector('#bootRetry:not([hidden])')
    assert 'went wrong' in page.inner_text('#bootSay')
    # Reduce Motion: the sun stays put and the meadow only gets lighter.
    page = visit(slow={'three.module': 1.5}, reduced_motion='reduce')
    page.wait_for_selector('#bootSun')
    assert page.evaluate("[getComputedStyle(document.getElementById('bootSun')).transform,getComputedStyle(document.getElementById('bootSun')).transitionProperty].join()") == 'none,none'
    page.wait_for_function(GONE)
    # Leaving for Help and coming back still ends on a working title.
    page.click('#legal a')
    page.click('nav a')
    page.wait_for_function('!!window.__spook')
    page.wait_for_function(GONE)
    page.click('#goThumb')
    assert page.evaluate('__spook.s.phase') == 'settle'
    # Icons and the home screen file are really there.
    for f in ['icons/icon-32.png', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'app.webmanifest', 'art/dawn.webp']:
        assert page.request.get(url+f).ok, f
    print('Loading screen passed')
    browser.close()
server.shutdown()
