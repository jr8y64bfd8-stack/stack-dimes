import {readMix,writeMix,haptic} from './platform.js';
import {poolMask,poolFromMask,currentRound,locations,vehicles,interrupted,hasIncident,flyingLoo,nearMiss,closeCall,fresh,freshDaily,freshTrip,freshQuick,settleQuick,tripStars,PACES,quickTime,canOpener,valid,migrate,settle,advance,bonkApe,multiplier,crashReal,medalIndex,dailyNumber,msToNextDaily,MEDALS,CLOSE,DAILY_ROUNDS,TRIP_ROUTES,TRIP_BRIDGES,MAX_LIVES,SAVE_KEY,OLD_SAVE_KEY,DAILY_KEY} from './engine.js';
import {createRush} from './rush.js';
import {createTitle} from './title.js';
import {renderCard} from './card.js';
import {SONGS} from './music.js';
import {makeScene} from './art.js';
import {icon} from './icons.js';
import {createGameAudio,preferPlayback} from './audio.js';
import {gags,canGags,looGag} from './crash.js';
import {surpriseGags,BITE_TIME,setBloodEnabled} from './surprises.js';
import {createGoo} from './goo.js';
import {TAPE,hearSong,shiftStatus,dailyTarget,DAILY_BONUS,loadProfile,saveProfile,onRush,onSettled,onRunEnd,onBonk,onQuick,dayStreak,dailyDone,extrasFor,equipped,routeStars,routeOpen,receiptKey,PROFILE_KEY} from './meta.js';
import {createHub,countdown} from './hub.js';
import {createSideGames} from './sidegames.js';
import {createFullGame,PAID} from './fullgame.js';

// Presentation tuning. None of these touch scoring, timing or difficulty.
const POLISH={stampDelay:0,popDelay:160,bubbleDelay:1100,medalDelay:1050,overStagger:70,gridStagger:35,zoomOut:420,
  rewardDelay:1150,quickNext:420,quickCrashNext:950,soundNudgeKey:'will-it-clear.sound-nudged'};
const $=id=>document.getElementById(id);
// The App Store build runs these same files inside a native shell (../will-it-clear-app).
// Its native.js adds window.ClearNative before this file loads.
const NATIVE=!!window.Capacitor?.isNativePlatform?.();
if(NATIVE)document.documentElement.classList.add('native');
const reducedMotion=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const dialogOpen=()=>!!document.querySelector('dialog[open]');
function incident(data){return (flyingLoo(data)?looGag:null)||surpriseGags[data.surprise]||(canOpener(data)?canGags[data.vehicle]:data.inches<0?gags[data.vehicle]:null);}
// Other parts of the game (missions, achievements, progression) listen for these.
export const events=new EventTarget();
const emit=(type,detail)=>events.dispatchEvent(new CustomEvent(type,{detail}));

// One-liners after each call, picked per round so a reload shows the same line.
const quips={
  perfect:['Tape-measure eyeballs.','The bridge inspector wants your number.','Calibrated. Certified. Slightly smug.','Did you bring a ruler? Be honest.','Eagle eye. Eagle-eye-and-a-half.'],
  great:['Close enough for government work.','Within a thumb\'s width.','The beam respects you.','Your depth perception is on payroll.','Solid call. Nobody saw you squint.'],
  ok:['Not bad. Not a bridge inspector either.','Ballpark. A big ballpark.','Your depth perception filed a complaint.','Roughly right, which is roughly great.'],
  way:['Right idea, wrong zip code.','You eyeballed it with your eyes closed.','That guess took the scenic route.'],
  void:['Act of ape. Insurance covers it.','Nobody saw that. Run it back.','Not your fault. This time.','This round has been recalled by the manufacturer.','The road crew is pretending that never happened.'],
  wrong:['The insurance adjuster has entered the chat.','Bold call. Wrong, but bold.','Somewhere a dispatcher just sighed.','Confidence: high. Accuracy: in the ditch.','The beam would like a word.']
};
const overQuips=['The road crew is naming the beam after you.','Hand in your hard hat at the front desk.','Clearance: denied. Spirit: unbroken.','Every great trucker started with a dented roof.','The pigeons will remember this.'];
const pick=(list,n)=>list[((n%list.length)+list.length)%list.length];
const emoji={P:'🎯',G:'🟩',O:'🟨',W:'🟧',X:'🟥'};

function clearanceText(data,name){
  const gap=distance(Math.abs(data.inches))+'″';
  if(interrupted(data)){
    if(data.inches>0)return 'It would have cleared by '+gap+'.';
    if(data.inches<0)return 'It would have been '+gap+' too tall.';
    return 'It would have been a flush fit.';
  }
  if(data.inches>0)return 'The '+name+' cleared by '+gap+'.';
  if(data.inches<0)return 'The '+name+' was '+gap+' too tall.';
  return 'The roof kissed the beam exactly.';
}
function inspect(open){
  $('lens').hidden=!open;$('inspect').setAttribute('aria-expanded',String(open));
  $('inspect').setAttribute('aria-label',open?'Close the close-up':'Peek at the gap');
}
const scene=makeScene($('scene'),$('view'),$('backdrop'));
document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
function newSeed(){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0];}
function readKey(key){try{const s=JSON.parse(localStorage.getItem(key));if(valid(s))return s;}catch{}return null;}
function read(){
  const s=readKey(SAVE_KEY);if(s&&(!s.mode||s.mode==='arcade'))return s;
  try{const old=JSON.parse(localStorage.getItem(OLD_SAVE_KEY));if(old)return migrate(old,newSeed());}catch{}
  return null;
}
// Each mode keeps its own save, so switching modes never loses a run.
const KEYS={daily:DAILY_KEY,trip:'will-it-clear.trip.v1',quick:'will-it-clear.quick.v1'};
const keyFor=mode=>KEYS[mode]||SAVE_KEY;
function readMode(mode){const s=readKey(KEYS[mode]);return s&&s.mode===mode?s:null;}
function readDaily(){return readMode('daily');}
const profile=loadProfile();
// Arcade and Daily Run are free; the app sells the rest once (fullgame.js). On the web it's all open.
const full=createFullGame({
  onChange:owned=>{markLocks();hub?.refresh?.();if(!owned&&PAID[modeOf(state)])switchTo(arcade);},
  onPrice:()=>hub?.refresh?.(),
  onUnlock:()=>{haptic('perfect');cue('perfect');hub?.toast?.({kind:'info',icon:'check',label:'FULL GAME',title:'Unlocked. Thanks for supporting the game!'});}
});
// New Arcade runs include the rides and scenes you own from the Garage.
function withExtras(s){const x=extrasFor(profile);return x?{...s,extras:x}:s;}
let arcade=read()||withExtras(fresh(newSeed()));
function startState(){
  const m=profile.active;
  if(m==='daily'){const d=readDaily();if(d&&d.daily===dailyNumber()&&!d.over)return d;}
  if((m==='trip'||m==='quick')&&!full.locked(m)){const t=readMode(m);if(t&&!t.over)return t;}
  profile.active='arcade';return arcade;
}
const modeOf=s=>s.mode||'arcade';
// The number on the scoreboard: stars on a Road Trip, calls in Quick Call, points otherwise.
const scoreOf=s=>s.mode==='trip'?tripStars(s):s.total;
let rollNext=false;
let state=startState(),rolling=false,attempt=null,shownScore=scoreOf(state),shownLives=state.lives;
const audio=createGameAudio();
// ---- Neon theme and CRT look ----
const themeKey=()=>equipped(profile,'theme').key;
function applyTheme(){
  const key=themeKey(),root=document.documentElement;
  if(root.dataset.theme!==key)root.dataset.theme=key;
  root.classList.toggle('no-crt',!profile.crt);
  const meta=document.querySelector('meta[name=theme-color]');
  if(meta)meta.content=getComputedStyle(root).getPropertyValue('--page').trim()||'#0b0420';
}
applyTheme();
const mix=readMix();
function applyMix(){
  audio.setVolumes(mix.music/100,mix.effects/100);
  for(const key of ['music','effects']){
    $(key+'-volume').value=mix[key];
    $(key+'-level').textContent=mix[key]+'%';
  }
}
for(const key of ['music','effects']){
  const slider=$(key+'-volume');
  slider.addEventListener('input',()=>{
    mix[key]=slider.valueAsNumber;
    applyMix();
    syncMusic();
  });
  slider.addEventListener('change',()=>writeMix(mix));
}
applyMix();
// ---- Sound choice ----
// Players who never chose get sound on, but the iPhone's silent switch still mutes it.
// Once someone taps a sound button themselves, their choice wins, silent switch or not.
const SOUND_KEY='will-it-clear.sound.v1';
function soundChoice(){try{return localStorage.getItem(SOUND_KEY);}catch{return null;}}
function chooseSound(on){try{localStorage.setItem(SOUND_KEY,on?'on':'off');}catch{}}
function session(){preferPlayback(state.sound&&soundChoice()!==null);}
// Sound on from before this version was the player's own choice.
if(soundChoice()===null&&state.sound)chooseSound(true);
state={...state,sound:soundChoice()!=='off'};
session();
function syncAudio(){
  audio.stop();
  if(!state.sound||document.hidden||!attempt)return;
  const {data,started,reduced}=attempt;
  audio.round(data,()=>(performance.now()-started)/1000,reduced,look().horn);
}
function cue(kind,arg){if(state.sound&&!document.hidden)audio.cue(kind,arg);}
// The soundtrack plays when Sound and Music are both on and the page is visible.
const musicWanted=()=>state.sound&&state.music!==false&&!document.hidden;
function syncMusic(){audio.music(musicWanted());musicFollow();}
// The music gets busier as your streak grows and strips back after a miss.
function musicFollow(){
  if(musicContext==='title'){audio.musicLevel(2);return;}
  if(musicContext==='rush')return;
  const g=state.last;audio.musicLevel(g?.lifeLost?0:state.streak>=5?3:state.streak>=3?2:1);
}
// ---- Soundtrack: which song the deck plays ----
// The title has its own theme and Beam Rush has its own; everything else plays the tape.
let musicContext='title';
const trackFor=()=>musicContext==='title'?'horizon':musicContext==='rush'?'rush':profile.tape.track;
audio.setTrack(trackFor());
function setContext(next){musicContext=next;audio.setTrack(trackFor());musicFollow();refreshDeck();}
function tapeTo(id){
  if(!TAPE.includes(id))return;
  profile.tape.track=id;saveProfile(profile);
  if(musicContext==='play')audio.setTrack(id);
  refreshDeck();
}
function tapeStep(step){const i=TAPE.indexOf(profile.tape.track);tapeTo(TAPE[(i+step+TAPE.length)%TAPE.length]);}
audio.hooks.track=id=>{
  nowPlaying(id);refreshDeck();
  const got=hearSong(profile,id);if(got.length){reward(got,true);hub.badge();}
};
// Radio mode: after a song plays through twice, the next one comes on.
audio.hooks.loop=(id,pass)=>{if(musicContext==='play'&&profile.tape.mode==='radio'&&pass%2===0)tapeStep(1);};
// The cabinet's neon edge breathes with the kick drum (an opacity fade, so it costs no layout).
const beatGlow=$('beat-glow');
audio.hooks.beat=(delay,down)=>{
  if(reducedMotion()||document.hidden||!profile.crt||!beatGlow.animate)return;
  setTimeout(()=>beatGlow.animate([{opacity:down?.9:.45},{opacity:0}],{duration:down?560:380,easing:'cubic-bezier(.2,.9,.3,1)'}),Math.max(0,delay*1000));
};
let osdTimer=0;
function nowPlaying(id){
  const osd=$('osd'),song=SONGS[id];if(!song||!osd)return;
  const t=$('title-track');if(t)t.textContent='▶ '+song.name.toUpperCase();
  // The title screen shows its own track line.
  if(musicContext==='title')return;
  $('osd-track').textContent=song.name.toUpperCase();
  try{if(!osd.matches(':popover-open'))osd.showPopover();}catch{}
  osd.classList.remove('show');void osd.offsetWidth;osd.classList.add('show');
  clearTimeout(osdTimer);osdTimer=setTimeout(()=>{osd.classList.remove('show');setTimeout(()=>{try{osd.hidePopover();}catch{}},400);},2600);
}
let deckDrawn='';
function refreshDeck(){
  const id=profile.tape.track,song=SONGS[id],i=TAPE.indexOf(id);
  if(!$('deck-title'))return;
  const playing=musicWanted()&&audio.playing;
  // Skip the work when nothing on the deck changed (this runs whenever a song starts).
  const drawn=[id,playing,musicWanted(),musicContext,profile.tape.mode,state.sound,state.music].join('|');
  if(drawn===deckDrawn)return;deckDrawn=drawn;
  $('deck-title').textContent=song.name;$('deck-label').textContent=song.name;
  $('deck-meta').textContent=song.bpm+' BPM · '+song.key;
  $('deck-side').textContent='SIDE A · '+(i+1)+'/'+TAPE.length;
  $('cassette').classList.toggle('spinning',playing&&musicContext!=='title');
  const play=$('deck-play');play.setAttribute('aria-pressed',String(musicWanted()));play.setAttribute('aria-label',musicWanted()?'Pause music':'Play music');
  icon(play.firstElementChild,musicWanted()?'pause':'playL');
  const mode=$('deck-mode');mode.textContent=profile.tape.mode==='radio'?'Radio':'Loop';mode.setAttribute('aria-pressed',String(profile.tape.mode==='radio'));
  $('deck-list').replaceChildren(...TAPE.map((t,n)=>{
    const li=document.createElement('li'),b=document.createElement('button');b.type='button';
    b.className='deck-track'+(t===id?' on':'');
    b.append(Object.assign(document.createElement('b'),{textContent:String(n+1).padStart(2,'0')}),
      Object.assign(document.createElement('span'),{textContent:SONGS[t].name}),
      Object.assign(document.createElement('small'),{textContent:t==='horizon'?'Title theme':t==='rush'?'Beam Rush':SONGS[t].bpm+' BPM'}));
    b.setAttribute('aria-current',String(t===id));
    b.addEventListener('click',()=>{cue('tape');tapeTo(t);if(!musicWanted())setMusic(true);});
    li.append(b);return li;
  }));
  $('deck-note').textContent=!state.sound?'Sound is off. Tap play or the speaker to turn it on.':state.music===false?'Music is off. Tap play to start the tape.':'Songs are made live on your device. No downloads.';
}

function musicButton(){
  const on=state.music!==false&&state.sound,btn=$('music'),label=on?'Turn music off':'Turn music on';
  btn.title=label;btn.setAttribute('aria-label',label);btn.setAttribute('aria-pressed',String(on&&state.sound));
  btn.classList.toggle('dim',!state.sound||!on);icon(btn.firstElementChild,on&&state.sound?'note':'noteOff');
}
// What you have equipped in the Garage.
function look(){return {paint:equipped(profile,'paint').key,horn:equipped(profile,'horn').key,trail:equipped(profile,'trail').key};}
let guessTimer;
function flushGuess(){if(guessTimer)save();}
function save(){
  clearTimeout(guessTimer);guessTimer=null;
  if(modeOf(state)==='arcade')arcade=state;try{localStorage.setItem(keyFor(state.mode),JSON.stringify(state));}catch{$('save-note').textContent='Storage is unavailable in this browser. Your run lasts while this page stays open.';}}
function soundButton(){const btn=$('sound'),label=state.sound?'Turn sound off':'Turn sound on';$('sound-label').textContent=state.sound?'Sound on':'Sound off';btn.title=label;btn.setAttribute('aria-label',label);btn.setAttribute('aria-pressed',String(state.sound));icon(btn.firstElementChild,state.sound?'volume':'mute');}
function format(n){return (n>0?'+':n<0?'−':'')+Math.abs(n).toFixed(1);}
function distance(n){return Number.isInteger(n)?String(n):n.toFixed(1);}
function describe(n){return n===0?'flush fit':n<0?'hits by '+distance(-n)+' inches':'clears by '+distance(n)+' inches';}
function called(n){return n===0?'flush':n<0?'a '+distance(-n)+'″ hit':distance(n)+'″ clear';}
function readout(val,label){$('read-label').textContent=label;$('estimate').replaceChildren(format(val));const units=document.createElement('span');units.textContent=' in';$('estimate').append(units);}
function side(n){$('estimate').parentElement.dataset.side=n>0?'clear':n<0?'hit':'flush';}
function showGuess(){readout(state.guess,'YOUR GUESS');side(state.guess);$('guess').setAttribute('aria-valuetext',describe(state.guess));}

function hearts(animate){
  const box=$('hearts'),els=[...box.children];
  const fill=(n,i)=>Math.max(0,Math.min(1,n-i));
  els.forEach((el,i)=>{
    const now=fill(state.lives,i),was=fill(shownLives,i);
    icon(el,now>=1?'heart':now>=.5?'heartHalf':'heartEmpty');el.classList.remove('lost','gained');
    if(animate&&now<was){void el.offsetWidth;el.classList.add('lost');}
    if(animate&&now>was){void el.offsetWidth;el.classList.add('gained');}
  });
  box.setAttribute('aria-label',state.lives+(state.lives===1?' heart left':' hearts left'));
  shownLives=state.lives;
}
function streakBadge(){
  const s=state.streak,next=multiplier(s+1);
  $('streak-text').textContent='STREAK '+s;
  const combo=!['trip','quick'].includes(state.mode);
  $('mult').hidden=!combo;
  $('mult').textContent='×'+multiplier(s);
  const track=$('combo-track');
  track.hidden=!combo;
  if(combo){
    if(!track.childElementCount)for(let i=0;i<8;i++)track.append(document.createElement('i'));
    [...track.children].forEach((bar,i)=>bar.classList.toggle('lit',s>i));
  }
  $('streak').classList.toggle('on',s>0);$('streak').classList.toggle('hot',multiplier(s)>1);
  $('streak').title=!combo?'Consecutive good calls':s>0?'Next good call pays ×'+next:'Call within 1″ to start a streak';
}
// Daily Run number, or the score to beat on a challenge run.
function modeChip(){
  const c=$('mode-chip');
  if(state.mode==='daily'){c.hidden=false;c.className='mode-chip daily';c.textContent='DAILY #'+state.daily;return;}
  if(state.mode==='trip'){c.hidden=false;c.className='mode-chip trip';c.textContent='ROUTE '+state.route;return;}
  if(state.mode==='quick'){c.hidden=false;c.className='mode-chip quick';c.textContent='QUICK CALL';return;}
  if(!state.challenge){c.hidden=true;return;}
  const over=state.total-state.challenge;
  c.hidden=false;c.className='mode-chip challenge'+(over>0?' beat':'');
  c.textContent=over>0?'BEATEN +'+over.toLocaleString('en-US'):'BEAT '+state.challenge.toLocaleString('en-US');
}
function peeksBadge(){
  const empty=state.phase==='guess'&&!state.peeked&&state.peeks===0;
  $('peeks').textContent=state.peeks;$('inspect').classList.toggle('empty',empty);
}
let scoreFrame;
function countScore(animate){
  cancelAnimationFrame(scoreFrame);
  const el=$('score'),target=scoreOf(state),from=shownScore;shownScore=target;
  if(!animate||reducedMotion()||from===target){el.textContent=target.toLocaleString('en-US');return;}
  const t0=performance.now(),span=700;
  el.classList.remove('score-bump');void el.offsetWidth;el.classList.add('score-bump');
  (function tick(now){const u=Math.min(1,Math.max(0,now-t0)/span),v=Math.round(from+(target-from)*(1-(1-u)**3));el.textContent=v.toLocaleString('en-US');if(u<1)scoreFrame=requestAnimationFrame(tick);})(t0);
}
function lensView(data){
  const peeking=state.phase==='guess';
  $('lens').classList.toggle('smudged',peeking);
  $('lens-note').textContent=peeking?'SMUDGED ±1″':'ACTUAL GAP';
  $('lens').style.setProperty('--offset',(-(data.inches+(peeking?data.smudge:0))*5)+'px');
}
function resultTitle(data,gag){
  if(gag)return gag.title;
  if(data.inches===0)return 'Dead flush!';
  if(nearMiss(data))return 'Whew! Close shave!';
  return data.inches>=4?'Plenty of room!':'It clears!';
}
// The one-line verdict under the result title: points, how far off, hearts.
function verdict(g,data){
  const el=$('detail'),bits=[];
  const add=(text,cls)=>{const s=document.createElement('span');s.textContent=text;if(cls)s.className=cls;bits.push(s);};
  if(g.quick){
    add(g.right?'Correct!':g.timedOut?'Too slow!':'Wrong call',g.right?'gain':'lost');
    add(' · '+(g.right?state.total+' in a row':'final: '+state.total));
  }else if(state.mode==='trip'){
    add('★'.repeat(g.stars)+'☆'.repeat(3-g.stars),'pts');
    add(' · ');add(g.err===0?'perfect!':g.err===.5?'0.5″ from perfect':'off by '+distance(g.err)+'″',g.err===0?'gain':g.err<=1?'':'meh');
  }else if(g.voided){
    add('No score','meh');add(' · round voided');
    if(data.surprise==='ape')add(state.mode==='daily'?(g.bonked?' · bonk!':' · tap the ape!'):g.bonked?' · bonk! smirk removed':' · tap the ape for ½ heart','hint');
  }else{
    add('+'+g.points,'pts');add(' pts');if(g.mult>1)add(' ('+g.base+' ×'+g.mult+')','mult');
    add(' · ');add(g.err===0?'perfect!':g.err===.5?'0.5″ from perfect':'off by '+distance(g.err)+'″',g.err===0?'gain':g.err<=1?'':'meh');
    if(state.mode==='daily'){}
    else if(g.lastChance)add(' · out of hearts','lost');
    else if(g.saved)add(' · saved!','gain');
    else if(g.failedSave)add(' · needed ≤1″','lost');
    else if(g.lifeLost)add(' · −1 ♥','lost');
    else if(g.lifeGained)add(' · +1 ♥','gain');
  }
  el.replaceChildren(...bits);
}

function paint(animate=false,keepScene=false){
  const data=currentRound(state),result=state.phase==='result',name=vehicles[data.vehicle],g=state.last;
  const gag=result?incident(data):null;
  $('replay').hidden=!gag;$('replay').disabled=false;$('inspect').disabled=false;
  const mode=modeOf(state),daily=mode==='daily',trip=mode==='trip',quick=mode==='quick',noHearts=daily||trip||quick;
  $('lbl-round').textContent=trip?'BRIDGE':'ROUND';$('lbl-score').textContent=trip?'STARS':quick?'CALLS':'SCORE';
  $('round').textContent=daily?state.round+'/'+DAILY_ROUNDS:trip?state.round+'/'+TRIP_BRIDGES:String(state.round).padStart(3,'0');countScore(animate);
  $('best').textContent=(trip?Math.max(routeStars(profile,state.route),scoreOf(state)):state.best).toLocaleString('en-US');
  $('hearts').hidden=noHearts;hearts(animate);streakBadge();peeksBadge();modeChip();
  $('inspect').hidden=trip||quick;$('guess-row').hidden=quick;$('quick-row').hidden=!quick;
  const modeIcon=daily?'calendar':trip?'pin':quick?'flame':state.challenge?'trophy':'heart',mi=document.querySelector('.mode i');if(mi.dataset.icon!==modeIcon)icon(mi,modeIcon);
  $('mode-text').textContent=daily?'Daily Run #'+state.daily+' · 10 bridges':trip?'Road Trip · route '+state.route+' · '+locations[state.route-1]:quick?'Quick Call · one miss ends it':state.challenge?'Arcade challenge · beat '+state.challenge.toLocaleString('en-US'):'Arcade mode · 3 hearts';
  const goal=daily&&dailyTarget(profile,state.daily);
  if(goal)$('mode-text').textContent='Daily #'+state.daily+' · '+(state.total>=goal?'Target reached!':'Target '+goal+' · +'+DAILY_BONUS+' bolts');
  $('place').textContent=locations[data.place];$('scene').setAttribute('aria-label','Side view of a '+name+' and a striped overhead beam at '+locations[data.place]+'.'+(gag?' '+gag.description:''));
  inspect(false);lensView(data);
  if(!keepScene)scene.show(data,result,{bonked:!!g?.bonked,rollIn:rollNext&&!quick,guess:result&&!g?.voided&&!g?.quick?state.guess:null});rollNext=false;
  $('action').disabled=false;$('guess').disabled=result&&state.over;
  icon($('action').firstElementChild,result?'next':'play');
  $('action').lastElementChild.textContent=result?(state.over?'See results':g?.voided?'Redo round':state.sudden?'Sudden death':trip?'Next bridge':'Next round'):'Lock in guess';
  $('gauge').classList.toggle('done',result);
  $('legend-mid').textContent=result?(state.over?(daily?'DAILY DONE':trip?'ROUTE DONE':'GAME OVER'):'↔ SLIDE FOR NEXT'):'FLUSH';
  const cab=document.querySelector('.cabinet');cab.classList.toggle('sudden',!!state.sudden);cab.classList.toggle('daily',daily);cab.classList.toggle('trip',trip);cab.classList.toggle('quick',quick);
  for(const b of [$('q-hit'),$('q-clear')]){b.disabled=result;b.classList.remove('picked','right','wrong');}
  if(!keepScene){$('fx').replaceChildren();goo.clear();fxGen++;zoom(false);}
  if(result){
    $('prompt').textContent=g.lastChance?'Out of hearts!':resultTitle(data,gag);
    verdict(g,data);
    $('quip').textContent=g.lastChance?'Sudden death: land the next one within 1″ or it\'s over.':(!g.voided&&tease(g,data))||pick(quips[g.verdict],state.round*7+(state.redo||0)*3+(state.seed>>>3));$('quip').hidden=false;
    readout(data.inches,interrupted(data)?'BRIDGE GAP':'ACTUAL GAP');side(data.inches);
    if(g.quick&&g.choice){const b=$(g.choice==='hit'?'q-hit':'q-clear');b.classList.add('picked',g.right?'right':'wrong');}
    const m=$('mark-actual');m.hidden=!!g.quick;m.style.setProperty('--p',((data.inches+6)/12*100).toFixed(2));m.dataset.side=data.inches>0?'clear':data.inches<0?'hit':'flush';
    $('guess').value=state.guess;
    $('announcer').textContent=$('prompt').textContent+' '+clearanceText(data,name)+(g.quick?' '+(g.right?'Correct.':'Wrong.')+' ':' You called '+called(state.guess)+'. ')+'' +(g.voided?'Round voided.':g.points+' points.')+(g.lifeLost&&!noHearts?' You lost a heart. '+state.lives+' left.':'')+(gag?' '+gag.description:'');
  }else{
    $('mark-actual').hidden=true;
    $('guess').value=state.guess;showGuess();
    $('prompt').textContent=quick?'Hit or clear?':state.sudden?'Sudden death!':state.redo?'Do-over! Make your call.':'Will the '+name+' clear?';
    $('detail').textContent=quick?'Call it before the clock runs out.':state.sudden?'Land within 1″ to keep going.':'Left for a hit. Right for clearance. Slide in ½″ steps.';$('quip').hidden=true;
    if(quick){readout(quickTime(state.round),'CLOCK');$('estimate').lastChild.textContent=' s';side(0);}
    if(!quick&&!trip&&!state.sudden&&!state.redo&&state.streak>0){
      const goal=[3,5,8].find(n=>n>state.streak);
      const left=goal-state.streak;
      $('detail').textContent=goal?left+' more within 1″ for ×'+multiplier(goal)+' points.':'Stay within 1″ to keep ×3 points.';
    }
    $('announcer').textContent='Round '+state.round+'. '+locations[data.place]+'. '+$('detail').textContent;
  }
  soundButton();musicButton();
  if(quick&&!result)quickStart();else quickStop();
  const resume=$('quick-continue');resume.hidden=!quick||!result;
  if(!resume.hidden)resume.textContent=state.over?'See results':'Next bridge';
  if(quick&&result&&!keepScene)scheduleQuickNext();
}

// ---- Effects ----
function fx(el,ms=1800){$('fx').append(el);setTimeout(()=>el.remove(),ms);}
// Delayed effects are dropped if the player has already moved on to the next round.
let fxGen=0;function later(fn,ms){const gen=fxGen;setTimeout(()=>{if(gen===fxGen)fn();},ms);}
// Only one headline fits above the bridge on a phone.
function stamp(text,kind){
  $('fx').querySelectorAll('.stamp,.bubble').forEach(el=>el.remove());
  const s=document.createElement('div');s.className='stamp '+kind;s.textContent=text;fx(s,1080);
}
function popScore(g){
  const p=document.createElement('div');p.className='pop';p.textContent='+'+g.points;
  if(g.mult>1){const m=document.createElement('small');m.textContent='×'+g.mult+' STREAK';p.append(m);}
  fx(p,1500);
}
function confetti(){
  if(reducedMotion())return;
  const colors=['#ffd267','#ff8a65','#91dfdd','#adf6bb','#f69eb0','#fff0ce'];
  for(let i=0;i<46;i++){
    const c=document.createElement('i');c.className='confetti';
    c.style.left=(Math.random()*100)+'%';c.style.background=colors[i%colors.length];
    c.style.setProperty('--x',(Math.random()*80-40)+'px');c.style.setProperty('--r',(Math.random()*900-450)+'deg');
    c.style.setProperty('--d',(Math.random()*.35)+'s');c.style.setProperty('--t',(1.2+Math.random()*.8)+'s');
    fx(c,2600);
  }
}
function shake(){
  if(reducedMotion())return;
  const v=$('view');v.classList.remove('shake');void v.offsetWidth;v.classList.add('shake');
  if(profile.crt)scene.glitch(300);
  haptic('impact');
}
// A perfect call: the frame flashes with the theme's neon.
function neonFlash(){
  if(reducedMotion())return;
  const f=document.createElement('i');f.className='neon-flash';fx(f,900);
}
// Close calls: zoom in on the gap for the slow-motion finish, muffle the music, then snap back.
function zoom(on){
  const v=$('view');
  if(on){const p=scene.gapPoint();v.style.setProperty('--zx',(p.x*100).toFixed(1)+'%');v.style.setProperty('--zy',(p.y*100).toFixed(1)+'%');v.classList.add('zoom');if(state.sound)audio.muffle(true);}
  else if(v.classList.contains('zoom')){v.classList.remove('zoom');audio.muffle(false);}
}
function celebrate(ctx={}){
  const g=state.last;if(!g)return;
  const data=currentRound(state);
  if(data.surprise==='pterodactyl'&&!reducedMotion()&&!ctx.waited){later(()=>celebrate({...ctx,waited:true}),afterBite());return;}
  musicFollow();
  if(!g.quick&&!g.voided&&g.err===0){haptic('perfect');neonFlash();}
  if(g.voided){stamp('DO-OVER!','gold');return;}
  if(g.quick){
    if(g.right){if(state.total%5===0)haptic('perfect');stamp(state.total%5===0?state.total+' IN A ROW!':'+1',state.total%5===0?'gold':'good');cue('chime',Math.min(14,state.total-1));}
    else{stamp(g.timedOut?'TOO SLOW!':'WRONG CALL','bad');cue('life');haptic('miss');}
    if(state.over)later(()=>{if(dialogOpen())return;cue('gameover');openOver();},1300);
    return;
  }
  if(state.mode==='trip'){
    // Stars instead of points: three for exact, then two, one or none.
    const st=g.stars,kind=st===3?'gold':st?'good':'bad';
    later(()=>stamp(st?'★'.repeat(st):'NO STARS',kind),POLISH.stampDelay);
    if(st===3){confetti();cue('perfect');}else if(st)cue('chime',st*3);else{cue('life');haptic('miss');}
    if(state.over)later(()=>{if(dialogOpen())return;cue('medal');openOver();},1300);
    nudgeSound();return;
  }
  // Stamp first, then the score, then the driver's line, so each one reads on its own.
  later(()=>popScore(g),POLISH.popDelay);
  const say=(text,kind)=>later(()=>stamp(text,kind),POLISH.stampDelay);
  if(g.lastChance){say('LAST CHANCE!','bad');cue('lastchance');haptic('warning');}
  else if(g.saved){say('SAVED!','gold');confetti();cue('saved');}
  else if(g.verdict==='perfect'){say('BULLSEYE!','gold');confetti();cue('perfect');}
  else if(g.failedSave){say('OUT OF HEARTS','bad');cue('life');haptic('miss');}
  else if(g.lifeLost){say(g.wrongSide?'WRONG CALL':'WAY OFF','bad');cue('life');haptic('miss');}
  else if(g.good&&g.mult>1&&multiplier(g.streak-1)<g.mult){say('×'+g.mult+' COMBO!','gold');cue('streak');}
  else if(g.err===.5){say('SO CLOSE!','good');}
  else if(g.good&&g.streak>=3){say('STREAK '+g.streak,'good');}
  else if(g.good){say('NICE CALL','good');}
  // Every good call in a row rings a little higher.
  if(g.good)later(()=>cue('chime',g.streak-1),90);
  // Medals and a new best, measured against the score before this round.
  const prev=ctx.prevTotal??state.total-g.points,daily=state.mode==='daily';
  const m0=daily?0:medalIndex(prev),m1=daily?0:medalIndex(state.total);
  let slot=1;
  if(m1>m0)later(()=>{stamp(MEDALS[m1][0].toUpperCase()+' MEDAL!','gold');cue('medal');},POLISH.medalDelay*slot++);
  if(state.startBest>0&&prev<=state.startBest&&state.total>state.startBest)later(()=>{stamp('NEW BEST!','gold');confetti();cue('best');},POLISH.medalDelay*slot++);
  if(state.challenge&&prev<=state.challenge&&state.total>state.challenge)later(()=>{stamp('CHALLENGE BEATEN!','gold');confetti();cue('best');},POLISH.medalDelay*slot++);
  nudgeSound();
  if(g.peekGained&&slot===1)later(()=>stamp('+1 PEEK','good'),900);
  if(state.over)later(()=>{if(dialogOpen())return;cue(state.mode==='daily'?'medal':'gameover');openOver();},1300);
}

// What the driver shouts when the vehicle gets to the bridge.
const lines={
  crash:['!@#$%!','My deposit!','Not the cargo!','Who put that there?!','I\'m suing the bridge.','Totally meant that.','Mom, don\'t look!'],
  close:['WHEW!','My paint!','I felt that one.','Did it just... fit?','Hold your breath!'],
  roomy:['Easy peasy!','Like butter.','Could fit a giraffe.','Smooth as gravy.'],
  clear:['Nailed it!','Beep beep!','See ya, bridge!','Told ya.','Zoom zoom!']
};
function bubble(data){
  if($('fx').querySelector('.stamp'))return;
  const a=scene.cab();if(!a)return;
  const kind=data.inches<0?'crash':nearMiss(data)?'close':data.inches>=4?'roomy':'clear';
  const b=document.createElement('div');b.className='bubble'+(kind==='crash'?' shout':'');
  b.textContent=pick(lines[kind],state.round*5+(state.redo||0)+(state.seed>>>5));
  b.style.left=Math.min(78,Math.max(60,a.x*100))+'%';b.style.top=Math.max(34,a.y*100)+'%';fx(b,2000);
}
// Cartoon goo smacks into the "camera" and runs down the glass.
const goo=createGoo($('fx'));
const bloodSwitch=$('blood');
// Where the law asks for it (iOS 26.2 or later, new accounts in Texas for example), the app gets the
// player's age range from Apple. Under 13, or not shared there, cartoon blood stays off. The saved
// choice isn't touched, and nothing leaves the device.
let kidLock=false;
const bloodOn=()=>profile.blood&&!kidLock;
function syncBlood(){
  bloodSwitch.checked=bloodOn();
  bloodSwitch.disabled=kidLock;
  $('blood-note').hidden=!kidLock;
  setBloodEnabled(bloodOn());
  if(!bloodOn())goo.clear();
}
syncBlood();
window.ClearNative?.ageGate?.then(r=>{if(r?.kid){kidLock=true;syncBlood();}}).catch(()=>{});
bloodSwitch.addEventListener('change',()=>{
  profile.blood=bloodSwitch.checked;
  syncBlood();saveProfile(profile);
  scene.setLook({paint:look().paint});
});
function screenSplat(data){
  if(!reducedMotion()&&!document.hidden)goo.splash(data,bloodOn());
}

// ---- Teasing ----
// When a call is off, the bridge heckles you (and the quip line gets snarky).
const snark={
  scaredy:['It had {err} to spare. Scaredy-cat.','You called a crash on THAT? It had room for a sandwich.','Afraid of a bridge that wasn\'t even close?','Trust issues: confirmed.'],
  dreamer:['You said it\'d clear. The bridge said "lol."','Optimism: 10/10. Accuracy: in the ditch.','Bold of you to assume that would fit.','The beam has filed a restraining order.'],
  close:['Off by {err}. Close, but no trophy.','{err} off. Not bad. Not good either.','So close the bridge almost felt bad.','Off by {err}. Your tape measure is sighing.'],
  mid:['Off by {err}. That\'s a whole hot dog.','{err} off. Were you guessing or sneezing?','Off by {err}. Eyes open next time?','Off by {err}. Even the pigeons saw that one.'],
  way:['Off by {err}. Did you even look?','{err}?! My grandma eyeballs better. Blindfolded.','Off by {err}. That\'s not a guess, that\'s a cry for help.','Off by {err}. The bridge is laughing at you.']
};
function inchText(n){return distance(n)+'″';}
function tease(g,data){
  if(g.err<1)return null;
  const sign=n=>n>0?1:n<0?-1:0;
  let list;
  if(g.wrongSide)list=sign(state.guess)>sign(data.inches)?snark.dreamer:snark.scaredy;
  else list=g.err<2?snark.close:g.err<4?snark.mid:snark.way;
  return pick(list,state.round*11+(state.seed>>>7)).replace('{err}',inchText(g.err));
}
function heckle(text){
  if($('fx').querySelector('.stamp'))return;
  const a=scene.cab();if(!a)return;
  const b=document.createElement('div');b.className='bubble heckle';b.textContent=text;
  b.style.left=Math.min(70,Math.max(50,a.beamX*100))+'%';b.style.top=Math.min(56,Math.max(44,a.beamY*100+14))+'%';fx(b,2400);
}

// On pterodactyl rounds, hold the on-screen stamps until the snack is over (milliseconds after impact).
function afterBite(){return Math.round(crashReal(BITE_TIME+.15)*1000);}

// ---- Round flow ----
function nextRound(fromSlider=false){
  const keep=Number($('guess').value);
  audio.stop();attempt=null;
  state=advance(state);
  // Grabbing the slider to continue keeps it where your thumb is, so the drag carries straight on.
  if(fromSlider)state={...state,guess:keep};
  save();rollNext=true;paint();
}
function act(){
  if(rolling||dialogOpen())return;
  if(state.mode==='quick'){if(state.phase==='result'&&state.over)openOver();return;}
  if(state.phase==='result'){
    if(state.over){openOver();return;}
    nextRound();return;
  }
  const prevStreak=state.streak,prevTotal=state.total;
  state=settle(state);save();
  emit('settled',{state,data:currentRound(state)});
  if(state.over)emit('runend',{state});
  playAttempt(true,{prevStreak,prevTotal});
}
function playAttempt(live,ctx={}){
  const data={...currentRound(state),driveSeconds:PACES[profile.pace]};
  rolling=true;inspect(false);$('fx').replaceChildren();goo.clear();fxGen++;zoom(false);
  $('inspect').disabled=true;$('replay').hidden=true;$('action').disabled=true;$('guess').disabled=true;
  $('action').lastElementChild.textContent='Rolling…';
  attempt={data,started:performance.now(),reduced:reducedMotion()};
  syncAudio();
  const slow=closeCall(data)&&!reducedMotion();
  if(slow)later(()=>zoom(true),Math.max(0,data.driveSeconds*CLOSE.from*1000-60));
  // A streak going into this round earns a light trail behind the vehicle.
  const tk=look().trail,trail=live?(ctx.prevStreak>=8?(tk==='neon'?'fire':tk):ctx.prevStreak>=5?tk:null):null;
  scene.run(()=>{attempt=null;},()=>{
    if(data.surprise!=='ufo')shake();
    if(state.sound)audio.duck();
    if(data.surprise==='pterodactyl')later(()=>screenSplat(data),crashReal(BITE_TIME)*1000+40);
    else if(data.surprise==='ape'||data.inches<0&&!interrupted(data))later(()=>screenSplat(data),data.surprise==='ape'?60:120);
    if(data.surprise==='ufo')later(()=>screenSplat(data),650);
  },()=>{
    // Show the score the instant it reaches the bridge; the gag finishes behind it.
    rolling=false;paint(live,true);
    if(slow)later(()=>zoom(false),POLISH.zoomOut);
    if(live)celebrate(ctx);
    if(!data.quick&&!interrupted(data)){
      // Good calls get the driver's reaction; misses of 1.5″ or more get heckled from the bridge instead.
      const g=state.last,jab=live&&g&&g.err>=1.5?tease(g,data):null;
      later(()=>jab?heckle(jab):bubble(data),POLISH.bubbleDelay+(data.surprise==='pterodactyl'&&!reducedMotion()?afterBite():0));
    }
    if(live)releaseRewards(POLISH.rewardDelay+(data.surprise==='pterodactyl'&&!reducedMotion()?afterBite():0));
    // Quick Call keeps moving: the next bridge rolls in on its own after a right call.
    if(live&&state.mode==='quick'&&!state.over)scheduleQuickNext(data.inches<0?POLISH.quickCrashNext:POLISH.quickNext);
  },{guess:interrupted(data)||data.quick?null:state.guess,trail,driveSeconds:data.driveSeconds});
}
// ---- Quick Call ----
let quickNextTimer;
// Matches the rotate-note rule in style.css: phones held sideways cover the game.
const sideways=matchMedia('(orientation:landscape) and (max-height:500px) and (pointer:coarse)');
function scheduleQuickNext(delay=500){
  clearTimeout(quickNextTimer);
  if(state.mode!=='quick'||state.phase!=='result'||state.over||dialogOpen()||document.hidden||sideways.matches||rolling)return;
  quickNextTimer=setTimeout(()=>{
    if(state.mode==='quick'&&state.phase==='result'&&!state.over&&!dialogOpen()&&!document.hidden&&!sideways.matches&&!rolling)nextRound();
  },delay);
}
const qt={on:false,raf:0,left:0,total:0,last:0};
function quickStart(){
  if(qt.on)return;
  qt.on=true;qt.total=qt.left=quickTime(state.round)*1000;qt.last=performance.now();
  const tick=now=>{
    if(!qt.on)return;
    const dt=Math.max(0,now-qt.last);qt.last=Math.max(now,qt.last);
    // The clock pauses while a menu is open, the page is hidden or the phone is sideways.
    if(document.hidden||dialogOpen()||sideways.matches||rolling){
      qt.raf=requestAnimationFrame(tick);
      return;
    }
    qt.left-=dt;
    const u=Math.max(0,qt.left/qt.total);
    $('qbar').style.transform='scaleX('+u.toFixed(3)+')';$('quick-row').classList.toggle('late',u<.3);
    const label=$('estimate').firstChild,seconds=(Math.max(0,qt.left)/1000).toFixed(1);
    if(label.textContent!==seconds)label.textContent=seconds;
    if(qt.left<=0){quickStop();quickAct(null);return;}
    qt.raf=requestAnimationFrame(tick);
  };
  qt.raf=requestAnimationFrame(tick);
}
function quickStop(){qt.on=false;cancelAnimationFrame(qt.raf);}
function quickAct(choice){
  if(state.mode!=='quick'||rolling||state.phase!=='guess'||dialogOpen()||document.hidden||sideways.matches)return;
  quickStop();
  const prevStreak=state.streak,prevTotal=state.total;
  state=settleQuick(state,choice);save();
  for(const b of [$('q-hit'),$('q-clear')])b.disabled=true;
  if(choice)$(choice==='hit'?'q-hit':'q-clear').classList.add('picked');
  emit('quick',{state});
  if(state.over)emit('runend',{state});
  playAttempt(true,{prevStreak,prevTotal});
}
$('quick-continue').addEventListener('click',()=>{if(state.phase==='result'&&!rolling)state.over?openOver():nextRound();});
document.addEventListener('close',()=>{qt.last=performance.now();scheduleQuickNext();},true);
document.addEventListener('visibilitychange',()=>{qt.last=performance.now();scheduleQuickNext();});
sideways.addEventListener('change',()=>{qt.last=performance.now();scheduleQuickNext();});
$('q-hit').addEventListener('click',()=>quickAct('hit'));
$('q-clear').addEventListener('click',()=>quickAct('clear'));

// ---- Game over and sharing ----
let overRun=null;
function grid(s){const h=s.history.slice(-(s.round)),rows=[];for(let i=0;i<h.length;i+=5)rows.push([...h.slice(i,i+5)].map(c=>emoji[c]).join(''));return rows;}
function shareText(s){
  const n=v=>v.toLocaleString('en-US');
  if(s.mode==='trip')return 'Will It Clear? Road Trip · Route '+s.route+' 🛣️\n★ '+tripStars(s)+' of '+TRIP_BRIDGES*3+'\n'+[...(s.stars||'')].map(c=>starEmoji[c]).join('');
  if(s.mode==='quick')return 'Will It Clear? Quick Call ⚡\n'+n(s.total)+' calls in a row\n'+grid(s).join('\n');
  if(s.mode==='daily'){const st=dayStreak(profile);return 'Will It Clear? Daily #'+s.daily+' 🚚🌉\n'+n(s.total)+' pts'+(st>1?' · 🔥 '+st+'-day streak':'')+'\n'+grid(s).join('\n');}
  const mi=medalIndex(s.total);
  return 'Will It Clear? 🚚🌉\n'+n(s.total)+' pts'+(mi>=0?' · '+MEDALS[mi][0]+' medal':'')+' · '+s.round+' rounds · best streak '+s.bestStreak+'\n'+grid(s).join('\n');
}
// The game's own address for share links. Inside Claude's artifact frame, use the artifact page if the browser reveals it.
// The app has no web address of its own, so its links open the web version, where a friend can play the same bridges.
const WEB_HOME='https://jr8y64bfd8-stack.github.io/stack-dimes/will-it-clear-arcade/';
function shareBase(){
  if(NATIVE)return WEB_HOME;
  const here=location.protocol.startsWith('http')?location.origin+location.pathname:'';
  if(window.top===window.self)return here;
  const ref=document.referrer||'';
  if(/^https:\/\/claude\.ai\/.+/.test(ref))return ref.split('#')[0].split('?')[0];
  return /^https:\/\/claude\.ai\/?$/.test(ref)?'':here;
}
// ---- First-time hints ----
function storeGet(k){try{return localStorage.getItem(k);}catch{return '1';}}
function storeSet(k){try{localStorage.setItem(k,'1');}catch{}}
function nudgeSound(){
  if(state.sound||storeGet(POLISH.soundNudgeKey))return;
  storeSet(POLISH.soundNudgeKey);
  const b=$('sound');b.classList.remove('nudge');void b.offsetWidth;b.classList.add('nudge');setTimeout(()=>b.classList.remove('nudge'),4200);
}

const dailyQuips=[[1500,'Bridge inspectors everywhere just stood up and clapped.'],[1000,'Solid day on the road. Same time tomorrow?'],[600,'Not bad. The bridges will be back tomorrow.'],[0,'Tomorrow\'s bridges are already nervous. Or relieved.']];
// Same colors as the other modes: 3 stars 🎯, 2 🟩, 1 🟨, none 🟥.
const starEmoji=['🟥','🟨','🟩','🎯'];
const tripQuips=[[27,'Flawless. The route signs are saluting you.'],[20,'Smooth trip. A few more stars are out there.'],[12,'Bumpy ride. The route will be here tomorrow.'],[0,'Pack snacks and try that route again.']];
const quickQuips=[[25,'Fast hands, faster eyes.'],[15,'Lightning reflexes.'],[8,'Quick! But the clock was quicker.'],[0,'The clock wins this round.']];
let overNext=null;
function openOver(s=state){
  if($('over').open)return;
  if(s===state&&s.over&&s.payout===undefined){finishRun(true);s=state;}
  overRun=s;
  const mode=modeOf(s),daily=mode==='daily',trip=mode==='trip',quick=mode==='quick',n=v=>v.toLocaleString('en-US'),h=s.history.slice(-(s.round));
  const box=$('over');box.classList.toggle('daily',daily);box.classList.toggle('trip',trip);box.classList.toggle('quick',quick);
  $('over-title').textContent=daily?'DAILY #'+s.daily:trip?'ROUTE '+s.route:quick?'QUICK CALL':'GAME OVER';
  $('over-score').textContent=n(scoreOf(s));
  $('over-score-label').textContent=trip?'STARS':quick?'CALLS IN A ROW':'FINAL SCORE';
  $('over-rounds-label').textContent=daily||trip?'BRIDGES':'ROUNDS';$('over-rounds').textContent=s.round;
  $('over-streak-label').textContent=quick?'BEST EVER':'BEST STREAK';$('over-streak').textContent=quick?Math.max(profile.quick.best,s.total):s.bestStreak;
  $('over-perfect-label').textContent=trip?'3-STAR CALLS':quick?'LAST CLOCK':'PERFECT';
  $('over-perfect').textContent=trip?[...(s.stars||'')].filter(c=>c==='3').length:quick?quickTime(s.round).toFixed(1)+'s':[...h].filter(c=>c==='P').length;
  // Road Trip celebrates new stars; everything else celebrates a new best.
  const pay=s.payout??profile.receipts[receiptKey(s)]??0;
  const fresh=pay>0,newBest=!trip&&s.total>s.startBest&&s.total>0;
  $('over-best').textContent=trip?'+'+n(pay/2)+' NEW STARS!':'NEW BEST!';
  $('over-best').hidden=trip?!fresh:!newBest;
  // Bolts earned by this run.
  $('over-pay').hidden=!fresh;
  if(fresh){const i=document.createElement('i');icon(i,'bolt');const t=document.createElement('span'),b=document.createElement('b');b.textContent='+'+n(pay);t.append(b,' bolts earned · '+n(profile.bolts)+' total');$('over-pay').replaceChildren(i,t);}
  const target=$('over-target');target.classList.remove('win');target.hidden=true;
  overNext=null;
  const dn=dailyNumber(),dBusy=readDaily()?.daily===dn,dailyLabel=(dBusy?'Resume Daily Run #':'Daily Run #')+dn+(dBusy?'':' is ready');
  let nextLabel=dailyDone(profile)?null:dailyLabel,nextIcon='calendar';
  if(!dailyDone(profile))overNext=startDaily;
  if(daily){
    // The Daily Run shows your day streak and when the next one unlocks.
    const st=dayStreak(profile);
    const goal=dailyTarget(profile,s.daily);
    if(goal!==null&&profile.daily.results[s.daily]?.won){
      target.hidden=false;target.classList.add('win');
      target.textContent='Target reached · +'+DAILY_BONUS+' bolts included';
    }else if(goal!==null&&s.total<goal){
      target.hidden=false;target.textContent=n(goal-s.total)+' points short of your target.';
    }
    icon($('medal-icon'),'flame');$('medal-icon').classList.remove('none');
    $('medal-name').textContent=st>1?st+'-day streak!':'Day streak: 1';
    $('medal-next').textContent='Next daily in '+countdown(msToNextDaily());
    $('over-quip').textContent=dailyQuips.find(([at])=>s.total>=at)[1];
    nextLabel=null;overNext=null;
  }else if(trip){
    const r=s.route,best=routeStars(profile,r),next=r<TRIP_ROUTES&&routeOpen(profile,r+1);
    icon($('medal-icon'),'star');$('medal-icon').classList.remove('none');
    $('medal-name').textContent='Route best: '+best+'/'+TRIP_BRIDGES*3;
    $('medal-next').textContent=r<TRIP_ROUTES?(next?'Route '+(r+1)+' is open':'Route '+(r+1)+' needs more stars'):'Final route!';
    $('over-quip').textContent=tripQuips.find(([at])=>tripStars(s)>=at)[1];
    nextLabel=next?'Next: Route '+(r+1)+' · '+locations[r]:'All Road Trip routes';nextIcon='pin';
    overNext=next?()=>startTrip(r+1):()=>hub.trips();
  }else if(quick){
    icon($('medal-icon'),'flame');$('medal-icon').classList.remove('none');
    $('medal-name').textContent='Best: '+n(Math.max(profile.quick.best,s.total))+' in a row';
    $('medal-next').textContent='Clock got down to '+quickTime(s.round).toFixed(1)+'s';
    const gap=profile.quick.best-s.total;
    if(!newBest&&gap>0&&gap<=3){target.hidden=false;target.textContent='So close! Just '+gap+' short of your best.';}
    $('over-quip').textContent=quickQuips.find(([at])=>s.total>=at)[1];
  }else{
    // Medal earned, and how far it is to the next one.
    const mi=medalIndex(s.total),next=MEDALS[mi+1];
    icon($('medal-icon'),mi>=0?'medal'+'BSGP'[mi]:'medalB');$('medal-icon').classList.toggle('none',mi<0);
    $('medal-name').textContent=mi>=0?MEDALS[mi][0]+' medal':'No medal yet';
    $('medal-next').textContent=next?n(next[1]-s.total)+' pts to '+next[0]:'Top tier!';
    if(s.challenge){
      const diff=s.total-s.challenge;target.hidden=false;target.classList.toggle('win',diff>0);
      target.textContent=diff>0?'Challenge beaten by '+n(diff)+'!':diff===0?'Tied the challenge. So close!':n(-diff)+' pts short of the challenge.';
    }else{
      // A near-miss on your best gets called out, so the next run feels within reach.
      const gap=s.best-s.total;
      target.hidden=newBest||!(gap>0&&gap<=Math.max(150,s.best*.2));
      target.textContent='So close! Just '+n(gap)+' pts from your best.';
    }
    $('over-quip').textContent=pick(overQuips,s.seed+s.round);
  }
  const shift=shiftStatus(profile),today=shift.counts[shift.index];
  const left=3-shift.stamps;
  $('over-shift').textContent=left<=0?'★ Night Shift · Weekly bonus earned':
    today<3?'★ Night Shift · '+today+'/3 today · '+shift.stamps+'/3 stamps':
    '★ Night Shift · '+left+' more '+(left===1?'day':'days')+' for the bonus';
  if(left>6-shift.index&&today===3)$('over-shift').textContent='★ Night Shift · New week on Monday';
  $('again-label').textContent=daily?'Arcade':trip?'Retry route':'Play again';icon($('again').firstElementChild,daily?'heart':'retry');
  $('over-next').hidden=!nextLabel;if(nextLabel){$('over-next-label').textContent=nextLabel;icon($('over-next').firstElementChild,nextIcon);}
  $('share-status').textContent='';$('share-copy').hidden=true;
  const marks=trip?[...(s.stars||'')].map(c=>starEmoji[c]):[...h].map(c=>emoji[c]);
  $('over-grid').replaceChildren(...marks.map((t,i)=>{const e=document.createElement('span');e.textContent=t;e.style.animationDelay=(.45+i*POLISH.gridStagger/1000)+'s';return e;}));
  [...box.querySelectorAll('.over-head,.over-score,.over-pay,.over-medal,.over-target,.over-stats,.over-quip,.over-actions,.over-next')].forEach((el,i)=>el.style.animationDelay=(i*POLISH.overStagger/1000)+'s');
  audio.muffle(true);
  // The share picture is drawn once the results have settled in, so it never stutters the count-up.
  setTimeout(()=>{if(box.open&&overRun===s)prepareCard(s);},1200);
  box.showModal();$('again').focus();hub.raise();
  // The final score counts up from zero.
  if(!reducedMotion()){const target=scoreOf(s),t0=performance.now();(function tick(now){const u=Math.min(1,(now-t0)/900);$('over-score').textContent=Math.round(target*(1-(1-u)**3)).toLocaleString('en-US');if(u<1&&box.open)requestAnimationFrame(tick);})(t0);}
}
// ---- Share card ----
let cardFile=null,cardFor=null;
function cardResult(s){
  const mode=modeOf(s),n=v=>v.toLocaleString('en-US'),h=s.history.slice(-s.round);
  if(mode==='trip')return {title:'Road Trip · Route '+s.route,score:String(tripStars(s)),unit:'STARS OF '+TRIP_BRIDGES*3,history:[...(s.stars||'')].map(c=>'XOGP'[c]||'X').join(''),lines:['Every bridge, rated in stars']};
  if(mode==='quick')return {title:'Quick Call',score:n(s.total),unit:'CALLS IN A ROW',history:h,lines:['Best ever '+n(Math.max(profile.quick.best,s.total))]};
  if(mode==='daily'){const st=dayStreak(profile);return {title:'Daily Run #'+s.daily,score:n(s.total),unit:'POINTS',history:h,lines:[st>1?st+'-day streak':'Ten bridges, the same for everyone']};}
  const mi=medalIndex(s.total);
  return {title:'Arcade run',score:n(s.total),unit:'POINTS',history:h,lines:[(mi>=0?MEDALS[mi][0]+' medal · ':'')+s.round+' bridges · best streak '+s.bestStreak]};
}
async function prepareCard(s){
  cardFile=null;cardFor=s;
  // Only devices that can share a picture need one.
  if(!navigator.canShare)return;
  try{
    const blob=await renderCard(cardResult(s),themeKey());
    if(cardFor!==s||!blob)return;
    const file=new File([blob],'will-it-clear.png',{type:'image/png'});
    if(navigator.canShare({files:[file]}))cardFile=file;
  }catch{}
}
$('share').addEventListener('click',async()=>{
  // Arcade shares carry a challenge link: friends who open it get the same bridges and your score to beat.
  const s=overRun||state,base=shareBase(),dare=modeOf(s)==='arcade'&&s.total>0;
  const pool=poolMask(s.extras);
  const link=base&&(dare?base+'#c-'+s.seed.toString(36)+'-'+s.total.toString(36)+(pool?'-'+pool.toString(16):''):base);
  const text=shareText(s)+(dare&&link?'\nCan you beat it? Same bridges:':'');
  try{
    if(navigator.share){
      const payload={title:'Will It Clear?',text,url:link||undefined};
      if(cardFile&&cardFor===s&&navigator.canShare?.({files:[cardFile]}))payload.files=[cardFile];
      await navigator.share(payload);$('share-status').textContent='Shared!';return;
    }
  }catch(e){if(e?.name==='AbortError')return;}
  try{await navigator.clipboard.writeText(text+(link?'\n'+link:''));$('share-status').textContent=dare&&link?'Copied! The link dares friends to beat you.':'Copied to clipboard!';}
  catch{
    const field=$('share-copy');field.value=text+(link?'\n'+link:'');field.hidden=false;field.focus();field.select();
    $('share-status').textContent='Select and copy your result.';
  }
});
function newRun(seed=newSeed(),challenge=0,pool=0){
  rolling=false;attempt=null;audio.stop();
  state=fresh(seed,arcade.best,state.sound,0,state.music!==false);
  if(challenge){state.challenge=challenge;if(pool)state.extras=poolFromMask(pool);}else state=withExtras(state);
  quickStop();shownScore=0;shownLives=MAX_LIVES;
  if(profile.active!=='arcade'){profile.active='arcade';saveProfile(profile);}
  save();rollNext=true;paint();musicFollow();hub.badge();
}
$('again').addEventListener('click',()=>{
  $('over').close();
  const run=overRun||state,m=modeOf(run);
  // From the Daily results, "Arcade" goes back to your run, or starts a new one if it's finished.
  if(m==='daily'){arcade.over?newRun():switchTo(arcade);}
  else if(m==='trip')switchTo(freshTrip(run.route,state.sound,state.music!==false));
  else if(m==='quick')switchTo(freshQuick(newSeed(),profile.quick.best,state.sound,state.music!==false));
  else newRun();
});
$('over-next').addEventListener('click',()=>{$('over').close();overNext?.();});
// The music comes back up from under water when the results close.
$('over').addEventListener('close',()=>audio.muffle(false));

// ---- Modes: Arcade and the Daily Run ----
// Switching waits for the current drive to finish.
function idle(fn){if(rolling)setTimeout(()=>idle(fn),120);else fn();}
function switchTo(next){
  idle(()=>{
    audio.stop();attempt=null;
    state={...next,sound:state.sound,music:state.music!==false};shownScore=scoreOf(state);shownLives=state.lives;
    profile.active=modeOf(state);saveProfile(profile);quickStop();
    save();rollNext=true;paint();musicFollow();hub.badge();
  });
}
function startDaily(){
  const n=dailyNumber();
  if(dailyDone(profile)){showDailyResults();return;}
  if(state.mode==='daily'&&state.daily===n)return;
  const d=readDaily();
  switchTo(d&&d.daily===n&&!d.over?d:freshDaily(n,profile.daily.best,state.sound,state.music!==false));
}
function showDailyResults(){
  const n=dailyNumber(),d=state.mode==='daily'?state:readDaily(),r=profile.daily.results[n];
  if(d&&d.daily===n&&d.over){openOver(d);return;}
  if(r)openOver({...freshDaily(n),total:r.score,best:r.score,startBest:r.score,history:r.grid,round:DAILY_ROUNDS,bestStreak:r.streak,over:true,phase:'result'});
}
function startTrip(r){
  if(full.locked('trip')){full.open('trip',()=>startTrip(r));return;}
  if(!routeOpen(profile,r))return;
  const t=state.mode==='trip'?state:readMode('trip');
  switchTo(t&&t.route===r&&!t.over?t:freshTrip(r,state.sound,state.music!==false));
}
function startQuick(){
  if(full.locked('quick')){full.open('quick',startQuick);return;}
  const q=state.mode==='quick'?state:readMode('quick');
  switchTo(q&&!q.over?q:freshQuick(newSeed(),profile.quick.best,state.sound,state.music!==false));
}
// ---- Installable app (works when the game has its own web address, not inside Claude's preview) ----
let installPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;});
window.addEventListener('appinstalled',()=>{installPrompt=null;});
function canInstall(){
  if(NATIVE)return false; // Already an app.
  if(document.documentElement.hasAttribute('data-portable')||window.top!==window.self||matchMedia('(display-mode: standalone)').matches||navigator.standalone)return false;
  if(installPrompt)return 'prompt';
  // iPad Safari calls itself a Mac, so a touch screen gives it away.
  if(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1||/ipad/i.test(navigator.userAgent))return 'ipad';
  return /iphone|ipod/i.test(navigator.userAgent)?'ios':false;
}
try{
  const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&!location.search.includes('sw');
  if(!document.documentElement.hasAttribute('data-portable')&&/^https?:$/.test(location.protocol)&&'serviceWorker' in navigator&&window.isSecureContext&&window.top===window.self&&!local)navigator.serviceWorker.register('sw.js').catch(()=>{});
}catch{}
function openGuide(){$('reset-confirm').hidden=true;$('reset').hidden=false;$('guide').showModal();}

// ---- Menu, rewards and pop-ups ----
const hub=createHub({profile,
  runs:()=>({arcade,daily:state.mode==='daily'?state:readDaily(),trip:state.mode==='trip'?state:readMode('trip'),quick:state.mode==='quick'?state:readMode('quick')}),
  actions:{
    arcade:()=>{hub.close();if(arcade.over){openOver(arcade);return;}if(modeOf(state)!=='arcade')switchTo(arcade);},
    trip:r=>startTrip(r),
    quick:()=>{hub.close();startQuick();},
    rush:()=>{hub.close();launchRush();},
    look:()=>{scene.setLook({paint:look().paint});applyTheme();title.retheme();},
    hear:k=>audio.horn(k),
    install:async()=>{if(!installPrompt)return;installPrompt.prompt();try{await installPrompt.userChoice;}catch{}installPrompt=null;hub.refresh();},
    daily:()=>{hub.close();startDaily();},
    challenge:()=>{hub.close();offerChallenge(true);},
    guide:()=>{hub.close();openGuide();},
    unlock:mode=>{hub.close();full.open(mode);}
  },
  sound:kind=>cue('chime',kind==='ach'?12:kind==='bonus'||kind==='rank'?14:9),canInstall,full});
const sideGames=createSideGames({
  pace:()=>PACES[profile.pace],
  playAudio:(data)=>{if(state.sound&&!document.hidden){const start=performance.now();audio.round(data,()=>(performance.now()-start)/1000,reducedMotion(),look().horn);}},
  stopAudio:()=>audio.stop()
});
let rushRewards=null;
const openRush=createRush({
  profile,look,cue,
  play:data=>{
    if(!state.sound||document.hidden)return;
    const start=performance.now();
    audio.round(data,()=>(performance.now()-start)/1000,reducedMotion(),look().horn);
  },
  stop:()=>audio.stop(),
  level:chain=>chain===null?setContext('play'):audio.musicLevel(Math.min(3,1+chain)),
  // The record is saved as the last beam stops; its rewards wait for that truck to arrive.
  finish:result=>{rushRewards=onRush(profile,result);hub.badge();},
  reveal:()=>{if(rushRewards){reward(rushRewards,true);rushRewards=null;}}
});
function launchRush(){
  idle(()=>{
    if(dialogOpen())return;
    if(full.locked('rush')){full.open('rush',launchRush);return;}
    attempt=null;audio.stop();setContext('rush');openRush();
  });
}
$('launch-rush').addEventListener('click',launchRush);
function launchSide(mode){idle(()=>{if(dialogOpen())return;if(full.locked(mode)){full.open(mode,()=>launchSide(mode));return;}attempt=null;audio.stop();sideGames.open(mode);});}
// A small lock on the front-screen buttons for modes that need the Full Game.
function markLocks(){for(const [id,mode] of [['launch-duel','duel'],['launch-rush','rush']]){const b=$(id),on=full.locked(mode);b.classList.toggle('paid',on);if(on)b.setAttribute('aria-label',PAID[mode]+', part of the Full Game');else b.removeAttribute('aria-label');}}
markLocks();
$('launch-duel').addEventListener('click',()=>launchSide('duel'));
$('launch-reel').addEventListener('click',()=>launchSide('reel'));
$('launch-daily').addEventListener('click',()=>idle(()=>{if(!dialogOpen())startDaily();}));
const pace=$('drive-pace');pace.value=profile.pace;
pace.addEventListener('change',()=>{profile.pace=pace.value==='scenic'?'scenic':'fast';saveProfile(profile);});
scene.setLook({paint:look().paint});
$('menu').addEventListener('click',()=>hub.open());
// Rewards are worked out when you lock in, but only pop up once the result is on screen.
let pending=[];
function reward(list,now=false){
  if(!list?.length)return;
  if(now){list.forEach(r=>hub.toast(r));hub.badge();}else pending.push(...list);
}
function releaseRewards(delay){
  if(!pending.length)return;
  const list=pending;pending=[];
  setTimeout(()=>{list.forEach(r=>hub.toast(r));hub.badge();},delay);
}
events.addEventListener('settled',e=>{
  reward(onSettled(profile,e.detail.state,e.detail.data));
  const clip=sideGames.collect(e.detail.data);
  if(clip)reward([{kind:'info',icon:'retry',label:'CRASH REEL',title:clip}]);
});
function finishRun(immediate=false){
  if(state.payout!==undefined)return;
  const rewards=onRunEnd(profile,state);
  state={...state,payout:profile.receipts[receiptKey(state)]??0};save();
  reward(rewards,immediate);
}
events.addEventListener('runend',()=>finishRun());
events.addEventListener('bonk',()=>reward(onBonk(profile),true));
events.addEventListener('quick',e=>{
  reward(onQuick(profile,e.detail.state));
  const clip=sideGames.collect(currentRound(e.detail.state));
  if(clip)reward([{kind:'info',icon:'retry',label:'CRASH REEL',title:clip}]);
});

// ---- Challenge links: #c-<seed>-<score>, both in base 36 ----
function readChallenge(){
  const m=/^#c-([0-9a-z]{1,7})-([0-9a-z]{1,11})(?:-([0-9a-f]))?$/i.exec(location.hash||'');if(!m)return null;
  const seed=parseInt(m[1],36),target=parseInt(m[2],36);
  return seed<=4294967295&&Number.isSafeInteger(target)&&target>0?{seed:seed>>>0,target,pool:parseInt(m[3]||'0',16)}:null;
}
function takeChallenge(){
  const c=readChallenge();if(!c)return;
  try{history.replaceState(null,'',location.pathname+location.search);}catch{}
  profile.challenge=c;saveProfile(profile);hub.badge();offerChallenge(false);
}
function offerChallenge(fromHub){
  const c=profile.challenge;if(!c)return;
  $('ch-target').textContent=c.target.toLocaleString('en-US');
  const busy=!arcade.over&&(arcade.round>1||arcade.total>0);
  $('ch-note').hidden=!busy;
  $('ch-note').textContent='Starting it ends your current Arcade run (round '+arcade.round+', '+arcade.total.toLocaleString('en-US')+' pts). Your best score stays saved.';
  $('ch-drop').hidden=!fromHub;
  idle(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();$('challenge').showModal();});
}
$('ch-accept').addEventListener('click',()=>{
  const c=profile.challenge;$('challenge').close();if(!c)return;
  profile.challenge=null;saveProfile(profile);newRun(c.seed,c.target,c.pool);
  hub.toast({kind:'info',icon:'trophy',label:'CHALLENGE ON',title:'Beat '+c.target.toLocaleString('en-US')});
});
$('ch-later').addEventListener('click',()=>$('challenge').close());
$('ch-drop').addEventListener('click',()=>{profile.challenge=null;saveProfile(profile);$('challenge').close();hub.badge();});
window.addEventListener('hashchange',takeChallenge);

// ---- Tap the ape ----
function tryBonk(e){
  if(rolling||state.phase!=='result'||!state.last?.voided||state.last.bonked)return;
  if(currentRound(state).surprise!=='ape'||!scene.hitApe(e.clientX,e.clientY))return;
  const gain=state.mode!=='daily'&&state.lives<MAX_LIVES;
  state=bonkApe(state);save();scene.bonk();hearts(true);cue('bonk');
  emit('bonk',{state});
  haptic('bonk');
  const r=$('view').getBoundingClientRect(),pow=document.createElement('div');
  pow.className='pow';pow.textContent='BONK!';pow.style.left=(e.clientX-r.left)+'px';pow.style.top=(e.clientY-r.top)+'px';fx(pow,900);
  stamp(gain?'+½ HEART':'BONK!','good');
  verdict(state.last,currentRound(state));
  $('announcer').textContent=gain?'Bonk! Half a heart back. '+state.lives+' hearts.':'Bonk! Your hearts are already full.';
}
$('view').addEventListener('pointerdown',tryBonk);

// ---- Controls ----
$('inspect').addEventListener('click',()=>{
  if(!$('lens').hidden){inspect(false);return;}
  if(state.phase==='guess'&&!state.peeked){
    if(state.peeks<=0){const b=$('inspect');b.classList.remove('nope');void b.offsetWidth;b.classList.add('nope');$('announcer').textContent='No peeks left. Build a 5-call streak to earn one.';return;}
    state={...state,peeks:state.peeks-1,peeked:true};save();peeksBadge();emit('peek',{state});
  }
  inspect(true);
});
$('replay').addEventListener('click',()=>{
  if(!rolling&&state.phase==='result'&&hasIncident(currentRound(state)))playAttempt(false);
});
// Drag to continue: touching the slider after a result rolls in the next bridge.
$('gauge').addEventListener('pointerdown',()=>{
  if(state.phase!=='result'||rolling||state.over||dialogOpen())return;
  nextRound(true);
},{capture:true});
$('guess').addEventListener('input',()=>{
  if(rolling||state.phase!=='guess')return;
  const v=Number($('guess').value);if(v===state.guess)return;
  state={...state,guess:v};showGuess();
  clearTimeout(guessTimer);guessTimer=setTimeout(save,120);
  if(state.sound)audio.tick(v);haptic('tick');
});
$('guess').addEventListener('change',flushGuess);
const wrap=$('guess').parentElement;
$('guess').addEventListener('pointerdown',()=>wrap.classList.add('dragging'));
for(const ev of ['pointerup','pointercancel','blur'])$('guess').addEventListener(ev,()=>wrap.classList.remove('dragging'));
$('action').addEventListener('click',act);
$('sound').addEventListener('click',()=>{
  state={...state,sound:!state.sound};chooseSound(state.sound);save();soundButton();musicButton();session();
  if(state.sound&&!attempt)audio.ping();else syncAudio();
  syncMusic();refreshDeck();
});
// Turning music on while everything is muted turns sound on too.
function setMusic(on){
  if(on&&!state.sound)chooseSound(true);
  state={...state,music:on,sound:on?true:state.sound};save();soundButton();musicButton();session();
  syncMusic();refreshDeck();
}
$('music').addEventListener('click',()=>setMusic(!(state.music!==false&&state.sound)));
// ---- Tape deck buttons (Menu → Play) ----
$('deck-play').addEventListener('click',()=>{cue('tape');setMusic(!musicWanted());});
$('deck-prev').addEventListener('click',()=>{cue('tape');tapeStep(-1);if(!musicWanted())setMusic(true);});
$('deck-next').addEventListener('click',()=>{cue('tape');tapeStep(1);if(!musicWanted())setMusic(true);});
$('deck-mode').addEventListener('click',()=>{cue('tape');profile.tape.mode=profile.tape.mode==='radio'?'loop':'radio';saveProfile(profile);refreshDeck();});
const crtSwitch=$('crt');crtSwitch.checked=profile.crt;
crtSwitch.addEventListener('change',()=>{profile.crt=crtSwitch.checked;saveProfile(profile);applyTheme();});
// Browsers only start audio after a tap, so a returning player's music starts on their first touch.
document.addEventListener('pointerdown',()=>{if(!title.isOpen&&musicWanted())syncMusic();},{once:true,capture:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)flushGuess();syncAudio();syncMusic();});
window.addEventListener('pageshow',e=>{
  if(e.persisted){qt.last=performance.now();syncAudio();syncMusic();scheduleQuickNext();}
});
window.addEventListener('pagehide',()=>{flushGuess();audio.stop();audio.music(false);});
$('resume').addEventListener('click',()=>$('guide').close());$('reset').addEventListener('click',()=>{$('reset').hidden=true;$('reset-confirm').hidden=false;$('cancel-reset').focus();});
$('cancel-reset').addEventListener('click',()=>{$('reset-confirm').hidden=true;$('reset').hidden=false;$('reset').focus();});
$('do-reset').addEventListener('click',()=>{newRun();$('guide').close();});
$('guide').addEventListener('click',e=>{if(e.target===$('guide')){const r=$('guide').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('guide').close();}});
document.addEventListener('keydown',e=>{
  if(dialogOpen()||rolling||e.altKey||e.ctrlKey||e.metaKey)return;
  if(state.mode==='quick'){
    if(!e.repeat&&state.phase==='guess'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();quickAct(e.key==='ArrowLeft'?'hit':'clear');}
    else if(e.code==='Space'&&state.over){e.preventDefault();act();}
    return;
  }
  if(e.code==='Space'&&!e.repeat&&(document.activeElement?.tagName!=='BUTTON'||document.activeElement===$('action'))){e.preventDefault();act();return;}
  if(!['ArrowRight','ArrowLeft'].includes(e.key))return;
  // Arrow keys after a result roll in the next bridge too (the slider's own key handling then moves it).
  if(state.phase==='result'){if(state.over)return;nextRound(true);}
  if(e.target===$('guess'))return;
  e.preventDefault();$('guess').value=Math.min(6,Math.max(-6,state.guess+(e.key==='ArrowRight'?.5:-.5)));$('guess').dispatchEvent(new Event('input'));
});
window.addEventListener('storage',e=>{
  if(e.key===PROFILE_KEY){Object.assign(profile,loadProfile());syncBlood();hub.badge();return;}
  if(e.key===SAVE_KEY){const a=read();if(a)arcade=a;}
  if(e.key!==keyFor(state.mode))return;
  const saved=modeOf(state)==='arcade'?read():readMode(state.mode);
  if(saved){clearTimeout(guessTimer);guessTimer=null;rolling=false;attempt=null;audio.stop();quickStop();state=saved;shownScore=scoreOf(state);shownLives=state.lives;paint();}
});
// ---- Title screen ----
const title=createTitle({dialog:$('title'),canvas:$('title-art'),theme:themeKey,reduced:reducedMotion,onStart:fromTitle,
  onClose:()=>{if(musicContext==='title')setContext('play');}});
function titleLabels(){
  const s=state,mode=modeOf(s),busy=!s.over&&(s.round>1||s.total>0);
  $('title-start-label').textContent=!busy?'PRESS START':'CONTINUE · '+(mode==='daily'?'DAILY '+s.round+'/'+DAILY_ROUNDS:mode==='trip'?'ROUTE '+s.route:mode==='quick'?'QUICK CALL':'ROUND '+s.round);
  const hi=Math.max(arcade.best||0,profile.stats.arcadeBest||0);
  $('title-hi').textContent=hi?'HI-SCORE '+hi.toLocaleString('en-US'):'HOW LOW CAN YOU GO?';
  const on=state.sound;
  $('title-sound').setAttribute('aria-pressed',String(on));$('title-sound-label').textContent=on?'SOUND ON':'SOUND OFF';
  icon($('title-sound').firstElementChild,on?'volume':'mute');
  $('title-daily-label').textContent=dailyDone(profile)?'DAILY ✓':'DAILY RUN';
}
function fromTitle(choice){
  save();cue('start');
  setContext('play');
  // The tape starts as the warp clears, so the start chord rings on its own first.
  setTimeout(()=>{if(musicWanted())syncMusic();refreshDeck();},reducedMotion()?0:450);
  setTimeout(()=>{
    if(choice==='daily')startDaily();
    takeChallenge();nudgeSound();
  },reducedMotion()?0:700);
}
$('title-start').addEventListener('click',()=>title.start('play'));
$('title-daily').addEventListener('click',()=>title.start('daily'));
$('title-sound').addEventListener('click',()=>{
  state={...state,sound:!state.sound};chooseSound(state.sound);save();session();soundButton();musicButton();titleLabels();
  if(state.sound){audio.ping();syncMusic();}else audio.music(false);
  refreshDeck();
});
// Tapping the attract screen wakes the cabinet: the title theme comes on. (A click, because
// iPhones only let sound start from a finished tap.)
$('title').addEventListener('click',e=>{if(!e.target.closest('button')&&musicWanted())syncMusic();});
saveProfile(profile);save();paint();hub.badge();refreshDeck();titleLabels();
// A friend's challenge link, or ?play, skips straight to the game.
if(location.hash.startsWith('#c-')||new URLSearchParams(location.search).has('play')){setContext('play');takeChallenge();}
else title.open();
