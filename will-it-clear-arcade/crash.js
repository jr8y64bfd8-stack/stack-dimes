const ink = '#363143';
const cream = '#fff0cb';
import {flyingLoo} from './engine.js';
import {explosion, drawPterodactyl, BITE_TIME, splat, puddle} from './surprises.js';
export const CRASH_SECONDS = 2.35;
export const gags = [
  {title:'Special delivery!', description:'Rubber ducks burst out of the box truck and bounce across the road.'},
  {title:'Camp is canceled!', description:'The camper scatters a flock of pink lawn flamingos.'},
  {title:'Timberrr!', description:'A pile of logs rolls away down the road.'},
  {title:'That’s my stop!', description:'The passengers cartwheel out of the bus and fall offscreen.'},
  {title:'Well, that stinks!', description:'The Number Two semi blows its hatch and sprays cartoon poop all over the road.'},
  {title:'Brain freeze!', description:'Scoops and cones splatter across the road in every flavor.'},
  {title:'Three-alarm fail!', description:'The fire truck hoses down the whole road while the crew bails out.'},
  {title:'Taking out the trash!', description:'Trash bags, fish bones and banana peels rain down, and the flies move in.'},
  {title:'Set in stone!', description:'The mixer burps wet cement all over the road.'},
  {title:'Monster mash!', description:'The monster truck bounces off the beam, spraying mud and hubcaps everywhere.'},
  {title:'Mind the gap!', description:'The top-deck tourists go flying, cameras and all.'}
];
// Big hits on these peel the roof back like a sardine can.
export const canGags = {
  0:{title:'Sardine can!', description:'The beam peels the roof off the box truck like a sardine can, and the rubber ducks peek out.'},
  3:{title:'Packed like sardines!', description:'The beam peels the bus roof back like a sardine can. The passengers look up, horrified.'},
  10:{title:'Open-top tour!', description:'The beam peels the top deck off the double-decker. Free open-top tour!'}
};
function person(d,shirt,skin){
  const {r}=d;
  r(-4,-9,7,7,ink);r(-3,-8,6,5,skin);r(1,-7,1,1,ink);r(-4,-10,6,2,'#635363');
  r(-3,-2,7,7,ink);r(-2,-2,5,5,shirt);r(-6,-3,3,2,shirt);r(-7,-5,2,3,skin);
  r(3,-3,3,2,shirt);r(5,-6,2,3,skin);
  r(-3,4,3,4,'#414f67');r(-5,7,4,2,ink);r(2,4,3,4,'#414f67');r(3,7,4,2,ink);
}
function riders(ctx,d,x,base,W,H,t,many,hungry){
  const skins=['#ffcc98','#b88061','#e8ad80'],shirts=['#f4af45','#68b7b2','#d98eac'];
  const count=many?3:1;
  for(let i=0;i<count;i++){
    const time=t-.06-i*.13;
    if(time<0)continue;
    const startX=x+103-i*20,startY=base-30;
    const u=Math.min(1,time/1.92);
    const bitten=hungry&&i===0&&t>=BITE_TIME;
    if(bitten)continue;
    const chute=i===0&&u>.34;
    const dest=i===0?-34:(i===1?W*.87:W*.25);
    const px=startX+(dest-startX)*u;
    // A broad arc leaves room for the canopy to deploy, then the riders drop past the frame.
    const py=startY+(H+34-startY)*u-4*u*(1-u)*(many?100-i*9:106);
    ctx.save();ctx.translate(Math.round(px),Math.round(py));
    ctx.rotate(chute?Math.sin(u*18)*.14:u*(i%2?-1:1)*Math.PI*2.7);
    if(chute){
      const s=Math.min(1,(u-.34)/.10),wide=16*s;
      d.p([[-wide,-22],[-2,-4],[-wide+2,-22]],ink);d.p([[wide,-22],[2,-4],[wide-2,-22]],ink);
      d.p([[-wide-1,-21],[-wide*.8,-27],[-wide*.35,-31],[wide*.35,-31],[wide*.8,-27],[wide+1,-21],[wide*.48,-23],[0,-21],[-wide*.48,-23]],ink);
      d.p([[-wide,-23],[-wide*.64,-28],[-wide*.3,-30],[wide*.3,-30],[wide*.64,-28],[wide,-23],[wide*.48,-25],[0,-23],[-wide*.48,-25]],'#ea7855');
      d.p([[-wide*.35,-24],[-wide*.14,-30],[wide*.14,-30],[wide*.35,-24],[0,-23]],cream);
    }
    person(d,shirts[i],skins[i]);
    ctx.restore();
  }
}
function duck(d){
  d.r(-6,-3,9,5,'#a26b3e');d.r(-5,-4,7,5,'#f8be40');d.r(-6,-5,2,3,'#ffda63');
  d.r(0,-8,5,6,'#ffda63');d.r(3,-7,1,1,ink);d.r(4,-5,4,2,'#e68941');d.r(-3,-3,4,2,'#e9a339');
}
function flamingo(d){
  d.r(-1,-3,1,6,ink);d.r(2,-3,1,5,ink);d.r(-6,-8,9,4,'#d96688');d.r(-4,-9,6,3,'#f69eb0');
  d.r(1,-14,2,7,'#f495aa');d.r(2,-16,5,4,'#f6a4b4');d.r(6,-14,2,3,cream);d.r(7,-13,2,2,ink);d.r(4,-15,1,1,ink);
}
function log(d){
  d.r(-9,-6,17,6,ink);d.r(-8,-5,15,4,'#bd8255');d.r(-7,-4,10,1,'#f1b978');
  d.r(5,-6,5,6,'#795146');d.r(6,-5,3,4,'#edb976');d.r(7,-4,1,2,'#a06b58');
}
function cone(d){
  d.p([[-4,-2],[4,-2],[0,7]],'#e0a65d');d.r(-5,-7,10,6,['#ff9ec7','#a8e3d0','#fff3d6'][0]);d.r(-3,-8,6,2,'#ffc1dc');
}
function droplet(d){d.r(-2,-3,4,5,'#5aa9ff');d.r(-1,-4,2,1,'#9fd2ff');d.r(-1,-2,1,2,'#e6f4ff');}
function helmet(d){d.r(-5,-3,10,4,'#2f2a3a');d.r(-4,-4,8,4,'#f2c94c');d.r(-6,0,12,1,'#f2c94c');d.r(-1,-3,2,2,'#d2463c');}
function trash(d,i){
  if(i%3===0){d.r(-5,-6,10,9,'#2f2a3a');d.r(-4,-5,8,7,'#4b4a55');d.r(-1,-8,2,3,'#2f2a3a');}
  else if(i%3===1){d.r(-6,-1,12,1,'#e8e3d6');for(let k=-4;k<=4;k+=2)d.r(k,-3,1,5,'#e8e3d6');d.r(6,-3,3,5,'#e8e3d6');d.r(-8,-2,2,2,'#e8e3d6');}
  else{d.r(-4,-2,8,3,'#f2d14b');d.r(-6,-4,3,3,'#f2d14b');d.r(3,-4,3,3,'#f2d14b');d.r(-1,-3,2,1,'#9b7a2f');}
}
function hubcap(d){d.r(-5,-5,10,10,'#8c8a96');d.r(-4,-4,8,8,'#d6d4dc');d.r(-2,-2,4,4,'#9a98a6');d.r(-3,-3,2,1,'#ffffff');}
function camera(d){d.r(-5,-3,10,7,ink);d.r(-4,-2,8,5,'#59566a');d.r(-1,-1,3,3,'#9fd2ff');d.r(-4,-5,3,2,ink);d.r(2,-2,2,1,'#ffe39e');}
function ticket(d){
  d.r(-4,-4,8,5,'#e7af64');d.r(-3,-3,6,3,'#fff0bd');d.r(0,-3,1,2,'#9b785f');
}
export function poop(d,x,y,scale=1){
  const f=(a,b,w,h,c)=>d.r(x+a*scale,y+b*scale,w*scale,h*scale,c);
  f(-8,-3,16,4,'#593b38');f(-7,-5,14,4,'#805237');f(-5,-8,10,4,'#98613c');
  f(-3,-10,6,3,'#98613c');f(-1,-12,3,3,'#a66d43');f(0,-13,1,2,'#c38b54');
  f(-5,-5,4,1,'#c28b56');f(-2,-8,3,1,'#c28b56');
}
function cargo(ctx,d,vehicle,x,base,W,t,seed){
  const count=[8,5,6,8,15,14,12,12,14,12,10][vehicle],endX=x+32,originY=base-42;
  for(let i=0;i<count;i++){
    const scramble=((seed>>>((i%8)*3))+i*17)%23;
    const flight=.62+(i%4)*.095,age=t-.05-(i%6)*.065;
    if(age<0)continue;
    const u=Math.min(1,age/flight),originX=endX+(i%4)*7;
    const landing=Math.max(9,Math.min(W-9,x-57+(i+.3)*(214/count)+scramble-11));
    const gy=base+5+(i*7%13);
    const bounce=Math.max(0,Math.min(1,(age-flight)/.31));
    const px=originX+(landing-originX)*u+(i%2?1:-1)*Math.sin(bounce*Math.PI*.5)*4;
    const py=originY+(gy-originY)*u-4*u*(1-u)*(29+scramble)-Math.sin(bounce*Math.PI)*(vehicle===4?1:7);
    if(vehicle===4){
      if(u===1){const spread=6+8*bounce;d.r(px-spread,gy-1,2*spread,3,'#654334');d.r(px-spread+2,gy-2,spread+3,3,'#93613b');}
      poop(d,px,py,.48+((i*3)%7)*.09);
      if(u===1&&i%4===0){d.r(px-1,py-4,1,1,cream);d.r(px+2,py-4,1,1,cream);}
    }else if(vehicle===9&&i%2){
      // Mud flies as blobs and lands as splats (the hubcaps are drawn below).
      if(u<1){d.r(px-3,py-3,6,6,'#4e3426');d.r(px-2,py-3,4,5,'#7a5236');}
      else{const spread=5+8*bounce;d.r(px-spread,gy-1,2*spread,3,'#4e3426');d.r(px-spread+2,gy-2,2*spread-4,2,'#7a5236');}
    }else if(vehicle===5||vehicle===8){
      // Ice cream scoops and wet cement fly as blobs and land as splats.
      const flav=vehicle===5?[['#ff9ec7','#d9668f','#ffd6e8'],['#a8e3d0','#6fb59f','#e2fff6'],['#fff1cc','#d9c38f','#ffffff'],['#8a5a3c','#5e3b27','#c48a63']][i%4]:['#a3a29d','#6f6e6a','#d6d4cd'];
      if(u<1){const s=3+(i%3);d.r(px-s,py-s,s*2,s*2,flav[1]);d.r(px-s+1,py-s,s*2-2,s*2-1,flav[0]);d.r(px-s+1,py-s+1,2,1,flav[2]);if(vehicle===5&&i%3===0){d.p([[px-3,py+s-1],[px+3,py+s-1],[px,py+s+6]],'#e0a65d');}}
      else{const spread=5+9*bounce;d.r(px-spread,gy-1,2*spread,3,flav[1]);d.r(px-spread+2,gy-2,2*spread-4,3,flav[0]);d.r(px-spread+3,gy-2,3,1,flav[2]);if(vehicle===5&&i%3===0)d.p([[px-3,gy-6],[px+3,gy-6],[px,gy-12]],'#e0a65d');}
    }else{
      ctx.save();ctx.translate(Math.round(px),Math.round(py));ctx.rotate((i%2?1:-1)*Math.PI*2*u*(vehicle===6&&i%5?0:1));
      if(vehicle===6)(i%5===0?helmet:droplet)(d);else if(vehicle===7)trash(d,i);else if(vehicle===9)hubcap(d);else if(vehicle===10)(i%2?camera:ticket)(d);else [duck,flamingo,log,ticket][vehicle](d);
      ctx.restore();
    }
  }
}
export const looGag={title:'Still occupied!',description:'A portable toilet sails off the Number Two semi, opens a parachute and lands with an occupied sign.'};

function drawFlyingLoo(ctx,d,x,base,W,t){
  if(t<.08)return;
  const time=t-.08,flight=Math.min(1,time/1.68),open=Math.min(1,Math.max(0,(time-.42)/.14));
  const target=Math.max(24,x-67),px=x+35+(target-x-35)*flight;
  const roof=base-44,landing=base+5;
  const py=roof+(landing-roof)*flight-4*flight*(1-flight)*64;
  const thump=Math.sin(Math.min(1,Math.max(0,(time-1.68)/.24))*Math.PI);
  ctx.save();ctx.translate(Math.round(px),Math.round(py-4*thump));
  ctx.rotate((1-open)*time*5+open*(1-flight)*Math.sin(time*9)*.12);
  if(open&&flight<1){
    const w=19*open;
    d.p([[-w,-28],[-7,-15],[-6,-15],[-w+2,-28]],cream);
    d.p([[w,-28],[7,-15],[6,-15],[w-2,-28]],cream);
    d.p([[-w,-28],[-w*.7,-35],[-w*.25,-38],[w*.25,-38],[w*.7,-35],[w,-28],[w*.5,-30],[0,-28],[-w*.5,-30]],'#f6ad65');
    d.p([[-w*.26,-37],[w*.26,-37],[w*.42,-30],[0,-28],[-w*.42,-30]],'#fff2d5');
  }
  d.r(-10,-22,20,24,'#202236');d.r(-9,-21,18,22,'#30a3a0');d.r(-12,-24,24,4,'#cedacf');
  d.r(-6,-19,12,19,'#165967');d.r(-5,-18,10,17,'#26888c');d.r(-3,-17,6,2,'#113e4a');
  d.r(2,-12,2,2,'#ff695f');d.r(3,-8,1,4,'#f7e7ce');d.r(-12,1,24,3,'#171d2e');
  if(time>1.76){
    ctx.font='bold 7px monospace';ctx.textAlign='center';ctx.fillStyle='#242030';ctx.fillRect(-25,-39,50,12);
    ctx.fillStyle='#ffe6a6';ctx.fillText('OCCUPIED',0,-30);
    d.p([[-3,-27],[2,-27],[0,-24]],'#242030');
  }
  ctx.restore();
}
export function drawCrash(ctx,d,data,x,base,beamX,W,H,t,underside,impactX=x){
  // Keep a recognizable broken hatch and the final cargo on the road when the result is restored.
  const hitY=base-data.bodyHeight;
  if(t>.09){
    const offset=data.vehicle===4?51:Math.min(75,beamX-x-6);
    d.p([[x+offset-6,hitY+1],[x+offset+2,hitY+1],[x+offset-1,hitY+5],[x+offset+4,hitY+8],[x+offset-4,hitY+14],[x+offset,hitY+8],[x+offset-5,hitY+5]],'#51424a');
  }
  if(data.vehicle===4&&t>.16){
    // A broken outlet and a hanging stream connect the tank to the expanding spill.
    const outlet=x+9;
    d.r(outlet-4,base-32,8,4,ink);d.r(outlet-4,base-30,5,5,'#8f5c3e');
    const length=Math.min(41,(t-.16)*105);d.r(outlet-3,base-26,4,length,'#785037');d.r(outlet-3,base-26,1,length,'#b17a48');
  }
  if(data.vehicle===8&&t>.16){
    const length=Math.min(30,(t-.16)*90);d.r(x-6,base-26,5,length,'#8f8e89');d.r(x-6,base-26,2,length,'#c9c7c0');
  }
  if(data.vehicle===6&&t<1.9){
    // The hose breaks loose and whips water across the scene.
    for(let k=0;k<22;k++){const u=k/22,sway=Math.sin(t*9)*.6;const px=x+60-u*(90+40*sway),py=base-48-Math.sin(u*Math.PI)*(30+10*sway)+u*u*40;d.r(px,py,3,2,k%3?'#5aa9ff':'#cfe9ff');}
  }
  // The canopy gag saves its single burst for the bite. Other impacts
  // keep the launch point fixed even when the roof continues under the beam.
  if(data.surprise!=='pterodactyl'&&data.inches<=-2){
    const juice=data.vehicle===5?['#ff9ec7','#d9668f','#ffd6e8']:undefined;
    const cabX=impactX+103;
    splat(d,cabX,base-30,t-.06,12,34,20,1,base,juice);
    puddle(d,cabX+16,base+2,34*Math.min(1,(t-.56)/.23),juice);
  }
  cargo(ctx,d,data.vehicle,x,base,W,t,data.seed);
  if(t<CRASH_SECONDS){
    explosion(d,beamX,underside,t);riders(ctx,d,impactX,base,W,H,t,data.vehicle===3||data.vehicle===6||data.vehicle===10,data.surprise==='pterodactyl');
  }
  if(data.vehicle===7&&t>.9){
    // The flies arrive for the trash.
    for(let i=0;i<8;i++){const fx=x-40+i*26+Math.sin(t*13+i*2)*5,fy=base-6-Math.abs(Math.cos(t*17+i))*7;d.r(fx,fy,2,1,'#2b2833');d.r(fx,fy-1,1,1,'#d8e8ff');}
  }
  if(data.surprise==='pterodactyl'){
    // Match the beak to the driver's position at the bite, across different screen sizes.
    const u=(BITE_TIME-.06)/1.92, launch=impactX+103;
    const biteX=launch+(-34-launch)*u;
    const biteY=base-30+(H+34-(base-30))*u-4*u*(1-u)*(data.vehicle===3||data.vehicle===6||data.vehicle===10?100:106);
    drawPterodactyl(ctx,d,W,base,biteX,biteY,t);
  }
  if(flyingLoo(data))drawFlyingLoo(ctx,d,x,base,W,t);
  if(data.vehicle===4&&t>1.1){
    for(let i=0;i<3;i++){const sx=x+10+i*32,sy=base+2;d.r(sx,sy-5,1,3,'#a1a56d');d.r(sx+1,sy-8,1,3,'#a1a56d');d.r(sx,sy-10,1,2,'#a1a56d');}
  }
}
