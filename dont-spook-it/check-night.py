"""Run with Python Playwright and Chromium installed."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import shutil
import os

server = ThreadingHTTPServer(('127.0.0.1',0), partial(SimpleHTTPRequestHandler, directory=str(Path(__file__).parent.resolve())))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    errors = []
    page.on('pageerror',lambda e: (print(str(e),flush=True), errors.append(str(e))))
    page.on('console',lambda m: errors.append(m.text[:400]) if m.type=='error' else None)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    assert not errors, errors
    page.wait_for_function('!!window.__spook',timeout=60000)
    # Isolate DOM input from software rasterization on CI.
    page.evaluate('__spook.hold(true)')
    for w,h in [(320,568),(430,932),(390,844)]:
        page.set_viewport_size(dict(width=w,height=h))
        assert page.locator('#goThumb').evaluate('(b)=>b.getBoundingClientRect().bottom<=innerHeight')
    # Render deterministic moments without depending on GPU frame rate.
    def snap(name):
        page.evaluate('__spook.draw()')
        if folder := os.getenv('SPOOK_CAPTURE_DIR'):
            page.screenshot(path=Path(folder)/(name+'.png'))
    def click(id):
        page.evaluate('(id)=>document.getElementById(id).click()',id)
    snap('start')
    page.evaluate('''() => {
      window.requests=0;
      window.DeviceOrientationEvent={requestPermission:async()=>++window.requests===1?'denied':'granted'};
    }''')
    click('goLook')
    assert page.evaluate('requests')==0
    click('lookMotion')
    assert page.evaluate('requests')==1 and 'Drag' in page.inner_text('#lookHint')
    click('lookMotion')
    assert page.get_attribute('#lookMotion','aria-pressed')=='true'
    click('lookMotion')
    assert page.evaluate('requests')==2
    for i in range(6): page.keyboard.press('ArrowRight')
    page.evaluate('for(let i=0;i<65;i++)__spook.tick(.05)')
    snap('eyes')
    page.set_viewport_size(dict(width=320,height=568))
    for i in range(12): page.keyboard.press('ArrowLeft')
    page.evaluate('for(let i=0;i<32;i++)__spook.tick(.05)')
    snap('eyes-left')
    click('lookBack')
    assert not page.evaluate('__spook.explorer.active')
    page.set_viewport_size(dict(width=320,height=568))
    click('goNight')
    assert page.is_hidden('#nStart')
    click('nBack')
    page.evaluate('__spook.setWon(1)')
    click('goNight')
    click('nFeed')
    assert page.evaluate('__spook.s.phase')=='woods'
    page.evaluate("document.querySelector('[data-food=clover]').click()")
    assert page.evaluate('__spook.night.strength')==2
    assert page.evaluate("document.querySelector('#toast.on').getBoundingClientRect().bottom < document.querySelector('#pal').getBoundingClientRect().top")
    assert page.evaluate('__spook.friends[0].stage')==0
    assert 'Needs 1 more heart' in page.inner_text('#growth')
    click('pdone')
    assert page.evaluate('__spook.s.phase')=='night'
    page.evaluate('__spook.tick(.02)')
    snap('menu')
    click('nStart')
    pad=page.locator('#nHold').bounding_box()
    page.mouse.move(pad['x']+40,pad['y']+32)
    page.mouse.down()
    page.evaluate('for(let i=0;i<22;i++)__spook.tick(.05)')
    snap('fight320')
    click('nPause')
    assert page.is_visible('#paused')
    page.mouse.up()
    click('resume')
    assert page.evaluate('__spook.night.phase')=='wait'
    page.set_viewport_size(dict(width=390,height=844))
    page.evaluate('__spook.tick(.03)')
    pad=page.locator('#nHold').bounding_box()
    page.mouse.move(pad['x']+40,pad['y']+32)
    page.mouse.down()
    page.evaluate("for(let i=0;i<65&&__spook.night.phase==='hold';i++)__spook.tick(.05)")
    assert page.evaluate('__spook.night.phase')=='signal'
    snap('fight')
    page.mouse.up()
    page.evaluate('for(let i=0;i<35;i++)__spook.tick(.05)')
    assert page.evaluate('__spook.night.phase')=='won'
    click('nNext')
    assert page.is_hidden('#nStart')
    click('nBack')
    assert page.evaluate('__spook.s.phase')=='title'
    # Trigger a win after settling to exercise the real snack animations.
    assert page.evaluate('''() => {
      const g=__spook;
      g.setMode('thumb');g.play(1);
      g.touch.touched=true;
      for(let i=0;i<32;i++)g.tick(.05);
      g.round.events.push('won');
      g.tick(.05);
      g.rabbit.hops=null;g.rabbit.mood('snug');
      const snacks=g.feast.tray.slice().sort((a,b)=>Number(b.f===g.fav(1))-Number(a.f===g.fav(1)));
      const totals=[];
      for(const snack of snacks){
        g.feast.give(snack);
        for(let i=0;i<28;i++)g.tick(.05);
        totals.push(g.night.growth(1).strength);
      }
      if(!g.feast.meal.full||snacks[3].gone)throw Error('Meal limit');
      g.title();
      return totals;
    }''')==[2,3,4,4]
    # Use the real friendship save for both stage checks and rendered hearts.
    page.evaluate('''localStorage.setItem("spook-pals",JSON.stringify(
        Array.from({length:5},()=>({love:50,pets:0,snacks:0,day:""}))))''')
    page.reload()
    page.wait_for_function('!!window.__spook',timeout=60000)
    page.evaluate('__spook.hold(true)')
    page.evaluate('''() => {
      const g=__spook;
      g.setWon(5);
      g.enterWoods();
      let day=0;
      g.night.day=()=>String(day);
      if(g.night.growth(1).strength!==4)throw Error("Meal save");
      for(let i=0;i<5;i++){
        const f=g.friends[i],initial=f.root.scale.y;
        for(let j=0;j<5;j++){
          day++;
          g.night.feed(i,true);g.night.feed(i,true);f.grow(i,true);
        }
        if(f.stage!==4||!f.mark||f.sizeGoal.y<=initial)throw Error('Growth '+i)
      }
      g.pick(2);
      for(let i=0;i<80;i++)g.tick(.05)
    }''')
    snap('stag')
    page.set_viewport_size(dict(width=320,height=568))
    page.evaluate('for(let i=0;i<30;i++)__spook.tick(.05)')
    snap('stag320')
    page.set_viewport_size(dict(width=390,height=844))
    assert 'Legendary' in page.inner_text('#growth')
    click('pdone')
    click('quit')
    click('goNight')
    page.locator("[data-friend]").nth(2).evaluate("b=>b.click()")
    click('nStart')
    page.evaluate('for(let i=0;i<12;i++)__spook.tick(.05)')
    snap('guardian')
    print('Night and exploration passed',errors)
    assert not errors,errors
    browser.close()
server.shutdown()
