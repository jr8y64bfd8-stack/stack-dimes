// The Island Express. Each platform has a level landing, a view of the
// activity and space in front for a passenger. Coordinates are at foot level.
import { T, letGo, castWalls, inSolid, len, sub } from './sim.js';
import { pin } from './stunts.js';

export const lines = [
  ['Local', '#ffcd46', [
    ['Train','Start the race', 0,0,32, -1.36],
    ['Home','Bring blocks back', 0,.14,9, 0],
    ['Playground','Meet the goofs', 12,0,25, 1.2],
    ['Baggage Returns','Throw a suitcase', 33,0,36.5, -1.57],
    ['Bloom Depot','Launch a pot', 28,0,46, 3.14]
  ]],
  ['Play', '#74ecc9', [
    ['Goat Field','Chase a goat', 28,0,-6, -1.57],
    ['Gum Garden','Bounce up', -39,0,12, 0],
    ['Deep End','Try a high dive', 42,-10,64, -2.27],
    ['Court','Shoot hoops', -87,5,23, -1.57,.16],
    ['Escalator','Bring the mechanic', -90,-12,-18.5, 3.14]
  ]],
  ['Heights', '#ffa6cc', [
    ['Needle','Fly through rings', -19,46,-31, 3.14,-.2],
    ['Goat Rock','Climb the hill', 70,6,-19, -.13,.08],
    ['Twins','Scale the towers', 110,-8,62, 0,.35],
    ['Car Wash','Climb the laundry', -85,3,-104, -.35,.64],
    ['Big Block view','Aim for the giant', -27,34,-170, -.54,.52]
  ]],
  ['Detours', '#91d7ff', [
    ['Lower Deck','Find the old train', -8,-14,63, 3.14],
    ['Track 2','Ride the roof', 16,19,105, -3.08],
    ['Greenhouse','Break the glass', -18,10,-110, 0],
    ["Tiny's Place",'Get past the guard', 65,14.05,-72, 0],
    ['Well','Dive into the void', -80,-4,-29, 0,-.28]
  ]]
];
const platforms = new Map(lines.flatMap(([, , stops])=>stops.map(([name,tip,...at])=>[name,{tip,at}])));

// Try the centre first, then nearby positions if somebody left a door
// or a suitcase on our mark. Never clear their doors to make room.
function landing(s,[x,y,z,yaw,pitch=0]) {
  const sn=Math.sin(yaw), cs=Math.cos(yaw);
  const full=T.hold+(s.held?.half[1]>.4 ? .2 : 0);
  const clear=(at,r)=>!s.bodies.some(b=>!b.held && !b.off && len(sub(b.c,at))<r)
    && !s.portals.some(k=>k && len(sub(k.c,at))<2.05);
  for(const back of [0,1.6,-1.6]) for(const side of [0,-1.4,1.4,-2.8,2.8]) {
    const a=x+side*cs+back*sn, b=z-side*sn+back*cs;
    const eye=[a,y+T.eye,b], chest=[a,y+.8,b];
    const hand=[a-sn*full*Math.cos(pitch),eye[1]-.5+full*Math.sin(pitch),b-cs*full*Math.cos(pitch)];
    if (!clear(chest,1.35) || (s.held && !clear(hand,1.35))) continue;
    if (![[-.35,-.35],[.35,-.35],[.35,.35],[-.35,.35],[0,0]].every(([dx,dz])=>{
      const floor=castWalls([a+dx,y+1.9,b+dz],[0,-1,0],2);
      return floor && Math.abs(floor.t-1.9)<.02;
    })) continue;
    if (s.held && (inSolid(hand) || castWalls(chest,[-sn,0,-cs],full+.65))) continue;
    return {eye,hand,yaw,pitch};
  }
}

export function ride(s,name) {
  const o=s.out, stop=platforms.get(name);
  if (!o || !stop) return false;
  const local=s.held?.it?.lost?.name || (s.held?.name==='kevin' && 'Kevin');
  const place=landing(s,stop.at);
  if (!place) return false;
  const {eye,hand,yaw,pitch}=place;
  if(local) letGo(s,[0,0,0],0);
  if (o.club.race) pin(s,null);
  Object.assign(o,{dock:null,ridingUntil:0,arrivedAt:s.time,arrivalName:name,arrivalTip:local ? local+" got off at the first stop. Before departure." : stop.tip,zone:null,run:null,feet:null,was:[...eye],climb:null,lap:0});
  Object.assign(s,{crossing:null,rope:null,on:null,deck:null,into:-1,flying:false,tripAt:null,kicks:T.kicks});
  Object.assign(s.p,{e:eye,safe:[...eye],v:[0,0,0],h:T.eye,yaw,pitch,tilt:[0,0,0,1],
    ground:true,air:0,bonk:0,light:false,own:true,from:eye[1],flip:null,calm:0,splat:0});
  if (s.held) Object.assign(s.held,{c:hand,net:[...hand],v:[0,0,0],w:[0,0,0],far:0});
  return true;
}

export function clearPlatform(title,bubbles,quiet,talk) {
  title.classList.remove('go');
  for(const b of bubbles.splice(0)) b.el.remove();
  for(const name in quiet) delete quiet[name];
  for(const name in talk) talk[name]=0;
}
