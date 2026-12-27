import {open,done} from './shots.mjs';
import assert from 'node:assert/strict';
const {b,p,errs}=await open(396,755,{seed:7});
p.setDefaultTimeout(120000);
try{
 await p.tap('#play');
 await p.evaluate(()=>{const t=__roomTest;t.load('out');t.go();document.querySelector('#title').style.display='none'});
 for(const [name,pos,yaw,pitch] of [['start',[0,1.6,32],0,-.25],['desk',[26,1.6,36.5],-Math.PI/2,-.1],['bay',[33,1.6,36.5],-Math.PI/2,.12]]){
  for(const [width,height] of [[396,755],[755,396]]){
   await p.setViewportSize({width,height});
   const info=await p.evaluate(([pos,yaw,pitch])=>{const t=__roomTest;Object.assign(t.s.p,{e:pos,yaw,pitch});t.tick(1/60);t.draw();return t.info()},[pos,yaw,pitch]);
   await p.screenshot({path:'shots/'+name+width+'.jpg'});
   console.log(name,width,info);
  }
 }
 assert.deepEqual(errs,[]);
}finally{await b.close();done()}
