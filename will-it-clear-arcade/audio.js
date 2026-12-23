import {approachSeconds, flyingLoo, hasIncident, nearMiss, crashReal, closeCall, driveTime, canOpener, CLOSE} from './engine.js';
import {BITE_TIME} from './surprises.js';
import {createSynthwave,SONGS,SONG} from './music.js';
export {createSynthwave,SONGS,SONG};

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

// ---- Synthwave soundtrack: the songs and their engine live in music.js ----

export function createGameAudio(){
  let ctx,output,buffer,generation=0;
  const sources=new Set();
  function stop(){
    generation++;
    if(output){output.disconnect();output=null;}
    for(const source of sources){try{source.stop();}catch{}}
    sources.clear();
  }
  // One engine per song, made the first time it plays. `track` is the song the deck wants.
  let songs={},track='overpass',song=null,songWanted=false,level=1,muffled=false;
  // beat(seconds from now, downbeat), loop(song id, pass), track(song id) — set by the game.
  const hooks={beat:null,loop:null,track:null};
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
      ctx=new Audio();buffer=noiseBuffer(ctx);song=null;songs={};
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
  function engine(id){
    if(!songs[id])songs[id]=createSynthwave(ctx,musicBus,SONGS[id],{
      beat:(t,down)=>{if(song===songs[id])hooks.beat?.(t-ctx.currentTime,down);},
      loop:pass=>{if(song===songs[id])hooks.loop?.(id,pass);}
    });
    return songs[id];
  }
  async function music(on){
    songWanted=on;
    if(!on||!musicVolume){song?.stop();return;}
    try{
      if(!await ensure()||!songWanted||!musicVolume||document.hidden)return;
      const next=engine(track);
      if(song===next&&next.running)return;
      // Changing tapes: the old song fades out as the new one starts from its first bar,
      // then its voices and reverbs are let go.
      if(song&&song!==next){
        const old=song;old.stop(.7);next.rewind();
        setTimeout(()=>{if(song===old)return;old.dispose();for(const k in songs)if(songs[k]===old)delete songs[k];},1000);
      }
      song=next;song.setLevel(level);song.muffle(muffled);
      song.start();
      hooks.track?.(track);
    }catch{}
  }
  function setTrack(id){
    if(!SONGS[id]||id===track)return;
    track=id;
    if(songWanted&&song?.running)music(true);
  }
  return {
    stop,music,setVolumes,setTrack,hooks,
    get track(){return track;},
    get playing(){return !!song?.running;},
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
        over:m=>{[392,330,262,196].forEach((f,i)=>m.note(i*.2,.22,f,f*.97,.14,'square',1600));},
        // Game over: a falling arpeggio into a held minor chord, like the end of a VHS tape.
        gameover:m=>{[784,698,622,523,466,392].forEach((f,i)=>m.note(i*.11,.2,f,f*.98,.09,'square',2600));
          for(const f of [196,233,294])m.note(.68,1.5,f,f*.995,.07,'sawtooth',1400);m.note(.68,1.5,98,97,.08,'triangle');},
        // Pressing START: a rising sweep into a big chord.
        start:m=>{m.noise(0,.55,.09,2400,'bandpass');m.note(0,.5,220,880,.06,'sawtooth',3000);
          for(const f of [330,415,494,659])m.note(.5,.9,f,f,.06,'sawtooth',3200);m.note(.5,.9,165,165,.1,'triangle');},
        // A cassette button: a click and a little motor whirr.
        tape:m=>{m.noise(0,.025,.12,3000,'bandpass');m.note(.02,.12,180,260,.04,'square',900);}
      };
      if(tunes[kind])return layer(m=>tunes[kind](m));
    },
    // Hear a horn in the Garage.
    horn(kind){return layer(m=>(HORNS[kind]||HORNS.beep)((...a)=>m.note(...a),0));},
    round(data,getOffset,reduced,horn){return play(m=>roundScore(m,data,reduced,horn),getOffset);}
  };
}
