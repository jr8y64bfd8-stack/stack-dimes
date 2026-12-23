"""Plays the whole trail with real buttons: a new player, five days, five nights, the ending and the day after.
Rounds and nights are finished by pretend thumbs. Reloads, a lost night, old saves, two tabs and Reduce Motion included.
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
    def sideways(page, *ids):
        # Turned on its side, everything still fits and can be tapped.
        page.set_viewport_size({'width': 844, 'height': 390})
        page.wait_for_timeout(250)
        for q in ids:
            box = page.locator(q).bounding_box()
            assert box and box['y'] >= 0 and box['y']+box['height'] <= 390, (q, box)
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_timeout(250)
    phase = lambda: page.evaluate('__spook.s.phase')
    trail = lambda: page.evaluate('[__spook.journey.nights,__spook.journey.step]')
    phone = dict(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    page = visit(browser.new_context(**phone))
    # A new player hears what it's for once, before the first round.
    assert page.is_hidden('#explore') and page.is_hidden('#dayTrack') and page.inner_text('#goThumb') == 'Play'
    page.click('#goThumb')
    assert 'Save the woods' in page.inner_text('#goal')
    page.click('#goalGo')
    worlds, champion, seen, guards = [page.evaluate('__spook.world')], 0, [], []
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
        # Whoever is best for tonight's beast steps forward, knack included. The number under each face is tonight's.
        assert page.evaluate("(()=>{const n=[...document.querySelectorAll('[data-friend] small')].map(e=>+e.textContent);return n[__spook.night.coat]===Math.max(...n)&&n.every((v,i)=>v>=__spook.night.team[i].strength)})()")
        assert page.locator('[data-knack=true]').get_attribute('data-friend') == str(day-1)
        guards.append(champion)
        if day == 2:
            # Losing teaches it something, and the next try is a little easier.
            page.click('#nStart')
            had = page.evaluate('__spook.night.strength')
            page.evaluate('guard(false)')
            assert page.is_visible('#huntCard') and page.inner_text('#huntAgain') == 'Try again'
            # Nothing left over from the fight sits on the buttons.
            assert not page.evaluate("document.getElementById('toast').classList.contains('on')")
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
            # The last win, then a sunrise that says something new. Everybody walks in and gets a share.
            assert page.inner_text('#huntHead') == 'The last one is gone.'
            card = page.evaluate('Object.fromEntries(Object.entries(localStorage))')
            shares = page.evaluate('__spook.night.team.map(t=>t.strength)')
            page.click('#huntAgain')
            page.wait_for_timeout(650)
            assert phase() == 'saved' and page.is_visible('#saved') and page.evaluate('__spook.friends.length') == 5
            page.evaluate('run(60)')
            assert page.evaluate("document.getElementById('saved').inert") and 1 <= page.locator('#sFriends .on').count() < 5 and page.evaluate('__spook.light') > .5
            snap(page, 'sunrise')
            page.evaluate('run(220)')
            assert not page.evaluate("document.getElementById('saved').inert") and page.locator('#sFriends .on').count() == 5 and page.evaluate('__spook.light') == 0
            assert page.inner_text('#saved h2') == 'You saved the woods' and 'Dawn' in page.inner_text('#sNews')
            assert [int(t.split()[0]) for t in page.locator('#sFriends small').all_inner_texts()] == [shares[int(i)] for i in page.evaluate("[...document.querySelectorAll('#sFriends li')].map(l=>l.dataset.i)")]
            page.wait_for_timeout(700)
            snap(page, 'saved')
            sideways(page, '#saved h2', '#sGo', '#sHome')
            page.click('#sGo')
        worlds.append(page.evaluate('__spook.world'))
    assert worlds == ['Dusk', 'Snow', 'Autumn', 'Mushroom', 'Moonlight', 'Dawn'], worlds
    assert len(set(seen)) == 5, seen
    team = page.evaluate('__spook.night.team.map((t,i)=>[t.strength,__spook.night.growth(i).label])')
    print('Six days, five nights:', team, 'keepsakes:', seen)
    # Everybody grows, and going along with who steps forward uses more than one of them.
    assert min(t[0] for t in team) >= 28 and len(set(guards)) >= 3, (team, guards)
    print('Stood guard:', guards)
    sideways(page, '#nWhen', '#nFriends', '#nBoard', '#nStart', '#nBack')
    page.click('#nBack')
    page.click('#goTrail')
    sideways(page, '#tSay', '#tList li:first-child', '#tList li:last-child', '#tHow')
    assert page.locator('#tList .done button').count() == 5 and page.inner_text('#tSay').startswith('5 of 25')
    snap(page, 'map')
    page.click('#tHow')
    page.click('#goalGo')
    assert page.is_visible('#trail')
    page.keyboard.press('Escape')
    assert page.is_hidden('#trail')
    # Closing the game on the last win card doesn't cost you the sunrise.
    late = visit(browser.new_context(**phone), **card)
    assert late.inner_text('#goThumb') == 'Watch the sun come up' and late.inner_text('#note') == 'The last one is gone.'
    late.click('#goThumb')
    late.wait_for_timeout(650)
    assert late.evaluate('__spook.s.phase') == 'saved'
    late.evaluate('run(280)')
    late.wait_for_timeout(700)
    assert late.evaluate('__spook.night.team.map(t=>t.strength)') == shares
    late.click('#sGo')
    assert late.evaluate('[__spook.world,__spook.journey.day,__spook.s.phase]') == ['Dawn', 6, 'settle']
    reload(late)
    assert late.inner_text('#goThumb') == 'Day 6, round 1'
    late.context.close()
    # The World button is still yours, and the title plays what you pick.
    page.click('#world')
    assert page.evaluate('__spook.world') == 'Dusk' and abs(page.evaluate('__spook.light')-.49) < .001
    # The board. A friend that hasn't met this beast gets paid for its first win, once, and the fifth one turns the keepsake gold.
    def stand(friend, night):
        page.click('#goTrail')
        page.click(f'#tList [data-night="{night}"]')
        page.evaluate("i=>document.querySelector(`[data-friend='${i}']`).click()", friend)
        page.click('#nStart')
        for tries in range(6):
            page.evaluate('guard()')
            if page.evaluate('__spook.hunt.m.state') == 'won': break
            page.click('#huntAgain')
        got = [page.inner_text(q) for q in ('#huntHead', '#huntGain', '#prize')]
        page.click('#huntHome')
        page.click('#nBack')
        return got
    page.evaluate('__spook.night.team.forEach((t,i)=>{t.strength+=40;t.beat=i<3?t.beat|1:t.beat&~1});__spook.night.save()')
    warn = 'Object.values(__spook.journey.round(30,20)).length&&__spook.journey.round(30,20).warn'
    usual = page.evaluate(warn)
    head, gain, prize = stand(3, 1)
    assert '+4 strength' in gain and '4 of 5 friends' in prize and 'One more' in prize, (head, gain, prize)
    head, gain, prize = stand(3, 1)
    assert '+1 strength' in gain, gain
    head, gain, prize = stand(4, 1)
    assert head == 'The antler turned gold.' and 'Golden antler' in prize, (head, gain, prize)
    assert page.evaluate(warn) > usual
    page.click('#goTrail')
    assert page.locator('#tList .pic.gold').count() == 1
    snap(page, 'map-gold')
    page.keyboard.press('Escape')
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
    assert '12 rounds and 2 nights' in old.inner_text('#goalMoved') and 'day 3' in old.inner_text('#goalMoved')
    snap(old, 'moved-in')
    old.click('#goalGo')
    assert 'Day 3, round 3' in old.inner_text('#nlab')
    # The name they gave their friend is still on the screen, not just in the save.
    old.evaluate('__spook.title()')
    old.click('#goWoods')
    assert old.inner_text('[data-pal="0"]') == 'Visit Rex'
    old.evaluate('__spook.pick(0)')
    assert old.input_value('#pname') == 'Rex'
    # Twelve rounds and no nights: the seven that don't fit in day 1 count later, and it says so.
    early = visit(browser.new_context(**phone), spook_won='5', spook_level='12')
    assert early.evaluate('[__spook.journey.nights,__spook.journey.step,__spook.journey.bank].join()') == '0,5,7'
    early.evaluate("__spook.journey.tell();__spook.journey.win(__spook.journey.mark());__spook.newDay()")
    early.wait_for_timeout(450)
    assert 'Day 2, round 5' in early.inner_text('#nlab') and '4 rounds you won before count today' in early.inner_text('#splash')
    snap(early, 'saved-rounds')

    # Two tabs. Both start the same thing and both finish it. It counts once, whoever is late.
    where = lambda p: p.evaluate("(({nights,step,tries})=>[nights,step,tries])(JSON.parse(localStorage.getItem('spook-journey')))")
    strengths = lambda p: p.evaluate("(JSON.parse(localStorage.getItem('spook-trail-v3'))||[]).map(t=>t.strength)")

    def tabs(**save):
        for c in browser.contexts: c.close()
        pair = browser.new_context(**phone)
        return visit(pair, **save), visit(pair)
    due = dict(spook_won='5', spook_level='5', spook_journey={'nights': 0, 'step': 5, 'told': True, 'arrived': 1, 'tries': 0},
               spook_trail_v3=[{'strength': 9}, {'strength': 4}, {'strength': 4}, {'strength': 4}, {'strength': 4}])

    def to_night(p):
        p.click('#goThumb')
        p.evaluate('run(100)')
        p.click('#nStart')
        assert p.evaluate('__spook.s.phase') == 'hunt'

    def hold(p):
        for _ in range(8):
            p.evaluate('guard()')
            if p.evaluate('__spook.hunt.m.state') == 'won': return
            p.click('#huntAgain')
        raise AssertionError('The pretend thumb never won')
    # The slow tab loses a night that was already won.
    a, b = tabs(**due)
    to_night(a), to_night(b)
    hold(a)
    assert where(a) == [1, 0, 0]
    before = strengths(a)
    b.evaluate('guard(false)')
    assert b.is_visible('#huntCard') and where(b) == [1, 0, 0], where(b)
    assert strengths(b) == before and b.inner_text('#huntGain') == '', 'A late loss pays nothing'
    # The slow tab wins it a second time: practice, not night 2.
    a, b = tabs(**due)
    to_night(a), to_night(b)
    hold(a)
    before = strengths(a)
    hold(b)
    assert where(b) == [1, 0, 0], where(b)
    assert sum(strengths(b))-sum(before) == 1 and b.is_hidden('#prize') and 'another tab' in b.inner_text('#huntText')
    snap(b, 'late-night')
    b.click('#huntHome')
    assert b.inner_text('#goThumb') == 'Day 2, round 1'
    # The same first round in both tabs: one friend, one step, and a visit-sized meal the second time.
    a, b = tabs(spook_journey={'nights': 0, 'step': 0, 'told': True, 'arrived': 1})
    a.click('#goThumb'), b.click('#goThumb')
    assert a.evaluate('win()') == 'won' and where(a)[:2] == [0, 1]
    before = strengths(a)
    assert b.evaluate('win()') == 'won' and where(b)[:2] == [0, 1], where(b)
    assert strengths(b)[0]-before[0] == 2 and b.inner_text('#gPlus') == '+2' and b.evaluate("localStorage.getItem('spook-won')") == '1' and 'another tab' in b.inner_text('#otext')
    snap(b, 'late-round')
    # A tab sitting on the title keeps up by itself, and starting there continues from the newest place.
    b.click('#home')
    a.click('#again')
    assert a.evaluate('win()') == 'won' and where(a)[:2] == [0, 2]
    b.wait_for_function("document.getElementById('goThumb').innerText==='Day 1, round 3'")
    assert b.evaluate('__spook.s.won') == 2
    print('Two tabs passed')
    # Reduce Motion: the same trail without the long sunset.
    calm = visit(browser.new_context(**phone, reduced_motion='reduce'), spook_won='5', spook_level='5', spook_journey={'nights': 0, 'step': 5, 'told': True})
    calm.click('#goThumb')
    calm.evaluate('run(40)')
    assert calm.evaluate('__spook.s.phase') == 'camp'
    assert not errors, errors
    print('Whole trail passed')
    browser.close()
server.shutdown()
