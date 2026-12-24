/* Copies the game from ../will-it-clear-arcade into www/ and puts native.js in charge of starting it.
   The file list comes from the game's own offline list (sw.js), so the app gets exactly what the
   web version caches, minus the parts that only make sense on the web. */
import {cpSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync,existsSync} from 'node:fs';
import {dirname,join} from 'node:path';import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url)),game=process.env.GAME_DIR||join(here,'../will-it-clear-arcade'),www=join(here,'www');
const WEB_ONLY=new Set(['sw.js','manifest.webmanifest','watch.html','icon.png','icon-180.png','icon-192.png','icon-512.png','icon-maskable-512.png']);
rmSync(www,{recursive:true,force:true});mkdirSync(www);

const list=readFileSync(join(game,'sw.js'),'utf8').match(/const FILES=\[([^\]]+)\]/);
if(!list)throw Error('sw.js has no FILES list');
const files=[...list[1].matchAll(/'([^']+)'/g)].map(m=>m[1]).filter(f=>!WEB_ONLY.has(f));
for(const f of files){if(!existsSync(join(game,f)))throw Error('sw.js lists a missing file: '+f);cpSync(join(game,f),join(www,f));}
cpSync(join(here,'native.js'),join(www,'native.js'));

/* Every module a script imports has to be in the app. */
for(const f of readdirSync(www).filter(f=>f.endsWith('.js')))
  for(const [,dep] of readFileSync(join(www,f),'utf8').matchAll(/from\s+'\.\/([^'?]+)/g))
    if(!existsSync(join(www,dep)))throw Error(f+' imports '+dep+', which is not in the app');

/* Browser icons and the web manifest are for the web version. The app's icon is in Xcode. */
for(const f of readdirSync(www).filter(f=>f.endsWith('.html')))
  writeFileSync(join(www,f),readFileSync(join(www,f),'utf8').replace(/<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*>\n?/g,''));

let html=readFileSync(join(www,'index.html'),'utf8');
const start=/<script type="module" src="app\.js(?:\?[^"]*)?"><\/script>\n?/;
if(!start.test(html))throw Error('index.html no longer starts the game with app.js');
if(!html.includes('<meta charset="utf-8">'))throw Error('index.html has no charset line');
html=html.replace(start,'').replace('<meta charset="utf-8">','<meta charset="utf-8">\n<script src="native.js"></script>');

/* Only for the automatic test build on GitHub's Mac: plays the opening by itself and says what
   happened on the console, so the workflow knows when to take each picture. */
if(process.env.DEMO)html=html.replace('</body>',`<script>
addEventListener('error',e=>console.log('TypeError? '+e.message));addEventListener('unhandledrejection',e=>console.log('TypeError? promise '+(e.reason?.stack||e.reason)));
(async()=>{const say=m=>console.log('DEMO '+m),wait=ms=>new Promise(r=>setTimeout(r,ms)),$=id=>document.getElementById(id);
const began=Date.now();while(!$('title')?.open&&Date.now()-began<60000)await wait(250);
const age=await Promise.race([window.ClearNative?.ageGate,wait(3000).then(()=>({status:'slow'}))]);
const png=new File([new Uint8Array([137,80,78,71])],'t.png',{type:'image/png'});
say('ready '+!!$('title')?.open+' native '+!!window.Capacitor?.isNativePlatform?.()+' haptics '+!!window.Capacitor?.Plugins?.Haptics+' share '+typeof navigator.share+' files '+!!navigator.canShare?.({files:[png]})+' age '+(age?.status||'none')+' kid '+!!age?.kid+' install '+!$('hub-install')?.hidden);
await wait(4000);$('title-start').click();await wait(2600);for(let n=0;n<30&&$('title').open;n++)await wait(250);say('started '+!$('title').open);
await wait(2500);const g=$('guess');g.value='1.5';g.dispatchEvent(new Event('input',{bubbles:true}));await wait(400);$('action').click();
await wait(5200);say('result '+($('prompt')?.textContent||'').trim().slice(0,40));
await wait(3500);$('menu').click();await wait(1500);say('menu '+!!$('hub')?.open+' links '+document.querySelectorAll('.legal-links a').length+' watch '+getComputedStyle(document.querySelector('.watch-link')).display);
$('hub').close();await wait(800);
const shop=await Promise.race([window.ClearNative?.store?.status?.().catch(e=>({error:e?.code||String(e)})),wait(8000).then(()=>({status:'no answer'}))]);say('store '+JSON.stringify(shop||null));
$('launch-rush').click();await wait(1500);say('locked '+!!$('full')?.open+' rush '+!!$('rush-game')?.open+' button '+($('full-buy-label')?.textContent||'').trim()+' badge '+$('launch-rush').classList.contains('paid'));
$('full-later')?.click();await wait(500);
const late=await Promise.race([window.ClearNative?.ageGate,wait(15000).then(()=>({status:'no answer yet'}))]);say('age later '+JSON.stringify(late));
})().catch(e=>console.log('TypeError? demo '+(e?.stack||e)));
</script></body>`);

/* Everything must be inside the app: fail the build if the page loads anything from the internet. */
const outside=[...html.matchAll(/<(?:script|link|img)[^>]+(?:src|href)="(https?:[^"]+)"/g)].map(m=>m[1]);if(outside.length)throw Error('Loads from the internet: '+outside);
for(const[,f]of html.matchAll(/<(?:script|link|img)[^>]+(?:src|href)="([^":?#$]+)(?:\?[^"]*)?"/g))if(!existsSync(join(www,f)))throw Error('Missing file: '+f);
writeFileSync(join(www,'index.html'),html);
console.log('www ready: '+readdirSync(www).length+' files');
