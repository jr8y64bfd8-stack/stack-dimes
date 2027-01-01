import { wake } from './bodies.js';

// The arrows point out over the gap. A ticket is good in either direction.
const routes = [
  ['Zip line', 'Home', [13,0,40], 'Lower Deck', [-2,-14,58]],
  ['Air lift', 'Lower Deck', [2,-14,70], 'Track 2', [6,19,90]],
  ['Rope swing', 'Lower Deck', [7,-14,65], 'Deep End', [36,-10,69]],
  ['Catapult', 'Deep End', [64,-10,66], 'Twins', [90,-8,63]],
  ['Zip line', 'Twins', [92,-8,40], 'Goat Rock', [90,6,-2]],
  ['Catapult', 'Goat Rock', [62,6,-14], 'Home', [41,0,-14]],
  ['Double spring', 'Goat Rock', [69,6,-30], "Tiny's Place", [68,14,-68]],
  ['Catapult', "Tiny's Place", [52,14,-88], 'Greenhouse', [19,10,-92]],
  ['Air lift', 'Greenhouse', [15,10,-82], 'Home', [15,6,-40]],
  ['Zip line', 'Greenhouse', [-30,10,-120], 'Car Wash', [-66,3,-124]],
  ['Rope swing', 'Car Wash', [-72,3,-103], 'Well', [-72,-4,-50]],
  ['Catapult', 'Well', [-68,-4,-31], 'Home', [-32,0,-27]],
  ['Double spring', 'Escalator', [-86.45,-12,-4], 'Court', [-87,5,13]],
  ['Air lift', 'Greenhouse', [-19,10,-136], 'Big Block view', [-28,34,-170]]
];
export const links = routes.map(([kind,from,a,to,b]) => {
  const dx=b[0]-a[0], dz=b[2]-a[2], span=Math.hypot(dx,dz);
  return {kind,from,a,to,b,span,dx:dx/span,dz:dz/span};
});
export const docks = links.flatMap(({kind,from,a,to,b,span,dx,dz}) => [
  {kind,from,a,to,b,span,dx,dz}, {kind,from:to,a:b,to:from,b:a,span,dx:-dx,dz:-dz}
]);

export const bridge = Array.from({length:40}, (_,i)=>{
  const t=(i+.5)/40;
  return {x:-44-(i+.5)*.75, y:5*t-7*t*(1-t), z:13.9};
});
export function platforms(no) {
  for(const {x,y,z} of bridge) {
    no(x-.375,y-.28,z-1.55,x+.375,y,z+1.55,null);
    for(const side of [-1,1]) {
      const edge=z+side*1.5;
      no(x-.375,y,edge-.06,x+.375,y+1.02,edge+.06,null);
    }
  }
  for(const d of docks) {
    const [x,y,z]=d.a;
    for(const side of [-1,1]) {
      const X=x+side*d.dz*1.45, Z=z-side*d.dx*1.45;
      no(X-.14,y,Z-.14,X+.14,y+height(d),Z+.14,null);
      if(d.kind!=='Double spring') continue;
      const P=x+side*d.dz*1.81, Q=z-side*d.dx*1.81; // a coil as wide as a barrel
      no(P-.42,y,Q-.42,P+.42,y+2.08,Q+.42,null);
    }
    // The frame and the weight of the throwing arm.
    if(d.kind==='Catapult') {
      const X=x-2.35*d.dz+.5*d.dx, Z=z+2.35*d.dx+.5*d.dz;
      no(X-.45,y,Z-.45,X+.45,y+1.9,Z+.45,null);
    }
  }
}
export function height(d) {
  return {'Zip line':6.4,'Rope swing':7,'Air lift':2.2,'Catapult':2.75,'Double spring':1.5}[d.kind];
}
const ease = u => .5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,u)));
export const cable = u => 6.4-4*u*(1-u);

// Rotate the chord of the pendulum to match the two different shore heights.
export function swing(d,u) {
  const rise=d.b[1]-d.a[1], chord=Math.hypot(d.span,rise);
  const halfAngle=1.02, radius=chord/(2*Math.sin(halfAngle)), angle=(2*u-1)*halfAngle;
  const along=radius*Math.sin(angle), high=radius*(Math.cos(halfAngle)-Math.cos(angle));
  return {run:d.span/2+(along*d.span-high*rise)/chord,
    y:5+rise/2+(along*rise+high*d.span)/chord,
    pivot:d.span/2-radius*Math.cos(halfAngle)*rise/chord,
    top:7+rise/2+radius*Math.cos(halfAngle)*d.span/chord};
}

// Whoever is standing on the pad goes over first, a little higher and off to one
// side. Otherwise you'd fly into his back and drop into the gap.
export function clearPad(s,d,g) {
  for(const b of s.bodies) {
    if(b.off || b.held || b.waiting || s.rope?.body===b) continue;
    const x=b.c[0]-d.a[0], z=b.c[2]-d.a[2], up=b.c[1]-d.a[1];
    if(Math.abs(x*d.dz-z*d.dx)>1.9 || Math.abs(x*d.dx+z*d.dz)>2 || up<0 || up>2.6) continue;
    const side=x*d.dz-z*d.dx<0?-2.4:2.4;
    const to=[d.b[0]+d.dx*2+d.dz*side, d.b[1]+.8, d.b[2]+d.dz*2-d.dx*side];
    // The highest arc that stays under the speed limit for loose things.
    let vy, time, over=9;
    do {
      vy=Math.sqrt(2*g*(Math.max(b.c[1],to[1])+over-b.c[1]));
      time=(vy+Math.sqrt(Math.max(0,vy*vy-2*g*(to[1]-b.c[1]))))/g;
    } while(Math.hypot(d.span/time,vy)>25 && --over>0);
    wake(b);
    b.pin=b.idle=b.rest=false;
    b.v=[(to[0]-b.c[0])/time,vy,(to[2]-b.c[2])/time];
    b.w=[4*d.dz,2,-4*d.dx];
    s.events.push({k:'flung',b,who:b.name,v:vy});
  }
}

function board(s,wx,wz,g) {
  const p=s.p, o=s.out, foot=p.e[1]-p.h, hop=!p.ground;
  o.dock=null;
  if(s.rope || s.on || o.run || o.ridingUntil>s.time) return;
  // Jumping through the gate counts as stepping on. Flying past from somewhere else doesn't.
  if(hop && (Math.hypot(p.v[0],p.v[2])>9 || p.v[1]>7)) return;
  let nearest=36;
  for(const d of docks) {
    const x=p.e[0]-d.a[0], z=p.e[2]-d.a[2], r=x*x+z*z, up=foot-d.a[1];
    if(r>=nearest || up<-.2 || up>(hop?2.4:.2)) continue;
    nearest=r; o.dock=d;
    if(Math.abs(x*d.dz-z*d.dx)>(hop?1.2:1) || Math.abs(x*d.dx+z*d.dz)>1) continue;
    // Within 60 degrees of the arrows, at any stick speed. Standing still never boards.
    if(wx*d.dx+wz*d.dz<=.5*Math.hypot(wx,wz)) continue;
    const launch=d.kind==='Catapult'||d.kind==='Double spring';
    s.crossing={d,t:0,u:0,start:[...p.e],base:d.a[1]+p.h,trips:s.trips,launch};
    clearPad(s,d,g);
    o.dock=null;
    p.own=p.light=false;
    p.air=1;
    s.events.push({k:'clack'});
    return;
  }
}

// Anything hanging about in the lane gets out of your way.
function makeWay(s,d) {
  const p=s.p, speed=Math.hypot(...p.v), ahead=2+speed*.35;
  for(const b of s.bodies) {
    if(b.off || b.held) continue;
    const x=b.c[0]-p.e[0], y=b.c[1]-p.e[1]+.5, z=b.c[2]-p.e[2], far=x*x+y*y+z*z;
    if(far>ahead*ahead) continue;
    const t=speed>1 ? Math.max(0,(x*p.v[0]+y*p.v[1]+z*p.v[2])/speed) : 0;
    if(far-t*t>2.6) continue;
    const side=x*d.dz-z*d.dx<0?-1:1;
    wake(b);
    b.pin=b.idle=b.rest=false;
    b.v=[p.v[0]*.6+d.dz*side*9,Math.max(b.v[1],3),p.v[2]*.6-d.dx*side*9];
  }
}

function release(s) {
  s.crossing=null;
  s.out.ridingUntil=s.time+.6;
}

// Set only velocity. The usual speed cap, solid sweeps and doors still apply.
// Jump lets go of a moving handle and keeps the speed at that instant.
export function cross(s,inp,dt,wx,wz,g) {
  if(!s.out) return;
  if(!s.crossing) board(s,wx,wz,g);
  const r=s.crossing;
  if(!r) return;
  const {d,start}=r, {a,b,kind,span,dx,dz}=d, p=s.p;
  if(s.rope || s.on || s.trips!==r.trips || (r.next && Math.hypot(...p.e.map((v,i)=>v-r.next[i]))>.48)) return release(s);
  // Until you're well past the edge, Jump is left over from getting here.
  if(inp.jump && !r.launch && r.u>.15) {
    // Near the bottom, turn some of the swing speed upward to clear the
    // far lip. Keep the heading and let gravity and steering take over.
    if(kind==='Rope swing' && r.u>.32) {
      // Use the lower ballistic angle to the lip, 2.5 m before the dock.
      // At Deep End skip over the bouncy pool to the dry deck beyond it.
      const shore=d.to==='Deep End' ? 22 : -2.5;
      const reach=(b[0]-p.e[0])*dx+(b[2]-p.e[2])*dz+shore;
      const rise=b[1]+.2-(p.e[1]-p.h);
      const flat=Math.hypot(p.v[0],p.v[2]), speed=Math.hypot(...p.v);
      const disc=speed**4-g*(g*reach**2+2*rise*speed**2);
      const slope=(speed**2-Math.sqrt(Math.max(0,disc)))/(g*reach);
      const up=Math.min(21,speed*slope/Math.hypot(1,slope));
      if(flat>1 && up>Math.max(5,p.v[1])) {
        const k=Math.sqrt(speed**2-up**2)/flat;
        p.v=[p.v[0]*k,up,p.v[2]*k];
      }
    }
    p.v[1]=Math.max(5,p.v[1]);
    // Let go late and the swing is still carrying you up and out. Don't sail past the bank.
    if(kind==='Rope swing' && r.u>.7) {
      const past=d.to==='Deep End' ? 24 : 2;
      const reach=(b[0]-p.e[0])*dx+(b[2]-p.e[2])*dz+past, flat=p.v[0]*dx+p.v[2]*dz;
      const fall=p.v[1]**2-2*g*(b[1]-(p.e[1]-p.h));
      const farthest=fall>0 ? reach*g/(p.v[1]+Math.sqrt(fall)) : Infinity;
      if(flat>farthest) p.v=[dx*farthest,p.v[1],dz*farthest];
    }
    return release(s);
  }
  r.t+=dt;
  const delay=kind==='Catapult' ? .16 : .48;
  const t=r.t-delay, lift=ease(r.t/delay);
  let y=0, run=0;
  if(r.launch) {
    if(t>=0) {
      // A real throw. Once clear of the sling you can steer, shoot or grab a wall.
      const peak=Math.max(a[1],b[1])+(kind==='Double spring'?12:7);
      const vy=Math.sqrt(2*g*(peak-a[1])), flight=(vy+Math.sqrt(2*g*(peak-b[1])))/g;
      s.out.goatsWait=s.time+flight+3;
      p.v=[(b[0]-p.e[0])/flight,vy,(b[2]-p.e[2])/flight];
      p.ground=p.own=p.light=false;
      p.air=1;
      s.events.push({k:'launched',v:vy});
      return release(s);
    }
    if(kind==='Double spring') y=.75*Math.sin(Math.PI*r.t/delay);
  } else {
    const duration=kind==='Rope swing'?span/15:Math.hypot(span,b[1]-a[1])/18;
    const u=ease(t/duration), settle=ease((t-duration)/delay);
    if(t>=duration+delay) {
      p.v=[0,-1,0];
      s.out.goatsWait=s.time+3;
      s.events.push({k:'hopoff'});
      return release(s);
    }
    run=span*u;
    const rise=b[1]-a[1];
    if(kind==='Rope swing') {
      const arc=swing(d,u);
      run=arc.run;
      y=arc.y-5*(1-lift+settle);
    } else if(kind==='Zip line') {
      y=rise*u+cable(u)-2.4-4*(1-lift+settle);
    } else {
      // The updraft peaks over the high shore, then eases you onto the grate.
      // On a steep one you go up first, or whatever you're carrying catches under the edge.
      const wait=rise>span ? .3 : .12;
      run=span*ease((t/duration-wait)/(.88-wait));
      y=rise*u+4*(lift-settle)+5*Math.sin(Math.PI*u);
    }
    r.u=u;
  }
  if(!r.launch && r.t>.1) makeWay(s,d);
  r.next=[a[0]+dx*run+(start[0]-a[0])*(1-lift),r.base+(start[1]-r.base)*(1-lift)+y,a[2]+dz*run+(start[2]-a[2])*(1-lift)];
  p.v=r.next.map((v,i)=>(v-p.e[i])/dt);
}
