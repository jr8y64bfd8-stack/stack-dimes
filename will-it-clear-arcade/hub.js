// The menu: pick a mode, check missions, achievements and your rank, and shop the Garage.
// It also shows the reward pop-ups (achievements, missions, rank-ups) at the top of the screen.
import {icon} from './icons.js';
import {dailyTarget,DAILY_BONUS,shiftStatus,ACHIEVEMENTS,MISSION_BONUS,GARAGE,todaysMissions,dayStreak,dailyDone,unseenAch,rollDay,saveProfile,rankOf,owns,buy,tripTotal,routeStars,routeOpen} from './meta.js';
import {dailyNumber,msToNextDaily,DAILY_ROUNDS,TRIP_ROUTES,TRIP_BRIDGES,TRIP_UNLOCK,locations} from './engine.js';
import {vehiclePreview,scenePreview,TRAILS} from './art.js';
import {drawHorizon} from './themes.js';

// Pop-up timing in milliseconds.
const TOAST={hold:2300,busy:1700,rush:1200,out:260};
const $=id=>document.getElementById(id);
const fmt=n=>n.toLocaleString('en-US');
export function countdown(ms){const m=Math.max(1,Math.ceil(ms/60000)),h=Math.floor(m/60);return h?h+'h '+String(m%60).padStart(2,'0')+'m':m+'m';}
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function ic(name,cls){const i=el('i',cls);icon(i,name);return i;}
function boltTag(n,plus=true){const s=el('span','bolt-tag');s.append(ic('bolt'),el('b',null,(plus?'+':'')+fmt(n)));return s;}
const SECTIONS=[['theme','NEON THEMES','recolor the whole cabinet'],['ride','RIDES','join your next Arcade run'],['paint','PAINT JOBS','for every vehicle'],['horn','HORNS','honk when you clear'],['trail','TRAILS','on a 5-call streak'],['scene','SCENES','join your next Arcade run']];

export function createHub({profile,runs,actions,sound,canInstall,full}){
  const dlg=$('hub'),tabs={play:$('tab-play'),missions:$('tab-missions'),awards:$('tab-awards'),garage:$('tab-garage')};

  function card(o){
    const b=el('button','mode-card'+(o.cls?' '+o.cls:''));b.type='button';
    const copy=el('span','mode-copy');copy.append(el('b',null,o.title),el('small',null,o.sub));
    if(o.extra)copy.append(el('small','mode-extra',o.extra));
    b.append(ic(o.icon),copy,el('em',null,o.cta));
    if(o.locked)b.disabled=true;else b.addEventListener('click',o.onClick);
    if(o.paid){b.classList.add('paid');b.setAttribute('aria-label',o.title+', part of the Full Game');}
    return b;
  }
  function renderRank(){
    const r=rankOf(profile.xp);
    $('hub-rank-name').textContent=r.name.toUpperCase();
    $('hub-rank-xp').textContent=r.next?fmt(profile.xp)+' / '+fmt(r.next)+' XP':fmt(profile.xp)+' XP · top rank';
    $('hub-rank-bar').style.width=(r.next?(profile.xp-r.floor)/(r.next-r.floor)*100:100).toFixed(1)+'%';
  }
  let showHelp=false;
  // A mode that needs the Full Game keeps its card, and the card opens the Full Game screen.
  const paid=(mode,open)=>full?.locked(mode)?{cta:'Full Game',paid:true,onClick:()=>actions.unlock(mode)}:open;
  function renderPlay(){
    const {arcade,daily,trip,quick}=runs(),n=dailyNumber(),done=dailyDone(profile),streak=dayStreak(profile);
    const aBusy=!arcade.over&&(arcade.round>1||arcade.total>0||arcade.phase==='result');
    const target=dailyTarget(profile,n);
    const dBusy=!!daily&&daily.daily===n&&!daily.over;
    const qBusy=!!quick&&!quick.over&&(quick.round>1||quick.phase==='result');
    const list=[
      card({icon:'calendar',cls:'daily'+(done?' done':''),title:'DAILY RUN #'+n,
        sub:done?'Done · '+fmt(profile.daily.results[n]?.score??0)+' pts':dBusy?'Bridge '+daily.round+' of '+DAILY_ROUNDS+' · '+fmt(daily.total)+' pts':'10 bridges · same for everyone · 1 try',
        extra:done?'Next daily in '+countdown(msToNextDaily()):target!==null?'Target '+fmt(target)+' pts · +'+DAILY_BONUS+' bolts':streak>0?'🔥 '+streak+'-day streak. Play today to keep it.':null,
        cta:done?'Results':dBusy?'Resume':'Play',onClick:actions.daily}),
      card({icon:'heart',cls:'arcade',title:'ARCADE',
        sub:arcade.over?'Run over · '+fmt(arcade.total)+' pts':aBusy?'Round '+arcade.round+' · '+fmt(arcade.total)+' pts':'Endless bridges · 3 hearts',
        extra:'Best '+fmt(arcade.best),cta:arcade.over?'Results':aBusy?'Resume':'Play',onClick:actions.arcade}),
      card({icon:'target',cls:'rush',title:'BEAM RUSH',sub:'Stop a moving beam just above the roof',
        extra:'8 bridges · Best '+fmt(profile.rushBest),...paid('rush',{cta:'Play',onClick:actions.rush})}),
      card({icon:'pin',cls:'trip',title:'ROAD TRIP',sub:'8 routes · up to 3 stars a bridge',
        extra:'★ '+tripTotal(profile)+' of '+TRIP_ROUTES*TRIP_BRIDGES*3+(trip&&!trip.over?' · route '+trip.route+' in progress':''),...paid('trip',{cta:'Routes',onClick:openTrips})}),
      card({icon:'flame',cls:'quick',title:'QUICK CALL',sub:'Just HIT or CLEAR, against the clock',
        extra:'Best '+fmt(profile.quick.best)+' in a row',...paid('quick',{cta:qBusy?'Resume':'Play',onClick:actions.quick})})
    ];
    if(profile.challenge)list.splice(1,0,card({icon:'trophy',cls:'challenge',title:'CHALLENGE',sub:'Beat '+fmt(profile.challenge.target)+' on the same bridges',cta:'Accept',onClick:actions.challenge}));
    // In the app, before the Full Game is bought: one card that says what it opens, at the top.
    if(full?.offer())list.unshift(card({icon:'lock',cls:'full',title:'FULL GAME',sub:'Road Trip, Beam Rush, Quick Call and Bridge Duel',
      extra:'Pay once · no ads, no subscription',cta:full.price()||'Unlock',onClick:()=>actions.unlock()}));
    $('hub-modes').replaceChildren(...list);
    const s=profile.daily;
    $('hub-daily-stats').textContent=s.last?'Day streak '+streak+' · longest '+s.bestStreak+' · best daily '+fmt(s.best):'Finish a Daily Run to start a day streak.';
    const inst=canInstall();
    $('hub-install').hidden=!inst;$('install-help').hidden=!['ios','ipad'].includes(inst)||!showHelp;
    $('install-help').textContent=inst==='ipad'?'On iPad: tap the Share button at the top of Safari, then “Add to Home Screen”.':'On iPhone: tap the Share button, then “Add to Home Screen”.';
  }
  $('hub-install').addEventListener('click',()=>{if(['ios','ipad'].includes(canInstall())){showHelp=true;renderPlay();}else actions.install();});
  function renderShift(){
    const {index,counts,stamps,prize}=shiftStatus(profile);
    const done=stamps>=3,earned=counts[index]===3;
    const progress=earned?'Stamped today':counts[index]+'/3 today';
    const title=done?'Bonus earned':stamps+'/3 stamps';
    $('shift-link').textContent='★ Night Shift · '+title+' · '+progress;
    const card=$('shift-card'),strip=el('div','shift-days');
    [...'MTWTFSS'].forEach((day,i)=>{
      const slot=el('span',i===index?'today':'');
      if(counts[i]===3)slot.classList.add('earned');
      slot.append(el('small',null,day),el('b',null,counts[i]===3?'★':i===index?counts[i]+'/3':'·'));
      strip.append(slot);
    });
    const heading=el('div','shift-head');
    heading.append(el('strong',null,'NIGHT SHIFT'),el('span',null,title));
    const copy=el('p',null,'Earn a stamp and 10 bolts with 3 calls within 1″, correct Quick Calls or tight clears in a finished Beam Rush. Mix any of them.');
    const goal=el('div','shift-goal');
    if(done)goal.textContent='Weekly bonus earned! Daily stamps still pay 10 bolts.';
    else{
      if(prize)goal.append(preview(prize,false));
      goal.append(el('b',null,'Any 3 days → 50 bonus bolts'+(prize?' + '+prize.name+' trail':'')));
    }
    card.replaceChildren(heading,strip,goal,copy,el('small',null,'Resets Monday · Keep unlocked trails in the Garage.'));
  }
  $('shift-link').addEventListener('click',()=>{show('missions');tabs.missions.focus();});
  function renderMissions(){
    renderShift();
    const list=todaysMissions(profile);
    $('hub-missions').replaceChildren(...list.map(m=>{
      const li=el('li','mission'+(m.done?' done':''));
      const body=el('div','mission-body'),bar=el('div','bar'),fill=el('i');
      fill.style.width=(m.progress/m.goal*100).toFixed(1)+'%';bar.append(fill);
      body.append(el('b',null,m.text),bar,el('small',null,m.done?'Done!':fmt(m.progress)+' / '+fmt(m.goal)));
      li.append(ic(m.done?'check':'target'),body,boltTag(m.bolts));return li;
    }));
    const bonus=profile.missions.bonus;
    $('hub-bonus').classList.toggle('done',bonus);
    $('hub-bonus').replaceChildren(el('span',null,bonus?'All 3 done. Bonus earned!':'Finish all 3 for a bonus'),boltTag(MISSION_BONUS));
    $('hub-reset').textContent='New missions in '+countdown(msToNextDaily());
  }
  function renderAwards(){
    records();
    const got=ACHIEVEMENTS.filter(a=>profile.ach[a.id]).length;
    $('hub-awards-count').textContent=got+' of '+ACHIEVEMENTS.length+' unlocked';
    $('hub-awards').replaceChildren(...ACHIEVEMENTS.map(a=>{
      const on=!!profile.ach[a.id],li=el('li','award'+(on?' on':'')),body=el('div');
      body.append(el('b',null,a.name),el('small',null,a.desc));
      li.append(ic(on?a.icon:'lock'),body,boltTag(a.bolts));return li;
    }));
  }

  // Personal records, read from the profile and the saved runs.
  function records(){
    const s=profile.stats,{arcade}=runs(),avg=s.calls?(s.missTenths/s.calls/10):null;
    const rows=[
      ['ARCADE BEST',fmt(Math.max(s.arcadeBest,arcade?.best||0)),'pts'],
      ['LONGEST STREAK',fmt(s.longest),'calls'],
      ['PERFECT CALLS',fmt(s.perfect),'exact'],
      ['AVERAGE MISS',avg==null?'–':avg.toFixed(1)+'″','per call'],
      ['DAILY BEST',fmt(profile.daily.best),'best streak '+profile.daily.bestStreak],
      ['BEAM RUSH',fmt(profile.rushBest),'pts'],
      ['QUICK CALL',fmt(profile.quick.best),'in a row'],
      ['ROAD TRIP',fmt(tripTotal(profile)),'of '+fmt(TRIP_ROUTES*TRIP_BRIDGES*3)+' ★'],
      ['BRIDGES',fmt(s.rounds),'called'],
    ];
    const list=el('dl','records-grid');
    for(const [k,v,sub] of rows){const d=el('div','record');d.append(el('dt',null,k),el('dd',null,v),el('small',null,sub));list.append(d);}
    $('hub-records').replaceChildren(el('h3','records-head','HIGH SCORES'),list);
  }

  // ---- Garage ----
  const previews=new Map();let armed=null,note='';
  function preview(item,have){
    const paint=GARAGE.find(x=>x.id===profile.equip.paint)?.key||'factory';
    const key=item.id+':'+have+':'+(item.kind==='ride'?paint:'');
    if(previews.has(key))return previews.get(key);
    let c;
    if(item.kind==='ride'){c=el('canvas');vehiclePreview(c,item.key,paint,!have);}
    else if(item.kind==='paint'){c=el('canvas');vehiclePreview(c,0,item.key,false);}
    else if(item.kind==='scene'){c=el('canvas');scenePreview(c,item.key,!have);}
    else if(item.kind==='theme'){c=el('canvas');c.width=300;c.height=116;drawHorizon(c.getContext('2d'),300,116,item.key,2.2,{horizon:.6,sun:1.1});if(!have)c.classList.add('g-locked');}
    else if(item.kind==='trail'){
      c=el('canvas');c.width=120;c.height=60;const x=c.getContext('2d'),cols=TRAILS[item.key];
      for(let i=0;i<7;i++){const g=x.createLinearGradient(0,0,120,0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,cols[i%cols.length]);x.fillStyle=g;x.fillRect(0,6+i*7,120,4);}
    }else{c=el('i','horn-icon');icon(c,'note');}
    c.classList.add('g-preview');previews.set(key,c);return c;
  }
  function renderGarage(){
    const parts=[];
    if(note)parts.push(el('p','hub-note g-note',note));
    for(const [kind,title,sub] of SECTIONS){
      const h=el('h3','g-head');h.append(el('b',null,title),el('small',null,sub));parts.push(h);
      const grid=el('div','garage-grid');
      for(const item of GARAGE.filter(x=>x.kind===kind)){
        const have=owns(profile,item),on=profile.equip[kind]===item.id,arm=armed===item.id,short=item.price-profile.bolts;
        const b=el('button','g-item'+(have?' have':'')+(on?' on':'')+(arm?' armed':''));b.type='button';
        b.append(preview(item,have),el('b',null,item.name));
        const tag=el('span','g-tag');
        if(on)tag.append(ic('check'),el('span',null,'Equipped'));
        else if(have)tag.textContent=kind==='ride'||kind==='scene'?'In your Arcade':'Tap to equip';
        else if(item.weekly)tag.textContent='Night Shift ★';
        else if(arm)tag.textContent=short>0?'Need '+fmt(short)+' more':'Tap to buy';
        else tag.append(boltTag(item.price,false));
        b.append(tag);
        b.setAttribute('aria-label',item.name+'. '+(on?'Equipped.':have?'Owned.':item.weekly?'Earn in Night Shift.':item.price+' bolts.'));
        b.addEventListener('click',()=>tap(item));
        grid.append(b);
      }
      parts.push(grid);
    }
    $('garage').replaceChildren(...parts);
  }
  function tap(item){
    note='';
    if(item.weekly&&!owns(profile,item)){show('missions');tabs.missions.focus();return;}
    if(item.kind==='horn')actions.hear(item.key);
    if(owns(profile,item)){
      if(item.kind==='ride'||item.kind==='scene')note=item.name+' is in your Arcade rotation.';
      else{buy(profile,item.id);actions.look();}
      armed=null;
    }else if(armed!==item.id)armed=item.id;
    else if(profile.bolts>=item.price){
      const {ok,out}=buy(profile,item.id);armed=null;
      if(ok){
        note='Bought '+item.name+'!'+(item.kind==='ride'||item.kind==='scene'?' It joins your next Arcade run.':'');
        out.forEach(toast);toast({kind:'info',icon:'bolt',label:'GARAGE',title:item.name});actions.look();
      }
    }
    $('hub-bolts').textContent=fmt(profile.bolts);renderGarage();dots();
  }

  // ---- Road Trip route picker ----
  function openTrips(){
    const total=tripTotal(profile),{trip}=runs();
    $('trips-stars').textContent=fmt(total);
    $('trip-list').replaceChildren(...Array.from({length:TRIP_ROUTES},(_,i)=>{
      const r=i+1,open=routeOpen(profile,r),stars=routeStars(profile,r),busy=!!trip&&trip.route===r&&!trip.over;
      return card({icon:open?'pin':'lock',cls:'route'+(open?'':' locked')+(stars===TRIP_BRIDGES*3?' perfect':''),title:'ROUTE '+r+' · '+locations[r-1].toUpperCase(),
        sub:open?'★ '+stars+' of '+TRIP_BRIDGES*3+(busy?' · bridge '+trip.round+' of '+TRIP_BRIDGES:''):'Opens at ★ '+TRIP_UNLOCK[i]+' (you have '+total+')',
        cta:open?busy?'Resume':stars?'Replay':'Play':'Locked',locked:!open,onClick:()=>{$('trips').close();actions.trip(r);}});
    }));
    if(dlg.open)dlg.close();$('trips').showModal();
  }

  function dots(){
    rollDay(profile);
    const m=!profile.missions.seen,a=unseenAch(profile)>0,d=!dailyDone(profile);
    tabs.missions.classList.toggle('new',m);tabs.awards.classList.toggle('new',a);
    $('menu').classList.toggle('new',m||a||d);
    $('menu').setAttribute('aria-label','Menu'+(m||a?' (new rewards)':d?' (Daily Run ready)':''));
  }
  function refresh(){
    $('hub-bolts').textContent=fmt(profile.bolts);
    renderRank();renderPlay();renderMissions();renderAwards();renderGarage();dots();
  }
  function show(name){
    for(const [k,b] of Object.entries(tabs)){const on=k===name;b.setAttribute('aria-selected',String(on));b.tabIndex=on?0:-1;$('pane-'+k).hidden=!on;}
    if(name==='missions')renderMissions();
    if(name==='missions'&&!profile.missions.seen){profile.missions.seen=true;saveProfile(profile);}
    if(name==='awards'&&unseenAch(profile)){profile.seenAch=Object.keys(profile.ach).length;saveProfile(profile);}
    dots();
  }
  const order=Object.keys(tabs);
  for(const [k,b] of Object.entries(tabs)){
    b.addEventListener('click',()=>{if(k==='garage'){armed=null;note='';renderGarage();}show(k);});
    b.addEventListener('keydown',e=>{
      const step=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!step)return;
      const nk=order[(order.indexOf(k)+step+order.length)%order.length];show(nk);tabs[nk].focus();e.preventDefault();
    });
  }
  $('hub-guide').addEventListener('click',actions.guide);
  for(const d of [dlg,$('trips')])d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});

  // ---- Reward pop-ups ----
  const box=$('toasts'),queue=[],LABEL={ach:'ACHIEVEMENT',mission:'MISSION COMPLETE',bonus:'DAILY BONUS'};
  let showing=false;
  // Pop-ups go in the browser's top layer when it can, so they show above an open dialog.
  function raise(){try{if(box.matches(':popover-open'))box.hidePopover();box.showPopover();}catch{}}
  function toast(item){queue.push(item);if(!showing){showing=true;next();}}
  function next(){
    const item=queue.shift();
    if(!item){showing=false;try{box.hidePopover();}catch{}return;}
    const t=el('div','toast '+item.kind),copy=el('span','toast-copy');
    copy.append(el('small',null,item.label||LABEL[item.kind]||''),el('b',null,item.title));
    t.append(ic(item.icon||'star'),copy);if(item.bolts)t.append(boltTag(item.bolts));
    box.append(t);raise();sound?.(item.kind);
    $('toast-say').textContent=(item.label||LABEL[item.kind]||'')+': '+item.title+(item.bolts?', plus '+item.bolts+' bolts':'');
    // When several are waiting, each one shows for less time so they keep up with play.
    const hold=queue.length>2?TOAST.rush:queue.length?TOAST.busy:TOAST.hold;
    setTimeout(()=>{t.classList.add('out');setTimeout(()=>{t.remove();next();},TOAST.out);},hold);
  }

  return {
    open(name='play'){armed=null;note='';refresh();show(name);if(!dlg.open)dlg.showModal();},
    close(){if(dlg.open)dlg.close();},
    trips:openTrips,refresh,toast,raise,badge:dots
  };
}
