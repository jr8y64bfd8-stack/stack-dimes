// Player progress that lives across runs: bolts, daily missions, achievements and the Daily Run streak.
// No screen code here. The game reports what happened and this decides what was earned.
// Every reward is earned by playing. Nothing here is random.
import {random,dailyNumber,TRIP_ROUTES,TRIP_BRIDGES,TRIP_UNLOCK,EXTRA_VEHICLES,EXTRA_PLACES} from './engine.js';

// Side A of the tape deck: every song in the game (see music.js), in deck order.
export const TAPE=['overpass','highway','clearance','rush','horizon'];
export const SONG_IDS=TAPE;
// Mixtape: hear every song at least once.
export function hearSong(p,id){
  const out=[];
  if(!SONG_IDS.includes(id)||p.heard[id])return out;
  p.heard[id]=true;
  if(SONG_IDS.every(s=>p.heard[s]))unlock(p,'mixtape',out);
  saveProfile(p);return out;
}

export const PROFILE_KEY='will-it-clear.profile.v1';

// id, name, how to get it, icon, bolts
export const ACHIEVEMENTS=[
  ['first','First Call','Lock in your first guess.','flag',10],
  ['bullseye','Bullseye','Make a perfect call.','target',15],
  ['flush','Flush Royale','Call a dead-flush gap exactly.','star',30],
  ['hattrick','Hat Trick','Make 3 perfect calls in one run.','star',30],
  ['onfire','On Fire','Reach a 5-call streak.','flame',20],
  ['triple','Triple Threat','Reach a ×3 combo (8 in a row).','flame',40],
  ['unstoppable','Unstoppable','Reach a 12-call streak.','flame',75],
  ['bronze','Bronze Age','Score 500 in an Arcade run.','medalB',20],
  ['silver','Silver Lining','Score 1,000 in an Arcade run.','medalS',30],
  ['gold','Gold Standard','Score 2,000 in an Arcade run.','medalG',50],
  ['platinum','Platinum Plates','Score 3,500 in an Arcade run.','medalP',100],
  ['marathon','Marathon','Reach bridge 30 in one run.','flag',50],
  ['nopeek','No Peeking','Reach bridge 15 without using a peek.','zoom',40],
  ['comeback','Back From the Dead','Win a sudden-death bridge.','heart',30],
  ['bonk','Ape Bonker','Bonk the ape.','star',15],
  ['ufo','Close Encounter','Get beamed by the UFO.','star',15],
  ['snack','Snack Time','Feed the pterodactyl.','star',15],
  ['missile','Incoming!','Get hit by the missile.','star',15],
  ['optimist','Professional Optimist','Call “clear” on 5 crashes.','heartEmpty',15],
  ['daily','Daily Driver','Finish a Daily Run.','calendar',20],
  ['dailyace','Daily Ace','Score 1,500 in a Daily Run.','calendar',60],
  ['week','Week Warrior','Play the Daily Run 7 days in a row.','calendar',75],
  ['missions','Mission Accomplished','Finish all 3 missions in one day.','target',30],
  ['challenger','Challenger','Beat a friend’s challenge score.','trophy',30],
  ['roadtrip','Road Tripper','Finish a Road Trip route.','pin',20],
  ['allstars','All Stars','Get 3 stars on every bridge of a route.','star',100],
  ['rush8','Clean Sweep','Clear all 8 bridges in Beam Rush.','target',25],
  ['rush5','Thread the Needle','Make 5 tight clears in one Beam Rush.','flame',50],
  ['quick15','Quick Draw','Make 15 Quick Calls in a row.','flame',50],
  ['collector','Collector','Buy 5 things in the Garage.','bolt',40],
  ['whisperer','Bridge Whisperer','Reach the Bridge Whisperer rank.','trophy',150],
  ['mixtape','Mixtape','Hear all five songs on the soundtrack.','note',25],
  ['stylist','Night Stylist','Put on a neon theme from the Garage.','palette',20],
  ['nightowl','Midnight Driver','Make a call between midnight and 4 AM.','star',15]
].map(([id,name,desc,icon,bolts])=>({id,name,desc,icon,bolts}));

// Three missions a day: one easy, one medium, one hard. Same three for everyone on a given day.
// "max" missions track your best moment of the day; the rest add up across all your runs.
export const MISSIONS=[
  {id:'good8',tier:0,text:'Make 8 good calls (within 1″)',goal:8,stat:'good',bolts:20},
  {id:'bridges15',tier:0,text:'Play 15 bridges',goal:15,stat:'rounds',bolts:20},
  {id:'hits4',tier:0,text:'Call 4 crashes within 1″',goal:4,stat:'goodHit',bolts:20},
  {id:'clears4',tier:0,text:'Call 4 clears within 1″',goal:4,stat:'goodClear',bolts:20},
  {id:'perfect1',tier:0,text:'Make a perfect call',goal:1,stat:'perfect',bolts:20},
  {id:'perfect3',tier:1,text:'Make 3 perfect calls',goal:3,stat:'perfect',bolts:35},
  {id:'streak5',tier:1,text:'Reach a 5-call streak',goal:5,stat:'streak',max:true,bolts:35},
  {id:'score800',tier:1,text:'Score 800 in one Arcade run',goal:800,stat:'arcadeScore',max:true,bolts:35},
  {id:'daily',tier:1,text:'Finish today’s Daily Run',goal:1,stat:'daily',bolts:35},
  {id:'half5',tier:1,text:'Land 5 calls within ½″',goal:5,stat:'half',bolts:35},
  {id:'streak8',tier:2,text:'Reach a ×3 combo (8 in a row)',goal:8,stat:'streak',max:true,bolts:60},
  {id:'score1500',tier:2,text:'Score 1,500 in one Arcade run',goal:1500,stat:'arcadeScore',max:true,bolts:60},
  {id:'round20',tier:2,text:'Reach bridge 20 in one Arcade run',goal:20,stat:'arcadeRound',max:true,bolts:60},
  {id:'perfect5',tier:2,text:'Make 5 perfect calls',goal:5,stat:'perfect',bolts:60},
  {id:'daily1000',tier:2,text:'Score 1,000 in the Daily Run',goal:1000,stat:'dailyScore',max:true,bolts:60},
  {id:'trip10',tier:1,text:'Earn 10 stars in Road Trip',goal:10,stat:'tripStars',bolts:35},
  {id:'quick10',tier:1,text:'Make 10 Quick Calls in a row',goal:10,stat:'quickStreak',max:true,bolts:35},
  {id:'trip3',tier:2,text:'Get 3 stars on 4 Road Trip bridges',goal:4,stat:'trip3',bolts:60},
  {id:'quick20',tier:2,text:'Make 20 Quick Calls in a row',goal:20,stat:'quickStreak',max:true,bolts:60}
];

// Driver rank: XP comes from the points you score (Quick Calls are worth 25 each).
export const RANKS=[['Learner’s Permit',0],['Road Rookie',1000],['Lane Changer',3000],['Road Hog',6000],['Overpass Ace',10000],
  ['Clearance Pro',16000],['Gap Guru',25000],['Bridge Whisperer',40000],['Synth Legend',60000]];
export function rankOf(xp){
  let i=0;RANKS.forEach(([,at],k)=>{if(xp>=at)i=k;});
  const next=RANKS[i+1];
  return {index:i,name:RANKS[i][0],floor:RANKS[i][1],next:next?next[1]:null,nextName:next?next[0]:null};
}
// The Garage. Rides and scenes join your Arcade runs; paint, horn and trail are what you have equipped.
const PRIZES=[
  ['aurora','Aurora'],['inferno','Inferno'],['ultraviolet','Ultraviolet']
].map(([id,name])=>({id,name,kind:'trail',key:id,weekly:true}));
export const GARAGE=[
  ...PRIZES,
  {id:'monster',kind:'ride',name:'Monster Truck',price:300,key:9},
  {id:'decker',kind:'ride',name:'Double-Decker',price:400,key:10},
  {id:'factory',kind:'paint',name:'Factory',price:0,key:'factory'},
  {id:'hotpink',kind:'paint',name:'Hot Pink',price:60,key:'hotpink'},
  {id:'ocean',kind:'paint',name:'Miami Teal',price:80,key:'ocean'},
  {id:'chrome',kind:'paint',name:'Liquid Chrome',price:80,key:'chrome'},
  {id:'lime',kind:'paint',name:'Toxic Lime',price:100,key:'lime'},
  {id:'midnight',kind:'paint',name:'Midnight',price:120,key:'midnight'},
  {id:'goldpaint',kind:'paint',name:'Gold Rush',price:150,key:'gold'},
  {id:'rainbowpaint',kind:'paint',name:'Rainbow Road',price:250,key:'rainbow'},
  {id:'beep',kind:'horn',name:'Beep Beep',price:0,key:'beep'},
  {id:'air',kind:'horn',name:'Air Horn',price:50,key:'air'},
  {id:'clown',kind:'horn',name:'Clown Honk',price:60,key:'clown'},
  {id:'synth',kind:'horn',name:'Synth Stab',price:70,key:'synth'},
  {id:'train',kind:'horn',name:'Train Horn',price:80,key:'train'},
  {id:'cucaracha',kind:'horn',name:'La Cucaracha',price:90,key:'cucaracha'},
  {id:'neon',kind:'trail',name:'Neon',price:0,key:'neon'},
  {id:'goldtrail',kind:'trail',name:'Gold Dust',price:100,key:'gold'},
  {id:'limetrail',kind:'trail',name:'Slime',price:100,key:'lime'},
  {id:'rainbowtrail',kind:'trail',name:'Rainbow',price:200,key:'rainbow'},
  {id:'moon',kind:'scene',name:'Moonlight Drive',price:350,key:8},
  {id:'vapor',kind:'scene',name:'Vapor Plaza',price:450,key:9},
  // Neon themes recolor the whole cabinet: frames, buttons, glow and the title screen.
  {id:'sunset',kind:'theme',name:'Sunset Strip',price:0,key:'sunset'},
  {id:'miami',kind:'theme',name:'Miami Nights',price:150,key:'miami'},
  {id:'grid',kind:'theme',name:'Laser Grid',price:200,key:'grid'},
  {id:'vaporwave',kind:'theme',name:'Vaporwave',price:250,key:'vaporwave'},
  {id:'outrun',kind:'theme',name:'Outrun Red',price:300,key:'outrun'}
];
const EQUIP=['paint','horn','trail','theme'];
export const owns=(p,item)=>item.price===0||!!p.owned[item.id];
export function equipped(p,kind){return GARAGE.find(x=>x.kind===kind&&x.id===p.equip[kind])||GARAGE.find(x=>x.kind===kind&&x.price===0);}
// What a new Arcade run adds to the rotation.
export function extrasFor(p){
  const vehicles=GARAGE.filter(x=>x.kind==='ride'&&p.owned[x.id]).map(x=>x.key);
  const places=GARAGE.filter(x=>x.kind==='scene'&&p.owned[x.id]).map(x=>x.key);
  return vehicles.length||places.length?{vehicles,places}:undefined;
}
export function buy(p,id){
  const out=[],item=GARAGE.find(x=>x.id===id);if(!item)return {ok:false,out};
  if(!owns(p,item)){
    if(item.weekly||p.bolts<item.price)return {ok:false,out};
    p.bolts-=item.price;p.owned[item.id]=true;
    if(GARAGE.filter(it=>it.price>0&&p.owned[it.id]).length>=5)unlock(p,'collector',out);
  }
  if(EQUIP.includes(item.kind))p.equip[item.kind]=item.id;
  if(item.kind==='theme'&&item.price>0)unlock(p,'stylist',out);
  saveProfile(p);return {ok:true,out};
}
export const tripTotal=p=>Object.values(p.trip).reduce((a,list)=>a+list.reduce((b,n)=>b+n,0),0);
export const routeStars=(p,r)=>(p.trip[r]||[]).reduce((a,n)=>a+n,0);
export const routeOpen=(p,r)=>tripTotal(p)>=TRIP_UNLOCK[r-1];
export const MISSION_BONUS=50;

export function missionsFor(day){
  const rng=random(Math.imul(day,0x2545f491)^0x6d15),picked=[];
  for(const tier of [0,1,2]){
    const used=new Set(picked.map(m=>m.stat));
    const pool=MISSIONS.filter(m=>m.tier===tier&&!used.has(m.stat));
    picked.push(pool[Math.floor(rng()*pool.length)]);
  }
  return picked;
}

const int=n=>Number.isSafeInteger(n)&&n>=0;
const obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
function blank(){
  return {v:1,bolts:0,xp:0,owned:{},equip:{paint:'factory',horn:'beep',trail:'neon',theme:'sunset'},rushBest:0,trip:{},quick:{best:0},ach:{},seenAch:0,active:'arcade',challenge:null,ended:[],
    blood:true,crt:true,tape:{mode:'radio',track:'overpass'},heard:{},shift:{week:0,counts:Array(7).fill(0)},pace:'fast', receipts:{},
    stats:{runs:0,rounds:0,perfect:0,good:0,optimist:0,dailies:0,calls:0,missTenths:0,longest:0,arcadeBest:0},
    daily:{last:0,streak:0,bestStreak:0,best:0,results:{}},
    missions:{day:0,prog:{},done:{},bonus:false,seen:true}};
}
// Anything damaged or missing falls back to a clean value, field by field.
export function loadProfile(){
  const p=blank();let raw=null;
  try{raw=JSON.parse(localStorage.getItem(PROFILE_KEY));}catch{}
  if(!obj(raw)||raw.v!==1)return p;
  p.blood=raw.blood!==false;
  p.crt=raw.crt!==false;
  if(obj(raw.tape)){
    if(raw.tape.mode==='loop')p.tape.mode='loop';
    if(TAPE.includes(raw.tape.track))p.tape.track=raw.tape.track;
  }
  if(obj(raw.heard))for(const id of SONG_IDS)if(raw.heard[id]===true)p.heard[id]=true;
  const shift=raw.shift;
  if(obj(shift)&&int(shift.week)&&Array.isArray(shift.counts)&&shift.counts.length===7&&
    shift.counts.every(n=>int(n)&&n<=3))p.shift={week:shift.week,counts:shift.counts.slice()};
  if(int(raw.bolts))p.bolts=raw.bolts;
  if(int(raw.rushBest)&&raw.rushBest<=1480)p.rushBest=raw.rushBest;
  if(int(raw.xp))p.xp=raw.xp;
  if(raw.pace==='scenic')p.pace='scenic';
  if(obj(raw.receipts))for(const [key,value] of Object.entries(raw.receipts)){
    if(key.length<=100&&int(value)&&key.includes(':'))p.receipts[key]=value;
  }
  if(obj(raw.owned))for(const it of GARAGE)if(raw.owned[it.id]===true&&(it.weekly||it.price>0))p.owned[it.id]=true;
  if(obj(raw.equip))for(const k of EQUIP){const it=GARAGE.find(x=>x.id===raw.equip[k]&&x.kind===k);if(it&&owns(p,it))p.equip[k]=it.id;}
  if(obj(raw.trip))for(let r=1;r<=TRIP_ROUTES;r++){const l=raw.trip[r];if(Array.isArray(l)&&l.length===TRIP_BRIDGES&&l.every(n=>[0,1,2,3].includes(n)))p.trip[r]=l.slice();}
  if(obj(raw.quick)&&int(raw.quick.best))p.quick.best=raw.quick.best;
  if(obj(raw.ach))for(const a of ACHIEVEMENTS)if(int(raw.ach[a.id]))p.ach[a.id]=raw.ach[a.id];
  if(int(raw.seenAch))p.seenAch=raw.seenAch;
  if(['daily','trip','quick'].includes(raw.active))p.active=raw.active;
  if(obj(raw.challenge)&&int(raw.challenge.seed)&&raw.challenge.seed<=4294967295&&int(raw.challenge.target))p.challenge={seed:raw.challenge.seed,target:raw.challenge.target,pool:int(raw.challenge.pool)&&raw.challenge.pool<16?raw.challenge.pool:0};
  if(Array.isArray(raw.ended))p.ended=raw.ended.filter(x=>typeof x==='string').slice(-6).map(x=>x.slice(0,80));
  if(obj(raw.stats))for(const k in p.stats)if(int(raw.stats[k]))p.stats[k]=raw.stats[k];
  if(obj(raw.daily)){
    for(const k of ['last','streak','bestStreak','best'])if(int(raw.daily[k]))p.daily[k]=raw.daily[k];
    if(obj(raw.daily.results))for(const [n,r] of Object.entries(raw.daily.results))
      if(int(Number(n))&&obj(r)&&int(r.score)&&typeof r.grid==='string')p.daily.results[n]={score:r.score,won:r.won===true,grid:r.grid.slice(0,10),streak:int(r.streak)?r.streak:0};
  }
  if(obj(raw.missions)&&int(raw.missions.day)){
    const m=raw.missions;p.missions.day=m.day;
    if(obj(m.prog))for(const [k,v] of Object.entries(m.prog))if(int(v))p.missions.prog[k]=v;
    if(obj(m.done))for(const [k,v] of Object.entries(m.done))if(v===true)p.missions.done[k]=true;
    p.missions.bonus=m.bonus===true;p.missions.seen=m.seen!==false;
  }
  return p;
}
export function saveProfile(p){try{localStorage.setItem(PROFILE_KEY,JSON.stringify(p));}catch{}}

// Missions reset at the player's local midnight.
export function rollDay(p){
  const d=dailyNumber();
  if(p.missions.day!==d)p.missions={day:d,prog:{},done:{},bonus:false,seen:true};
  return p.missions;
}
export function todaysMissions(p){
  const m=rollDay(p);
  return missionsFor(m.day).map(x=>({...x,progress:Math.min(x.goal,m.prog[x.stat]||0),done:!!m.done[x.id]}));
}
// How many days in a row the Daily Run has been finished. It survives until you miss a whole day.
export function dayStreak(p){const d=dailyNumber();return p.daily.last>=d-1?p.daily.streak:0;}
export const dailyDone=p=>p.daily.last===dailyNumber();
export const unseenAch=p=>Math.max(0,Object.keys(p.ach).length-p.seenAch);

const runKey=s=>(s.mode||'arcade')+':'+s.seed+':'+(s.daily||0)+(s.attemptId?':'+s.attemptId:'');
export const receiptKey=s=>runKey(s)+':'+s.round;

function gainXp(p,n,out){
  const before=rankOf(p.xp).index;p.xp+=Math.max(0,n);
  const now=rankOf(p.xp);
  for(let i=before+1;i<=now.index;i++){
    const bolts=50*i;p.bolts+=bolts;
    out.push({kind:'rank',icon:'trophy',label:'RANK UP',title:RANKS[i][0],bolts});
  }
  if(now.index>=7)unlock(p,'whisperer',out);
}
function unlock(p,id,out){
  if(p.ach[id])return;
  const a=ACHIEVEMENTS.find(x=>x.id===id);if(!a)return;
  p.ach[id]=dailyNumber();p.bolts+=a.bolts;
  out.push({kind:'ach',icon:a.icon,title:a.name,bolts:a.bolts});
}
function bump(p,stat,value,max,out){
  const m=rollDay(p);
  m.prog[stat]=max?Math.max(m.prog[stat]||0,value):(m.prog[stat]||0)+value;
  const list=missionsFor(m.day);
  for(const x of list){
    if(m.done[x.id]||(m.prog[x.stat]||0)<x.goal)continue;
    m.done[x.id]=true;m.seen=false;p.bolts+=x.bolts;
    out.push({kind:'mission',icon:'target',title:x.text,bolts:x.bolts});
  }
  if(!m.bonus&&list.every(x=>m.done[x.id])){
    m.bonus=true;p.bolts+=MISSION_BONUS;
    out.push({kind:'bonus',icon:'bolt',title:'All 3 missions done!',bolts:MISSION_BONUS});
    unlock(p,'missions',out);
  }
}

// Daily #1 was a Monday. Weekly stamps use the same local calendar as Daily Run.
export function shiftStatus(p,day=dailyNumber()){
  const index=(day-1)%7,week=day-index;
  const counts=week===p.shift.week?p.shift.counts:Array(7).fill(0);
  const stamps=counts.filter(n=>n===3).length;
  const prize=PRIZES.find(item=>!owns(p,item));
  return {index,week,counts,stamps,prize};
}
export function earnShift(p,amount,out,day=dailyNumber()){
  const {week,index,counts,stamps,prize}=shiftStatus(p,day);
  if(!amount||week<p.shift.week||counts[index]===3)return;
  p.shift={week,counts};
  counts[index]=Math.min(3,counts[index]+amount);
  if(counts[index]!==3)return;
  const award=stamps===2;
  const bolts=award?60:10;
  p.bolts+=bolts;
  if(award&&prize)p.owned[prize.id]=true;
  const title=award?(prize?prize.name+' trail unlocked!':'Weekly bonus!'):stamps<2?'Stamp '+(stamps+1)+' of 3 this week':'Stamp earned';
  out.push({kind:'info',icon:award?'trophy':'star',label:'NIGHT SHIFT',title,bolts});
}

// After every locked-in call (including surprise rounds that don't count).
export function onSettled(p,s,data){
  const out=[],g=s.last;if(!g)return out;
  unlock(p,'first',out);
  if(data.surprise==='ufo')unlock(p,'ufo',out);
  if(data.surprise==='missile')unlock(p,'missile',out);
  if(g.voided){saveProfile(p);return out;}
  const daily=s.mode==='daily',trip=s.mode==='trip';
  gainXp(p,g.points,out);
  p.stats.rounds++;if(g.good)p.stats.good++;if(g.err===0)p.stats.perfect++;
  // For the Records card: how far off calls land on average, and the longest streak ever.
  if(Number.isFinite(g.err)){p.stats.calls++;p.stats.missTenths+=Math.round(Math.abs(g.err)*10);}
  if(Number.isFinite(g.streak))p.stats.longest=Math.max(p.stats.longest,g.streak);
  if(!daily&&!trip)p.stats.arcadeBest=Math.max(p.stats.arcadeBest,s.total);
  const hour=new Date().getHours();if(hour<4)unlock(p,'nightowl',out);
  if(s.guess>0&&data.inches<0&&++p.stats.optimist>=5)unlock(p,'optimist',out);
  if(data.surprise==='pterodactyl')unlock(p,'snack',out);
  if(g.err===0)unlock(p,'bullseye',out);
  if(g.err===0&&data.inches===0)unlock(p,'flush',out);
  if([...s.history].filter(c=>c==='P').length>=3)unlock(p,'hattrick',out);
  if(g.streak>=5)unlock(p,'onfire',out);
  if(g.streak>=8)unlock(p,'triple',out);
  if(g.streak>=12)unlock(p,'unstoppable',out);
  if(g.saved)unlock(p,'comeback',out);
  if(!daily&&!trip){
    for(const [id,at] of [['bronze',500],['silver',1000],['gold',2000],['platinum',3500]])if(s.total>=at)unlock(p,id,out);
    if(s.round>=30)unlock(p,'marathon',out);
    if(s.round>=15&&!s.usedPeek)unlock(p,'nopeek',out);
    if(s.challenge&&s.total>s.challenge)unlock(p,'challenger',out);
  }
  bump(p,'rounds',1,false,out);
  if(g.good)earnShift(p,1,out);
  if(g.good)bump(p,'good',1,false,out);
  if(g.err===0)bump(p,'perfect',1,false,out);
  if(g.err<=.5)bump(p,'half',1,false,out);
  if(g.good&&data.inches<0)bump(p,'goodHit',1,false,out);
  if(g.good&&data.inches>0)bump(p,'goodClear',1,false,out);
  bump(p,'streak',g.streak,true,out);
  if(daily)bump(p,'dailyScore',s.total,true,out);
  else if(trip){if(g.stars)bump(p,'tripStars',g.stars,false,out);if(g.stars===3)bump(p,'trip3',1,false,out);}
  else{bump(p,'arcadeScore',s.total,true,out);bump(p,'arcadeRound',s.round,true,out);}
  saveProfile(p);return out;
}

export const DAILY_BONUS=20;
// The ten perfect calls with streak multipliers total 2,000.
export function dailyTarget(p,n){
  const yesterday=p.daily.results[n-1]?.score;
  return yesterday===undefined?null:Math.min(2000,yesterday+1);
}

// When a run ends (hearts gone, or the 10th daily bridge). Counted once per run.
export function onRunEnd(p,s){
  const out=[],key=receiptKey(s);
  // A daily only counts once, and so does each arcade run.
  if(p.ended.includes(key)||(s.mode==='daily'&&p.daily.last>=s.daily))return out;
  p.ended=[...p.ended,key].slice(-6);p.stats.runs++;
  // Every run pays bolts. Road Trip pays for new stars instead.
  let pay=s.mode==='daily'?Math.floor(s.total/40):s.mode==='quick'?s.total:s.mode==='trip'?0:Math.floor(s.total/50);
  if(s.mode==='daily'){
    const n=s.daily,d=p.daily;
    d.streak=d.last===n-1?d.streak+1:1;d.last=Math.max(d.last,n);
    d.bestStreak=Math.max(d.bestStreak,d.streak);d.best=Math.max(d.best,s.total);
    const target=dailyTarget(p,n),won=target!==null&&s.total>=target;
    if(won){
      pay+=DAILY_BONUS;
      out.push({kind:'info',icon:'target',label:'DAILY RUN',title:'Target reached!',bolts:DAILY_BONUS});
    }
    d.results[n]={score:s.total,grid:s.history.slice(-10),streak:s.bestStreak,won};
    // Keep the last two weeks of daily results.
    for(const k of Object.keys(d.results))if(Number(k)<n-13)delete d.results[k];
    p.stats.dailies++;
    unlock(p,'daily',out);
    if(s.total>=1500)unlock(p,'dailyace',out);
    if(d.streak>=7)unlock(p,'week',out);
    bump(p,'daily',1,false,out);
  }
  if(s.mode==='trip'){
    const r=s.route,old=p.trip[r]||Array(TRIP_BRIDGES).fill(0),got=[...(s.stars||'')].map(Number);
    const before=tripTotal(p),best=old.map((n,i)=>Math.max(n,got[i]||0));
    p.trip[r]=best;const fresh=tripTotal(p)-before;pay=fresh*2;
    unlock(p,'roadtrip',out);
    if(best.every(n=>n===3))unlock(p,'allstars',out);
    for(let k=2;k<=TRIP_ROUTES;k++)if(before<TRIP_UNLOCK[k-1]&&tripTotal(p)>=TRIP_UNLOCK[k-1])out.push({kind:'route',icon:'pin',label:'NEW ROUTE OPEN',title:'Road Trip route '+k});
  }
  if(s.mode==='quick')p.quick.best=Math.max(p.quick.best,s.total);
  p.bolts+=pay;p.receipts[key]=pay;
  for(const old of Object.keys(p.receipts))if(!p.ended.includes(old))delete p.receipts[old];
  saveProfile(p);return out;
}
export function onRush(p,{total,clears,tight}){
  const out=[];
  p.rushBest=Math.max(p.rushBest,total);
  p.bolts+=clears;
  earnShift(p,tight,out);
  gainXp(p,Math.floor(total/4),out);
  if(clears===8)unlock(p,'rush8',out);
  if(tight>=5)unlock(p,'rush5',out);
  saveProfile(p);
  return out;
}
export function onQuick(p,s){
  const out=[],g=s.last;if(!g)return out;
  unlock(p,'first',out);
  p.stats.rounds++;bump(p,'rounds',1,false,out);
  if(g.right){earnShift(p,1,out);gainXp(p,25,out);bump(p,'quickStreak',s.total,true,out);if(s.total>=15)unlock(p,'quick15',out);}
  saveProfile(p);return out;
}
export function onBonk(p){const out=[];unlock(p,'bonk',out);saveProfile(p);return out;}
