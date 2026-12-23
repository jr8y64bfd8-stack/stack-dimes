"""Plays the whole game with a keyboard only: menus, all five rounds, feeding, the woods and all five nights.
Also checks labels, the no-3D message and the erase button. Needs Python Playwright and Chromium or Chrome."""
import shutil
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(Path(__file__).parent.resolve())))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'
exe = shutil.which('chromium') or shutil.which('google-chrome')
PLAYER = """() => {
  const s=__spook,down=new Set(),fire=(type,key)=>document.body.dispatchEvent(new KeyboardEvent(type,{key,bubbles:true,cancelable:true}));
  const set=(key,on)=>{if(on===down.has(key))return;on?down.add(key):down.delete(key);fire(on?'keydown':'keyup',key)};
  const steer=(dx,dy)=>{set('ArrowLeft',dx<0);set('ArrowRight',dx>0);set('ArrowUp',dy<0);set('ArrowDown',dy>0)};
  const free=()=>{steer(0,0);set(' ',false)};
  /* One daytime round with a third of a second reaction time. Keys only: it never touches the pointer code. */
  window.kbRound=lv=>{
    s.setMode('thumb');s.play(lv);const G=s.game,late=[];let wait=0;
    for(let i=0;i<9000;i++){
      const r=s.round;late.push(r.mood==='alert'||r.tense);const stop=late[Math.max(0,late.length-11)],T=s.touch,W=innerWidth,H=innerHeight;
      if(G.id==='clover'){set(' ',true);if(stop)steer(0,0);else{const x=G.lx-T.x,y=G.ly-T.y;steer(Math.abs(x)>10?x:0,Math.abs(y)>14?y:0)}}
      if(G.id==='breath'){wait-=1/30;if(r.mood==='alert'||r.tense)set(' ',true);else if(wait<=0||G.job){const want=G.job?Math.sin(G.p-.3)>0:G.L>.8?false:G.L<.5?true:down.has(' ');if(want!==down.has(' ')){set(' ',want);wait=.35}}}
      if(G.id==='carrot'){set(' ',true);const[a,b]=G.span(),u=Math.min(1,Math.max(0,(G.x+G.dir*20-a)/(b-a))),y=G.mid(u)-G.y;if(stop)steer(0,0);else steer(Math.abs(y)>18?0:G.dir,Math.abs(y)>6?y:0)}
      if(G.id==='bugs'){wait-=1/30;if(!stop&&wait<=0&&(G.list.some(b=>!b.fly&&b.p>.25)||!T.touched)){set(' ',true);set(' ',false);wait=.45}}
      if(G.id==='acorn'){const lean=G.a+G.v*.7;steer(stop&&r.mood==='alert'?0:Math.abs(lean)>.1?-lean:(T.touched?0:1),0)}
      s.tick(1/30);if(s.s.phase!=='settle'&&s.s.phase!=='play')break}
    free();return s.s.phase};
  window.kbFeed=()=>{for(let n=0;n<2;n++){for(let i=0;i<60;i++)s.tick(1/30);set('ArrowRight',true);set('ArrowRight',false);set(' ',true);set(' ',false);for(let i=0;i<50;i++)s.tick(1/30)}return s.feast.meal.used??s.feast.tray.filter(t=>t.gone).length};
  window.kbNight=n=>{
    s.startHunt(n-1,n,{practice:true,care:{hearts:3,strength:40}});const h=s.hunt;
    for(let i=0;i<9000&&!(h.m.state==='won'||h.m.state==='lost');i++){const m=h.m;
      if(!m.over){set(' ',m.state!=='lunge');steer(['brush','stalk','leave','quiet','tease','snap'].includes(m.state)&&m.fear>.12?1:0,0)}
      s.tick(1/30)}
    free();return h.m.state+' '+(h.m.why||'')};
}"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=exe, args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 390, 'height': 844})
    page.set_default_timeout(120000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url)
    page.wait_for_function("!!window.__spook && !document.getElementById('boot')")
    page.evaluate('__spook.hold(true)')
    active = lambda: page.evaluate('document.activeElement.id||document.activeElement.textContent.trim()')
    text = lambda: page.evaluate('document.activeElement.textContent.trim()')

    def tab_to(id, limit=25):
        for _ in range(limit):
            if active() == id: return
            page.keyboard.press('Tab')
        raise AssertionError(f'Tab never reached {id}, stopped on {active()}')
    # Menus with real key presses.
    tab_to('goThumb')
    page.keyboard.press('Enter')
    page.wait_for_timeout(50)
    assert page.is_visible('#goal') and active() == 'goalGo'
    page.keyboard.press('Tab')
    assert not page.evaluate("!!document.activeElement.closest('#start,#tips')"), 'The start screen is behind the goal screen'
    page.focus('#goalGo')
    page.keyboard.press('Enter')
    assert page.evaluate('__spook.s.phase') == 'settle'
    page.wait_for_timeout(200)
    page.keyboard.down('Space')
    assert page.evaluate('__spook.touch.down'), 'Space has to press the clover'
    page.keyboard.up('Space')
    assert not page.evaluate('__spook.touch.down')
    page.evaluate('for(let i=0;i<4;i++)__spook.tick(.05)')
    assert 'Space' in page.inner_text('#far')
    page.keyboard.press('Escape')
    assert page.is_visible('#paused') and active() == 'resume'
    page.keyboard.press('Enter')
    assert not page.is_visible('#paused')
    # Everything else, played by keys.
    page.evaluate(PLAYER)
    for level, name in enumerate(['clover', 'breath', 'carrot', 'mosquitoes', 'acorn']):
        won = sum(page.evaluate('kbRound(%d)' % level) == 'feed' for _ in range(5))
        print(f'{name}: {won} of 5 won with keys')
        assert won >= 4, name
    # Day 3 is the first day with the second version of every job.
    page.evaluate('__spook.setWon(10)')
    for level in range(10, 15):
        won = sum(page.evaluate('kbRound(%d)' % level) == 'feed' for _ in range(5))
        name = page.evaluate('__spook.game.jobs[__spook.game.job].name')
        assert page.evaluate('__spook.game.job') == 1, name
        print(f'{name}: {won} of 5 won with keys')
        assert won >= 4, name
    page.evaluate('__spook.setWon(5)')
    assert page.evaluate("kbRound(0)") == 'feed' and page.evaluate('kbFeed()') >= 1
    for night in range(1, 6):
        wins = [page.evaluate('kbNight(%d)' % night) for _ in range(3)]
        print(f'night {night}:', wins)
        assert sum(w.startswith('won') for w in wins) >= 2
    page.evaluate('__spook.leaveHunt()')
    page.evaluate("document.getElementById('nBack').click();__spook.setWon(5);__spook.title()")
    page.wait_for_timeout(50)
    # The trail map, and the night from start to camp.
    tab_to('goTrail')
    page.keyboard.press('Enter')
    page.wait_for_timeout(50)
    assert page.is_visible('#trail') and page.evaluate("!!document.activeElement.closest('#trail')")
    tab_to('tBack')
    page.keyboard.press('Enter')
    page.wait_for_timeout(50)
    assert not page.is_visible('#trail') and active() in ('goThumb', 'goWoods')
    tab_to('goThumb')
    page.keyboard.press('Enter')
    assert page.evaluate('__spook.s.phase') == 'dusk'
    page.evaluate('for(let i=0;i<110;i++)__spook.tick(1/30)')
    page.wait_for_timeout(50)
    assert page.evaluate('__spook.s.phase') == 'camp' and active() == 'nStart'
    tab_to('nBack')
    page.keyboard.press('Enter')
    page.wait_for_timeout(50)
    # The woods: visit, pet, feed, rename.
    tab_to('goWoods')
    page.keyboard.press('Enter')
    page.wait_for_timeout(50)
    assert text().startswith('Visit'), text()
    page.keyboard.press('Tab')
    page.keyboard.press('Enter')
    assert page.evaluate('__spook.woods.sel') == 1 and text().startswith('Pet')
    before = page.evaluate("JSON.parse(localStorage.getItem('spook-pals')||'{}')[1]?.love||0")
    page.keyboard.press('Enter')
    assert page.evaluate("JSON.parse(localStorage.getItem('spook-pals'))[1].love") == before + 1
    assert page.evaluate("document.getElementById('pname').labels[0].textContent").startswith('Name')
    # Names: what a screen reader hears has to include what's on the button.
    assert not page.evaluate("""[...document.querySelectorAll('button[aria-label]')].filter(b=>b.innerText.trim()&&!b.ariaLabel.toLowerCase().includes(b.innerText.trim().toLowerCase().split('\\n')[0])).map(b=>b.id||b.ariaLabel)""")
    # Pages: links work, nothing left blank, and erasing really erases.
    unfinished = []
    for f in ['help.html', 'privacy.html', 'terms.html', 'licenses.html']:
        page.goto(url+f)
        assert page.locator('main').is_visible(), f
        if '{{' in page.inner_text('main'):
            unfinished.append(f)
    page.goto(url+'privacy.html')
    assert page.evaluate("Object.keys(localStorage).some(k=>k.startsWith('spook-'))")
    page.focus('#ask')
    page.keyboard.press('Enter')
    assert active() == 'no', 'Erasing starts on the safe answer'
    page.focus('#yes')
    page.keyboard.press('Enter')
    page.wait_for_function("document.getElementById('wiped').textContent.startsWith('Done')")
    assert not page.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('spook-'))")
    page.goto(url)
    page.wait_for_function("!!window.__spook && !document.getElementById('boot')")
    assert page.evaluate('__spook.s.won') == 0
    assert not errors, errors
    # A browser with no 3D gets told so.
    flat = browser.new_page()
    flat.add_init_script("HTMLCanvasElement.prototype.getContext=(g=>function(t,...a){return /webgl/.test(t)?null:g.call(this,t,...a)})(HTMLCanvasElement.prototype.getContext)")
    flat.goto(url)
    flat.wait_for_function("document.getElementById('pitch').textContent.includes('3D')")
    assert not flat.is_visible('#goThumb')
    print('Keyboard, labels, page navigation, single-tab erase and no-3D fallback passed')
    assert not unfinished, f'Unfilled publisher or email in {unfinished}'
    browser.close()
server.shutdown()
