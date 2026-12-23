"""Plays the whole trail with real buttons: a new player, five days, five nights, the ending and the day after.
Rounds and nights are finished by pretend thumbs. Reloads, a lost night, old saves and Reduce Motion included.
Run with Python Playwright and Chromium or Chrome. Set SPOOK_CAPTURE_DIR to keep pictures."""
import json, os, shutil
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
HELP = """() => {
  const s=__spook,run=n=>{for(let i=0;i<n;i++)s.tick(1/30)};
  window.run=run;
  /* finish the round on screen the way the game does: the last hop, the climb, then a meal */
  window.win=(favorite=true)=>{
    s.touch.touched=s.touch.down=true;run(60);
    if(s.s.phase!=='play')throw Error('Round never started: '+s.s.phase);
    s.round.nerve=0;s.round.at=s.round.stops;s.round.mood='hop';s.round.left=.01;s.touch.down=false;
    for(let i=0;i<120&&s.s.phase!=='feed';i++){s.round.nerve=0;s.tick(1/30)}
    window.label=document.getElementById('nlab').textContent;
    run(45);
    for(const t of [...s.feast.tray].sort((a,b)=>(favorite?1:-1)*(Number(b.f===s.fav(s.round.coat))-Number(a.f===s.fav(s.round.coat))))){if(s.feast.meal.full)break;s.feast.give(t);run(42)}
    run(70);return s.s.phase};
  window.lose=()=>{s.touch.touched=s.touch.down=true;run(60);s.round.events.push('gone');s.tick(1/30);s.touch.down=false};
  window.guard=(good=true)=>{const x=innerWidth/2,y=innerHeight*.66;let a=0;
    for(let k=0;k<9000;k++){const m=s.hunt.m;if(!m||m.told||m.over&&m.state==='lost'&&document.getElementById('huntCard').hidden===false)break;
      if(!m.over){if(!s.touch.down)s.press(x,y);
        if(!good||['brush','stalk','leave','quiet','tease','snap'].includes(m.state)&&m.fear>.1)a+=good?.12:.6;
        s.drag(x+Math.sin(a)*24,y);if(good&&m.state==='lunge')s.lift()}
      s.tick(1/30)}
    return document.getElementById('huntHead').textContent};
}"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'), args=['--enable-unsafe-swiftshader'])
    errors = []

    def visit(context, **save):
        page = context.new_page()
        page.set_default_timeout(90000)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script("if(!sessionStorage.seeded){sessionStorage.seeded=1;const s=%s;localStorage.setItem('spook-intro-seen','1');for(const k in s)localStorage.setItem(k,s[k])}" % json.dumps({k.replace('_', '-'): v if isinstance(v, str) else json.dumps(v) for k, v in save.items()}))
        page.goto(url)
        ready(page)
        return page

    def ready(page):
        page.wait_for_function("!!window.__spook && !document.getElementById('boot')")
        page.evaluate('__spook.hold(true)')
        page.evaluate(HELP)

    def reload(page):
        page.reload()
        ready(page)

    def snap(page, name):
        page.evaluate('__spook.tick(.001);__spook.draw()')
        if folder := os.getenv('SPOOK_CAPTURE_DIR'):
            page.wait_for_timeout(450)
            page.screenshot(path=Path(folder)/(name+'.png'))
    phase = lambda: page.evaluate('__spook.s.phase')
    trail = lambda: page.evaluate('[__spook.journey.nights,__spook.journey.step]')
    phone = dict(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    page = visit(browser.new_context(**phone))
    # A new player hears what it's for once, before the first round.
    assert page.is_hidden('#explore') and page.is_hidden('#dayTrack') and page.inner_text('#goThumb') == 'Play'
    page.click('#goThumb')
    assert 'Save the woods' in page.inner_text('#goal')
    page.click('#goalGo')
    worlds, champion, seen = [page.evaluate('__spook.world')], 0, []
    for day in range(1, 7):
        friends, darkness = [], []
        for r in range(1, 6):
            assert trail() == [day-1, r-1] and phase() == 'settle', (day, r, trail(), phase())
            assert f'Day {day}, round {r}' in page.inner_text('#nlab')
            friends.append(page.evaluate('__spook.round.coat'))
            if day == 2 and r == 2:
                # A miss costs nothing but time, and the same animal comes back.
                page.evaluate('lose()')
                page.wait_for_timeout(1100)
                assert page.is_visible('#over') and page.is_hidden('#gain') and trail() == [1, 1]
                page.click('#again')
                assert page.evaluate('__spook.round.coat') == friends[-1]
            before = page.evaluate('__spook.night.team[__spook.round.coat].strength')
            assert page.evaluate('win()') == 'won'
            assert page.evaluate('label') == f'Round {r} won'
            gained = page.evaluate('__spook.night.team[__spook.round.coat].strength')-before
            assert gained in ((5, 6) if day == 6 else (4, 5)) and page.inner_text('#gPlus') == f'+{gained}', (day, r, gained)
            assert trail() == [day-1, r]
            page.evaluate('run(90)')
            darkness.append(page.evaluate('__spook.light'))
            if day == 1:
                assert page.evaluate('__spook.s.won') == r and 'moved in' in page.inner_text('#ohead')
            if (day, r) in ((1, 3), (3, 1)):
                # Closing the game in the middle of a day changes nothing.
                reload(page)
                assert trail() == [day-1, r] and page.inner_text('#goThumb') == f'Day {day}, round {r+1}'
                assert page.evaluate('__spook.world') == worlds[-1]
                page.click('#goThumb')
            elif r < 5:
                page.click('#again')
        assert sorted(friends) == [0, 1, 2, 3, 4], friends
        assert darkness == sorted(darkness) and darkness[0] < .15 and darkness[-1] > .45, darkness
        if day == 1:
            snap(page, 'dusk-card')
        # Night comes by itself. It can't be walked past.
        assert page.inner_text('#again') == 'Face the night'
        if day == 4:
            reload(page)
            assert page.inner_text('#goThumb') == 'Night 4: The Lurker'
            page.click('#goThumb')
        else:
            page.click('#again')
        assert phase() == 'dusk'
        page.evaluate('run(100)')
        assert phase() == 'camp' and f'Night {day}' in page.inner_text('#nWhen')
        assert page.locator('[data-friend]').count() == 5
        if day == 1:
            snap(page, 'camp')
        if day == 6:
            break
        champion = page.evaluate('__spook.night.coat')
        assert page.evaluate('Math.max(...__spook.night.team.map(t=>t.strength))===__spook.night.team[__spook.night.coat].strength'), 'The strongest steps forward'
        if day == 2:
            # Losing teaches it something, and the next try is a little easier.
            page.click('#nStart')
            had = page.evaluate('__spook.night.strength')
            page.evaluate('guard(false)')
            assert page.is_visible('#huntCard') and page.inner_text('#huntAgain') == 'Try again'
            assert page.evaluate('__spook.night.strength') == had+1 and '+1 strength' in page.inner_text('#huntGain')
            assert trail() == [1, 5] and page.evaluate('__spook.journey.hunt(2).mercy') > .1
            page.click('#huntAgain')
        else:
            page.click('#nStart')
        assert phase() == 'hunt'
        for tries in range(6):
            page.evaluate('guard()')
            if trail()[0] == day:
                break
            page.click('#huntAgain')
        assert trail() == [day, 0], f'Night {day} never won'
        seen.append(page.inner_text('#prize b'))
        snap(page, f'morning-{day}')
        if day == 3:
            # Closing on the win card still wakes up in the next forest.
            reload(page)
            assert page.inner_text('#goThumb') == 'Day 4, round 1'
            page.click('#goThumb')
        elif day < 5:
            assert page.inner_text('#huntAgain') == f'Day {day+1}'
            page.click('#huntAgain')
            page.wait_for_timeout(450)
        else:
            assert page.inner_text('#huntHead') == 'You saved the woods.'
            page.click('#huntAgain')
            page.wait_for_timeout(450)
            assert phase() == 'saved' and page.is_visible('#saved') and page.evaluate('__spook.friends.length') == 5
            page.evaluate('run(120)')
            snap(page, 'saved')
            page.click('#sGo')
        worlds.append(page.evaluate('__spook.world'))
    assert worlds == ['Dusk', 'Snow', 'Autumn', 'Mushroom', 'Moonlight', 'Dusk'], worlds
    assert len(set(seen)) == 5, seen
    team = page.evaluate('__spook.night.team.map((t,i)=>[t.strength,__spook.night.growth(i).label])')
    print('Six days, five nights:', team, 'keepsakes:', seen)
    # Five nights as guard has to show.
    assert team[champion][0] >= 40 and team[champion][1] in ('Guardian', 'Legendary') and min(t[0] for t in team) >= 20
    page.click('#nBack')
    page.click('#goTrail')
    assert page.locator('#tList .done button').count() == 5
    snap(page, 'map')
    page.click('#tHow')
    page.click('#goalGo')
    assert page.is_visible('#trail')
    page.keyboard.press('Escape')
    assert page.is_hidden('#trail')
    # The World button is still yours, and the title plays what you pick.
    page.click('#world')
    assert page.evaluate('__spook.world') == 'Snow' and abs(page.evaluate('__spook.light')-.49) < .001
    # A save from before the trail: nobody loses a friend, a look or the night they had reached.
    old = visit(browser.new_context(**phone), spook_won='5', spook_level='12', spook_world='2',
                spook_trail_v2=[{'food': 12, 'wins': 2, 'legacy': 0}, {'food': 3, 'wins': 1}, {'food': 0}, {'food': 20, 'wins': 0}, {'food': 5}],
                spook_pals=[{'name': 'Rex', 'love': 50}, {}, {}, {}, {}])
    assert old.evaluate('[__spook.journey.nights,__spook.journey.step,__spook.world,__spook.s.won].join()') == '2,2,Autumn,5'
    assert old.evaluate('__spook.night.team.map(t=>t.strength).join()') == '24,6,0,40,10'
    assert old.evaluate('__spook.night.growth(0).stage') == 3
    assert old.evaluate("localStorage.getItem('spook-trail-v2')").startswith('[{"food": 12')
    old.click('#goThumb')
    assert old.is_visible('#goal'), 'Old players get told what is new, once'
    old.click('#goalGo')
    assert 'Day 3, round 3' in old.inner_text('#nlab')
    # Reduce Motion: the same trail without the long sunset.
    calm = visit(browser.new_context(**phone, reduced_motion='reduce'), spook_won='5', spook_level='5', spook_journey={'nights': 0, 'step': 5, 'told': True})
    calm.click('#goThumb')
    calm.evaluate('run(40)')
    assert calm.evaluate('__spook.s.phase') == 'camp'
    assert not errors, errors
    print('Whole trail passed')
    browser.close()
server.shutdown()
