/* Copies the game from ../dont-spook-it into www/ and adds the iPhone-only script.
   Only what the player needs goes in: no tests, no notes. */
import {cpSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync,existsSync} from 'node:fs';
import {dirname,join} from 'node:path';import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url)),game=process.env.GAME_DIR||join(here,'../dont-spook-it'),www=join(here,'www');
rmSync(www,{recursive:true,force:true});mkdirSync(www);
for(const f of readdirSync(game))if(/\.(html|js|css)$/.test(f))cpSync(join(game,f),join(www,f));
for(const d of['vendor','piano','art'])cpSync(join(game,d),join(www,d),{recursive:true});
/* A test build off main may still have blanks. A real one can't */
if(process.env.ALLOW_BLANKS!=='true')for(const f of readdirSync(www))if(f.endsWith('.html')&&readFileSync(join(www,f),'utf8').match(/{{[A-Z]+}}/))throw Error(f+' still has a blank to fill in');
cpSync(join(here,'native.js'),join(www,'native.js'));
/* Browser icons are for the web version. The app's icon is in Xcode */
for(const f of readdirSync(www))if(f.endsWith('.html'))writeFileSync(join(www,f),readFileSync(join(www,f),'utf8').replace(/<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*>\n?/g,''));
let html=readFileSync(join(www,'index.html'),'utf8');
if(!html.includes('<head>'))throw Error('index.html has no <head>');
html=html.replace('<head>','<head>\n<script src="native.js"></script>');
/* Only for the automatic test build: opens the goal screen and then the first round by itself, so the screenshots show them */
if(process.env.DEMO)html=html.replace('</body>',`<script>addEventListener('error',e=>console.log('TypeError? '+e.message));addEventListener('unhandledrejection',e=>console.log('TypeError? promise '+(e.reason?.stack||e.reason)));addEventListener('webglcontextlost',()=>console.log('DEMO 3D dropped at '+Math.round(performance.now()/1000)+'s'),true);
{const began=Date.now(),wait=setInterval(()=>{const up=!!window.__spook&&!document.getElementById('boot');if(!up&&Date.now()-began<240000)return;clearInterval(wait);
console.log('DEMO ready '+!!window.__spook+' haptics '+!!window.Capacitor?.Plugins?.Haptics+' loader gone '+!document.getElementById('boot')+' says '+(document.getElementById('bootSay')?.textContent||'nothing')+' after '+Math.round((Date.now()-began)/1000)+'s');
setTimeout(()=>{document.getElementById('goThumb').click();setTimeout(()=>console.log('DEMO goal '+!document.getElementById('goal').hidden),1200);setTimeout(()=>document.getElementById('goalGo').click(),6000)},8000);setTimeout(()=>console.log('DEMO fps '+Math.round(window.__spook.s.fps)+' phase '+window.__spook.s.phase),24000)},500)}</script></body>`);
/* Everything must be inside the app: fail the build if the page points anywhere else */
const outside=[...html.matchAll(/(?:src|href)="(https?:[^"]+)"/g)].map(m=>m[1]);if(outside.length)throw Error('Loads from the internet: '+outside);
for(const[,f]of html.matchAll(/<(?:script|link|img)[^>]+(?:src|href)="([^":?$]+)(?:\?[^"]*)?"/g))if(!existsSync(join(www,f)))throw Error('Missing file: '+f);
writeFileSync(join(www,'index.html'),html);
console.log('www ready');
