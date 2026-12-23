// The title screen: a sunset over a neon grid, a truck that clears the bridge, and PRESS START.
// It shows once per visit. Starting plays a warp into the game.
import {drawHorizon,themeOf} from './themes.js';

// The art is drawn small and scaled up with crisp, square pixels: about 200 across on a phone,
// about 180 tall on a wide screen.
const BASE_W=200,BASE_H=180;
const TRUCK=[ // 22 x 9 side view, cab on the right
  '..bbbbbbbbbbbbb.......','..bwwwwwwwwwwwb.......','..bwwwwwwwwwwwbccc....','..bwwwwwwwwwwwbcggc...',
  '..bwwwwwwwwwwwbcggcc..','..bwwwwwwwwwwwbccccccl','.bbbbbbbbbbbbbbbbbbbbb','...tt.........tt..tt..','...tt.........tt..tt..'];
const INK={b:'#160b2a',w:'#f5e6ff',c:'#ff4fd8',g:'#9ff3ff',l:'#fff6b0',t:'#0a0414'};

export function createTitle({dialog,canvas,theme,reduced,onStart,onClose}){
  const ctx=canvas.getContext('2d');
  let raf=0,start=0,W=BASE_W,H=BASE_H,warpAt=0,leaving=false,palette=theme();
  function size(){
    const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;
    const s=Math.max(1,Math.min(r.width/BASE_W,r.height/BASE_H));
    W=Math.round(r.width/s);H=Math.round(r.height/s);
    if(canvas.width!==W)canvas.width=W;
    if(canvas.height!==H)canvas.height=H;
  }
  // The truck and the palms never change, so they are drawn once and stamped each frame.
  const truck=document.createElement('canvas');truck.width=44;truck.height=18;
  {const t=truck.getContext('2d');TRUCK.forEach((row,j)=>[...row].forEach((k,i)=>{if(INK[k]){t.fillStyle=INK[k];t.fillRect(i*2,j*2,2,2);}}));}
  const palms=document.createElement('canvas');let palmsFor='';
  function palm(p,x,base,height,flip){
    p.fillStyle='#07020f';
    for(let i=0;i<height;i++)p.fillRect(Math.round(x+Math.sin(i/height*1.6)*4*flip),base-i,2,1);
    const tx=Math.round(x+Math.sin(1.6)*4*flip),ty=base-height;
    for(const [dx,dy,len] of [[-1,0,12],[1,0,12],[-1,1,9],[1,1,9],[-1,-1,7],[1,-1,7]])
      for(let i=0;i<len;i++)p.fillRect(tx+dx*i,ty+Math.round(dy*i*.5+i*i*.045),2,1);
  }
  function stampPalms(){
    if(palmsFor!==W+'x'+H){
      palmsFor=W+'x'+H;palms.width=W;palms.height=H;
      const p=palms.getContext('2d');palm(p,10,H-4,Math.round(H*.36),1);palm(p,W-12,H-4,Math.round(H*.3),-1);
    }
    ctx.drawImage(palms,0,0);
  }
  function frame(now){
    if(!start)start=now;
    const t=(now-start)/1000,warp=warpAt?Math.min(1,(now-warpAt)/650):0;
    size();
    const th=themeOf(palette);
    const {hor}=drawHorizon(ctx,W,H,palette,t,{speed:.55+warp*6,horizon:.6});
    // A bridge on the horizon road and a truck that just clears it, over and over.
    const roadY=hor+Math.round((H-hor)*.2),bridgeX=Math.round(W*.62),span=52,beam=roadY-16;
    ctx.fillStyle='#120724';ctx.fillRect(0,roadY+8,W,3);
    ctx.fillStyle=th.glow;ctx.globalAlpha=.7;ctx.fillRect(0,roadY+8,W,1);ctx.globalAlpha=1;
    ctx.fillStyle='#22123d';ctx.fillRect(bridgeX,beam,span,5);ctx.fillRect(bridgeX+4,beam+5,5,23);ctx.fillRect(bridgeX+span-9,beam+5,5,23);
    for(let i=0;i<span;i+=4){ctx.fillStyle=i%8?'#ffd267':'#160b2a';ctx.fillRect(bridgeX+i,beam+3,2,2);}
    ctx.fillStyle=th.edge;ctx.fillRect(bridgeX,beam,span,1);
    // The truck is drawn at double size: 44 x 18, its roof two pixels under the beam.
    const lap=6,u=((t%lap)/lap),tx=Math.round(-50+u*(W+100));
    ctx.drawImage(truck,tx,roadY-10);
    // A gold glint the moment the roof slides under the beam.
    if(tx+30>bridgeX&&tx+4<bridgeX+span){ctx.fillStyle='#fff3b0';ctx.fillRect(Math.min(bridgeX+span-3,Math.max(bridgeX,tx+26)),beam+5,3,1);}
    stampPalms();
    // Warp: stars stretch, then everything washes out to white.
    if(warp>0){
      ctx.globalAlpha=warp*.9;ctx.fillStyle='#ffffff';
      for(let i=0;i<40;i++){const a=i*2.4,len=warp*60,x=W/2+Math.cos(a)*(10+i*2)*warp*3,y=hor*.6+Math.sin(a)*(8+i)*warp*2;
        ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(len*Math.abs(Math.cos(a))*.3)),1);}
      ctx.globalAlpha=Math.max(0,warp*1.4-.4);ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;
    }
    if(warpAt&&warp>=1){finish();return;}
    raf=requestAnimationFrame(frame);
  }
  function finish(){
    cancelAnimationFrame(raf);raf=0;
    dialog.classList.remove('warping');
    if(dialog.open)dialog.close();
  }
  function go(choice){
    if(leaving||!dialog.open)return;
    leaving=true;
    onStart(choice);
    if(reduced()){finish();return;}
    dialog.classList.add('warping');warpAt=performance.now();
    if(!raf)raf=requestAnimationFrame(frame);
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();go('play');});
  // However it closes (PRESS START, or a challenge link closing every dialog), the animation stops.
  dialog.addEventListener('close',()=>{
    cancelAnimationFrame(raf);raf=0;warpAt=0;dialog.classList.remove('warping');
    const started=leaving;leaving=false;
    if(!started)onClose?.();
  });
  return {
    open(){
      palette=theme();warpAt=0;leaving=false;start=0;
      if(!dialog.open)dialog.showModal();
      // Reduced motion: one still frame, with the truck under the bridge.
      if(reduced()){const now=performance.now();start=now-3300;frame(now);cancelAnimationFrame(raf);raf=0;return;}
      cancelAnimationFrame(raf);raf=requestAnimationFrame(frame);
    },
    start:go,
    // Redraw in a new theme while open (the Garage can change it).
    retheme(){palette=theme();},
    get isOpen(){return dialog.open;}
  };
}
