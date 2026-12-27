import { platform } from './platform.js';
// One voice at a time. A new announcement preempts chatter, never the reverse.
export function makeSpeech(sound, settings, clips = new Map(), host = globalThis) {
  let current, primed = false;
  const volume = () => settings.vol > 0 && !settings.muteVoice ? settings.voice : 0;
  const synth = host.speechSynthesis;
  function stop() {
    const job = current;
    current = null;
    if (!job) return;
    clearTimeout(job.timer);
    job.request?.abort();
    if (job.source) job.source.stop();
    if (job.talking) synth.cancel();
  }
  function prime() {
    // Safari may need speech activated in the Play or Resume gesture.
    if (primed || !synth || !volume()) return;
    try {
      const warm = new host.SpeechSynthesisUtterance(' ');
      warm.volume = 0;
      synth.speak(warm);
      primed = true;
    } catch { /* captions are always available */ }
  }
  function play(parts, { pa = false, pitch = 1, fallback, part, done } = {}) {
    if (!volume() || (!pa && current)) { fallback?.(); return false; }
    stop();
    const job = current = {};
    const finish = failed => {
      if (current !== job) return;
      stop();
      if (failed) fallback?.();
      done?.();
    };
    const later = (fn, ms) => {
      clearTimeout(job.timer);
      job.timer = setTimeout(() => { if (current === job) fn(); }, ms);
    };
    function speak(i) {
      if (!synth) return finish(true);
      try {
        const u = new host.SpeechSynthesisUtterance(parts[i]);
        const voices = synth.getVoices().filter(v => /^en[-_]/i.test(v.lang) && v.localService !== false);
        const voice = voices.find(v => v.lang === (pa ? 'en-GB' : 'en-US')) || voices[0];
        if (voice) u.voice = voice;
        u.lang = voice?.lang || (pa ? 'en-GB' : 'en-US');
        u.pitch = pa ? .96 : pitch;
        u.rate = pa ? .95 : 1.04;
        u.volume = volume();
        job.talking = true;
        u.onstart = () => {
          if (current !== job) return;
          part?.(i);
          later(() => finish(true), 4500 + parts[i].length * 130);
        };
        u.onerror = () => finish(true);
        u.onend = () => {
          if (current !== job) return;
          job.talking = false;
          if (i + 1 === parts.length) finish(false);
          else later(() => speak(i + 1), parts[i].startsWith('Your arrival') ? 3000 : 650);
        };
        later(() => finish(true), 2200);
        synth.speak(u);
      } catch { finish(true); }
    }
    const clip = pa && clips.get(parts.join('|'));
    if (!clip || !sound.context) { speak(0); return current === job; }
    const ac = sound.context;
    // Don't delay a punchline if the connection is poor.
    const request = job.request = new AbortController();
    // Aborting a fetch does not cancel decodeAudioData. Give the entire
    // operation a deadline so a hung decode cannot hold the PA forever.
    function unavailable() {
      if (current !== job || request.signal.aborted) return;
      request.abort();
      speak(0);
    }
    later(unavailable, 1800);
    host.fetch(clip.file, { signal: request.signal }).then(r => {
      if (!r.ok) throw Error('No recording');
      return r.arrayBuffer();
    }).then(data => ac.decodeAudioData(data)).then(buffer => {
      if (current !== job || request.signal.aborted) return;
      if (ac.state !== 'running') return unavailable();
      const source = ac.createBufferSource();
      source.buffer = buffer;
      source.onended = () => {
        if (current !== job) return;
        later(() => { job.source = null; finish(false); }, 350);
      };
      job.source = platform(ac, source, volume());
      part?.(0);
      later(() => {
        part?.(1);
        // Some interrupted mobile contexts never dispatch ended.
        later(() => finish(true), (buffer.duration - clip.beat + 2) * 1000);
      }, (clip.beat + job.source.lead) * 1000);
    }).catch(unavailable);
    return true;
  }
  return { play, prime, stop };
}
