export const locations = ['Sunset Strip', 'Neon Skyline', 'Sunset Docks', 'Planet Rise', 'Wireframe Peaks', 'Palm Lagoon', 'Chrome Canyon', 'Neon Rain', 'Moonlight Drive', 'Vapor Plaza'];
export const vehicles = ['box truck', 'camper', 'lumber truck', 'city bus', 'Number Two semi', 'ice cream truck', 'fire truck', 'garbage truck', 'cement mixer', 'monster truck', 'double-decker bus'];
// The Number Two semi has its own schedule; everything else rotates through this pool.
const VEHICLE_POOL=[0,1,2,3,5,6,7,8],BASE_PLACES=[0,1,2,3,4,5,6,7];
// Garage unlocks that join your Arcade runs. The Daily Run, Road Trip and challenges never use them.
export const EXTRA_VEHICLES=[9,10],EXTRA_PLACES=[8,9];
// A four-bit suffix lets a challenge reproduce the sender's Garage rotation.
export function poolMask(extras){
  const rides=extras?.vehicles||[],places=extras?.places||[];
  return Number(rides.includes(9))+2*Number(rides.includes(10))+4*Number(places.includes(8))+8*Number(places.includes(9));
}
export function poolFromMask(mask){
  return {vehicles:EXTRA_VEHICLES.filter((_,i)=>mask&(1<<i)),places:EXTRA_PLACES.filter((_,i)=>mask&(4<<i))};
}
// The drive takes 1 second unless the player picks the Scenic pace in the Menu.
export const DRIVE_SECONDS = 1;
export const PACES = {fast:1, scenic:1.65};
export const approachSeconds = data => data.driveSeconds || DRIVE_SECONDS;
// Pterodactyl rounds drop into slow motion after the impact so you can watch the driver
// fly out and get snatched. Times are in seconds of the crash animation's own clock.
export const SLOWMO={from:.12,to:1.9,rate:.42};
export function crashClock(real){
  const {from,to,rate}=SLOWMO;
  if(real<=from)return real;
  const slowReal=(to-from)/rate;
  return real<=from+slowReal?from+(real-from)*rate:to+(real-from-slowReal);
}
export function crashReal(t){
  const {from,to,rate}=SLOWMO;
  return t<=from?t:t<=to?from+(t-from)/rate:from+(to-from)/rate+(t-to);
}
export const SAVE_KEY = 'will-it-clear.arcade.v2';
export const OLD_SAVE_KEY = 'will-it-clear.arcade.v1';
export const MAX_LIVES = 3;
export const MAX_PEEKS = 3;

export function random(seed) {
  let n=seed>>>0;
  return () => {
    n=(n+0x6D2B79F5)>>>0;
    let a=Math.imul(n^(n>>>15),1|n);
    a^=a+Math.imul(a^(a>>>7),61|a);
    return ((a^(a>>>14))>>>0)/4294967296;
  };
}

// Surprises are random (about 1 round in 5) but never on the first two rounds
// and never twice in a row, so they stay a surprise instead of a schedule.
function surpriseRoll(seed,round){
  if(round<=2)return false;
  return random(seed^Math.imul(round,0x2c1b3c6d)^0x5a17)()<.26;
}

// A redo (after an ape, UFO or missile) gets a fresh gap and no surprise.
// opt: vehicles/places add Garage unlocks to the rotation, place fixes the scene, calm turns surprises off.
// The gap itself never depends on opt, so the same seed always means the same gaps.
export function roundData(seed,round,redo=0,opt=null) {
  const rng=random(seed^Math.imul(round,0x45d9f3b)^Math.imul(redo,0x9e3779b1));
  // Shuffle each block of n rounds like a deck, so every setting and vehicle comes around regularly.
  function shuffled(n,salt) {
    const order=[...Array(n).keys()], bag=random(seed^Math.imul(Math.floor((round-1)/n),7297)^salt);
    for(let i=n-1;i>0;i--){const j=Math.floor(bag()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
    if(round<=n){const first=order.indexOf(0);[order[0],order[first]]=[order[first],order[0]];}
    return order[(round-1)%n];
  }
  const vPool=opt?.vehicles?.length?VEHICLE_POOL.concat(opt.vehicles):VEHICLE_POOL;
  const pPool=opt?.places?.length?BASE_PLACES.concat(opt.places):BASE_PLACES;
  const vehicle = round % 5 === 2 ? 4 : vPool[shuffled(vPool.length,189233)];
  const place = opt?.place ?? pPool[shuffled(pPool.length,92297)];
  // Difficulty ramps up: big whole-inch gaps first, then half inches, then tight calls near flush.
  let inches;
  const pick=rng();
  if(round<=4){inches=(rng()<.5?-1:1)*(2+Math.floor(pick*5));}
  else if(round<=12){rng();inches=(Math.floor(pick*25)-12)/2;}
  else{rng();inches=(Math.floor(pick*13)-6)/2;}
  const bodyHeight=[63,58,55,53,60,61,58,61,59,64,66][vehicle]+Math.floor(rng()*6);
  const sceneSeed=Math.floor(rng()*4294967296),paint=Math.floor(rng()*4);
  const roll=rng(),kind=rng();
  // The magnifier is a little smudged: it can be off by up to an inch either way.
  const smudge=[-1,-.5,.5,1,-.5,.5][Math.floor(rng()*6)];
  let surprise=null;
  const swoop=rng();
  if(!redo&&round>2&&!opt?.calm){
    if(surpriseRoll(seed,round)&&!surpriseRoll(seed,round-1)){
      if(inches<0&&roll<.5)surprise='pterodactyl';
      else surprise=['ape','missile','ufo'][Math.floor(kind*3)];
    // The pterodactyl only needs a real crash to work with, so it also turns up on about 1 hit in 5.
    }else if(inches<0&&swoop<.2)surprise='pterodactyl';
  }
  return {vehicle,place,inches,bodyHeight,seed:sceneSeed,paint,surprise,smudge};
}
// ---- Daily Run: the same 10 bridges for everyone, one try per day ----
export const DAILY_ROUNDS=10;
export const DAILY_KEY='will-it-clear.daily.v1';
// Daily #1 is November 30, 2026, counted on the player's own calendar (like Wordle).
const DAILY_EPOCH=Date.UTC(2026,10,30);
// The 10 bridges borrow the arcade difficulty curve: an easy start and a tight finish.
const DAILY_MAP=[1,2,3,5,7,9,11,13,14,15];
export function dailyNumber(d=new Date()){return Math.max(1,Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-DAILY_EPOCH)/864e5)+1);}
export function dailySeed(n){return Math.floor(random(Math.imul(n,0x9e3779b1)^0xd417)()*4294967296)>>>0;}
export function msToNextDaily(d=new Date()){return new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)-d;}
export const playRound=s=>s.mode==='daily'?DAILY_MAP[Math.min(Math.max(s.round,1),DAILY_ROUNDS)-1]:s.round;
// ---- Road Trip: 8 routes of 10 fixed bridges, up to 3 stars each ----
export const TRIP_ROUTES=8,TRIP_BRIDGES=10;
// Total stars needed to open each route.
export const TRIP_UNLOCK=[0,6,14,24,36,50,66,84];
export function tripSeed(r){return Math.floor(random(Math.imul(r,0x51ed27)^0x7417)()*4294967296)>>>0;}
// Later routes start further up the difficulty curve, so route 8 is all tight calls.
export const tripRoundIndex=(r,b)=>Math.min(24,(r-1)*2+b);
// 3 stars for exact, 2 within 1 inch, 1 within 2.5 inches on the right side.
export const starsFor=g=>g.err===0?3:g.err<=1?2:g.err<=2.5&&!g.wrongSide?1:0;
export const tripStars=s=>[...(s.stars||'')].reduce((a,c)=>a+Number(c),0);
export function freshTrip(r,sound=false,music=true){return {...fresh(tripSeed(r),0,sound,0,music),mode:'trip',route:r,attemptId:crypto.randomUUID?.() || Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-'),stars:'',peeks:0};}

// ---- Quick Call: HIT or CLEAR before the timer runs out; one miss ends it ----
export const QUICK={drive:.6,start:4,min:1.5,step:.12};
export const quickTime=round=>Math.max(QUICK.min,QUICK.start-QUICK.step*(round-1));
export function freshQuick(seed,best=0,sound=false,music=true){return {...fresh(seed,best,sound,0,music),mode:'quick',quickVersion:2,peeks:0};}
function quickData(s){
  const d=roundData(s.seed,s.round,0,{calm:true});
  // Quick has no one-inch grace zone. Keep the smallest silhouette difference
  // above two canvas pixels even in overtime. Draw both signs symmetrically.
  if(s.quickVersion===2){
    const rng=random(s.seed^Math.imul(s.round,0x632be59b));
    const [min,max]=s.round<=4?[3,6]:s.round<=12?[2,5]:[1.5,4];
    const sign=rng()<.5?-1:1;
    d.inches=sign*(min+Math.floor(rng()*(2*(max-min)+1))/2);
  }else if(d.inches===0)d.inches=s.round%2?.5:-.5; // Preserve old runs on reload.
  d.quick=true;return d;
}
export const currentRound = s => s.mode==='trip'?roundData(s.seed,tripRoundIndex(s.route,s.round),0,{calm:true,place:s.route-1}):
  s.mode==='quick'?quickData(s):
  roundData(s.seed,playRound(s),s.redo||0,s.mode==='daily'?null:s.extras);
export const interrupted = data => data.surprise==='missile'||data.surprise==='ape'||data.surprise==='ufo';
export const hasIncident = data => data.inches<0||interrupted(data);
// A big hit on a box truck, bus or double-decker peels the roof back like a sardine can.
export const canOpener = data => !data.surprise&&[0,3,10].includes(data.vehicle)&&data.inches<=-4;
// A cosmetic variant of the tanker spill. It never changes the bridge or its score.
export const flyingLoo = d => d.vehicle===4 && d.inches<0 && !d.surprise && d.seed%3===0;
export const nearMiss = data => !interrupted(data)&&data.inches>=0&&data.inches<=1;
// Close calls (within an inch either way) slow down for the last stretch before the bridge.
export const CLOSE={from:.8,rate:.3};
export const closeCall = data => !data.quick&&!interrupted(data)&&Math.abs(data.inches)<=1;
export function driveTime(data){if(data.quick)return QUICK.drive;const seconds=approachSeconds(data);return closeCall(data)?seconds*(CLOSE.from+(1-CLOSE.from)/CLOSE.rate):seconds;}
// How far along the drive is (0 to 1) after a number of seconds.
export function driveProgress(elapsed,data){
  if(data.quick)return Math.min(1,elapsed/QUICK.drive);
  const a=elapsed/approachSeconds(data);
  if(!closeCall(data)||a<=CLOSE.from)return Math.min(1,a);
  return Math.min(1,CLOSE.from+(a-CLOSE.from)*CLOSE.rate);
}
// Score medals for a run, lowest first.
export const MEDALS=[['Bronze',500],['Silver',1000],['Gold',2000],['Platinum',3500]];
export function medalIndex(score){let m=-1;MEDALS.forEach(([,at],i)=>{if(score>=at)m=i;});return m;}
export const points=(actual,guess)=>Math.max(0,100-Math.round(12*Math.abs(actual-guess)));
export const multiplier=streak=>streak>=8?3:streak>=5?2:streak>=3?1.5:1;

// A "good call" is within an inch. Calling the wrong side, or missing by 4″ or more, costs a heart.
export function grade(actual,guess,prevStreak=0){
  const err=Math.abs(actual-guess),base=points(actual,guess);
  const sign=n=>n>0?1:n<0?-1:0;
  const wrongSide=err>1&&sign(actual)!==sign(guess);
  const lifeLost=wrongSide||err>=4;
  const good=!lifeLost&&err<=1;
  const streak=good?prevStreak+1:0;
  const mult=good?multiplier(streak):1;
  const verdict=err===0?'perfect':good?'great':lifeLost?(wrongSide?'wrong':'way'):'ok';
  return {err,base,mult,points:Math.round(base*mult),wrongSide,lifeLost,good,streak,verdict};
}
export const verdictMark={perfect:'P',great:'G',ok:'O',way:'W',wrong:'X'};

export function freshDaily(n,best=0,sound=false,music=true){return {...fresh(dailySeed(n),best,sound,0,music),mode:'daily',daily:n};}
export function fresh(seed,best=0,sound=false,bestStreak=0,music=true){
  return {version:2,seed:seed>>>0,round:1,total:0,best,guess:0,phase:'guess',sound,music,
    lives:MAX_LIVES,streak:0,bestStreak,startBest:best,peeks:MAX_PEEKS,peeked:false,history:'',last:null,over:false};
}
const int=n=>Number.isSafeInteger(n)&&n>=0;
export function valid(s){
  return !!s&&s.version===2&&Number.isInteger(s.seed)&&s.seed>=0&&s.seed<=4294967295&&
    Number.isSafeInteger(s.round)&&s.round>=1&&int(s.total)&&int(s.best)&&s.best>=s.total&&typeof s.sound==='boolean'&&
    Number.isFinite(s.guess)&&Number.isInteger(s.guess*2)&&s.guess>=-6&&s.guess<=6&&['guess','result'].includes(s.phase)&&
    Number.isFinite(s.lives)&&Number.isInteger(s.lives*2)&&s.lives>=0&&int(s.startBest)&&(s.redo===undefined||int(s.redo))&&s.lives<=MAX_LIVES&&int(s.streak)&&int(s.bestStreak)&&int(s.peeks)&&s.peeks<=MAX_PEEKS&&
    typeof s.peeked==='boolean'&&(s.sudden===undefined||typeof s.sudden==='boolean')&&(s.chanceUsed===undefined||typeof s.chanceUsed==='boolean')&&(s.music===undefined||typeof s.music==='boolean')&&typeof s.history==='string'&&/^[PGOWX]{0,200}$/.test(s.history)&&typeof s.over==='boolean'&&
    (s.mode===undefined||s.mode==='arcade'||s.mode==='quick'||(s.mode==='daily'&&Number.isSafeInteger(s.daily)&&s.daily>=1&&s.round<=DAILY_ROUNDS)||
     (s.mode==='trip'&&Number.isInteger(s.route)&&s.route>=1&&s.route<=TRIP_ROUTES&&s.round<=TRIP_BRIDGES&&/^[0-3]{0,10}$/.test(s.stars||'')))&&
    (s.extras===undefined||(!!s.extras&&typeof s.extras==='object'&&['vehicles','places'].every(k=>s.extras[k]===undefined||(Array.isArray(s.extras[k])&&s.extras[k].every(v=>(k==='vehicles'?EXTRA_VEHICLES:EXTRA_PLACES).includes(v))))))&&(s.challenge===undefined||int(s.challenge))&&(s.usedPeek===undefined||typeof s.usedPeek==='boolean')&&
    (s.phase==='guess'?!s.over:
      !!s.last&&int(s.last.points)&&Number.isFinite(s.last.err)&&s.last.err>=0&&
      (s.last.verdict==='void'?s.last.voided===true:Object.hasOwn(verdictMark,s.last.verdict))&&
      (s.mode==='quick')===!!s.last.quick);
}
// Older saves used a different round recipe, so keep the best score and start a fresh run.
export function migrate(old,seed){
  if(!old||typeof old!=='object')return null;
  const best=int(old.best)?old.best:0;
  return fresh(seed,best,old.sound===true);
}
export function settle(s){
  if(s.phase!=='guess'||s.over||s.mode==='quick')return s;
  const data=currentRound(s);
  if(interrupted(data)){
    // Ape, UFO and missile rounds don't count: no points, no hearts, streak kept, peek refunded, round redone.
    const g=grade(data.inches,s.guess,s.streak);
    return {...s,phase:'result',peeks:Math.min(MAX_PEEKS,s.peeks+(s.peeked?1:0)),
      last:{...g,points:0,mult:1,lifeLost:false,good:false,streak:s.streak,verdict:'void',voided:true,lifeGained:false,peekGained:false}};
  }
  const g=grade(data.inches,s.guess,s.streak);
  const lifeGained=g.verdict==='perfect'&&s.lives<MAX_LIVES;
  let lives=Math.max(0,Math.min(MAX_LIVES,s.lives-(g.lifeLost?1:0)+(lifeGained?1:0)));
  // Second chance: the first time the hearts run out, the next bridge is sudden death.
  // Land it within 1 inch and you keep going with one heart; miss and the run is over.
  let sudden=false,saved=false,chanceUsed=!!s.chanceUsed;
  // The Daily Run has no hearts: all 10 bridges get played.
  const daily=s.mode==='daily',trip=s.mode==='trip',fixed=daily||trip;
  if(fixed)lives=s.lives;
  else if(s.sudden){
    if(g.good){lives=1;saved=true;}
    else {
      lives=0;
      // Even a same-side miss of 1½ inches ends the rescue round.
      g.failedSave=true;
      if(!g.lifeLost)g.verdict='way';
      g.lifeLost=true;
    }
  }
  else if(lives===0&&!chanceUsed){sudden=true;chanceUsed=true;}
  const peekGained=g.good&&g.streak%5===0&&s.peeks<MAX_PEEKS&&!trip;
  const total=s.total+g.points;
  // Only a peek that contributes to a scored call breaks the no-peek run.
  return {...s,usedPeek:!!(s.usedPeek||s.peeked),total,best:Math.max(s.best,total),phase:'result',lives,streak:g.streak,
    bestStreak:Math.max(s.bestStreak,g.streak),peeks:s.peeks+(peekGained?1:0),
    history:(s.history+verdictMark[g.verdict]).slice(-200),over:fixed?s.round>=(daily?DAILY_ROUNDS:TRIP_BRIDGES):lives===0&&!sudden,sudden,chanceUsed,
    ...(trip?{stars:(s.stars||'')+starsFor(g)}:{}),
    last:{...g,lifeGained:lifeGained&&!fixed&&!saved,peekGained,saved,lastChance:sudden,...(trip?{stars:starsFor(g)}:{})}};
}
// Quick Call: choice is 'hit', 'clear', or null when the timer ran out.
export function settleQuick(s,choice){
  if(s.phase!=='guess'||s.over||s.mode!=='quick'||!['hit','clear',null].includes(choice))return s;
  const d=currentRound(s),right=choice===(d.inches>0?'clear':'hit');
  const total=s.total+(right?1:0),streak=right?s.streak+1:0;
  return {...s,phase:'result',total,best:Math.max(s.best,total),streak,bestStreak:Math.max(s.bestStreak,streak),
    history:(s.history+(right?'G':'X')).slice(-200),over:!right,
    last:{quick:true,right,choice,timedOut:choice===null,points:right?1:0,mult:1,err:0,good:right,streak,lifeLost:!right,wrongSide:!right,verdict:right?'great':'wrong',lifeGained:false,peekGained:false}};
}
// Tapping the ape during its scene gives back half a heart (once per ape).
export function bonkApe(s){
  if(s.phase!=='result'||!s.last?.voided||s.last.bonked||currentRound(s).surprise!=='ape')return s;
  if(s.mode==='daily')return {...s,last:{...s.last,bonked:true,bonkGain:false}};
  // A recovered half-heart also gets the player out of sudden death.
  return {...s,sudden:false,lives:Math.min(MAX_LIVES,s.lives+.5),last:{...s.last,bonked:true,bonkGain:s.lives<MAX_LIVES}};
}
export function advance(s){
  if(s.phase!=='result'||s.over)return s;
  if(s.last?.voided)return {...s,redo:(s.redo||0)+1,guess:0,phase:'guess',peeked:false,last:null};
  return {...s,round:s.round+1,redo:0,guess:0,phase:'guess',peeked:false,last:null};
}
