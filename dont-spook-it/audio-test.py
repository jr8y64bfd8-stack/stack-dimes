"""Render the game's Web Audio graph into PCM in headless Chromium."""
from pathlib import Path
import re
import shutil

from playwright.sync_api import sync_playwright


html = Path(__file__).with_name('index.html').read_text()


def section(start, end):
    a = html.index(start)
    return html[a:html.index(end, a)]


# Load the actual audio code, mixer and controls without a WebGL scene.
# An offline context schedules while suspended, so expose the running state
# used by the game's live scheduler. The browser renders the nodes itself.
fixture = re.sub(r'<script\b[\s\S]*?</script>|</?(?:body|html)>', '', html) + """
<script>
window.AudioContext = class extends OfflineAudioContext {
    constructor(){ super(2, 22050 * 2, 22050) }
    get state(){ return 'running' }
};
let worldIndex=0, phase='title';
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
""" + section('const generationKey=', "addEventListener('storage'") + section('const TRACKS=', '</script>') + section(
    'function startOverture()', 'function prepareOverture()'
) + section(
    'const WORLDS=[', '/* ---------- Biome scene'
) + section('/* ---------- Sound,', '/* ---------- State') + section(
    'const sndText=', "$('snd').onclick="
) + '</script>'

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('google-chrome'))
    page = browser.new_page()
    page.route('http://localhost/', lambda route: route.fulfill(
        content_type='text/html', body=fixture))
    page.goto('http://localhost/')

    def render(music, effects, track, scene='settle'):
        page.evaluate("""([music,effects,track])=>{
            for(const [id,v] of [['musicVolume',music],['effectsVolume',effects]]){
                $(id).value=v;
                $(id).dispatchEvent(new Event('input'));
            }
            localStorage.setItem('spook-music-v2',track)
        }""", [music, effects, track])
        page.reload()
        assert page.input_value('#musicVolume') == str(music)
        assert page.input_value('#effectsVolume') == str(effects)
        assert page.evaluate('musicMode') == str(track)
        page.evaluate("scene=>phase=scene",scene)
        peak = page.evaluate("""async ()=>{
            wake();
            swell();
            if(tunes && music.track!==(phase==='title'?FIRST_LIGHT:TRACKS[tr]))
                throw Error('Wrong score for '+phase);
            // Schedule both buses even at zero music gain to catch routing leaks.
            music.pump();
            for(worldIndex=0;worldIndex<5;worldIndex++) woodlandCall();
            footfall(.6); crunch(); pop(); voice('fox');
            const pcm=await ac.startRendering();
            let max=0;
            for(let c=0;c<pcm.numberOfChannels;c++){
                for(const v of pcm.getChannelData(c))max=Math.max(max, Math.abs(v));
            }
            return max;
        }""")
        assert 0 <= peak < 1, peak
        return peak

    assert render(0, 0, 0) == 0
    assert render(0, 100, 'off') > .001
    for track in range(7):
        assert render(100, 0, track) > .001, track
    assert render(100, 0, 3, 'title') > .001
    page.reload()
    # Simulate Safari refusing audio until a separate tap, and use the real mixer.
    page.evaluate("""()=>{
        const Base=window.AudioContext;
        window.AudioContext=class extends Base {
            get state(){return this.unlocked?'running':'suspended'}
            async resume(){this.unlocked=true;this.dispatchEvent(new Event('statechange'))}
        };
        for (const [key,value] of [['spook-volume','0'],['spook-sound','off'],
             ['spook-music-v2','off'],['spook-track','6']]) {
            if(key==='spook-track')localStorage.removeItem('spook-music-v2');
            localStorage.setItem(key,value);
            startOverture();
            if(openingMixer)throw Error('Ignored '+key);
            localStorage.removeItem(key);
        }
        localStorage.setItem('spook-music-v2','3');
        localStorage.setItem('spook-volume','50');
        startOverture();window.firstMix=openingMixer;
    }""")
    assert page.is_visible('#bootMusic')
    page.click('#bootMusic')
    assert page.is_hidden('#bootMusic') and page.is_visible('#boot')
    assert page.evaluate("""()=>{
        const first=window.firstMix, bus=first.music.bus, next=first.music.at;
        if(first.musicGain.gain.value!==.25 || !first.ac.unlocked)return false;
        phase='title';wake();swell();
        if(ac!==first.ac || music!==first.music)return false;
        $('boot').dispatchEvent(new Event('bootleft'));
        if(music.bus!==bus || music.at!==next || music.track!==FIRST_LIGHT)return false;
        phase='settle'; swell();
        if(music.bus===bus || music.track!==TRACKS[3])return false;
        const level=music.bus;
        phase='play'; globalThis.round={mood:'peek'}; swell();
        if(music.bus!==level)return false;
        phase='title'; swell();
        return music.track===FIRST_LIGHT;
    }""")
    print("First Light continues across the menu and switches at level start")
    print("Passed saved volumes, silent mix, effects-only mix and seven music-only mixes")
    browser.close()
