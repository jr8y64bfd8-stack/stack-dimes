/* Night camp: who stands guard tonight, and are they strong enough. The night itself is hunt.js */
function createNightUI({night:m,journey,Journey,CHARMS,COATS,BEASTS,$,getWon,helpOf,extraOf,charm,onPick,onStart,onExit,onFeed}){
  const root=document.createElement('section');
  root.id='nightUI';
  root.hidden=true;
  root.setAttribute('aria-label','Night camp');
  root.innerHTML=`
    <div id="nMenu" class="nPanel">
      <p id="nWhen"></p>
      <h2 id="nBeast"></h2>
      <p id="nTip"></p>
      <div id="nFriends" aria-label="Who stands guard" role="group"></div>
      <div id="nBond"><b id="nPower"></b><p id="nHelp"></p><div id="nBar" aria-hidden="true"><i></i><s></s></div><p id="nIntro"></p><div id="nFx"></div></div>
      <p id="nBoard"></p>
      <button class="go" id="nStart"></button>
      <div class="nRow"><button id="nFeed"></button><button id="nBack">Back</button></div>
    </div>`;
  document.body.append(root);
  let n=1;
  const name=()=>COATS[m.coat].name;
  function paint(){
    const no=Journey.beast(n),beast=BEASTS[no-1],need=Journey.need(n),help=helpOf(m.coat,n),have=m.strength+extraOf(m.coat,n),again=n<journey.day,edge=have/need,seen=m.count(no);
    root.querySelectorAll('[data-friend]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.friend===m.coat)));
    $('nWhen').textContent='Night '+n+(again?', again':'');
    $('nBeast').textContent=beast.name;
    $('nTip').textContent=(n>5?'It came back meaner. ':'')+beast.tip;
    $('nPower').textContent=`${name()}: ${have} strength`;
    /* where the extra comes from */
    $('nHelp').innerHTML=help.map(h=>`<span>${h.knack?'<i></i>':''}+${h.n} ${h.why}</span>`).join('');
    $('nIntro').textContent=edge>=1.5?`More than ready. ${need} would do.`:edge>=1?'Ready for this one.':`${need} would be safer. ${edge<.6?'This will be rough.':'You can still try.'}`;
    $('nBond').dataset.ready=edge>=1;
    /* The mark is what tonight asks for. Up to twice that still helps, so the bar keeps going */
    $('nBar').firstElementChild.style.transform=`scaleX(${Math.min(1,edge/2)})`;
    /* What that strength does, next to a friend nobody ever fed */
    const k=Math.max(-.6,Math.min(1,edge-1)),calm=(1.12/(1-.2*k)-1)*100,hide=(1.3/(1-(k>0?.4:.5)*k)-1)*100;
    $('nFx').innerHTML=calm<1?'':`<span>${Math.round(calm)}% calmer</span><span>${Math.round(hide)}% harder to notice</span>`;
    /* The board, once the first five are done */
    $('nBoard').innerHTML=journey.saved?`${charm(CHARMS[no-1].id,seen===5)}<span>${seen===5?'Everybody has beaten it.':m.met(m.coat,no)?`${name()} has beaten it. ${5-seen===1?"One friend hasn't":5-seen+" friends haven't"}.`:`${name()} hasn't beaten it yet. ${seen} of 5 have.`}</span>`:'';
    $('nStart').textContent='Stand guard with '+name();
    $('nFeed').textContent='Feed '+name();
  }
  function open(night){
    n=night;
    $('nFriends').replaceChildren();
    for(let i=0;i<getWon();i++){
      const b=document.createElement('button');
      b.dataset.friend=i;
      const portrait=document.querySelector('#start [data-lv="'+i+'"] svg').cloneNode(true);
      portrait.setAttribute('aria-hidden','true');
      const s=document.createElement('small'),extra=extraOf(i,n);s.textContent=m.team[i].strength+extra;
      /* a star for a knack, a check for a beast it has already beaten */
      const knack=Journey.help(n,i).some(h=>h.knack);b.dataset.knack=knack;b.dataset.beat=journey.saved&&m.met(i,Journey.beast(n));
      b.setAttribute('aria-label',`${COATS[i].name}, ${m.team[i].strength+extra} strength tonight${knack?', has a knack for this one':''}${b.dataset.beat==='true'?', has beaten it before':''}`);
      b.append(portrait,s);
      b.onclick=()=>{m.select(i);paint();onPick(i)};
      $('nFriends').append(b);
    }
    /* Whoever is best for this beast steps forward, unless you already picked someone tonight */
    if(!m.chosen||m.coat>=getWon())m.select(m.strongest(getWon(),i=>extraOf(i,n)));
    paint();
    root.hidden=false;
    onPick(m.coat);
  }
  $('nFriends').addEventListener('click',()=>{m.chosen=true});
  $('nBack').onclick=onExit;
  $('nFeed').onclick=()=>{m.chosen=true;onFeed(m.coat)};
  $('nStart').onclick=()=>{root.hidden=true;onStart(m.coat,n)};
  return {open,close(){root.hidden=true},get isOpen(){return !root.hidden},get night(){return n}};
}
