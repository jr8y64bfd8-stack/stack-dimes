// Steel uprights, enamel route boards and rubber grips. Static pieces go in
// the existing scenery batches. Only the handle that's in use needs to move.
import * as THREE from 'three';
import { bit } from './parts.js';
import { bridge, docks, links, height, swing, cable } from './crossings.js';

const ink=0x203143, cream=0xffefd0, amber=0xffbf37;
const paint={'Zip line':0x31d2c9,'Catapult':0xff6946,'Rope swing':amber,'Air lift':0x70bfff,'Double spring':0xfa79b2};
const bar=(k,a,b,r,c)=>k.rod(a,b,r,r,c,'shell',{sides:5});
const block=(k,x,y,z,w,h,l,c,ry=0)=>k.box(x,y,z,w,h,l,c,'shell',{b:0,ry});
const pose=d=>new THREE.Matrix4().makeRotationY(Math.atan2(d.dx,d.dz)).setPosition(...d.a);
const fixed=[0,0,0,-1];

function pier(to,d) {
  const m=pose(d), c=paint[d.kind], high=height(d);
  to.big.with(m,fixed,k=>{
    for(const side of [-1,1]) {
      const x=side*1.45;
      block(k,x,high/2,0,.25,high,.25,c);
      block(k,x,high,0,.32,.26,.32,ink);
    }
    if(high>5) block(k,0,high,0,3,.18,.2,c);
  });
  to.mid.with(m,fixed,k=>{
    block(k,0,.025,0,2.8,.05,2.6,ink);
    for(const side of [-1,1]) {
      const x=side*1.45;
      block(k,x,.23,0,.44,.46,.5,ink);
      block(k,x,.5,0,.36,.1,.4,cream);
      block(k,side*1.22,.065,0,.15,.04,2.55,c);
      for(const z of [-.8,0,.8]) block(k,side*.45,.064,z,1.1,.036,.21,z?c:cream,side*.51);
      if(d.kind==='Catapult') {
        bar(k,[x,high,0],[side*.99,.18,-1],.077,amber);
        bar(k,[x,high,-.24],[x,high,.24],.24,ink);
        bar(k,[x,high,-.28],[x,high,-.24],.15,cream);
      } else if(d.kind==='Double spring') {
        const coil=Array.from({length:17},(_,j)=>[x+.22*Math.cos(j*1.4),.58+.055*j,.22*Math.sin(j*1.4)]);
        k.pipe(coil,.051,cream,'shell',20,4);
      } else if(d.kind==='Air lift') {
        for(let j=0;j<3;j++) block(k,x,.76+j*.41,0,.3,.14,.31,cream);
      }
    }
    // Flag to the side. A vertical launch must clear the sign.
    const h=Math.min(high,2.3);
    block(k,2.65,h,0,2.36,.54,.12,ink);
    block(k,2.65,h+.29,0,2.36,.06,.14,c);
    const front=m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI));
    to.mid.card('via'+d.to,front,2,.44,fixed,{x:-2.73,y:h,z:.066,bright:.52});
  });
  if(d.kind==='Air lift') to.small.with(m,fixed,k=>{
    for(let i=0;i<10;i++) block(k,0,.054,-1.12+i*.25,2.25,.006,.09,0x536984);
  });
}

function span(to,d) {
  const rise=d.b[1]-d.a[1];
  to.big.with(pose(d),fixed,k=>{
    if(d.kind==='Zip line') {
      const point=u=>[0,rise*u+cable(u),d.span*u];
      for(let i=0;i<8;i++) bar(k,point(i/8),point((i+1)/8),.062,cream);
    } else if(d.kind==='Rope swing') {
      const {pivot,top}=swing(d,0);
      for(const side of [-1,1]) {
        const apex=[side*1.45,top,pivot];
        bar(k,[side*1.45,7,0],apex,.105,ink);
        bar(k,[side*1.45,7+rise,d.span],apex,.105,ink);
        // A parked rope runs down outside the lane on each bank.
        bar(k,[side*1.35,top,pivot],[side*1.35,1.9+(side<0?0:rise),side<0?0:d.span],.055,amber);
      }
      block(k,0,top,pivot,3.5,.48,.55,amber);
    }
  });
}

function footbridge(to) {
  to.big.with(null,fixed,k=>{
    for(const [i,{x,y,z}] of bridge.entries()) {
      block(k,x,y-.14,z,.74,.28,3.1,i%2?0xb77950:0xd79659);
      for(const side of [-1,1]) {
        const edge=z+side*1.5;
        if(i===0||i===39) block(k,x,y+2.8,edge,.33,5.6,.33,amber);
        if(i%3===0) {
          const t=i/39, high=y+5.5-13*t*(1-t);
          bar(k,[x,y,edge],[x,high,edge],.048,cream);
          if(i) {
            const prev=bridge[i-3], u=(i-3)/39;
            bar(k,[prev.x,prev.y+5.5-13*u*(1-u),edge],[x,high,edge],.09,ink);
            bar(k,[prev.x,prev.y+1,edge],[x,y+1,edge],.077,amber);
          }
        }
      }
    }
  });
}

export function crossings(to) {
  footbridge(to);
  for(const d of docks) pier(to,d);
  for(const d of links) span(to,d);
}

export function rider(g) {
  const handle=bit(g,[[0,0,0,1.24,.069,.069,amber],[-.41,0,0,.32,.097,.097,ink],[.41,0,0,.32,.097,.097,ink],
    [0,.07,0,.18,.21,.14,ink],[0,.2,0,.12,.08,.12,cream]]);
  const rope=bit(g,[[0,.5,0,.047,1,.047,amber]]);
  // The nearest blower draws a few scraps of ticket paper up through the air.
  const scraps=Array.from({length:9},(_,i)=>bit(g,[[0,0,0,.13,.014,.24,i%3?cream:amber]]));
  const up=new THREE.Vector3(0,1,0), delta=new THREE.Vector3();
  return s=>{
    const r=s.crossing, d=r?.d;
    const fan=d?.kind==='Air lift'?d:s.out?.dock;
    for(const [i,scrap] of scraps.entries()) {
      scrap.visible=fan?.kind==='Air lift';
      if(!scrap.visible) continue;
      const t=(s.time*.61+i/9)%1, a=2.4*i+t*3;
      scrap.position.set(fan.a[0]+Math.sin(a),fan.a[1]+.12+4*t,fan.a[2]+Math.cos(a));
      scrap.rotation.set(6*t,a,3*t);
      scrap.scale.setScalar(Math.sin(t*Math.PI));
    }
    handle.visible=rope.visible=d?.kind==='Rope swing'||d?.kind==='Zip line';
    if(!handle.visible) return;
    const [x,y,z]=s.p.e;
    handle.position.set(x+d.dx*.8,y+.22,z+d.dz*.8);
    handle.rotation.y=Math.atan2(d.dx,d.dz);
    rope.position.copy(handle.position);
    if(d.kind==='Rope swing') {
      const {pivot,top}=swing(d,0);
      delta.set(d.a[0]+d.dx*pivot,d.a[1]+top,d.a[2]+d.dz*pivot);
    } else {
      const u=Math.min(1,r.u+.8/d.span);
      delta.set(d.a[0]+d.dx*d.span*u,d.a[1]+(d.b[1]-d.a[1])*u+cable(u),d.a[2]+d.dz*d.span*u);
    }
    delta.sub(rope.position);
    rope.scale.y=delta.length();
    rope.quaternion.setFromUnitVectors(up,delta.normalize());
  };
}
