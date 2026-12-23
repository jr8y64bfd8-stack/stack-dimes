"""Simulated players against every daytime round, plus a full playthrough of all 25 friend and beast pairs.
Run from dont-spook-it: python playtest/playtest.py [games per cell, default 6]. Six takes about half an hour, two is enough to catch a break.
Night difficulty numbers come from node hunt-test.mjs, which is much faster."""
import re, shutil, sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

here = Path(__file__).parent.resolve()
games = int(sys.argv[1]) if len(sys.argv) > 1 else 6


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(here.parent)))
Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'), args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    page.set_default_timeout(0)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_function("!!window.__spook && !document.getElementById('boot')")
    page.evaluate('__spook.hold(true)')
    page.add_script_tag(path=str(here/'bots.js'))
    for label, level in [('day 1', None), ('day 3', 12), ('day 5', 23), ('day 8', 38)]:
        for g, name in enumerate(['clover', 'breath', 'carrot', 'mosquitoes', 'acorn']):
            row = []
            for skill in ['good', 'ok', 'sloppy']:
                r = page.evaluate('([l,k,n,g])=>bots(l,k,n,g)', [g if level is None else level, skill, games, g])
                row.append(f"{skill} {re.search(r'win *([0-9]+)%', r).group(1):>3}%")
            print(label.ljust(11), name.ljust(11), '  '.join(row), flush=True)
    pairs = page.evaluate("""()=>{const s=__spook,out=[];for(let i=0;i<5;i++)for(let n=1;n<=5;n++){
        s.startHunt(i,n,{practice:true,care:{hearts:5,strength:60}});const h=s.hunt;let ph=0,k=0;
        while(k++<9000&&h.m.state!=='won'&&h.m.state!=='lost'){const m=h.m;
            if(!m.over){if(!s.touch.down)s.press(195,560);
                if(['brush','stalk','leave','quiet','tease','snap'].includes(m.state)&&m.fear>.1)ph+=.12;
                s.drag(195+Math.sin(ph)*24,560);if(m.state==='lunge')s.lift()}
            s.tick(1/30)}
        if(h.m.state!=='won')out.push([i,n,h.m.state,h.m.why])}return out}""")
    print('Careful player, 25 friend and beast pairs:', 'all won' if not pairs else pairs)
    assert not pairs, pairs
    assert not errors, errors
    browser.close()
server.shutdown()
