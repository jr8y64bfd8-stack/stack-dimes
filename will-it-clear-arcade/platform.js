// Device preferences are shared across runs, including completed modes.
const MIX_KEY='will-it-clear.mix.v1';
export function readMix(){
  let raw;
  try{raw=JSON.parse(localStorage.getItem(MIX_KEY));}catch{}
  const percent=n=>Number.isInteger(n)&&n>=0&&n<=100?n:100;
  return {music:percent(raw?.music),effects:percent(raw?.effects)};
}
export function writeMix(mix){
  try{localStorage.setItem(MIX_KEY,JSON.stringify(mix));}catch{}
}

// A bundled WKWebView can inject a native adapter. Safari lacks Web Vibration.
let lastTick=-Infinity;
export function haptic(kind){
  if(document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(kind==='tick'){
    const now=performance.now();
    if(now-lastTick<65)return;
    lastTick=now;
  }
  try{
    if(window.ClearNative?.haptic)window.ClearNative.haptic(kind);
    else navigator.vibrate?.({tick:4,impact:48,bonk:30,perfect:[12,35,18],miss:[30,50,30],warning:[55,40,55]}[kind]);
  }catch{} // Feedback must never interrupt a turn.
}
