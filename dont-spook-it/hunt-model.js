/* Night hunt rules. No drawing in here, so it can be tested on its own.
   Daytime: be gentle so it trusts you. Night: keep your friend calm, and freeze when the beast looks.
   Two things can go wrong. `fear` is your friend's panic (petting brings it down).
   `seen` is how sure the beast is (moving while it stares pushes it up). */
const BEASTS=[
  {name:'The Hollow',  tip:'When the ears go up, freeze.',                   trick:'It may walk off. Don\'t trust that.'},
  {name:'The Listener',tip:'It has no eyes. Pet slowly, it hears everything.',trick:'Fast petting makes noise.'},
  {name:'The Twins',   tip:'Two of them. When one looks away, check the other.',trick:'They take turns.'},
  {name:'The Lurker',  tip:'It only moves in the dark. Watch the lantern.',    trick:'When the lantern flickers, freeze.'},
  {name:'The Copycat', tip:'It knows every trick, and it lies.',               trick:'It fakes its jump. Wait for LET GO.'}];
class Hunt{
  constructor({night=1,level=night,hearts=0,strength=0,need=[5,14,24,35,48][night-1],calm=1,mercy=0,rnd=Math.random}={}){
    this.night=night;this.level=level;this.rnd=rnd;
    this.q=1+(level-1)*.11;                       /* pace: how fast everything happens */
    /* Strength against what this night asks for. 0 is just enough, 1 is twice as strong as it needs to be */
    const edge=Math.max(-.6,Math.min(1,(strength-need)/need));
    this.brave=(1-.07*Math.min(5,hearts))*calm*(1-.2*edge)*(1-.3*mercy);   /* hearts: fear builds slower */
    this.slack=20+Math.max(0,Math.min(20,.4*strength-1))*.9;    /* strength: more room to twitch, */
    this.guts=(1-(edge>0?.4:.5)*edge)*(1-.45*mercy);            /* and the beast takes longer to be sure. Mercy grows with every loss */
    /* What strength takes for you, next to a friend who was never fed. Shown on the bar */
    this.armor=(1-(edge>0?.4:.5)*edge)/1.3;this.block=this.rest=0;this.stood=false;
    this.loudAt=night===2?380:950;                /* the Listener hears a hurried hand */
    this.fear=.28;this.seen=0;this.t=0;this.peak=0;this.caught=0;this.stroked=0;
    this.off=0;this.events=[];this.side=rnd()<.5?-1:1;
    this.beats=this.script();this.i=-1;this.state='';this.next();
  }
  /* What comes tonight. `c` is how close it feels, 0 to 1. `who` is which twin */
  script(){
    const r=this.rnd,q=this.q,L=this.level,N=this.night,B=[];
    const calm=(a,b,c,spot,who=0)=>B.push({k:'stalk',d:(a+r()*(b-a))/Math.sqrt(q),c,spot,who});
    const stare=(c,long=0,who=0)=>B.push({k:'stare',d:1.1+r()*.7+long+.1*(L-1),c,who});
    const look=(c,long=0,who=0,quick=1)=>{
      if(L>=2&&N!==4&&r()<.16+.06*L)B.push({k:'tease',d:.55,c,who});       /* ears flick, but it doesn't look */
      B.push({k:'warn',d:Math.max(.46,.8-.075*(L-1))*quick,c,who});stare(c,long,who)};
    const dark=(c,spot,long=0)=>{B.push({k:'flick',d:Math.max(.4,.62-.04*(L-1)),c});B.push({k:'dark',d:.7,c,spot});stare(c,long)};
    const leave=()=>{B.push({k:'leave',d:2.1,c:.3,spot:3});B.push({k:'quiet',d:2.2+r()*1.6,c:.12,spot:3});B.push({k:'back',d:.5,c:.6,spot:4});stare(.65,.2)};
    const finale=()=>{B.push({k:N===4?'flick':'warn',d:.8,c:.9});if(N===4)B.push({k:'dark',d:.7,c:.95,spot:7});B.push({k:'loom',d:2.2+r()*.5+.12*(L-1),c:1})};
    const spring=()=>{B.push({k:'coil',d:1.15,c:1});B.push({k:'lunge',d:Math.max(.95,1.7-.14*(L-1)),c:1})};
    B.push({k:'brush',d:3.4,c:0,spot:0});
    if(N===1){look(.05);calm(3.2,4.2,.2,1);look(.25);calm(3,4,.45,2);look(.5);leave();calm(2.8,3.8,.7,5);look(.75);calm(2.6,3.4,.85,7);finale();spring()}
    if(N===2){look(.05);calm(3.2,4.2,.2,1);look(.25,.2);calm(2.8,3.6,.45,2);B.push({k:'snap',d:.7,c:.45});look(.5,.4);calm(3,3.8,.7,5);look(.75);calm(2.2,3,.8,6);look(.82,.3);calm(2.6,3.4,.85,7);finale();spring()}
    if(N===3){look(.05);calm(3,4,.2,1);look(.25);calm(1.6,2.1,.3,1,1);look(.35,0,1);calm(3,3.8,.5,2);look(.55,0,0);look(.55,0,1,.85);calm(3,3.8,.7,5,1);look(.72,.1,1);calm(1.8,2.4,.75,5);look(.78,0,0);calm(2.6,3.4,.85,7);finale();spring()}
    if(N===4){dark(.1,1);calm(3,4,.25,1);dark(.4,2);calm(3,3.8,.45,2);dark(.55,4);calm(1.4,2,.6,4);dark(.7,5,.2);calm(3,3.8,.72,5);dark(.8,6);calm(2.6,3.4,.85,6);finale();spring()}
    if(N===5){look(.05);calm(3,4,.2,1);look(.25);calm(2.8,3.6,.45,2);look(.5);leave();calm(2.8,3.6,.7,5);dark(.75,6);calm(2.6,3.4,.8,6);B.push({k:'coil',d:.9,c:.85});B.push({k:'feint',d:.75,c:.85});calm(2.6,3.4,.85,7);finale();spring()}
    return B;
  }
  get beast(){return BEASTS[this.night-1]}
  get beat(){return this.beats[this.i]}
  get looking(){return this.state==='stare'||this.state==='loom'}
  get canStroke(){return ['brush','stalk','leave','quiet','snap'].includes(this.state)}
  get over(){return this.state==='won'||this.state==='lost'||this.state==='charge'}
  next(){const b=this.beats[++this.i];this.state=b.k;this.left=this.len=b.d;this.late=0;if(b.k==='snap')this.fear=Math.min(.95,this.fear+.16);this.events.push(b.k)}
  lose(why){if(this.over)return;this.why=why;this.state='lost';this.events.push('lost')}
  jolt(n){this.seen=Math.min(1,this.seen+n);this.caught++;this.events.push('caught')}
  /* You take your hand off */
  release(){
    if(this.over)return;
    if(this.state==='lunge'){this.state='charge';this.events.push('charge');return}
    if(this.state==='coil'||this.state==='feint'){this.jolt(.34);return}
    if(this.looking)this.jolt(.3);
  }
  grab(){if(this.looking)this.jolt(.16)}
  /* speed = thumb speed in px a second on a 390-wide screen */
  step(dt,held,speed){
    if(this.over)return;
    this.t+=dt;const b=this.beat,c=b.c,st=this.state,tense=this.looking||st==='coil'||st==='feint';
    this.off=held?0:this.off+dt;
    let up=(.05+.062*c)*(tense?1.2:1)*this.brave*(.78+.03*(this.level-1));   /* night 1 is forgiving */
    if(st==='lunge')up=0;
    if(st==='quiet'||st==='leave')up*=.5;
    if(this.off>.35&&st!=='lunge')up+=.24;
    // Even a max-strength friend's safe drift must never count as petting.
    const good=held&&this.canStroke&&speed>38?Math.min(1,speed/85)*(speed<600?1:Math.max(.3,1-(speed-600)/600)):0;   /* a quick rub still helps, a little less */
    this.fear=Math.max(0,this.fear+(up-.4*good)*dt);this.stroked+=good*dt;
    this.loud=held&&!this.looking&&speed>this.loudAt;
    if(this.looking){this.late+=dt;
      if(this.late>.24-.02*(this.level-1)&&held){const over=speed-this.slack;if(over>0){const up=Math.min(1,.2+over/210)*(2.2+.4*(this.level-1))*this.guts*dt;this.seen+=up;this.block+=up*(1/this.armor-1);this.rest=.7;if(!this.hot){this.hot=true;this.caught++;this.events.push('caught')}}else if(speed<this.slack*.6)this.hot=false}}
    else{this.hot=false;if(this.loud)this.seen+=(this.night===2?.42:.3)*dt;else this.seen=Math.max(0,this.seen-.05*dt)}
    this.peak=Math.max(this.peak,this.seen);if((this.rest-=dt)<0)this.block=Math.max(0,this.block-dt*.8);
    if(!this.stood&&this.seen<1&&this.seen+this.block>=1){this.stood=true;this.events.push('stood')}
    if(this.seen>=1){this.seen=1;this.lose(this.loud?'loud':'seen');return}
    if(this.fear>=1){this.fear=1;this.lose('panic');return}
    /* It won't spring until your friend is back under your hand */
    if(st==='coil'&&!held)return;
    this.left-=dt;if(this.left>0)return;
    if(st==='lunge'){this.lose('slow');return}
    this.next();
  }
  finish(){this.state='won';this.events.push('won')}
}
if(typeof module!=='undefined')module.exports={Hunt,BEASTS};
