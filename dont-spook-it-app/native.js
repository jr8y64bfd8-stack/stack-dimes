/* iPhone app only. Keeps a second copy of the saves in the app's own storage,
   because iOS can clear a web view's storage when the phone runs low on space. */
(()=>{
  const store=window.Capacitor?.Plugins?.Preferences;
  if(!store)return;
  const ours=k=>typeof k==='string'&&k.startsWith('spook-'),mine=()=>Object.keys(localStorage).filter(ours),write=Storage.prototype.setItem;
  let ready=mine().length>0;
  const copy=k=>store.set({key:k,value:localStorage.getItem(k)??''}).catch(()=>{});
  Storage.prototype.setItem=function(k,v){write.call(this,k,v);if(ready&&this===localStorage&&ours(k))copy(k)};
  if(ready){mine().forEach(copy);return}
  /* Nothing here: a first launch, or the phone cleared it. Put the copy back if there is one */
  store.keys().then(async({keys})=>{
    const saved=keys.filter(ours);
    if(!saved.length){ready=true;mine().forEach(copy);return}
    for(const k of saved){const{value}=await store.get({key:k});if(value!=null)write.call(localStorage,k,value)}
    location.reload();
  }).catch(()=>{ready=true});
})();
