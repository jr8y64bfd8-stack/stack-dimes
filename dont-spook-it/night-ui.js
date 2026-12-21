// The daytime den supplies the same portraits and custom names.
function createNightUI({model:m,COATS,$,getWon,hearts,onStart,onExit,onPause}){
  const root=document.createElement('section');
  root.id='nightUI';
  root.hidden=true;
  root.setAttribute('aria-label','Night mode');
  const stats=['strength','vitality','instinct'];
  root.innerHTML=`
    <div id="nMenu" class="nPanel">
      <svg class="nMoon" viewBox="0 0 64 20" shape-rendering="crispEdges" aria-hidden="true">
        <path fill="#ffe4a0" d="M27 1h7v2h-4v2h-2v6h2v2h2v2h7v-2h2v3h-3v2h-3v1h-8v-2h-3v-3h-2V6h2V3h3z"/>
        <path fill="#b8e7fc" d="M10 5h2v3h3v2h-3v3h-2v-3H7V8h3zM53 9h2v3h3v2h-3v3h-2v-3h-3v-2h3zM44 3h2v2h-2zM0 15h2v2H0zM62 4h2v2h-2z"/>
      </svg>
      <h2>Night watch</h2>
      <p id="nIntro"></p>
      <div id="nFriends" aria-label="Pick a defender" role="group"></div>
      <b id="nName"></b>
      <p id="nBond"></p>
      <div id="nUpgrade">
        <b id="nPoints" aria-live="polite"></b>
        <div class="nRow">${stats.map((key,i)=>`<button data-stat="${key}">${['Strength','Vitality','Instinct'][i]}<small>${['Damage','Health','Recharge'][i]}</small><b></b></button>`).join('')}</div>
      </div>
      <p>Your friend attacks automatically. Dodge on the warning and use your special when ready.</p>
      <button class="go" id="nStart">Defend the woods</button>
      <button id="nBack">Back to the start</button>
    </div>
    <div id="nFight" hidden>
      <div class="nTop">
        <div class="nRow"><b id="nWave"></b><button id="nPause">Pause</button></div>
        <div class="nRow">
          <label><span id="nHero"></span><progress id="nLife"></progress></label>
          <label>Feral beast<progress id="nEnemy"></progress></label>
        </div>
      </div>
      <div class="nBottom">
        <b id="nCue" role="status"></b>
        <div class="nRow"><button id="nDodge" class="go alt"></button><button id="nSpecial" class="go"></button></div>
      </div>
    </div>
    <div class="nPanel" id="nResult" hidden>
      <h2 id="nOutcome"></h2>
      <p id="nSummary"></p>
      <button id="nNext" class="go">Choose upgrades</button>
      <button id="nHome">Back to the start</button>
    </div>`;
  document.body.append(root);
  const write=(e,s)=>{if(e.textContent!==s)e.textContent=s};
  let startPoints=0;
  function refresh(){
    root.querySelectorAll('[data-friend]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===m.coat)));
    $('nName').textContent=COATS[m.coat].name+' · '+m.specialName;
    $('nBond').textContent=Math.round(m.hearts*10)/10+' hearts · '+m.maxHp+' HP · '+m.damage+' attack. '+m.specialHint;
    $('nPoints').textContent=m.points?m.points+(m.points===1?' point':' points')+' · Tap to upgrade':'Each beast defeated earns 1 point';
    root.querySelectorAll('[data-stat]').forEach(el=>{
      const value=m.stats[el.dataset.stat];
      el.disabled=!m.points||value>=5;
      el.querySelector('b').textContent=value>=5?'Max':value+' / 5'+(el.disabled?'':' +');
    });
  }
  function choose(i){
    m.select(i,hearts(i));
    $('nMenu').hidden=false;
    $('nFight').hidden=$('nResult').hidden=true;
    refresh();
  }
  function open(){
    const won=getWon();
    $('nIntro').textContent=won?'Choose a friend to face three beasts.':'Bramble will help. Befriend more animals in Play to bring them here.';
    $('nFriends').replaceChildren();
    for(let i=0;i<Math.max(1,won);i++){
      const b=document.createElement('button');
      b.dataset.friend=i;
      b.setAttribute('aria-label',COATS[i].name);
      const portrait=document.querySelector('#start [data-lv="'+i+'"] svg')?.cloneNode(true);
      if(portrait){
        if(!won)portrait.querySelectorAll('rect').forEach(r=>{r.setAttribute('fill','#f8c396');r.setAttribute('opacity','1')});
        portrait.setAttribute('aria-hidden','true');b.append(portrait)}
      else b.textContent=COATS[i].kind;
      b.onclick=()=>choose(i);
      $('nFriends').append(b);
    }
    choose(m.coat<won?m.coat:0);
    root.hidden=false;
  }
  $('nBack').onclick=$('nHome').onclick=onExit;
  $('nNext').onclick=()=>choose(m.coat);
  $('nPause').onclick=onPause;
  root.querySelectorAll('[data-stat]').forEach(b=>b.onclick=()=>{m.upgrade(b.dataset.stat);refresh()});
  $('nStart').onclick=()=>{
    startPoints=m.points;
    m.start();
    $('nMenu').hidden=true;
    $('nFight').hidden=false;
    $('nHero').textContent=COATS[m.coat].name;
    onStart();
    tick();
  };
  for(const [id,method] of [['nSpecial','special'],['nDodge','dodge']]){
    const b=$(id);
    b.onpointerdown=e=>{if(e.button===0 && !b.disabled)m[method]()};
    b.onclick=e=>{if(e.detail===0)m[method]()};
  }
  function action(b,label,cooldown){
    b.disabled=m.phase!=='fight'||cooldown>0;
    write(b,label+(cooldown>0?' '+Math.ceil(cooldown)+'s':''));
  }
  function tick(){
    if(root.hidden||$('nFight').hidden)return;
    if(m.phase==='won'||m.phase==='lost'){
      const win=m.phase==='won';
      $('nFight').hidden=true;
      $('nResult').hidden=false;
      $('nOutcome').textContent=win?'Woods defended!':'Safe retreat';
      const count=m.points-startPoints;
      $('nSummary').textContent=COATS[m.coat].name+(win?' held the clearing. ':' got home safely. ')+count+' of 3 beasts defeated. +'+count+(count===1?' point.':' points.');
      $('nNext').textContent=m.points?'Choose upgrades':'Choose defender';
      return;
    }
    write($('nWave'),'Wave '+m.wave+' / 3');
    $('nLife').max=m.maxHp;
    $('nLife').value=m.hp;
    $('nEnemy').max=m.enemyMax;
    $('nEnemy').value=m.enemyHp;
    action($('nDodge'),'Dodge',m.dodgeCooldown);
    action($('nSpecial'),m.specialName,m.cooldown);
    const danger=m.warning&&m.phase==='fight';
    $('nFight').classList.toggle('danger',!!danger);
    write($('nCue'),m.phase==='between'?'Beast defeated! +1 point':danger?(m.dodgeCooldown>0?(m.dodgeTime>0?'Dodging!':'Incoming!'):'Dodge now!'):'');
  }
  return {open,tick,close(){root.hidden=true}};
}
