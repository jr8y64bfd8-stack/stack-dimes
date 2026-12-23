import { readFileSync } from 'node:fs';
function runSmoke(html){
 const assert=(v,msg)=>{if(!v)throw Error(msg)};
 const classic=html.match(/<script>\s*(\/\* -+ The rules[\s\S]*?)<\/script>/),module=html.match(/<script type="module">\s*([\s\S]*?)<\/script>/);assert(classic&&module,'Missing scripts');
 const {Round,Hand,COATS,TRACKS,VOICES,normalizeMusicChoice}=new Function(classic[1]+'\nreturn {Round,Hand,COATS,TRACKS,VOICES,normalizeMusicChoice};')();
 new (async function(){}).constructor(module[1].replace(/^import \* as THREE from 'three';\s*/,''));
 let wins=0,losses=0,bars=0;
 for(const c of COATS){const r=new Round(c.jumpy,()=>.42);for(let i=0;i<5000&&!['won','gone'].includes(r.mood);i++)r.step(.02,1,false);assert(r.mood==='won','Steady round should win: '+c.kind);wins++;const bad=new Round(c.jumpy,()=>.42);for(let i=0;i<500&&!['won','gone'].includes(bad.mood);i++)bad.step(.02,12,false);assert(bad.mood==='gone','Excess movement should lose: '+c.kind);losses++}
 const table=new Round(0,()=>.42);for(let i=0;i<1500;i++)table.step(.02,1,true);assert(table.at===0&&table.mood==='graze','Table must not progress');
 const hand=new Hand();for(let i=0;i<160;i++)hand.feed({acceleration:{x:0,y:0,z:0},rotationRate:{alpha:0,beta:0,gamma:0}},.02);assert(hand.table&&hand.seen>0,'Motion detector');hand.settle();assert(Number.isFinite(hand.base)&&hand.base>=.55&&hand.base<=2.4,'Calibration');
 assert(TRACKS.length===7&&new Set(TRACKS.map(t=>t.name)).size===7,'Seven unique tracks');
 for(const t of TRACKS){assert(VOICES[t.lead]&&VOICES[t.left]&&t.tunes.length>0,'Track voice');for(const tune of t.tunes){assert(tune.beat>0&&tune.bars.length>0,'Tempo');for(const [n,bass,left,mel]of tune.bars){assert(n>0&&bass>=0&&bass<=127&&left.every(x=>Number.isInteger(x)&&x>=0&&x<=127)&&mel.every(([q,m])=>q>=0&&q<n&&Number.isInteger(m)&&m>=0&&m<=127),'Invalid bar: '+t.name);bars++}}}
 const start=module[1].indexOf('const WORLDS=['),end=module[1].indexOf('/* ---------- Biome scene ---------- */');assert(start>=0&&end>start,'Biome data');
 const {WORLDS,WORLD_TRACKS,worldColor,chosenTrack}=new Function(module[1].slice(start,end)+'\nreturn {WORLDS,WORLD_TRACKS,worldColor,chosenTrack};')();
 assert(WORLDS.length===6&&WORLD_TRACKS.length===6&&WORLD_TRACKS.every(n=>n>=0&&n<TRACKS.length),'World track links');
 assert(new Set(WORLDS.map((_,i)=>worldColor(i,0x3f8d6c))).size===6,'Terrain colors');
 assert(new Set(WORLDS.map((_,i)=>worldColor(i,0xe8694f))).size===6,'Canopy colors');
 assert(normalizeMusicChoice(null,'6',7)==='off'&&normalizeMusicChoice(null,null,7)==='auto'&&normalizeMusicChoice('6',null,7)==='6','Music migration');
 assert(chosenTrack('auto',4)===6&&chosenTrack('off',4)===0&&chosenTrack('2',4)===2,'Track selection');
 return {scripts:"parsed",steadyWins:wins,excessMovementLosses:losses,tableAndCalibration:"passed",tracks:TRACKS.length,musicBars:bars,worlds:WORLDS.length,paletteAndPreferenceTests:"passed"};
}
console.log(runSmoke(readFileSync(new URL('./index.html',import.meta.url),'utf8')));
