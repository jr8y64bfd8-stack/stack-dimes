// Cartoon goo that smacks into the "camera glass", then runs down in drips.
// Drawn on its own smooth canvas over the scene; it never touches gameplay.
const GOO={impact:.11,overshoot:1.14,holdBeforeRun:.18,life:2.9,fade:.7,maxSplats:10};

function blobPath(ctx,cx,cy,R,lobes,scale){
  ctx.beginPath();
  for(let i=0;i<=48;i++){
    const a=i/48*Math.PI*2;let k=1;
    for(const [n,amp,ph] of lobes)k+=amp*Math.sin(n*a+ph);
    const r=R*k*scale;
    i?ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r):ctx.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);
  }
  ctx.closePath();
}

export function createGoo(host){
  const canvas=document.createElement('canvas');canvas.className='goo-layer';canvas.setAttribute('aria-hidden','true');
  const ctx=canvas.getContext('2d');let splats=[],raf=0,w=0,h=0,dpr=1;
  function fit(){
    const r=host.getBoundingClientRect();dpr=Math.min(2,window.devicePixelRatio||1);
    if(Math.round(r.width*dpr)!==canvas.width||Math.round(r.height*dpr)!==canvas.height){canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);}
    w=r.width;h=r.height;
  }
  function drawSplat(s,now){
    const t=(now-s.born)/1000;if(t<0)return true;
    const life=t<GOO.life?1:Math.max(0,1-(t-GOO.life)/GOO.fade);if(life<=0)return false;
    const u=Math.min(1,t/GOO.impact),scale=u<1?u*GOO.overshoot:1+(GOO.overshoot-1)*Math.max(0,1-(t-GOO.impact)/.08);
    const [main,dark,shine]=s.pal;
    ctx.globalAlpha=life*.96;
    // Drips: each runs down with stick-slip speed, leaving a tapering streak and a fat bead at the front.
    for(const d of s.drips){
      const run=Math.max(0,t-GOO.holdBeforeRun-d.delay);
      d.y=d.y0+Math.min(d.max,run*run*d.accel*40+run*d.speed*(.6+.4*Math.sin(run*d.wobble)));
      const len=d.y-d.y0;if(len<=.5)continue;
      ctx.lineCap='round';
      ctx.strokeStyle=dark;ctx.lineWidth=d.width+1.4;ctx.beginPath();ctx.moveTo(d.x,d.y0);ctx.lineTo(d.x+Math.sin(len*.05)*1.2,d.y);ctx.stroke();
      ctx.strokeStyle=main;ctx.lineWidth=d.width;ctx.beginPath();ctx.moveTo(d.x,d.y0);ctx.lineTo(d.x+Math.sin(len*.05)*1.2,d.y);ctx.stroke();
      ctx.fillStyle=dark;ctx.beginPath();ctx.ellipse(d.x+Math.sin(len*.05)*1.2,d.y+d.bead*.35,d.bead+.7,d.bead*1.25+.7,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=main;ctx.beginPath();ctx.ellipse(d.x+Math.sin(len*.05)*1.2,d.y+d.bead*.35,d.bead,d.bead*1.25,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=shine;ctx.globalAlpha=life*.7;ctx.beginPath();ctx.ellipse(d.x-d.bead*.35,d.y,d.bead*.28,d.bead*.45,0,0,Math.PI*2);ctx.fill();
      ctx.fillRect(d.x-d.width*.25,d.y0+2,Math.max(.6,d.width*.18),Math.max(0,len-d.bead-3));
      ctx.globalAlpha=life*.96;
    }
    // Satellite droplets flung out on impact.
    for(const p of s.bits){
      const k=Math.min(1,t/.12),x=s.x+p.dx*k,y=s.y+p.dy*k;
      ctx.fillStyle=dark;ctx.beginPath();ctx.arc(x,y,p.r+.6,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=main;ctx.beginPath();ctx.arc(x,y,p.r,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=shine;ctx.beginPath();ctx.arc(x-p.r*.35,y-p.r*.35,p.r*.3,0,Math.PI*2);ctx.fill();
    }
    // The main splat: soft shadow on the glass, dark rim, wet body, glossy highlight.
    ctx.save();ctx.shadowColor='rgba(0,0,0,.28)';ctx.shadowBlur=4;ctx.shadowOffsetY=1.5;
    blobPath(ctx,s.x,s.y,s.R+1.2,s.lobes,scale);ctx.fillStyle=dark;ctx.fill();ctx.restore();
    blobPath(ctx,s.x,s.y,s.R,s.lobes,scale);
    const g=ctx.createRadialGradient(s.x-s.R*.3,s.y-s.R*.35,s.R*.1,s.x,s.y,s.R*1.2);
    g.addColorStop(0,shine);g.addColorStop(.28,main);g.addColorStop(1,dark);ctx.fillStyle=g;ctx.fill();
    ctx.globalAlpha=life*.85;ctx.fillStyle='#ffffff';
    ctx.beginPath();ctx.ellipse(s.x-s.R*.38*scale,s.y-s.R*.42*scale,s.R*.22*scale,s.R*.12*scale,-.6,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(s.x+s.R*.12*scale,s.y-s.R*.55*scale,s.R*.06*scale,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=1;
    return true;
  }
  function frame(now){
    fit();ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    splats=splats.filter(s=>drawSplat(s,now));
    raf=splats.length?requestAnimationFrame(frame):0;
    if(!raf)ctx.clearRect(0,0,w,h);
  }
  return {
    canvas,
    // pal: [main, dark rim, highlight]. Splats land near the edges so the middle stays readable.
    splash(pal,count=4){
      if(!canvas.isConnected)host.prepend(canvas);
      fit();const now=performance.now(),scale=Math.min(1,Math.max(.55,w/520));
      for(let i=0;i<count;i++){
        const R=(9+Math.random()*13)*scale,leftSide=i%2===0;
        const x=leftSide?w*(.04+Math.random()*.22):w*(.74+Math.random()*.22),y=h*(.08+Math.random()*.5);
        const lobes=[[3,.08+Math.random()*.06,Math.random()*6],[5,.06+Math.random()*.05,Math.random()*6],[7,.04,Math.random()*6],[11,.025,Math.random()*6]];
        const bits=[...Array(4+Math.floor(Math.random()*5))].map(()=>{const a=Math.random()*Math.PI*2,dist=R*(1.3+Math.random()*1.4);return {dx:Math.cos(a)*dist,dy:Math.sin(a)*dist,r:.8+Math.random()*R*.13};});
        const drips=[...Array(1+Math.floor(Math.random()*3))].map(()=>{const off=(Math.random()-.5)*R*1.3;
          return {x:x+off,y0:y+Math.sqrt(Math.max(0,R*R-off*off))*.75,y:0,width:(1.6+Math.random()*2.4)*scale,bead:(2+Math.random()*2.2)*scale,
            speed:18+Math.random()*30,accel:.6+Math.random()*1.4,wobble:4+Math.random()*6,delay:Math.random()*.4,max:h*(.25+Math.random()*.55)};});
        splats.push({x,y,R,lobes,bits,drips,pal,born:now+i*55});
      }
      if(splats.length>GOO.maxSplats)splats=splats.slice(-GOO.maxSplats);
      if(!raf)raf=requestAnimationFrame(frame);
    },
    clear(){splats=[];cancelAnimationFrame(raf);raf=0;ctx.clearRect(0,0,canvas.width,canvas.height);}
  };
}
