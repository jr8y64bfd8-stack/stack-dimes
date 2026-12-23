// The share card: a 1080 x 1350 picture of your result over the sunset grid,
// made on the device so it can go out with the share sheet. Nothing is uploaded.
import {drawHorizon,themeOf} from './themes.js';

const MARK={P:'#ffd267',G:'#4be3a3',O:'#ffb03b',W:'#ff5a7a',X:'#ff2f4f'};

function chrome(ctx,text,x,y,size,th){
  ctx.font=size+'px Arcade,monospace';ctx.textAlign='center';ctx.textBaseline='alphabetic';
  const g=ctx.createLinearGradient(0,y-size*.9,0,y+size*.1);
  g.addColorStop(0,'#ffffff');g.addColorStop(.45,'#c9d6ff');g.addColorStop(.5,'#3a2a78');g.addColorStop(.53,th.sun[2]);g.addColorStop(.8,'#ffffff');g.addColorStop(1,th.alt);
  ctx.save();ctx.shadowColor=th.glow;ctx.shadowBlur=size*.35;
  ctx.lineJoin='round';ctx.lineWidth=size*.12;ctx.strokeStyle=th.glow;ctx.strokeText(text,x,y);
  ctx.restore();
  ctx.lineWidth=size*.05;ctx.strokeStyle='#1a0830';ctx.strokeText(text,x,y);
  ctx.fillStyle=g;ctx.fillText(text,x,y);
}
function label(ctx,text,x,y,size,color,align='center'){
  ctx.font='700 '+size+'px ui-monospace,Menlo,Consolas,monospace';ctx.textAlign=align;ctx.textBaseline='alphabetic';
  ctx.fillStyle=color;ctx.fillText(text,x,y);
}

// result: {mode, title, score, unit, lines:[...], history, footer}
export async function renderCard(result,theme){
  try{await document.fonts?.load('100px Arcade');}catch{}
  const w=1080,h=1350,c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d'),th=themeOf(theme);
  drawHorizon(ctx,w,h,theme,.8,{horizon:.56,sun:1.25});
  // Darken behind the type so it reads on any theme.
  const veil=ctx.createLinearGradient(0,0,0,h);veil.addColorStop(0,'#05010dcc');veil.addColorStop(.42,'#05010d33');veil.addColorStop(.62,'#05010d00');veil.addColorStop(1,'#05010dee');
  ctx.fillStyle=veil;ctx.fillRect(0,0,w,h);
  chrome(ctx,'WILL IT',w/2,150,86,th);
  chrome(ctx,'CLEAR?',w/2,280,150,th);
  label(ctx,result.title.toUpperCase(),w/2,370,40,th.alt);
  // The score, big and glowing.
  ctx.save();ctx.font='190px Arcade,monospace';ctx.textAlign='center';ctx.shadowColor=th.accent;ctx.shadowBlur=60;
  ctx.fillStyle='#fff6d8';ctx.fillText(result.score,w/2,600);ctx.restore();
  label(ctx,result.unit,w/2,660,44,th.accent);
  // The run, one square per bridge.
  const marks=[...(result.history||'')].slice(-30),per=10,size=64,gap=14;
  const rows=Math.ceil(marks.length/per);
  marks.forEach((m,i)=>{
    const row=Math.floor(i/per),col=i%per,count=Math.min(per,marks.length-row*per);
    const x=w/2-(count*(size+gap)-gap)/2+col*(size+gap),y=760+row*(size+gap);
    ctx.save();ctx.shadowColor=MARK[m]||'#888';ctx.shadowBlur=18;ctx.fillStyle=MARK[m]||'#888';
    ctx.beginPath();ctx.roundRect?ctx.roundRect(x,y,size,size,12):ctx.rect(x,y,size,size);ctx.fill();ctx.restore();
  });
  let y=760+Math.max(1,rows)*(size+gap)+70;
  for(const text of result.lines||[]){label(ctx,text,w/2,y,40,'#f4e9ff');y+=58;}
  label(ctx,result.footer||'Can you beat it?',w/2,h-110,46,'#ffffff');
  label(ctx,'FW CREATES',w/2,h-50,30,th.edge);
  return new Promise(res=>c.toBlob(blob=>res(blob),'image/png'));
}
