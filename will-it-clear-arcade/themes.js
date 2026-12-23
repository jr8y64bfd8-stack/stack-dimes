// Neon themes. One palette drives the title screen and the share card here;
// style.css carries the matching cabinet colors under html[data-theme].
export const THEMES={
  sunset:{name:'Sunset Strip',sky:['#0b0420','#2a0b4a','#7a1f6e','#ff5f8a'],sun:['#fff46b','#ffb03b','#ff5a7a','#ff2fa8'],
    grid:'#ff4fd8',glow:'#ff4fd8',accent:'#ffd267',alt:'#5ff7ff',mountain:'#1a0b33',edge:'#ff7ad9'},
  miami:{name:'Miami Nights',sky:['#03121c','#082c40','#0e5a6e','#ff7eb6'],sun:['#fff6c8','#ffc6a8','#ff86c8','#ff4fa1'],
    grid:'#2ff5e0',glow:'#2ff5e0',accent:'#ff7eb6',alt:'#2ff5e0',mountain:'#06202e',edge:'#2ff5e0'},
  grid:{name:'Laser Grid',sky:['#00040e','#001433','#002f66','#0a6bd6'],sun:['#e8fbff','#8fe9ff','#3fb4ff','#1f6bff'],
    grid:'#25c8ff',glow:'#25c8ff',accent:'#7df9ff',alt:'#ff3df2',mountain:'#000c22',edge:'#4fe0ff'},
  vaporwave:{name:'Vaporwave',sky:['#1b0f3b','#4b2a7a','#c86fc9','#ffd1f0'],sun:['#fff7b2','#ffd6a5','#ffadde','#c6a7ff'],
    grid:'#ff8ad8',glow:'#a5fff2',accent:'#a5fff2',alt:'#ff8ad8',mountain:'#2a1a55',edge:'#a5fff2'},
  outrun:{name:'Outrun Red',sky:['#0d0208','#2a0612','#6b0f1f','#ff4a2a'],sun:['#fff2a6','#ffb13b','#ff5a2a','#d9142a'],
    grid:'#ff3b30',glow:'#ff5a2a',accent:'#ffd166',alt:'#ff7a59',mountain:'#1a0509',edge:'#ff9f43'}
};
export const themeOf=key=>THEMES[key]||THEMES.sunset;

// A sunset over a neon grid, the backdrop shared by the title screen, the share card and
// the Garage previews. Draws into any 2D context at any size. `t` scrolls the grid and the sun's bands.
export function drawHorizon(ctx,w,h,theme,t=0,opt={}){
  const th=themeOf(theme),hor=Math.round(h*(opt.horizon??.58)),sunR=Math.round(Math.min(w*.3,h*.26)*(opt.sun??1));
  const sky=ctx.createLinearGradient(0,0,0,hor);
  th.sky.forEach((c,i)=>sky.addColorStop(i/(th.sky.length-1),c));
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,hor+1);
  // Stars, fixed by position so every frame twinkles the same field.
  if(opt.stars!==false){
    // Start at 1: star 0 would sit in the top-left corner.
    for(let i=1;i<=Math.round(w*h/900);i++){
      const x=(i*97.31)%w,y=((i*53.17)%(hor*.75)),tw=.35+.65*Math.abs(Math.sin(t*1.7+i*1.3));
      ctx.globalAlpha=tw*(1-y/hor);ctx.fillStyle=i%7?'#ffffff':th.alt;
      const s=Math.max(1,Math.round(w/320))*(i%11===0?2:1);ctx.fillRect(Math.round(x),Math.round(y),s,s);
    }
    ctx.globalAlpha=1;
  }
  // The striped sun: bands get thicker toward the horizon and drift down.
  const cx=w/2,cy=hor-sunR*.42;
  const sun=ctx.createLinearGradient(0,cy-sunR,0,cy+sunR);
  th.sun.forEach((c,i)=>sun.addColorStop(i/(th.sun.length-1),c));
  ctx.save();ctx.beginPath();ctx.arc(cx,cy,sunR,0,Math.PI*2);ctx.clip();
  ctx.fillStyle=sun;ctx.fillRect(cx-sunR,cy-sunR,sunR*2,sunR*2);
  const band=sunR/7,drift=(t*band*.6)%(band*2);
  for(let y=cy-sunR*.1+drift-band*2;y<cy+sunR;y+=band*1.6){
    const k=Math.max(0,(y-(cy-sunR*.1))/(sunR*1.1));
    ctx.clearRect(cx-sunR,Math.round(y),sunR*2,Math.max(1,Math.round(band*.22+band*.55*k)));
  }
  ctx.restore();
  ctx.save();ctx.globalCompositeOperation='destination-over';ctx.fillStyle=sky;ctx.fillRect(0,0,w,hor+1);ctx.restore();
  // Soft glow around the sun.
  const g=ctx.createRadialGradient(cx,cy,sunR*.6,cx,cy,sunR*2.2);g.addColorStop(0,th.sun[2]+'55');g.addColorStop(1,th.sun[2]+'00');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,hor);
  // Two mountain ranges with lit edges.
  for(const [height,alpha,phase] of [[.2,.85,1.7],[.12,1,4.1]]){
    ctx.beginPath();ctx.moveTo(0,hor+1);
    const step=Math.max(2,Math.round(w/48));
    for(let x=0;x<=w+step;x+=step){
      const k=Math.abs(x-cx)/(w*.5),ridge=.45+.35*Math.sin(x/w*7+phase)+.2*Math.sin(x/w*17+phase*2);
      ctx.lineTo(x,hor-Math.round(h*height*ridge*Math.min(1,.25+k*1.2)));
    }
    ctx.lineTo(w,hor+1);ctx.closePath();ctx.globalAlpha=alpha;ctx.fillStyle=th.mountain;ctx.fill();
    ctx.globalAlpha=alpha*.8;ctx.strokeStyle=th.edge;ctx.lineWidth=Math.max(1,w/400);ctx.stroke();ctx.globalAlpha=1;
  }
  // The floor and its perspective grid, scrolling toward you.
  const floor=ctx.createLinearGradient(0,hor,0,h);floor.addColorStop(0,'#1a0630');floor.addColorStop(1,'#050109');
  ctx.fillStyle=floor;ctx.fillRect(0,hor,w,h-hor);
  ctx.strokeStyle=th.grid;ctx.lineWidth=Math.max(1,w/360);
  const lines=14;
  for(let i=-lines;i<=lines;i++){
    ctx.globalAlpha=.75;ctx.beginPath();ctx.moveTo(cx+i*w*.035,hor);ctx.lineTo(cx+i*w*.42,h);ctx.stroke();
  }
  const speed=opt.speed??.5,scroll=(t*speed)%1;
  for(let i=0;i<12;i++){
    const z=(i+1-scroll)/12,y=hor+(h-hor)*z*z;
    ctx.globalAlpha=Math.min(1,.15+z*1.1);ctx.beginPath();ctx.moveTo(0,Math.round(y));ctx.lineTo(w,Math.round(y));ctx.stroke();
  }
  ctx.globalAlpha=1;
  // The horizon line glows.
  const line=ctx.createLinearGradient(0,0,w,0);line.addColorStop(0,th.glow+'00');line.addColorStop(.5,th.glow);line.addColorStop(1,th.glow+'00');
  ctx.fillStyle=line;ctx.fillRect(0,hor-1,w,Math.max(2,Math.round(h/220)));
  return {hor,cx,cy,sunR};
}
