// Synthwave scenery: painted high-resolution layers behind the pixel-art road, bridge and vehicles,
// plus a few live effects (a neon grid rolling toward you, water shimmer, rain) drawn every frame.
// Layers slide at different speeds as the camera pans (parallax).
import {random} from './engine.js';

const TAU=Math.PI*2;
const lerp=(a,b,t)=>a+(b-a)*t;
// Live-effect tuning.
export const SYNTH={gridLines:11,gridIdleSpeed:.32,gridDriveSpeed:.7,rainDrops:80,shimmers:46,
  // Crash glitch: how many bands jump, how far (share of the width), and their neon fringes.
  glitchBands:4,glitchShift:.12,glitchPink:'rgba(255,60,210,.38)',glitchCyan:'rgba(60,240,255,.38)'};
// How fast each named layer slides with the camera (1 = same speed as the road).
const DEPTH={sky:.03,far:.15,mid:.35,floor:.85,near:1};
const ORDER=['sky','far','mid','floor','near'];

function rgba(hex,a){const n=parseInt(hex.slice(1),16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`;}
function vgrad(ctx,y0,y1,stops){
  const g=ctx.createLinearGradient(0,y0,0,y1);
  stops.forEach((s,i)=>Array.isArray(s)?g.addColorStop(s[0],s[1]):g.addColorStop(i/(stops.length-1),s));
  return g;
}
function glow(ctx,x,y,r,hex,a=1){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(hex,a));g.addColorStop(1,rgba(hex,0));
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}
function band(ctx,w,y0,y1,hex,a){ctx.fillStyle=vgrad(ctx,y0,y1,[rgba(hex,0),rgba(hex,a),rgba(hex,0)]);ctx.fillRect(0,y0,w,y1-y0);}
function paintSky(ctx,w,h,hor,stops){const g=vgrad(ctx,0,hor,stops);ctx.fillStyle=g;ctx.fillRect(0,0,w,h);return g;}
function stars(ctx,rng,w,y1,n){
  for(let i=0;i<n;i++){
    const x=rng()*w,y=rng()*y1,big=rng()<.06;
    ctx.fillStyle=rng()<.22?'#ffd1f5':'#ffffff';ctx.globalAlpha=(.3+rng()*.7)*(1-y/y1*.55);
    if(big){ctx.fillRect(x-2.2,y-.4,4.4,.8);ctx.fillRect(x-.4,y-2.2,.8,4.4);}else{const s=rng()<.3?1.3:.8;ctx.fillRect(x,y,s,s);}
  }
  ctx.globalAlpha=1;
}
// The classic outrun sun: a hot gradient disc with gaps that widen toward the bottom.
function stripedSun(ctx,cx,cy,r,skyFill,colors,stripes=7,start=.1){
  glow(ctx,cx,cy,r*2.7,colors[colors.length-2],.5);
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,TAU);ctx.clip();
  ctx.fillStyle=vgrad(ctx,cy-r,cy+r,colors);ctx.fillRect(cx-r,cy-r,2*r,2*r);
  ctx.fillStyle=skyFill;
  for(let k=0;k<stripes;k++){const t=k/stripes,y=cy+r*(start+t*(1-start)),hgt=r*(.028+.085*t);ctx.fillRect(cx-r-1,y,2*r+2,hgt);}
  ctx.restore();
}
// A mountain range whose peaks rise toward the middle, with an optional neon rim along the ridge.
function peaks(ctx,rng,x0,x1,base,maxH,fill,rim){
  const pts=[[x0,base]];let x=x0;
  while(x<x1){x=Math.min(x1,x+lerp(12,30,rng()));const env=Math.sin(Math.PI*(x-x0)/(x1-x0));pts.push([x,base-maxH*Math.max(.05,env)*(.5+rng()*.5)]);}
  pts.push([x1,base]);
  ctx.beginPath();pts.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  if(rim){
    // Shade the facets facing the center and break up the silhouettes
    // with tapering bands of rock. Reuse the existing ridge path as a mask.
    ctx.save();ctx.clip();
    for(let i=1;i<pts.length-1;i++){
      const [px,py]=pts[i],[nx,ny]=pts[i+1];
      const lit=(ny-py)*(x1+x0-2*px)<0;
      ctx.fillStyle=rgba(rim,lit?.21:.08);
      ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(nx,ny);
      ctx.lineTo(px+(lit?-1:1)*(base-py)*.52,base);ctx.fill();
      ctx.fillStyle=rgba(rim,.12);
      for(let j=1;j<6;j++)ctx.fillRect(px-j*1.6,py+j*3,(nx-px)*(1-j/6),1);
    }
    ctx.restore();
    ctx.beginPath();pts.slice(1,-1).forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));
    ctx.lineJoin='round';ctx.strokeStyle=rgba(rim,.28);ctx.lineWidth=4;ctx.stroke();ctx.strokeStyle=rim;ctx.lineWidth=1.2;ctx.stroke();
  }
  return pts;
}
// Hazy sawtooth foothills on the sky plane, well behind the neon ridge.
// The detail stream is independent so adding texture never moves a landmark.
function foothills(s,hor,light,dark,valley=.5){
  const {w,h,c,detail:rng}=s,sky=c('sky');
  sky.save();
  for(const [height,alpha,fill] of [[.21,.32,light],[.14,.52,dark]]){
    let prev=0;
    sky.globalAlpha=alpha;sky.fillStyle=fill;
    const phase=rng()*TAU;
    sky.beginPath();
    for(let x=0;x<w;x+=2){
      const wave=.54+.17*Math.cos(x*.041+phase)+.09*Math.sin(x*.15+phase)+.2*Math.cos(x*.025);
      prev=prev*.72+(rng()-.5)*.12;
      // Leave a valley under the sun. Use a single stepped outline per range.
      const edge=Math.min(1,Math.abs(x-12-s.vw*valley)/(h*.4));
      const dy=Math.round((wave+prev)*height*h*edge);
      if(!x)sky.moveTo(x,hor+1);
      sky.lineTo(x,hor-dy);sky.lineTo(x+2,hor-dy);
    }
    sky.lineTo(w+2,hor+1);sky.closePath();sky.fill();
  }
  sky.restore();
}
// Sparse backlit pixel clouds. Keep the center open for the disc.
function afterglow(s,xSun,tint){
  const {w,h,c,detail:rng}=s,sky=c('sky');
  sky.save();
  for(let i=0;i<13;i++){
    const x=rng()*w,y=Math.floor(h*(.11+rng()*.33));
    const len=h*(.05+rng()*.27);
    if(x+len*1.4>xSun-h*.24&&x<xSun+h*.24)continue;
    for(let j=0;j<6;j++){
      const x0=Math.round(x+rng()*len*.65),top=y-Math.round(rng()*h*.026);
      sky.fillStyle=j===5?tint:tint==='#fff4e8'?'#ab6ab1':'#391b69';
      sky.globalAlpha=j===5?.4:.21;
      sky.fillRect(x0,top,Math.ceil(len*(.15+rng()*.6)),j===5?1:2);
    }
  }
  sky.restore();
}
// Fractured glints on the glass tiles and lagoon. Painted once per bridge.
function glints(s,ctx,x,hor,tint){
  const {h,detail:rng}=s;
  glow(ctx,x,hor,h*.31,tint,.31);
  ctx.save();ctx.fillStyle=tint;
  for(let i=0;i<74;i++){
    const d=rng(),span=h*(.09+d*.18);
    ctx.globalAlpha=(1-d)*(.08+.24*rng());
    ctx.fillRect(x+(rng()-.5)*span,Math.floor(hor+d*h*.24),2+rng()*h*.064,1);
  }
  ctx.restore();
}
function palm(ctx,x,base,h,lean,color){
  const tx=x+lean,ty=base-h;
  ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineCap='round';
  for(let i=0;i<12;i++){
    const p=t=>[lerp(x,tx,t)+Math.sin(t*Math.PI)*lean*.35,lerp(base,ty,t)];
    const [ax,ay]=p(i/12),[bx,by]=p((i+1)/12);
    ctx.lineWidth=lerp(h*.055,h*.022,i/12);ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
  }
  for(let f=0;f<9;f++){
    const a=-Math.PI*(.04+.92*f/8),len=h*(.42+((f*37)%10)/10*.2);
    const ex=tx+Math.cos(a)*len,ey=ty+Math.sin(a)*len*.3+len*.5;
    const mx=tx+Math.cos(a)*len*.5,my=ty+Math.sin(a)*len*.55-len*.08;
    ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo(mx,my-len*.1,ex,ey);ctx.quadraticCurveTo(mx,my+len*.07,tx,ty+1.5);ctx.fill();
  }
  ctx.beginPath();ctx.arc(tx,ty+1,h*.035,0,TAU);ctx.fill();
}
function skyline(ctx,rng,x0,x1,base,minH,maxH,fill,o={}){
  const lights=o.lights||['#ff4fd8','#3ff1ff','#ffd166'];
  for(let x=x0;x<x1;){
    const bw=lerp(o.minW||9,o.maxW||24,rng()),bh=lerp(minH,maxH,Math.pow(rng(),o.pow||1.3)),roof=rng();
    ctx.fillStyle=fill;ctx.fillRect(x,base-bh,bw,bh+1);
    if(roof<(o.spire||0)){ctx.beginPath();ctx.moveTo(x+bw*.18,base-bh);ctx.lineTo(x+bw/2,base-bh-bh*lerp(.2,.6,rng()));ctx.lineTo(x+bw*.82,base-bh);ctx.fill();}
    else if(roof<(o.spire||0)+.22)ctx.fillRect(x+bw*.45,base-bh-bh*.2,Math.max(1,bw*.07),bh*.2);
    else if(roof<(o.spire||0)+.38)ctx.fillRect(x+bw*.12,base-bh-3,bw*.76,3);
    // Chiseled tower sides and neon aviation lights.
    ctx.fillStyle='rgba(5,3,30,.35)';ctx.fillRect(x+bw*.72,base-bh,bw*.28,bh);
    ctx.fillStyle=rgba(lights[1],.24);ctx.fillRect(x,base-bh,bw,.9);
    if(roof>=(o.spire||0)&&roof<(o.spire||0)+.22){
      const ax=x+bw*.48,ay=base-bh*1.2;
      glow(ctx,ax,ay,5,lights[0],.54);
      ctx.fillStyle='#ffd6df';ctx.fillRect(ax-.6,ay-1,1.3,1.4);
    }
    if(o.windows){
      for(let wy=base-bh+3;wy<base-2;wy+=4)for(let wx=x+2;wx<x+bw-2;wx+=3)
        if(rng()<o.windows){ctx.fillStyle=lights[Math.floor(rng()*lights.length)];ctx.globalAlpha=.4+rng()*.6;ctx.fillRect(wx,wy,1.3,1.8);}
      ctx.globalAlpha=1;
    }
    x+=bw+lerp(0,o.gap||3,rng());
  }
}
// Mirror what's above the horizon into the water below it, with a ripple.
function reflect(ctx,sources,w,hor,bottom,dpr,ripple=2.2){
  for(let y=hor;y<bottom;y+=2){
    const d=(y-hor)/(bottom-hor),sy=hor-(y-hor)*1.1-1,off=Math.sin(y*.85)*ripple*(.25+d);
    if(sy<0)break;
    for(const src of sources)ctx.drawImage(src,0,Math.round(sy*dpr),src.width,Math.max(1,Math.round(2*dpr)),off,y,w,2);
  }
}
function snapshot(canvas){const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;c.getContext('2d').drawImage(canvas,0,0);return c;}
function horizonLine(ctx,w,hor,hex){band(ctx,w,hor-6,hor+6,hex,.45);ctx.fillStyle=hex;ctx.fillRect(0,hor-.6,w,1.4);}
function floor(ctx,w,h,hor,top,bottom){ctx.fillStyle=vgrad(ctx,hor,h,[top,bottom]);ctx.fillRect(0,hor,w,h-hor);}
// Long, thin sunset clouds: dark on top, lit pink and gold along the underside.
function cloudStreak(ctx,rng,x,y,len,thick,lit,shade){
  for(let i=0;i<6;i++){
    const px=x+(rng()-.5)*len*.8,py=y+(rng()-.5)*thick*1.2,rx=len*(.18+rng()*.3),ry=thick*(.25+rng()*.35);
    ctx.save();ctx.translate(px,py);ctx.scale(1,ry/rx);
    const g=ctx.createRadialGradient(0,rx*.35,0,0,0,rx);g.addColorStop(0,rgba(lit,.9));g.addColorStop(.55,rgba(shade,.55));g.addColorStop(1,rgba(shade,0));
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,rx,0,TAU);ctx.fill();ctx.restore();
  }
}
function neonSign(ctx,x,y,text,hex,size=8){
  ctx.save();ctx.font=`bold ${size}px "Arial Black",Impact,sans-serif`;
  const w=ctx.measureText(text).width+size;
  ctx.fillStyle='#120818';ctx.fillRect(x,y,w,size*1.7);
  ctx.shadowColor=hex;ctx.shadowBlur=8;ctx.strokeStyle=hex;ctx.lineWidth=1.2;ctx.strokeRect(x+1,y+1,w-2,size*1.7-2);
  ctx.fillStyle=hex;ctx.textBaseline='middle';ctx.fillText(text,x+size/2,y+size*.88);
  ctx.restore();return w;
}

const painters=[
  // 0 Sunset Strip: outrun sunset, neon-rimmed mountains, palms and a rolling grid.
  (s)=>{
    const {w,h,rng,c,vw}=s,hor=h*.57,road=h*.84;
    const g=paintSky(c('sky'),w,h,hor,[[0,'#120836'],[.42,'#3d1470'],[.78,'#a22a82'],[1,'#ff7a5c']]);
    stars(c('sky'),rng,w,hor*.62,w*.55);
    glow(c('sky'),12+vw*.5,hor,h*.6,'#ff3fa4',.4);
    stripedSun(c('sky'),12+vw*.5,hor-h*.177,h*.224,g,['#fff46b','#ffb03b','#ff5a7a','#ff2fa8'],7,.035);
    afterglow(s,12+vw*.5,'#ffcc99');
    foothills(s,hor,'#aa3c86','#59236f');
    peaks(c('far'),rng,-w*.06,w*.4,hor+1,h*.2,'#2b0f4d','#ff4fd8');
    peaks(c('far'),rng,w*.6,w*1.06,hor+1,h*.24,'#2b0f4d','#ff4fd8');
    // Lights along the valley floor under the sun.
    skyline(c('far'),s.detail,0,w,hor+1,h*.014,h*.064,'#52205f',{windows:.41,minW:5,maxW:12,gap:1});
    band(c('far'),w,hor-h*.06,hor+2,'#ff4fa8',.55);
    floor(c('floor'),w,h,hor,'#2a0b4a','#0e0420');horizonLine(c('floor'),w,hor,'#ff4fd8');
    glints(s,c('floor'),12+vw*.5,hor,'#ff815e');
    for(const [x,hh,l] of [[.03,.42,-.05],[.12,.34,.04],[.86,.38,.06],[.97,.3,-.03]])palm(c('near'),w*x,road+3,h*hh,h*l,'#16061f');
    return [{type:'grid',after:'floor',hor,bottom:road+6,color:'#ff3fd2',vx:12+vw*.5,sp:vw*.15,alpha:.95}];
  },
  // 1 Neon Skyline: a city silhouette in front of a giant striped sun, cyan grid with its reflection.
  (s)=>{
    const {w,h,rng,c,vw,dpr}=s,hor=h*.6,road=h*.84;
    const g=paintSky(c('sky'),w,h,hor,[[0,'#07061f'],[.48,'#1c0d4a'],[.85,'#5a1a7a'],[1,'#b0307f']]);
    stars(c('sky'),rng,w,hor*.6,w*.6);
    glow(c('sky'),12+vw*.5,hor,h*.55,'#ff4fd8',.35);
    stripedSun(c('sky'),12+vw*.5,hor-h*.2,h*.24,g,['#ffe66b','#ffa040','#ff4f7a','#d42aa0'],9,.2);
    afterglow(s,12+vw*.5,'#ffa4d8');
    skyline(c('sky'),s.detail,0,w,hor,h*.045,h*.18,'#63216d',{minW:4,maxW:12,gap:1});
    skyline(c('far'),rng,-6,w+6,hor+1,h*.06,h*.3,'#2a0f52',{spire:.18,windows:.2,minW:7,maxW:20,gap:2});
    band(c('far'),w,hor-h*.1,hor+2,'#ff3fa4',.45);
    const fl=c('floor');floor(fl,w,h,hor,'#12082e','#05030f');
    fl.globalAlpha=.42;reflect(fl,[s.canvas('sky'),s.canvas('far')],w,hor,road+6,dpr,1.4);fl.globalAlpha=1;
    glints(s,fl,12+vw*.5,hor,'#ff985c');
    horizonLine(fl,w,hor,'#ff4fd8');
    return [{type:'grid',after:'floor',hor,bottom:road+6,color:'#3ff1ff',vx:12+vw*.5,sp:vw*.15,alpha:.9}];
  },
  // 2 Sunset Docks: pink harbor sunset, skyline and long bridge, mirror water, palms, a neon pier sign.
  (s)=>{
    const {w,h,rng,c,vw,dpr}=s,hor=h*.6;
    paintSky(c('sky'),w,h,hor,[[0,'#2d1f5e'],[.35,'#6b3f8f'],[.72,'#d8678f'],[1,'#ffae86']]);
    glow(c('sky'),12+vw*.62,hor-h*.02,h*.4,'#ffc38a',.55);
    for(let i=0;i<14;i++){const y=h*(.06+rng()*.42);cloudStreak(c('sky'),rng,rng()*w,y,h*(.3+rng()*.45),h*.035,y>h*.3?'#ffc29e':'#ff8fc0','#6a3f86');}
    const far=c('far');
    foothills(s,hor,'#9a568d','#6e548d');
    skyline(far,rng,w*.25,w*.75,hor+1,h*.04,h*.16,'#4b3470',{windows:.12,lights:['#ffd29a','#ffb3d9'],minW:6,maxW:14,gap:1});
    // A long arch bridge across the bay, lights along the deck.
    far.fillStyle='#3a2860';const dy=hor-h*.07;far.fillRect(0,dy,w,2.2);
    for(let x=10;x<w;x+=46){far.fillRect(x,dy,2.4,h*.07);far.beginPath();far.moveTo(x,dy+2);far.quadraticCurveTo(x+23,dy+h*.05,x+46,dy+2);far.lineWidth=1;far.strokeStyle='#3a2860';far.stroke();}
    far.fillStyle='#ffd29a';for(let x=4;x<w;x+=9)far.fillRect(x,dy-1,1,1);
    const snap=snapshot(s.canvas('far'));
    far.fillStyle=vgrad(far,hor,h,['#7a4f8f','#2c1f4a']);far.fillRect(0,hor,w,h-hor);
    far.globalAlpha=.55;reflect(far,[s.canvas('sky'),snap],w,hor,h,dpr,2.4);far.globalAlpha=1;snap.width=0;
    glints(s,far,12+vw*.62,hor,'#ffe1af');
    band(far,w,hor-2,hor+h*.08,'#ffc38a',.35);
    const mid=c('mid');
    for(let i=0;i<4;i++){const bx=w*(.1+rng()*.8),by=hor+h*(.05+rng()*.08),bl=h*(.08+rng()*.06);mid.fillStyle='#2a1b3f';mid.beginPath();mid.moveTo(bx,by);mid.lineTo(bx+bl,by);mid.lineTo(bx+bl*.85,by+bl*.18);mid.lineTo(bx+bl*.1,by+bl*.18);mid.fill();mid.fillRect(bx+bl*.3,by-bl*.2,bl*.35,bl*.2);mid.fillStyle='#ffd29a';mid.fillRect(bx+bl*.4,by-bl*.14,1.2,1.2);}
    const near=c('near');
    for(let x=vw*.08;x<w;x+=vw*.23){near.fillStyle='#24142e';near.fillRect(x,h*.72,h*.025,h*.3);near.fillStyle='#3a2440';near.fillRect(x,h*.72,h*.025,1.5);}
    neonSign(near,12+vw*.7,h*.6,'PIER 9','#ff6fae',Math.max(7,h*.045));
    near.fillStyle='#24142e';near.fillRect(12+vw*.72,h*.6+h*.08,1.5,h*.2);near.fillRect(12+vw*.82,h*.6+h*.08,1.5,h*.2);
    for(const [x,hh,l] of [[.92,.42,-.06],[1.02,.34,.04]])palm(near,12+vw*x,h*.95,h*hh,h*l,'#1b0c26');
    return [{type:'water',after:'far',hor,bottom:h,colors:['#ffd6e8','#ffb3a0','#ffffff'],seed:rng}];
  },
  // 3 Planet Rise: a huge ringed planet over a spiky skyline and a mirror lake.
  (s)=>{
    const {w,h,rng,c,vw,dpr}=s,hor=h*.62;
    const sky=c('sky');
    paintSky(sky,w,h,hor,[[0,'#050418'],[.5,'#1a0b45'],[.82,'#6a1a7a'],[1,'#e03a9a']]);
    stars(sky,rng,w,hor*.85,w*.8);
    const px=12+vw*.66,py=h*.12,pr=h*.5;
    glow(sky,px,py,pr*1.5,'#5fffe0',.18);
    sky.save();sky.beginPath();sky.arc(px,py,pr,0,TAU);sky.clip();
    const pg=sky.createRadialGradient(px+pr*.45,py-pr*.1,pr*.1,px,py,pr);pg.addColorStop(0,'#9fffe0');pg.addColorStop(.35,'#2fbfa8');pg.addColorStop(.7,'#1f4f9a');pg.addColorStop(1,'#2a1060');
    sky.fillStyle=pg;sky.fillRect(px-pr,py-pr,2*pr,2*pr);
    sky.fillStyle='rgba(20,7,46,.78)';sky.beginPath();sky.arc(px-pr*.32,py+pr*.12,pr*.98,0,TAU);sky.fill();
    for(let k=0;k<6;k++){sky.strokeStyle=rgba('#7af0ff',.06+.04*(k%2));sky.lineWidth=3;sky.beginPath();sky.ellipse(px,py,pr*.98,pr*(.1+k*.15),-.2,0,TAU);sky.stroke();}
    sky.restore();
    sky.strokeStyle=rgba('#7affe8',.55);sky.lineWidth=2;sky.beginPath();sky.arc(px,py,pr,-.9,1.3);sky.stroke();
    // Thin rings seen edge-on. Only the near arc crosses the disc.
    for(let k=0;k<5;k++){
      sky.beginPath();
      sky.ellipse(px,py,pr*(1.44+k*.055),pr*(.32+k*.019),-.23,.02,Math.PI);
      sky.lineWidth=k===1?2.4:.8;
      sky.strokeStyle=rgba('#89ffe6',k===1?.52:.26);sky.stroke();
    }
    // Neon streaks across the sky.
    for(let k=0;k<4;k++){let x=rng()*w*.4,y=hor*(.35+rng()*.4);sky.beginPath();sky.moveTo(x,y);for(let j=0;j<8;j++){x+=w*.07*(.5+rng());y+=(rng()-.45)*h*.06;sky.lineTo(x,y);}sky.strokeStyle=rgba('#ff4fd8',.3);sky.lineWidth=3;sky.stroke();sky.strokeStyle=rgba('#ff9cf0',.8);sky.lineWidth=.9;sky.stroke();}
    const far=c('far');
    skyline(far,rng,-4,w+4,hor+1,h*.05,h*.34,'#1b0b3a',{spire:.45,windows:.1,lights:['#ff7ad8','#7af0ff'],minW:5,maxW:15,gap:2,pow:1.8});
    band(far,w,hor-h*.12,hor+2,'#ff3fa4',.6);
    const snap=snapshot(s.canvas('far'));
    far.fillStyle=vgrad(far,hor,h,['#5a1a6a','#12062a']);far.fillRect(0,hor,w,h-hor);
    far.globalAlpha=.6;reflect(far,[s.canvas('sky'),snap],w,hor,h,dpr,1.8);far.globalAlpha=1;snap.width=0;
    horizonLine(far,w,hor,'#ff6fd8');
    return [{type:'water',after:'far',hor,bottom:h,colors:['#ff9cf0','#7af0ff','#ffffff'],seed:rng}];
  },
  // 4 Wireframe Peaks: glowing contour-line mountains in front of a big striped sun.
  (s)=>{
    const {w,h,rng,c,vw}=s,hor=h*.6,road=h*.84;
    const g=paintSky(c('sky'),w,h,hor,[[0,'#0c0630'],[.5,'#2a0f63'],[.86,'#7a1f8a'],[1,'#ff4f9a']]);
    stars(c('sky'),rng,w,hor*.7,w*.7);
    stripedSun(c('sky'),12+vw*.5,hor-h*.22,h*.25,g,['#ff5fb0','#ff7a6b','#ffb347','#ffe66b'],8,.32);
    const far=c('far');
    foothills(s,hor,'#5230a4','#322985');
    for(const [x0,x1,mh] of [[-w*.08,w*.55,h*.3],[w*.35,w*1.08,h*.36]]){
      const pts=peaks(far,rng,x0,x1,hor+1,mh,vgrad(far,hor-mh,hor,['#2a3fb0','#0d1550']),null);
      far.lineWidth=.8;
      for(let k=1;k<9;k++){far.beginPath();pts.forEach(([px,py],i)=>{const y=hor+1-(hor+1-py)*(1-k/9);i?far.lineTo(px,y):far.moveTo(px,y);});far.strokeStyle=rgba('#8fd8ff',.5-k*.04);far.stroke();}
      for(const [px,py] of pts.slice(1,-1)){far.beginPath();far.moveTo(px,py);far.lineTo(px+(px-(x0+x1)/2)*.08,hor+1);far.strokeStyle=rgba('#5fb8ff',.3);far.stroke();}
      far.beginPath();pts.slice(1,-1).forEach(([px,py],i)=>i?far.lineTo(px,py):far.moveTo(px,py));far.strokeStyle=rgba('#c8f0ff',.9);far.lineWidth=1.3;far.stroke();
    }
    band(far,w,hor-h*.05,hor+2,'#ff4f9a',.4);
    floor(c('floor'),w,h,hor,'#0d0f3a','#05061e');horizonLine(c('floor'),w,hor,'#4fa8ff');
    return [{type:'grid',after:'floor',hor,bottom:road+6,color:'#4fa8ff',vx:12+vw*.5,sp:vw*.15,alpha:.95}];
  },
  // 5 Palm Lagoon: sun melting into the sea, mirror water with a grid, palms framing it.
  (s)=>{
    const {w,h,rng,c,vw,dpr}=s,hor=h*.6;
    paintSky(c('sky'),w,h,hor,[[0,'#24104f'],[.4,'#6a2490'],[.76,'#e0508f'],[1,'#ffb06b']]);
    stars(c('sky'),rng,w,hor*.45,w*.3);
    const sx=12+vw*.55,sr=h*.21;
    glow(c('sky'),sx,hor,sr*3,'#ff8ab0',.5);
    const sky=c('sky');sky.fillStyle=vgrad(sky,hor-sr,hor+sr,['#fffbd0','#ffd17a','#ff8a8a']);sky.beginPath();sky.arc(sx,hor+h*.015,sr,0,TAU);sky.fill();
    const far=c('far');
    afterglow(s,sx,'#ffd49f');
    foothills(s,hor,'#b03374','#842674',.55);
    peaks(far,rng,-w*.04,w*.3,hor+1,h*.13,'#3a1458','#ff7ad0');
    peaks(far,rng,w*.72,w*1.04,hor+1,h*.16,'#3a1458','#ff7ad0');
    const snap=snapshot(s.canvas('far'));
    far.fillStyle=vgrad(far,hor,h,['#c0507f','#3a1f6a','#1e1446']);far.fillRect(0,hor,w,h-hor);
    far.globalAlpha=.5;reflect(far,[s.canvas('sky'),snap],w,hor,h,dpr,2.6);far.globalAlpha=1;snap.width=0;
    for(let y=hor+1;y<h;y+=2.5){const d=(y-hor)/(h-hor),hw=sr*(1-d*.6)*(.6+.4*Math.sin(y*1.7));far.fillStyle=rgba('#ffe3a0',.55*(1-d));far.fillRect(sx-hw,y,hw*2,1.2);}
    horizonLine(far,w,hor,'#ffd1a0');
    const near=c('near');
    for(const [x,hh,l] of [[.02,.62,.1],[.1,.48,-.05],[.17,.36,.07],[.95,.46,-.08]])palm(near,12+vw*x,h*1.02,h*hh,h*l,'#1a0828');
    return [{type:'grid',after:'far',hor,bottom:h+4,color:'#7ad8ff',vx:sx,sp:vw*.15,alpha:.45},{type:'water',after:'far',hor,bottom:h,colors:['#ffe3a0','#ffd6e8','#ffffff'],seed:rng}];
  },
  // 6 Chrome Canyon: desert mesas with neon rims under a striped sun, cacti, orange grid.
  (s)=>{
    const {w,h,rng,c,vw}=s,hor=h*.6,road=h*.84;
    const g=paintSky(c('sky'),w,h,hor,[[0,'#1a0838'],[.45,'#521a6e'],[.8,'#ff4f6d'],[1,'#ffb36b']]);
    stars(c('sky'),rng,w,hor*.45,w*.35);
    stripedSun(c('sky'),12+vw*.4,hor-h*.16,h*.21,g,['#fff46b','#ffb03b','#ff6a5a','#ff3f8a'],6,.15);
    const far=c('far');
    afterglow(s,12+vw*.4,'#ffdb94');
    foothills(s,hor,'#b83557','#981f60',.4);
    for(let x=-w*.05;x<w*1.05;x+=w*(.2+rng()*.18)){
      const mw=w*(.12+rng()*.14),mh=h*(.1+rng()*.14),top=hor+1-mh,inset=mw*.14;
      far.beginPath();far.moveTo(x,hor+1);far.lineTo(x+inset,top+mh*.12);far.lineTo(x+inset*1.4,top);far.lineTo(x+mw-inset*1.4,top);far.lineTo(x+mw-inset,top+mh*.15);far.lineTo(x+mw,hor+1);far.closePath();
      far.fillStyle=vgrad(far,top,hor,['#4a1458','#260a33']);far.fill();
      far.save();far.clip();
      far.fillStyle='#ff874529';far.fillRect(x,top,mw*.33,mh);
      for(let j=0;j<20;j++){
        far.fillStyle=j%3?'#ef516c38':'#15042565';
        far.fillRect(x+s.detail()*mw*.6,top+Math.floor(s.detail()*mh),mw*s.detail(),1+j%2);
      }
      far.restore();
      far.strokeStyle=rgba('#ff7a59',.3);far.lineWidth=4;far.beginPath();far.moveTo(x+inset*1.4,top);far.lineTo(x+mw-inset*1.4,top);far.stroke();
      far.strokeStyle='#ff9a6b';far.lineWidth=1.2;far.stroke();
    }
    band(far,w,hor-h*.05,hor+2,'#ff5f6d',.45);
    floor(c('floor'),w,h,hor,'#2b0a3a','#12041c');horizonLine(c('floor'),w,hor,'#ff7a59');
    const near=c('near');
    for(let i=0;i<6;i++){
      const x=rng()*w,base=h*(.74+rng()*.1),ch=h*(.1+rng()*.12);near.fillStyle='#1c0726';near.lineCap='round';
      near.fillRect(x,base-ch,ch*.16,ch);near.fillRect(x-ch*.22,base-ch*.62,ch*.22,ch*.1);near.fillRect(x-ch*.22,base-ch*.85,ch*.09,ch*.3);
      near.fillRect(x+ch*.16,base-ch*.48,ch*.2,ch*.1);near.fillRect(x+ch*.3,base-ch*.72,ch*.09,ch*.3);
      near.fillStyle=rgba('#ff7a59',.6);near.fillRect(x+ch*.12,base-ch,1,ch);
    }
    return [{type:'grid',after:'floor',hor,bottom:road+6,color:'#ff6a4f',vx:12+vw*.4,sp:vw*.15,alpha:.9}];
  },
  // 7 Neon Rain: a wet cyberpunk street at night, signs glowing through the rain.
  (s)=>{
    const {w,h,rng,c,vw}=s,hor=h*.62;
    paintSky(c('sky'),w,h,hor,[[0,'#0a0618'],[.6,'#1d0c33'],[1,'#3a0f45']]);
    const far=c('far');
    skyline(far,rng,-4,w+4,hor+1,h*.15,h*.5,'#24123d',{windows:.06,lights:['#ff7ad8','#7af0ff','#ffd166'],minW:10,maxW:24,gap:4});
    band(far,w,hor-h*.25,hor+2,'#ff3fa4',.25);
    const mid=c('mid'),signs=[['24H','#ff3fa4'],['BAR','#3ff1ff'],['RAMEN','#ff5a5a'],['ARCADE','#b77bff'],['OPEN','#ffe14f'],['HOTEL','#3ff1ff'],['NOODLES','#ff3fa4']];
    for(let x=-6,i=0;x<w;i++){
      const bw=lerp(26,44,rng()),bh=h*lerp(.45,.75,rng());mid.fillStyle='#140a24';mid.fillRect(x,hor+2-bh,bw,bh+h);
      mid.fillStyle=rgba('#ffd29a',.35);for(let wy=hor-bh+6;wy<hor-4;wy+=6)for(let wx=x+3;wx<x+bw-3;wx+=5)if(rng()<.18)mid.fillRect(wx,wy,2,2.5);
      const [t,col]=signs[i%signs.length];
      if(rng()<.75){
        glow(mid,x+bw*.5,hor-bh*.65,bw,col,.24);
        mid.save();mid.translate(x+bw*.5,hor-bh*.75);mid.rotate(Math.PI/2);neonSign(mid,0,-6,t,col,Math.max(6,h*.035));mid.restore();
      }
      x+=bw+lerp(10,30,rng());
    }
    const fl=c('floor');floor(fl,w,h,hor,'#170c26','#08050f');
    fl.globalAlpha=.42;
    reflect(fl,[s.canvas('mid')],w,hor,h*.88,s.dpr,3);
    fl.globalAlpha=1;
    for(let i=0;i<w*.12;i++){const col=['#ff3fa4','#3ff1ff','#ff5a5a','#b77bff'][i%4],x=rng()*w,y=lerp(hor+2,h,rng());fl.fillStyle=rgba(col,.12+rng()*.22);fl.fillRect(x,y,1.2+rng()*2,4+rng()*14);}
    return [{type:'rain',after:'floor',color:'#c8dcff',seed:rng}];
  },
  // 8 Moonlight Drive (Garage): a huge full moon, aurora curtains, icy peaks and a cyan grid.
  (s)=>{
    const {w,h,rng,c,vw,dpr}=s,hor=h*.6,road=h*.84,sky=c('sky');
    paintSky(sky,w,h,hor,[[0,'#02030f'],[.5,'#0b1640'],[.85,'#1d2f6e'],[1,'#3d4f9e']]);
    stars(sky,rng,w,hor*.85,w*.9);
    // Aurora: soft curtains made of thin vertical strokes.
    for(const [col,y0,amp,len,ph] of [['#5fffb0',.1,.05,.16,0],['#5ff7ff',.17,.04,.12,2],['#b77bff',.06,.03,.1,4]]){
      for(let x=0;x<w;x+=2){const y=h*y0+Math.sin(x*.018+ph)*h*amp+Math.sin(x*.05+ph)*h*.01,l=h*len*(.55+.45*Math.sin(x*.031+ph));
        sky.fillStyle=vgrad(sky,y,y+l,[rgba(col,0),rgba(col,.22),rgba(col,0)]);sky.fillRect(x,y,2,l);}
    }
    const mx=12+vw*.64,my=hor-h*.28,mr=h*.15;
    glow(sky,mx,my,mr*3.4,'#9fd8ff',.32);
    sky.fillStyle='#eef6ff';sky.beginPath();sky.arc(mx,my,mr,0,TAU);sky.fill();
    sky.fillStyle='rgba(140,170,215,.45)';
    for(const [dx,dy,rr] of [[-.38,-.18,.22],[.24,.18,.16],[-.08,.44,.12],[.42,-.34,.1],[.05,-.05,.08]]){sky.beginPath();sky.arc(mx+dx*mr,my+dy*mr,rr*mr,0,TAU);sky.fill();}
    foothills(s,hor,'#3c64ba','#152f68',.64);
    peaks(c('far'),rng,-w*.05,w*.5,hor+1,h*.2,'#0a1030','#5ff7ff');
    peaks(c('far'),rng,w*.45,w*1.05,hor+1,h*.15,'#0a1030','#5ff7ff');
    band(c('far'),w,hor-h*.05,hor+2,'#5ff7ff',.3);
    const fl=c('floor');floor(fl,w,h,hor,'#0b1235','#02030c');
    fl.globalAlpha=.4;reflect(fl,[s.canvas('sky'),s.canvas('far')],w,hor,road+6,dpr,1.6);fl.globalAlpha=1;
    horizonLine(fl,w,hor,'#5ff7ff');
    for(const [x,hh,l] of [[.04,.4,-.05],[.13,.3,.04],[.9,.36,.05]])palm(c('near'),w*x,road+3,h*hh,h*l,'#03040f');
    return [{type:'grid',after:'floor',hor,bottom:road+6,color:'#5ff7ff',vx:mx,sp:vw*.15,alpha:.7}];
  },
  // 9 Vapor Plaza (Garage): pastel sky, a candy-striped sun, marble columns and floating shapes.
  (s)=>{
    const {w,h,rng,c,vw}=s,hor=h*.62,road=h*.84,sky=c('sky');
    const g=paintSky(sky,w,h,hor,[[0,'#ff9ad5'],[.45,'#c9a2ff'],[.82,'#7fe8ff'],[1,'#fff0f5']]);
    stripedSun(sky,12+vw*.4,hor-h*.17,h*.2,g,['#fff6a8','#ffc2e0','#ff8fd0','#b98cff'],7,.25);
    // Floating shapes: glossy spheres and outlined triangles.
    for(let i=0;i<6;i++){
      const x=rng()*w,y=h*(.08+rng()*.3),r=h*(.025+rng()*.03);
      if(i%2){const gr=sky.createRadialGradient(x-r*.35,y-r*.35,r*.1,x,y,r);gr.addColorStop(0,'#ffffff');gr.addColorStop(.45,i%4===1?'#7fe8ff':'#ff8fd0');gr.addColorStop(1,i%4===1?'#3a8fd0':'#b0408f');sky.fillStyle=gr;sky.beginPath();sky.arc(x,y,r,0,TAU);sky.fill();}
      else{sky.strokeStyle=i%4?'#5ff7ff':'#ffffff';sky.lineWidth=1.3;sky.beginPath();sky.moveTo(x,y-r*1.3);sky.lineTo(x+r*1.2,y+r*.8);sky.lineTo(x-r*1.2,y+r*.8);sky.closePath();sky.stroke();}
    }
    afterglow(s,12+vw*.4,'#fff4e8');
    foothills(s,hor,'#f7aff7','#eca5f2',.4);
    // Marble columns, some broken off.
    const far=c('far');
    for(let x=w*.04,i=0;x<w;x+=lerp(34,58,rng()),i++){
      const cw=h*.05,ch=h*lerp(.18,.34,rng())*(i%3===2?.6:1),top=hor-ch;
      far.fillStyle='#d9c4f5';far.fillRect(x,top,cw,ch);
      far.fillStyle='#b99ae6';for(let k=1;k<4;k++)far.fillRect(x+cw*k/4-.4,top+2,.8,ch-3);
      far.fillStyle='#f4eaff';far.fillRect(x-cw*.2,top-h*.012,cw*1.4,h*.014);far.fillRect(x-cw*.15,hor-h*.01,cw*1.3,h*.012);
    }
    band(far,w,hor-h*.05,hor+2,'#ffffff',.35);
    const fl=c('floor');floor(fl,w,h,hor,'#e6a6e6','#8a5fb8');
    fl.globalAlpha=.32;
    reflect(fl,[s.canvas('sky'),s.canvas('far')],w,hor,road+6,s.dpr,.7);
    fl.globalAlpha=1;
    horizonLine(fl,w,hor,'#ff5fd2');
    for(const [x,hh,l] of [[.08,.34,-.04],[.95,.38,.05]])palm(c('near'),w*x,road+3,h*hh,h*l,'#7a3f8f');
    return [{type:'grid',after:'floor',hor,bottom:road+6,color:'#ff5fd2',vx:12+vw*.4,sp:vw*.15,alpha:.75}];
  }
];

// Build a place's layers once (sizes in CSS pixels) and return them with their live effects.
export function paintBackdrop(place,seed,vw,h,dpr){
  const w=Math.ceil(vw*1.2),rng=random(seed^0x5bd1e995),L={};
  const make=n=>{const cv=document.createElement('canvas');cv.width=Math.ceil(w*dpr);cv.height=Math.ceil(h*dpr);const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);L[n]={c:cv,ctx};return L[n];};
  const s={w,h,vw,dpr,rng,detail:random(seed^0xc942db01),c:n=>(L[n]||make(n)).ctx,canvas:n=>(L[n]||make(n)).c};
  const fx=painters[place](s).map(f=>prepare(f,w,h));
  const layers=ORDER.filter(n=>L[n]).map(n=>({name:n,c:L[n].c,f:DEPTH[n]}));
  return {layers,fx};
}
function prepare(f,w,h){
  const rng=f.seed||Math.random;
  if(f.type==='water')f.bits=[...Array(SYNTH.shimmers)].map(()=>({x:rng()*w,d:Math.pow(rng(),1.5),len:3+rng()*12,ph:rng()*TAU,c:f.colors[Math.floor(rng()*f.colors.length)]}));
  if(f.type==='rain')f.drops=[...Array(SYNTH.rainDrops)].map(()=>({x:rng()*w*1.1,y:rng()*h,len:6+rng()*10,v:160+rng()*120}));
  return f;
}
function drawFx(ctx,f,t,phase,w,h){
  if(f.type==='grid'){
    const span=f.bottom-f.hor,core=rgba(f.color,f.alpha),halo=rgba(f.color,f.alpha*.22);
    // All static rays share one path, one halo pass and one core pass.
    const stroke=()=>{ctx.strokeStyle=halo;ctx.lineWidth=3;ctx.stroke();ctx.strokeStyle=core;ctx.lineWidth=1;ctx.stroke();};
    ctx.beginPath();
    for(let i=-16;i<=16;i++){const xb=f.vx+i*f.sp;ctx.moveTo(f.vx+i*f.sp*.06,f.hor);ctx.lineTo(xb+(xb-f.vx)*.25,f.bottom+span*.25);}
    stroke();
    const n=SYNTH.gridLines,p0=phase%1;
    for(let k=0;k<n;k++){
      const p=(k+p0)/n,y=f.hor+span*Math.pow(p,2.1);
      ctx.globalAlpha=Math.min(1,.15+p*1.1);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);stroke();
    }
    ctx.globalAlpha=1;
  }else if(f.type==='water'){
    const span=f.bottom-f.hor;
    for(const b of f.bits){const y=f.hor+2+span*b.d,a=.15+.45*Math.pow(Math.sin(t*1.6+b.ph),2);ctx.globalAlpha=a;ctx.fillStyle=b.c;ctx.fillRect(b.x+Math.sin(t*.7+b.ph)*5,y,b.len*(.4+b.d),.9+b.d);}
    ctx.globalAlpha=1;
  }else if(f.type==='rain'){
    ctx.strokeStyle=rgba(f.color,.35);ctx.lineWidth=.8;ctx.beginPath();
    for(const d of f.drops){const y=(d.y+t*d.v)%(h+20)-10,x=d.x-((t*d.v*.18)%(w*.2));ctx.moveTo(x,y);ctx.lineTo(x-d.len*.18,y+d.len);}
    ctx.stroke();
  }
}
// sway gently drifts the sky and far layers (clouds, sun, distant hills); t and phase drive the live effects.
export function drawBackdrop(ctx,bd,cameraCss,dpr,sway=0,t=0,phase=0){
  const vh=ctx.canvas.height/dpr;
  for(const L of bd.layers){
    const drift=L.f<.1?sway:L.f<.25?sway*.35:0,shift=cameraCss*L.f+drift+12;
    ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(L.c,-Math.round(shift*dpr),0);
    for(const f of bd.fx)if(f.after===L.name){ctx.setTransform(dpr,0,0,dpr,-Math.round(shift*dpr),0);drawFx(ctx,f,t,phase,L.c.width/dpr,vh);}
  }
  ctx.setTransform(1,0,0,1,0,0);
}
// Tints over the pixel-art foreground (top, bottom) so it sits in each scene's neon light.
export const tints=[
  ['rgba(255,80,200,.10)','rgba(70,20,140,.26)'],
  ['rgba(120,90,255,.10)','rgba(30,20,110,.28)'],
  ['rgba(255,120,150,.10)','rgba(80,30,110,.22)'],
  ['rgba(255,60,200,.08)','rgba(20,30,110,.30)'],
  ['rgba(90,140,255,.10)','rgba(20,20,100,.30)'],
  ['rgba(255,140,120,.08)','rgba(80,20,110,.22)'],
  ['rgba(255,110,90,.10)','rgba(70,15,90,.26)'],
  ['rgba(255,60,170,.12)','rgba(15,10,60,.40)'],
  ['rgba(90,160,255,.10)','rgba(10,20,80,.30)'],
  ['rgba(255,150,220,.08)','rgba(120,60,170,.16)']
];
