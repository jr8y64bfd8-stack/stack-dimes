// Feed the arrow back to the stick. The Express only sets up the starting island for return trips.
import assert from 'node:assert/strict';
import {Player, f1} from './player.mjs';
import {suite, dice, SEED} from './kit.mjs';
import {routes, guidance, arrowPosition} from '../routes.js';
import {lines} from '../transit.js';
const {test,end}=suite();
const stations=lines.flatMap(([, , stops])=>stops.map(([name])=>name));
test('all Express stops can be selected on foot',()=>{
  for(const name of stations) assert(routes[name],name);
});
function follow(name,from) {
  dice(SEED);
  // Navigation to the Needle ends at its foot. The climb is a door puzzle.
  const g=new Player('out').wait(.4), final=name==='Needle'?[-12,7,-30]:routes[name];
  if(from) g.travel(from).wait(.4);
  assert(final,name);
  const way={}; // the game keeps one of these too
  let target,still=0,prev, boarded=[];
  for(let i=0;i<740;i++) {
    if(g.s.crossing || !g.p.ground) {
      if(g.s.crossing && boarded.at(-1)!==g.s.crossing.d) boarded.push(g.s.crossing.d);
      g.wait(.16);
      continue;
    }
    if(Math.hypot(...final.map((x,i)=>g.at[i]-x))<4) {
      assert(!g.s.falls && !g.s.trips);
      return boarded.map(d=>d.kind).join(', ');
    }
    const leg=guidance(name,g.at,way);
    assert(leg.metres>=4,'arrow disappeared early at '+f1(g.at));
    target=leg.target;
    if(name==='Needle' && target===routes.Needle) assert.fail('missed the foot of the tower');
    if(prev && Math.hypot(g.at[0]-prev[0],g.at[2]-prev[2])<.025) still++;
    else still=0;
    if(still>=6 || g.s.falls) break;
    prev=g.at.slice();
    const [x,,z]=target;
    for(let j=0;j<7 && !g.s.crossing;j++) g.frame({...g.toward(x,z),...g.swipe([x,g.at[1],z])});
  }
  assert.fail(name+' stopped at '+f1(g.at)+' aiming for '+f1(target)+' after '+boarded.map(d=>d.to));
}
for(const name of stations) {
  test('follow the arrow from spawn to '+name,()=>follow(name));
  if(name!=='Train') test('follow the arrow back from '+name,()=>follow('Train',name));
}
for(const [from,name] of [['Well','Greenhouse'],['Car Wash',"Tiny's Place"],['Court','Goat Rock'],['Twins','Well'],['Track 2','Needle'],["Tiny's Place",'Needle']])
  test('follow the arrow from '+from+' to '+name,()=>follow(name,from));
test('the arrow makes up its mind',()=>{
  dice(SEED);
  const g=new Player('out').wait(.4).travel('Well').wait(.4), way={};
  let turns=0, last;
  for(let i=0;i<60*12;i++) {
    const [x,,z]=guidance('Greenhouse',g.at,way).target, to=Math.atan2(x-g.at[0],z-g.at[2]);
    if(last!==undefined && Math.cos(to-last)<.2) turns++;
    last=to;
    g.frame(g.s.crossing || !g.p.ground ? {} : g.toward(x,z));
  }
  assert(turns<6,turns+' turns in 12 seconds');
});
test('the tower only counts when you are on it',()=>{
  for(const eye of [[0,21.6,100],[65,16.6,-72]]) assert(guidance('Needle',eye).target[1]<30,'points across open space');
  assert.equal(guidance('Needle',[-14,30,-28]).target,routes.Needle);
});
test('a stop behind you gets an arrow that turns you around',()=>{
  const front=arrowPosition(932,430,false,4,-20,false), back=arrowPosition(932,430,false,4,-20,true);
  assert.equal(front.angle,Math.PI);
  assert(Math.abs(back.angle)>2 && back.angle!==Math.PI && back.dy<front.dy-10,JSON.stringify([front,back]));
});
test('distances include transfers and end at the chosen stop',()=>{
  const e=[0,1.6,32], {target,metres}=guidance('Track 2',e);
  assert(target[0]>7 && target[2]<35 && metres>70);
  for(const [name,p] of Object.entries(routes)) assert(guidance(name,p).metres<4,name);
});
test('distance label clears both thumb layouts',()=>{
  for(const [w,h] of [[740,320],[852,393],[932,430],[393,852],[375,548]]) {
    for(const plunger of [false,true]) for(const x of [-800,0,800]) for(const y of [-900,0,900]) {
      const {dx,dy}=arrowPosition(w,h,plunger,x,y,false);
      assert(Math.abs(dx)>=120 || Math.abs(dy)>=38,'sights covered');
      if(w>h) assert(w/2-Math.abs(dx)-100 >= (plunger ? 248 : 175));
      else assert(h/2+dy>200 && h/2-dy>190 && w/2-Math.abs(dx)>=100);
    }
  }
});
end();
