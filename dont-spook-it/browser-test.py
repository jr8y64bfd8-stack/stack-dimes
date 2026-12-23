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
    # What the screen says never argues with the animal. From the first twitch until it's done looking, nothing may tell you to carry on.
    SIGNS = '''([day,animal])=>{const s=__spook,bad=[],say=document.getElementById('say');s.setMode('thumb');s.setWon((day-1)*5);const o=s.Journey.order(day),k=o.indexOf(animal);s.journey.step=k;s.play((day-1)*5+k);
        const w=innerWidth/2,h=innerHeight*.755;let since=0,was='',shown=0;
        for(let i=0;i<4000&&['settle','play'].includes(s.s.phase);i++){const g=s.game,r=s.round;if(!s.touch.down){g.id==='clover'?s.press(g.lx,g.ly):s.press(w,h)}if(g.id==='clover')s.drag(g.lx,g.ly);if(g.id==='carrot')g.pace=.3;r.nerve=0;s.tick(1/60);
            const at=r.mood==='alert'?'look':r.tense?'twitch':'';if(at!==was){was=at;since=0}since+=1/60;if(!at||since<.1||s.s.phase!=='play')continue;shown++;
            const t=say.textContent,ok=at==='look'?say.classList.contains('freeze')&&!/back on|moving/.test(t):/twitching/.test(t);if(!ok)bad.push([at,t])}
        return {job:s.game.job,shown,bad:[...new Set(bad.map(String))]}}'''
    for day in [1,2,3,4,5,8]:
        for animal in range(5):
            seen = page.evaluate(SIGNS,[day,animal])
            assert seen['shown']>60 and not seen['bad'], (day,animal,seen)
    # Lifting off the clover during a look is a freeze too, and it gives you a moment to get back on.
    assert page.evaluate('''()=>{const s=__spook;s.setWon(0);s.play(0);s.press(s.game.lx,s.game.ly);for(let i=0;i<4000&&s.round.mood!=='alert';i++){s.drag(s.game.lx,s.game.ly);s.tick(1/60)}
        s.lift();while(s.round.mood==='alert')s.tick(1/60);const a=s.round.nerve;for(let i=0;i<40;i++)s.tick(1/60);return [a,s.round.nerve]}''')==[0,0]
    # The dark spells hide the woods, not the animal. Draw it with and without, first look, smallest phone.
    dark = page.evaluate('''()=>{const s=__spook,view=document.querySelector('#view'),c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true}),out=[];c.width=320;c.height=568;
        const grab=()=>{s.draw();x.drawImage(view,0,0,320,568);return x.getImageData(0,0,320,568).data};s.setWorld(3);
        for(let animal=0;animal<5;animal++){s.setWon(15);const k=s.Journey.order(4).indexOf(animal);s.journey.step=k;s.play(15+k);s.touch.touched=s.touch.down=true;
            for(let i=0;i<4000&&!(s.round.mood==='alert'&&s.round.held>.6);i++){s.round.nerve=0;if(s.game.id==='clover'){s.touch.x=s.game.lx;s.touch.y=s.game.ly}if(s.game.id==='carrot')s.game.pace=.3;s.tick(1/60)}
            const a=grab();s.rabbit.root.visible=false;const b=grab();s.rabbit.root.visible=true;let n=0,sum=0;
            for(let i=0;i<a.length;i+=4){const d=Math.abs((a[i]-b[i])*.3+(a[i+1]-b[i+1])*.59+(a[i+2]-b[i+2])*.11);if(d>12){n++;sum+=d}}out.push([n,Math.round(sum/Math.max(1,n))])}
        return out}''')
    print('Pixels the animal covers in the dark at 31 feet, and how much they stand out:', dark)
    assert all(n>=60 and d>=25 for n,d in dark), dark
    # Losing says what went wrong in that job, not just that you fidgeted.
    page.evaluate('''()=>{const s=__spook;s.setWon(10);const lv=10+s.Journey.order(3).indexOf(1);s.journey.step=lv-10;s.play(lv);s.press(195,640);for(let i=0;i<120;i++)s.tick(1/60);s.round.spare=0;s.round.mood='graze';s.round.nerve=1.2;s.tick(1/60)}''')
    page.wait_for_function("!document.getElementById('over').hidden")
    assert "ring's rhythm" in page.inner_text('#otext'), page.inner_text('#otext')
    assert not errors, errors
    print('Passed',world,page.evaluate('__spook.s'))
    browser.close()
server.shutdown()
