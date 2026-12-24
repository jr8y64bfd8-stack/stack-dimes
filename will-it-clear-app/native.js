/* iPhone and iPad app only. build-web.mjs puts this first in index.html and takes out the game's own
   module tag: this file starts the game itself, once the saves are back in place.
   window.ClearNative is what the game looks for (platform.js and app.js). */
(()=>{
  const cap=window.Capacitor,plugins=cap?.Plugins||{};
  const ours=k=>typeof k==='string'&&k.startsWith('will-it-clear.');

  /* Vibration. The game asks for six kinds; each gets the iPhone feel that matches it. */
  const Haptics=plugins.Haptics;
  const FEEL={tick:['impact','LIGHT'],bonk:['impact','MEDIUM'],impact:['impact','HEAVY'],
    perfect:['notification','SUCCESS'],miss:['notification','ERROR'],warning:['notification','WARNING']};
  function haptic(kind){
    const f=FEEL[kind];if(!Haptics||!f)return;
    (f[0]==='impact'?Haptics.impact({style:f[1]}):Haptics.notification({type:f[1]})).catch(()=>{});
  }

  /* Sharing. Use the web view's own share sheet when it has one (it can send the score picture too);
     otherwise the Share plugin sends the words and the link. */
  const Share=plugins.Share;
  if(!navigator.share&&Share){
    navigator.share=data=>Share.share({title:data?.title,text:data?.text,url:data?.url,dialogTitle:'Share your score'})
      .then(()=>{},e=>{throw Object.assign(new Error(String(e?.message||e)),{name:/cancel/i.test(String(e?.message||e))?'AbortError':'Error'});});
    navigator.canShare=data=>!data?.files;
  }

  /* A second copy of the saves. iOS can clear a web view's storage when the device runs low on space.
     Missing keys come back before the game reads them; anything still in local storage wins. */
  const Prefs=plugins.Preferences;
  const write=Storage.prototype.setItem;
  let gaveUp=false;
  const restore=(async()=>{
    if(!Prefs)return;
    try{
      const {keys}=await Prefs.keys();
      for(const key of keys.filter(ours)){
        if(localStorage.getItem(key)!==null)continue;
        const {value}=await Prefs.get({key});
        if(gaveUp)return;
        if(value!=null)write.call(localStorage,key,value);
      }
    }catch{ /* Local saves still work without the copy. */ }
    if(gaveUp)return;
    /* Copies go out in small batches, not on every write: the game saves often while you play. */
    const dirty=new Set(Object.keys(localStorage).filter(ours));
    let timer=0;
    const flush=()=>{clearTimeout(timer);timer=0;for(const key of dirty){const value=localStorage.getItem(key);if(value!==null)Prefs.set({key,value}).catch(()=>{});}dirty.clear();};
    Storage.prototype.setItem=function(key,value){
      write.call(this,key,value);
      if(this===localStorage&&ours(key)){dirty.add(key);if(!timer)timer=setTimeout(flush,1500);}
    };
    /* A removed save goes from the copy too, or the next launch would bring it back (a refunded Full Game, say). */
    const drop=Storage.prototype.removeItem;
    Storage.prototype.removeItem=function(key){
      drop.call(this,key);
      if(this===localStorage&&ours(key)){dirty.delete(key);Prefs.remove({key}).catch(()=>{});}
    };
    addEventListener('pagehide',flush);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});
    flush();
  })();
  /* Never leave a player on a dead screen: if the copy doesn't answer, start without it. */
  const restored=Promise.race([restore,new Promise(done=>setTimeout(()=>{gaveUp=true;done();},2500))]);

  /* Age range, where the law asks for it (see AgeSignal.swift). Resolves to {kid:true} when cartoon
     blood should stay off. Never blocks the game, and the answer isn't saved. */
  const AgeSignal=plugins.AgeSignal||cap?.registerPlugin?.('AgeSignal');
  const ageGate=(AgeSignal?AgeSignal.check():Promise.resolve({status:'unavailable'}))
    .then(r=>({...r,kid:r?.status==='declined'||(r?.status==='sharing'&&r.upper!=null&&r.upper<13)}))
    .catch(e=>({status:'error',message:String(e?.message||e),kid:false}));

  /* The Full Game purchase (FullGamePlugin.swift). fullgame.js in the game shows the screen and the locks. */
  const FullGame=plugins.FullGame||cap?.registerPlugin?.('FullGame');
  const store=FullGame?{status:()=>FullGame.status(),price:()=>FullGame.price(),buy:()=>FullGame.buy(),restore:()=>FullGame.restore(),
    onChange:cb=>FullGame.addListener('change',cb)}:null;

  window.ClearNative={haptic,ageGate,restored,store};

  const domReady=new Promise(done=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',done,{once:true}):done());
  Promise.all([restored,domReady]).then(()=>import('./app.js')).catch(e=>{
    console.error('Game failed to start: '+(e?.stack||e));
    document.body.insertAdjacentHTML('beforeend','<p style="position:fixed;inset:auto 16px 40px;padding:14px;border-radius:10px;background:#22104a;color:#fff2d2;font:16px system-ui;text-align:center">The game didn’t start. Close the app and open it again.</p>');
  });
})();
