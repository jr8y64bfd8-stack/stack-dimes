// Strength, meals and growth. Each friend keeps its own. The trail itself is journey-model.js.
// Never write over the older saves (spook-trail-v2, spook-night-v1): they're only read, once.
class NightModel {
  static DAILY_STRENGTH=4;            // snacks in Your woods, per friend, per day on the calendar
  static MEAL_SIZE=3;
  static STAGES=['Young','Bold','Strong','Guardian','Legendary'];
  static GROWS=[0,8,18,30,45];        // strength for each stage
  static BEST=5;                      // Legendary also takes every heart
  constructor({canSave=()=>true,day=()=>new Date().toDateString(),love}={}){
    this.day=day;this.canSave=canSave;
    const load=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
    const count=(n,max)=>Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0;
    const saved=load('spook-trail-v3'),pals=load('spook-pals');
    this.love=love??(i=>pals?.[i]?.love??0);
    if(Array.isArray(saved))this.team=Array.from({length:5},(_,i)=>{
      const s=saved[i];
      return {strength:count(s?.strength,99999),legacy:count(s?.legacy,4),guards:count(s?.guards,99999),beat:count(s?.beat,31),
        day:typeof s?.day==='string'?s.day:'',earned:count(s?.earned,NightModel.DAILY_STRENGTH)};
    });
    else this.team=this.older(load,count,pals);
    /* Saves from before the board don't say who beat which beast */
    this.unsaid=!(Array.isArray(saved)&&saved.some(s=>Number.isInteger(s?.beat)));
    this.snapshot=JSON.stringify(saved);
    this.select(0);
  }
  /* `beat` has one bit for every beast that friend has beaten. Older saves only know how many nights each one won,
     so those are handed out in order, starting with whoever stood guard the most. Nobody loses a night */
  credit(nights){
    if(!this.unsaid)return;
    this.unsaid=false;let k=0;const last=Math.min(5,nights);
    if(!last)return;
    for(const t of [...this.team].sort((a,b)=>b.guards-a.guards))for(let n=0;n<t.guards&&k<last;n++)t.beat|=1<<k++;
    this.save();
  }
  /* Did this friend just beat this beast for the first time? */
  mark(i,beast){this.refresh();const bit=1<<beast-1,t=this.team[i];if(t.beat&bit)return false;t.beat|=bit;this.save();return true}
  met(i,beast){return!!(this.team[i].beat>>beast-1&1)}
  /* How many friends have beaten this beast, and how many of the 25 pairs are done */
  count(beast){return this.team.filter((_,i)=>this.met(i,beast)).length}
  get pairs(){let n=0;for(let b=1;b<=5;b++)n+=this.count(b);return n}
  /* Saves from before the trail. The numbers are bigger now, so the same care is worth twice as much,
     and nobody shrinks: how a friend looked is kept as the least it can be */
  older(load,count,pals){
    const saved=load('spook-trail-v2'),first=load('spook-night-v1'),favorites=load('spook-favs2');
    return Array.from({length:5},(_,i)=>{
      const prior=first?.team?.[i],entry=saved?.[i];
      const spent=['strength','vitality','instinct'].reduce((v,k)=>v+count(prior?.[k],5),0);
      const credit=Math.max(count(pals?.[i]?.snacks,3),Array.isArray(favorites)&&favorites.includes(i)?2:0);
      const strength=count(entry?.food??credit,20)+Math.min(5,spent+count(first?.points,5));
      const hearts=Math.floor(Math.max(0,Math.min(50,Number(this.love(i))||0))/10);
      let stage=entry?.legacy===undefined?[1,3,6,10].filter(n=>strength>=n).length:count(entry.legacy,4);
      while(stage<4&&strength>=[1,5,12,20][stage]&&hearts>=[1,2,3,5][stage])stage++;
      return {strength:strength*2,legacy:stage,guards:count(entry?.wins,5),beat:0,
        day:typeof entry?.day==='string'?entry.day:'',earned:count(entry?.earned,NightModel.DAILY_STRENGTH)};
    });
  }
  // Other tabs can finish a night or feed someone between visits.
  refresh(){
    if(!this.canSave())return;
    let raw;
    try{raw=localStorage.getItem('spook-trail-v3')}catch{return}
    if(!raw||raw===this.snapshot)return;
    const latest=new NightModel({day:this.day,love:this.love});
    this.team=latest.team;
    this.pet=this.team[this.coat];
    this.snapshot=latest.snapshot;
  }
  save(){
    if(!this.canSave())return;
    try{this.snapshot=JSON.stringify(this.team);localStorage.setItem('spook-trail-v3',this.snapshot)}catch{}
  }
  /* Anything earned by playing. No daily limit */
  add(i,n){this.refresh();const gain=Math.max(0,Math.round(n));this.team[i].strength+=gain;this.save();return gain}
  /* Snacks in Your woods: a few a day for each friend, for showing up */
  remaining(i){
    const p=this.team[i];
    return NightModel.DAILY_STRENGTH-(p.day===this.day()?p.earned:0);
  }
  feed(i,favorite){
    this.refresh();
    const pet=this.team[i],day=this.day();
    if(day!==pet.day){pet.day=day;pet.earned=0}
    const gain=Math.min(favorite?2:1,NightModel.DAILY_STRENGTH-pet.earned);
    pet.strength+=gain;
    pet.earned+=gain;
    this.save();
    return gain;
  }
  /* The meal after a round. Its favorite fills it up for the whole amount, whenever it comes.
     Without it, three snacks get you all but the last one. `extra` comes on top of either once it's full */
  meal(i,{top=4,extra=0}={}){
    let eaten=0,total=0,full=false;
    return {
      get full(){return full},
      get total(){return total},
      take:favorite=>{
        if(full)return null;
        eaten++;
        full=favorite||eaten>=NightModel.MEAL_SIZE;
        const gain=this.add(i,(favorite?top-total:total<top-1?1:0)+(full?extra:0));
        total+=gain;
        return gain;
      }
    };
  }
  select(i){this.coat=i;this.pet=this.team[i]}
  /* Stood guard all night */
  guarded(i,n){this.refresh();this.team[i].guards++;return this.add(i,n)}
  hearts(i){
    const love=Number(this.love(i));
    return Number.isFinite(love)?Math.max(0,Math.min(5,Math.floor(love/10))):0;
  }
  growth(i){
    const pet=this.team[i],strength=pet.strength,hearts=this.hearts(i),{GROWS,BEST,STAGES}=NightModel;
    let stage=pet.legacy;
    while(stage<4&&strength>=GROWS[stage+1]&&(stage<3||hearts>=BEST))stage++;
    /* Past Legendary the looks stay the same, but the number keeps going */
    const extra=stage===4?Math.max(0,Math.floor((strength-GROWS[4])/20)):0;
    const label=STAGES[stage]+(extra?' +'+extra:'');
    const from=stage===4?GROWS[4]+extra*20:GROWS[stage],next=stage===4?from+20:GROWS[stage+1];
    const goal=(stage===4?'Legendary +'+(extra+1):STAGES[stage+1])+' at '+next+(stage===3&&hearts<BEST?' and '+BEST+' hearts':'');
    return {stage,extra,label,strength,hearts,from,next,goal};
  }
  get strength(){return this.pet.strength}
  /* Whoever is best placed to stand guard. `help` is what each one brings on top of its strength */
  strongest(among=5,help=()=>0){const of=i=>this.team[i].strength+help(i);let best=0;for(let i=1;i<among;i++)if(of(i)>of(best)||of(i)===of(best)&&help(i)>help(best))best=i;return best}
}
