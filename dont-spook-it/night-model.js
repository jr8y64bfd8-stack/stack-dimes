// Each friend keeps its own trail. Never write over the old upgrade save.
class NightModel {
  constructor(){
    const load=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
    const count=(n,max)=>Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0;
    const saved=load('spook-trail-v2'),old=load('spook-night-v1');
    const favorites=load('spook-favs2'),pals=load('spook-pals');
    this.team=Array.from({length:5},(_,i)=>{
      const prior=old?.team?.[i],entry=saved?.[i];
      const spent=['strength','vitality','instinct'].reduce((v,k)=>v+count(prior?.[k],5),0);
      const credit=Math.max(count(pals?.[i]?.snacks,3),Array.isArray(favorites)&&favorites.includes(i)?2:0);
      return {food:count(entry?.food??credit,20),wins:count(entry?.wins,5),bonus:Math.min(5,spent+count(old?.points,5))};
    });
    this.events=[];
    this.select(0);
  }
  save(){
    try{localStorage.setItem('spook-trail-v2',JSON.stringify(this.team))}catch{}
  }
  feed(i,favorite){
    const pet=this.team[i],before=pet.food;
    pet.food=Math.min(20,before+(favorite?2:1));
    this.save();
    return pet.food-before;
  }
  select(i){
    this.coat=i;
    this.pet=this.team[i];
    this.phase='ready';
    this.elapsed=0;
    this.events.length=0;
    this.wave=Math.min(5,this.pet.wins+1);
    this.required=[1,3,5,8,12][this.wave-1];
  }
  growth(i){
    const pet=this.team[i],strength=pet.food+pet.bonus;
    const thresholds=[0,1,3,6,10];
    const stage=thresholds.filter(n=>strength>=n).length-1;
    const label=['Young','Growing','Mature','Guardian','Legendary'][stage];
    return {stage,label,strength,next:thresholds[stage+1]};
  }
  get strength(){return this.pet.food+this.pet.bonus}
  get ready(){return this.strength>=this.required}
  get warning(){return this.phase==='signal'}
  get window(){return 1.4+Math.min(1,Math.max(0,this.strength-this.required)*.2)}
  start(){
    if(!this.ready||this.phase!=='ready')return false;
    this.phase='wait';
    this.delay=1.6+Math.random()*1.4;
    return true;
  }
  hold(){
    if(this.phase!=='wait')return;
    this.phase='hold';
    this.elapsed=0;
  }
  cancel(){
    if(['hold','signal'].includes(this.phase))this.phase='wait';
  }
  release(){
    if(this.phase==='hold')this.finish('early');
    else if(this.phase==='signal'){
      this.phase='rush';
      this.elapsed=0;
      this.events.push('special');
    }
  }
  finish(reason){
    this.phase=reason==='won'?'won':'lost';
    this.reason=reason;
    this.events.push(this.phase);
  }
  step(dt){
    if(!Number.isFinite(dt)||dt<=0)return;
    this.elapsed+=Math.min(dt,.1);
    if(this.phase==='hold'&&this.elapsed>=this.delay){
      this.phase='signal';
      this.elapsed=0;
      this.events.push('signal');
    }else if(this.phase==='signal'&&this.elapsed>=this.window)this.finish('late');
    else if(this.phase==='rush'&&this.elapsed>=.26){
      this.phase='burst';
      this.elapsed=0;
      this.events.push('burst');
      this.pet.wins=Math.min(5,this.pet.wins+1);
      this.save();
    }else if(this.phase==='burst'&&this.elapsed>=1.1)this.finish('won');
  }
}
