/* Runs the real round rules, thumb jobs and pretend players in Node, thousands of rounds a minute.
   Nothing here is a copy: it reads index.html, journey-model.js and bots.js as they are.
   What it can't see: 3D, sound, screen text and how dark it is. Use playtest.py and your eyes for those. */
import {readFileSync} from 'node:fs';
export function load(dir,{w=390,h=844,seed=1}={}){
  const read=f=>readFileSync(dir+'/'+f,'utf8'),html=read('index.html');
  const rules=html.match(/<script>\s*(\/\* -+ The rules[\s\S]*?)<\/script>/)[1];
  const mod=html.match(/<script type="module">\s*([\s\S]*?)<\/script>/)[1];
  const jobs=mod.slice(mod.indexOf('/* ---------- Thumb challenges'),mod.indexOf('/* ---------- Feeding time'));
  let s=seed>>>0;const rnd=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
  const M={};for(const k of Object.getOwnPropertyNames(Math))M[k]=Math[k];M.random=rnd;
  const ctx=new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:50}):typeof k==='string'&&k in t?t[k]:()=>{},set:()=>true});
  const el={getContext:()=>ctx,style:{},width:0,height:0,dataset:{}};
  const store=new Map(),localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))};
  /* Only what the jobs touch: sizes, a pad to draw on that goes nowhere, and silent sounds */
  return new Function('Math','localStorage','el','console',`"use strict";
  const innerWidth=${w},innerHeight=${h},devicePixelRatio=1,window={},document={createElement:()=>el},$=()=>el;
  ${rules}
  ${read('journey-model.js')}
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,k)=>a+(b-a)*k,ease=(dt,s)=>1-Math.exp(-dt/s),hash=(x,y,z=0)=>{let n=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return n-Math.floor(n)};
  let phase='title',mode='thumb',round=null,shake=0,time=0,settle=0,nowLv=0,fails=0,look=0;
  const hunt={m:null},feast={},trail={hush(){}},buzz=()=>{},puff=()=>{},note=()=>{},tuned=f=>f,toast=()=>{},pop=()=>{},typing=false,calm=false;
  ${jobs}
  const night={team:Array.from({length:5},()=>({strength:0}))},journey=new Journey({});
  const api={touch,press,drag,lift,GAMES,Journey,journey,night,log:{},setMode(m){mode=m},get fails(){return fails},set fails(v){fails=v},
    get round(){return round},get game(){return game},get s(){return{phase}},
    play(lv,force=-1){nowLv=lv;const c=force>=0?force:Journey.friend(lv),extra=journey.round(lv,night.team[c].strength,c);extra.brave*=1-.08*Math.min(5,fails);
      game=GAMES[c];round=new Round(Journey.jumpy(lv),Math.random,game.heal,extra);round.coat=c;round.q=Journey.hard(lv);round.lv=lv;
      phase='settle';settle=1.5;Object.assign(touch,{down:false,touched:false,gone:0,speed:0,vx:0,vy:0,dx:0,dy:0,id:null});puffs.length=0;jolted=0;
      game.job=extra.job||0;game.start(round.q);api.log={alert:0,peak:0,looks:[]};look=0},
    tick(dt){time+=dt;const al=phase==='play'&&round.mood==='alert';feel(dt);const tm=game.step(dt,al,round.q);
      if(phase==='settle'){if(game.id==='clover'?touch.down:touch.touched)settle-=dt;if(settle<=0)phase='play'}
      if(phase==='play'){const L=api.log,was=round.mood;round.step(dt,round.mood==='climb'?1:tm,!!game.stall,game.flow??1,game.noise??loudness());
        if(was==='alert'){L.alert+=dt;look+=dt}else if(look){L.looks.push(look);look=0}
        L.peak=Math.max(L.peak,round.nerve);
        while(round.events.length){const e=round.events.shift();if(e==='won')phase='feed';if(e==='gone')phase='lost'}}}};
  window.__spook=api;const __spook=api;
  ${read('playtest/bots.js')}
  return {api,bots:window.bots,Round,Journey};`)(M,localStorage,el,console);
}
