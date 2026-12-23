"""Run with Python Playwright and Chromium installed."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import shutil

server = ThreadingHTTPServer(('127.0.0.1',0), partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).parent.resolve())))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    errors = []
    page.on('pageerror',lambda e: (print(str(e),flush=True), errors.append(str(e))))
    page.on('console',lambda m: errors.append(m.text[:400]) if m.type=='error' else None)
    origin=f'http://127.0.0.1:{server.server_port}/'
    page.on('request',lambda r: errors.append(r.url) if r.url.startswith(('http:', 'https:')) and not r.url.startswith(origin) else None)
    page.goto(origin)
    assert not errors, errors
    page.wait_for_function("!!window.__spook && !document.getElementById('boot')",timeout=60000)
    # Isolate DOM input from software rasterization on CI.
    page.evaluate('__spook.hold(true)')
    for w,h in [(320,568),(430,932),(390,844)]:
        page.set_viewport_size(dict(width=w,height=h))
        assert page.locator('#goThumb').evaluate('(b)=>b.getBoundingClientRect().bottom<=innerHeight')
    # The first Play says what the game is for. After that it never gets in the way.
    page.tap('#goThumb')
    assert page.is_visible('#goal') and page.evaluate('__spook.s.phase')=='title'
    for w,h in [(320,568),(430,932),(390,844)]:
        page.set_viewport_size(dict(width=w,height=h))
        assert page.evaluate("[...document.querySelectorAll('#goal *')].every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})"), (w,h)
    # Check first paint before the animation loop has a chance to draw.
    page.tap('#goalGo')
    for w,h in [(390,844),(320,568),(390,844)]:
        page.set_viewport_size(dict(width=w,height=h))
        page.wait_for_function("""() => {
            const c=document.querySelector('#pad'), g=__spook.game;
            const r=document.querySelector('#cloverTarget').getBoundingClientRect();
            if (!r.width || Math.abs(r.x+r.width/2-innerWidth/2)>1) return false;
            const pixel=c.getContext('2d').getImageData(
                g.lx*c.width/innerWidth,g.ly*c.height/innerHeight,1,1).data;
            return pixel[3]>200 && pixel[1]>pixel[0];
        }""",timeout=60000)
    page.tap('#pause')
    page.evaluate('__spook.hold(false)')
    state = page.evaluate('__spook.s')
    page.wait_for_timeout(300)
    assert page.evaluate('__spook.s')==state
    page.evaluate('__spook.hold(true)')
    page.tap('#resume')
    assert page.evaluate('__spook.s.phase')=='settle'
    page.evaluate("window.dispatchEvent(new Event('audiointerruption'))")
    page.tap('#pauseHome')
    assert page.evaluate('__spook.s.phase')=='title'
    page.tap('#world')
    world = page.evaluate('__spook.world')
    page.reload()
    page.wait_for_function("!!window.__spook && !document.getElementById('boot')")
    assert page.evaluate('__spook.world')==world
    assert not errors, errors
    # Force a later loss. The optional retry keeps the animal and the earned round.
    page.set_viewport_size(dict(width=320,height=568))
    page.evaluate('''()=>{const g=__spook;g.hold(true);g.setWon(5);g.setMode("thumb");g.play(12,2);
        g.press(160,410);
        for(let i=0;i<36;i++)g.tick(.05);
        g.round.events.push("gone");g.tick(.05)}''')
    page.wait_for_selector('#gentle')
    assert page.locator('#gentle').evaluate('(b)=>b.getBoundingClientRect().bottom<=innerHeight')
    page.tap('#gentle')
    assert page.evaluate('__spook.game.id==="carrot" && __spook.round.q===1 && nlab.textContent.includes("Day 3, round 3")')
    assert not errors, errors
    print('Passed',world,page.evaluate('__spook.s'))
    browser.close()
server.shutdown()
