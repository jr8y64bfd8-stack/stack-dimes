import assert from 'node:assert/strict';
import {open,done} from './shots.mjs';
const {b,p,errs}=await open(932,430,{seed:7});
p.setDefaultTimeout(+(process.env.WAIT || 150000));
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
  // The marker used to sit under Pink when the route went offscreen.
  const clear=async()=>assert.deepEqual(await p.evaluate(()=>{
    const r=document.querySelector('#way').getBoundingClientRect();
    return [...document.querySelectorAll('#stick,.pad button,#tally,#callBtn,#cross u')].filter(e=>{
      const b=e.getBoundingClientRect();
      return b.width && r.left<b.right && r.right>b.left && r.top<b.bottom && r.bottom>b.top;
    }).map(e=>e.id||'sights');
  }),[]);
  await clear();
  for (const left of [true,false]) {
    await p.tap('#menuBtn');
    await p.selectOption('#route',left?'Court':'Track 2');
    for(const id of ['setBtn','left','setBack','resume']) await p.tap('#'+id);
    await draw();
    assert.equal(await p.evaluate(()=>document.body.classList.contains('left')),left);
    await clear();
    await p.screenshot({path:'shots/'+(left?'arrowLeft':'arrowRight')+'.jpg'});
  }
  await p.tap('#menuBtn');
  await p.selectOption('#route','Bloom Depot');
  await p.tap('#resume');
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
