// Camera splashes use the same chunky pixel scale as the road. Seeded offsets
// keep a replay consistent. The middle of the frame stays clear for scoring.
import {random} from './engine.js';

export function splashStyle(data,blood){
  const cargo={
    4:['#a5653e','#502636','#ecaf62'],
    5:['#ff96be','#ab426a','#ffedf1'],
    6:['#48aeed','#354c93','#cbfcff'],
    8:['#adaeb2','#575269','#eeece0'],
    9:['#865138','#493140','#e4a267']
  };
  const material=!data.surprise&&cargo[data.vehicle];
  if(material)return material;
  if(!blood||(!data.surprise&&data.inches>-2))return null;
  return ['#de2342','#720f30','#ff7067'];
}

export function createGoo(host){
  const canvas=document.createElement('canvas');
  canvas.className='goo-layer';canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');
  let frame=0;
  function clear(){
    cancelAnimationFrame(frame);
    canvas.remove();
  }
  function splash(data,blood){
    clear();
    const palette=splashStyle(data,blood);
    if(!palette||!host.clientWidth)return;
    const [main,shade,light]=palette,rng=random(data.seed^0xa8de);
    const w=canvas.width=320,h=canvas.height=Math.round(320*host.clientHeight/host.clientWidth);
    host.prepend(canvas);
    const start=performance.now();
    const drops=Array.from({length:data.surprise||data.inches<=-4?3:2},(_,i)=>{
      const left=(i%2===0)===(data.surprise==='pterodactyl');
      return {x:left?14+rng()*22:w-14-rng()*22,y:h*(.31+i*.11+rng()*.06),
        size:(i?4:7)+rng()*2,run:h*(.1+rng()*.16),delay:i*.06,
        bits:Array.from({length:9},()=>({x:(rng()-.5)*35,y:(rng()-.54)*34,r:rng()*1.6+.6}))};
    });
    const rect=(x,y,width,height,color)=>{
      ctx.fillStyle=color;
      ctx.fillRect(Math.round(x),Math.round(y),Math.round(width),Math.round(height));
    };
    function bead(x,y,r){
      rect(x-r,y-r*.55,2*r,1.35*r,shade);
      rect(x-.6*r,y-r,1.2*r,2*r,shade);
      rect(x-r+1,y-.6*r,2*r-1,r,main);
      rect(x-.6*r,y-r+1,1.15*r,1.55*r,main);
      rect(x-r*.45,y-r*.65,Math.max(1,r*.6),1,light);
    }
    function draw(now){
      const age=(now-start)/1000;
      if(age>=1.65){clear();return;}
      ctx.clearRect(0,0,w,h);
      ctx.globalAlpha=Math.min(1,(1.65-age)/.5);
      for(const {x,y,size,run,delay,bits} of drops){
        const t=age-delay;if(t<=0)continue;
        const spread=1-(1-Math.min(1,t/.14))**3;
        const radius=size*spread;
        if(radius<1)continue;
        for(const bit of bits){
          const bx=x+bit.x*spread,by=y+bit.y*spread+Math.min(5,t*t*3);
          rect(bx,by,bit.r,bit.r+1,shade);rect(bx,by,bit.r,bit.r,main);
        }
        const length=run*Math.min(1,Math.max(0,t-.18))**1.6;
        if(length>1){
          rect(x-2,y,4,length,shade);rect(x-1,y,2,length,main);
          bead(x,y+length,2.5);
        }
        bead(x,y,radius);
        bead(x+radius*.8,y-radius*.42,radius*.48);
        bead(x-radius*.64,y+radius*.42,radius*.53);
      }
      frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
  }
  return {canvas,splash,clear};
}
