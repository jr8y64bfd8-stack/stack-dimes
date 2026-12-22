import {readFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';
const {Hunt,BEASTS}=new Function(readFileSync(fileURLToPath(new URL('./hunt-model.js',import.meta.url)),'utf8')+'\nreturn {Hunt,BEASTS}')();
/* Pretend players. react = seconds to notice a change, tremor = how much a "still" thumb drifts */
const BOTS={good:{react:.24,var:.06,tremor:5,slip:.03,stroke:150},average:{react:.36,var:.12,tremor:9,slip:.1,stroke:150},sloppy:{react:.52,var:.2,tremor:15,slip:.2,stroke:240}};
const Night=new Function(readFileSync(new URL('./night-model.js',import.meta.url),'utf8')+';return NightModel')();
function run(bot,level,care,seed){
  const R=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const h=new Hunt({night:level,rnd:R,...care}),g=()=>(R()+R()+R()-1.5)/1.5;let speed=0,want='pet',wait=0,plan='pet',held=false,dt=1/60;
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
    /* petting stops when the friend is calm enough; strokes speed up and slow down */
    let target=want==='pet'?(h.fear>.12?bot.stroke*(.75+.5*Math.sin(h.t*5)):bot.tremor):bot.tremor*(.6+R()*.8);
    if(missed&&h.looking&&h.late<duration)target=drift;
    speed+=(target-speed)*(1-Math.exp(-dt/.06));h.step(dt,held,Math.abs(speed));
  }
  return h}
const N=1500,pct=n=>Math.round(n/N*100)+'%';let ok=true;
// These are model charge rates. Browser playtests check that charge reaches the win card.
for(const [care,name] of [[{hearts:0,strength:1},'new friend'],[{hearts:2,strength:6},'cared for'],[{hearts:5,strength:20},'best friend']]){
  console.log('--',name);
  for(const [k,bot] of Object.entries(BOTS)){
    const row=[];
    for(let L=1;L<=5;L++){
      if(care.strength<Night.REQUIRED[L-1]){row.push('locked');continue}
      let w=0;
      for(let i=1;i<=N;i++){
        const h=run(bot,L,care,i);
        if(!h.over)throw Error('Timed out on night '+L);
        if(h.state==='charge')w++;
      }
      if(k==='good'&&w<N*.65)throw Error('Careful player blocked on night '+L);
      row.push(pct(w));
    }
    console.log(k.padEnd(8),row.join(' | '));
  }
}
console.log('Average at entry strength on each night, 2 hearts', Night.REQUIRED.map((strength,i)=>{
  let w=0;
  for(let seed=1;seed<=N;seed++)if(run(BOTS.average,i+1,{strength,hearts:2},seed).state==='charge')w++;
  return pct(w)
}).join(' | '));
/* Rules that must hold */
const must=(v,m)=>{if(!v){ok=false;console.log('FAIL',m)}},rnd=()=>.5;
must(BEASTS.length===5,'Five beasts');
for(let night=1;night<=5;night++){const n='night '+night+': ';
  let h=new Hunt({night,rnd});while(!h.over)h.step(1/60,false,0);must(h.why==='panic',n+'letting go must end in panic');
  h=new Hunt({night,rnd});while(!h.over)h.step(1/60,true,200);must(h.why==='seen',n+'stroking non-stop must get you seen');
  h=new Hunt({night,rnd});while(!h.over)h.step(1/60,true,4);must(h.why==='panic',n+'never stroking must end in panic, got '+h.why);
  for(const speed of [29,37,38,39]){
    h=new Hunt({night,rnd,hearts:5,strength:20});
    while(!h.over&&h.state!=='lunge')h.step(1/60,true,speed);
    must(h.state==='lost',n+'constant speed '+speed+' bypassed freezes');
  }
  const pet=h=>['stalk','brush','quiet','leave','tease','snap'].includes(h.state)&&h.fear>.1?140:4;
  h=new Hunt({night,rnd});while(!h.over)h.step(1/60,true,pet(h));must(h.why==='slow',n+'holding through the lunge must lose, got '+h.why);
  h=new Hunt({night,rnd});while(!h.over){if(h.state==='lunge')h.release();else h.step(1/60,true,pet(h))}must(h.state==='charge'&&h.caught===0,n+'a careful player must win clean');
  h=new Hunt({night,rnd});while(!h.over&&h.state!=='coil')h.step(1/60,true,pet(h));const before=h.seen;h.release();must(h.seen>before+.3&&!h.over,n+'letting go early must cost, not end it')}
let h=new Hunt({night:2,rnd});while(!h.over)h.step(1/60,true,h.looking||h.state==='warn'?4:420);must(h.why==='loud'||h.why==='seen','The Listener must hear fast strokes, got '+h.why);
h=new Hunt({night:5,rnd});must(h.beats.some(b=>b.k==='feint'),'The Copycat must fake a jump');
console.log(ok?'Hunt rules passed':'Hunt rules FAILED');if(!ok)process.exit(1);
