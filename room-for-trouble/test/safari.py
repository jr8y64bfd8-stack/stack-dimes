# the game in Safari's engine on Linux: does it start, draw rooms, portals and the outside, and shoot? Pictures land in shots/sf_*.png
# needs: apt install webkit2gtk-driver xvfb, pip install selenium. Run: xvfb-run -a python3 test/safari.py
import http.server, os, threading, functools, base64, time, sys
from selenium import webdriver
from selenium.webdriver.webkitgtk.options import Options
from selenium.webdriver.webkitgtk.service import Service
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here); os.chdir(root); os.makedirs('shots', exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript', '.js': 'text/javascript'}
    def do_GET(self):
        if self.path.split('?')[0] in ('/', '/index.html'):  # three.js from vendor/, and the clock handed to us
            page = open('index.html', encoding='utf-8').read().replace('https://cdn.jsdelivr.net/npm/three@0.184.0/build/', './vendor/').replace('<head>', '<head><script>window.__roomTest={};window.__errs=[];addEventListener("error",e=>__errs.push(e.message||"load "+(e.target&&e.target.src)),true);addEventListener("unhandledrejection",e=>__errs.push(""+e.reason));for(const k of["error","warn"]){const f=console[k];console[k]=(...a)=>{__errs.push(a.join(" ").slice(0,600));f.apply(console,a)}}</script>', 1).encode()
            self.send_response(200); self.send_header('content-type', 'text/html'); self.send_header('content-length', str(len(page))); self.end_headers(); self.wfile.write(page); return
        super().do_GET()
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
o = Options(); o.binary_location = os.environ.get('MINIBROWSER') or next((p for v in ('4.1', '4.0', '6.0') for p in [f'/usr/lib/x86_64-linux-gnu/webkit2gtk-{v}/MiniBrowser', f'/usr/lib/x86_64-linux-gnu/webkitgtk-{v}/MiniBrowser'] if os.path.exists(p)), ''); o.add_argument('--automation')
d = webdriver.WebKitGTK(options=o, service=Service('/usr/bin/WebKitWebDriver')); d.set_window_size(420, 860); d.set_script_timeout(180); bad = 0
def ok(n, c, x=''):
    global bad; bad += not c; print('ok  ' if c else 'FAIL', n, x, flush=True)
def js(code, *a): return d.execute_script(code, *a)
def pic(n): open(f'shots/sf_{n}.png', 'wb').write(base64.b64decode(d.get_screenshot_as_base64()))
d.get(f'http://127.0.0.1:{srv.server_port}/'); t0 = time.time()
while time.time() - t0 < 60 and js("return document.getElementById('play').disabled"): time.sleep(.3)
ok('the page starts', not js("return document.getElementById('play').disabled"), js('return navigator.userAgent')); print('     errors', js('return __errs')[:4], flush=True)
# how much of the picture isn't one flat color, read straight from the canvas
SEE = "const t=__roomTest;t.draw();const c=document.getElementById('game'),g=c.getContext('webgl2'),a=new Uint8Array(c.width*c.height*4);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,a);const m=new Set();for(let i=0;i<a.length;i+=4*97)m.add((a[i]>>3)*1024+(a[i+1]>>3)*32+(a[i+2]>>3));return [m.size,g.getError(),JSON.stringify(t.info())]"
for n, name in [(0, 'room1'), (9, 'room10'), (17, 'room18'), (18, 'room19')]:
    js("const t=__roomTest;t.load(arguments[0]);t.go();for(let i=0;i<30;i++)t.tick(1/60)", n); r = js(SEE); ok(name + ' draws', r[0] > 60 and r[1] == 0, f'{r[0]} colors, gl error {r[1]}, {r[2]}'); pic(name)
    ok(name + ' first play frame', js('const i=__roomTest.info();return i.calls<59 && i.tris<79000'))
js("const t=__roomTest;t.load(0);t.go();const s=t.s,S=t.S;s.p.e=[0,1.6,1];S.shoot(s,0,s.p.e,S.norm([1,0,.5]));S.shoot(s,1,s.p.e,S.norm([-1,0,.2]));s.portals.forEach(p=>p&&(p.t=1));s.p.yaw=-1.95;s.p.pitch=0;for(let i=0;i<20;i++)t.tick(1/60)"); r = js(SEE); ok('you can see through a portal', '"passes":1' not in r[2], r[2]); pic('portal')
t0 = time.time(); js("const t=__roomTest;t.load('out');t.go();for(let i=0;i<30;i++)t.tick(1/60)"); r = js(SEE); ok('outside draws', r[0] > 200 and r[1] == 0, f'{r[0]} colors, gl error {r[1]}, {r[2]}, {time.time() - t0:.1f} s'); pic('out')
js("const t=__roomTest,s=t.s,S=t.S;s.p.e=[0,1.74,20];const go=(w,at)=>S.shoot(s,w,s.p.e,S.norm(S.sub(at,s.p.e)));go(0,[15.5,38,-23.5]);go(1,[-3,.14,13]);s.portals.forEach(p=>p&&(p.t=1));s.p.yaw=.2;s.p.pitch=-.45;for(let i=0;i<5;i++)t.tick(1/60)"); r = js(SEE); ok('outside through a portal', '"passes":1' not in r[2] and r[1] == 0, r[2]); pic('outportal')
js("const t=__roomTest,s=t.s;s.p.e=[14,-14.4,14];s.p.yaw=.4;s.p.pitch=.2;s.p.v=[0,0,0];t.tick(1/60)"); r = js(SEE); ok('in the cave', r[1] == 0, r[2]); pic('cave')
# rooms played start to finish with touches on the screen, the same player as thumbs.mjs
js("localStorage.setItem('rft-set', '{\"boost\":false,\"vol\":0,\"music\":0}')"); d.refresh(); t0 = time.time()
while time.time() - t0 < 60 and js("return document.getElementById('play').disabled"): time.sleep(.3)
d.execute_async_script("const done=arguments[0];window.process={env:{}};import('./test/thumbs.page.mjs').then(()=>done(1),e=>done(''+e))")
for i, name in [(1, 'Mind the gap'), (11, 'Hot floor'), (13, 'Keep going'), (15, 'Frequent flyer'), (17, 'Special delivery'), (18, 'Knock knock'), (23, 'Batter up'), (24, 'Return to sender'), (25, 'Moving day')]:
    for seed in (40 + i, 90 + i):
        r = js('return playRoom(arguments[0], arguments[1])', name, seed)
        if r['ok']: break
    ok(f'{i} {name}, with touches', r['ok'], f"{r.get('sec')} s, {r.get('touches')} touches" if r['ok'] else r['why'][:200]); time.sleep(.8)
# what you hear at a stop, then outside: turning the music up after starting with it off. It says it's getting ready, and how long does that take?
d.refresh(); t0 = time.time()
while time.time() - t0 < 60 and js("return document.getElementById('play').disabled"): time.sleep(.3)
d.find_element('id', 'play').click(); js("const v=document.getElementById('vol');v.value=.5;v.dispatchEvent(new Event('input',{bubbles:true}))"); time.sleep(4); ok('drips and trains at a stop, no music', js('return !!__roomTest.snd.under?.on && !__roomTest.snd.band') and not js('return __errs'), str(js('return __errs')[:3]))
js("const t=__roomTest;t.load('out');t.go()"); time.sleep(1); ok('no drips outside', not js('return __roomTest.snd.under.on')); d.find_element('id', 'menuBtn').click(); d.find_element('id', 'setBtn').click(); time.sleep(3); js("const m=document.getElementById('mus');m.value=.7;m.dispatchEvent(new Event('input',{bubbles:true}))"); t0 = time.time(); says = js("return document.getElementById('trackV').textContent")
while time.time() - t0 < 12 and not js('return !!__roomTest.snd.band'): time.sleep(.05)
wait = time.time() - t0; ok('music turned up in the settings plays soon', wait < 2.5, f'{wait:.1f} s, the setting said: {says}')
e = js('return __errs'); ok('no page errors', not e, str(e[:4])); d.quit(); srv.shutdown(); sys.exit(1 if bad else 0)
