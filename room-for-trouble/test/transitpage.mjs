import assert from 'node:assert/strict';
import {open,done} from './shots.mjs';
const {b,p,errs}=await open(932,430,{seed:7});
p.setDefaultTimeout(180000);
try {
  const tap=id=>p.tap('#'+id);
  const snap=name=>p.screenshot({path:'shots/'+name+'.jpg',quality:96});
  const draw=()=>p.evaluate(()=>{
    const t=__roomTest;
    for(let i=0;i<48;i++) t.tick(1/60);
    t.draw();
    return [t.s.out.zone,t.s.p.ground];
  });
  await tap('roamBtn2');
  await p.waitForFunction(()=>!!__roomTest.s.out);
  await draw();
  await tap('menuBtn');
  await snap('fastMenu');
  await tap('transitBtn');
  assert.equal(await p.locator('#lines button').count(),20);
  await snap('rail');
  await p.setViewportSize({width:430,height:932});
  await snap('railTall');
  await tap('railBack');
  await tap('transitBtn');
  await p.tap('[data-stop="Goat Rock"]');
  assert.deepEqual(await draw(),['Goat Rock',true]);
  await snap('goatStation');
  await p.setViewportSize({width:932,height:430});
  await tap('menuBtn');
  await tap('transitBtn');
  await p.tap('[data-stop="Deep End"]');
  assert.deepEqual(await draw(),['The Deep End',true]);
  await snap('deepStation');
  assert.deepEqual(errs,[]);
  console.log('20 stops, back, portrait to Goat Rock and landscape to the Deep End passed');
} finally { await b.close(); done(); }
