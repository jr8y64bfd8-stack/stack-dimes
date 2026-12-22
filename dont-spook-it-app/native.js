/* iPhone app only. iOS can clear a web view's storage when the phone runs low on space, so the app keeps a second copy.
   Put missing keys back before the game reads its saves. Anything still here wins over the copy. */
window.spookRestore=(()=>{
  const store=window.Capacitor?.Plugins?.Preferences;
  if(!store)return Promise.resolve();
  const ours=k=>typeof k==='string'&&k.startsWith('spook-');
  const write=Storage.prototype.setItem;
  const copy=key=>store.set({key,value:localStorage.getItem(key)}).catch(()=>{});
  let gaveUp=false;
  const restore=(async()=>{
    try{
      const {keys}=await store.keys();
      for(const key of keys.filter(ours)){
        if(localStorage.getItem(key)!==null)continue;
        const {value}=await store.get({key});
        if(gaveUp)return;
        if(value!=null)write.call(localStorage,key,value);
      }
    }catch{ /* Local saves still work without the copy. */ }
    if(gaveUp)return;
    Object.keys(localStorage).filter(ours).forEach(copy);
    Storage.prototype.setItem=function(key,value){
      write.call(this,key,value);
      if(this===localStorage&&ours(key))copy(key);
    };
  })();
  /* Never leave a player on a dead title screen. If the copy doesn't answer, start without it,
     and don't write over it this time either. */
  return Promise.race([restore,new Promise(done=>setTimeout(()=>{gaveUp=true;done()},2500))]);
})();
