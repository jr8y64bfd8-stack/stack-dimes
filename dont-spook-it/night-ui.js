function createNightUI({model:m,COATS,$,getWon,onStart,onExit,onPause,onFeed}){
  const root=document.createElement('section');
  root.id='nightUI';
  root.hidden=true;
  root.setAttribute('aria-label','Night mode');
  root.innerHTML=`
    <div id="nMenu" class="nPanel">
      <svg class="nMoon" viewBox="0 0 64 20" shape-rendering="crispEdges" aria-hidden="true">
        <path fill="#ffe4a0" d="M27 1h7v2h-4v2h-2v6h2v2h2v2h7v-2h2v3h-3v2h-3v1h-8v-2h-3v-3h-2V6h2V3h3z"/>
        <path fill="#b8e7fc" d="M10 5h2v3h3v2h-3v3h-2v-3H7V8h3zM53 9h2v3h3v2h-3v3h-2v-3h-3v-2h3zM44 3h2v2h-2zM0 15h2v2H0zM62 4h2v2h-2z"/>
      </svg>
      <h2>Stand together</h2>
      <div id="nFriends" aria-label="Pick a friend" role="group"></div>
      <b id="nName"></b>
      <div id="nBond"><b id="nPower"></b><div id="nPips"></div><span id="nNeed"></span></div>
      <p id="nIntro"></p>
      <button class="go" id="nStart">Face the beast</button>
      <button id="nFeed"></button>
      <button id="nBack">Back to the start</button>
    </div>
    <div id="nFight" hidden>
      <div class="nTop nRow"><b id="nWave"></b><button id="nPause">Pause</button></div>
      <div class="nBottom">
        <b id="nCue" role="status"></b>
        <button id="nHold" class="go"></button>
      </div>
    </div>
    <div class="nPanel" id="nResult" hidden>
      <h2 id="nOutcome"></h2>
      <p id="nSummary"></p>
      <button id="nNext" class="go"></button>
      <button id="nHome">Back to the start</button>
    </div>`;
  document.body.append(root);
  const name=()=>COATS[m.coat].name;
  function choose(i){
    m.select(i);
    $('nMenu').hidden=false;
    $('nResult').hidden=$('nFight').hidden=true;
    root.querySelectorAll('[data-friend]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.friend===i)));
    $('nName').textContent=name()+' · '+m.growth(i).label;
    $('nPower').textContent='Night '+m.wave+' of 5 · Strength '+m.strength+' / '+m.required;
    $('nPips').innerHTML=Array.from({length:m.required},(_,j)=>j<m.strength?'<i class="full"></i>':'<i></i>').join('');
    $('nNeed').textContent=m.ready?'Ready to defend the woods':'Needs '+(m.required-m.strength)+' more strength';
    $('nIntro').textContent=!getWon()?'Win a daytime round and feed your new friend to get started.':
      m.ready?'Hold while the beast approaches. Lift your thumb when you see GO!':
      !m.remaining(i)?'Daily strength limit reached. More tomorrow.':
      'Regular +1, favorite +2. Up to '+m.remaining(i)+' more strength today.';
    $('nStart').hidden=!m.ready||!getWon();
    $('nFeed').textContent=getWon()?'Feed '+name():'Play the first round';
    $('nFeed').classList.toggle('go',$('nStart').hidden);
  }
  function open(){
    $('nFriends').replaceChildren();
    for(let i=0;i<getWon();i++){
      const b=document.createElement('button');
      b.dataset.friend=i;
      b.setAttribute('aria-label',COATS[i].name);
      const portrait=document.querySelector('#start [data-lv="'+i+'"] svg').cloneNode(true);
      portrait.setAttribute('aria-hidden','true');
      b.append(portrait);
      b.onclick=()=>choose(i);
      $('nFriends').append(b);
    }
    choose(m.coat<getWon()?m.coat:0);
    root.hidden=false;
  }
  let pointer=null,last='';
  const pad=$('nHold');
  function cancel(){pointer=null;m.cancel();last=''}
  pad.onpointerdown=e=>{
    if(pointer!==null||e.button!==0||m.phase!=='wait')return;
    pad.setPointerCapture(e.pointerId);
    pointer=e.pointerId;
    m.hold();
    tick();
  };
  pad.onpointerup=e=>{if(pointer===e.pointerId){pointer=null;m.release();tick()}};
  pad.onpointercancel=pad.onlostpointercapture=e=>{if(pointer===e.pointerId)cancel()};
  pad.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)m.hold()}};
  pad.onkeyup=e=>{if(e.key===' '||e.key==='Enter')m.release()};
  $('nPause').onclick=onPause;
  $('nHome').onclick=$('nBack').onclick=onExit;
  $('nFeed').onclick=()=>onFeed(m.coat);
  $('nNext').onclick=()=>{const retry=m.phase==='lost';choose(m.coat);if(retry)start()};
  function start(){
    if(!m.start())return;
    last='';
    $('nMenu').hidden=true;
    $('nFight').hidden=false;
    $('nWave').textContent=name()+' · Night '+m.wave;
    onStart();
    tick();
  }
  $('nStart').onclick=start;
  function tick(){
    if(root.hidden||$('nFight').hidden||last===m.phase)return;
    last=m.phase;
    if(last==='won'||last==='lost'){
      $('nFight').hidden=true;
      $('nResult').hidden=false;
      $('nOutcome').textContent=last==='won'?'Woods safe!':'Safe retreat';
      $('nSummary').textContent=last==='won'?name()+' drove the beast away. '+(m.wave===5?'All five nights defended!':'Night '+(m.wave+1)+' is open.'):
        (m.reason==='early'?'A little early. Wait for GO!':'A little late. Lift as soon as you see GO!')+' No strength lost.';
      $('nNext').textContent=last==='won'?'Return to camp':'Try again';
      return;
    }
    const cues={wait:['Hold to begin','Hold here'],hold:['Wait for the signal…','Keep holding'],signal:['GO!','Lift now!'],rush:[name()+' charges!',''],burst:['The beast scatters!','']};
    const [cue,action]=cues[last];
    $('nCue').textContent=cue;
    pad.textContent=action;
    pad.hidden=!action;
    pad.classList.toggle('signal',last==='signal');
  }
  return {open,tick,cancel,close(){cancel();root.hidden=true}};
}
