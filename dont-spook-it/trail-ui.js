/* What the game is for and how far you've come: the goal screen, the trail map, the day titles,
   the strength bar on the win screen and the morning after the last beast. The rules are in journey-model.js */
function createTrailUI({Journey,journey,CHARMS,TWISTS,BEASTS,COATS,PIX,ART,$,calm,onReplay,onFocus}){
  /* Little pictures, drawn as squares */
  const FACES=[
    /* The Hollow, The Listener, The Twins, The Lurker, The Copycat */
    ['1..1....1..1','1111....1111','.11......11.','..11....11..','...444444...','..44444444..','..43344334..','..43344334..','..44444444..','...444444...','...4.44.4...','............'],
    ['............','22........22','2322....2232','233222222332','233222222332','.2322222232.','..22222222..','..22222222..','..25222252..','...255552...','....2222....','............'],
    ['............','............','1....11....1','11..1111..11','111111111111','131311113131','111111111111','.1511..1151.','..11....11..','............','............','............'],
    ['....2222....','...222222...','...223322...','...233332...','...223322...','...222222...','....2222....','...2.22.2...','..2..22..2..','..2..22..2..','.2...22...2.','.2...22...2.'],
    ['..11....11..','..11....11..','..11....11..','..11....11..','..11111111..','.1111111111.','.1331111331.','.1333113331.','.1111111111.','.1515151511.','..15151511..','............']],
    FACE_INK={1:'#5b4a80',2:'#7a68a0',3:'#ff3340',4:'#cfc0a6',5:'#f3ead2'},
    /* What you hear about the ones you haven't met */
    HINTS=['Something tall, with antlers.','All ears and no eyes.','There are two of them.','It only moves in the dark.','It looks a bit like your friend.'],
    TOKENS={
      antler:[['.1..1..1..','.1..1.11..','.11.111...','..1111....','...11..1..','...1111...','...11.....','..11......','..11......','..........'],{1:'#d9a066'}],
      hush:[['..1111....','.122221...','12233221..','1223.221..','122..221..','.1223221..','..12221...','...1221...','....11....','..........'],{1:'#8a6fb8',2:'#b79be0',3:'#ff8fa0'}],
      fangs:[['..........','1111111111','1222222221','1222222221','.133..331.','.133..331.','..3....3..','..3....3..','..........','..........'],{1:'#8f5470',2:'#c4738f',3:'#fff6e0'}],
      lamp:[['...1111...','...1..1...','..111111..','..122221..','..123321..','..123321..','..122221..','..111111..','.11111111.','..........'],{1:'#6b5a7c',2:'#ffb84d',3:'#fff3c4'}],
      mask:[['1........1','11......11','1111111111','1221111221','1231111321','1111111111','.11111111.','..111111..','....11....','..........'],{1:'#4c3f6b',2:'#ff3340',3:'#ffc0a0'}]};
  const pic=(rows,ink,cls='')=>`<svg class="pic ${cls}" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">`+rows.map((r,y)=>[...r].map((k,x)=>k==='.'||!ink[k]?'':`<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${ink[k]}"/>`).join('')).join('')+'</svg>',
    face=(n,seen=true)=>pic(FACES[Journey.beast(n)-1],seen?FACE_INK:{1:'#3f3558',2:'#3f3558',3:'#3f3558',4:'#3f3558',5:'#3f3558'}),
    charm=id=>pic(...TOKENS[id]);

  const make=(id,label,html)=>{const s=document.createElement('section');s.id=id;s.className='sheet';s.hidden=true;s.setAttribute('aria-label',label);s.innerHTML=html;document.querySelector('main').append(s);return s};
  /* ---------- What the game is for ---------- */
  const goal=make('goal','What the game is about',`
    <div><h2>Save the woods</h2><p>Five beasts come out at night. You and your friends have to stop them.</p></div>
    <ol>
      <li><canvas width="56" height="38" aria-hidden="true"></canvas><div><b>Win them over</b>Hold still and shy animals come to you. When the ears go up, freeze.</div></li>
      <li><canvas width="56" height="38" aria-hidden="true"></canvas><div><b>Make them strong</b>Feed your friend after every round. The stronger it is, the harder it is to scare.</div></li>
      <li><canvas width="56" height="38" aria-hidden="true"></canvas><div><b>Stand guard</b>After five rounds it gets dark and a beast comes. Keep your friend calm until morning.</div></li>
    </ol>
    <div class="acts"><small id="goalMoved" hidden></small><button class="go" id="goalGo">Let's go</button></div>`);
  function scenes(){
    const [a,b,c]=[...goal.querySelectorAll('canvas')].map(k=>k.getContext('2d')),box=(x,c,X,Y,W,H)=>{x.fillStyle=c;x.fillRect(X,Y,W,H)};
    const stamp=(x,rows,ink,X,Y,s=1)=>rows.forEach((r,j)=>[...r].forEach((k,i)=>{if(k!=='.'&&ink[k])box(x,ink[k],X+i*s,Y+j*s,s,s)}));
    const hex=n=>'#'+n.toString(16).padStart(6,'0'),coat=i=>{const k=COATS[i];return{1:hex(k.fur),2:'#1d1426',3:'#ff8fa0',4:hex(k.pale),5:'#3a2a3c'}};
    const sky=(x,cols)=>cols.forEach((k,i)=>box(x,k,0,i*5,56,5)),ground=(x,k,k2)=>{box(x,k,0,28,56,10);for(let i=0;i<56;i+=3)box(x,k2,i,28+(i*7)%5,2,1)},disc=(x,k,X,Y,r)=>{for(let i=-r;i<r;i++)for(let j=-r;j<r;j++)if(Math.hypot(i+.5,j+.5)<r)box(x,k,X+i,Y+j,1,1)};
    /* day: a rabbit with its ears up, looking at you */
    sky(a,['#5a3a78','#8a4a78','#b9607f','#e58a7c','#ffb78a','#ffd0a0']);disc(a,'#fff1c4',43,14,6);ground(a,'#3f8d6c','#5aa873');stamp(a,PIX.rabbit,coat(0),20,12,2);
    a.drawImage(ART.clover,40,26);
    /* the same fox, small and then big, with a berry on the way */
    sky(b,['#3a5f8a','#4f7fa6','#6fa0bd','#93bfcc','#b9d8d6','#d6e9e0']);ground(b,'#5a9a5c','#76b56c');stamp(b,PIX.fox,coat(1),4,21,1);b.drawImage(ART.berry,13,16);
    for(const[X,Y,W,H]of[[25,24,4,2],[28,22,2,6],[30,23,1,4],[31,24,1,2]])box(b,'#fff1d6',X,Y,W,H);stamp(b,PIX.fox,coat(1),36,13,2);
    /* night: something big in the trees, your friend and the lantern */
    sky(c,['#0a0d26','#10143a','#171b48','#1f2354','#282a5e','#2f3064']);disc(c,'#dfe6ff',8,8,4);ground(c,'#1b2f45','#28455a');stamp(c,FACES[0],{1:'#2c2350',4:'#8d84a6',3:'#ff2b3a'},28,3,2);
    disc(c,'#ffb35a55',15,28,9);disc(c,'#ffb35a66',15,28,6);stamp(c,PIX.rabbit,coat(0),9,22,1);box(c,'#ffd98a',20,28,3,4);box(c,'#4c3947',19,27,5,1);box(c,'#4c3947',19,32,5,1)}
  let after=null;
  $('goalGo').onclick=()=>{goal.hidden=true;const f=after;after=null;f?.()};
  let drawn=false;
  /* `moved` is what came over from a save older than the trail */
  function showGoal(next,moved){if(!drawn){drawn=true;scenes()}after=next;map.hidden=true;goal.hidden=false;goal.scrollTop=0;$('goalGo').textContent=journey.told?'Got it':"Let's go";
    $('goalMoved').hidden=!moved;if(moved)$('goalMoved').textContent=`Your friends came with you, and so did your ${moved.rounds===1?'round':moved.rounds+' rounds'}${moved.nights?` and ${moved.nights===1?'night':moved.nights+' nights'}`:''}. You're on day ${journey.day}.`;
    onFocus('goal')}

  /* ---------- The trail so far ---------- */
  const map=make('trail','Your trail',`<div><h2>Your trail</h2><p id="tSay"></p><div class="track" data-track></div></div>
    <ol id="tList"></ol>
    <div class="acts"><button class="go" id="tPlay"></button><div class="tRow"><button class="go alt" id="tHow">How it works</button><button class="go alt" id="tBack">Back</button></div></div>`);
  function showMap(play){
    journey.refresh();const{nights,day}=journey,left=Journey.ROUNDS-journey.step,rounds=left===1?'1 more round':left+' more rounds';
    $('tSay').textContent=journey.saved?`The woods are safe, ${nights} nights and counting. ${BEASTS[Journey.beast(day)-1].name} is coming back, and it's meaner.`:nights?`${nights} of 5 beasts beaten. Stop all five to save the woods.`:'Beat all five beasts to save the woods.';
    $('tList').innerHTML=CHARMS.map((c,k)=>{const n=k+1,done=nights>=n,here=day===n;
      return`<li class="${done?'done':here?'here':'far'}">${done?`<button data-night="${n}" aria-label="Night ${n}: ${BEASTS[k].name}, beaten. Play it again">`:'<div>'}${done?charm(c.id):face(n,here)}<span><b>${done||here?`Night ${n}: ${BEASTS[k].name}`:`Night ${n}`}</b><small>${done?c.name+'. '+c.does:here?(journey.due?'Tonight.':rounds+' until dark.'):HINTS[k]}</small></span>${done?'<i>Again</i></button>':'</div>'}</li>`}).join('');
    $('tPlay').textContent=nextName();$('tPlay').onclick=()=>{map.hidden=true;play()};
    track();map.hidden=false;map.scrollTop=0;onFocus('trail');
  }
  $('tList').onclick=e=>{const b=e.target.closest('button[data-night]');if(b){map.hidden=true;onReplay(+b.dataset.night)}};
  $('tBack').onclick=()=>{map.hidden=true;onFocus('start')};
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!map.hidden)$('tBack').click()});
  $('tHow').onclick=()=>showGoal(()=>{map.hidden=false;onFocus('trail')});
  /* What the big button does next */
  const nextName=()=>journey.due?`Night ${journey.day}: ${BEASTS[Journey.beast(journey.day)-1].name}`:journey.level?`Day ${journey.day}, round ${journey.step+1}`:'Play';
  /* Five dots and a moon */
  function track(){const s=journey.step;document.querySelectorAll('[data-track]').forEach(t=>{t.setAttribute('role','img');t.setAttribute('aria-label',`Day ${journey.day}: ${s} of 5 rounds done, then night`);
    t.innerHTML=Array.from({length:5},(_,i)=>`<i class="${i<s?'on':i===s?'now':''}"></i>`).join('')+`<svg class="${s>=5?'on':''}" viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path d="M3 0h3v1H5v1H4v3h1v1h2v1H6v1H2V7H1V6H0V2h1V1h2z"/></svg>`})}

  /* ---------- Strength going up on the win screen ---------- */
  function gain(g,from=0){
    $('gain').hidden=!g;if(!g)return;
    const{was,now,name,grew,steady}=g,span=now.next-now.from,start=grew?0:Math.max(0,(was-now.from)/span),end=Math.max(0,Math.min(1,(now.strength-now.from)/span));
    $('gName').textContent=`${name}: ${now.strength} strength`;$('gPlus').textContent=now.strength>was?'+'+(now.strength-was):'';
    $('gNext').textContent=(grew?`${name} grew up: ${now.label}!`:`Next: ${now.goal}.`)+(steady?' Steady hands: +1.':'');
    $('gain').classList.toggle('grew',!!grew);
    const bar=$('gBar').firstElementChild;bar.style.transition='none';bar.style.transform=`scaleX(${calm?end:start})`;
    if(!calm)requestAnimationFrame(()=>requestAnimationFrame(()=>{bar.style.transition='';bar.style.transform=`scaleX(${end})`}))}

  /* ---------- "Day 2", over the woods ---------- */
  const card=document.createElement('div');card.id='splash';card.setAttribute('role','status');document.querySelector('main').append(card);let timer=0;
  function splash(head,title,text,sec=3){clearTimeout(timer);card.replaceChildren();for(const[tag,t]of[['b',head],['strong',title],['span',text]])if(t){const e=document.createElement(tag);e.textContent=t;card.append(e)}card.classList.add('on');timer=setTimeout(hush,sec*1000)}
  function hush(){clearTimeout(timer);card.classList.remove('on')}
  /* From day 6 on it's two tricks you already know, so their names are enough */
  const dayTitle=day=>{const t=Journey.twists(day);return[t.map(x=>x.name).join(' + '),t.length>1?'':t[0].does]};

  /* ---------- After the last beast ---------- */
  const saved=make('saved','The woods are safe',`<div><h2>You saved the woods</h2><p>All five beasts are gone, and everybody came out to say so.</p><div id="sCharms">${CHARMS.map(c=>charm(c.id)).join('')}</div></div>
    <div class="acts"><button class="go" id="sGo"></button><button class="go alt" id="sHome">Back to the start</button><small>The beasts will be back, and meaner. Your friends can keep getting stronger too.</small></div>`);
  const close=()=>{goal.hidden=map.hidden=saved.hidden=true;after=null;hush()};
  return{goal:showGoal,map:showMap,track,gain,splash,hush,dayTitle,nextName,face,charm,close,saved,get open(){return!goal.hidden||!map.hidden}};
}
