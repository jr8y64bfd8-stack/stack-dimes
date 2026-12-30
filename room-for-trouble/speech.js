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
      let next=0;
      function reveal(i) {
        while(next<=i && current===job) {
          const half=next++;
          part?.(half);
        }
      }
      source.onended = () => {
        if (current !== job) return;
        reveal(1);
        if (current===job) later(() => { job.source = null; finish(false); }, 350);
      };
      const gain = ac.createGain(), at = Math.max(from, ac.currentTime);
      gain.gain.value = volume();
      source.connect(gain).connect(ac.destination);
      source.start(at);
      job.source = { stop() { gain.disconnect(); source.stop(); } };
      // An interrupted mobile context can stop advancing while timers still run.
      const interrupted = () => {
        if (ac.state === 'running') return false;
        if (ac.currentTime>=at+(clip.end ?? buffer.duration)) {
          reveal(1);
          finish(false);
        } else finish(true);
        return true;
      };
      ac.addEventListener?.('statechange', interrupted);
      job.unlisten = () => ac.removeEventListener?.('statechange', interrupted);
      // Timers only wake us up. Anchor both cues to the same audio sample clock.
      let lastClock = ac.currentTime, lastProgress = performance.now();
      function cue(i, offset) {
        if (interrupted()) return;
        const now = ac.currentTime;
        if (now > lastClock) {
          lastClock = now;
          lastProgress = performance.now();
        }
        // The device can play slowly under load. Only give up on a stalled
        // clock or a missing ended event after the buffer should have ended.
        if (now>=at+buffer.duration) { reveal(1); return finish(false); }
        if (performance.now() - lastProgress >= 2000) return finish(true);
        const remaining = at + offset - now;
        if (remaining > 0 || i === 2) {
          return later(() => cue(i, offset), Math.min(2000, Math.max(i === 2 ? 250 : 5, remaining * 1000)));
        }
        reveal(i);
        if (current !== job) return;
        if (i === 0) cue(1, clip.beat);
        else cue(2, buffer.duration);
      }
      cue(0, START);
    }).catch(unavailable);
    return true;
  }
  return { play, stop };
}
