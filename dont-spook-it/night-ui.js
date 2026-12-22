/* Night camp: pick a friend and a night, feed, go. The night itself is hunt.js */
function createNightUI({model:m,COATS,BEASTS,$,getWon,onPick,onStart,onExit,onFeed}){
  const root=document.createElement('section');
  root.id='nightUI';
  root.hidden=true;
  root.setAttribute('aria-label','Night camp');
  root.innerHTML=`
    <div id="nMenu" class="nPanel">
      <div id="nFriends" aria-label="Pick a friend" role="group"></div>
      <div id="nNights" aria-label="Pick a night" role="group"></div>
      <h2 id="nBeast"></h2>
      <p id="nTip"></p>
      <div id="nBond"><b id="nPower"></b><div id="nPips"></div></div>
      <p id="nIntro"></p>
      <button class="go" id="nStart"></button>
      <div class="nRow"><button id="nFeed"></button><button id="nBack">Back</button></div>
    </div>`;
  document.body.append(root);
  const name=()=>COATS[m.coat].name;
  function paint(){
    const won=getWon(),beast=BEASTS[m.wave-1],held=m.pet.wins>=m.wave;
    root.querySelectorAll('[data-friend]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.friend===m.coat)));
    $('nNights').hidden=!won;
    $('nNights').innerHTML=[1,2,3,4,5].map(n=>{const open=n<=m.pet.wins+1,done=n<=m.pet.wins;return`<button data-night="${n}" ${open?'':'disabled'} aria-pressed="${n===m.wave}" aria-label="Night ${n}${done?', won':open?'':', locked'}" class="${done?'done':''}">${n}</button>`}).join('');
    $('nBeast').textContent=won?beast.name:'Night camp';
    $('nTip').textContent=won?beast.tip:'Win a daytime round first. Your new friend will stand guard with you.';
    $('nBond').hidden=!won;
    $('nPower').textContent=m.ready?name()+' is strong enough':name()+' needs '+(m.required-m.strength)+' more strength';
    $('nPips').innerHTML=Array.from({length:m.required},(_,j)=>j<m.strength?'<i class="full"></i>':'<i></i>').join('');
    $('nIntro').textContent=!won||m.ready?(held&&won?'Already won. Play it again any time.':''):!m.remaining(m.coat)?'No more strength today. Come back tomorrow.':'A snack is +1, its favorite is +2.';
    $('nStart').hidden=!won||!m.ready;
    $('nStart').textContent='Start night '+m.wave;
    $('nFeed').textContent=won?'Feed '+name():'Play the first round';
    $('nFeed').classList.toggle('go',$('nStart').hidden);
  }
  function open(night){
    $('nFriends').replaceChildren();
    for(let i=0;i<getWon();i++){
      const b=document.createElement('button');
      b.dataset.friend=i;
      b.setAttribute('aria-label',COATS[i].name);
      const portrait=document.querySelector('#start [data-lv="'+i+'"] svg').cloneNode(true);
      portrait.setAttribute('aria-hidden','true');
      b.append(portrait);
      b.onclick=()=>{m.select(i);paint();onPick(i)};
      $('nFriends').append(b);
    }
    m.select(m.coat<getWon()?m.coat:0);
    if(night)m.choose(night);
    paint();
    root.hidden=false;
    onPick(m.coat);
  }
  $('nNights').onclick=e=>{const b=e.target.closest('button[data-night]');if(b&&!b.disabled){m.choose(+b.dataset.night);paint()}};
  $('nBack').onclick=onExit;
  $('nFeed').onclick=()=>onFeed(m.coat);
  $('nStart').onclick=()=>{root.hidden=true;onStart(m.coat,m.wave)};
  return {open,close(){root.hidden=true},get isOpen(){return !root.hidden}};
}
