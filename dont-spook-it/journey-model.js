/* The trail: five rounds make a day, then night falls. Beat five beasts and the woods are saved.
   After that the nights keep coming, and get meaner. No drawing in here, so it can be tested on its own.
   Strength and growth live in night-model.js. */

/* Each beast leaves something behind the first time you beat it. It helps for good.
   Once all five friends have beaten that beast it turns gold, and helps more */
const CHARMS=[
  {id:'antler',name:'Hollow antler',   short:'antler', does:'Ears twitch sooner before a look.',    gold:'Ears twitch a lot sooner.'},
  {id:'hush',  name:"Listener's hush", short:'hush',   does:'Slips scare your friends less.',        gold:'Slips hardly scare anyone.'},
  {id:'fangs', name:'Twin fangs',      short:'fangs',  does:'A second chance in every round.',       gold:'Two second chances a round.'},
  {id:'lamp',  name:"Lurker's lantern",short:'lantern',does:'Your friends stay calmer at night.',    gold:'Much calmer nights.'},
  {id:'mask',  name:"Copycat's mask",  short:'mask',   does:'Full meals give 1 more strength.',     gold:'Full meals give 2 more strength.'}];
/* Every friend has a knack for one beast. In the same order as the animals */
const KNACKS=[
  {beast:1,why:'hears it coming back'},
  {beast:2,why:'has the softest feet'},
  {beast:3,why:'can watch both sides'},
  {beast:4,why:'sees in the dark'},
  {beast:5,why:"can't be copied"}];
/* What the animals do differently each day. Each one is a taste of that night's beast, and none of them is just a longer wait */
const TWISTS=[
  {id:'',     name:'A quiet day',  does:'Get to know everyone.'},
  {id:'sharp',name:'Sharp ears',   does:'They can hear a hurried thumb. Move softly.'},
  {id:'twice',name:'Double takes', does:'Some look down and straight back up.'},
  {id:'dark', name:'Dark spells',  does:'The light goes out when they look.'},
  {id:'lies', name:'False alarms', does:"Ears twitch, but they don't always look."}];
/* How an animal comes over. They all take about as long, but the rhythm is different, so you can't play two alike.
   Seconds: how long it eats before each look, how long it looks, and how long a hop takes */
const TEMPERS={
  easygoing:{stops:5,graze:[2.4,3.8],stare:[1.1,1.9], hop:.82,says:'No hurry at all.'},
  skittish: {stops:7,graze:[1.6,2.7],stare:[.65,1.1],hop:.62,says:'Lots of quick looks.'},
  bold:     {stops:4,graze:[3.3,5],stare:[1.6,2.4],hop:.95,says:'Fewer looks, but it means them.'},
  moody:    {stops:5,graze:[1.6,4.6],stare:[.6,2.4],hop:.82,says:'No two looks are the same.'}};

class Journey{
  static ROUNDS=5;
  static NIGHTS=5;
  /* How far the sun has gone down before each round, and just before night. 1 is night */
  static LIGHT=[0,.1,.2,.31,.43,.49];
  /* Rounds won before there was a trail pay for this many of a later day's five, so every day still has a visit in it */
  static CREDIT=4;
  /* `level` is every round ever won and `wins` the most nights any one friend had won. Both are only for older saves.
     `everyone` says whether all five friends have beaten a beast */
  constructor({canSave=()=>true,level=0,wins=0,everyone=()=>false}={}){
    this.canSave=canSave;this.everyone=everyone;this.credit=0;
    const saved=this.read();
    if(saved){
      Object.assign(this,saved);
      /* The first trail threw away rounds that didn't fit in the day. The old round count still knows about them */
      if(saved.bank===null){this.bank=Math.max(0,level-this.level);if(this.bank)this.save()}
    }else{
      /* Rounds won say which day it is. Even someone who had held all five nights gets to play the ending */
      const nights=Math.min(wins,Math.floor(level/Journey.ROUNDS),Journey.NIGHTS-1),left=level-nights*Journey.ROUNDS,step=Math.min(Journey.ROUNDS,left);
      Object.assign(this,{nights,step,bank:left-step,told:false,tries:0,arrived:nights+1});
      if(level||wins){this.moved={rounds:level,nights};this.save()}
    }
  }
  read(){
    let s;try{s=JSON.parse(localStorage.getItem('spook-journey'))}catch{}
    if(!s||typeof s!=='object')return null;
    const n=(v,max=9999)=>Number.isSafeInteger(v)&&v>=0?Math.min(v,max):0;
    return{nights:n(s.nights),step:n(s.step,Journey.ROUNDS),bank:s.bank===undefined?null:n(s.bank),told:s.told===true,tries:n(s.tries),arrived:n(s.arrived)};
  }
  /* How much further along `s` is than this copy. Below zero means it's older */
  lead(s){return s.nights-this.nights||s.step-this.step}
  /* Takes in whatever another tab has saved since. Never goes backwards */
  refresh(){
    const s=this.canSave()&&this.read();
    if(!s)return;
    s.bank??=this.bank;
    const lead=this.lead(s);
    if(lead>0)Object.assign(this,s);
    else if(!lead){this.told||=s.told;this.tries=Math.max(this.tries,s.tries);this.arrived=Math.max(this.arrived,s.arrived);this.bank=Math.min(this.bank,s.bank)}
  }
  /* An old copy never writes over a newer one */
  save(){
    if(!this.canSave())return;
    const s=this.read();
    if(s&&this.lead(s)>0){this.refresh();return}
    const{nights,step,bank,told,tries,arrived}=this;
    try{localStorage.setItem('spook-journey',JSON.stringify({nights,step,bank,told,tries,arrived}))}catch{}
  }
  /* The rounds are numbered straight through: day 2 starts at 5 */
  get level(){return this.nights*Journey.ROUNDS+this.step}
  /* Every round this player has won, counted or still waiting to count. `credit` is how many of today's five came from before */
  get total(){return this.level+this.bank}
  get day(){return this.nights+1}
  get due(){return this.step>=Journey.ROUNDS}
  get saved(){return this.nights>=Journey.NIGHTS}
  get light(){return Journey.LIGHT[this.step]}
  has(id){return this.nights>CHARMS.findIndex(c=>c.id===id)}
  /* 0, 1 once you have it, 2 once it's gold */
  tier(id){return this.has(id)?1+(this.everyone(CHARMS.findIndex(c=>c.id===id)+1)?1:0):0}
  /* Take a mark when a round or a night starts and hand it back with the result. The result only counts while the trail
     is still standing there. If this or another tab got past it in the meantime these say no, and the caller pays nothing */
  mark(){this.refresh();return this.nights+':'+this.step}
  holds(mark){return mark===this.mark()}
  advance(mark){if(!this.holds(mark)||this.due)return false;this.step++;this.save();return true}
  win(mark){
    if(!this.holds(mark)||!this.due)return false;
    this.nights++;this.step=this.credit=Math.min(Journey.CREDIT,this.bank);this.bank-=this.step;this.tries=0;this.save();return true;
  }
  /* Losing teaches your friend something, up to three times a night. Each try after that is a little easier too */
  lose(mark){if(!this.holds(mark)||!this.due)return false;this.tries++;this.save();return this.tries<=3}
  tell(){this.refresh();this.told=true;this.save()}
  /* A new day walks you into the next forest, once. After that the World button is yours */
  /* The last beast is gone and nobody has watched the sun come up yet. It waits, even if the game was closed on the win card */
  get sunrise(){return this.nights===Journey.NIGHTS&&!this.step&&this.arrived<=Journey.NIGHTS}
  arrive(){this.refresh();if(this.arrived>=this.day)return -1;this.arrived=this.day;this.save();return Journey.world(this.day)}
  /* The sixth forest opens when the woods are saved, and day 6 starts there */
  static world(day){return day<=5?day-1:[5,0,1,2,3,4][(day-6)%6]}

  static dayOf(level){return Math.floor(level/Journey.ROUNDS)+1}
  /* Everyone comes by once a day. The first day introduces them, after that the order is shuffled.
     It's the same shuffle every time, so closing the game can't change who's next.
     Nobody keeps their place from the day before, no two follow each other twice, and nobody comes twice in a row across a night */
  static order(day){
    const known=Journey.orders;
    for(let d=known.length+1;d<=day;d++){
      const was=known[d-2],after=was.slice(1).map((a,i)=>was[i]*5+a);
      let s=d*7919,pick;const r=()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
      for(let k=0;k<500&&!pick;k++){
        const o=[0,1,2,3,4];for(let i=o.length;--i;){const j=Math.floor(r()*(i+1));[o[i],o[j]]=[o[j],o[i]]}
        if(o[0]!==was[4]&&o.every((a,i)=>a!==was[i]&&(!i||!after.includes(o[i-1]*5+a)&&Math.abs(o[i-1]-a)!==4)))pick=o;
      }
      known.push(pick);
    }
    return[...known[day-1]];
  }
  static orders=[[0,1,2,3,4]];
  /* Everybody is easygoing on the day you meet them. After that each one is in a different mood than it was yesterday,
     and never in the same one as whoever came just before */
  static temper(day,animal){return day<2?'easygoing':['skittish','bold','easygoing','moody'][(animal+day)%4]}
  /* Each animal has two versions of its job. Day 3 brings the second ones. From day 6 on every animal swaps daily */
  static job(day,animal){return day<6?+(day===3||day===5):(day+animal)%2}
  static friend(level){return Journey.order(Journey.dayOf(level))[level%Journey.ROUNDS]}
  static twists(day){return day<=5?[TWISTS[day-1]]:[TWISTS[1+(day-6)%4],TWISTS[1+(day-5)%4]]}

  /* How jumpy the animal is, and how fast the round's job goes */
  static jumpy(level){return level<5?level*.6:Math.min(9,2.4+(level-4)*.3)}
  static hard(level){return level<5?1:Math.min(2,1+(level-4)*.042)}
  /* Every miss in a row makes the next try kinder. A shaky thumb needs two or three goes on the hardest days, not ten */
  static kinder(misses){return 1-.14*Math.min(5,misses)}
  /* Strength by day: a stronger friend takes longer to spook */
  static brave(strength){return 1-.35*Math.min(1,strength/30)-.15*Math.min(1,Math.max(0,strength-30)/70)}
  /* Everything that shapes a round besides how jumpy the animal is */
  round(level,strength=0,animal=Journey.friend(level)){
    const day=Journey.dayOf(level),temper=Journey.temper(day,animal);
    return{twist:Journey.twists(day).map(t=>t.id).filter(Boolean),temper,pace:TEMPERS[temper],job:Journey.job(day,animal),brave:Journey.brave(strength),armor:Journey.brave(strength),
      warn:[0,.16,.28][this.tier('antler')],soft:[1,.8,.6][this.tier('hush')],spare:this.tier('fangs')};
  }
  /* What the mask adds to a meal once it's finished, whatever was in it */
  get treat(){return this.tier('mask')}

  /* Nights past the fifth bring the same beasts back, faster */
  static beast(night){return(night-1)%5+1}
  static fierce(night){return night<=5?night:Math.min(7,5+Math.ceil((night-5)/5))}
  /* Set right where one friend lands on after-round meals and guarding alone, so a little extra feeding always pays */
  static need(night){return night<=5?[5,14,24,35,48][night-1]:48+8*(night-5)}
  /* What a friend brings besides its strength: a knack for this beast, and surprise once the beast has met others but not this one.
     Big enough that the strongest friend isn't always the best one */
  static help(night,friend,met=true){
    const need=Journey.need(night),k=KNACKS[friend],out=[];
    if(k.beast===Journey.beast(night))out.push({n:Math.round(need*.4),why:k.why,knack:true});
    if(night>5&&!met)out.push({n:Math.round(need*.25),why:'is new to it'});
    return out;
  }
  hunt(night){return{need:Journey.need(night),calm:[1,.9,.8][this.tier('lamp')],mercy:night===this.day?Math.min(1,this.tries/6):0}}
}
if(typeof module!=='undefined')module.exports={Journey,CHARMS,KNACKS,TWISTS,TEMPERS};
