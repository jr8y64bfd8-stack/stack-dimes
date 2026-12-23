// Will It Clear? soundtrack: five original synthwave songs, played live with Web Audio.
// No audio files. Each song is a chord chart plus a play() that schedules one sixteenth at a time.
// "Midnight Overpass" (Codex, v20) is kept note for note; the other four were written for v22.

const mtof=m=>440*2**((m-69)/12);
function noiseBuffer(ctx){
  const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.65),ctx.sampleRate);
  const samples=buffer.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  return buffer;
}
function impulse(ctx,sec,decay){
  const len=Math.floor(ctx.sampleRate*sec),b=ctx.createBuffer(2,len,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,decay);}
  return b;
}
// Plays the notes of one bar of a melody: [sixteenth, MIDI note, length in sixteenths].
function line(v,t,notes,b,voice=v.lead,trim=.24){
  if(!notes)return;
  for(const [start,m,length] of notes)if(start===b)voice(t,m,v.S16*(length-trim));
}

// ---- Midnight Overpass · 104 BPM · D minor · 32 bars (Codex) ----
const Dm=[38,[57,60,64,65]],Bb=[34,[57,58,62,65]],F=[41,[57,60,65,67]],
      C=[36,[55,60,62,64]],Gm=[43,[58,62,65,69]],A7=[33,[55,61,64,69]],
      CE=[40,[55,60,64,67]],Asus=[33,[55,62,64,69]];
const OVERPASS=[Dm,Bb,F,C,Dm,Bb,Gm,A7, F,CE,Dm,Bb,Gm,Bb,Asus,A7,
            Bb,C,Dm,Dm,Bb,C,Asus,A7, Dm,Bb,F,C,Gm,Bb,Asus,A7];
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
function overpass(v,bar,b,level,t){
  const [root,chord]=OVERPASS[bar],S16=v.S16;
  const bridge=bar>=16&&bar<22,fill=bar%8===7&&b>=12;
  const drive=level>=2||bar>=24||(bar>=8&&bar<16);
  if(b===0)v.pad(t,chord,16*S16,bridge||level===0);
  // Drop out for six bars. Leave a delayed response to the chorus.
  if(bridge&&level<3){
    if(b===0||b===10)v.bass(t,root,S16*4.6);
    if(bar>=20&&b%8===0)v.kick(t);
    if(level&&b%4===2)v.pluck(t,chord[ARP[b/2]]+12,.047);
    return;
  }
  if(fill){
    if(level&&b!==13)v.tom(t,b===12?57:b===14?52:45,b===12?v.west:b===14?v.bus:v.east);
    return;
  }
  if(b===0||b===8||(b===10&&bar%2)||(b===14&&level===3))v.kick(t);
  if(b===4||b===12)v.snare(t);
  if(b%4===2||(level&&b%2===0)||(level===3&&b%4===3))v.hat(t,b%4===2);
  if((drive?DRIVE:PULSE).includes(b)){
    const note=b===6?root+12:b===14?OVERPASS[(bar+1)%OVERPASS.length][0]+12:root;
    v.bass(t+(b%8===0?.027:0),note,S16*1.62);
  }
  if(!level)return;
  if(level===3||b%2===0){
    const pattern=bar%2?REVERSE:ARP;
    v.pluck(t,chord[pattern[level===3?b%8:b/2]]+12,b%2?.021:.037);
  }
  // Even a new player hears the theme. Longer streaks fill the rests.
  if(drive||bar%8<2||bar%8===4){
    const lines=(bar>=8&&bar<24||bar>=28?LIFT:HOOK)[bar%8];
    line(v,t,lines,b);
  }
}

// ---- Neon Horizon · 88 BPM · E minor · 16 bars (title theme) ----
const Hz={Em:[40,[52,55,59,64]],C:[36,[52,55,60,64]],G:[43,[50,55,59,62]],D:[38,[50,54,57,62]],
  Am:[45,[52,57,60,64]],B:[35,[51,54,59,63]],Bm:[35,[50,54,59,62]],Bs:[35,[52,54,59,64]]};
const HORIZON=[Hz.Em,Hz.C,Hz.G,Hz.D, Hz.Em,Hz.C,Hz.Am,Hz.B, Hz.C,Hz.D,Hz.Bm,Hz.Em, Hz.C,Hz.D,Hz.Bs,Hz.B];
const SUNRISE=[
  [[0,71,6],[8,67,2],[10,69,2],[12,71,4]],
  [[0,72,6],[8,71,4],[12,67,4]],
  [[0,74,8],[8,71,4],[12,69,2],[14,67,2]],
  [[0,69,10],[12,66,4]],
  [[0,71,6],[8,76,4],[12,74,4]],
  [[0,76,6],[8,74,2],[10,72,2],[12,71,4]],
  [[0,72,4],[4,71,2],[6,69,2],[8,76,8]],
  [[0,75,12]],
  [[0,79,6],[8,76,4],[12,79,4]],
  [[0,78,6],[8,74,4],[12,69,4]],
  [[0,71,4],[4,74,4],[8,78,8]],
  [[0,79,6],[8,78,2],[10,76,6]],
  [[0,76,4],[4,79,4],[8,76,2],[10,74,2],[12,72,4]],
  [[0,74,6],[8,78,4],[12,81,4]],
  [[0,76,8],[8,78,8]],
  [[0,75,12]]
];
function horizon(v,bar,b,level,t){
  const [root,chord]=HORIZON[bar],S16=v.S16,phrase=bar%8;
  if(b===0)v.pad(t,chord,16*S16,level===0);
  if(phrase===7&&b>=12){if(b%2===0)v.tom(t,b===12?55:b===14?50:45,b===12?v.west:v.east);return;}
  if(b===0||b===8||(b===10&&bar%4===3))v.kick(t);
  if(b===4||b===12)v.snare(t);
  if(b%2===0)v.hat(t,b%4===2);
  if(b%2===0){
    const note=b===6||b===14?root+12:root;
    v.bass(t,note,S16*1.7);
  }
  if(level&&b%2===0)v.pluck(t,chord[[0,1,2,3,2,1,2,3][b/2]]+12,b%4?.028:.04);
  if(bar===0&&b===0)v.crash(t);
  line(v,t,SUNRISE[bar],b);
}

// ---- Chrome Highway · 116 BPM · A minor · 32 bars ----
const Ch={Am:[45,[57,60,64,69]],F:[41,[57,60,65,69]],G:[43,[55,59,62,67]],E:[40,[56,59,64,68]]};
const VERSE=[Ch.Am,Ch.Am,Ch.F,Ch.G,Ch.Am,Ch.Am,Ch.F,Ch.E],CHORUS=[Ch.F,Ch.G,Ch.Am,Ch.Am,Ch.F,Ch.G,Ch.E,Ch.E];
const HIGHWAY=[...VERSE,...CHORUS,...VERSE,...CHORUS];
const STREET=[
  [[0,69,4],[4,72,2],[6,76,6],[12,74,2],[14,72,2]],
  [[0,71,4],[4,69,4],[8,64,8]],
  [[0,65,2],[2,69,2],[4,72,4],[8,77,4],[12,76,4]],
  [[0,74,8],[8,71,4],[12,67,4]],
  [[0,69,4],[4,72,2],[6,76,6],[12,74,2],[14,72,2]],
  [[0,72,4],[4,71,4],[8,69,8]],
  [[0,69,4],[4,72,4],[8,77,8]],
  [[0,76,8],[8,74,2],[10,71,6]]
];
const OVERDRIVE=[
  [[0,72,2],[2,72,2],[4,69,2],[6,72,2],[8,77,4],[12,76,4]],
  [[0,74,2],[2,74,2],[4,71,2],[6,74,2],[8,79,4],[12,77,2],[14,76,2]],
  [[0,76,6],[6,72,2],[8,76,4],[12,81,4]],
  [[0,79,4],[4,76,4],[8,72,4],[12,71,4]],
  [[0,72,2],[2,72,2],[4,69,2],[6,72,2],[8,77,4],[12,76,4]],
  [[0,74,2],[2,74,2],[4,71,2],[6,74,2],[8,79,4],[12,77,2],[14,76,2]],
  [[0,80,6],[6,76,2],[8,80,4],[12,83,4]],
  [[0,80,8],[8,76,4],[12,71,4]]
];
function highway(v,bar,b,level,t){
  const [root,chord]=HIGHWAY[bar],S16=v.S16,chorus=bar%16>=8,drop=bar>=16&&bar<20;
  if(b===0){
    v.pad(t,chord,16*S16,drop||(!chorus&&level===0));
    if(bar===8||bar===24)v.crash(t);
  }
  if(bar===23&&b===0)v.riser(t,16*S16);
  const fill=bar%8===7&&b>=12&&!drop;
  if(fill){if(b!==13&&level)v.tom(t,b===12?57:b===14?52:45,b===12?v.west:b===14?v.bus:v.east);}
  else if(!drop){
    if(b%4===0)v.kick(t);
    if(b===4||b===12){v.snare(t);if(chorus)v.clap(t);}
    if(level&&b%4===2)v.openHat(t);
    if(level===3&&b%2===1)v.hat(t,false);
  }
  if(drop){if(b===0)v.bass(t,root,S16*7);}
  else if(b%2===0)v.bass(t,root+(b%4===2?12:0),S16*1.5,true);
  if(level||chorus){
    const up=[0,1,2,3,2,1,2,3][b%8];
    if(level>=2||b%2===0)v.pluck(t,chord[up]+12+(b%8>=4&&chorus?12:0),b%2?.02:.032,'sawtooth');
  }
  if(chorus)line(v,t,OVERDRIVE[bar%8],b,level===3?v.leadWide:v.lead);
  else if(level>=2||bar>=20)line(v,t,STREET[bar%8],b);
}

// ---- Low Clearance · 96 BPM · C minor · 24 bars ----
const Lc={Cm:[36,[55,60,63,67]],Ab:[44,[56,60,63,68]],Fm:[41,[56,60,65,68]],G:[43,[55,59,62,67]],
  Bb:[46,[53,58,62,65]],Eb:[39,[55,58,63,67]]};
const CLEARANCE=[Lc.Cm,Lc.Cm,Lc.Ab,Lc.Ab,Lc.Fm,Lc.Fm,Lc.G,Lc.G, Lc.Ab,Lc.Bb,Lc.Cm,Lc.Cm,Lc.Ab,Lc.Bb,Lc.G,Lc.G,
  Lc.Cm,Lc.Eb,Lc.Ab,Lc.G,Lc.Cm,Lc.Eb,Lc.Fm,Lc.G];
const UNDERPASS=[
  [[0,72,2],[2,75,2],[4,79,8]],
  [[0,77,4],[4,75,4],[8,74,8]],
  [[0,72,2],[2,75,2],[4,80,8]],
  [[0,79,4],[4,77,4],[8,75,8]],
  [[0,77,4],[4,75,4],[8,72,8]],
  [[0,68,8],[8,72,8]],
  [[0,71,4],[4,74,4],[8,77,8]],
  [[0,74,8],[8,71,8]],
  [[0,75,6],[6,72,2],[8,75,4],[12,79,4]],
  [[0,77,6],[6,74,2],[8,77,4],[12,82,4]],
  [[0,79,12]],
  [[0,75,4],[4,74,4],[8,72,8]],
  [[0,75,6],[6,72,2],[8,75,4],[12,79,4]],
  [[0,77,6],[6,74,2],[8,77,4],[12,82,4]],
  [[0,79,8],[8,77,4],[12,74,4]],
  [[0,71,16]],
  [[0,67,8],[8,75,8]],
  [[0,74,8],[8,70,8]],
  [[0,72,6],[6,75,2],[8,77,4],[12,75,4]],
  [[0,71,12],[12,74,4]],
  [[0,79,8],[8,77,4],[12,75,4]],
  [[0,74,6],[6,75,2],[8,70,8]],
  [[0,72,4],[4,77,4],[8,80,8]],
  [[0,79,8],[8,71,4],[12,74,4]]
];
function clearance(v,bar,b,level,t){
  const [root,chord]=CLEARANCE[bar],S16=v.S16,section=Math.floor(bar/8);
  if(b===0){
    if(section===0||level===0)v.pad(t,chord,16*S16,true);
    else v.choir(t,chord,16*S16);
    if(bar===8||bar===16)v.crash(t);
  }
  const fill=bar%8===7&&b>=12;
  if(fill){if(level&&b%2===0)v.tom(t,b===12?52:b===14?48:43,b===12?v.west:v.east);}
  else{
    if(b===0||b===8||(b===7&&bar%2===1)||(b===14&&level===3))v.kick(t);
    if(b===4||b===12)v.snare(t);
    if(level&&b%2===0)v.hat(t,b%4===2);
  }
  if(b%2===0)v.bass(t,root+(b===14?12:0),S16*1.55);
  // The ostinato never stops: chord tones climbing in fours, an octave up.
  if(level||b%4===0)v.pluck(t,chord[[0,2,1,3][b%4]]+12,b%4?.022:.034);
  if(section===2||(section===1&&level)||level>=2)line(v,t,UNDERPASS[bar],b);
}

// ---- Laser Rush · 128 BPM · F-sharp minor · 16 bars (Beam Rush) ----
const Lr={Fsm:[42,[57,61,66,69]],D:[38,[57,62,66,69]],A:[45,[57,61,64,69]],E:[40,[56,59,64,68]],
  Cs:[37,[56,61,65,68]],Bm:[47,[54,59,62,66]]};
const LASER=[Lr.Fsm,Lr.D,Lr.A,Lr.E, Lr.Fsm,Lr.D,Lr.A,Lr.Cs, Lr.Bm,Lr.D,Lr.A,Lr.E, Lr.Bm,Lr.D,Lr.Cs,Lr.Cs];
const BEAMLINE=[
  [[0,73,2],[2,78,2],[4,81,2],[6,80,2],[8,78,4],[12,76,2],[14,73,2]],
  [[0,74,2],[2,78,2],[4,81,4],[8,78,4],[12,74,4]],
  [[0,76,2],[2,81,2],[4,80,2],[6,81,2],[8,76,8]],
  [[0,71,2],[2,76,2],[4,80,4],[8,78,4],[12,76,4]],
  [[0,73,2],[2,78,2],[4,81,2],[6,80,2],[8,78,4],[12,76,2],[14,73,2]],
  [[0,74,2],[2,78,2],[4,81,4],[8,78,4],[12,74,4]],
  [[0,76,2],[2,81,2],[4,80,2],[6,81,2],[8,76,8]],
  [[0,80,8],[8,77,8]],
  [[0,78,4],[4,74,2],[6,78,2],[8,83,8]],
  [[0,81,4],[4,78,4],[8,74,8]],
  [[0,73,4],[4,76,4],[8,81,8]],
  [[0,80,8],[8,83,8]],
  [[0,78,4],[4,74,2],[6,78,2],[8,83,8]],
  [[0,81,8],[8,78,8]],
  [[0,80,6],[6,77,2],[8,73,8]],
  [[0,68,4],[4,73,4],[8,77,4],[12,80,4]]
];
function laser(v,bar,b,level,t){
  const [root,chord]=LASER[bar],S16=v.S16;
  if(b===0){v.pad(t,chord,16*S16,level===0);if(bar===0||bar===8)v.crash(t);}
  if(bar===15&&b===8)v.riser(t,8*S16);
  if(b%4===0)v.kick(t);
  if(b===4||b===12){v.snare(t);if(level>=2)v.clap(t);}
  if(level?b%2===0||level>=2:b%4===2)v.hat(t,b%4===2);
  // Galloping bass: one, a-and, one, a-and.
  if([0,2,3].includes(b%4))v.bass(t,root+(b%8===4?12:0),S16*.9,true);
  if(level){
    const climb=[0,1,2,3,1,2,3,0][b%8];
    v.pluck(t,chord[climb]+12+(b%4===3?12:0),b%2?.019:.03,'sawtooth');
  }
  if(level)line(v,t,BEAMLINE[bar],b,level===3?v.leadWide:v.lead);
}

export const SONGS={
  horizon:{id:'horizon',name:'Neon Horizon',bpm:88,key:'E minor',bars:16,volume:.36,play:horizon},
  overpass:{id:'overpass',name:'Midnight Overpass',bpm:104,key:'D minor',bars:32,volume:.38,play:overpass},
  highway:{id:'highway',name:'Chrome Highway',bpm:116,key:'A minor',bars:32,volume:.34,play:highway},
  clearance:{id:'clearance',name:'Low Clearance',bpm:96,key:'C minor',bars:24,volume:.36,play:clearance},
  rush:{id:'rush',name:'Laser Rush',bpm:128,key:'F♯ minor',bars:16,volume:.33,play:laser}
};
// The tape in the deck: songs for regular play, in order. The title and Beam Rush have their own.
export const TRACKS=['horizon','overpass','highway','clearance','rush'];
// Kept for older code and tests: the original song's tempo and levels.
export const SONG={bpm:104,volume:.38,duckTo:.35};

// hooks.beat(time, downbeat) fires for every quarter note as it's scheduled.
// hooks.loop(pass) fires each time the song comes back to bar one.
export function createSynthwave(ctx,dest,song=SONGS.overpass,hooks={}){
  const S16=60/song.bpm/4,noise=noiseBuffer(ctx),volume=song.volume,duckTo=SONG.duckTo;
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
  function burst(t,dur,type,freq,q,peak,out,offset=Math.random()*.4){
    const n=ctx.createBufferSource();n.buffer=noise;const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;
    const g=ctx.createGain();g.gain.setValueAtTime(peak,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
    n.connect(f);f.connect(g);g.connect(out);n.start(t,offset);n.stop(t+dur+.02);
    return g;
  }
  const v={
    S16,west,east,bus,
    kick(t){
      // Let the pad swell in the spaces between the kick transients.
      swell.gain.setValueAtTime(1,t);swell.gain.linearRampToValueAtTime(.42,t+.012);
      swell.gain.linearRampToValueAtTime(1,t+.22);
      const o=ctx.createOscillator(),g=ctx.createGain();
      o.frequency.setValueAtTime(186,t);o.frequency.exponentialRampToValueAtTime(67,t+.038);o.frequency.exponentialRampToValueAtTime(49,t+.16);
      g.gain.setValueAtTime(.9,t);g.gain.exponentialRampToValueAtTime(.001,t+.34);o.connect(g);g.connect(bus);o.start(t);o.stop(t+.36);
    },
    snare(t){
      const g=burst(t,.2,'bandpass',1900,.7,.42,bus,0);g.connect(room);
      const og=ctx.createGain();og.gain.setValueAtTime(.24,t);og.gain.exponentialRampToValueAtTime(.001,t+.1);
      const o=osc('triangle',200,t,t+.12,og);o.frequency.setValueAtTime(200,t);o.frequency.exponentialRampToValueAtTime(140,t+.08);og.connect(bus);
      gate.gain.cancelScheduledValues(t);gate.gain.setValueAtTime(.6,t);gate.gain.setValueAtTime(.6,t+.24);gate.gain.linearRampToValueAtTime(0,t+.29);
    },
    // Three quick bursts read as hands; the gated room makes it huge.
    clap(t){for(let i=0;i<3;i++){const g=burst(t+i*.011,.09+i*.03,'bandpass',1350,1.4,.17,i===1?west:east);g.connect(room);}},
    hat(t,accent){burst(t,accent?.07:.035,'highpass',7500,.7,accent?.09:.04,accent?east:west);},
    openHat(t){burst(t,.22,'highpass',6200,.6,.06,east);},
    crash(t){const g=burst(t,1.5,'highpass',4200,.4,.075,west,0);g.connect(hall);},
    // A noise sweep that builds into the next section.
    riser(t,dur){
      const n=ctx.createBufferSource();n.buffer=noise;n.loop=true;
      const f=ctx.createBiquadFilter();f.type='bandpass';f.Q.value=3;
      f.frequency.setValueAtTime(380,t);f.frequency.exponentialRampToValueAtTime(7200,t+dur);
      const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.07,t+dur*.92);g.gain.linearRampToValueAtTime(.0001,t+dur);
      n.connect(f);f.connect(g);g.connect(east);g.connect(hall);n.start(t);n.stop(t+dur+.02);
    },
    tom(t,m,out){
      const g=ctx.createGain(),hz=mtof(m);
      g.gain.setValueAtTime(.27,t);g.gain.exponentialRampToValueAtTime(.0001,t+.34);
      g.connect(out);g.connect(hall);
      const o=osc('triangle',hz,t,t+.35,g);
      o.frequency.setValueAtTime(hz*1.9,t);o.frequency.exponentialRampToValueAtTime(hz,t+.07);
    },
    bass(t,m,dur,bright=false){
      const f=ctx.createBiquadFilter();f.type='lowpass';f.Q.value=bright?4:2;
      f.frequency.setValueAtTime(bright?1500:840,t);f.frequency.exponentialRampToValueAtTime(bright?260:180,t+dur);
      const g=ctx.createGain();env(g,t,.007,.215,.085,.14,.045,t+dur);f.connect(g);g.connect(bus);
      // Focused fundamental with a bright attack audible on phone speakers.
      osc('triangle',mtof(m),t,t+dur+.05,g);
      osc('sawtooth',mtof(m),t,t+dur+.05,f,4);
    },
    pad(t,notes,dur,quiet){
      const stereo=[left,right];
      for(let i=0;i<2;i++){
        const f=ctx.createBiquadFilter();
        f.frequency.setValueAtTime(530,t);f.frequency.linearRampToValueAtTime(quiet?920:1780,t+dur*.68);
        f.frequency.linearRampToValueAtTime(640,t+dur);
        const g=ctx.createGain();env(g,t,.17,.054,.2,.043,.42,t+dur);f.connect(g);g.connect(stereo[i]);
        for(const m of notes)osc('sawtooth',mtof(m),t,t+dur+.45,f,i?8:-8);
      }
    },
    // A breathy "ahh": soft waves through a vowel-shaped filter, swelling in slowly.
    choir(t,notes,dur){
      const stereo=[left,right];
      for(let i=0;i<2;i++){
        const vowel=ctx.createBiquadFilter();vowel.type='bandpass';vowel.frequency.value=i?1050:820;vowel.Q.value=1.6;
        const g=ctx.createGain();env(g,t,.55,.075,.3,.06,.6,t+dur);vowel.connect(g);g.connect(stereo[i]);g.connect(hall);
        for(const m of notes){osc('triangle',mtof(m),t,t+dur+.65,vowel,i?6:-6);osc('sawtooth',mtof(m)/2,t,t+dur+.65,vowel,i?-4:4);}
      }
    },
    pluck(t,m,vel,wave='square'){
      const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(wave==='square'?3200:4200,t);f.frequency.exponentialRampToValueAtTime(700,t+.16);
      const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vel,t+.005);g.gain.exponentialRampToValueAtTime(.0001,t+.2);
      f.connect(g);g.connect(west);g.connect(echo);osc(wave,mtof(m),t,t+.22,f);
    },
    lead(t,m,dur){
      const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.setValueAtTime(2750,t);f.frequency.exponentialRampToValueAtTime(1280,t+dur);
      const g=ctx.createGain();env(g,t,.018,.079,.12,.057,.14,t+dur);f.connect(g);g.connect(bus);g.connect(echo);g.connect(hall);
      const lfo=ctx.createOscillator();lfo.frequency.value=5.2;const depth=ctx.createGain();depth.gain.setValueAtTime(0,t);depth.gain.linearRampToValueAtTime(9,t+.3);lfo.connect(depth);
      for(const [type,det] of [['sawtooth',-5],['square',5]]){const o=osc(type,mtof(m),t,t+dur+.2,f,det);depth.connect(o.detune);
        o.detune.setValueAtTime(det-45,t);o.detune.linearRampToValueAtTime(det,t+.055);}
      lfo.start(t);lfo.stop(t+dur+.2);
    }
  };
  // At full drive the hook is doubled an octave up, quieter, panned out.
  v.leadWide=(t,m,dur)=>{v.lead(t,m,dur);const g=ctx.createGain();g.gain.value=.34;g.connect(east);
    const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=4200;f.connect(g);
    const e=ctx.createGain();env(e,t,.02,.5,.12,.35,.14,t+dur);e.connect(f);osc('square',mtof(m+12),t,t+dur+.2,e,3);};
  function step(s,t){
    const bar=Math.floor(s/16)%song.bars,b=s%16;
    if(b%4===0)hooks.beat?.(t,b===0);
    if(s>0&&s%(song.bars*16)===0)hooks.loop?.(s/(song.bars*16));
    song.play(v,bar,b,level,t);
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
    song,
    start(){
      if(running)return;running=true;count=Math.ceil(count/16)*16;next=ctx.currentTime+.08;
      const t=ctx.currentTime;bus.gain.cancelScheduledValues(t);bus.gain.setValueAtTime(bus.gain.value,t);bus.gain.linearRampToValueAtTime(volume,t+1.2);
      tick();timer=setInterval(tick,75);
    },
    stop(fade=.4){
      if(!running)return;running=false;clearInterval(timer);
      const t=ctx.currentTime;bus.gain.cancelScheduledValues(t);bus.gain.setValueAtTime(bus.gain.value,t);bus.gain.linearRampToValueAtTime(0,t+fade);
    },
    // Start the song over from bar one next time it plays.
    rewind(){count=0;},
    get running(){return running;},
    // Dip the music under a crash, then bring it back.
    duck(){
      if(!running)return;const t=ctx.currentTime;bus.gain.cancelScheduledValues(t);bus.gain.setValueAtTime(bus.gain.value,t);
      bus.gain.linearRampToValueAtTime(volume*duckTo,t+.05);bus.gain.linearRampToValueAtTime(volume,t+1.2);
    },
    setLevel(n){level=Math.max(0,Math.min(3,n));},
    // Unhook the whole track (reverbs included) once another song has taken over.
    dispose(){running=false;clearInterval(timer);try{comp.disconnect();}catch{}},
    muffle(on){const t=ctx.currentTime;muff.frequency.cancelScheduledValues(t);muff.frequency.setValueAtTime(muff.frequency.value,t);muff.frequency.exponentialRampToValueAtTime(on?650:20000,t+(on?.15:.35));},
    // For offline rendering in tests: schedule a fixed number of 16th-note steps from time t0.
    render(steps,t0=0){bus.gain.setValueAtTime(volume,0);for(let i=0;i<steps;i++)step(i,t0+i*S16);}
  };
}
