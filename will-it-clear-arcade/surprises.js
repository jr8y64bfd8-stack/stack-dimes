const ink='#363143',soot='#625563';
const clamp=value=>Math.max(0,Math.min(1,value));
const mix=(a,b,t)=>a+(b-a)*t;
function steppedCloud(d,x,y,r,fill) {
  const a=Math.max(1,r);
  d.r(x-a,y-a*.55,2*a,a*1.1,fill);
  d.r(x-a*.72,y-a*.79,a*1.44,a*1.58,fill);
  d.r(x-a*.46,y-a*.94,a*.92,a*1.88,fill);
}
function starburst(d,x,y,r,fill,rot) {
  const pts=[];
  for(let i=0;i<20;i++){
    const a=i*Math.PI/10+rot, len=i%2?r*.52:r*(i%4===0?1:.83);
    pts.push([x+Math.cos(a)*len,y+Math.sin(a)*len]);
  }
  d.p(pts,fill);
}
export function explosion(d,x,y,t) {
  if(t<.42){
    const u=t/.42, k=(.28+.72*Math.sin(Math.PI*Math.min(1,u*1.7)/2))*(1-.32*u);
    starburst(d,x,y,37*k,ink,.1);starburst(d,x,y,32*k,'#ec673b',.1);
    starburst(d,x,y,24*k,'#ffc84c',.27);starburst(d,x,y,13*k,'#fff4bb',.22);
    for(let i=0;i<8;i++){
      const a=i*2.4,dist=23+u*35,s=Math.max(1,4-u*4);
      d.r(x+Math.cos(a)*dist,y+Math.sin(a)*dist,s,s,i%2?'#ffcc63':'#e67d50');
    }
  }
  if(t<.18||t>1.15)return;
  const u=(t-.18)/.97;
  for(let i=0;i<6;i++){
    const a=i*2.4,r=(8+i%3)*Math.sin(Math.PI*u);
    const px=x+Math.cos(a)*(9+u*21)-u*14,py=y+Math.sin(a)*(6+u*9)-u*31;
    steppedCloud(d,px,py,r,soot);steppedCloud(d,px-1,py-2,r*.69,'#a29a9e');
  }
}
export const surpriseGags={
  pterodactyl:{title:'In-flight snack!',description:'A pterodactyl gulps down the parachuting driver and spits out the hat.'},
  missile:{title:'Special air mail!',description:'A cartoon missile blows the vehicle to bits before it reaches the bridge.'},
  ape:{title:'Ape crossing!',description:'A giant ape flattens the vehicle, beats its chest, and puts an L on its forehead.'},
  ufo:{title:'Recycled!',description:'A flying saucer beams down and crushes the vehicle like a soda can.'}
};
export const BITE_TIME=1.23;
function paintBird(d,flap,gape){
  const {p,r}=d;
  // Coordinates are anchored at the beak tip, so the chomp can be aligned with the driver.
  p([[-25,1],[-34,-4],[-40,-12],[-42,-26-flap*7],[-29,-20-flap*5],[-19,-6]],ink);
  p([[-25,-1],[-32,-6],[-38,-14],[-40,-22-flap*6],[-30,-18-flap*4],[-20,-5]],'#7e789b');
  p([[-24,4],[-39,3],[-54,6],[-47,2],[-57,0],[-40,-3],[-30,-5],[-20,-3]],ink);
  p([[-22,0],[-35,1],[-47,3],[-39,-1],[-28,-4]],'#5b8293');
  p([[-21,4],[-30,9],[-38,6],[-41,3],[-50,3],[-59,7],[-65,16+flap*13],[-63,-1+flap*7],[-48,-14+flap*10],[-39,-13+flap*6],[-29,-6],[-20,-3]],ink);
  p([[-25,2],[-32,6],[-39,2],[-43,0],[-55,2],[-62,10+flap*11],[-60,0+flap*7],[-47,-11+flap*9],[-39,-10+flap*5],[-31,-5]],'#4a788a');
  p([[-26,-1],[-46,-9+flap*8],[-56,-2+flap*5],[-47,-5+flap*8],[-34,0]],'#8bc0b6');
  p([[-27,2],[-22,-6],[-34,-16],[-21,-12],[-13,-8],[-10,-4],[2,-1],[1,1],[-11,2],[-19,6]],ink);
  p([[-25,2],[-19,-5],[-28,-13],[-19,-10],[-13,-6],[-11,-2],[-15,2],[-20,4]],'#83b8a8');
  p([[-13,-4],[1,-1],[-12,0]],'#ffc074');
  p([[-14,0],[2,1+gape],[-1,2+gape],[-14,4]],ink);
  p([[-12,1],[0,1+gape],[-12,3]],'#ed995a');
  r(-17,-7,4,3,'#ffe6a2');r(-14,-7,1,2,ink);
  r(-34,6,3,3,ink);r(-36,8,3,2,'#daa16f');
}
export function drawPterodactyl(ctx,d,W,base,biteX,biteY,t){
  const entry=.55,post=t-BITE_TIME;
  if(t<entry)return;
  const before=clamp((t-entry)/(BITE_TIME-entry)),after=clamp(post/.86);
  const x=post<0?mix(-7,biteX,before):mix(biteX,W+85,after);
  const y=post<0?mix(biteY-19,biteY,before)-8*Math.sin(before*Math.PI):biteY-29*after-8*Math.sin(after*Math.PI);
  if(after<1){
    ctx.save();ctx.translate(Math.round(x),Math.round(y));paintBird(d,Math.sin(t*16),post<0?Math.round(9*before):0);ctx.restore();
  }
  // Emit once at the clasped beak, never from a fixed point in midair.
  splat(d,biteX,biteY,post,14,35,17,0,base);
  puddle(d,biteX,base+2,23*clamp((post-.64)/.25));
  if(post>=0){
    // The empty canopy folds onto the shoulder; the driver's cap pops out on the next wingbeat.
    const drop=clamp(post/.94);
    const cx=biteX-11*drop+5*Math.sin(drop*Math.PI*2),cy=mix(biteY-25,base+7,drop*drop);
    const w=14-5*drop,h=7-4*drop;
    if(drop<.9){d.p([[cx-w,cy],[cx,cy+12],[cx-w+1,cy]],ink);d.p([[cx+w,cy],[cx,cy+12],[cx+w-1,cy]],ink);}
    d.p([[cx-w-1,cy+1],[cx-w*.6,cy-h],[cx+4,cy-h-1],[cx+w+1,cy],[cx+4,cy+2],[cx-4,cy+1]],ink);
    d.p([[cx-w,cy],[cx-w*.5,cy-h+1],[cx+3,cy-h],[cx+w,cy],[cx+3,cy+1]],'#ea7855');d.r(cx-2,cy-h+1,3,h,'#ffeaca');
    const hat=clamp((post-.16)/.7);
    if(post>=.16){
      const launch=.16/.86;
      const hx=mix(biteX,W+85,launch)+24*hat;
      const hy=mix(biteY-29*launch-8*Math.sin(launch*Math.PI),base+12,hat)-42*Math.sin(hat*Math.PI);
      d.r(hx-4,hy-4,7,4,'#635363');d.r(hx-5,hy,12,2,ink);d.r(hx-2,hy-4,4,1,'#baa096');
    }
  }
}
function missile(ctx,d,startX,startY,targetX,targetY,u){
  const {p,r}=d;
  const x=mix(startX,targetX,u),y=mix(startY,targetY,u);
  ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(Math.atan2(targetY-startY,targetX-startX));
  for(let i=0;i<5;i++){const q=-29-i*7;steppedCloud(d,q,Math.sin(u*11+i)*2,2+i*.52,'#d2c9aa');}
  p([[-20,-3],[-27,-5],[-25,-1],[-33,0],[-25,2],[-28,4],[-20,3]],'#f08745');p([[-20,-2],[-28,0],[-20,2]],'#ffe986');
  p([[-1,0],[-6,-5],[-17,-5],[-23,-10],[-22,-4],[-24,-2],[-24,3],[-22,3],[-23,9],[-16,5],[-6,5]],ink);
  p([[-2,0],[-8,-3],[-8,3]],'#f18765');r(-17,-3,9,6,'#f4e8c0');r(-15,-3,3,6,'#e87c61');r(-23,-1,5,3,'#6c6473');
  ctx.restore();
}
// ---- Cartoon splatter (ketchup-red, no anatomy) ----
const berry=['#e8334a','#8e1a2c','#ff9a9a'];
let bloodEnabled=true;
export function setBloodEnabled(enabled){bloodEnabled=!!enabled;}

// Solve each arc from the launch position at emission. Gravity is shared by
// every drop, including the longer fall from the canopy. No frame history.
export function splat(d,cx,cy,t,count,reach,lift,dir,ground,pal=berry){
  if((!bloodEnabled&&pal===berry)||t<0||t>1.3)return;
  const [main,dark,shine]=pal,gravity=610;
  for(let i=0;i<count;i++){
    const age=t-(i%3)*.012;
    if(age<0)continue;
    const vy=Math.sqrt(2*gravity*lift*(.24+(i*13%17)/21));
    const land=ground+2+(i*3%5);
    const flight=(vy+Math.sqrt(vy*vy+2*gravity*(land-cy)))/gravity;
    if(age>flight+.19)continue;
    const side=dir||(i%2?1:-1),dx=side*reach*(.14+(i*7%19)/21);
    const px=cx+dx*Math.min(1,age/flight);
    if(age>=flight){
      // A short, flattening splash gives way to the grounded pool.
      const w=5*(1-(age-flight)/.19);
      d.r(px-w/2,land,w,1,main);
      continue;
    }
    const py=cy+age*(.5*gravity*age-vy),size=i%3===0?3:2;
    const tall=size+(Math.abs(gravity*age-vy)>130?1:0);
    d.r(px-size/2,py-tall,size,tall,dark);
    d.r(px-size/2,py-tall,size,tall-1,main);
    if(size===3)d.r(px-1,py-tall,1,1,shine);
  }
}
export function puddle(d,cx,y,w,pal=berry){
  if((!bloodEnabled&&pal===berry)||w<4)return;
  const [main,dark,shine]=pal;
  d.r(cx-w/2,y+1,w,2,dark);
  d.r(cx-w*.38,y,w*.76,4,dark);
  d.r(cx-w*.34,y,w*.68,3,main);
  d.r(cx-w*.43,y+1,w*.84,1,main);
  if(w>14){d.r(cx-w*.25,y,w*.16,1,shine);d.r(cx+w*.17,y+1,2,1,shine);}
}

// ---- Giant ape: smash, chest beat, then an L on the forehead ----
function limb(d,pts,w,fill){
  for(let i=0;i<pts.length-1;i++){
    const [ax,ay]=pts[i],[bx,by]=pts[i+1],dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy)||1,nx=-dy/L*w/2,ny=dx/L*w/2;
    d.p([[ax+nx,ay+ny],[bx+nx,by+ny],[bx-nx,by-ny],[ax-nx,ay-ny]],fill);
    d.r(bx-w/2,by-w/2,w,w,fill);
  }
}
function arm(d,s,elbow,hand,fur,light,fist=true){
  const pts=[[s*19,-55],[s*elbow[0],elbow[1]],[s*hand[0],hand[1]]];
  limb(d,pts,12,ink);limb(d,pts,8,fur);
  if(fist){const hx=s*hand[0],hy=hand[1];d.r(hx-6,hy-5,12,10,ink);d.r(hx-5,hy-4,10,8,light);d.r(hx-3,hy-1,6,1,'#5d4850');}
}
function lHand(d){
  // An unmistakable L on the forehead: index finger up, thumb out to the right, outlined so it pops.
  const skin='#f0c999',shade='#c99a6c';
  d.r(-13,-99,7,27,ink);d.r(-12,-98,5,25,skin);d.r(-12,-98,1,24,'#fff0cf');d.r(-8,-97,1,22,shade);
  d.r(-13,-78,24,7,ink);d.r(-12,-77,22,5,skin);d.r(-12,-77,21,1,'#fff0cf');d.r(-12,-73,22,1,shade);
  d.r(-6,-84,9,8,ink);d.r(-5,-83,7,6,shade);
}
function ape(ctx,d,x,foot,t,landed,bonk=null){
  const {p,r}=d,sad=bonk!==null;
  const wobble=sad&&bonk<.6?Math.round(Math.sin(bonk*40)*2*(1-bonk/.6)):0;
  ctx.save();ctx.translate(Math.round(x)+wobble,Math.round(foot));
  const fur='#5d4850',light='#81605a',face='#bd9579',high='#e6bd91';
  const beating=!sad&&landed&&t>=.32&&t<1.3,taunt=!sad&&landed&&t>=1.3;
  const beat=beating?Math.floor((t-.32)*9)%2:0,bob=beating?beat:0;
  // Legs and body.
  p([[-19,-22],[-8,-22],[-6,-8],[-8,0],[-26,0],[-27,-5],[-21,-10]],ink);
  p([[7,-22],[20,-21],[22,-8],[29,-5],[28,0],[10,0],[7,-7]],ink);
  r(-22,-8,15,5,fur);r(11,-7,15,4,fur);
  ctx.translate(0,bob);
  p([[-22,-56],[-12,-64],[9,-65],[21,-58],[28,-45],[20,-27],[14,-15],[-13,-14],[-21,-22],[-29,-44]],ink);
  p([[-21,-53],[-11,-60],[9,-61],[19,-55],[24,-45],[17,-28],[11,-18],[-12,-17],[-18,-25],[-25,-44]],fur);
  p([[-13,-43],[1,-49],[14,-42],[13,-29],[7,-21],[-6,-21],[-13,-27],[-17,-35]],light);
  // Arms by pose.
  for(const s of [-1,1]){
    if(!landed||(!beating&&!taunt)){
      const lift=landed?0:-14;
      p([[s*18,-57],[s*28,-54],[s*36,-45+lift],[s*41,-26+lift],[s*38,-17+lift],[s*27,-17+lift],[s*24,-23+lift],[s*27,-31+lift],[s*16,-40]],ink);
      p([[s*20,-54],[s*27,-50],[s*33,-43+lift],[s*38,-26+lift],[s*34,-23+lift],[s*29,-26+lift],[s*30,-32+lift],[s*18,-42]],fur);
      r(s*33-5,-26+lift,10,5,light);r(s*32-4,-23+lift,2,4,face);
    }else if(beating){
      const inward=(s<0)===(beat===0);
      if(inward)arm(d,s,[31,-38],[8,-41],fur,light);else arm(d,s,[33,-45],[24,-56],fur,light);
      if(inward){const bx=s*4;r(bx-1,-52,2,4,'#fff6d6');r(bx+s*6,-48,4,2,'#fff6d6');r(bx-s*8,-48,4,2,'#fff6d6');r(bx+s*3,-37,3,2,'#fff6d6');}
    }else{
      if(s<0)arm(d,s,[33,-36],[21,-25],fur,light);
      else{arm(d,s,[31,-70],[2,-80],fur,light,false);}
    }
  }
  // Head.
  p([[-17,-65],[-15,-76],[-9,-81],[8,-81],[16,-75],[17,-61],[11,-54],[-9,-54]],ink);
  r(-15,-74,29,16,fur);r(-19,-68,5,7,light);r(14,-68,5,7,light);
  r(-9,-78,15,3,light);r(-12,-70,24,13,face);r(-13,-71,11,3,ink);r(2,-71,10,3,ink);
  r(-7,-68,4,3,'#ffebac');r(4,-68,4,3,'#ffebac');r(-5,-68,2,2,ink);r(4,-68,2,2,ink);
  r(-6,-65,12,4,fur);r(-9,-61,18,6,high);
  if(sad)sadFace(d,bonk);
  else if(beating){r(-6,-60,12,4,ink);r(-5,-59,10,1,'#fff6d6');r(-4,-57,8,1,'#c24b5c');}
  else if(taunt){r(-5,-58,12,2,ink);r(4,-60,3,2,ink);r(0,-57,5,4,'#e8778a');r(1,-57,3,1,'#ffb0bd');}
  else r(-5,-58,12,2,ink);
  if(taunt){lHand(d);const pop=clamp((t-1.3)/.12);if(pop<1){r(-14,-98,2,2,'#fff6d6');r(6,-98,2,2,'#fff6d6');}}
  ctx.restore();
}
// After a tap: a black eye, droopy sad brows, a frown, a tear, a lump, and dizzy stars for a moment.
function sadFace(d,age){
  const {r,p}=d,face='#bd9579';
  r(-12,-72,24,7,face);
  p([[-13,-69],[-4,-73],[-3,-71],[-12,-67]],ink);p([[12,-69],[3,-73],[2,-71],[11,-67]],ink);
  r(-10,-70,9,7,'#2f2140');r(-9,-69,7,5,'#6b4a8a');r(-8,-67,4,2,'#ffebac');r(-6,-67,2,2,ink);
  r(4,-67,4,2,'#ffebac');r(4,-66,2,1,ink);
  r(-6,-61,12,6,'#e6bd91');
  r(-3,-60,7,2,ink);r(-6,-58,3,2,ink);r(4,-58,3,2,ink);
  const drip=(age*18)%12;r(6,-64+drip,2,3,'#7fc8ff');r(6,-64+drip,1,1,'#e2f5ff');
  r(-4,-86,9,6,ink);r(-3,-85,7,4,'#81605a');r(-2,-85,3,1,'#a07a70');
  if(age<1.4)for(let i=0;i<3;i++){
    const a=age*7+i*2.1,sx=Math.round(Math.cos(a)*17),sy=Math.round(-88+Math.sin(a)*5);
    r(sx-1,sy-3,2,6,'#ffd267');r(sx-3,sy-1,6,2,'#ffd267');r(sx,sy,1,1,'#fff6d6');
  }
}
// The driver's arm pokes out of the flattened cab and waves a tiny white flag.
function surrender(d,x,base,t){
  const ax=x+121,ay=base-5,twitch=Math.sin(t*22)>0?1:0;
  d.r(ax,ay-1,9,4,ink);d.r(ax+1,ay,7,2,'#ffcc98');
  d.r(ax+6,ay-9-twitch,4,10,ink);d.r(ax+7,ay-8-twitch,2,8,'#ffcc98');
  d.r(ax+8,ay-21-twitch,1,13,'#7a5a43');
  const wave=Math.round(Math.sin(t*12)*2);
  d.p([[ax+9,ay-21-twitch],[ax+17+wave,ay-20-twitch],[ax+16,ay-17-twitch],[ax+9,ay-16-twitch]],'#fff6e8');
}

// ---- Flying saucer: beam down, crush the vehicle like a soda can ----
export function ufoCrush(time){
  const u=clamp((time-.18)/.62),e=u*u*(3-2*u);
  const shudder=time>.18&&time<.85?(Math.floor(time*40)%2?1:-1):0;
  return {sx:1-.3*e,sy:1-.7*e,shudder,folds:e};
}
export function canFolds(d,x,base,height,c){
  if(c.folds<.05)return;
  const cx=x+60,w=124*c.sx,h=height*c.sy,left=cx-w/2+c.shudder,top=base-h;
  const n=7,zig=Math.max(1,Math.round(3*c.folds));
  for(let k=1;k<n;k++){
    const fx=Math.round(left+w*k/n);
    for(let y=Math.round(top+2),j=0;y<base-4;y+=3,j++){d.r(fx+(j%2?zig:-zig),y,2,3,ink);d.r(fx+(j%2?zig:-zig)+2,y,1,3,'#ffffff55');}
  }
  // Ridged top edge like a crushed can rim.
  for(let i=0;i<w;i+=6)d.r(left+i,top+(i/6%2?2:0),6,2,ink);
}
function saucer(d,t){
  const {r,p}=d,blink=Math.floor(t*10)%2;
  r(-12,-13,24,11,ink);r(-10,-12,20,10,'#9fdad0');r(-8,-11,6,3,'#e6fff6');
  r(-3,-8,7,6,'#7fc46f');r(-2,-7,2,2,ink);r(2,-7,2,2,ink);r(-1,-4,3,1,'#4f8a4b');
  p([[-27,-2],[-20,-5],[20,-5],[27,-2],[31,2],[24,6],[-24,6],[-31,2]],ink);
  p([[-25,-1],[-19,-3],[19,-3],[25,-1],[28,2],[-28,2]],'#c8c3d8');
  r(-24,2,48,3,'#8f8aa3');
  for(let i=-3;i<=3;i++)r(i*7-1,2,3,2,(i+blink)%2?'#ffd267':'#ff8a65');
}
function ufoScene(ctx,d,x,base,height,W,approach,time){
  const targetX=x+60,top=base-height,hoverY=Math.max(18,top-34);
  if(time===null){
    if(approach<.2)return;
    const u=clamp((approach-.2)/.8),e=1-(1-u)*(1-u);
    ctx.save();ctx.translate(Math.round(mix(W+40,targetX,e)),Math.round(mix(-12,hoverY,e)+Math.sin(approach*20)*2));saucer(d,approach*3);ctx.restore();
    return;
  }
  const t=time,zip=clamp((t-1.35)/.4),ze=zip*zip;
  const ux=Math.round(targetX+(W+90-targetX)*ze),uy=Math.round(hoverY-60*ze+(zip===0?Math.sin(t*9)*2:0));
  // Capture each seam at its launch time, before the next fold moves it.
  for(const side of [-1,1]){
    const start=side<0?.4:.46,shape=ufoCrush(start);
    const edge=targetX+shape.shudder+side*(62*shape.sx-4);
    splat(d,edge,base-height*shape.sy+6,t-start,10,36,19,side,base);
    puddle(d,edge+side*11,base+2,32*clamp((t-start-.47)/.25));
  }
  if(t<1.3){
    // A pulsing tractor beam with bands sliding down onto the vehicle.
    const a=t<.08?t/.08:1;
    ctx.save();ctx.globalAlpha=(.3+.1*Math.sin(t*34))*a;
    d.p([[ux-12,uy+5],[ux+12,uy+5],[targetX+72,base+2],[targetX-72,base+2]],'#e4ffb8');
    ctx.globalAlpha=.5*a;
    for(let k=0;k<4;k++){const f=((t*2.2+k/4)%1),yy=mix(uy+6,base,f),hw=mix(12,72,f);d.r(targetX-hw,yy,hw*2,2,'#ffffff');}
    ctx.globalAlpha=1;ctx.restore();
  }
  if(zip<1){ctx.save();ctx.translate(ux,uy);saucer(d,t);ctx.restore();}
}

export function flattenFactor(time){return 1-.76*clamp(time/.17);}
export function drawVisitor(ctx,d,type,x,base,height,W,approach,time,extra={}){
  const targetX=x+54,top=base-height,landed=time!==null;
  if(type==='ufo'){ufoScene(ctx,d,x,base,height,W,approach,time);return;}
  if(type==='missile'){
    if(!landed){
      if(approach>.16)missile(ctx,d,W*.72,-14,targetX,top+15,clamp((approach-.16)/.84));
      return;
    }
    const y=base-6;
    d.p([[x+6,y-3],[x+27,y-8],[x+40,y-5],[x+52,y-11],[x+66,y-4],[x+84,y-9],[x+101,y-4],[x+124,y-3],[x+122,y+2],[x+9,y+2]],ink);
    d.r(x+14,y-2,104,3,'#726775');
    for(let i=0;i<8;i++){
      const u=clamp(time/(.74+(i%3)*.16)),sx=targetX+(i-3.5)*22*u,gy=base+7+i%4*2;
      const sy=mix(top+15,gy,u)-Math.sin(Math.PI*u)*(30+i%3*8);
      d.r(sx-2,sy-2,5+i%4,3,i%2?'#7d6971':'#a48a74');
    }
    const wheelU=clamp(time/1.45),wx=targetX+74*wheelU,wy=mix(top+20,base+5,wheelU)-29*Math.abs(Math.sin(2*Math.PI*wheelU))*(1-wheelU);
    steppedCloud(d,wx,wy,6,ink);d.r(wx-2,wy-2,4,4,'#bdb0a9');
    if(time<1.15){ctx.save();ctx.translate(targetX,top+15);ctx.scale(1.35,1.35);explosion(d,0,0,time);ctx.restore();}
  }else{
    if(!landed&&approach<.14)return;
    const progress=clamp((approach-.14)/.86);
    const foot=landed?base-height*flattenFactor(time):mix(-8,top,progress*progress);
    if(landed){
      // Two short jets leave the sides as the suspension gives way.
      for(const side of [-1,1]){
        const edge=x+62+side*54;
        splat(d,edge,base-9,time-.08,11,48,27,side,base);
        puddle(d,edge+side*12,base+2,40*clamp((time-.45)/.3));
      }
      for(let i=0;i<2;i++){const u=clamp((time-.04)/.6),tx=x+104+(i?24:-10)*u,ty=base-14-Math.sin(Math.PI*u)*(34+i*10)+u*12;d.r(tx,ty,3,3,ink);d.r(tx,ty,2,2,'#fffbe8');}
      if(time>.2)surrender(d,x,base,time);
    }
    ape(ctx,d,targetX+(landed?0:(1-progress)*28),foot,time||0,landed,landed?extra.bonk??null:null);
    if(landed&&time<.57){
      for(let i=0;i<6;i++){const u=time/.57;steppedCloud(d,targetX+(i%2?-1:1)*(26+(i+1)*5*u),base-2-8*u,1+7*Math.sin(u*Math.PI),'#c6ad8f');}
    }
  }
}
