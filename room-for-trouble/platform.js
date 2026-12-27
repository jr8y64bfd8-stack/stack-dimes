// Reuse the hall response and mic noise. These are read-only after setup.
// Delay nodes and the convolver stay per announcement so tails can overlap.
const acoustics = new WeakMap();
function buffers(ac) {
  if (acoustics.has(ac)) return acoustics.get(ac);
  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const impulse = ac.createBuffer(2, Math.ceil(ac.sampleRate * 1.7), ac.sampleRate);
  for (const data of [noise.getChannelData(0), impulse.getChannelData(0), impulse.getChannelData(1)]) {
    for (let i = 0; i < data.length; i++) {
      const t = i / ac.sampleRate;
      data[i] = (Math.random() * 2 - 1) * (data.length === ac.sampleRate ? 1 : t < .055 ? 0 : Math.exp(-4 * t));
    }
  }
  const result = { noise, impulse };
  acoustics.set(ac, result);
  return result;
}

// A switched microphone, a small horn overhead and the next horn down the platform.
export function platform(ac, source, volume) {
  const start = ac.currentTime, lead = .26;
  const end = start + lead + source.buffer.duration;
  const gain = value => {
    const g = ac.createGain();
    g.gain.value = value;
    return g;
  };
  const filter = (type, hz, q, db = 0) => {
    const f = ac.createBiquadFilter();
    f.type = type; f.frequency.value = hz; f.Q.value = q; f.gain.value = db;
    return f;
  };
  const master = gain(volume * .84);
  master.connect(ac.destination);
  const input = filter('highpass', 370, .8);
  const horn = filter('lowpass', 3550, .8);
  const limiter = ac.createDynamicsCompressor();
  limiter.threshold.value = -21; limiter.ratio.value = 3;
  limiter.attack.value = .004; limiter.release.value = .16;
  source.connect(input);
  input.connect(filter('peaking', 1570, 1.4, 4)).connect(limiter).connect(horn);
  horn.connect(master);
  const wall = filter('lowpass', 2300, .6);
  horn.connect(wall);
  for (const [time, level] of [[.038,.29],[.093,.23],[.164,.115]]) {
    const delay = ac.createDelay(.2);
    delay.delayTime.value = time;
    wall.connect(delay).connect(gain(level)).connect(master);
  }
  // Sparse early reflections above, dense tiled-room decay below.
  const room = ac.createConvolver();
  const { noise, impulse } = buffers(ac);
  room.buffer = impulse;
  wall.connect(room).connect(gain(.58)).connect(master);
  const mic = ac.createBufferSource(), gate = gain(.005);
  mic.buffer = noise; mic.loop = true;
  for (const t of [start, end + .04]) {
    gate.gain.setValueAtTime(.085, t);
    gate.gain.exponentialRampToValueAtTime(.005, t + .024);
  }
  mic.connect(gate).connect(input);
  mic.start(start); mic.stop(end + .08);
  source.start(start + lead);
  return { lead, stop() { master.disconnect(); mic.stop(); source.stop(); } };
}
