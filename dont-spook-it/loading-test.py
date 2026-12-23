"""The loading screen: slow, broken, no 3D, Reduce Motion, skipping it, and coming back.
Needs Python Playwright and Chromium or Chrome. SPOOK_CAPTURE_DIR saves pictures."""
import os
import shutil
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Event, Thread
from playwright.sync_api import sync_playwright

here = Path(__file__).parent.resolve()


class Server(SimpleHTTPRequestHandler):
    slow, broken = {}, None
    release_modules = Event()

    def log_message(self, *a): pass

    def do_GET(self):
        for part, seconds in Server.slow.items():
            if part in self.path:
                if seconds is None: Server.release_modules.wait(90)
                else: Event().wait(seconds)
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
        if not broken:
            page.on('console',lambda m:page.errors.append(m.text[:300]) if m.type=='error' else None)
        if script: page.add_init_script(script)
        page.goto(url, wait_until='commit')
        return page

    def snap(page, name):
        if shots: page.screenshot(path=str(Path(shots)/f'{name}.png'))
    progress = "+document.getElementById('bootBar').ariaValueNow"
    # Run the actual loader with a controlled game-ready signal. No dependency
    # on the test machine being able to build a WebGL forest in five seconds.
    seen = "localStorage.setItem('spook-intro-seen','1');"
    source = (here/'index.html').read_text()
    shell = source[:source.index('<main inert>')] + """
      <main inert><button id="play" style="position:fixed;inset:0"
        onclick="window.started=true">Play</button></main>
      """
    def loader(script='', width=390, **options):
        for old in browser.contexts: old.close()
        page = browser.new_page(viewport={'width': width,'height':844 if width==390 else 568},
                                has_touch=True, **options)
        page.errors = []
        page.on('pageerror', lambda e: page.errors.append(str(e)))
        page.route(url, lambda r:r.fulfill(content_type='text/html',body=shell))
        if script: page.add_init_script(script)
        page.goto(url,wait_until='domcontentloaded')
        filming(page)
        return page
    # The clip is fetched before it starts, so give a pretend one a moment to turn up
    filming = lambda page: page.wait_for_function("window.movie || !window.memo || !document.querySelector('video')")

    # Use controlled media events for races, including a late play.
    fake = """
      window.memo=k=>localStorage.getItem('spook-intro-'+k);
      Object.defineProperty(HTMLMediaElement.prototype,'src',{set(v){window.movie=this}});
      /* The picture moves in real time once it's rolling, and can freeze the way it does on a slow connection */
      window.roll=(m,from=0)=>{m.stuck=null;m.since=performance.now()-from*1000};
      window.freeze=m=>{m.stuck=m.currentTime};
      Object.defineProperty(HTMLMediaElement.prototype,'currentTime',{set(v){if(this.since)roll(this,v)},
        get(){return this.stuck??(this.since?Math.min(5,(performance.now()-this.since)/1000):0)}});
      Object.defineProperty(HTMLMediaElement.prototype,'paused',{get(){return !this.since}});
      HTMLMediaElement.prototype.play=function(){
        if(!this.since)roll(this);this.dispatchEvent(new Event('playing'));return Promise.resolve()
      };
    """
    def ready(page):
        page.evaluate('boot.done()')
        page.wait_for_function(GONE)
        assert page.is_visible('#play') and not page.errors, page.errors

    # Skip both sides of readiness, including a tap right over Play.
    page = loader(fake,width=320)
    assert page.evaluate("movie.muted&&movie.playsInline&&!movie.controls")
    page.evaluate('boot.to(.82)')
    page.touchscreen.tap(160,465)
    assert page.is_visible('#bootBar') and page.evaluate(progress)==82
    assert page.evaluate("document.querySelector('main').inert && !window.started")
    ready(page)
    assert page.evaluate("localStorage.getItem('spook-intro-seen')==='1'")
    page.goto(url,wait_until='domcontentloaded')
    assert page.evaluate("!window.movie && !document.querySelector('video')")
    ready(page)

    page = loader(fake)
    page.evaluate('boot.done()')
    assert page.evaluate("document.querySelector('main').inert")
    page.wait_for_selector('#bootSkip span')
    assert page.inner_text('#bootSkip')=='Tap to skip'
    page.touchscreen.tap(195,700)
    page.wait_for_function(GONE)
    assert page.evaluate("!window.started && !document.querySelector('main').inert")

    page = loader(fake)
    page.evaluate("movie.dispatchEvent(new Event('ended'))")
    assert page.is_visible('#bootBar') and not page.locator('video').count()
    ready(page)
    # Even a decoder that never signals ended cannot keep a ready game covered.
    page = loader(fake)
    page.evaluate('boot.done()')
    page.wait_for_function(GONE,timeout=10000)
    assert page.evaluate("!document.querySelector('main').inert && !window.started")
    # Error messages and retry must take precedence even during a movie.
    page = loader(fake)
    page.evaluate("boot.fail('First error');boot.fail('Second error');boot.done()")
    assert page.is_visible('#bootRetry') and page.inner_text('#bootSay')=='First error'
    assert not page.locator('video').count()

    # Policy rejection, a missing file, or a response arriving after the deadline.
    never = fake.split("HTMLMediaElement.prototype.play=")[0]
    # It only counts as seen once it's really on screen. Anything else leaves it for next time.
    late = never+'HTMLMediaElement.prototype.play=()=>new Promise(()=>{});'
    page = loader(late)
    page.touchscreen.tap(195,300)
    assert page.evaluate("!!document.querySelector('video') && memo('seen')===null && memo('tries')==='1'"), 'Tapping the sunrise is not a skip'
    # The game is ready first. It waits, the movie starts late, and it still gets its full five seconds.
    page.evaluate('boot.done()')
    page.wait_for_timeout(900)
    assert page.evaluate("!!document.getElementById('boot') && document.querySelector('main').inert"), 'A fast game may not cancel the movie'
    page.evaluate("roll(movie);movie.dispatchEvent(new Event('playing'))")
    assert page.evaluate("document.getElementById('boot').classList.contains('playing')")
    page.wait_for_timeout(4500)
    assert page.evaluate("document.getElementById('boot').classList.contains('playing')"), 'All five seconds, however late it started'
    page.wait_for_function(GONE)
    assert page.evaluate("memo('seen')==='1' && memo('tries')===null && !window.started"), page.errors
    # Ready first and the movie never comes: a short wait, then the title. Next visit tries again, three times at most.
    page = loader(late)
    for attempt in (1, 2, 3):
        page.evaluate('window.readyAt=performance.now();boot.done()')
        page.wait_for_function(GONE)
        waited = page.evaluate('performance.now()-readyAt')
        assert 2000 < waited < 4200 and page.evaluate(f"memo('seen')===null && memo('tries')==='{attempt}'"), (attempt, waited)
        page.goto(url,wait_until='domcontentloaded')
        filming(page)
    assert page.evaluate("!window.movie && !document.querySelector('video')"), 'Three tries is enough'
    ready(page)
    # Ready first, no patience: a tap goes straight in, and the movie is still there next time.
    page = loader(late)
    page.evaluate('boot.done()')
    page.touchscreen.tap(195,300)
    page.wait_for_function(GONE,timeout=1500)
    assert page.evaluate("memo('seen')===null && !window.started")
    # A decoder that got going while the page was busy: it notices, and starts over from the first frame.
    page = loader(never+'''HTMLMediaElement.prototype.play=function(){let t=2.2;Object.defineProperty(this,'paused',{get:()=>false});Object.defineProperty(this,'readyState',{get:()=>4});
        Object.defineProperty(this,'currentTime',{get:()=>t,set:v=>{t=v;window.rewound=v}});return new Promise(()=>{})};''')
    page.evaluate('boot.done()')
    page.wait_for_selector('#boot.playing')
    assert page.evaluate('rewound')==0
    # A slow connection: the picture stops halfway until the rest arrives. Nothing gets cut off.
    page = loader(fake)
    page.evaluate('boot.done()')
    page.wait_for_timeout(1800)
    page.evaluate('freeze(movie)')
    page.wait_for_timeout(1900)
    assert page.evaluate("document.getElementById('boot').classList.contains('playing')"), 'A pause is not the end'
    page.evaluate('roll(movie,movie.currentTime)')
    page.wait_for_timeout(2500)
    assert page.evaluate("document.getElementById('boot').classList.contains('playing') && movie.currentTime<5"), 'It still gets all five seconds'
    page.wait_for_function(GONE)
    assert page.evaluate("memo('seen')==='1' && !window.started")
    # It freezes on the first picture and never moves again. Nobody stares at that for long, and it isn't the same as seen.
    page = loader(fake)
    page.evaluate('freeze(movie);boot.done()')
    page.wait_for_function(GONE,timeout=5000)
    assert page.evaluate("memo('seen')===null && !document.querySelector('main').inert && !window.started")
    # Low Power Mode won't start a movie without a tap, so there's a button for it. A tap on it plays the whole thing.
    low = never+'''addEventListener('pointerdown',()=>window.tapped=true,true);HTMLMediaElement.prototype.play=function(){
        if(!window.tapped)return Promise.reject(new DOMException('no tap','NotAllowedError'));
        if(!this.since)roll(this);this.dispatchEvent(new Event('playing'));return Promise.resolve()};'''
    for width in (320, 390):
        page = loader(low,width=width)
        page.wait_for_selector('#bootPlay')
        assert page.inner_text('#bootPlay')=='Play the intro' and page.is_visible('#bootBar') and page.evaluate("memo('seen')===null")
        if folder := os.getenv('SPOOK_CAPTURE_DIR'): page.screenshot(path=Path(folder)/f'low-power-{width}.png')
        page.evaluate('boot.done()')
        assert page.inner_text('#bootSay')=='Or tap anywhere to start.'
        page.wait_for_timeout(3200)
        assert page.evaluate("!!document.getElementById('boot') && document.querySelector('main').inert"), 'Waits longer when it needs a tap'
        page.tap('#bootPlay')
        page.wait_for_selector('#boot.playing')
        assert not page.locator('#bootPlay').count()
        page.wait_for_timeout(4300)
        assert page.evaluate("document.getElementById('boot').classList.contains('playing')")
        page.wait_for_function(GONE)
        assert page.evaluate("memo('seen')==='1' && !window.started")
    # A tap anywhere else goes straight in, and no tap at all doesn't leave anybody stuck.
    page = loader(low)
    page.wait_for_selector('#bootPlay')
    page.evaluate('boot.done()')
    page.touchscreen.tap(195,200)
    page.wait_for_function(GONE,timeout=1500)
    assert page.evaluate("memo('seen')===null && !window.started")
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_selector('#bootPlay')
    page.evaluate('boot.done()')
    page.wait_for_function(GONE,timeout=11000)
    assert not page.errors, page.errors
    # Asking for it plays it, whatever has been seen or won. The address is clean again afterwards.
    page = loader("localStorage.setItem('spook-intro-seen','1');localStorage.setItem('spook-won','5');"+fake)
    assert page.evaluate('!window.movie')
    page.route('**/?intro=1', lambda r:r.fulfill(content_type='text/html',body=shell))
    page.goto(url+'?intro=1',wait_until='domcontentloaded')
    filming(page)
    assert page.evaluate("!!window.movie && !location.search && document.getElementById('boot').classList.contains('playing')")
    ready(page)
    # Watching it again from inside the game.
    page.evaluate("window.movie=null;boot.replay(ok=>window.replayed=ok)")
    filming(page)
    assert page.evaluate("!!movie && document.querySelector('main').inert")
    page.touchscreen.tap(195,400)
    page.wait_for_function("window.replayed===true && !document.getElementById('boot')")
    assert page.evaluate("!document.querySelector('main').inert && !window.started")
    for mode in ('odd','missing','slow'):
        if mode=='missing':
            Server.broken='intro.mp4'
            page=loader()
            page.wait_for_function("!document.querySelector('video')")
            Server.broken=None
        else:
            response="Promise.reject(new DOMException('no','AbortError'))" if mode=='odd' else "new Promise(()=>{})"
            page=loader(never+'HTMLMediaElement.prototype.play=()=>'+response)
            page.wait_for_function("!document.querySelector('video')",timeout=9000)
            page.evaluate("movie.dispatchEvent(new Event('playing'))")
        assert page.is_visible('#bootBar') and page.is_hidden('#bootRetry'), mode
        assert page.evaluate("localStorage.getItem('spook-intro-seen')===null"), mode+' is not the same as seen'
        ready(page)
    # Reduce Motion, somebody who saw it, and somebody who already has a friend never get it unasked.
    for script,options in [(fake,{'reduced_motion':'reduce'}),(seen+fake,{}),
                           ("localStorage.setItem('spook-won','1');"+fake,{}),("localStorage.setItem('spook-level','12');"+fake,{})]:
        page=loader(script,**options)
        assert page.evaluate("!window.movie && !document.querySelector('video')")
        ready(page)
    # Having looked at the title once is not progress. The forest it saved used to use up the only chance.
    page = loader("localStorage.setItem('spook-world','0');"+fake)
    assert page.evaluate("!!window.movie")
    ready(page)
    print('Clip skips, completion, fallback, retry, repeat visits and Reduce Motion passed',flush=True)

    # Actual H.264 decoding, independently of the simulated media events above.
    # Keep the real game modules queued while the movie finishes.
    assert (here/'art/intro.mp4').stat().st_size < 2_500_000
    page = visit(slow={'three.core':None, 'three.module':None},script="""
      window.framesSeen=[];
      addEventListener('playing',e=>{
        const v=e.target;
        if(v.id==='bootFilm')framesSeen.push([v.duration,v.videoWidth,v.videoHeight]);
      },true);
      addEventListener('timeupdate',e=>{
        if(e.target.id==='bootFilm')window.movieTime=Math.max(window.movieTime||0,e.target.currentTime);
      },true);
    """)
    page.wait_for_function("window.framesSeen.length || localStorage.getItem('spook-intro-seen') && !document.querySelector('video')")
    assert page.evaluate('framesSeen[0]') == [5,720,720], 'The real movie did not start'
    page.wait_for_selector('#boot.playing #bootSkip span')
    page.wait_for_function("typeof openingMixer!=='undefined' && !!openingMixer")
    assert page.evaluate('''()=>{
      window.firstScore=openingMixer.music;
      return firstScore.track.name==='First Light' && firstScore.at>0
    }''')
    snap(page,'clip')
    page.wait_for_function("!document.querySelector('video')")
    assert page.evaluate("movieTime>3 && document.querySelector('main').inert"), page.errors
    assert page.is_visible('#bootBar') and page.evaluate(progress)<100
    print('Decoded the five-second clip and returned to progress during a slow load')

    # Slow: it shows right away, moves with real files, and nothing behind it can be pressed.
    page.wait_for_selector('#bootBar')
    first = page.evaluate(progress)
    assert first < 30 and page.evaluate("document.querySelector('main').inert")
    snap(page, 'loading')
    height = "document.getElementById('bootSun').getBoundingClientRect().top"
    low = page.evaluate(height)
    Server.release_modules.set()
    page.wait_for_function(f'{progress}>{first+15}')
    page.wait_for_function(f'{height}<{low-20}')  # the sun really climbs
    page.wait_for_function('!!window.__spook')
    assert not page.evaluate("document.querySelector('main').inert")
    page.wait_for_function(GONE)
    assert page.is_visible('#goThumb') and not page.errors, page.errors
    assert page.evaluate("__spook.music===firstScore && firstScore.track.name==='First Light'")
    page.click('#goThumb')
    page.click('#goalGo')
    page.wait_for_function("__spook.music.track.name==='Dusk Woods'")
    print('Same music through intro and title, level music on Play')
    # How it works can play the movie again, over the same music, and puts you back where you were.
    page.evaluate("__spook.title();document.getElementById('world').click()")
    assert page.evaluate("__spook.music.track.name") != 'First Light'
    page.evaluate("__spook.trail.goal(()=>{window.done=true})")
    page.click('#goalFilm')
    page.wait_for_selector('#boot.playing')
    assert page.evaluate("__spook.music.track.name==='First Light' && document.querySelector('main').inert")
    page.wait_for_selector('#bootSkip span:not([hidden])')
    snap(page, 'replay')
    page.wait_for_function("!document.getElementById('boot')", timeout=9000)
    assert page.is_visible('#goal') and page.evaluate("__spook.music.track.name!=='First Light' && !document.querySelector('main').inert")
    page.click('#goalGo')
    assert page.evaluate('window.done===true') and not page.errors, page.errors
    print('Replayed the clip from How it works')
    # Fast sunrise-only visit. Measure in-page so slow host polling isn't timed.
    page = visit(script=seen + '''
      const observer=new MutationObserver(()=>{
        if(!window.__spook)return;
        window.readyAt??=performance.now();
        if(!document.getElementById('boot')){
          window.loaderMs=performance.now()-window.readyAt;
          observer.disconnect();
        }
      });
      observer.observe(document,{attributes:true,childList:true,subtree:true});
    ''')
    page.wait_for_function('window.loaderMs!==undefined')
    ms=page.evaluate('loaderMs')
    print('Loader exit in ms', ms)
    assert ms < 1500, ms
    # A tap skips the sunrise ending and doesn't press Play underneath.
    page = visit(script=seen)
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
    # The movie can cover the progress bar. Inject the failure before startup
    # can finish, regardless of browser speed or how long autoplay takes.
    Server.release_modules.clear()
    try:
        page = visit(slow={'three.module': None})
        page.wait_for_selector('#bootBar i',state='attached')
        page.evaluate("Promise.reject(new Error('late'));0")
        page.wait_for_selector('#bootRetry:not([hidden])')
        assert 'went wrong' in page.inner_text('#bootSay')
        assert page.is_hidden('#bootMusic') and page.is_hidden('#bootFilm')
    finally:
        Server.release_modules.set()
    # Reduce Motion: the sun stays put and the meadow only gets lighter.
    page = visit(slow={'three.module': 1.5}, reduced_motion='reduce')
    page.wait_for_selector('#bootSun')
    assert not page.locator('video').count()
    assert page.evaluate("[getComputedStyle(document.getElementById('bootSun')).transform,getComputedStyle(document.getElementById('bootSun')).transitionProperty].join()") == 'none,none'
    page.wait_for_function(GONE)
    # Leaving for Help and coming back still ends on a working title.
    page.click('#legal a')
    page.click('nav a')
    assert page.evaluate("!document.querySelector('video') && !document.querySelector('#boot:not([hidden])')")
    page.wait_for_function('!!window.__spook')
    page.wait_for_function(GONE)
    page.click('#goThumb')
    page.click('#goalGo')
    assert page.evaluate('__spook.s.phase') == 'settle'
    # Icons and the home screen file are really there.
    for f in ['icons/icon-32.png', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'app.webmanifest', 'art/dawn.webp', 'art/intro.mp4']:
        assert page.request.get(url+f).ok, f
    print('Loading screen passed')
    browser.close()
server.shutdown()
