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
    browser = pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'),args=['--enable-unsafe-swiftshader'])
    page = browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True).new_page()
    errors = []
    page.on('pageerror',lambda e: (print(str(e),flush=True), errors.append(str(e))))
    page.on('console',lambda m: errors.append(m.text[:400]) if m.type=='error' else None)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    assert not errors, errors
    page.wait_for_function("!!window.__spook && !document.getElementById('boot')",timeout=60000)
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
    # Every button on screen has to say something.
    assert not page.evaluate("[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.innerText.trim()&&!b.ariaLabel&&!b.querySelector('svg,canvas,img')).map(b=>b.id||b.className)")
    page.evaluate('''() => {
      window.requests=0;
      window.DeviceOrientationEvent={requestPermission:async()=>++window.requests===1?'denied':'granted'};
    }''')
    click('goLook')
    assert page.evaluate('requests')==0
    # The first tap explains what the sensor is for, the second one asks the phone.
    click('lookMotion')
    assert page.evaluate('requests')==0 and 'Nothing is saved or sent' in page.inner_text('#lookHint')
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
    # Five rounds done: the last of the light goes, then camp.
    page.evaluate('__spook.setWon(5);__spook.title()')
    assert 'Night 1' in page.inner_text('#goThumb')
    click('goThumb')
    assert page.evaluate('__spook.s.phase')=='dusk' and page.inner_text('#splash b')=='Night 1'
    page.evaluate('for(let i=0;i<100;i++)__spook.tick(1/30)')
    assert page.evaluate('__spook.s.phase')=='camp'
    # Too weak is a warning, never a locked door.
    assert page.is_visible('#nStart') and 'safer' in page.inner_text('#nIntro')
    click('nFeed')
    assert page.evaluate('__spook.s.phase')=='woods'
    page.evaluate("document.querySelector('[data-food=clover]').click()")
    assert page.evaluate('__spook.night.strength')==2
    assert page.evaluate("document.querySelector('#toast.on').getBoundingClientRect().bottom < document.querySelector('#pal').getBoundingClientRect().top")
    assert page.evaluate('__spook.friends[0].stage')==0
    assert 'Bold at 8' in page.inner_text('#growth')
    click('pdone')
    assert page.evaluate('__spook.s.phase')=='camp'
    # Two from the snack, two because it has a knack for this beast.
    assert 'Bramble: 4 strength' in page.inner_text('#nPower') and '+2 hears it coming back' in page.inner_text('#nHelp')
    page.evaluate('__spook.tick(.02)')
    snap('camp')
    # Every button on screen has to say something.
    assert not page.evaluate("[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.innerText.trim()&&!b.ariaLabel&&!b.querySelector('svg,canvas,img')).map(b=>b.id||b.className)")
    # A pretend thumb: pets while it is safe, freezes on the signs, lets go on the jump.
    page.evaluate("""() => {
      window.stroke=0;
      window.play=(until,letGo=true)=>{
        const s=__spook,h=s.hunt,x=innerWidth/2,y=innerHeight*.66,done=new Function('m','return '+until);
        for(let k=0;k<9000;k++){
          const m=h.m;
          if(!m||done(m))break;
          if(!m.over){
            if(!s.touch.down)s.press(x,y);
            if(['brush','stalk','leave','quiet','tease','snap'].includes(m.state)&&m.fear>.1)stroke+=.12;
            s.drag(x+Math.sin(stroke)*24,y);
            if(letGo&&m.state==='lunge')s.lift();
          }
          s.tick(1/30);
        }
        return h.m&&h.m.state;
      }
    }""")
    # Every night opens with the beast far off in the dark, even before the first touch.
    for n in range(1, 6):
        page.evaluate('n=>__spook.startHunt(n-1,n,{practice:true})', n)
        page.evaluate('for(let i=0;i<30;i++)__spook.tick(1/30)')
        seen = page.evaluate('[__spook.hunt.beast.root.position.z,__spook.hunt.m.t]')
        assert seen[0] < -8 and seen[1] == 0, (n, seen)
        page.evaluate('__spook.leaveHunt()')
    click('nStart')
    assert page.evaluate('__spook.s.phase')=='hunt'
    assert page.evaluate("play('m.state===\"stare\"&&m.late>.2')")=='stare'
    snap('hunt320')
    # Pausing freezes the night, and taking the thumb off to pause costs nothing.
    before=page.evaluate('[__spook.hunt.m.t,__spook.hunt.m.seen]')
    click('pause')
    assert page.is_visible('#paused')
    assert page.evaluate('[__spook.hunt.m.t,__spook.hunt.m.seen]')==before
    # Let the real frame loop run: it has to skip the night while the dialog is open.
    page.evaluate('__spook.hold(false)')
    page.wait_for_timeout(300)
    page.evaluate('__spook.hold(true)')
    assert page.evaluate('[__spook.hunt.m.t,__spook.hunt.m.seen]')==before
    click('resume')
    # No retreat or detection while waiting for the interrupted thumb.
    assert page.evaluate('''()=>{const g=__spook,m=g.hunt.m,t=m.t,seen=m.seen;
        for(let i=0;i<90;i++)g.tick(1/30);
        g.press(160,380);
        return g.touch.down&&m.t===t&&m.seen===seen}''')
    assert page.evaluate("play('m.state===\"lunge\"')")=='lunge'
    page.evaluate('for(let i=0;i<30;i++)__spook.tick(1/30)')
    click('pause')
    click('resume')
    assert page.evaluate('''()=>{const g=__spook,m=g.hunt.m;
        for(let i=0;i<90;i++)g.tick(1/30);
        g.press(160,380);
        if(m.state!=='lunge'||m.left!==m.len)return false;
        g.lift();return m.state==='charge'}''')
    page.set_viewport_size(dict(width=390,height=844))
    assert page.evaluate("play('m.told')")=='won'
    snap('won')
    # Every button on screen has to say something.
    assert not page.evaluate("[...document.querySelectorAll('button')].filter(b=>b.offsetParent&&!b.innerText.trim()&&!b.ariaLabel&&!b.querySelector('svg,canvas,img')).map(b=>b.id||b.className)")
    # The first beast is gone for good: a keepsake, strength, and a new day in the next forest.
    assert page.evaluate("[JSON.parse(localStorage.getItem('spook-journey')).nights,__spook.night.team[0].strength]")==[1,7]
    assert 'Hollow antler' in page.inner_text('#prize') and '+5 strength' in page.inner_text('#huntGain')
    assert page.inner_text('#huntAgain')=='Day 2'
    click('huntAgain')
    page.wait_for_timeout(400)
    assert page.evaluate('[__spook.s.phase,__spook.world,__spook.hunt.active,__spook.light].join()')=='settle,Snow,false,0'
    assert page.inner_text('#splash b')=='Day 2' and 'Sharp ears' in page.inner_text('#splash')
    page.evaluate('__spook.title()')
    # Old nights can be played again from the map. No second keepsake, and the trail stays put.
    click('goTrail')
    page.locator('#tList [data-night="1"]').evaluate('b=>b.click()')
    assert page.evaluate('__spook.s.phase')=='camp' and 'again' in page.inner_text('#nWhen')
    click('nStart')
    assert page.evaluate("play('m.told')")=='won'
    assert page.is_hidden('#prize') and page.evaluate('[__spook.journey.nights,__spook.night.team[0].strength]')==[1,8]
    click('huntHome')
    click('nBack')
    assert page.evaluate('__spook.s.phase')=='title'
    # Each beast, both ways to lose, and daytime coming back afterwards.
    for n in range(1,6):
        page.evaluate('n=>__spook.startHunt(n-1,n,{practice:true,care:{hearts:3,strength:16}})',n)
        page.evaluate("play('m.state===\"stare\"&&m.beat.c>.4&&m.late>.4')")
        snap(f'beast{n}')
        assert page.evaluate("""()=>{for(let i=0;i<400&&!__spook.hunt.m.over;i++){__spook.drag(innerWidth/2+Math.sin(i)*40,560);__spook.tick(1/30)}return __spook.hunt.m.why}""")=='seen'
        page.evaluate('for(let i=0;i<60;i++)__spook.tick(1/30)')
        assert page.is_visible('#huntCard')
        click('huntHome')
        assert page.evaluate('__spook.s.phase')=='camp'
        click('nBack')
    page.evaluate('__spook.startHunt(0,1,{practice:true})')
    assert page.evaluate('''()=>{const g=__spook;g.press(5,5);g.tick(.05);
        if(g.touch.down||g.hunt.m.t!==0)return false;
        g.press(195,560);g.lift();return true}''')
    assert page.evaluate("""()=>{for(let i=0;i<600&&!__spook.hunt.m.over;i++)__spook.tick(1/30);return __spook.hunt.m.why}""")=='panic'
    page.evaluate('__spook.leaveHunt()')
    click('nBack')
    assert page.evaluate('[__spook.s.phase,__spook.hunt.active].join()')=='title,false'
    page.evaluate('__spook.tick(.03)')
    snap('daytime-after')
    # Trigger wins after settling to exercise the real snack animations.
    page.evaluate("""() => {
      window.meal=(level,order)=>{
        const g=__spook;
        g.setMode('thumb');g.play(level);
        const c=g.round.coat,before=g.night.team[c].strength;
        g.touch.touched=g.touch.down=true;
        for(let i=0;i<32;i++)g.tick(.05);
        g.round.nerve=g.round.peak=.6;g.round.events.push('won');
        g.tick(.05);
        g.touch.down=false;
        g.rabbit.hops=null;g.rabbit.mood('snug');
        const best=t=>t.f===g.fav(c),snacks=[...g.feast.tray].sort((a,b)=>order*(Number(best(b))-Number(best(a)))),totals=[];
        for(const snack of snacks){
          if(g.feast.meal.full)break;
          g.feast.give(snack);
          for(let i=0;i<28;i++)g.tick(.05);
          totals.push(g.night.team[c].strength-before);
        }
        if(!g.feast.meal.full||!g.feast.tray.some(t=>!t.gone))throw Error('Meal limit');
        for(let i=0;i<40&&g.s.phase==='feed';i++)g.tick(.05);
        const shown=document.getElementById('gPlus').textContent;
        g.title();
        return [...totals,shown].join();
      }
    }""")
    # Its favorite is worth the whole meal at once. Without it, three snacks. A replay is worth less.
    assert page.evaluate('meal(__spook.journey.level,1)')=='4,+4'
    assert page.evaluate('meal(__spook.journey.level,-1)')=='1,2,3,+3'
    assert page.evaluate('meal(0,1)')=='2,+2'
    assert page.evaluate('[__spook.journey.nights,__spook.journey.step].join()')=='1,2'
    # Use the real friendship save for both stage checks and rendered hearts.
    page.evaluate('''localStorage.setItem("spook-pals",JSON.stringify(
        Array.from({length:5},()=>({love:50,pets:0,snacks:0,day:""}))))''')
    page.reload()
    page.wait_for_function("!!window.__spook && !document.getElementById('boot')",timeout=60000)
    page.evaluate('__spook.hold(true)')
    page.evaluate('''() => {
      const g=__spook;
      g.setWon(5);
      g.enterWoods();
      if(g.night.team.reduce((n,t)=>n+t.strength,0)!==17)throw Error("Meal save "+g.night.team.map(t=>t.strength));
      for(let i=0;i<5;i++){
        const f=g.friends[i],initial=f.root.scale.y;
        for(let j=0;j<5;j++){
          g.night.add(i,10);f.grow(i,true);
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
    page.evaluate('__spook.openCamp()')
    page.locator("[data-friend]").nth(2).evaluate("b=>b.click()")
    page.evaluate('for(let i=0;i<12;i++)__spook.tick(.05)')
    snap('camp-legendary')
    # A bad first friend must not invalidate the others.
    page.evaluate('''()=>{localStorage.setItem('spook-won','2');
        localStorage.setItem('spook-pals',JSON.stringify({0:"bad",1:{name:"Fir",love:30}}))}''')
    page.reload()
    page.wait_for_function("!!window.__spook && !document.getElementById('boot')",timeout=90000)
    page.evaluate('__spook.hold(true);__spook.enterWoods();__spook.pick(0)')
    assert page.evaluate('''()=>{pname.value="Fern";pname.dispatchEvent(new Event('change'));
        const p=JSON.parse(localStorage['spook-pals']);
        return p[1].love===30&&p[0].love===0&&ppet.textContent==="Pet Fern"}''')
    other=page.context.new_page()
    other.goto(page.url+'privacy.html')
    other.evaluate('ask.click();yes.click()')
    page.wait_for_function("document.querySelector('dialog[open]')?.textContent.includes('erased')")
    page.evaluate("__spook.give('clover')")
    assert not page.evaluate("Object.keys(localStorage).some(k=>k.startsWith('spook-'))")
    print('Night and exploration passed',errors)
    assert not errors,errors
    browser.close()
server.shutdown()
