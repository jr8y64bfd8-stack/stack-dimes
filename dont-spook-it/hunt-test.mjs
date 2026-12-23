import {readFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';
const {Hunt,BEASTS}=new Function(readFileSync(fileURLToPath(new URL('./hunt-model.js',import.meta.url)),'utf8')+'\nreturn {Hunt,BEASTS}')();
/* Pretend players. react = seconds to notice a change, tremor = how much a "still" thumb drifts */
const BOTS={good:{react:.24,var:.06,tremor:5,slip:.03,stroke:150},average:{react:.36,var:.12,tremor:9,slip:.1,stroke:150},sloppy:{react:.52,var:.2,tremor:15,slip:.2,stroke:240}};
const {Journey}=new Function(readFileSync(new URL('./journey-model.js',import.meta.url),'utf8')+';return {Journey}')();
function run(bot,night,care,seed){
  const R=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const h=new Hunt({night,rnd:R,...care}),g=()=>(R()+R()+R()-1.5)/1.5;let speed=0,want='pet',wait=0,plan='pet',held=false,dt=1/60;
  let lastState='',missed=false,duration=0,drift=0;
  while(!h.over&&h.t<200){
    if(h.state!==lastState){lastState=h.state;
      const next=['tease','back','warn','flick','dark','stare','loom','coil','feint'].includes(h.state)?'still':h.state==='lunge'?'go':'pet';
      if(next!==plan){plan=next;wait=Math.max(.12,bot.react+g()*bot.var)}
      missed=h.looking&&R()<bot.slip;
      if(missed){duration=.4+.64*R();drift=55+90*R()}
      if(h.state==='feint'&&R()<bot.slip)h.release()}
    if(wait>0&&(wait-=dt)<=0)want=plan;
    if(!held){held=true;h.grab()}
    if(want==='go'&&held){h.release();break}
    /* petting stops when the friend is calm enough; the thumb speeds up and slows down */
    let target=want==='pet'?(h.fear>.12?bot.stroke*(.75+.5*Math.sin(h.t*5)):bot.tremor):bot.tremor*(.6+R()*.8);
    if(missed&&h.looking&&h.late<duration)target=drift;
    speed+=(target-speed)*(1-Math.exp(-dt/.06));h.step(dt,held,Math.abs(speed));
  }
  return h}
const N=700,pct=n=>String(Math.round(n/N*100)).padStart(3);let ok=true;
const must=(v,m)=>{if(!v){ok=false;console.log('FAIL',m)}},rnd=()=>.5;
/* These are model rates. The browser playtests check that a win reaches the morning card.
   Strength is what each night asks for, half of it, or twice as much */
const rate=(bot,n,care)=>{let w=0;for(let i=1;i<=N;i++){const h=run(bot,Journey.beast(n),{level:Journey.fierce(n),need:Journey.need(n),calm:n>4?.9:1,hearts:Math.min(5,n>>1),...care},i);if(!h.over)throw Error('Timed out on night '+n);if(h.state==='charge')w++}return w/N};
const NIGHTS=[1,2,3,4,5,6,8,10,15,20],table={};
console.log('win %'.padEnd(20),NIGHTS.map(n=>String(n).padStart(3)).join(' '));
for(const [name,k,mercy] of [['half',.5,0],['enough',1,0],['twice',2,0],['half, 6 losses',.5,1]])for(const [who,bot] of Object.entries(BOTS)){
  const row=table[name+who]=NIGHTS.map(n=>rate(bot,n,{strength:Math.round(Journey.need(n)*k),mercy}));
  console.log((name+' '+who).padEnd(20),row.map(v=>pct(v*N)).join(' '));
}
NIGHTS.forEach((n,i)=>{
  must(table.enoughgood[i]>.65,'A careful player gets blocked on night '+n);
  must(table.enoughaverage[i]>.4,'An average player gets blocked on night '+n);
  must(table.twiceaverage[i]>=table.halfaverage[i]+.05,'Strength has to matter on night '+n);
  must(table['half, 6 lossessloppy'][i]>.35,'Nobody may get stuck on night '+n);
});
/* Rules that must hold */
must(BEASTS.length===5,'Five beasts');
for(let night=1;night<=5;night++){const n='night '+night+': ';
  let h=new Hunt({night,rnd});while(!h.over)h.step(1/60,false,0);must(h.why==='panic',n+'letting go must end in panic');
  h=new Hunt({night,rnd});while(!h.over)h.step(1/60,true,200);must(h.why==='seen',n+'petting non-stop must get you seen');
  h=new Hunt({night,rnd});while(!h.over)h.step(1/60,true,4);must(h.why==='panic',n+'never petting must end in panic, got '+h.why);
  for(const speed of [29,37,38,39]){
    h=new Hunt({night,rnd,hearts:5,strength:500});
    while(!h.over&&h.state!=='lunge')h.step(1/60,true,speed);
    must(h.state==='lost',n+'constant speed '+speed+' bypassed freezes');
  }
  const pet=h=>['stalk','brush','quiet','leave','tease','snap'].includes(h.state)&&h.fear>.1?140:4;
  h=new Hunt({night,rnd});while(!h.over)h.step(1/60,true,pet(h));must(h.why==='slow',n+'holding through the lunge must lose, got '+h.why);
  h=new Hunt({night,rnd});while(!h.over){if(h.state==='lunge')h.release();else h.step(1/60,true,pet(h))}must(h.state==='charge'&&h.caught===0,n+'a careful player must win clean');
  h=new Hunt({night,rnd});while(!h.over&&h.state!=='coil')h.step(1/60,true,pet(h));const before=h.seen;h.release();must(h.seen>before+.3&&!h.over,n+'letting go early must cost, not end it')}
let h=new Hunt({night:2,rnd});while(!h.over)h.step(1/60,true,h.looking||h.state==='warn'?4:420);must(h.why==='loud'||h.why==='seen','The Listener must hear fast petting, got '+h.why);
h=new Hunt({night:5,rnd});must(h.beats.some(b=>b.k==='feint'),'The Copycat must fake a jump');
console.log(ok?'Hunt rules passed':'Hunt rules FAILED');if(!ok)process.exit(1);
