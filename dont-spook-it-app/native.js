/* Restore missing keys before the game reads saves. Surviving local values win. */
window.spookRestore=(async()=>{
  const store=window.Capacitor?.Plugins?.Preferences;
  if(!store)return;
  const ours=k=>typeof k==='string'&&k.startsWith('spook-');
  const write=Storage.prototype.setItem;
  const copy=key=>store.set({key,value:localStorage.getItem(key)}).catch(()=>{});
  try{
    const {keys}=await store.keys();
    for(const key of keys.filter(ours)){
      if(localStorage.getItem(key)!==null)continue;
      const {value}=await store.get({key});
      if(value!=null)write.call(localStorage,key,value);
    }
    await Promise.all(Object.keys(localStorage).filter(ours).map(copy));
  }catch{ /* Local saves remain usable if Preferences is unavailable. */ }
  Storage.prototype.setItem=function(key,value){
    write.call(this,key,value);
    if(this===localStorage&&ours(key))copy(key);
  };
})();
