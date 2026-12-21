// Each friend keeps its own trail. Never write over the old upgrade save.
class NightModel {
  static DAILY_STRENGTH=4;
  static MEAL_SIZE=3;
  constructor({day=()=>new Date().toDateString(),love}={}){
    this.day=day;
    const load=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
    const count=(n,max)=>Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0;
    const saved=load('spook-trail-v2'),old=load('spook-night-v1');
    const favorites=load('spook-favs2'),pals=load('spook-pals');
    this.love=love??(i=>pals?.[i]?.love??0);
    this.team=Array.from({length:5},(_,i)=>{
      const prior=old?.team?.[i],entry=saved?.[i];
      const spent=['strength','vitality','instinct'].reduce((v,k)=>v+count(prior?.[k],5),0);
      const credit=Math.max(count(pals?.[i]?.snacks,3),Array.isArray(favorites)&&favorites.includes(i)?2:0);
      const food=count(entry?.food??credit,20),bonus=Math.min(5,spent+count(old?.points,5));
      // Only grandfather pre-cap appearances. New meals never use the old curve.
      const legacy=entry?.legacy===undefined?[1,3,6,10].filter(n=>food+bonus>=n).length:count(entry.legacy,4);
      return {food,bonus,legacy,wins:count(entry?.wins,5),
        day:typeof entry?.day==='string'?entry.day:'',earned:count(entry?.earned,NightModel.DAILY_STRENGTH)};
    });
    this.events=[];
    this.select(0);
  }
  save(){
    try{localStorage.setItem('spook-trail-v2',JSON.stringify(this.team))}catch{}
  }
  remaining(i){
    const p=this.team[i];
    return NightModel.DAILY_STRENGTH-(p.day===this.day()?p.earned:0);
  }
  feed(i,favorite){
    const pet=this.team[i],day=this.day();
    if(day!==pet.day){pet.day=day;pet.earned=0}
    const gain=Math.min(favorite?2:1,NightModel.DAILY_STRENGTH-pet.earned,20-pet.food);
    pet.food+=gain;
    pet.earned+=gain;
    this.save();
    return gain;
  }
  meal(i){
    let eaten=0;
    return {
      get full(){return eaten>=NightModel.MEAL_SIZE},
      take:favorite=>{
        if(eaten>=NightModel.MEAL_SIZE)return null;
        eaten++;
        return this.feed(i,favorite);
      }
    };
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
    const thresholds=[0,1,5,12,20],requiredHearts=[0,1,2,3,5];
    const love=Number(this.love(i));
    const hearts=Number.isFinite(love)?Math.max(0,Math.min(5,Math.floor(love/10))):0;
    let stage=pet.legacy;
    while(stage<4&&strength>=thresholds[stage+1]&&hearts>=requiredHearts[stage+1])stage++;
    const label=['Young','Growing','Mature','Guardian','Legendary'][stage];
    const needStrength=Math.max(0,(thresholds[stage+1]??0)-strength);
    const needHearts=Math.max(0,(requiredHearts[stage+1]??0)-hearts);
    const missing=[];
    if(needHearts)missing.push(needHearts+' more heart'+(needHearts===1?'':'s'));
    if(needStrength)missing.push(needStrength+' strength');
    return {stage,label,strength,hearts,needs:missing.length?'Needs '+missing.join(' and '):''};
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
