// small things every test needs. A test that throws prints FAIL and the whole run exits with 1
export const dice = seed => { Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const SEED = +(process.env.SEED || 1), QUICK = !!process.env.QUICK; // QUICK: fewer runs of everything, for breaks.mjs
// lets a test load the files that draw things: they ask for 'three', and here there's no page to say where that is
export async function withThree() {
  const M = await import('node:module'), at = new URL('../vendor/three.module.min.js', import.meta.url).href;
  if (M.registerHooks) M.registerHooks({ resolve: (name, ctx, next) => name === 'three' ? { url: at, shortCircuit: true } : next(name, ctx) });
  else M.register('data:text/javascript,' + encodeURIComponent(`export const resolve=(n,c,next)=>n==='three'?{url:${JSON.stringify(at)},shortCircuit:true}:next(n,c);`));
  return import('three');
}
export function suite() {
  let ran = 0, bad = 0; const only = process.env.ONLY;
  return {
    test(name, f) {
      if (only && !name.toLowerCase().includes(only.toLowerCase())) return; ran++; const t0 = Date.now();
      try { const note = f(); console.log('ok  ', name + (note ? '  (' + note + ')' : ''), Date.now() - t0 > 3000 ? Math.round((Date.now() - t0) / 1000) + ' s' : ''); }
      catch (e) { bad++; process.exitCode = 1; console.log('FAIL', name + '\n       ' + String(e.message).split('\n').slice(0, 6).join('\n       ')); if (process.env.STACK) console.log(e.stack); }
    },
    end() { console.log(bad ? `${bad} of ${ran} failed` : `all ${ran} passed`); if (!ran) { console.log('FAIL nothing ran'); process.exitCode = 1; } }
  };
}

export const mutationCaught = result => Number.isInteger(result.code) && result.code > 0;
