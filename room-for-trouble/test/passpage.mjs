import assert from 'node:assert/strict';
import {open,done} from './shots.mjs';
import {serviceDay,ticketFor} from '../expressPass.js';
// A local midnight during shader warm-up must not switch the route under the test.
const noon=new Date(2026,11,28,12);
const day=serviceDay(noon);
const store={'rft-save':JSON.stringify({last:1,express:{runs:{[day]:[0,14,25]}}})};
const {b,p,errs}=await open(932,430,{seed:3,store});
p.setDefaultTimeout(200000);
try {
  await p.clock.setFixedTime(noon);
  const tap=id=>p.tap('#'+id);
  const shot=name=>p.screenshot({path:'shots/'+name+'.jpg',quality:95});
  const fit=async()=>{
    assert(await p.evaluate(()=>veil.scrollHeight<=innerHeight && veil.scrollWidth<=innerWidth));
  };
  // The conductor is drawn in code for the browser tab and phone home screen.
  await p.waitForFunction(()=>document.querySelector('link[rel="apple-touch-icon"]').href.startsWith('data:image/png;base64,'));
  assert.deepEqual(await p.evaluate(async()=>Promise.all(['icon','apple-touch-icon'].map(async rel=>{
    const img=new Image();
    img.src=document.querySelector('link[rel="'+rel+'"]').href;
    await img.decode();
    return [img.naturalWidth,img.naturalHeight];
  }))),[[180,180],[180,180]]);
  await tap('dailyBtn'); await tap('dailyBack');
  await fit(); await shot('depart');
  for(let i=0;i<3;i++) await tap('whistle');
  assert.equal(await p.textContent('#headsign'),'YESTERDAY');
  for(const [width,height] of [[740,320],[375,548],[430,932],[932,430]]) {
    await p.setViewportSize({width,height});
    await fit();
    if(width===430) await shot('departUp');
    await tap('dailyBtn');
    await fit();
    if(width===932) await shot('punches');
    await tap('dailyBack');
  }
  await tap('dailyBtn');
  assert.equal(await p.locator('#legs .stamped').count(),2);
  await p.tap('#legs button:first-child');
  await p.evaluate(()=>{const t=__roomTest;for(let i=0;i<60;i++)t.tick(1/60)});
  assert(await p.isVisible("#watch"));
  await tap('menuBtn'); await tap('again');
  // The rules suite plays the puzzles. Put the win card on screen here.
  await p.evaluate(()=>{
    const t=__roomTest,g=t.S.LV.goal;t.hands.calm=true;
    t.s.door=1;
    t.s.p.e=[(g.min[0]+g.max[0])/2,g.min[1]+1.6,(g.min[2]+g.max[2])/2];
    t.s.p.v=[0,0,0];
    t.s.time=29;
    for(let i=0;i<12;i++)t.tick(1/60);
    t.draw();
  });
  await p.waitForSelector('#win',{timeout:40000});
  await p.waitForTimeout(1700);
  await shot('expressWin');
  assert.match(await p.innerText('#wNote'),/Platform mint/);
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage['rft-save']).last),1);
  await tap('nextBtn');
  assert.equal(await p.locator('#legs .stamped').count(),3);
  assert.equal(await p.locator("#rewards .earned").count(),1);
  await shot('stamped');
  await tap('dailyBack'); await tap('gearBtn2');
  await p.tap('[aria-label="Platform mint"]');
  await tap('gearDone'); await tap('play');
  assert.equal(await p.evaluate(()=>__roomTest.S.LV.name),'Look up');
  assert(await p.isHidden("#watch"));
  await tap('menuBtn');await tap('homeBtn');
  assert(await p.isVisible('#start'));
  assert.deepEqual(errs,[]);
  console.log('Express ride, retries, ticket, paint and regular Play passed',ticketFor({},day).stops);
} finally {await b.close();done()}
