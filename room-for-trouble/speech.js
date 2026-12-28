import { platform } from './platform.js';
// Only approved recordings play. Unrecorded lines stay in captions.
export function makeSpeech(sound, settings, clips = new Map(), host = globalThis) {
  let current;
  const volume = () => settings.muteVoice ? 0 : settings.voice * Math.min(1.5, settings.vol / .6);
  function stop() {
    const job = current;
    current = null;
    if (!job) return;
    clearTimeout(job.timer);
    job.request?.abort();
    if (job.source) job.source.stop();
  }
  function play(parts, { fallback, part, done } = {}) {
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
    const clip = clips.get(parts.join('|'));
    if (!volume() || !clip || !sound.context) { finish(true); return false; }
    const ac = sound.context;
    // Don't delay a punchline if the connection is poor.
    const request = job.request = new AbortController();
    // Aborting a fetch does not cancel decodeAudioData. Give the entire
    // operation a deadline so a hung decode cannot hold the PA forever.
    function unavailable() {
      if (current !== job || request.signal.aborted) return;
      request.abort();
      finish(true);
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
  return { play, stop };
}
