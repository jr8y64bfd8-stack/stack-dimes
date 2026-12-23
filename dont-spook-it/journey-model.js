/* The trail: five rounds make a day, then night falls. Beat five beasts and the woods are saved.
   After that the nights keep coming, and get meaner. No drawing in here, so it can be tested on its own.
   Strength and growth live in night-model.js. */

/* Each beast leaves something behind the first time you beat it. It helps for good */
const CHARMS=[
  {id:'antler',name:'Hollow antler',    does:'Ears twitch sooner before they go up.'},
  {id:'hush',  name:"Listener's hush",  does:'Slips scare your friends less.'},
  {id:'fangs', name:'Twin fangs',       does:'One second chance in every round.'},
  {id:'lamp',  name:"Lurker's lantern", does:'Your friends stay calmer at night.'},
  {id:'mask',  name:"Copycat's mask",   does:'Every meal gives 1 more strength.'}];
/* What the animals do differently each day. Each one is a taste of that night's beast */
const TWISTS=[
  {id:'',     name:'A quiet day',  does:'Get to know everyone.'},
  {id:'long', name:'Long looks',   does:'They stare longer today.'},
  {id:'twice',name:'Double takes', does:'They might look twice in a row.'},
  {id:'dark', name:'Dark spells',  does:'The light goes out when they look.'},
  {id:'lies', name:'False alarms', does:"Ears twitch, but they don't always look."}];

class Journey{
  static ROUNDS=5;
  static NIGHTS=5;
  /* How far the sun has gone down before each round, and just before night. 1 is night */
  static LIGHT=[0,.1,.2,.31,.43,.49];
  /* Only for saves from before the trail: `level` is rounds won, `wins` the most nights any one friend had won */
  constructor({canSave=()=>true,level=0,wins=0}={}){
    this.canSave=canSave;
    const saved=this.read();
    if(saved)Object.assign(this,saved);
    else{
      /* Rounds won say which day it is. Even someone who had held all five nights gets to play the ending */
      const nights=Math.min(wins,Math.floor(level/Journey.ROUNDS),Journey.NIGHTS-1);
      Object.assign(this,{nights,step:Math.min(Journey.ROUNDS,level-nights*Journey.ROUNDS),told:false,tries:0,arrived:nights+1});
      if(level||wins)this.save();
    }
  }
  read(){
    let s;try{s=JSON.parse(localStorage.getItem('spook-journey'))}catch{}
    if(!s||typeof s!=='object')return null;
    const n=(v,max=9999)=>Number.isSafeInteger(v)&&v>=0?Math.min(v,max):0;
    return{nights:n(s.nights),step:n(s.step,Journey.ROUNDS),told:s.told===true,tries:n(s.tries),arrived:n(s.arrived)};
  }
  save(){
    if(!this.canSave())return;
    const{nights,step,told,tries,arrived}=this;
    try{localStorage.setItem('spook-journey',JSON.stringify({nights,step,told,tries,arrived}))}catch{}
  }
  /* Another tab may be further along. Never go backwards */
  refresh(){
    const s=this.canSave()&&this.read();
    if(!s)return;
    if(s.nights>this.nights||s.nights===this.nights&&s.step>this.step)Object.assign(this,s);
    else this.told||=s.told;
  }
  /* The rounds are numbered straight through: day 2 starts at 5 */
  get level(){return this.nights*Journey.ROUNDS+this.step}
  get day(){return this.nights+1}
  get due(){return this.step>=Journey.ROUNDS}
  get saved(){return this.nights>=Journey.NIGHTS}
  get light(){return Journey.LIGHT[this.step]}
  has(id){return this.nights>CHARMS.findIndex(c=>c.id===id)}
  advance(){this.refresh();if(!this.due){this.step++;this.save()}}
  win(){this.refresh();this.nights++;this.step=0;this.tries=0;this.save()}
  /* Losing teaches your friend something, up to three times a night. Each try after that is a little easier too */
  lose(){this.tries++;this.save();return this.tries<=3}
  tell(){this.told=true;this.save()}
  /* A new day walks you into the next forest, once. After that the World button is yours */
  arrive(){if(this.arrived===this.day)return -1;this.arrived=this.day;this.save();return(this.day-1)%5}

  static dayOf(level){return Math.floor(level/Journey.ROUNDS)+1}
  /* Everyone comes by once a day. The first day introduces them, after that the order is shuffled.
     It's the same shuffle every time, so closing the game can't change who's next */
  static order(day){
    const shuffle=d=>{
      const o=[0,1,2,3,4];if(d<2)return o;
      let s=d*7919;const r=()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
      for(let i=o.length;--i;){const j=Math.floor(r()*(i+1));[o[i],o[j]]=[o[j],o[i]]}
      return o};
    const o=shuffle(day);
    /* Never the same animal twice in a row across a night */
    if(day>1&&o[0]===Journey.order(day-1)[4])[o[0],o[1]]=[o[1],o[0]];
    return o;
  }
  static friend(level){return Journey.order(Journey.dayOf(level))[level%Journey.ROUNDS]}
  static twists(day){return day<=5?[TWISTS[day-1]]:[TWISTS[1+(day-6)%4],TWISTS[1+(day-5)%4]]}

  /* How jumpy the animal is, and how fast the round's job goes */
  static jumpy(level){return level<5?level*.6:Math.min(6,2.2+(level-4)*.3)}
  static hard(level){return level<5?1:Math.min(1.75,1+(level-4)*.06)}
  /* Strength by day: a stronger friend takes longer to spook */
  static brave(strength){return 1-.35*Math.min(1,strength/30)-.15*Math.min(1,Math.max(0,strength-30)/70)}
  /* Everything that shapes a round besides how jumpy the animal is */
  round(level,strength=0){
    return{twist:Journey.twists(Journey.dayOf(level)).map(t=>t.id).filter(Boolean),brave:Journey.brave(strength),
      warn:this.has('antler')?.16:0,soft:this.has('hush')?.8:1,spare:this.has('fangs')?1:0};
  }

  /* Nights past the fifth bring the same beasts back, faster */
  static beast(night){return(night-1)%5+1}
  static fierce(night){return night<=5?night:Math.min(7,5+Math.ceil((night-5)/5))}
  /* Set right where one friend lands on after-round meals and guarding alone, so a little extra feeding always pays */
  static need(night){return night<=5?[5,14,24,35,48][night-1]:48+12*(night-5)}
  hunt(night){return{need:Journey.need(night),calm:this.has('lamp')?.9:1,mercy:night===this.day?Math.min(1,this.tries/6):0}}
}
if(typeof module!=='undefined')module.exports={Journey,CHARMS,TWISTS};
