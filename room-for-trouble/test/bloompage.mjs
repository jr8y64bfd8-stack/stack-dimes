import assert from 'node:assert/strict';
import {open,done} from './shots.mjs';
const {b,p,errs}=await open(932,430,{seed:7});
p.setDefaultTimeout(150000);
try {
  await p.tap('#roamBtn2');
  await p.waitForFunction(()=>!!__roomTest.s.out);
  const draw = () => p.evaluate(() => {
    const t = __roomTest;
    for(let i=0;i<30;i++) t.tick(1/60);
    t.draw();
  });
  await draw();
  await p.tap('#menuBtn');
  await p.selectOption('#route','Bloom Depot');
  await p.screenshot({path:'shots/routes.jpg'});
  await p.tap('#resume');
  await draw();
  await p.screenshot({path:'shots/arrow.jpg'});
  assert.match(await p.innerText('#way'), /Bloom Depot/);
  assert((await p.locator('#way').boundingBox()).x > 466, 'guide should point right from the train');
  for (const [name,x,z,yaw] of [['garden',28,46,Math.PI],['clock',24,54,Math.PI],['target',36,49,Math.PI]]) {
    await p.evaluate(([x,z,yaw])=>{
      const t=__roomTest;
      Object.assign(t.s.p,{e:[x,1.6,z],v:[0,0,0],yaw,pitch:-.12});
    },[x,z,yaw]);
    await draw();
    await p.screenshot({path:'shots/'+name+'.jpg'});
  }
  await p.setViewportSize({width:430,height:932});
  await p.tap('#menuBtn');
  await p.screenshot({path:'shots/routesTall.jpg'});
  await p.selectOption('#route','');
  await p.tap('#resume');
  await draw();
  assert(await p.isHidden('#way'));
  assert.deepEqual(errs,[]);
  console.log('Directions on, garden, portrait menu and directions off passed');
} finally {await b.close();done()}
