import assert from 'node:assert/strict';
import {makeSpeech} from '../speech.js';
import {suite} from './kit.mjs';
const {test,end}=suite();
// Hold the host timers while the audio device finishes its entire buffer.
for(const event of ['interrupt','ended','clock']){
  let state,source,fallback=0, cue;
  const ac={state:'running',currentTime:0,decodeAudioData:async()=>({duration:3}),
    createGain:()=>({gain:{},connect(){},disconnect(){}}),
    createBufferSource:()=>source={connect:x=>x,start(){},stop(){}},
    addEventListener:(k,f)=>state=f,removeEventListener:()=>state=null};
  const speech=makeSpeech({context:ac},{voice:.4,vol:.6},new Map([['A|B',{file:'x',beat:1,end:2}]]),
    {fetch:async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(0)})});
  const seen=[],timer=globalThis.setTimeout;
  try {
    globalThis.setTimeout=f=>{cue=f};
    speech.play(['A','B'],{part:i=>seen.push(i),fallback:()=>fallback++});
    await new Promise(resolve=>setImmediate(resolve));
    ac.currentTime=event==='interrupt'?2.1:10;
    if(event==='interrupt'){ ac.state='interrupted'; state(); }
    else if(event==='ended') source.onended();
    else cue();
    test('final caption after '+event,()=>{
      assert.equal(fallback,0);
      assert.deepEqual(seen,[0,1]);
    });
  } finally {globalThis.setTimeout=timer;speech.stop()}
}
import {wallDoor,worldText,tourStep,portraitMapReady} from './pagefixtures.mjs';
import * as S from '../sim.js';
test('wall fixture has a rotation',()=>{
  for(const n of [[0,0,-1],[-1,0,0]]) assert(S.len(S.sub(S.qRot(wallDoor(S,[0,0,0],n).q,[0,0,1]),n))<.001);
});
test('speed snapshot recognizes only an empty extra album',()=>{
  const before={seen:[]},after={...before,album:{chain:0,stamps:{},best:null}};
  assert.equal(worldText(before),worldText(after));
  after.album.chain=4;
  assert.notEqual(worldText(before),worldText(after));
});
test('tour clock includes load but ignores drawing cost',()=>{
  let elapsed=0;
  const t={s:{},trial:()=>({step(){elapsed+=5000; t.s={};}})};
  const now=tourStep(t,1000,()=>elapsed);
  assert.equal(now,6045);
  t.trial=()=>({step(){elapsed+=500;}});
  assert.equal(tourStep(t,now,()=>elapsed),6090);
});
test('portrait check waits for the map to reflow',()=>{
  let columns='9';
  const view={innerWidth:390,innerHeight:844,document:{
    querySelector:()=>({style:{getPropertyValue:()=>columns}})
  }};
  assert(!portraitMapReady(view));
  columns='5';
  assert(portraitMapReady(view));
  view.innerWidth=900;
  assert(!portraitMapReady(view));
});
end();
