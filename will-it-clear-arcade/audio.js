import {approachSeconds, flyingLoo, hasIncident, nearMiss, crashReal, closeCall, driveTime, canOpener, CLOSE} from './engine.js';
import {BITE_TIME} from './surprises.js';

// Horns from the Garage play when a vehicle clears the bridge. "Beep Beep" is the original clear sound.
// Each one is written against note(time, length, startHz, endHz, volume, wave, filter).
export const HORNS={
  beep:(n,t)=>{n(t,.10,494,523,.16);n(t+.11,.19,660,784,.15);},
  air:(n,t)=>{for(const f of [233,294,349])n(t,.55,f*1.02,f*.97,.085,'sawtooth',1800);},
  clown:(n,t)=>{n(t,.14,330,262,.16,'square',1400);n(t+.18,.2,330,247,.16,'square',1400);n(t+.42,.06,1800,2400,.04,'sine');},
  synth:(n,t)=>{for(const f of [523,659,784,1046])n(t,.26,f,f,.055,'sawtooth',2400);n(t+.28,.3,1046,1046,.05,'square',3000);},
  train:(n,t)=>{for(const f of [311,370,466])n(t,.72,f,f*.985,.075,'sawtooth',1200);},
  cucaracha:(n,t)=>{[[0,392],[.1,392],[.2,392],[.32,523],[.48,659]].forEach(([d,f],i)=>n(t+d,i===4?.26:.08,f,f,.11,'square',2600));}
};
// Each cue uses seconds on the same timeline as the animation.
function roundScore(m,data,reduced,horn='beep'){
  const hit=reduced?0:driveTime(data);
  // In slow motion, every sound after the impact is moved to match the slowed picture.
  const slow=data.surprise==='pterodactyl'&&!reduced,at=t=>slow&&t>hit?hit+crashReal(t-hit):t;
  const note=(t,...r)=>m.note(at(t),...r),noise=(t,...r)=>m.noise(at(t),...r);
  if(slow)m.note(hit+.12,.5,520,180,.06,'sine');
  // Close calls: a heartbeat while the last stretch plays in slow motion.
  if(!reduced&&closeCall(data)){const s0=approachSeconds(data)*CLOSE.from;for(const t of [.02,.36]){m.note(s0+t,.11,72,46,.26,'sine');m.note(s0+t+.13,.09,64,44,.18,'sine');}}
  if(!reduced){
    const idle=[78,105,69,88,65,96,72,62,58,54,76][data.vehicle];
    const shift=hit*.48;
    note(0,shift,idle,idle*1.9,.085,'sawtooth',660);
    note(shift,hit-shift,idle*1.38,idle*2.05,.08,'sawtooth',760);
    note(0,shift,idle*2,idle*3.8,.052,'triangle');
    note(shift,hit-shift,idle*2.76,idle*4.1,.045,'triangle');
    noise(0,hit,.045,1100,'lowpass');
    if(data.surprise==='missile')note(hit-.78,.73,1700,320,.09,'sine');
    if(data.surprise==='ape')noise(hit-.58,.54,.11,1500,'bandpass');
    // Ice cream trucks play their tune; fire trucks run the siren.
    if(data.vehicle===5)[784,659,784,659,698,784,880,784].forEach((f,i)=>note(i*hit/8,hit/9,f,f,.05,'triangle'));
    if(data.vehicle===6)for(let i=0;i<2;i++){note(i*hit/2,hit/4,620,960,.05,'sine');note(i*hit/2+hit/4,hit/4,960,620,.05,'sine');}
    if(data.surprise==='ufo')for(let i=0;i<4;i++)note(hit*(.18+i*.18),.16,520+i*40,760+i*40,.05,'sine');
    // Air rush and a rising glint at the lip. Reserve grinding metal for actual hits.
    if(nearMiss(data)){
      noise(hit-.18,.26,.10,1700,'bandpass');
      note(hit-.07,.14,740,988,.056,'sine');
      note(hit+.03,.22,1480,1568,.036,'sine');
    }
  }
  if(!hasIncident(data)){
    (HORNS[horn]||HORNS.beep)(note,hit);return;
  }
  // The can-opener: a long metal screech as the roof peels back.
  if(canOpener(data)&&!reduced){noise(hit+.04,.55,.1,3600,'highpass');note(hit+.05,.5,1500,620,.05,'sawtooth',4200);note(hit+.1,.42,2100,900,.03,'square',5200);}
  // With reduced motion the result appears immediately. Use one short impact cue.
  if(data.surprise!=='ufo'){
    noise(hit,reduced?.13:.24,.28,2200,'lowpass');
    note(hit,reduced?.13:.28,180,53,.23,'triangle');
    if(!reduced&&!data.surprise){
      // A nick rings high, a deep strike leaves a low tail.
      const depth=Math.min(1,Math.abs(data.inches)/6);
      note(hit+.012,.23,1040-500*depth,875-470*depth,.09-.06*depth,'sine');
      note(hit+.04,.22+depth*.22,104,47,.05+.12*depth,'sine');
    }
  }else note(hit,reduced?.13:.3,300,900,.1,'sine');
  if(reduced)return;
  if(data.surprise==='missile'){
    noise(hit,.50,.38,950,'lowpass');
    for(let i=0;i<3;i++)note(hit+.45+i*.22,.10,530-i*86,174-i*24,.12,'triangle');
    return;
  }
  if(data.surprise==='ufo'){
    // Beam hum, a run of can crunches, a wet squish, then the saucer zips off.
    note(hit,.9,140,520,.09,'sine');note(hit,.9,146,535,.05,'triangle');
    for(let i=0;i<5;i++){const t=hit+.22+i*.12;noise(t,.07,.22,2600-i*250,'bandpass');note(t,.08,420-i*40,180-i*20,.10,'square',1800);}
    note(hit+.62,.22,230,70,.16,'sawtooth',700);noise(hit+.62,.16,.15,600,'lowpass');
    note(hit+1.35,.38,900,2400,.09,'sine');
    return;
  }
  if(data.surprise==='ape'){
    // Smash, a squish, chest thumps, then a smug little two-note "loser" toot.
    note(hit+.04,.26,125,55,.2,'sawtooth',650);noise(hit+.04,.2,.18,900,'lowpass');
    note(hit+.12,.18,260,90,.12,'sawtooth',600);
    for(let i=0;i<8;i++)note(hit+.34+i*.111,.08,i%2?92:84,60,.2,'triangle');
    note(hit+1.32,.16,523,523,.1,'square',2200);note(hit+1.5,.32,392,370,.1,'square',2200);
    return;
  }
  if(flyingLoo(data)){
    note(hit+.1,.37,200,1100,.10,'sine');noise(hit+.52,.11,.08,2200,'highpass');
    note(hit+1.77,.12,85,46,.16,'triangle');
    for(const t of [1.94,2.07])noise(hit+t,.05,.12,850,'bandpass');
  }
  switch(data.vehicle){
    case 0: // A crate of rubber ducks.
      for(const t of [.35,.65,.92]){note(hit+t,.09,610,910,.13,'square',1650);note(hit+t+.075,.09,890,570,.10,'square',1400);}
      break;
    case 1: // The camper's flock of lawn flamingos.
      for(const t of [.30,.67,.91]){note(hit+t,.14,1200,1890,.11,'sine');note(hit+t+.09,.13,1840,1090,.10,'triangle');}
      break;
    case 2: // Logs knocking together as they land.
      for(let i=0;i<4;i++){const t=hit+.39+i*.19;noise(t,.07,.16,770,'bandpass');note(t,.12,295-i*32,114-i*12,.15);}
      break;
    case 3: // A bus bell, followed by the passengers' slide whistle.
      note(hit+.19,.21,910,905,.15,'sine');note(hit+.39,.22,750,748,.15,'sine');note(hit+.68,.50,1180,305,.12,'sine');break;
    case 5: // Splats of ice cream and a sad melting tune.
      for(const t of [.2,.42,.66,.9]){note(hit+t,.12,330,90,.15,'sawtooth',900);noise(hit+t,.08,.14,800,'lowpass');}
      [659,622,587,554].forEach((f,i)=>note(hit+1+i*.18,.16,f,f*.96,.08,'triangle'));
      break;
    case 6: // Spraying hose and a siren winding down.
      noise(hit+.1,1.4,.12,3500,'highpass');note(hit+.2,1.5,900,180,.07,'sine');
      break;
    case 7: // Clanking cans, then the flies.
      for(let i=0;i<5;i++){const t=hit+.25+i*.14;note(t,.07,1300-i*120,900-i*80,.09,'square',3000);noise(t,.05,.12,2400,'bandpass');}
      note(hit+1,1.1,180,186,.025,'sawtooth',900);
      break;
    case 8: // Heavy cement glops.
      for(const t of [.2,.5,.85]){note(hit+t,.2,140,48,.2,'sawtooth',500);noise(hit+t,.14,.16,400,'lowpass');}
      break;
    case 4: // Short, wet splats as the tank empties.
      for(const t of [.19,.46,.75,1.04]){note(hit+t,.15,213,56,.18,'sawtooth',820);noise(hit+t,.11,.17,630,'lowpass');}
      break;
  }
  if(data.surprise==='pterodactyl'){
    note(hit+.63,.42,1320,560,.12,'sawtooth',2100);
    noise(hit+BITE_TIME,.085,.29,1850,'bandpass');note(hit+BITE_TIME+.04,.13,340,132,.17);
    note(hit+BITE_TIME+.18,.12,480,860,.10,'sine');
  }
}

function noiseBuffer(ctx){
  const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.65),ctx.sampleRate);
  const samples=buffer.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  return buffer;
}

// Skip elapsed events when sound is switched on mid-scene; join any ongoing rev at its current pitch.
function mixer(ctx,output,buffer,offset,sources){
  const origin=ctx.currentTime+.008-offset;
  function voice(at,duration,volume,make,cutoff,filterType){
    const skipped=Math.max(0,offset-at);
    const remaining=duration-skipped;
    if(remaining<=.012)return;
    const start=origin+at+skipped,end=start+remaining;
    const source=make(start,end,skipped/duration);
    const gain=ctx.createGain(),nodes=[source,gain];
    if(cutoff){
      const filter=ctx.createBiquadFilter();filter.type=filterType;filter.frequency.value=cutoff;filter.Q.value=.75;
      source.connect(filter);filter.connect(gain);nodes.push(filter);
    }else source.connect(gain);
    const attack=Math.min(.018,remaining*.24),release=Math.min(.09,remaining*.48);
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(volume,start+attack);
    gain.gain.setValueAtTime(volume,end-release);
    gain.gain.exponentialRampToValueAtTime(.0001,end);
    gain.connect(output);sources.add(source);
    source.onended=()=>{sources.delete(source);for(const node of nodes)node.disconnect();};
    source.start(start);source.stop(end+.005);
  }
  return {
    note(at,duration,from,to,volume,wave='triangle',cutoff=0){
      voice(at,duration,volume,(start,end,progress)=>{
        const osc=ctx.createOscillator();osc.type=wave;
        osc.frequency.setValueAtTime(from*(to/from)**progress,start);
        osc.frequency.exponentialRampToValueAtTime(to,end);
        return osc;
      },cutoff,'lowpass');
    },
    noise(at,duration,volume,cutoff,filterType){
      voice(at,duration,volume,()=>{const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;return src;},cutoff,filterType);
    }
  };
}

// On iPhone, Web Audio follows the ring/silent switch unless the page asks for playback.
export function preferPlayback(on){
  try{if(navigator.audioSession)navigator.audioSession.type=on?'playback':'auto';}catch{}
}

// ---- Synthwave soundtrack ----
// "Midnight Overpass" — 32 bars, D minor. Each chord has a bass note
// and a close upper voicing. Common tones carry between bars.
export const SONG={bpm:104,volume:.38,duckTo:.35};
const Dm=[38,[57,60,64,65]],Bb=[34,[57,58,62,65]],F=[41,[57,60,65,67]],
      C=[36,[55,60,62,64]],Gm=[43,[58,62,65,69]],A7=[33,[55,61,64,69]],
      CE=[40,[55,60,64,67]],Asus=[33,[55,62,64,69]];
const PROG=[Dm,Bb,F,C,Dm,Bb,Gm,A7, F,CE,Dm,Bb,Gm,Bb,Asus,A7,
            Bb,C,Dm,Dm,Bb,C,Asus,A7, Dm,Bb,F,C,Gm,Bb,Asus,A7];
// [sixteenth, MIDI note, length in sixteenths]. The pickup to the
// octave D answers a descending A–F–E, then returns over the final lift.
const HOOK=[
  [[2,69,2],[5,65,2],[8,64,3],[12,65,2],[14,69,2]],
  [[0,74,6],[8,72,2],[11,69,4]],
  [[2,69,2],[5,65,2],[8,67,3],[12,69,2],[14,72,2]],
  [[0,67,7],[10,64,3]],
  [[2,69,2],[5,65,2],[8,64,3],[12,65,2],[14,69,2]],
  [[0,74,6],[8,76,2],[10,77,5]],
  [[0,74,5],[6,70,3],[10,69,2],[12,67,3]],
  [[0,64,4],[6,61,3],[10,64,3]]
];
const LIFT=[
  [[0,72,6],[8,69,2],[10,72,2],[13,77,3]],
  [[0,76,7],[10,72,4]],
  [[2,69,2],[5,72,2],[8,74,5],[14,76,2]],
  [[0,77,8],[10,74,4]],
  [[0,70,3],[4,69,2],[7,67,4],[12,74,3]],
  [[0,72,6],[8,69,3],[12,65,3]],
  [[0,64,3],[4,67,3],[8,69,6]],
  [[0,73,8]]
];
const PULSE=[0,3,6,8,10,12,14],DRIVE=[0,2,4,6,8,10,12,14];
const ARP=[0,2,1,3,2,1,3,1],REVERSE=[3,1,2,0,1,3,2,1];
const mtof=m=>440*2**((m-69)/12);
function impulse(ctx,sec,decay){
  const len=Math.floor(ctx.sampleRate*sec),b=ctx.createBuffer(2,len,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,decay);}
  return b;
}
export function createSynthwave(ctx,dest){
  const S16=60/SONG.bpm/4,noise=noiseBuffer(ctx);
  const bus=ctx.createGain();bus.gain.value=0;
  // Muffles the whole track during slow motion.
  const muff=ctx.createBiquadFilter();muff.type='lowpass';muff.frequency.value=20000;muff.Q.value=.5;
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=3;comp.attack.value=.01;comp.release.value=.25;
  bus.connect(muff);muff.connect(comp);comp.connect(dest);
  // Intensity follows your streak: 0 = stripped back, 1 = theme, 2 = extended lead, 3 = full drive.
  let level=1;
  const hall=ctx.createConvolver();hall.buffer=impulse(ctx,1.85,2.2);const hallOut=ctx.createGain();hallOut.gain.value=.3;hall.connect(hallOut);hallOut.connect(bus);
  // The 80s snare: a short room whose tail is chopped off ("gated").
  const room=ctx.createConvolver();room.buffer=impulse(ctx,.8,1.1);const gate=ctx.createGain();gate.gain.value=0;room.connect(gate);gate.connect(bus);
  const echo=ctx.createDelay(1);echo.delayTime.value=3*S16;const fb=ctx.createGain();fb.gain.value=.38;
  const tone=ctx.createBiquadFilter();tone.type='lowpass';tone.frequency.value=2400;
  echo.connect(tone);tone.connect(fb);fb.connect(echo);const echoOut=ctx.createGain();echoOut.gain.value=.29;tone.connect(echoOut);
  // Share stereo strips across voices. Keep kick, snare and bass centered.
  const strip=(pan,out)=>{
    const p=ctx.createStereoPanner();p.pan.value=pan;p.connect(out);return p;
  };
  const swell=ctx.createGain();swell.connect(bus);swell.connect(hall);
  const left=strip(-.63,swell),right=strip(.63,swell);
  const west=strip(-.37,bus),east=strip(.37,bus);
  echoOut.connect(east);
  function env(g,t,a,peak,d,sus,rel,end){
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);
    g.gain.exponentialRampToValueAtTime(Math.max(.0001,sus),t+a+d);g.gain.setValueAtTime(Math.max(.0001,sus),end);
    g.gain.exponentialRampToValueAtTime(.0001,end+rel);
  }
  function osc(type,freq,t,end,dest,detune=0){const o=ctx.createOscillator();o.type=type;o.frequency.value=freq;o.detune.value=detune;o.connect(dest);o.start(t);o.stop(end);return o;}
  function kick(t){
    // Let the pad swell in the spaces between the kick transients.
    swell.gain.setValueAtTime(1,t);swell.gain.linearRampToValueAtTime(.42,t+.012);
    swell.gain.linearRampToValueAtTime(1,t+.22);
    const o=ctx.createOscillator(),g=ctx.createGain();
    o.frequency.setValueAtTime(186,t);o.frequency.exponentialRampToValueAtTime(67,t+.038);o.frequency.exponentialRampToValueAtTime(49,t+.16);
    g.gain.setValueAtTime(.9,t);g.gain.exponentialRampToValueAtTime(.001,t+.34);o.connect(g);g.connect(bus);o.start(t);o.stop(t+.36);
  }
  function snare(t){
    const n=ctx.createBufferSource();n.buffer=noise;const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1900;f.Q.value=.7;
    const g=ctx.createGain();g.gain.setValueAtTime(.42,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);
    n.connect(f);f.connect(g);g.connect(bus);g.connect(room);n.start(t);n.stop(t+.22);
    const og=ctx.createGain();og.gain.setValueAtTime(.24,t);og.gain.exponentialRampToValueAtTime(.001,t+.1);
    const o=osc('triangle',200,t,t+.12,og);o.frequency.setValueAtTime(200,t);o.frequency.exponentialRampToValueAtTime(140,t+.08);og.connect(bus);
    gate.gain.cancelScheduledValues(t);gate.gain.setValueAtTime(.6,t);gate.gain.setValueAtTime(.6,t+.24);gate.gain.linearRampToValueAtTime(0,t+.29);
  }
  function hat(t,accent){
    const n=ctx.createBufferSource();n.buffer=noise;const f=ctx.createBiquadFilter();f.type='highpass';f.frequency.value=7500;
    const g=ctx.createGain();g.gain.setValueAtTime(accent?.09:.04,t);g.gain.exponentialRampToValueAtTime(.001,t+(accent?.07:.035));
    n.connect(f);f.connect(g);g.connect(accent?east:west);n.start(t,Math.random()*.4);n.stop(t+.09);
  }
  function tom(t,m,out){
    const g=ctx.createGain(),hz=mtof(m);
    g.gain.setValueAtTime(.27,t);g.gain.exponentialRampToValueAtTime(.0001,t+.34);
    g.connect(out);g.connect(hall);
    const o=osc('triangle',hz,t,t+.35,g);
    o.frequency.setValueAtTime(hz*1.9,t);o.frequency.exponentialRampToValueAtTime(hz,t+.07);
  }
  function bass(t,m,dur){
    const f=ctx.createBiquadFilter();f.type='lowpass';f.Q.value=2;
    f.frequency.setValueAtTime(840,t);f.frequency.exponentialRampToValueAtTime(180,t+dur);
    const g=ctx.createGain();env(g,t,.007,.215,.085,.14,.045,t+dur);f.connect(g);g.connect(bus);
    // Focused fundamental with a bright attack audible on phone speakers.
    osc('triangle',mtof(m),t,t+dur+.05,g);
    osc('sawtooth',mtof(m),t,t+dur+.05,f,4);
  }
  function pad(t,notes,dur,quiet){
    const stereo=[left,right];
    for(let i=0;i<2;i++){
      const f=ctx.createBiquadFilter();
      f.frequency.setValueAtTime(530,t);f.frequency.linearRampToValueAtTime(quiet?920:1780,t+dur*.68);
      f.frequency.linearRampToValueAtTime(640,t+dur);
      const g=ctx.createGain();env(g,t,.17,.054,.2,.043,.42,t+dur);f.connect(g);g.connect(stereo[i]);
      for(const m of notes)osc('sawtooth',mtof(m),t,t+dur+.45,f,i?8:-8);
    }
  }
  function pluck(t,m,v){
    const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(3200,t);f.frequency.exponentialRampToValueAtTime(700,t+.16);
    const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+.2);
    f.connect(g);g.connect(west);g.connect(echo);osc('square',mtof(m),t,t+.22,f);
  }
  function lead(t,m,dur){
    const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(2750,t);f.frequency.exponentialRampToValueAtTime(1280,t+dur);
    const g=ctx.createGain();env(g,t,.018,.079,.12,.057,.14,t+dur);f.connect(g);g.connect(bus);g.connect(echo);g.connect(hall);
    const lfo=ctx.createOscillator();lfo.frequency.value=5.2;const depth=ctx.createGain();depth.gain.setValueAtTime(0,t);depth.gain.linearRampToValueAtTime(9,t+.3);lfo.connect(depth);
    for(const [type,det] of [['sawtooth',-5],['square',5]]){const o=osc(type,mtof(m),t,t+dur+.2,f,det);depth.connect(o.detune);
      o.detune.setValueAtTime(det-45,t);o.detune.linearRampToValueAtTime(det,t+.055);}
    lfo.start(t);lfo.stop(t+dur+.2);
  }
  function step(s,t){
    const bar=Math.floor(s/16)%PROG.length,b=s%16,[root,chord]=PROG[bar];
    const bridge=bar>=16&&bar<22,fill=bar%8===7&&b>=12;
    const drive=level>=2||bar>=24||(bar>=8&&bar<16);
    if(b===0)pad(t,chord,16*S16,bridge||level===0);
    // Drop out for six bars. Leave a delayed response to the chorus.
    if(bridge&&level<3){
      if(b===0||b===10)bass(t,root,S16*4.6);
      if(bar>=20&&b%8===0)kick(t);
      if(level&&b%4===2)pluck(t,chord[ARP[b/2]]+12,.047);
      return;
    }
    if(fill){
      if(level&&b!==13)tom(t,b===12?57:b===14?52:45,b===12?west:b===14?bus:east);
      return;
    }
    if(b===0||b===8||(b===10&&bar%2)||(b===14&&level===3))kick(t);
    if(b===4||b===12)snare(t);
    if(b%4===2||(level&&b%2===0)||(level===3&&b%4===3))hat(t,b%4===2);
    if((drive?DRIVE:PULSE).includes(b)){
      const note=b===6?root+12:b===14?PROG[(bar+1)%PROG.length][0]+12:root;
      bass(t+(b%8===0?.027:0),note,S16*1.62);
    }
    if(!level)return;
    if(level===3||b%2===0){
      const pattern=bar%2?REVERSE:ARP;
      pluck(t,chord[pattern[level===3?b%8:b/2]]+12,b%2?.021:.037);
    }
    // Even a new player hears the theme. Longer streaks fill the rests.
    if(drive||bar%8<2||bar%8===4){
      const line=(bar>=8&&bar<24||bar>=28?LIFT:HOOK)[bar%8];
      for(const [start,m,length] of line)if(start===b)lead(t,m,S16*(length-.24));
    }
  }
  let timer=0,next=0,count=0,running=false;
  const tick=()=>{
    // Skip missed beats after an interruption instead of firing them all at once.
    const now=ctx.currentTime;
    if(next<now){
      const missed=Math.ceil((now-next)/S16);
      count+=missed;next+=missed*S16;
    }
    while(next<now+.25){step(count,next);next+=S16;count++;}
  };
  return {
    start(){
      if(running)return;running=true;count=Math.ceil(count/16)*16;next=ctx.currentTime+.08;
      const t=ctx.currentTime;bus.gain.cancelScheduledValues(t);bus.gain.setValueAtTime(bus.gain.value,t);bus.gain.linearRampToValueAtTime(SONG.volume,t+1.2);
      tick();timer=setInterval(tick,75);
    },
    stop(){
      if(!running)return;running=false;clearInterval(timer);
      const t=ctx.currentTime;bus.gain.cancelScheduledValues(t);bus.gain.setValueAtTime(bus.gain.value,t);bus.gain.linearRampToValueAtTime(0,t+.4);
    },
    // Dip the music under a crash, then bring it back.
    duck(){
      if(!running)return;const t=ctx.currentTime;bus.gain.cancelScheduledValues(t);bus.gain.setValueAtTime(bus.gain.value,t);
      bus.gain.linearRampToValueAtTime(SONG.volume*SONG.duckTo,t+.05);bus.gain.linearRampToValueAtTime(SONG.volume,t+1.2);
    },
    // For offline rendering in tests: schedule a fixed number of 16th-note steps from time t0.
    setLevel(n){level=Math.max(0,Math.min(3,n));},
    muffle(on){const t=ctx.currentTime;muff.frequency.cancelScheduledValues(t);muff.frequency.setValueAtTime(muff.frequency.value,t);muff.frequency.exponentialRampToValueAtTime(on?650:20000,t+(on?.15:.35));},
    render(steps,t0=0){bus.gain.setValueAtTime(SONG.volume,0);for(let i=0;i<steps;i++)step(i,t0+i*S16);}
  };
}

export function createGameAudio(){
  let ctx,output,buffer,generation=0;
  const sources=new Set();
  function stop(){
    generation++;
    if(output){output.disconnect();output=null;}
    for(const source of sources){try{source.stop();}catch{}}
    sources.clear();
  }
  let song=null,songWanted=false,level=1,muffled=false;
  let lastTick=-Infinity;
  let musicBus,effectsBus,musicVolume=1,effectsVolume=1;
  // User gain sits after the score's ducking and filters. All stings use the
  // effects bus, including preview horns and voices already playing.
  function channel(gain){
    const bus=ctx.createGain();bus.gain.value=gain;bus.connect(ctx.destination);
    return bus;
  }
  const clamp=v=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):1;
  function setVolumes(musicValue,effectsValue){
    const previous=musicVolume;
    musicVolume=clamp(musicValue);effectsVolume=clamp(effectsValue);
    if(ctx&&ctx.state!=='closed'){
      // Use an explicit endpoint so an idle channel is at full target
      // level on the very first frame of the next sound.
      const now=ctx.currentTime;
      for(const [bus,value] of [[musicBus,musicVolume],[effectsBus,effectsVolume*.82]]){
        const param=bus.gain,current=param.value;
        param.cancelScheduledValues(now);
        param.setValueAtTime(current,now);
        param.linearRampToValueAtTime(value,now+.018);
      }
    }
    if(!musicVolume)song?.stop();
    else if(!previous&&songWanted)music(true);
  }
  // Creating/resuming inside the player's tap also unlocks a returning mobile session.
  async function ensure(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return false;
    if(!ctx||ctx.state==='closed'){
      ctx=new Audio();buffer=noiseBuffer(ctx);song=null;
      musicBus=channel(musicVolume);effectsBus=channel(effectsVolume*.82);
    }
    if(ctx.state!=='running')await ctx.resume();
    return ctx.state==='running';
  }
  async function play(score,getOffset=()=>0){
    stop();const ticket=generation;
    try{
      if(!effectsVolume||!await ensure())return;
      if(!effectsVolume||ticket!==generation||ctx.state!=='running'||document.hidden)return;
      output=ctx.createGain();output.connect(effectsBus);
      score(mixer(ctx,output,buffer,Math.max(0,getOffset()),sources));
    }catch{if(ticket===generation)stop();}
  }
  // Stings play on top of whatever is sounding, so a crash gag isn't cut off by the result.
  function layer(score){
    try{
      if(!ctx||ctx.state!=='running'||document.hidden)return play(score);
      if(effectsVolume)score(mixer(ctx,effectsBus,buffer,0,sources));
    }catch{}
  }
  // The soundtrack has its own output, so stopping sound effects never cuts the music.
  async function music(on){
    songWanted=on;
    if(!on||!musicVolume){song?.stop();return;}
    try{
      if(!await ensure()||!songWanted||!musicVolume||document.hidden)return;
      if(!song){
        song=createSynthwave(ctx,musicBus);
        song.setLevel(level);
        if(muffled)song.muffle(true);
      }
      song.start();
    }catch{}
  }
  return {
    stop,music,setVolumes,
    duck(){song?.duck();},
    musicLevel(n){level=n;song?.setLevel(n);},
    muffle(on){muffled=on;song?.muffle(on);},
    ping(){return play(m=>{m.note(0,.08,420,520,.13);m.note(.09,.14,660,790,.16);});},
    // Throttle fast drags to keep the tick distinct.
    // A soft click for each half-inch step of the slider; pitch rises toward the clear side.
    tick(value){
      const now=performance.now();
      if(now-lastTick<44)return;
      lastTick=now;
      const f=700+value*40;
      return layer(m=>m.note(0,.032,f,f*.9,.065,'triangle'));
    },
    // Short result stings layered after a round.
    cue(kind,arg=0){
      const tunes={
        // A bright ding that climbs a semitone with every good call in a row.
        chime:m=>{const f=659*2**(Math.min(14,arg)/12);m.note(0,.16,f,f,.09,'triangle');m.note(.02,.24,f*2,f*2,.026,'sine');m.note(.09,.22,f*1.5,f*1.5,.045,'triangle');},
        medal:m=>{[659,784,988,1319].forEach((f,i)=>m.note(i*.07,.16,f,f,.11,'square',3600));m.note(.3,.5,1319,1319,.08,'triangle');m.note(.3,.5,1976,1976,.04,'sine');},
        best:m=>{[523,659,784,1046,1319].forEach((f,i)=>m.note(i*.08,.14,f,f,.12,'square',3400));m.note(.42,.6,1568,1568,.09,'triangle');},
        lastchance:m=>{m.note(0,.22,220,210,.16,'sawtooth',1200);m.note(.24,.22,208,198,.16,'sawtooth',1200);m.note(.48,.42,196,150,.16,'sawtooth',1200);},
        saved:m=>{[392,523,659,784].forEach((f,i)=>m.note(i*.06,.12,f,f,.13,'square',3000));m.note(.26,.4,1046,1046,.1,'triangle');},
        perfect:m=>{[523,659,784,1046].forEach((f,i)=>m.note(i*.09,.12,f,f,.13,'square',3400));m.note(.38,.32,1318,1318,.1,'triangle');},
        streak:m=>{[440,554,659].forEach((f,i)=>m.note(i*.07,.1,f,f*1.06,.11,'square',2800));},
        life:m=>{m.note(0,.18,330,250,.15,'square',1500);m.note(.2,.34,247,150,.15,'square',1200);},
        bonk:m=>{m.note(0,.1,700,160,.18,'square',2000);m.noise(0,.06,.2,1600,'bandpass');m.note(.1,.32,260,520,.08,'sine');[392,370,349,311].forEach((f,i)=>m.note(.42+i*.16,.15,f,f*.97,.09,'triangle'));},
        over:m=>{[392,330,262,196].forEach((f,i)=>m.note(i*.2,.22,f,f*.97,.14,'square',1600));}
      };
      if(tunes[kind])return layer(m=>tunes[kind](m));
    },
    // Hear a horn in the Garage.
    horn(kind){return layer(m=>(HORNS[kind]||HORNS.beep)((...a)=>m.note(...a),0));},
    round(data,getOffset,reduced,horn){return play(m=>roundScore(m,data,reduced,horn),getOffset);}
  };
}
