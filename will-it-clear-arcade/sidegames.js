// Two local experiences. Duel calls and clip playback never settle a solo round.
import {roundData,flyingLoo,canOpener,locations,vehicles} from './engine.js';
import {makeScene} from './art.js';
import {gags,canGags,looGag} from './crash.js';
import {surpriseGags} from './surprises.js';

const $=id=>document.getElementById(id);
const DUEL_KEY='will-it-clear.duel.v1';
const REEL_KEY='will-it-clear.reel.v1';
const bridges=[2,5,8,11,15];
const count=bridges.length;
const clips=[
  ['loo','Still occupied!','Catch the flying portable toilet.'],
  ['roof','Tin opener','Catch a roof peeling back.'],
  ['sewage','Spill on aisle two','Catch the Number Two semi crashing.'],
  ['ice','Brain freeze','Catch the ice cream truck crashing.'],
  ['cement','Wet cement','Catch the cement mixer crashing.'],
  ['ape','Ape interference','Meet the giant ape.'],
  ['ufo','Tractor beam','Spot the flying saucer.'],
  ['missile','Incoming!','Catch a missile interruption.'],
  ['pterodactyl','Parachute snack','See the pterodactyl catch a driver.']
];
const sample={...roundData(412,1),vehicle:4,seed:150,place:2,inches:-4,bodyHeight:62,surprise:null};
const uint=n=>Number.isInteger(n)&&n>=0&&n<=4294967295;
const callOk=n=>Number.isInteger(n*2)&&typeof n==='number'&&Math.abs(n)<=6;
function read(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
function newMatch(){
  return {seed:crypto.getRandomValues(new Uint32Array(1))[0],pairs:[],first:null,stage:'first'};
}
function validMatch(m){
  if(!m||!uint(m.seed)||!Array.isArray(m.pairs)||m.pairs.length>count||
    !m.pairs.every(p=>Array.isArray(p)&&p.length===2&&p.every(callOk)))return false;
  if(m.stage==='final')return m.pairs.length===count;
  if(m.stage==='result')return m.pairs.length>0;
  if(!['first','handoff','second'].includes(m.stage)||m.pairs.length===count)return false;
  return m.stage==='first'?m.first===null:callOk(m.first);
}
function clipId(d){
  if(flyingLoo(d))return 'loo';
  if(d.surprise)return d.surprise;
  if(canOpener(d))return 'roof';
  if(d.inches<0)return ({4:'sewage',5:'ice',8:'cement'})[d.vehicle];
}
function clipData(d,id){
  return d&&uint(d.seed)&&Number.isInteger(d.vehicle)&&vehicles[d.vehicle]&&Number.isInteger(d.place)&&locations[d.place]&&
    callOk(d.inches)&&Number.isInteger(d.bodyHeight)&&d.bodyHeight>=50&&d.bodyHeight<=80&&
    Number.isInteger(d.paint)&&d.paint>=0&&d.paint<4&&clipId(d)===id;
}
function storedClips(){
  const raw=read(REEL_KEY)||{};
  return Object.fromEntries(clips.filter(([id])=>clipData(raw[id],id)).map(([id])=>[id,raw[id]]));
}
function gap(n){return n===0?'Flush':Math.abs(n)+'″ '+(n>0?'clear':'hit');}
function bridge(m,index){return roundData(m.seed,bridges[index],0,{calm:true});}
function winner(pair,actual){
  const diff=Math.abs(pair[0]-actual)-Math.abs(pair[1]-actual);
  return diff===0?0:diff<0?1:2;
}
function score(m){
  const totals=[0,0];
  m.pairs.forEach((pair,i)=>{const w=winner(pair,bridge(m,i).inches);if(w)totals[w-1]++;});
  return totals;
}
function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n;}

export function createSideGames({pace,playAudio,stopAudio}){
  const dlg=$('side-game'),action=$('side-action'),slider=$('duel-guess');
  let mode,scene,match,collected=storedClips(),selected='loo';

  function selectStage(show){
    for(const id of ['duel-scores','side-screen','duel-handoff','duel-controls','duel-result','side-caption','side-action','reel-list']){
      $(id).hidden=!show.includes(id);
    }
    action.disabled=false;
  }
  function picture(data,reveal=false){
    if(!scene)scene=makeScene($('side-fg'),$('side-screen'),$('side-bg'));
    scene.show(data,reveal);
    $('side-location').textContent=locations[data.place];
    $('side-fg').setAttribute('aria-label','A '+vehicles[data.vehicle]+' approaching the beam in '+locations[data.place]+'.');
  }
  function clearPicture(){
    if(scene){scene.dispose();scene=null;}stopAudio();
  }
  function playScene(data,onFinish=()=>{}){
    const clip={...data,driveSeconds:pace()};
    picture(clip);playAudio(clip);
    scene.run(onFinish,null,null,{driveSeconds:clip.driveSeconds});
  }
  function renderScores(totals,active){
    const cells=totals.map((n,i)=>{
      const cell=node('div','');cell.classList.toggle('current',active===i+1);
      cell.append(node('span','Player '+(i+1)),node('strong',String(n)));
      return cell;
    });
    $('duel-scores').replaceChildren(...cells);
  }
  function updateGuess(){
    const value=gap(Number(slider.value));
    $('duel-output').textContent=value;slider.setAttribute('aria-valuetext',value);
  }
  function drawDuel(animate=false){
    clearPicture();
    const m=match,final=m.stage==='final',reveal=m.stage==='result';
    const i=final?count-1:m.pairs.length-(reveal?1:0);
    const d=bridge(m,i),first=i%2+1,player=m.stage==='first'?first:3-first,totals=score(m);
    const handoff=m.stage==='handoff';
    const active=!final&&!reveal&&!handoff;
    $('side-kicker').textContent=final?'BRIDGE DUEL · FINAL SCORE':'BRIDGE DUEL · BRIDGE '+(i+1)+' / '+count;
    const lead=totals[0]===totals[1]?0:totals[0]>totals[1]?1:2;
    const w=reveal?winner(m.pairs[i],d.inches):0;
    $('side-title').textContent=final?(lead?'Player '+lead+' wins!':'It’s a draw!'):reveal?(w?'Player '+w+' takes it!':'Tied bridge!'):handoff?'Pass to Player '+player:'Player '+player+'’s call';
    $('side-intro').textContent=final?'Five bridges called. Here’s how each one went.':reveal?'Actual gap · '+gap(d.inches):handoff?'The first call is locked in. Hand the phone over.':'Both players judge the same gap. Closest earns the bridge. Ties earn no point.';
    selectStage(['duel-scores','side-action',...(active?['side-screen','duel-controls']:handoff?['duel-handoff']:final?['duel-result']:['side-screen','duel-result'])]);
    renderScores(totals,active?player:null);
    if(active){
      picture(d);slider.value=0;updateGuess();$('duel-label').textContent='Player '+player+'’s estimate';
    }else if(handoff){
      $('pass-number').textContent=player;$('pass-line').textContent='Ready when you are.';
      slider.value=0;updateGuess();
    }else if(reveal){
      const rows=m.pairs[i].map((v,k)=>{const r=node('div','');r.append(node('span','Player '+(k+1)),node('b',gap(v)),node('small',v===d.inches?'Exact call':'Off by '+Math.abs(v-d.inches)+'″'));return r;});
      $('duel-result').replaceChildren(...rows);
      if(animate)playScene(d);else picture(d,true);
    }else{
      const list=node('ol','');list.className='duel-recap';
      m.pairs.forEach((pair,k)=>{const data=bridge(m,k),win=winner(pair,data.inches),row=node('li','');
        row.append(node('span','Bridge '+(k+1)),node('b',gap(data.inches)),node('span',win?'Player '+win:'Tie'));list.append(row);});
      $('duel-result').replaceChildren(list);
    }
    action.textContent=active?'Lock in call':handoff?'I’m ready':final?'Rematch':i+1===count?'Final score':'Next bridge';
  }
  function duelAction(){
    const m=match;
    if(m.stage==='final')match=newMatch();
    else if(m.stage==='result'){m.stage=m.pairs.length===count?'final':'first';m.first=null;}
    else if(m.stage==='first'){m.first=Number(slider.value);m.stage='handoff';}
    else if(m.stage==='handoff')m.stage='second';
    else{
      const second=Number(slider.value);
      m.pairs.push(m.pairs.length%2===0?[m.first,second]:[second,m.first]);m.first=null;m.stage='result';
    }
    save(DUEL_KEY,match);drawDuel(match.stage==='result');
    if(!slider.parentElement.parentElement.hidden&&matchMedia('(pointer:fine)').matches)slider.focus();
    else action.focus({preventScroll:true});
  }
  function drawReel(focusCard=false){
    clearPicture();
    const owned=!!collected[selected],data=collected[selected]||(selected==='loo'?sample:null);
    const [,title,hint]=clips.find(([id])=>id===selected);
    $('side-title').textContent='Crash Reel';
    $('side-kicker').textContent=Object.keys(collected).length+' / '+clips.length+' CLIPS COLLECTED';
    $('side-intro').textContent='Catch a wreck in a solo run to keep its replay.';
    selectStage(['reel-list','side-caption',...(data?['side-screen','side-action']:[])]);
    $('side-caption').textContent=data?title+' · '+(owned?locations[data.place]:'Preview clip'):title+' · '+hint;
    if(data){picture(data,true);action.textContent=owned?'Play clip':'Play preview';}
    const cards=clips.map(([id,name],i)=>{
      const have=!!collected[id],card=node('button','');card.type='button';card.className='clip-card';
      card.setAttribute('aria-pressed',String(selected===id));
      card.append(node('small','TAPE '+String(i+1).padStart(2,'0')),node('b',name),node('span',have?'Collected':id==='loo'?'Preview':'Undiscovered'));
      if(have)card.classList.add('owned');
      card.addEventListener('click',()=>{selected=id;drawReel(true);});return card;
    });
    $('reel-list').replaceChildren(...cards);
    if(focusCard)cards[clips.findIndex(([id])=>id===selected)].focus({preventScroll:true});
  }
  action.addEventListener('click',()=>{
    if(mode==='duel'){duelAction();return;}
    const data=collected[selected]||sample;action.textContent='Playing…';action.disabled=true;
    const gag=(flyingLoo(data)?looGag:null)||surpriseGags[data.surprise]||(canOpener(data)?canGags[data.vehicle]:gags[data.vehicle]);
    playScene(data,()=>{action.disabled=false;action.textContent='Play again';$('side-fg').setAttribute('aria-label',gag.description);});
  });
  slider.addEventListener('input',updateGuess);
  dlg.addEventListener('close',()=>{if(!dlg.open)clearPicture();});
  return {
    open(next){
      mode=next;
      if(mode==='duel'){const saved=read(DUEL_KEY);match=validMatch(saved)?saved:(match||newMatch());save(DUEL_KEY,match);}
      collected={...collected,...storedClips()};
      dlg.showModal();if(mode==='duel')drawDuel();else drawReel();
      $('side-title').tabIndex=-1;$('side-title').focus({preventScroll:true});dlg.scrollTop=0;
    },
    collect(data){
      const id=clipId(data);if(!id||collected[id])return null;
      collected={...collected,...storedClips()};if(collected[id])return null;
      collected[id]={...data,quick:false};save(REEL_KEY,collected);
      return clips.find(([key])=>key===id)[1];
    }
  };
}
