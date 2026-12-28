import { START } from './recordings.js';
// She waits for the ding-dong. Talking over it is what made her hard to follow.
export const CHIME = 1.1;
// Only approved recordings play. Unrecorded lines stay in captions.
export function makeSpeech(sound, settings, clips = new Map(), host = globalThis) {
  let current;
  const volume = () => settings.muteVoice ? 0 : settings.voice * Math.min(1.5, settings.vol / .6);
  function stop() {
    const job = current;
    current = null;
    if (!job) return;
    clearTimeout(job.timer);
    job.unlisten?.();
    job.request?.abort();
    if (job.source) job.source.stop();
  }
  function play(parts, { fallback, part, done, chime } = {}) {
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
    const ac = sound.context, from = ac.currentTime + (chime ? CHIME : 0);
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
      const gain = ac.createGain(), at = Math.max(from, ac.currentTime), wait = at - ac.currentTime;
      gain.gain.value = volume();
      source.connect(gain).connect(ac.destination);
      source.start(at);
      job.source = { stop() { gain.disconnect(); source.stop(); } };
      // An interrupted mobile context can stop advancing while timers still run.
      const interrupted = () => {
        if (ac.state === 'running') return false;
        finish(true);
        return true;
      };
      ac.addEventListener?.('statechange', interrupted);
      job.unlisten = () => ac.removeEventListener?.('statechange', interrupted);
      later(() => {
        if (interrupted()) return;
        part?.(0);
        later(() => {
          if (interrupted()) return;
          part?.(1);
          // Some interrupted mobile contexts never dispatch ended.
          later(() => finish(true), (buffer.duration - clip.beat + 2) * 1000);
        }, (clip.beat - START) * 1000);
      }, (wait + START) * 1000);
    }).catch(unavailable);
    return true;
  }
  return { play, stop };
}
