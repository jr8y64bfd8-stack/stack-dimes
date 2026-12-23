/* Night camp: who stands guard tonight, and are they strong enough. The night itself is hunt.js */
function createNightUI({night:m,journey,Journey,COATS,BEASTS,$,getWon,onPick,onStart,onExit,onFeed}){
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
      <div id="nBond"><b id="nPower"></b><div id="nBar" aria-hidden="true"><i></i></div><p id="nIntro"></p></div>
      <button class="go" id="nStart"></button>
      <div class="nRow"><button id="nFeed"></button><button id="nBack">Back</button></div>
    </div>`;
  document.body.append(root);
  let n=1;
  const name=()=>COATS[m.coat].name;
  function paint(){
    const beast=BEASTS[Journey.beast(n)-1],need=Journey.need(n),have=m.strength,again=n<journey.day,edge=have/need;
    root.querySelectorAll('[data-friend]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.friend===m.coat)));
    $('nWhen').textContent='Night '+n+(again?', again':'');
    $('nBeast').textContent=beast.name;
    $('nTip').textContent=(n>5?'It came back meaner. ':'')+beast.tip;
    $('nPower').textContent=`${name()}: ${have} strength`;
    $('nIntro').textContent=edge>=1.5?`More than ready. ${need} would do.`:edge>=1?'Ready for this one.':`${need} would be safer. ${edge<.6?'This will be rough.':'You can still try.'}`;
    $('nBond').dataset.ready=edge>=1;
    $('nBar').firstElementChild.style.transform=`scaleX(${Math.min(1,edge)})`;
    $('nStart').textContent='Stand guard with '+name();
    $('nFeed').textContent='Feed '+name();
  }
  function open(night){
    n=night;
    $('nFriends').replaceChildren();
    for(let i=0;i<getWon();i++){
      const b=document.createElement('button');
      b.dataset.friend=i;
      b.setAttribute('aria-label',`${COATS[i].name}, ${m.team[i].strength} strength`);
      const portrait=document.querySelector('#start [data-lv="'+i+'"] svg').cloneNode(true);
      portrait.setAttribute('aria-hidden','true');
      const s=document.createElement('small');s.textContent=m.team[i].strength;
      b.append(portrait,s);
      b.onclick=()=>{m.select(i);paint();onPick(i)};
      $('nFriends').append(b);
    }
    /* Your strongest friend steps forward, unless you already picked someone tonight */
    if(!m.chosen||m.coat>=getWon())m.select(m.strongest(getWon()));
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
