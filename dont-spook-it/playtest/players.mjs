/* Good, average and sloppy pretend players on real rounds: who wins, how long it takes and how much of it is waiting.
   node playtest/players.mjs [games per job, default 40] [days, like 1,3,8] [width] [height]
   They only ever feed their friends after rounds and get no help after losing. Compare versions with it, don't predict people. */
import {load} from './sim.mjs';
const [N0='40',D='1,2,3,4,5,6,7,8,9,10',w='390',h='844']=process.argv.slice(2),N=+N0,days=D.split(',').map(Number);
const {api,bots,Journey}=load(new URL('..',import.meta.url).pathname,{seed:77,w:+w,h:+h});
const at=(a,p)=>a.length?[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(p*a.length))]:NaN,pc=n=>Math.round(n*100)+'%',f=n=>Number.isFinite(n)?n.toFixed(1):'-';
const row=(...c)=>console.log(c.map((x,i)=>String(x).padEnd(i<2?8:9)).join(''));
row('day','skill','wins','clover','breath','carrot','bugs','acorn','median','90% in','waiting','steady');
const all={good:[],ok:[],sloppy:[]};
for(const day of days)for(const skill in all){
  const T=[],by=[];let wait=0,steady=0;
  for(let g=0;g<5;g++){const lv=(day-1)*5+Journey.order(day).indexOf(g);let wins=0;
    for(let k=0;k<N;k++){bots(lv,skill,1,g);if(api.s.phase!=='feed')continue;
      const r=api.round;wins++;T.push(r.t);wait+=api.log.alert;if(r.clean===r.looks&&r.peak<.5)steady++}
    by.push(wins/N)}
  all[skill].push(...T);
  row(day,skill,pc(by.reduce((a,b)=>a+b)/5),...by.map(pc),f(at(T,.5)),f(at(T,.9)),pc(wait/T.reduce((a,b)=>a+b,0)),pc(steady/(5*N)));
}
for(const s in all){const T=all[s];console.log(`${s}: half within ${f(at(T,.5))} s, 90% within ${f(at(T,.9))} s, longest ${f(Math.max(...T))} s, ${pc(T.filter(t=>t>=25&&t<=35).length/T.length)} between 25 and 35 s`)}
