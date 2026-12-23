import {random, interrupted, hasIncident, nearMiss, canOpener, crashClock, driveTime, driveProgress} from './engine.js';
import {drawVisitor, flattenFactor, ufoCrush, canFolds} from './surprises.js';
import {CRASH_SECONDS, drawCrash, poop} from './crash.js';
import {paintBackdrop, drawBackdrop, tints, SYNTH} from './backdrop.js';

const ink='#333043', dark='#51414c', tire='#242737', chrome='#d0c9af';
// Canvas pixels per inch of gap. Bigger than true scale so whole inches are easy to see on a phone.
export const INCH=2;
// Presentation tuning (no effect on scoring or timing of a round).
const POLISH={rollIn:.28,idleFps:30,cloudSway:11,cloudSpeed:.18,exhaust:3};
// Drawing pens. Shapes snap to half pixels on a 2x canvas, so motion is smooth but the art stays chunky.
function pens(ctx,q=2){
  const n=v=>Math.round(v*q)/q;
  function r(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(n(x),n(y),n(w),n(h));}
  function p(pts,c){ctx.fillStyle=c;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(n(x),n(y)):ctx.moveTo(n(x),n(y)));ctx.closePath();ctx.fill();}
  return {r,p};
}
// ---- Paint jobs: recolor a vehicle as it's drawn. Greys, glass and lights keep their colors. ----
const PAINT_JOBS={hotpink:{h:322},ocean:{h:184},lime:{h:92,s:1.1},gold:{h:43,s:1.2,l:1.04},midnight:{h:252,s:.85,l:.62},chrome:{s:.1,l:1.12},rainbow:{rainbow:true}};
const KEEP=new Set(['#659397','#a4c5c1','#d3ddd0','#88b1b2','#cde4d3','#6f9fa6','#d7ecec','#ffe2a2','#ffe5a8','#ffda8e','#ffe39e']);
function toHsl(hex){
  const n=parseInt(hex.slice(1,7),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255;
  const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2,dl=max-min;
  if(!dl)return [0,0,l];
  const s=dl/(1-Math.abs(2*l-1));let h=max===r?((g-b)/dl)%6:max===g?(b-r)/dl+2:(r-g)/dl+4;
  return [(h*60+360)%360,s,l];
}
function toHex(h,s,l){
  const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
  const [r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];
  return '#'+[r,g,b].map(v=>Math.round((v+m)*255).toString(16).padStart(2,'0')).join('');
}
const paintCache=new Map();
function recolor(d,job,clock=0){
  const j=PAINT_JOBS[job];if(!j)return d;
  const map=(c,x)=>{
    if(typeof c!=='string'||c[0]!=='#'||c.length<7||KEEP.has(c))return c;
    const hue=j.rainbow?Math.floor((((x*3+clock*90)%360)+360)%360/20)*20:j.h;
    const key=job+c+hue;let out=paintCache.get(key);
    if(!out){
      const [h,s,l]=toHsl(c);
      if(s<.16)out=c;
      else out=toHex(hue??h,Math.min(1,s*(j.s||1)),Math.min(.94,l*(j.l||1)))+c.slice(7);
      paintCache.set(key,out);
    }
    return out;
  };
  return {r:(x,y,w,h,c)=>d.r(x,y,w,h,map(c,x)),p:(pts,c)=>d.p(pts,map(c,pts[0][0]))};
}
// Locked Garage rides show as a dark silhouette.
function silhouette(d){const c='#0d0719';return {r:(x,y,w,h)=>d.r(x,y,w,h,c),p:pts=>d.p(pts,c)};}
// Pixel-art verge and road for each place (the painted backdrop sits behind it).
// Pixel-art verge and road for each synthwave place (the painted backdrop sits behind it).
const verges=[
  {a:'#2a1245',b:'#1c0b33',c:'#ff4fd8',neon:'#ff4fd8',prop:'palm',dust:'#d98bd0'},
  {a:'#1d1740',b:'#130f2e',c:'#3ff1ff',neon:'#3ff1ff',prop:'bollard',dust:'#8fa8e0'},
  {a:'#4a2c3f',b:'#2e1a2a',c:'#ff9ec0',neon:'#ff6fae',prop:'post',dust:'#c99ab0'},
  {a:'#181a46',b:'#0f1033',c:'#5fffd0',neon:'#5fffd0',prop:'crystal',dust:'#7fb8c8'},
  {a:'#161a4a',b:'#0d1036',c:'#4fa8ff',neon:'#4fa8ff',prop:'none',dust:'#8fa0e8'},
  {a:'#5a2f5e',b:'#3e1f45',c:'#ffb04f',neon:'#ff8a5c',prop:'palm',dust:'#e0a0b8'},
  {a:'#3a1838',b:'#260f26',c:'#ff7a59',neon:'#ff7a59',prop:'cactus',dust:'#d98a8a'},
  {a:'#1b1630',b:'#110e22',c:'#ff3fa4',neon:'#ff3fa4',prop:'hydrant',dust:'#6a5a9a'},
  {a:'#101a3d',b:'#0a1030',c:'#5ff7ff',neon:'#5ff7ff',prop:'palm',dust:'#7f9ad0'},
  {a:'#c77fc4',b:'#9a5fa6',c:'#fff0f5',neon:'#ff5fd2',prop:'column',dust:'#f0b8e0'}
];
function prop(d,kind,x,y,v){
  const {r}=d,sil='#14061f';
  if(kind==='palm'){r(x,y-11,2,11,sil);r(x+1,y-13,1,3,sil);r(x-5,y-14,6,2,sil);r(x+2,y-14,6,2,sil);r(x-6,y-12,3,2,sil);r(x+6,y-12,3,2,sil);r(x-1,y-16,4,2,sil);}
  else if(kind==='bollard'){r(x,y-8,4,8,'#2a2550');r(x,y-9,4,2,v.neon);r(x+1,y-7,1,6,'#3b3570');}
  else if(kind==='post'){r(x,y-12,4,12,'#3b2433');r(x,y-12,4,1,'#6a4458');r(x-6,y-8,16,1,'#8a6a72');}
  else if(kind==='crystal'){r(x,y-7,3,7,'#2fd6b0');r(x+1,y-9,1,2,'#9fffe0');r(x+3,y-4,2,4,'#1fa89a');}
  else if(kind==='cactus'){r(x,y-12,3,12,sil);r(x-3,y-9,3,2,sil);r(x-3,y-12,2,4,sil);r(x+3,y-7,3,2,sil);r(x+5,y-10,2,4,sil);r(x+2,y-12,1,12,v.neon);}
  else if(kind==='column'){r(x,y-11,4,11,'#e6d3ff');r(x+1,y-10,1,9,'#c9b0ee');r(x-1,y-12,6,2,'#fff0ff');r(x-1,y-1,6,1,'#b48fd9');}
  else if(kind==='hydrant'){r(x,y-8,5,8,'#d84a8a');r(x-1,y-6,7,2,'#d84a8a');r(x+1,y-10,3,2,'#ff8ac6');}
}
function makeForeground(W,H,data,beamX){
  const fg=document.createElement('canvas');fg.width=W;fg.height=H;
  const ctx=fg.getContext('2d'),d=pens(ctx,1),{r}=d,v=verges[data.place],rng=random(data.seed^0x1234),gy=H-24;
  for(let x=0;x<W;x+=3){const t=Math.floor(rng()*3);r(x,gy-6-t,3,6+t,v.a);}
  r(0,gy-3,W,1,v.b);
  for(let i=0;i<W*.2;i++)r(rng()*W,gy-6+rng()*4,1+rng()*3,1,i%3?v.b:v.c);
  if(v.prop!=='none')for(let x=10+rng()*30;x<W-6;x+=40+rng()*60)prop(d,v.prop,x,gy-2,v);
  // Bake the steelwork, wet pavement and grit once per bridge, not per frame.
  // Between the two edges the patches break into shorter streaks in the distance.
  r(0,gy-3,W,3,'#393050');r(0,gy-3,W,1,'#91779b');
  for(let x=-12;x<W;x+=32){
    r(x,gy-4,2,4,'#160e27');r(x+2,gy-4,4,2,ink);r(x+3,gy-4,2,1,'#ffdf99');
  }
  r(0,gy,W,18,'#17152e');r(0,gy,W,1,v.neon);
  r(0,gy+1,W,2,v.neon+'38');r(0,gy+3,W,5,'#2d2747');
  r(0,gy+8,W,4,'#24203c');
  for(let x=-8;x<W;x+=47){
    const tint=x%2===0?v.neon:'#ffc48d',width=8+rng()*24;
    for(let row=1;row<18;row++){
      r(x+rng()*9-row*.25,gy+row,width*(.5+rng()*.65),1,tint+(row<5?'42':row<10?'23':'12'));
    }
  }
  for(let i=0;i<W*1.2;i++){
    const row=1+Math.floor(rng()*17);
    r(rng()*W,gy+row,1+rng()*row*.5,1,i%3?'#100b242e':v.dust+'30');
  }
  for(let x=-7;x<W;x+=46){
    d.p([[x+2,gy+10],[x+20,gy+10],[x+18,gy+13],[x,gy+13]],'#a07562');
    r(x+1,gy+10,18,2,'#ffda91');r(x+2,gy+10,7,1,'#fff3c0');
    r(x+13,gy+11,2,1,'#c59376');r(x+12,gy+14,5,1,'#ffe79330');
  }
  r(0,gy+17,W,1,v.neon+'52');r(0,gy+18,W,1,v.neon);r(0,gy+19,W,5,'#171227');
  for(let x=-9;x<W;x+=24){
    r(x,gy+19,23,2,'#433353');r(x+2,gy+19,18,1,v.neon+'59');
    r(x+4,gy+21,2,3,'#30253d');r(x+18,gy+21,2,3,'#30253d');
  }
  if(!data.rush)bridge(d,beamX,W,gy-data.bodyHeight-data.inches*INCH,gy,data.place);
  return fg;
}
// Wheels turn with distance travelled: the bolt highlight walks around the hub.
let spin=0;
const wheel=(d,x,y)=>{
  const {r}=d;r(x-6,y-8,12,16,tire);r(x-8,y-5,16,10,tire);r(x-5,y-6,10,12,'#454454');r(x-6,y-4,12,8,'#454454');r(x-4,y-4,8,8,'#b7b4ac');r(x-2,y-5,4,10,'#b7b4ac');r(x-2,y-2,4,4,'#535161');
  r(x-4,y-7,8,1,'#797385');r(x-5,y+5,10,2,'#140e247f');
  r(x-3,y+2,6,2,'#59516b70');r(x-1,y-1,2,2,'#ede0be');
  const k=((Math.floor(spin)%8)+8)%8,ox=[-3,-1,1,2,1,-1,-3,-4][k],oy=[-4,-4,-3,-1,1,2,1,-2][k];
  r(x+ox,y+oy,2,2,'#ede0be');r(x-ox-1,y-oy-1,1,1,'#7a7783');
};
function windows(d,x,y,w,h){
  d.r(x,y,w,h,ink);d.r(x+2,y+2,w-4,h-4,'#659397');
  d.r(x+2,y+h-6,w-4,4,'#20183961');
  d.p([[x+2,y+2],[x+w*.67,y+2],[x+w*.33,y+h-3],[x+2,y+h-3]],'#a4c5c1');
  d.r(x+3,y+3,w-6,1,'#d3ddd0');d.r(x+2,y+h-3,w-4,1,'#fee0ce88');
}
function speedBox(d,x,y){
  const {r,p}=d,a='#8e5837',b='#bd7d44';
  r(x-11,y+1,9,2,b);r(x-16,y+5,13,2,b);r(x-10,y+9,8,2,b);
  p([[x,y+1],[x+8,y-3],[x+17,y+1],[x+17,y+13],[x+9,y+17],[x,y+12]],a);
  p([[x+1,y+1],[x+8,y-2],[x+15,y+1],[x+9,y+4]],'#f7c36d');p([[x+2,y+3],[x+8,y+6],[x+8,y+14],[x+2,y+11]],'#e7a052');
  p([[x+10,y+6],[x+15,y+3],[x+15,y+11],[x+10,y+14]],'#ca8849');r(x+4,y,5,1,'#fff0b3');
}
function cab(d,x,base,paint){
  const {p,r}=d,y=base-39,body=paint[0],shine=paint[1],shadow=paint[2];
  p([[x,y+3],[x+3,y],[x+20,y],[x+29,y+12],[x+36,y+14],[x+38,y+29],[x+35,y+34],[x,y+34]],ink);
  p([[x+2,y+4],[x+4,y+2],[x+19,y+2],[x+26,y+14],[x+35,y+16],[x+35,y+28],[x+2,y+28]],body);
  r(x+2,y+4,3,25,shadow);r(x+6,y+2,13,2,shine);
  p([[x+7,y+5],[x+18,y+5],[x+24,y+14],[x+7,y+14]],ink);p([[x+9,y+6],[x+17,y+6],[x+21,y+12],[x+9,y+12]],'#88b1b2');r(x+9,y+6,7,2,'#cde4d3');
  r(x+6,y+16,18,1,shine);r(x+6,y+18,2,10,shadow);r(x+8,y+18,4,1,ink);r(x+26,y+16,8,2,shine);r(x+33,y+21,4,4,'#ffe2a2');r(x+32,y+26,5,2,'#64545c');r(x+31,y+29,9,4,chrome);r(x+5,y+30,11,3,chrome);r(x+24,y+10,4,2,ink);
  // Recessed door, rocker shadow and polished running board.
  r(x+21,y+17,1,10,shadow);r(x+8,y+26,13,1,shadow);
  r(x+9,y+19,3,1,shine);r(x+8,y+27,12,1,shine);
  r(x+9,y+11,11,1,'#20183961');r(x+13,y+7,2,4,'#ffffff68');
  r(x+28,y+19,4,1,shadow);r(x+28,y+21,4,1,shadow);
  r(x+34,y+21,3,2,'#fff6e2');r(x+32,y+29,7,1,'#ffffff');
  r(x+6,y+30,9,1,'#ffffff');r(x+6,y+32,9,1,'#625775');
}
const paints=[['#db7750','#f3a563','#af5843'],['#ca7359','#f4a478','#a7554b'],['#bf7950','#e6a165','#96583e'],['#d9864e','#ffba69','#b86343']];
function boxTruck(d,x,base,height,paint) {
  const {r}=d,top=base-height,boxX=x+2,bw=87,bh=height-18;
  r(x+3,base-15,117,7,ink);r(x+8,base-9,15,3,dark);r(x+79,base-8,14,3,chrome);
  r(boxX,top,bw,bh,ink);r(boxX+2,top+2,bw-4,bh-5,'#e9b86d');r(boxX+4,top+3,bw-9,bh-8,'#f3cf86');
  r(boxX+4,top+3,bw-8,3,'#ffe3a2');r(boxX+4,top+6,bw-9,1,'#e6bd79');
  for(let a=boxX+9;a<boxX+bw-3;a+=9){r(a,top+8,1,bh-17,'#eac47f');r(a+1,top+8,1,bh-17,'#f7d68f');}
  r(boxX+3,top+bh-9,bw-6,3,'#bf784b');r(boxX+3,top+bh-6,bw-6,2,'#e79955');r(boxX+2,top+bh-3,bw-4,2,'#8a7265');
  for(const a of [boxX+1,boxX+bw-4]){r(a,top+2,2,bh-4,'#b09978');for(let j=top+6;j<top+bh-5;j+=10)r(a,j,1,1,'#fce3a7');}
  // Folds catch the sky along their upper lip, with a cool shadow at the sill.
  for(let a=boxX+9;a<boxX+bw-4;a+=9){
    r(a,top+7,1,bh-16,'#72435c4d');r(a+1,top+7,1,5,'#fff9ce99');
    r(a+3,top+bh-5,2,1,'#fff0bf');
  }
  d.p([[boxX+4,top+bh-23],[boxX+bw-5,top+bh-13],[boxX+bw-5,top+bh-9],[boxX+4,top+bh-9]],'#602f662d');
  r(boxX+4,top+bh-11,bw-9,2,'#50275125');r(boxX+4,top+3,26,1,'#fffae1');
  speedBox(d,boxX+39,top+Math.round(bh/2)-7);
  r(x+2,base-19,5,4,'#9c4b41');r(x,base-14,8,3,chrome);
  cab(d,x+89,base,paints[paint]);wheel(d,x+23,base-7);wheel(d,x+113,base-7);
}
function camper(d,x,base,h,paint){
  const {r,p}=d,y=base-h,col=['#609e96','#86a287','#6c94a7','#86a7a6'][paint];
  r(x+7,y+4,101,h-18,ink);r(x+13,y+1,79,7,ink);r(x+18,y,51,2,ink);
  p([[x+4,y+9],[x+12,y+5],[x+98,y+5],[x+111,y+12],[x+123,base-20],[x+123,base-9],[x+4,base-9]],ink);
  p([[x+6,y+10],[x+13,y+7],[x+97,y+7],[x+109,y+14],[x+119,base-20],[x+119,base-12],[x+6,base-12]],'#ebd8a9');
  r(x+14,y+3,76,3,'#d1c6a3');r(x+6,base-26,111,12,col);r(x+7,base-30,103,2,col);r(x+7,base-19,110,2,'#487775');
  windows(d,x+12,y+12,26,15);windows(d,x+42,y+12,20,15);windows(d,x+71,y+13,14,15);windows(d,x+92,y+15,15,13);
  r(x+23,y+13,2,13,ink);r(x+66,y+10,2,h-23,'#9b947f');r(x+68,y+9,19,1,'#9b947f');r(x+83,y+31,2,3,ink);
  r(x+6,base-12,115,3,'#aca89b');r(x+116,base-19,5,3,'#ffe5a8');wheel(d,x+26,base-7);wheel(d,x+101,base-7);
}
function lumber(d,x,base,h,paint){
  const {r,p}=d;const y=base-h;
  r(x+3,base-18,92,8,ink);r(x+1,base-20,94,4,'#8c7461');r(x+4,base-11,113,4,ink);
  const logColors=['#c68954','#e0a76b','#b9764a','#e1a169'];
  for(let j=0;j<4;j++){const yy=y+j*((h-20)/4),xx=x+4+(j%2)*2;let lh=Math.ceil((h-20)/4);
    r(xx,yy,82,lh,dark);r(xx+1,yy+1,80,lh-2,logColors[j]);r(xx+5,yy+2,67,1,'#ebbc82');r(xx+13,yy+4,19,1,'#a9724c');r(xx+61,yy+4,10,1,'#b57f51');
    r(xx+3,yy+lh-3,75,2,'#68394252');r(xx+76,yy+2,4,lh-4,'#ffe1ac');
    r(xx+77,yy+3,2,lh-6,'#9b543f');r(xx+34+j*4,yy+3,8,1,'#70423b99');}
  for(const a of [x+16,x+72]){r(a,y+1,3,h-20,ink);r(a+1,y+2,1,h-23,'#758587');}
  cab(d,x+89,base,paints[paint]);wheel(d,x+19,base-7);wheel(d,x+36,base-7);wheel(d,x+113,base-7);
}
function bus(d,x,base,h,paint){
  const {r,p}=d,y=base-h,col=['#c77c50','#648c9b','#a77889','#669792'][paint];
  p([[x+2,y+6],[x+7,y+1],[x+86,y+1],[x+88,y],[x+101,y],[x+104,y+2],[x+119,y+2],[x+125,y+8],[x+125,base-11],[x+122,base-7],[x+2,base-7]],ink);
  r(x+4,y+7,119,h-18,col);r(x+7,y+3,111,6,'#e9d6a9');r(x+4,y+8,119,2,'#a39789');
  for(let j=0;j<6;j++)windows(d,x+8+j*14,y+11,12,16);
  windows(d,x+96,y+11,9,h-26);windows(d,x+107,y+11,13,16);r(x+4,base-20,87,3,'#e4bd77');r(x+5,base-14,88,2,'#a99e88');r(x+119,base-20,4,3,'#ffda8e');wheel(d,x+26,base-7);wheel(d,x+103,base-7);
}
function septicSemi(d,x,base,h){
  const {r,p}=d,y=base-h;
  r(x+3,base-18,110,7,ink);r(x+7,base-18,78,2,'#879599');
  // The vent cap is the highest point and sets the measured clearance.
  r(x+42,y+2,13,7,ink);r(x+40,y,17,3,ink);r(x+41,y+1,15,1,'#cad7b8');
  p([[x+2,y+16],[x+8,y+9],[x+18,y+6],[x+68,y+6],[x+78,y+10],[x+84,y+17],[x+84,base-27],[x+77,base-20],[x+68,base-18],[x+15,base-18],[x+5,base-22],[x+2,base-27]],ink);
  p([[x+4,y+17],[x+11,y+11],[x+19,y+8],[x+67,y+8],[x+77,y+12],[x+81,y+17],[x+81,base-27],[x+74,base-22],[x+66,base-21],[x+16,base-21],[x+7,base-24],[x+4,base-28]],'#8ca991');
  r(x+17,y+10,51,3,'#ced6ae');r(x+8,base-31,71,4,'#6d9182');r(x+14,base-26,60,2,'#536f67');
  r(x+13,y+13,58,1,'#faffd9');r(x+22,y+15,7,1,'#ffffff84');
  r(x+11,base-29,62,6,'#20183944');r(x+18,base-23,46,1,'#ef99bf8a');
  r(x+73,y+16,2,9,'#e4ffff59');r(x+76,y+18,1,6,'#e4ffff59');
  for(const strap of [18,67]){r(x+strap,y+8,3,h-29,'#536d6c');r(x+strap+1,y+9,1,h-31,'#d2cbb0');}
  r(x+31,y+15,27,16,'#445952');r(x+32,y+16,25,14,'#f3dda5');poop(d,x+45,y+28,.78);
  r(x+3,base-32,6,4,'#515963');r(x+3,base-29,4,6,'#666b67');
  cab(d,x+91,base,['#599c91','#96c8b0','#49756d']);wheel(d,x+16,base-7);wheel(d,x+33,base-7);wheel(d,x+115,base-7);
}
function iceCream(d,x,base,h,paint){
  const {r,p}=d,y=base-h,body=['#f7b6cf','#a8e3d0','#f6d68a','#b9c8f5'][paint],roof=y+16,cx=x+52;
  r(x+3,base-15,117,7,ink);
  p([[x+2,roof+2],[x+6,roof],[x+96,roof],[x+108,roof+6],[x+120,base-26],[x+122,base-12],[x+2,base-12]],ink);
  p([[x+4,roof+3],[x+7,roof+2],[x+95,roof+2],[x+106,roof+7],[x+118,base-26],[x+119,base-14],[x+4,base-14]],body);
  r(x+7,roof+4,84,2,'#ffffff');r(x+4,base-23,115,3,'#ffffff');r(x+4,base-20,115,2,'#e0607e');
  r(x+22,roof+10,48,base-roof-35,ink);r(x+24,roof+12,44,base-roof-39,'#6f9fa6');r(x+25,roof+13,16,2,'#d7ecec');
  for(let i=0;i<8;i++)p([[x+19+i*7,roof+6],[x+26+i*7,roof+6],[x+26+i*7,roof+10],[x+22.5+i*7,roof+12],[x+19+i*7,roof+10]],i%2?'#ffffff':'#e0607e');
  p([[x+97,roof+5],[x+106,roof+9],[x+113,base-30],[x+99,base-30]],ink);p([[x+99,roof+7],[x+105,roof+10],[x+111,base-31],[x+100,base-31]],'#88b1b2');
  r(x+116,base-24,3,3,'#ffe5a8');r(x+75,base-36,14,9,'#ffffff');r(x+77,base-34,10,2,'#e0607e');r(x+80,base-31,4,3,'#d9a25b');
  // The big cone on the roof is the tallest point.
  p([[cx-8,y+6],[cx+8,y+6],[cx,roof+1]],ink);p([[cx-6,y+7],[cx+6,y+7],[cx,roof-1]],'#e0a65d');r(cx-3,y+9,1,4,'#b97f3f');r(cx+2,y+9,1,4,'#b97f3f');
  r(cx-7,y+1,14,6,ink);r(cx-5,y,10,2,ink);r(cx-6,y+2,12,4,'#ff9ec7');r(cx-4,y+1,8,2,'#ffc1dc');
  r(cx-3,y+3,1,1,'#5aa9ff');r(cx+1,y+2,1,1,'#ffe14f');r(cx+3,y+4,1,1,'#7fd37f');
  wheel(d,x+24,base-7);wheel(d,x+100,base-7);
}
function fireTruck(d,x,base,h){
  const {r}=d,y=base-h,red='#d2463c',dk='#9d2f2c',lt='#f07a63',bodyTop=y+11;
  r(x+3,base-15,117,7,ink);
  r(x+2,bodyTop,88,base-bodyTop-10,ink);r(x+4,bodyTop+2,84,base-bodyTop-14,red);r(x+4,bodyTop+2,84,2,lt);r(x+4,base-17,84,3,dk);
  for(let i=0;i<4;i++){r(x+7+i*20,bodyTop+7,17,base-bodyTop-27,'#b9bfc6');r(x+8+i*20,bodyTop+8,15,1,'#e8edf1');r(x+20+i*20,bodyTop+13,2,3,ink);}
  for(let i=0;i<4;i++)for(let j=bodyTop+10;j<base-25;j+=3)r(x+8+i*20,j,11,1,'#64627977');
  r(x+4,base-24,84,2,'#f4efe6');
  // The ladder rack runs the full length and is the tallest point.
  r(x+4,y,110,3,ink);r(x+4,y+7,110,2,ink);for(let a=x+6;a<x+112;a+=6)r(a,y+3,1,4,'#c9c4b6');r(x+5,y+1,108,1,'#e7e2d4');r(x+5,y+7,108,1,'#a9a394');
  r(x+14,y+9,3,bodyTop-y-9,ink);r(x+76,y+9,3,bodyTop-y-9,ink);r(x+106,y+9,3,base-39-y-9,ink);
  r(x+52,bodyTop-5,16,5,ink);r(x+53,bodyTop-4,14,3,'#e9c46a');
  cab(d,x+89,base,[red,lt,dk]);
  r(x+93,base-42,14,3,ink);r(x+94,base-41,6,1,'#ff5a4f');r(x+100,base-41,6,1,'#5aa9ff');
  wheel(d,x+20,base-7);wheel(d,x+38,base-7);wheel(d,x+113,base-7);
}
function garbageTruck(d,x,base,h,paint){
  const {r,p}=d,y=base-h,col=['#5f8f5a','#4f7f9a','#8a8f55','#6a7b8c'][paint];
  r(x+3,base-15,117,7,ink);
  p([[x+2,y+10],[x+10,y+2],[x+20,y],[x+82,y],[x+88,y+4],[x+88,base-12],[x+2,base-12]],ink);
  p([[x+4,y+11],[x+11,y+4],[x+21,y+2],[x+81,y+2],[x+86,y+5],[x+86,base-14],[x+4,base-14]],col);
  r(x+21,y+3,58,2,'#ffffff55');for(let a=x+26;a<x+84;a+=14)r(a,y+4,2,base-y-19,'#00000030');
  r(x+4,base-21,82,3,'#f2d14b');for(let a=x+6;a<x+84;a+=8)r(a,base-21,3,3,ink);
  p([[x+2,base-32],[x-5,base-25],[x-5,base-13],[x+4,base-13]],ink);r(x-4,base-25,7,11,'#6b6f73');r(x-3,base-24,5,1,'#9aa0a4');
  r(x-3,base-31,5,4,'#3d3a3a');r(x,base-34,4,3,'#e6d07a');r(x-6,base-29,4,2,'#d9e0e4');
  r(x+30,y+10,26,12,'#ffffff');r(x+32,y+12,22,2,col);r(x+36,y+16,14,4,col);
  cab(d,x+89,base,['#e9e4d6','#ffffff','#bdb6a6']);
  wheel(d,x+18,base-7);wheel(d,x+36,base-7);wheel(d,x+113,base-7);
}
function cementMixer(d,x,base,h,paint){
  const {r,p}=d,y=base-h,drum=['#e8e2d4','#f0b84a','#d8d4cc','#e0975a'][paint],b=base-16;
  r(x+3,base-15,117,7,ink);r(x+10,b,72,3,'#55505a');
  // The drum tilts up toward the back; its top is the tallest point.
  p([[x+4,b-6],[x+8,y+10],[x+22,y],[x+60,y+6],[x+82,y+18],[x+86,b-10],[x+70,b],[x+16,b]],ink);
  p([[x+6,b-7],[x+10,y+11],[x+23,y+2],[x+59,y+8],[x+80,y+19],[x+84,b-11],[x+69,b-2],[x+17,b-2]],drum);
  for(let k=0;k<4;k++){const sx=x+20+k*16;p([[sx,y+4+k*3],[sx+6,y+5+k*3],[sx-4,b-3],[sx-10,b-3]],'#c9463c');}
  p([[x+23,y+3],[x+58,y+9],[x+56,y+12],[x+23,y+6]],'#ffffff88');
  p([[x+9,b-11],[x+82,b-15],[x+82,b-11],[x+68,b-2],[x+18,b-2]],'#30204345');
  p([[x+4,b-11],[x-5,b-2],[x-3,b],[x+6,b-7]],'#7a7f86');
  r(x+84,b-16,6,14,'#6b6f73');
  cab(d,x+89,base,paints[paint]);
  wheel(d,x+18,base-7);wheel(d,x+36,base-7);wheel(d,x+113,base-7);
}
function bigWheel(d,cx,cy){
  const {r}=d;
  r(cx-10,cy-13,20,26,tire);r(cx-13,cy-10,26,20,tire);r(cx-12,cy-12,24,24,tire);
  for(let k=0;k<8;k++){const a=k/8*Math.PI*2+spin*.25;r(cx+Math.cos(a)*11.5-1.5,cy+Math.sin(a)*11.5-1.5,3,3,'#3d4052');}
  r(cx-7,cy-7,14,14,'#454454');r(cx-5,cy-5,10,10,'#b7b4ac');r(cx-2,cy-2,4,4,'#535161');
  const k=((Math.floor(spin)%8)+8)%8,ox=[-3,-1,1,2,1,-1,-3,-4][k],oy=[-4,-4,-3,-1,1,2,1,-2][k];
  r(cx+ox,cy+oy,2,2,'#ede0be');
}
function monsterTruck(d,x,base,h,paint){
  const {r,p}=d,top=base-h,[body,shine,shadow]=[['#3f9be0','#8fd0ff','#2a6aa8'],['#e0453f','#ff9a8f','#a82a2a'],['#56c05a','#a6f0a0','#2f8a3a'],['#a05ae0','#d6a8ff','#6a2fa8']][paint];
  const chassis=base-28,bedTop=chassis-14,roof=top+4;
  bigWheel(d,x+26,base-13);bigWheel(d,x+102,base-13);
  r(x+22,chassis+1,8,7,'#55505a');r(x+98,chassis+1,8,7,'#55505a');r(x+24,chassis+2,2,9,'#ffd267');r(x+100,chassis+2,2,9,'#ffd267');
  r(x+6,chassis,116,5,ink);r(x+8,chassis+1,112,2,'#4a4656');
  // The pickup bed, with flames down the side.
  r(x+4,bedTop,66,chassis-bedTop,ink);r(x+6,bedTop+2,62,chassis-bedTop-3,body);r(x+6,bedTop+2,62,2,shine);r(x+6,chassis-4,62,2,shadow);
  for(let i=0;i<4;i++)p([[x+10+i*14,chassis-4],[x+21+i*14,bedTop+5],[x+18+i*14,chassis-7],[x+25+i*14,chassis-4]],i%2?'#ffb03b':'#ff5f3f');
  // The cab. The light bar on the roof is the tallest point.
  p([[x+68,chassis],[x+68,roof+2],[x+71,roof],[x+98,roof],[x+108,bedTop+2],[x+124,bedTop+4],[x+126,chassis-2],[x+124,chassis]],ink);
  p([[x+70,chassis-1],[x+70,roof+3],[x+72,roof+2],[x+97,roof+2],[x+106,bedTop+3],[x+122,bedTop+5],[x+123,chassis-2],[x+70,chassis-2]],body);
  r(x+72,roof+2,24,2,shine);r(x+70,chassis-5,54,2,shadow);
  p([[x+74,roof+5],[x+95,roof+5],[x+103,bedTop+1],[x+74,bedTop+1]],ink);p([[x+76,roof+6],[x+94,roof+6],[x+100,bedTop],[x+76,bedTop]],'#88b1b2');
  r(x+76,roof+6,10,2,'#cde4d3');r(x+86,roof+5,2,bedTop-roof-4,ink);
  r(x+74,top,22,4,ink);for(let i=0;i<4;i++)r(x+75+i*5,top+1,4,2,'#ffe39e');
  r(x+121,bedTop+7,3,3,'#ffe2a2');r(x+118,chassis-1,9,3,chrome);r(x+2,chassis-1,6,3,chrome);
}
function doubleDecker(d,x,base,h,paint){
  const {r,p}=d,top=base-h,[body,shine,shadow]=[['#d2463c','#f07a63','#9d2f2c'],['#3f9b9b','#7fd6cf','#2a6a6a'],['#8a4fc0','#c49af0','#5a2f88'],['#d9a03a','#ffd27a','#a8742a']][paint];
  const mid=top+Math.round((h-14)/2);
  p([[x+3,top+4],[x+7,top],[x+119,top],[x+124,top+4],[x+126,base-12],[x+123,base-8],[x+3,base-8]],ink);
  p([[x+5,top+5],[x+8,top+2],[x+118,top+2],[x+122,top+5],[x+123,base-12],[x+121,base-10],[x+5,base-10]],body);
  r(x+8,top+2,110,2,shine);r(x+5,base-15,118,3,shadow);
  r(x+5,mid-2,118,4,'#f3e6c4');r(x+5,mid+2,118,1,shadow);
  for(let j=0;j<6;j++){windows(d,x+9+j*15,top+6,13,mid-top-9);windows(d,x+9+j*15,mid+5,13,base-mid-24);}
  windows(d,x+111,top+6,10,mid-top-9);windows(d,x+111,mid+5,10,base-mid-24);
  r(x+98,top+3,12,3,ink);r(x+99,top+4,10,1,'#ffd267');
  r(x+120,base-16,4,3,'#ffda8e');wheel(d,x+26,base-7);wheel(d,x+103,base-7);
}
const drawers=[boxTruck,camper,lumber,bus,septicSemi,iceCream,fireTruck,garbageTruck,cementMixer,monsterTruck,doubleDecker];
// Body heights used for Garage previews (the game adds a little random height per round).
const PREVIEW_HEIGHT=[63,58,55,53,60,61,58,61,59,64,66];
// Trace the same shapes we paint, once per round. Clip them to the band
// above the beam. Only positive overlap counts, so a flush face slides by.
// For a clear, track the foremost point of the roof for the pass animation.
export function contactFront({vehicle,bodyHeight,paint,inches}){
  const edge=Math.max(.001,-inches*INCH);
  let front=0;
  const trace={
    r(x,y,w,h){if(Math.min(y,y+h)<edge)front=Math.max(front,x,x+w);},
    p(points){
      let [ax,ay]=points[points.length-1];
      for(const [bx,by] of points){
        if(by<edge)front=Math.max(front,bx);
        if((ay<edge)!==(by<edge))front=Math.max(front,ax+(bx-ax)*(edge-ay)/(by-ay));
        ax=bx;ay=by;
      }
    }
  };
  drawers[vehicle](trace,0,bodyHeight,bodyHeight,paint);
  return Math.round(front*2)/2;
}
const bridgeStyle=[0,2,1,2,0,1,0,2,1,2];
function bridge(d,x,end,underside,base,place){
  const {r,p}=d,b=underside,w=end-x,style=bridgeStyle[place];
  // Far-side concrete pier, edge highlights, joints and bolt plates.
  r(x+14,b-8,18,base-b+5,'#817a78');r(x+16,b,4,base-b-3,'#b9a99a');r(x+20,b,10,base-b-3,'#ac9e91');r(x+29,b,3,base-b-3,'#8c827e');
  r(x+12,base-6,23,4,'#91877e');r(x+11,base-3,25,3,'#a99a87');r(x+18,b+16,13,1,'#958c83');
  // Recess the rear pier behind the first with deeper ambient shade.
  r(end-25,b-5,12,base-b+1,'#5e5366');r(end-25,b,2,base-b-4,'#897885');
  r(end-16,b,3,base-b-4,'#3b344c');r(end-26,base-6,15,4,'#544660');
  r(end-25,b,12,9,'#27153680');
  for(let py=b+13;py<base-7;py+=14)r(end-25,py,12,1,'#35244488');
  r(x-1,b-20,w+1,4,ink);r(x,b-19,w,2,'#8b7b78');
  for(let a=x+3;a<end;a+=23){r(a,b-28,3,10,'#5b575f');r(a,b-28,1,9,'#ac9690');}
  r(x+2,b-29,w-2,2,'#786d72');r(x+2,b-30,w-2,1,'#c1a195');
  r(x,b-16,w,16,ink);r(x+2,b-15,w,7,'#827071');r(x+3,b-14,w,1,'#b49a88');
  for(let a=x+4;a<end;a+=23){r(a,b-13,3,3,'#62575d');r(a,b-13,1,1,'#d0b69d');}
  r(x,b-9,w,8,'#e7aa51');r(x,b-9,w,1,'#ffce72');
  for(let a=x-8;a<end;a+=13){const left=Math.max(a,x),right=Math.min(a+12,end);if(right>left){for(let row=0;row<7;row++){const start=Math.max(x,a+6-row);const finish=Math.min(end,a+11-row);if(finish>start)r(start,b-8+row,finish-start,1,'#4a4148');}}}
  r(x,b-1,w,1,ink);
  if(style===1){
    r(x+2,b-29,w-2,14,'#815b49');r(x+2,b-29,w-2,2,'#b18864');r(x+2,b-23,w-2,1,'#b18864');
    for(let a=x+9;a<end;a+=28){r(a,b-27,7,1,'#9e7659');r(a+4,b-20,9,1,'#6e5147');r(a,b-17,2,2,'#48404a');}
    r(x+15,b,15,base-b-3,'#816450');r(x+16,b,3,base-b-3,'#ae8863');
  }else if(style===2){
    r(x,b-33,w,4,'#496a73');r(x,b-32,w,1,'#8caaab');
    for(let a=x;a<end;a+=22){p([[a,b-30],[a+4,b-30],[a+21,b-16],[a+17,b-16]],'#58828a');p([[a+1,b-16],[a+4,b-16],[a+21,b-30],[a+18,b-30]],'#527780');}
    r(x,b-17,w,4,'#456d76');r(x+15,b,14,base-b-4,'#5d7c80');r(x+16,b,3,base-b-4,'#8ca0a0');
  }
  // Pier cast shadow, expansion seams and steel splice plates. Keep the
  // measuring edge a single ink row, with all lamps above the hazard tape.
  const tone=verges[place].neon;
  r(x+14,b,18,5,'#19102f91');
  p([[x+14,b+5],[x+32,b+5],[x+32,b+18],[x+25,b+18]],'#19102f50');
  r(x+15,b+5,1,base-b-12,tone+'99');r(x+27,b+5,4,base-b-10,'#25113f48');
  for(let py=b+13;py<base-7;py+=14){
    r(x+16,py,15,1,'#27153456');r(x+17,py+1,10,1,'#fff1ce42');
    r(x+18,py-3,1,1,'#3022377a');r(x+26,py-3,1,1,'#3022377a');
  }
  r(x+12,base-6,23,1,'#fff0c581');r(x+11,base-3,25,1,'#25113f61');
  r(x,b-17,w,2,'#22143276');r(x,b-3,w,2,'#3e1b444d');
  for(let a=x+2;a<end;a+=34){
    r(a,b-16,9,7,'#332d49');r(a+1,b-15,7,5,'#837689');
    r(a+1,b-15,7,1,'#c4b5aa');r(a+2,b-13,5,2,'#ff642e');r(a+3,b-13,3,1,'#fff0a3');
    r(a+10,b-12,12,1,'#1f143652');r(a+13,b-11,7,1,'#ffdaa650');
    r(a+21,b-14,2,5,'#32233e76');r(a+23,b-14,1,5,'#ffe8bf63');
  }
  r(x+2,b-30,w-2,2,tone+'39');
  // Neon trim along the top rail (well clear of the beam's underside).
  const neon=verges[place].neon;r(x+2,b-31,w-2,1,neon);
  if(place===7)for(let a=x+6;a<end;a+=16){r(a,b-35,2,4,'#3a3556');r(a-1,b-37,4,2,'#ff8ac6');}
}
// A laser level runs back from the underside of the beam, but only halfway to the vehicle,
// so you still have to carry the line across the last stretch by eye.
// It is drawn behind the vehicle: if the line disappears into the body, it's going to hit.
function laser(d,beamX,underside,stopX,clock){
  const y=underside-.5,shift=Math.floor(clock*24)%8,len=beamX-stopX;
  d.r(beamX-3,y-2,4,5,'#1b1036');d.r(beamX-2,y-1,2,3,'#ffffff');
  for(let x=beamX-6-shift;x>stopX-8;x-=8){
    const fade=(x-stopX)/Math.max(1,len*.35);
    if(fade<1&&((beamX-x)/8|0)%2)continue;// thin out toward the tip
    const w=Math.max(1,Math.min(5,x+5-stopX));
    d.r(x,y-1,w,1,'rgba(95,247,255,.55)');d.r(x,y,w,1,'#f4fdff');d.r(x,y+1,w,1,'#1b1036');
  }
}
// Pigeons loaf on the bridge rail and scatter when things get close.
function pigeons(d,data,beamX,underside,clock,idle=false){
  const count=(data.seed>>>5)%4;if(!count)return;
  const close=hasIncident(data)||nearMiss(data);
  const leave=close&&!idle?driveTime(data)*(nearMiss(data)?.9:1):Infinity;
  const perch=underside-30-(bridgeStyle[data.place]===2?3:0)-(data.place===7?2:0);
  for(let i=0;i<count;i++){
    const ox=beamX+22+i*23+((data.seed>>>(i*4))%9),t=clock-leave-i*.07;
    let px=ox,py=perch,flap=false;
    if(t>0){px=ox+t*(55+i*18);py=perch-t*(70+i*12)-Math.sin(t*9)*3;flap=Math.floor(t*14)%2===0;if(py<-12)continue;}
    else if(Math.floor((clock+i*.9)*1.3)%3===0)py+=1;
    const {r}=d;px=Math.round(px);py=Math.round(py);
    r(px,py-4,6,3,'#8f8aa3');r(px-2,py-6,3,3,'#a5a1b8');r(px-3,py-5,1,1,'#e7a04f');r(px-1,py-6,1,1,ink);r(px+5,py-5,2,2,'#6e6982');
    if(t>0)r(px+1,py-(flap?8:3),4,2,'#c9c4d8');else{r(px+1,py-1,1,1,'#e7a04f');r(px+3,py-1,1,1,'#e7a04f');r(px+1,py-4,3,1,'#a5a1b8');}
  }
}
// Streak reward: light trails stream off the back of the vehicle (neon at x2, fire at x3).
export const TRAILS={
  aurora:['#463eff','#48a2ff','#54ffdc','#ccffed','#54ffdc','#48a2ff','#463eff'],
  inferno:['#fb235b','#ff5339','#ffa532','#fff2a6','#ffa532','#ff5339','#fb235b'],
  ultraviolet:['#6015dd','#a74bff','#ff71e1','#fff2fa','#ff71e1','#a74bff','#6015dd'],
  neon:['#ff4fd8','#5ff7ff','#ffffff'],fire:['#ff4f2f','#ffb03b','#fff46b'],gold:['#ffd267','#fff1b0','#ffffff'],lime:['#8cff6b','#e4ff9a','#ffffff'],rainbow:['#ff4f6d','#ffb03b','#fff46b','#5fffa0','#5ff7ff','#b77bff']};
function streakTrail(ctx,d,x,base,height,clock,kind){
  const cols=TRAILS[kind]||TRAILS.neon,rows=7;
  ctx.save();
  for(let i=0;i<rows;i++){
    const y=base-7-i*(height-12)/(rows-1),c=cols[i%cols.length],len=34+((i*37+Math.floor(clock*24))%5)*7;
    for(let k=0;k<len;k+=2){const a=1-k/len;ctx.globalAlpha=a*.3;d.r(x+3-k,y-1.5,2,4,c);ctx.globalAlpha=a;d.r(x+3-k,y-.5,2,2,c);}
  }
  ctx.restore();
}
// The can-opener: the beam shears the roof off as the vehicle keeps going, and the lid rolls up at the beam.
const CAN={travel:56,speed:130,coil:11};
const canRoof=[89,0,0,123,0,0,0,0,0,0,124];
// d draws the riders in their own colors; dv draws the lid in the vehicle's paint job.
function canLid(d,dv,x,base,beamX,bottom,top,data,t){
  const front=x+canRoof[data.vehicle],open=Math.max(0,front-beamX),R=Math.min(CAN.coil,3+open*.17);
  if(open<=0)return;
  const lid=data.vehicle===0?['#f3cf86','#e9b86d','#bf784b']:data.vehicle===3?['#e9d6a9','#c9b88f','#a39789']:['#d2463c','#f07a63','#9d2f2c'];
  // The opened top: a dark inside with a bright cut edge.
  d.r(beamX,bottom,open,5,'#1a1420');d.r(beamX,bottom,open,1,'#f4efe0');d.r(beamX,bottom+5,open,1,'#3a3040');
  // Who's inside pops up to look: rubber ducks in the box truck, passengers in the buses.
  for(let hx=beamX+8,i=0;hx<front-5;hx+=13,i++){
    const bob=Math.round(Math.sin(t*14+i)*1.5),hy=bottom-5+bob;
    if(data.vehicle===0){d.r(hx-4,hy-2,8,6,ink);d.r(hx-3,hy-1,6,5,'#ffda63');d.r(hx+1,hy,1,1,ink);d.r(hx+3,hy+2,4,2,'#e68941');}
    else{d.r(hx-4,hy-5,8,8,ink);d.r(hx-3,hy-4,6,6,['#ffcc98','#b88061','#e8ad80'][i%3]);d.r(hx-3,hy-5,6,2,['#635363','#2f2a3a','#a8642f'][i%3]);d.r(hx-2,hy-2,1,2,ink);d.r(hx+1,hy-2,1,2,ink);d.r(hx-1,hy+1,2,1,'#7a2f3a');}
  }
  // The rolled-up lid, growing as more roof peels off, with a strip back down to the cut.
  const cx=beamX-R-1,cy=top-R;
  dv.p([[beamX-2,bottom],[beamX+1,bottom],[cx+R*.6,cy+R*.6],[cx-R*.2,cy+R*.9]],lid[1]);
  dv.r(cx-R,cy-R+2,R*2,R*2-4,ink);dv.r(cx-R+2,cy-R,R*2-4,R*2,ink);
  dv.r(cx-R+1,cy-R+3,R*2-2,R*2-6,lid[0]);dv.r(cx-R+3,cy-R+1,R*2-6,R*2-2,lid[0]);
  for(let k=R-3;k>1;k-=3){dv.r(cx-k,cy-k,k*2,1,lid[2]);dv.r(cx-k,cy+k-1,k*2,1,lid[2]);dv.r(cx-k,cy-k,1,k*2,lid[2]);dv.r(cx+k-1,cy-k,1,k*2,lid[2]);}
  dv.r(cx-1,cy-1,2,2,ink);
}
// A travelling reflection on the beam, gold on a tight fit and mint on a
// clean pass. Distance drives the effect so it follows slow motion and replay.
function clearGlint(d,data,beamX,y,distance,span){
  if(hasIncident(data)||distance<=0||distance>=span)return;
  const close=nearMiss(data),u=distance/span,amp=4*u*(1-u);
  const tint=close?'#ffd45c':'#72ffd6',tip=beamX+distance;
  d.r(beamX,y-1,distance,1,tint);
  d.r(tip-5*amp,y-2,6*amp,2,'#fffdea');
  for(let i=0;i<(close?12:6);i++){
    const t=(u+i*.37)%1,size=amp*(1-t)*(close?4:3);
    const x=tip-t*distance,sy=y-2-(7+i%5*3)*4*t*(1-t);
    d.r(x-size,sy,size*2,1,tint);
    if(size>1)d.r(x,sy-size,1,2*size,'#fffdea');
  }
}
export function makeScene(canvas,scaleNode,backdrop){
  const ctx=canvas.getContext('2d'),bctx=backdrop.getContext('2d');
  let tintFill=null,fxTime=0,gridPhase=0,lastFx=0;
  let front=0, data=null,fg=null,layers=null,W=0,H=0,cssW=0,cssH=0,dpr=1,fraction=0,reveal=false,raf=0,finish=null,arrived=null,start=0;
  let crashTime=null, onImpact=null, clock=0, bonkAt=null, bonked=false, bonkRaf=0, apeBox=null, anchor=null;
  let idle=false, idleRaf=0, idleT0=0, introAt=null, guessMark=null, trail=null, look={paint:'factory'};
  let glitchUntil=0, glitchMs=1, glitchRaf=0, glitchBuf=null;
  const S=2;// the pixel canvas renders at 2x for half-pixel motion
  function dust(d,x,base,color){
    // Puffs kicked up behind the rear wheels while the vehicle is rolling.
    if(fraction<=0||fraction>=1)return;
    ctx.save();
    for(let i=0;i<5;i++){
      const age=((clock*2.6+i/5)%1),px=x+4-age*22,py=base-3-age*7,s=1+age*5;
      ctx.globalAlpha=(1-age)*.7;d.r(px-s/2,py-s/2,s,s,color);d.r(px-s/2-1,py-s/4,s+2,s/2,color);
    }
    ctx.restore();
  }
  function render(){
    if(!data||!fg)return;
    ctx.setTransform(S,0,0,S,0,0);ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,W,H);
    const d=pens(ctx),base=H-24,inch=INCH;
    const extra=Math.round(W*.15),camera=extra*fraction;
    const bridgePosition=Math.floor(W*.65)+extra,beamX=bridgePosition-camera;
    const top=base-data.bodyHeight,bottom=top-data.inches*inch;
    const initial=Math.max(5,Math.floor(W*.18)-65);
    const early=interrupted(data);
    const stop=early?initial+.65*(bridgePosition-143-initial):
      data.inches<0?bridgePosition-front:Math.max(bridgePosition+16-front,Math.min(W+extra-132,bridgePosition+14));
    let x=initial+(stop-initial)*fraction-camera;
    // Can-opener: after the hit the vehicle keeps pushing on under the beam.
    const can=canOpener(data)&&crashTime!==null;
    const impactX=x;
    if(can)x+=Math.min(CAN.travel,crashTime*CAN.speed);
    // A new round's vehicle rolls in from off the left edge.
    if(introAt!==null){const u=Math.min(1,(performance.now()-introAt)/1000/POLISH.rollIn),e=1-(1-u)**3;x-=(1-e)*(x+140);if(u>=1)introAt=null;}
    const sway=Math.sin(performance.now()/1000*POLISH.cloudSpeed)*POLISH.cloudSway;
    // Live backdrop effects run while anything is moving; the grid rolls a little faster during the drive.
    const now=performance.now(),dt=Math.min(.1,Math.max(0,(now-lastFx)/1000));lastFx=now;
    const driving=fraction>0&&fraction<1,busy=driving||idle||(crashTime!==null&&crashTime<CRASH_SECONDS);
    if(busy){fxTime+=dt;gridPhase+=dt*(driving?SYNTH.gridDriveSpeed:SYNTH.gridIdleSpeed);}
    if(layers)drawBackdrop(bctx,layers,camera*cssW/W,dpr,sway,fxTime,gridPhase);
    ctx.drawImage(fg,-Math.round(camera*2)/2,0);
    if(data.rush)bridge(d,beamX,W+extra-camera,bottom,base,data.place);
    pigeons(d,data,beamX,bottom,clock,idle);
    laser(d,beamX,bottom,(bridgePosition+initial+122)/2-camera,clock);
    dust(d,x,base,verges[data.place].dust);
    if(trail&&fraction>0&&fraction<1)streakTrail(ctx,d,x,base,data.bodyHeight,clock,trail);
    if(idle){
      // Idling engine: exhaust puffs drift up from the tailpipe.
      ctx.save();
      for(let i=0;i<POLISH.exhaust;i++){const age=(clock*1.1+i/POLISH.exhaust)%1,s=1+age*4;ctx.globalAlpha=(1-age)*.55;d.r(x-1-age*9-s/2,base-11-age*12-s/2,s,s,'#b9b4bf');}
      ctx.restore();
    }
    const crush=data.surprise==='ufo'&&crashTime!==null?ufoCrush(crashTime):null;
    // Bridge shade and neon spill on the asphalt, underneath the tires.
    d.r(beamX-4,base,W-beamX+4,18,'#100a2859');
    d.r(beamX-5,base+2,2,14,'#ffe39752');
    d.r(x+3,base-1,122,4,'#10091f88');d.r(x+12,base,102,2,'#10091f');
    d.r(x+21,base+3,75,1,verges[data.place].neon+'66');
    // Broken underglow and a pool of light that follow the truck.
    if(crashTime===null){
      const lamp=x+121,neon=verges[data.place].neon;
      d.r(x+24,base+4,61,1,neon+'33');d.r(x+46,base+6,31,1,neon+'22');
      d.p([[lamp,base-14],[lamp+45,base+3],[lamp+12,base+3]],'#ffdf8a1c');
      d.r(lamp+10,base+3,37,1,'#ffdb8473');d.r(lamp+16,base+5,20,1,'#ffe8ab62');
      d.r(lamp+12,base+7,9,1,'#fff1c944');
    }
    spin=(x+camera)*.45;
    if(crashTime===null||data.surprise!=='missile'){
      ctx.save();
      // Settle the suspension before the nose reaches the beam. The idle
      // roof must stay fixed while the player is judging a half-inch gap.
      if(driving&&x+130<beamX)ctx.translate(0,Math.sin(clock*38)*.5);
      if(crashTime!==null&&data.surprise==='ape'){
        ctx.translate(0,base);ctx.scale(1,flattenFactor(crashTime));ctx.translate(0,-base);
      }
      if(crush){const cx=x+60+crush.shudder;ctx.translate(cx,base);ctx.scale(crush.sx,crush.sy);ctx.translate(-cx,-base);}
      // Past the beam, everything above its underside has been peeled away.
      if(can){ctx.beginPath();ctx.rect(-60,-60,beamX+60,H+120);ctx.rect(beamX,bottom,W+120,H);ctx.clip();}
      const dv=recolor(d,look.paint,clock);
      drawers[data.vehicle](dv,x,base,data.bodyHeight,data.paint);
      ctx.restore();
      if(can)canLid(d,dv,x,base,beamX,bottom,top,data,crashTime);
      if(crush)canFolds(d,x,base,data.bodyHeight,crush);
    }
    anchor={x:(x+108)/W,y:(base-Math.max(40,data.bodyHeight)-4)/H,beamX:(beamX+34)/W,beamY:(bottom-36)/H};
    if(driving)clearGlint(d,data,beamX,bottom,x+front-beamX,stop+front-bridgePosition);
    if(early&&(fraction>0||crashTime!==null)){
      const bonk=bonkAt!==null?(performance.now()-bonkAt)/1000:bonked?99:null;
      drawVisitor(ctx,d,data.surprise,x,base,data.bodyHeight,W,fraction,crashTime,{bonk});
      if(data.surprise==='ape'&&crashTime!==null){const tx=x+54,foot=base-data.bodyHeight*flattenFactor(crashTime);apeBox=[tx-48,foot-104,tx+48,base+4];}
    }else if(crashTime!==null){
      drawCrash(ctx,d,data,x,base,beamX,W,H,crashTime,bottom,impactX);
    }
    if(reveal&&!early){
      const mark=Math.round(Math.min(W-12,Math.max(beamX+4,x+39))),y1=Math.round(top),y2=Math.round(bottom),color=data.inches<0?'#fd927d':'#adf6bb';
      ctx.save();ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(mark-5,y1);ctx.lineTo(mark+6,y1);ctx.moveTo(mark,y1);ctx.lineTo(mark,y2);ctx.moveTo(mark-5,y2);ctx.lineTo(mark+6,y2);ctx.stroke();ctx.restore();
      d.r(mark-4,y1,9,1,color);d.r(mark,Math.min(y1,y2),1,Math.max(1,Math.abs(y1-y2)),color);d.r(mark-4,y2,9,1,color);
      // Where the beam would have been if your guess were right: a dashed ghost line with a marker.
      if(guessMark!==null&&guessMark!==data.inches){
        const gy=Math.round(top-guessMark*inch),x0=Math.round(beamX-34);
        for(let gx=x0;gx<mark+10;gx+=4){d.r(gx,gy-1,3,1,'#1b1036');d.r(gx,gy,3,1,'#ffffff');}
        d.p([[x0-5,gy-3],[x0,gy],[x0-5,gy+3]],'#5ff7ff');
      }
    }
    if(tintFill){ctx.save();ctx.globalCompositeOperation='source-atop';ctx.fillStyle=tintFill;ctx.fillRect(0,0,W,H);ctx.restore();}
    if(glitchUntil)glitchPass(now);
  }
  // Worn-tape glitch on a crash: a few bands of the frame jump sideways with neon fringes.
  function glitchPass(now){
    const k=(glitchUntil-now)/glitchMs;if(k<=0){glitchUntil=0;return;}
    const cw=canvas.width,ch=canvas.height;
    // One snapshot of the finished frame; the bands are cut from it.
    if(!glitchBuf)glitchBuf=document.createElement('canvas');
    if(glitchBuf.width!==cw)glitchBuf.width=cw;
    if(glitchBuf.height!==ch)glitchBuf.height=ch;
    const g=glitchBuf.getContext('2d');g.clearRect(0,0,cw,ch);g.drawImage(canvas,0,0);
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;
    for(let i=0;i<SYNTH.glitchBands;i++){
      const h=Math.max(4,Math.round(ch*(.03+Math.random()*.1))),y=Math.round(Math.random()*(ch-h)),dx=Math.round((Math.random()-.5)*cw*SYNTH.glitchShift*k);
      ctx.drawImage(glitchBuf,0,y,cw,h,dx,y,cw,h);
      ctx.globalCompositeOperation='screen';ctx.fillStyle=i%2?SYNTH.glitchPink:SYNTH.glitchCyan;
      ctx.fillRect(dx,y,cw,Math.max(2,h>>2));ctx.globalCompositeOperation='source-over';
    }
    ctx.restore();
  }
  // While the player is deciding, keep the scene gently alive at a low frame rate.
  function startIdle(){
    stopIdle();idle=true;idleT0=performance.now();let last=0;
    const tick=now=>{
      if(!idle)return;
      if((introAt!==null||now-last>=1000/POLISH.idleFps)&&!document.hidden&&(!document.querySelector('dialog[open]')||canvas.closest('dialog[open]'))){last=now;clock=(now-idleT0)/1000;render();}
      idleRaf=requestAnimationFrame(tick);
    };
    idleRaf=requestAnimationFrame(tick);
  }
  function stopIdle(){idle=false;cancelAnimationFrame(idleRaf);idleRaf=0;}
  // Explicitly release backing stores on WebKit instead of waiting for GC.
  function releaseScene(){
    if(layers)for(const layer of layers.layers)layer.c.width=0;
    if(fg)fg.width=0;
    layers=fg=null;
  }
  function size(){
    const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
    const ratio=rect.width/rect.height;W=Math.max(285,Math.round(ratio*166));H=Math.round(W/ratio);
    if(canvas.width!==W*S)canvas.width=W*S;
    if(canvas.height!==H*S)canvas.height=H*S;
    cssW=rect.width;cssH=rect.height;dpr=Math.min(2,window.devicePixelRatio||1);
    if(backdrop.width!==Math.round(cssW*dpr))backdrop.width=Math.round(cssW*dpr);
    if(backdrop.height!==Math.round(cssH*dpr))backdrop.height=Math.round(cssH*dpr);
    scaleNode.style.setProperty('--foot',(6*INCH*rect.height/H)+'px');
    if(data){
      releaseScene();
      const extra=Math.round(W*.15);
      fg=makeForeground(W+extra,H,data,Math.floor(W*.65)+extra);
      layers=paintBackdrop(data.place,data.seed,cssW,cssH,dpr);
      const [t0,t1]=tints[data.place];tintFill=ctx.createLinearGradient(0,0,0,H);tintFill.addColorStop(0,t0);tintFill.addColorStop(1,t1);
    }
    render();
  }
  const observer=new ResizeObserver(size);observer.observe(canvas);
  let lastFrame=-Infinity;
  function move(now){
    // Keep timing on the real clock. Skip redundant ProMotion draws.
    if(now-lastFrame<15){raf=requestAnimationFrame(move);return;}
    lastFrame=now;
    const elapsed=Math.max(0,(now-start)/1000);clock=elapsed;
    const approach=driveProgress(elapsed,data);
    // Rolls off the line at speed and eases only slightly into the bridge.
    fraction=approach+.6*approach*(1-approach);
    if(approach===1&&hasIncident(data)){
      const after=elapsed-driveTime(data);
      crashTime=Math.min(CRASH_SECONDS,data.surprise==='pterodactyl'?crashClock(after):after);
      if(onImpact){const notify=onImpact;onImpact=null;notify();}
    }
    // Results are ready the moment the vehicle reaches the bridge; any gag keeps playing.
    if(approach===1&&arrived){const notify=arrived;arrived=null;notify();}
    const complete=approach===1&&(!hasIncident(data)||crashTime>=CRASH_SECONDS);
    reveal=complete;
    render();
    if(!complete){raf=requestAnimationFrame(move);return;}
    raf=0;
    const done=finish;finish=null;onImpact=null;arrived=null;done?.();
  }
  return {
    // Beam Rush moves the bridge without allocating fresh backdrop layers.
    setGap(inches){
      if(!data?.rush||!Number.isFinite(inches)||inches===data.inches)return;
      data={...data,inches};front=contactFront(data);render();
    },
    show(next,isResult=false,opts={}){
      stopIdle();introAt=null;guessMark=opts.guess??null;trail=null;
      cancelAnimationFrame(raf);raf=0;finish=null;onImpact=null;arrived=null;
      cancelAnimationFrame(bonkRaf);bonkAt=null;bonked=!!opts.bonked;apeBox=null;
      data=next;front=contactFront(data);fraction=isResult?1:0;reveal=isResult;clock=isResult?99:0;
      crashTime=isResult&&hasIncident(data)?CRASH_SECONDS:null;
      const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
      if(!isResult&&opts.rollIn&&!calm)introAt=performance.now();
      size();
      if(!isResult&&!calm)startIdle();
    },
    dispose(){
      stopIdle();cancelAnimationFrame(raf);cancelAnimationFrame(bonkRaf);cancelAnimationFrame(glitchRaf);glitchUntil=0;if(glitchBuf){glitchBuf.width=0;glitchBuf=null;}
      observer.disconnect();releaseScene();data=null;finish=null;arrived=null;onImpact=null;
    },
    run(done,impact,arrive,opts={}){
      data={...data,driveSeconds:opts.driveSeconds};
      stopIdle();introAt=null;guessMark=opts.guess??null;trail=opts.trail||null;
      cancelAnimationFrame(bonkRaf);bonkAt=null;bonked=false;apeBox=null;
      cancelAnimationFrame(raf);fraction=0;reveal=false;crashTime=null;clock=0;
      if(matchMedia('(prefers-reduced-motion:reduce)').matches){
        fraction=1;reveal=true;clock=99;
        if(hasIncident(data)){crashTime=CRASH_SECONDS;impact?.();}
        render();arrive?.();done();return;
      }
      finish=done;onImpact=impact;arrived=arrive;start=performance.now();lastFrame=-Infinity;render();
      raf=requestAnimationFrame(move);
    },
    // True when a tap (in page coordinates) lands on the ape.
    hitApe(clientX,clientY){
      if(!apeBox)return false;
      const rect=canvas.getBoundingClientRect(),cx=(clientX-rect.left)*W/rect.width,cy=(clientY-rect.top)*H/rect.height;
      return cx>=apeBox[0]&&cx<=apeBox[2]&&cy>=apeBox[1]&&cy<=apeBox[3];
    },
    // Where the driver's cab is, as fractions of the view, for speech bubbles.
    cab(){return anchor;},
    // The underside of the beam once the vehicle has arrived, as fractions of the view (zoom target).
    gapPoint(){
      if(!data||!W)return {x:.65,y:.5};
      const base=H-24,bottom=base-data.bodyHeight-data.inches*INCH;
      return {x:Math.floor(W*.65)/W,y:bottom/H};
    },
    // Garage look: the equipped paint job.
    setLook(next){look={...look,...next};if(!raf&&!idle)render();},
    glitch(ms=300){
      if(!data||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
      glitchMs=ms;glitchUntil=performance.now()+ms;
      cancelAnimationFrame(glitchRaf);
      const loop=()=>{if(!raf&&!idle)render();if(glitchUntil&&performance.now()<glitchUntil)glitchRaf=requestAnimationFrame(loop);else{glitchUntil=0;if(!raf)render();}};
      glitchRaf=requestAnimationFrame(loop);
    },
    bonk(){
      bonked=true;bonkAt=performance.now();cancelAnimationFrame(bonkRaf);
      const loop=()=>{if(!raf)render();if((performance.now()-bonkAt)/1000<1.5)bonkRaf=requestAnimationFrame(loop);};loop();
    }
  };
}

// ---- Garage previews ----
export function vehiclePreview(canvas,vehicle,job='factory',locked=false){
  const W=134,H=82;canvas.width=W*2;canvas.height=H*2;
  const ctx=canvas.getContext('2d');ctx.setTransform(2,0,0,2,0,0);ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,W,H);
  const d0=pens(ctx),d=locked?silhouette(d0):recolor(d0,job,0);
  spin=0;drawers[vehicle](d,3,H-4,PREVIEW_HEIGHT[vehicle],0);
}
export function scenePreview(canvas,place,locked=false){
  const w=160,h=90,dpr=2;canvas.width=w*dpr;canvas.height=h*dpr;
  const ctx=canvas.getContext('2d');
  const bd=paintBackdrop(place,0x5eed,w,h,dpr);
  drawBackdrop(ctx,bd,0,dpr,0,0,0);
  for(const layer of bd.layers)layer.c.width=0;
  ctx.setTransform(dpr,0,0,dpr,0,0);const v=verges[place];
  ctx.fillStyle=v.a;ctx.fillRect(0,h-13,w,3);ctx.fillStyle=v.neon;ctx.fillRect(0,h-10,w,1);ctx.fillStyle='#221d36';ctx.fillRect(0,h-9,w,9);
  if(locked){ctx.fillStyle='rgba(13,7,25,.62)';ctx.fillRect(0,0,w,h);}
}
