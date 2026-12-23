// Beam Rush freezes the last painted height on touch, even on a slow frame.
import {roundData} from './engine.js';
import {makeScene} from './art.js';
import {haptic} from './platform.js';

export const BRIDGES=8;
export function beamHeight(round,seconds){
  // Half-inch steps. Round one takes 2.4s from top to bottom, round eight 1s.
  const phase=seconds/(2.4-.2*(round-1))%2;
  return 6-Math.round(24*(1-Math.abs(phase-1)))/2;
}
export function rushScore(gaps){
  let total=0,chain=0,clears=0,tight=0,points=0;
  for(const gap of gaps){
    if(gap>=0)clears++;
    if(gap>=0&&gap<=1){chain++;tight++;}else chain=0;
    const base=gap<0?0:gap===0?150:gap<=1?100:gap<=2?50:20;
    points=base+Math.max(0,chain-1)*10;
    total+=points;
  }
  return {total,chain,clears,tight,points};
}

export function createRush({profile,play,stop,cue,finish,reveal,look,level}){
  const $=id=>document.getElementById('rush-'+id);
  const box=$('game'),action=$('action'),marker=$('marker');
  const landscape=matchMedia('(orientation:landscape) and (max-height:500px) and (pointer:coarse)');
  let scene,seed,gaps=[],data,phase='closed',frame,last,elapsed,gap,record;
  function paintHeight(n){
    gap=n;
    scene.setGap(n);
    marker.style.left=((n+6)/12*100)+'%';
  }
  function tick(now){
    if(phase!=='aim')return;
    frame=requestAnimationFrame(tick);
    const dt=Math.min(64,Math.max(0,now-last));last=now;
    if(document.hidden||landscape.matches)return;
    elapsed+=dt/1000;
    const next=beamHeight(gaps.length+1,elapsed);
    if(gap!==next)paintHeight(next);
  }
  function hud(){
    const {total,chain}=rushScore(gaps);
    $('score').textContent=total;
    $('best').textContent=Math.max(record,total);
    $('round').textContent=Math.min(BRIDGES,gaps.length+(phase==='aim'?1:0))+' / '+BRIDGES;
    $('strip').replaceChildren(...Array.from({length:BRIDGES},(_,i)=>{
      const bar=document.createElement('span'),n=gaps[i];
      bar.className=n==null?(i===gaps.length?'now':''):n<0?'hit':n<=1?'tight':'safe';
      return bar;
    }));
    level(chain);
  }
  function aim(){
    stop();
    phase='aim';elapsed=0;
    $('prize').hidden=true;$('rules').hidden=false;
    data={...roundData(seed,gaps.length+1,0,{calm:true}),rush:true,inches:6,driveSeconds:.85};
    gap=6;marker.style.left='100%';
    scene.show(data);
    hud();
    $('message').textContent='Stop inside gold for a tight clear. Red means a crash.';
    action.disabled=false;action.textContent='Stop beam';
    last=performance.now();frame=requestAnimationFrame(tick);
  }
  function restart(){
    seed=crypto.getRandomValues(new Uint32Array(1))[0];
    gaps=[];record=profile.rushBest;
    aim();
  }
  function arrive(){
    if(phase!=='drive')return;
    const {points,total,clears,tight,chain}=rushScore(gaps);
    const end=gaps.length===BRIDGES;
    phase=end?'over':'result';
    hud();
    const mark=gap===0?'Flush!':Math.abs(gap)+'″ '+(gap<0?'hit':'clear');
    const bonus=chain>1?' · '+chain+' tight in a row':'';
    const summary=end?' · '+clears+'/8 clear · '+tight+' tight'+(total>record?' · New best!':''):bonus;
    $('message').textContent=mark+'  +'+points+summary;
    action.disabled=false;action.textContent=end?'Race again':'Next bridge';
    if(end){
      reveal?.();
      $('rules').hidden=true;$('prize').hidden=false;
      $('prize').textContent='+'+clears+' bolts  ·  +'+Math.floor(total/4)+' XP';
    }
    if(document.activeElement===document.body||document.activeElement===box)action.focus({preventScroll:true});
    if(gap<0){haptic('impact');cue('life');}
    else if(gap===0){haptic('perfect');cue('perfect');}
    else cue('chime',chain+1);
  }
  function lock(){
    if(phase!=='aim'||document.hidden||landscape.matches)return;
    cancelAnimationFrame(frame);
    phase='drive';action.disabled=true;action.textContent='Rolling…';
    gaps.push(gap);
    // Commit the last call before the animation so closing never loses a record.
    if(gaps.length===BRIDGES)finish(rushScore(gaps));
    data={...data,inches:gap};
    play(data);
    scene.run(()=>{},()=>{},arrive,{driveSeconds:data.driveSeconds,trail:gap>=0&&gap<=1?look().trail:null});
  }
  // A press locks immediately. Its subsequent click must not advance a result
  // when reduced motion resolves the whole drive synchronously.
  let pressed=false;
  action.addEventListener('pointerdown',e=>{
    if(e.isPrimary&&e.button===0){pressed=phase==='aim';if(pressed)lock();}
  });
  action.addEventListener('click',e=>{
    if(e.detail&&pressed){pressed=false;return;}
    if(phase==='aim')lock();
    else if(phase==='over')restart();
    else if(phase==='result')aim();
  });
  action.addEventListener('keydown',e=>{if(e.repeat)e.preventDefault();});
  box.addEventListener('close',()=>{
    reveal?.();
    cancelAnimationFrame(frame);phase='closed';stop();scene?.dispose();scene=null;
    level(null);
  });
  return ()=>{
    box.showModal();
    scene=makeScene($('fg'),$('screen'),$('bg'));
    scene.setLook({paint:look().paint});
    restart();action.focus({preventScroll:true});
  };
}
