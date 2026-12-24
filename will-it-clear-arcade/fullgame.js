// The Full Game. Arcade and Daily Run are free; one purchase opens Road Trip, Beam Rush, Quick Call
// and Bridge Duel for good. The purchase only exists in the iPhone and iPad app: window.ClearNative.store
// comes from will-it-clear-app/native.js and FullGamePlugin.swift, and Apple keeps the record of who paid.
// On the web every mode stays open until STORE_URL is set (the day the app is out). Then the web
// version shows the same locks, with a link to the App Store instead of a Buy button.
export const STORE_URL='';
export const PAID={trip:'Road Trip',rush:'Beam Rush',quick:'Quick Call',duel:'Bridge Duel'};
const KEY='will-it-clear.full';
const SAY={offline:'Can’t reach the App Store. Check your signal and try again.',
  none:'No purchase found on this Apple Account.',
  pending:'Waiting on an OK from your family. It opens by itself when that comes through.',
  unavailable:'The App Store isn’t selling it right now. Try again later.',
  failed:'That didn’t go through. You weren’t charged. Try again.'};
const $=id=>document.getElementById(id);

export function createFullGame({onChange=()=>{},onPrice=()=>{},onUnlock=()=>{}}={}){
  const store=window.ClearNative?.store||null;
  // Tests point this at a pretend address to see the web version's locks.
  const storeUrl=typeof window.WIC_STORE_URL==='string'?window.WIC_STORE_URL:STORE_URL;
  const remembered=()=>{try{return localStorage.getItem(KEY)==='1';}catch{return false;}};
  let owned=store?remembered():!storeUrl,price='',busy=false,after=null;
  const dlg=$('full');

  // owned = paid for. refunded = Apple gave the money back. Anything else leaves it the way it was,
  // so a bad signal never takes away what somebody bought.
  function settle(r={}){
    const was=owned;
    if(r.owned){owned=true;try{localStorage.setItem(KEY,'1');}catch{}}
    else if(r.refunded){owned=false;try{localStorage.removeItem(KEY);}catch{}}
    if(owned!==was)onChange(owned);
    return owned;
  }
  const say=t=>{$('full-say').textContent=t||'';};
  function label(){
    $('full-buy-label').textContent=busy?'Talking to the App Store…':price?'Unlock for '+price:'Unlock the Full Game';
    $('full-buy').disabled=busy;$('full-restore').disabled=busy;
  }
  // Whether it's paid for answers at once; the price comes from the App Store and can take a while.
  async function refresh(){
    if(!store)return owned;
    if(!price)store.price?.().then(r=>{if(r?.price&&r.price!==price){price=r.price;if(dlg.open)label();onPrice(price);}}).catch(()=>{});
    try{settle(await store.status());}catch{}
    if(dlg.open)label();
    return owned;
  }
  function paid(){
    const go=after;after=null;
    busy=false;label();say('');
    if(dlg.open)dlg.close();
    onUnlock();
    if(go)go();
  }
  async function run(ask,nothing){
    if(busy||!store)return;
    busy=true;label();say('');
    let text='';
    try{
      const r=await ask();
      if(settle(r))return paid();
      text=r?.state==='pending'?SAY.pending:r?.state==='cancelled'?'':nothing?SAY[nothing]:'';
    }catch(e){
      dlg.dataset.error=String(e?.code||'')+' '+String(e?.message||e);
      text=SAY[e?.code]||(/offline|network|internet/i.test(String(e?.message))?SAY.offline:SAY.failed);
    }
    busy=false;label();say(text);
  }
  function open(mode,then){
    after=then||null;
    const what=PAID[mode];
    $('full-lead').textContent=(what?what+' is part of the Full Game. ':'')+'Arcade and Daily Run are free. One purchase opens the rest for good.';
    $('full-buy').hidden=!store;$('full-restore').hidden=!store;
    const link=$('full-store');link.hidden=!!store||!storeUrl;if(!link.hidden)link.href=storeUrl;
    busy=false;label();say('');
    if(!dlg.open)dlg.showModal();
    refresh();
  }
  $('full-buy').addEventListener('click',()=>run(()=>store.buy()));
  $('full-restore').addEventListener('click',()=>run(()=>store.restore(),'none'));
  $('full-later').addEventListener('click',()=>{after=null;dlg.close();});
  dlg.addEventListener('close',()=>{after=null;});
  // A purchase can finish later: a parent says yes, or it was bought on another device. Apple can also refund it.
  store?.onChange?.(s=>{if(settle(s)&&dlg.open)paid();});
  refresh();

  const locked=mode=>!owned&&Object.hasOwn(PAID,mode);
  return {
    owned:()=>owned,
    locked,
    // True when there's something to sell here: in the app, or on the web once the app is out.
    offer:()=>!owned&&(!!store||!!storeUrl),
    price:()=>price,
    // Runs go() if the mode is open; otherwise shows the Full Game and runs go() after a purchase.
    gate(mode,go){if(!locked(mode))return go();open(mode,go);},
    open,refresh
  };
}
