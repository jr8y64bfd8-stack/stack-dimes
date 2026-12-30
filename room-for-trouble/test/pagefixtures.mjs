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
