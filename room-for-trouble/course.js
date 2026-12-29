// All markers share the loose-object draw. They are holograms, not walls.
import { part, grp } from './parts.js';
import { gates, hiddenStop, ghostAt, near } from './stunts.js';

const ink=0x112340, gold=0xffca32, mint=0x5affec, cream=0xfff5cc;
function ticket(color) {
  const face=[
    [0,0,0,.74,.47,.1,color], [0,.22,0,.85,.13,.11,color], [0,-.22,0,.85,.13,.11,color],
    [-.21,.03,0,.055,.14,.13,ink], [.06,.03,0,.055,.14,.13,ink],
    [-.07,-.105,0,.11,.038,.13,ink], [.2,0,0,.02,.56,.13,ink],
    [0,.35,0,.37,.14,.14,ink], [0,.29,0,.6,.05,.23,ink], [0,.36,0,.1,.06,.16,gold]
  ];
  for(let i=-2;i<=2;i++) face.push([.29,i*.085,0,.07,.03,.13,ink]);
  return part(face);
}
export function markers() {
  const root=part([]), ring=grp(root), courier=ticket(mint), prize=ticket(0xbcff33);
  root.add(courier,prize);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    const tile=part([[0,0,0,.48,.13,.13,i%2 ? gold : cream]],1.72*Math.sin(a),.14,1.72*Math.cos(a));
    tile.rotation.y=a;
    ring.add(tile);
  }
  const arrow=part([[-.13,0,0,.26,.22,.15,gold],[.13,0,0,.26,.22,.15,gold],
    [-.25,.13,0,.24,.2,.15,gold],[.25,.13,0,.24,.2,.15,gold],
    [0,-.13,0,.26,.13,.15,gold]]);
  ring.add(arrow);
  const flag=part([[0,0,0,.9,.63,.09,ink]]);
  for(let i=0;i<4;i++) for(let j=0;j<3;j++) if((i+j)%2) flag.add(part([[(i-1.5)*.214,(j-1)*.2,0,.214,.20,.11,cream]]));
  ring.add(flag);
  const at=[];
  return function pose(s,calm) {
    const e=s.p.e, c=s.out.club, r=c.race, t=calm ? 0 : s.time;
    prize.visible=!c.book.stamps.secret && near(e,hiddenStop,12);
    if(prize.visible) {
      prize.position.set(0,1.34+.12*Math.sin(t*3),hiddenStop[2]);
      prize.rotation.y=Math.atan2(e[0],e[2]-hiddenStop[2]);
      prize.rotation.z=.12*Math.sin(t*2);
    }
    ring.visible=!!r;
    courier.visible=false;
    if(r) {
      const g=gates[r.next];
      ring.position.set(g[0],0,g[2]);
      const a=Math.atan2(e[0]-g[0],e[2]-g[2]);
      arrow.rotation.y=flag.rotation.y=a;
      arrow.position.y=1.9+Math.sin(t*5)*.11;
      flag.position.y=arrow.position.y+.6;
      flag.visible=!r.next || r.next===gates.length-1;
      if(r.next && ghostAt(c.book.best,r.time,at) && !near(e,at,.85)) {
        courier.visible=true;
        courier.position.set(at[0],at[1]-.38,at[2]);
        courier.rotation.y=Math.atan2(e[0]-at[0],e[2]-at[2]);
        courier.rotation.z=.16*Math.sin(t*12);
      }
    }
    if(!prize.visible && !r) return null;
    root.updateMatrixWorld(true);
    return root;
  };
}
