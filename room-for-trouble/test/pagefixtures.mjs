// Both test walls are vertical. The view quaternion sends local +Z to the normal.
export function wallDoor(S,c,n) {
  const u=[0,1,0];
  return {c,n,u,r:S.cross(u,n),q:S.viewQuat(Math.atan2(n[0],n[2]),0),t:0};
}
export function worldText(world) {
  return JSON.stringify({album:{stamps:{},chain:0,best:null},...world},(_,v)=>
    !v || typeof v!=='object' || Array.isArray(v) ? v :
      Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])));
}

// A new stop is loaded synchronously. The benchmark subtracts this interval,
// so our synthetic frame clock must include it exactly once.
export function tourStep(t, now, clock = () => performance.now()) {
  const before = t.s, start = clock();
  t.trial().step(now);
  const load = before === t.s ? 0 : clock() - start;
  return now + 45 + load;
}

export function portraitMapReady(view) {
  return view.innerWidth < view.innerHeight &&
    view.document.querySelector('.tiles')?.style.getPropertyValue('--per') === '5';
}
