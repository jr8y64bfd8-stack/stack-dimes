// Bearings are for the next walk or ride. The two climbing challenges still
// finish with a player-chosen jump or door.
import {docks} from './crossings.js';

export const routes = {
  'Bloom Depot': [26,1,51], 'Baggage Returns': [33,1,36.5],
  'Home': [0,1,9], 'Train': [0,1,32], 'Goat Field': [32,1,-5],
  'Gum Garden': [-39,1,12], 'Deep End': [42,-9,65],
  'Court': [-87,6,24], 'Track 2': [0,20,100], 'Needle': [-14,47,-28],
  'Big Block': [0,99,-215], 'Greenhouse': [-18,11,-113], 'Playground': [15,1,22],
  'Lower Deck': [-8,-13,63], 'Escalator': [-90,-11,-18.5], 'Twins': [110,-7,62],
  'Goat Rock': [70,7,-19], 'Car Wash': [-85,4,-104], 'Well': [-80,-3,-29],
  "Tiny's Place": [65,15,-72], 'Big Block view': [-27,35,-170]
};

// A small walking network follows cleared paths around the parked train,
// railings, towers and pools. Dock positions come from the rides themselves.
const edges=[], walks=[], ramps=new Map(), transfers=new Map();
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
function edge(a,b,ride) {
  const length=distance(a,b);
  const e={a,b,length,cost:ride?length*.3+6:length};
  edges.push(e);
  if(!ride) walks.push(e);
}
function walk(...points) {
  let prev;
  for(const p of points) {
    const here=typeof p==='string'?routes[p]:p;
    if(prev) edge(prev,here);
    prev=here;
  }
}
const ramp=(a,b)=>ramps.get(a+'>'+b);
for(const d of docks) {
  const [x,y,z]=d.a, start=[x-d.dx*2.1,y+1,z-d.dz*2.1];
  ramps.set(d.from+'>'+d.to,start);
  transfers.set(d.a,d);
  walk(start,d.a);
  if(transfers.has(d.b)) edge(d.a,d.b,true);
}

const returns=[22,1,37], west=[-10.2,1,16], north=[-10.2,1,-12.4], stairs=[0,1,-12.4], bend=[8.45,1,33], hub=[0,1,17];
const corner=[10.5,1,28.7], turn=[15,1,36], landing=[0,7,-23], needleBase=[-12,7,-30];
walk('Home',hub,'Train',bend,turn,ramp('Home','Lower Deck'));
walk(turn,returns,'Baggage Returns');
walk(landing,[-7.5,7,-27],needleBase);
walk([-12,1,-19],north); // where you land after stepping off the roof
walk(returns,'Bloom Depot');
walk(bend,[8.2,1,29.9],corner,[10,1,21],[10,1,-5],'Goat Field',[39,1,-13],ramp('Home','Goat Rock'));
walk(corner,[15,1,28],'Playground');
walk('Train',[-9,1,30],west,north,stairs,landing,[10,7,-26],[11,7,-33],ramp('Home','Greenhouse'));
walk(west,hub);
walk(west,[-15,1,13],[-24,1,10],[-34,1,11],'Gum Garden');
walk('Gum Garden',[-41,1,14],[-76,6,14],'Court',ramp('Court','Escalator'));
walk('Gum Garden',[-35,1,9],[-35,1,-12],[-32,1,-16],ramp('Home','Well'));
walk('Escalator',[-86,-11,-17],ramp('Escalator','Court'));
const lower=[2,-13,63];
walk(ramp('Lower Deck','Home'),'Lower Deck',lower,ramp('Lower Deck','Deep End'));
walk(ramp('Lower Deck','Home'),lower,ramp('Lower Deck','Track 2'));
walk(ramp('Track 2','Lower Deck'),[3,20,95],[2,20,100],'Track 2');
walk(ramp('Deep End','Lower Deck'),[39.5,-9,69],'Deep End',[41,-9,61],[60,-9,61],ramp('Deep End','Twins'));
walk(ramp('Twins','Deep End'),[105,-7,64],'Twins',[108,-7,42.7],ramp('Twins','Goat Rock'));
walk(ramp('Goat Rock','Twins'),[75,7,-5],'Goat Rock',ramp('Goat Rock','Home'));
walk('Goat Rock',ramp('Goat Rock',"Tiny's Place"));
walk(ramp("Tiny's Place",'Goat Rock'),"Tiny's Place",[54.5,15,-77.7],[53,15,-81.5],ramp("Tiny's Place",'Greenhouse'));
const runway=[15,11,-96], greenhouse=[-29,11,-111], wash=[-75,4,-105];
walk(ramp('Greenhouse','Home'),runway,[12,11,-105],'Greenhouse',greenhouse,ramp('Greenhouse','Car Wash'));
walk(runway,ramp('Greenhouse',"Tiny's Place"));
walk(ramp('Greenhouse','Car Wash'),[-29,11,-128],[-19,11,-128],ramp('Greenhouse','Big Block view'));
walk('Big Block view',[-26.5,35,-172],ramp('Big Block view','Greenhouse'));
walk(ramp('Car Wash','Greenhouse'),[-66,4,-118],[-66.5,4,-107],[-67,4,-105],ramp('Car Wash','Well'),wash,[-75,4,-102],[-85,4,-102],'Car Wash');
const wellTurn=[-73,-3,-31];
walk(ramp('Well','Car Wash'),[-70,-3,-42],wellTurn,'Well');
walk(wellTurn,ramp('Well','Home'));

// Work back from the selected stop once. Each frame just picks the nearest
// walking segment, so a fall, a door or a change of plans needs no reset.
const plans=new Map();
function plan(goal) {
  if(plans.has(goal)) return plans.get(goal);
  const costs=new Map([[goal,0]]), next=new Map();
  let changed=true;
  while(changed) {
    changed=false;
    for(const {a,b,cost} of edges) {
      const x=costs.get(a)??Infinity, y=costs.get(b)??Infinity;
      if(x+cost<y) { costs.set(b,x+cost); next.set(b,a); changed=true; }
      if(y+cost<x) { costs.set(a,y+cost); next.set(a,b); changed=true; }
    }
  }
  // Use the ride discount to choose a path, never to count metres.
  const metres=new Map([[goal,0]]);
  function remaining(p) {
    if(!metres.has(p)) metres.set(p,distance(p,next.get(p))+remaining(next.get(p)));
    return metres.get(p);
  }
  for(const p of next.keys()) remaining(p);
  const result={costs,next,metres};
  plans.set(goal,result);
  return result;
}

const approach=name=>name==='Big Block'?routes['Big Block view']:name==='Needle'?needleBase:routes[name];
// Up on the tower itself, or on its way up. High platforms elsewhere don't count.
const onNeedle=eye=>eye[1]>14 && eye[0]>-32 && eye[0]<-6 && eye[2]>-46 && eye[2]<-16;

// Where to point: along the nearest path, a few steps ahead of you. Off the path it
// leads back onto it first, so it doesn't cut across a pool or a railing.
// way remembers the path you're on. Two paths that are equally close would take turns otherwise.
function heading(name,eye,way) {
  const goal=approach(name), done=at=>({at,node:at,metres:distance(eye,at)});
  if((name==='Needle' && onNeedle(eye)) || (name==='Big Block' && eye[2]<-171)) return done(routes[name]);
  // The roof has a single walk-off opening on this side.
  const last=distance(goal,routes[name]);
  if(eye[1]>42 && eye[0]>=-26 && eye[0]<=-12 && eye[2]>=-39 && eye[2]<=-22) {
    const at=[-19,47,-27+4*Math.min(1,Math.max(0,(.5-Math.abs(eye[0]+19))/.3))];
    return {at,node:at,metres:distance(eye,at)+distance(at,goal)+last};
  }
  if(distance(eye,goal)<4) return {...done(routes[name]), metres:distance(eye,goal===routes[name]?goal:routes[name])};
  const {costs,next,metres}=plan(goal);
  let best, kept;
  for(const w of walks) {
    const {a,b,length}=w;
    const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2];
    const x=eye[0]-a[0], y=eye[1]-a[1]-.6, z=eye[2]-a[2];
    const t=Math.min(1,Math.max(0,(x*dx+y*dy+z*dz)/(length*length)));
    const off=Math.sqrt((x-t*dx)**2+(y-t*dy)**2+(z-t*dz)**2);
    if(!best || off<best.off) best={w,t,off};
    if(way && way.name===name && way.w===w) kept={w,t,off};
  }
  if(kept && kept.off<best.off+1.2) best=kept;
  if(way) { way.name=name; way.w=best.w; }
  const {w:{a,b,length},t,off}=best;
  const first=costs.get(a)+t*length<costs.get(b)+(1-t)*length;
  let node=first?a:b, left=(first?t:1-t)*length;
  if(next.has(node) && Math.hypot(eye[0]-node[0],eye[2]-node[2])<.92 && !transfers.has(node)) {
    const from=node;
    node=next.get(node);
    if(way) way.w=walks.find(w=>w.a===from && w.b===node || w.b===from && w.a===node) ?? way.w;
    return {at:node,node,metres:distance(eye,node)+metres.get(node)+last};
  }
  const ahead=Math.min(left,3+Math.max(0,1.6-off)*20), k=(first?-1:1)*ahead/(length||1);
  const u=Math.min(1,Math.max(0,t+k));
  const at=ahead>=left ? node : a.map((v,i)=>v+(b[i]-v)*u);
  return {at,node,metres:distance(eye,at)+left-ahead+metres.get(node)+last};
}
export const destination=(name,eye,way)=>heading(name,eye,way).at;

export function guidance(name,eye,way) {
  const {at,metres}=heading(name,eye,way);
  return {target:at, metres};
}

// Keep the whole label clear of thumbs on either control layout. Allow half
// the longest label, then reserve the button columns on short, wide screens.
export function arrowPosition(w,h,plunger,x,y,back) {
  const sideways=w>h;
  const edge=sideways ? (plunger ? 279 : 205) : 0;
  const wide=Math.max(16,w/2-110-edge);
  const up=sideways ? h*.24 : Math.max(15,Math.min(h*.24,h/2-205));
  const low=sideways ? h*.14 : Math.max(5,Math.min(h*.14,h/2-(plunger?284:210)));
  const out=back || Math.abs(x)>wide || y>up || y< -low;
  const k=out ? 1/Math.max(Math.abs(x)/wide, y>0 ? y/up : -y/low, .001) : 1;
  const dx=x*k;
  let dy=y*k;
  // Leave room for the sights when the next waypoint is straight ahead.
  if(Math.abs(dx)<120 && Math.abs(dy)<38) dy=dy<0 && low>=38 ? -38 : Math.min(up,38);
  return {dx,dy,angle:out ? Math.atan2(x,y) : Math.PI};
}
