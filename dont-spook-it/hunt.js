/* Night hunt: the beast, the dark woods and the sound. Rules live in hunt-model.js.
   It runs in the player's own forest, with the same camera, lights and thumb input as the day game. */
function createHunt(env){
  const {THREE:T,scene,Blocks,Critter,releaseObject,calm,$,touch,STUMP}=env;
  const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,k)=>a+(b-a)*k,ease=(dt,s)=>1-Math.exp(-dt/s),R=Math.random,PI=Math.PI;
  const V=(x,y,z)=>new T.Vector3(x,y,z),tmp=V(),tmp2=V();
  let waiting=null,lesson=null;
  let m=null,active=false,friend=null,coat=null,beast=null,twin=null,camp=false,dim=1,lamp=null,shards=null,fx=null,sound=null;
  let night=1,wantNight=1,end=0,slow=1,flash=0,kick=0,pulse=0,beatIn=0,tease=0,gone=0,side=1,lastStep=0,hit=null,careOf={hearts:0,strength:0},onEnd=null;
  let hush=0;
  const eye=V(0,2.8,5.15),look=V(0,1.62,0),aim=V(0,1.62,0);let fov=0;

  /* ---------- The beast: tall, thin and made of the woods. Not a recolored animal ---------- */
  const v=.11,hash=(x,y,z=0)=>{const n=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return n-Math.floor(n)};
  const HIDES=[[0x181326,0x241c36,0x3a3050],[0x2a2438,0x3b3350,0x544a6b],[0x17141d,0x262130,0x3d3648],[0x0f1220,0x1a2036,0x2a3353]];
  function makeBeast(type,twin=false){
    if(type===4)return makeCopy();
    const pal=HIDES[type],hide=new T.MeshLambertMaterial({vertexColors:true}),ember=new T.MeshBasicMaterial({color:0xff1a24,toneMapped:false,fog:false}),vein=new T.MeshBasicMaterial({color:0xff2a1a,toneMapped:false}),hot=new T.MeshBasicMaterial({color:0xffc090,toneMapped:false,fog:false});
    const root=new T.Group(),grp=(x,y,z,p)=>{const g=new T.Group();g.position.set(x*v,y*v,z*v);p.add(g);return g},put=(b,p,mat=hide,o={jit:.09})=>{const k=b.mesh(v,mat,o);p.add(k);return k};
    const fur=(x,y,z)=>{const h=hash(x>>1,y,z>>1);return h>.8?pal[2]:h>.42?pal[1]:pal[0]},bone=(x,y,z)=>hash(x,y,z)>.7?0x7f7266:0x9c8f7e,ink=pal[0],X=(s,n)=>s>0?n:-n-1;
    const hull=grp(0,0,0,root),body=grp(0,0,0,hull);let neck,head,jaw,tail,ears=null,eyeAt,legAt,scale=1,bulk=[15,5,4,8],lite=[0,-6,15];
    const teeth=(b,x,y,z0,z1)=>{for(const q of[-1,1])for(let z=z0;z<z1;z+=2)b.put(X(q,x),y,z,0xe9dfca)};
    if(type===0){/* The Hollow: tall, thin, a skull and branches for antlers */
      const tor=new Blocks().ball(0,15,-1,3.4,4.2,8,fur).ball(0,18,4.5,4.2,4.8,4.4,fur).ball(0,14.6,-7,3.2,3.8,3.6,fur);
      for(let z=-6;z<4;z+=2)for(const q of[-1,1])for(let y=0;y<4;y++)tor.put(q>0?3:-4,13+y,z,y===3?0x3a3050:0x5a4d6c);
      for(let z=-9;z<9;z++){const h=2+Math.round(hash(z,4)*2+Math.max(0,3-Math.abs(z-4)*.6));for(let y=0;y<h;y++)tor.put(z%2?0:-1,18+Math.round(z>0?3:z*.28)+y,z-Math.round(y*.5),y===h-1?0x57496b:0x14101f)}put(tor,body);
      tail=grp(0,15,-10,body);put(new Blocks().box(-1,-1,-3,2,2,3,fur).box(-1,-2,-6,2,2,3,fur).box(0,-4,-8,1,2,2,ink),tail);
      neck=grp(0,18.5,7,body);put(new Blocks().ball(0,0,1.5,2.7,2.9,3,fur).ball(0,-.6,4.4,2.2,2.4,3,fur).box(-1,2,0,2,2,2,ink).box(-1,2,3,2,1,2,ink),neck);
      head=grp(0,-.6,6.6,neck);const sk=new Blocks().ball(0,1.2,1,3.3,2.7,3,bone).box(-2,-1,3,4,3,4,bone).box(-1,-1,7,2,2,3,bone).box(-1,1,7,2,1,1,bone);
      for(const q of[-1,1]){sk.box(X(q,1),1,3,1,2,1,0x120d1b).box(X(q,2),1,2,1,2,2,0x120d1b).put(X(q,0),0,9,0x120d1b)}teeth(sk,1,-2,4,9);put(sk,head);
      jaw=grp(0,-1,2,head);const jb=new Blocks().box(-2,-1,1,4,1,4,bone).box(-1,-1,5,2,1,3,bone);teeth(jb,1,0,2,7);put(jb,jaw);
      const an=new Blocks(),bark=(x,y,z)=>hash(x,y,z)>.5?0x3d2c33:0x2c1f29;
      for(const q of[-1,1]){const b=(a,y,z,w,h)=>{for(let i=0;i<w;i++)for(let k=0;k<h;k++)an.put(X(q,a+i),y+k,z,bark)};
        b(1,3,0,1,3);b(2,5,0,2,1);b(3,6,0,1,4);b(4,8,-1,2,1);b(5,9,-1,1,4);b(2,9,0,1,1);b(1,9,0,1,3);b(6,11,-1,1,1);b(7,11,-1,1,3);b(4,5,1,1,1);b(5,5,1,1,2);
        for(const[a,y,z]of[[3,10,0],[5,13,-1],[1,12,0],[7,14,-1]])if(hash(a,y,q)>.35)an.put(X(q,a),y,z,0x7c3a2c)}put(an,head);
      eyeAt=[[-2.25,1.9,3.75,1.55,.95,-.32],[2.25,1.9,3.75,1.55,.95,.32]];legAt=[[3,16,5,8,8,1],[2.6,14.5,-7,7,7.5,0]]}
    if(type===1){/* The Listener: a heavy, blind thing that is mostly ears */
      put(new Blocks().ball(0,11,-1,5,4.6,6.4,fur).ball(0,13.6,3.4,5.4,4.8,4.4,fur).ball(0,8.6,-6,4,4,3.8,fur).ball(0,8.6,2.6,3.6,2.6,3.6,(x,y,z)=>hash(x,y,z)>.5?0x6b5f7c:0x5b506c),body);
      tail=grp(0,9,-9.5,body);put(new Blocks().ball(0,0,-1,1.6,1.6,1.8,fur),tail);
      neck=grp(0,14.6,6.4,body);put(new Blocks().ball(0,0,1,3.4,3,2.8,fur),neck);head=grp(0,.4,3,neck);
      const f=new Blocks().ball(0,.6,1.6,3.8,3.2,3.4,fur).box(-3,-1,4,6,3,2,(x,y,z)=>hash(x,y,z)>.6?0x7b6a86:0x6b5b78).box(-1,1,6,2,1,1,0x2a1f30);for(const q of[-1,1])for(let k=0;k<3;k++)f.put(X(q,1+k%2),2,4,0x241b30);teeth(f,2,-2,4,6);f.put(-1,-2,5,0xe9dfca).put(0,-2,5,0xe9dfca);put(f,head);
      jaw=grp(0,-1.4,1.5,head);const jb=new Blocks().box(-3,-1,1,6,1,4,(x,y,z)=>hash(x,y,z)>.5?0x6b5b78:0x584a66);teeth(jb,2,0,2,5);put(jb,jaw);
      ears=[-1,1].map(q=>{const e=grp(q*2.4,2.6,0,head),dish=new Blocks().ball(q*1.6,5.6,0,3.9,6.2,1.1,fur);put(dish,e);const inn=put(new Blocks().ball(q*1.6,5.4,1,2.5,4.4,.7,0xffffff),e,ember,{jit:0});inn.castShadow=false;return e});
      eyeAt=null;legAt=[[4.6,13,4,6,7,1,1.5],[3,7.4,-6,3.6,3.8,0,1.2]];bulk=[11,4.6,5,7];lite=[0,3,12]}
    if(type===2){/* The Twins: low, quick and spiked */
      const tor=new Blocks().ball(0,8.6,-1,2.8,2.8,7,fur).ball(0,9.4,4,3.2,3.4,3.2,fur).ball(0,8.4,-6,2.6,2.9,3,fur);for(let z=-9;z<8;z++){const h=1+Math.round(hash(z,9)*2.4+(z>0?1.5:0));for(let y=0;y<h;y++)tor.put(z%2?0:-1,11+(z>1?1:0)+y,z-y,y===h-1?0x6a5f7d:ink)}put(tor,body);
      tail=grp(0,9.4,-8.6,body);put(new Blocks().box(-1,-1,-4,2,2,4,fur).box(-1,-2,-8,2,2,4,fur).box(0,-3,-11,1,2,3,0x6a5f7d),tail);
      neck=grp(0,10.4,6,body);put(new Blocks().ball(0,.4,1,2.3,2.5,2.8,fur),neck);head=grp(0,1,3.2,neck);
      const f=new Blocks().ball(0,.6,.8,2.7,2.3,2.6,fur).box(-1,-1,3,2,2,4,fur).put(-1,1,6,0x0b0910).put(0,1,6,0x0b0910);teeth(f,1,-2,3,7);for(const q of[-1,1])f.box(X(q,1),2,0,1,3,1,fur).put(X(q,1),5,0,0x6a5f7d).put(X(q,2),2,0,ink);put(f,head);
      jaw=grp(0,-1,1.6,head);const jb=new Blocks().box(-1,-1,1,2,1,4,fur);teeth(jb,1,0,2,5);put(jb,jaw);
      eyeAt=[[-1.55,1.3,3,1.25,.7,-.42],[1.55,1.3,3,1.25,.7,.42]];legAt=[[2.2,8.6,4,4,4.6,1,.9],[2,8.2,-5.6,4,4.2,0,.9]];scale=twin?1.12:1.2;bulk=[8.6,3,3,8];lite=[0,-3,11]}
    if(type===3){/* The Lurker: one eye on legs like tree trunks */
      put(new Blocks().ball(0,25,-1,3.4,3.2,4.6,fur).ball(0,26.4,2,2.8,2.8,2.6,fur).box(-1,28,-3,2,2,1,ink).box(-1,28,0,2,3,1,ink).box(0,29,2,1,3,1,ink),body);
      tail=grp(0,24,-5,body);put(new Blocks().box(0,-6,-1,1,7,1,ink),tail);
      neck=grp(0,25,3.6,body);const nk=new Blocks();for(let k=0;k<6;k++)nk.ball(0,-k*.55,k*1.2,1.5,1.5,1.4,fur);put(nk,neck);head=grp(0,-3.4,8,neck);
      const f=new Blocks().ball(0,0,1,3.7,3.7,3.3,fur).ball(0,.4,3.4,2.5,2.5,1.2,0x05060c);for(let k=0;k<5;k++)f.box(-3+k*1.5|0,3,-1+k%2,1,2+k%3,1,ink);put(f,head);
      jaw=grp(0,-2.6,1,head);const jb=new Blocks().box(-2,-1,0,4,1,4,fur);teeth(jb,1,0,1,4);put(jb,jaw);
      eyeAt=[[0,.4,4.6,3,2.5,0]];legAt=[[2.8,25,2.4,12,13,1,.8,.2],[2.6,24.6,-3.6,12,12.6,0,.8,.24]];scale=.82;bulk=[24,4,4,5];lite=[0,-4,14]}
    /* a crack of light in its chest that breathes */
    if(type===0||type===3){const y=type?24:16,z=type?4:8,h=new Blocks();[[0,1,1],[-1,0,1],[0,-1,1],[0,-2,0],[-1,-2,0],[1,2,1],[-2,1,0],[1,-1,0]].forEach(a=>h.put(a[0],y+a[1],z+a[2],0xffffff));put(h,body,vein,{jit:0,oz:.02}).castShadow=false}
    const e=makeEyes(head,eyeAt||[],ember,hot,type===3?1.1:type===2?.46:.6);
    if(ears)for(const q of ears){const p=new T.Sprite(e.glow);p.position.set((q===ears[0]?-1:1)*1.6*v,5.4*v,v*2);p.scale.setScalar(1.1);p.userData.k=1.7;q.add(p);e.halos.push(p)}
    const legs=[];for(const[lx,ly,lz,up,lo,front,w=1,splay=0]of legAt)for(const q of[-1,1]){const g=grp(q*lx,ly,lz,front?body:hull),a=Math.max(1,Math.round(w*2)),B=new Blocks().box(-Math.ceil(a/2),-up,-1,a,up+2,a+(front?1:2),fur);if(front&&w>=1)B.ball(0,0,.5,1.9*w,2.6,2.3,fur);put(B,g);g.rotation.z=q*splay;
      const low=grp(0,-up,0,g);put(new Blocks().box(-Math.ceil(a/2),-lo,0,a,lo,a,(x,y,z)=>y<-4?ink:fur(x,y,z)).box(-Math.ceil(a/2),-lo-.01|0,0,a,1,a+2,ink),low);low.rotation.z=-q*splay*1.5;legs.push({up:g,low})}
    const light=new T.PointLight(0xff2a20,0,8,1.5);light.position.set(lite[0]*v,lite[1]*v,lite[2]*v);head.add(light);
    root.scale.setScalar(scale);scene.add(root);
    return rig({type,root,hull,body,neck,head,jaw,tail,legs,ears,ember,vein,hot,hide,lite:light,bulk,...e})}
  function makeEyes(head,at,ember,hot,size){
    const eyes=new T.Group();head.add(eyes);const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'#ff6a50');g.addColorStop(.25,'#ff202088');g.addColorStop(1,'#ff000000');x.fillStyle=g;x.fillRect(0,0,64,64);
    const glow=new T.SpriteMaterial({map:new T.CanvasTexture(c),blending:T.AdditiveBlending,depthWrite:false,fog:false,transparent:true,toneMapped:false}),halos=[];
    for(const[ex,ey,ez,w,h,roll]of at){const e=new T.Mesh(new T.BoxGeometry(v*w,v*h,v*.6),ember);e.position.set(ex*v,ey*v,ez*v);e.rotation.z=roll;const k=new T.Mesh(new T.BoxGeometry(v*w*.32,v*h*.5,v*.2),hot);k.position.z=v*.35;e.add(k);eyes.add(e);const p=new T.Sprite(glow);p.position.set(ex*v,ey*v,(ez+1)*v);p.scale.setScalar(size);p.userData.k=size/.6;eyes.add(p);halos.push(p)}
    return{eyes,glow,halos}}
  /* The Copycat: your own friend's shape, far too big, in the wrong color */
  function makeCopy(){
    const ember=new T.MeshBasicMaterial({color:0xff1a24,toneMapped:false,fog:false}),hot=new T.MeshBasicMaterial({color:0xffc090,toneMapped:false,fog:false}),vein=new T.MeshBasicMaterial({color:0xff2a1a,toneMapped:false}),c=new Critter({...coat,fur:0x2a2338,dark:0x181326,pale:0x4a3f5c}),root=new T.Group();
    c.mood('graze');c.eyes.visible=false;root.add(c.root);const at=c.eyes.position,u=v/.07,e=makeEyes(c.head,[-1,1].map(q=>[q*2.1/u,(at.y/.07+.2)/u,(at.z/.07+.5)/u,1.5/u,1.05/u,q*.34]),ember,hot,.34);
    /* teeth where a mouth shouldn't have them */
    const t=new Blocks();for(let k=-2;k<2;k++){t.put(k,-1,0,0xe9dfca);if(k%2)t.put(k,-2,0,0xe9dfca)}const jaw=new T.Group(),tm=t.mesh(.05,new T.MeshLambertMaterial({vertexColors:true}));jaw.position.set(0,c.nose.position.y-.05,c.nose.position.z+.02);jaw.add(tm);c.head.add(jaw);
    const light=new T.PointLight(0xff2a20,0,8,1.5);light.position.set(0,-.1,1);c.head.add(light);
    const scale={rabbit:2.15,fox:2,fawn:1.6,raccoon:2.2,squirrel:1.75}[coat.kind];root.scale.setScalar(scale);scene.add(root);
    return rig({type:4,copy:c,root,hull:c.hull,body:c.body,neck:c.neck,head:c.head,jaw,tail:c.tail,legs:[...c.fore,...c.hind].map(up=>({up,low:up})),ears:null,ember,vein,hot,hide:null,lite:light,bulk:[4.6,3,3,4],...e})}
  const REST={neck:.55,head:.1,turn:0,roll:0,jaw:.05,crouch:0,pitch:0};
  const rig=o=>Object.assign(o,{p:V(-1.2,0,-9.6),to:V(-1.2,0,-9.6),yaw:0,wantYaw:0,ph:0,walk:0,clock:R()*9,burn:0,pose:{...REST},want:{...REST},wantBurn:0,speed:1,stiff:false});
  function beastPose(o,b=beast){Object.assign(b.want,REST,o)}
  function moveBeast(b,dt){
    const q=b.pose,w=b.want;b.clock+=dt;for(const n in q)q[n]+=(w[n]-q[n])*ease(dt,b.quick||.16);
    const d=tmp.copy(b.to).sub(b.p),far=Math.hypot(d.x,d.z);let step=0;
    if(far>.02){step=Math.min(far,b.speed*dt);b.p.x+=d.x/far*step;b.p.z+=d.z/far*step;const go=Math.atan2(d.x,d.z),at=b.face?Math.atan2(b.face.x-b.p.x,b.face.z-b.p.z):go;let e=go-at;e=Math.atan2(Math.sin(e),Math.cos(e));b.wantYaw=b.back?at:b.prowl?at+clamp(e,-.55,.55):go}else if(b.face)b.wantYaw=Math.atan2(b.face.x-b.p.x,b.face.z-b.p.z);
    if(b.stare)w.turn=aimHead(b);
    let y=b.wantYaw-b.yaw;y=Math.atan2(Math.sin(y),Math.cos(y));b.yaw+=y*ease(dt,b.stiff?.1:.24);
    b.walk+=((step>0?1:0)-b.walk)*ease(dt,.14);b.ph+=step*3.6;
    if(b.copy){moveCopy(b,dt);return glowBeast(b,dt)}
    const k=b.walk,s=Math.sin(b.ph),c=b.clock,br=b.stiff?0:Math.sin(c*1.9);
    b.root.position.set(b.p.x,b.p.y,b.p.z);b.root.rotation.set(0,b.yaw,0);
    b.hull.position.y=-q.crouch*.55+Math.abs(Math.sin(b.ph))*.045*k;b.hull.rotation.x=q.pitch;b.body.rotation.z=s*.05*k;b.body.scale.set(1+br*.016,1+br*.01,1);
    const swing=[s,-s,-s,s];b.legs.forEach((l,i)=>{const f=i<2,a=swing[i],cr=q.crouch;l.up.rotation.x=a*.42*k+(f?-cr*.75:cr*.35);l.low.rotation.x=Math.max(0,f?-Math.cos(b.ph+(i%3?PI:0)):Math.cos(b.ph+(i%3?PI:0)))*.55*k+(f?cr*1.3:-cr*.8)});
    const sniff=b.sniff&&!b.stiff?1:0;
    const hang=b.type===3?-.35:b.type===1?-.3:b.type===2?-.45:0;b.neck.rotation.set(q.neck*(b.type===3?.7:1)+hang+sniff*Math.sin(c*3.1)*.05,q.turn*.5+sniff*Math.sin(c*.9)*.3,0);b.head.rotation.set(q.head+sniff*Math.sin(c*11)*.035,q.turn*.5+sniff*Math.sin(c*1.3+1)*.2,q.roll);
    b.jaw.rotation.x=q.jaw+(sniff?Math.max(0,Math.sin(c*11))*.05:0)+(b.growl?Math.sin(c*60)*.03:0);
    b.tail.rotation.set(-.5+br*.05,Math.sin(c*1.1)*.3*(b.stiff?0:1),0);
    if(b.ears){const open=b.stiff?1:.35+.3*Math.sin(c*1.7);b.listen=lerp(b.listen||0,open,ease(dt,b.stiff?.05:.2));b.ears.forEach((e,i)=>{const z=i?1:-1;e.rotation.set(-.15+(b.stiff?0:Math.sin(c*3+i*2)*.12),z*(1.15-1.05*b.listen),-z*(.55-.35*b.listen))})}
    glowBeast(b,dt)}
  function moveCopy(b,dt){const c=b.copy,q=b.pose;b.root.position.copy(b.p);b.root.rotation.set(0,b.yaw,0);if(c.m!==(b.stiff||b.growl?'alert':'graze')&&!b.leap)c.mood(b.stiff||b.growl?'alert':'graze');c.yaw=c.wantYaw=0;c.p.set(0,Math.abs(Math.sin(b.ph*1.2))*.16*b.walk,0);c.lean=b.stiff||b.growl?{turn:clamp(q.turn,-.7,.7),head:-.05+q.jaw*.1}:null;c.watch=c.p;c.update(dt);c.gaze=0;c.hull.rotation.x=q.pitch*1.2+q.crouch*.12;c.head.rotation.z+=q.roll;b.jaw.scale.setScalar(.6+q.jaw*1.1)}
  function glowBeast(b,dt){const c=b.clock;
    b.burn+=(b.wantBurn-b.burn)*ease(dt,b.wantBurn>b.burn?.05:.3);const u=b.burn*(b.blink>0?.05:1);b.blink=Math.max(0,(b.blink||0)-dt);
    b.eyes.visible=u>.02;if(b.blind)b.eyes.visible=false;b.ember.color.setRGB(.3+u*.7,.004+u*.01,.008+u*.012);b.hot.color.setRGB(.4+u*.6,u*.5,u*.28);b.glow.opacity=u*.62;b.halos.forEach(h=>h.scale.setScalar((.25+u*.75+(calm?0:Math.sin(c*21)*.03*u))*(h.userData.k||1)));b.lite.intensity=u*u*(m?.state==='loom'?2.4:5.5);
    const ch=.35+.65*Math.max(0,Math.sin(c*(b.stiff?0:2.1)));b.vein.color.setRGB(.55*ch+u*.5,.05*ch+u*.06,.04*ch)}

  /* A lantern on the stump, so your friend is the one warm thing out there */
  function makeLamp(){
    const g=new T.Group(),q=.05,frame=new T.MeshLambertMaterial({vertexColors:true}),fire=new T.MeshBasicMaterial({color:0xffc26a,toneMapped:false});
    const f=new Blocks().box(-3,0,-3,6,1,6,0x3a2a38).box(-3,8,-3,6,1,6,0x3a2a38).box(-2,9,-2,4,1,4,0x4c3947).box(-1,10,-1,2,2,2,0x3a2a38);for(const[a,b]of[[-3,-3],[2,-3],[-3,2],[2,2]])f.box(a,1,b,1,7,1,0x3a2a38);
    const body=f.mesh(q,frame),glow=new T.Mesh(new T.BoxGeometry(.17,.27,.17),fire);glow.position.y=.22;body.castShadow=false;g.add(body,glow);
    const light=new T.PointLight(0xffb066,5,7,1.4);light.position.set(-.3,.95,1.5);g.add(light);g.position.set(STUMP[0]+.62,STUMP[1],STUMP[2]-.42);g.rotation.y=.35;scene.add(g);return{g,light,fire,lv:1,want:1}}

  /* ---------- When it breaks: real chunks of the beast ---------- */
  const N=260;
  function makeShards(){const o=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial(),N);o.count=0;o.frustumCulled=false;o.castShadow=true;scene.add(o);const list=[],pose=new T.Object3D(),col=new T.Color();
    return{o,list,
      burst(from,dir){const spots=[],pack=[beast,twin].filter(Boolean);for(const b of pack){b.root.updateMatrixWorld(true);const[cy,ry,rx,rz]=b.bulk,u=b.copy?.07:v,share=1/pack.length;
          for(const[g,x,y,z,n,c]of[[b.body,rx,ry,rz,120,0],[b.head,3,3,4,60,b.type===0?1:0],[b.neck,2,2,3,24,0],...b.legs.map(l=>[l.up,1,b.copy?2:6,1,14,0])])
            for(let i=0;i<n*share;i++){const l=V((R()*2-1)*x*u,((g===b.body?cy:g===b.head||g===b.neck?0:-y)+(R()*2-1)*y)*u,(R()*2-1)*z*u);spots.push([g.localToWorld(l).clone(),c])}}
        list.length=0;spots.slice(0,N).forEach(([p,c],i)=>{const out=p.clone().sub(from),d=out.length()||1,f=3.4/(.35+d);out.multiplyScalar(f/d);const red=i%3===0;
          list.push({p,v:V(out.x+dir.x*2.4+(R()-.5)*1.6,out.y*.8+1.6+R()*2.8,out.z+dir.z*2.6+(R()-.5)*1.6),r:V(R()*6,R()*6,R()*6),w:(R()-.5)*14,s:v*(.7+R()*1.1),t:0,life:2.2+R()*1.6});
          col.setHex(red?[0xe0202c,0xb3142a,0xff4a3a][i%3===0?(i/3|0)%3:0]:c?0xcabda4:[0x241c36,0x3a3050,0x181326][i%3]);o.setColorAt(i,col)});
        o.count=list.length;o.instanceColor.needsUpdate=true},
      tick(dt){if(!o.count)return;let live=0;list.forEach((b,i)=>{b.t+=dt;const k=clamp((b.life-b.t)/.5);if(k>0){live++;b.v.y-=9.5*dt;b.p.addScaledVector(b.v,dt);const fl=b.s*.5;if(b.p.y<fl&&b.v.y<0){b.p.y=fl;b.v.y*=-.32;b.v.x*=.62;b.v.z*=.62;b.w*=.5}b.r.x+=b.w*dt;b.r.z+=b.w*.7*dt}
          pose.position.copy(b.p);pose.rotation.set(b.r.x,b.r.y,b.r.z);pose.scale.setScalar(Math.max(.0001,b.s*k));pose.updateMatrix();o.setMatrixAt(i,pose.matrix)});o.instanceMatrix.needsUpdate=true;if(!live)o.count=0}}}

  /* ---------- Sound ---------- */
  function makeSound(){
    const {ac,out,noise}=env.audio();if(!ac)return null;
    const G=(x,to)=>{const n=ac.createGain();n.gain.value=x;n.connect(to);return n},on=()=>env.effectsOn(),bus=G(1.7,out),far=ac.createBiquadFilter();far.type='lowpass';far.frequency.value=5200;far.connect(bus);
    const pan=ac.createStereoPanner?ac.createStereoPanner():ac.createGain();pan.connect(far);
    /* long dark echo of the trees */
    const wet=ac.createConvolver(),len=Math.floor(ac.sampleRate*2.6),ir=ac.createBuffer(2,len,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let y=0;for(let i=0;i<len;i++){const t=i/ac.sampleRate;y+=((R()*2-1)-y)*(.35*Math.exp(-t*1.4)+.05);d[i]=y*Math.exp(-t*2.1)*.6}}wet.buffer=ir;const send=G(.5,wet);wet.connect(bus);
    /* low drone that swells as it gets close, and cuts to nothing when it looks at you */
    const drone=G(0,bus),lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=430;lp.Q.value=3;lp.connect(drone);const live=[];
    for(const[f,t,a]of[[55,'sawtooth',.5],[55.6,'sawtooth',.5],[82.2,'triangle',.5],[110.7,'sawtooth',.18],[116.4,'sine',.4],[220.6,'triangle',.3],[233.4,'triangle',.22]]){const o=ac.createOscillator();o.type=t;o.frequency.value=f;o.connect(G(a,lp));o.start();live.push(o)}
    const lfo=ac.createOscillator();lfo.frequency.value=.13;lfo.connect(G(150,lp.frequency));lfo.start();live.push(lfo);
    const hiss=(f,q,len,g,{at=0,to=pan,rise=.01,f2=0,type='bandpass',tail=.25}={})=>{if(!on())return;const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),n=ac.createGain();s.buffer=noise;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+len);n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(g,t+rise);n.gain.exponentialRampToValueAtTime(.0005,t+len);s.connect(b).connect(n);n.connect(to);if(tail)n.connect(G(tail,send));s.start(t,R());s.stop(t+len+.05)};
    const tone=(f,len,g,{at=0,to=pan,type='sine',f2=0,rise=.008,tail=0}={})=>{if(!on())return;const t=ac.currentTime+at,o=ac.createOscillator(),n=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+len);n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(g,t+rise);n.gain.exponentialRampToValueAtTime(.0005,t+len);o.connect(n);n.connect(to);if(tail)n.connect(G(tail,send));o.start(t);o.stop(t+len+.05)};
    /* throat: a rough saw chopped fast, through two mouth shapes a phone speaker can play */
    const growl=(len,g,f=78,f2=62,open=520,at=0)=>{if(!on())return;const t=ac.currentTime+at,o=ac.createOscillator(),o2=ac.createOscillator(),am=ac.createGain(),chop=ac.createOscillator(),n=ac.createGain(),a=ac.createBiquadFilter(),b=ac.createBiquadFilter();o.type=o2.type='sawtooth';o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+len);o2.frequency.setValueAtTime(f*1.51,t);o2.frequency.exponentialRampToValueAtTime(f2*1.47,t+len);
      am.gain.value=.6;chop.type='triangle';chop.frequency.value=27+R()*6;chop.connect(G(.55,am.gain));a.type=b.type='bandpass';a.frequency.value=open;a.Q.value=2.2;b.frequency.value=open*2.3;b.Q.value=3;n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(g,t+len*.3);n.gain.exponentialRampToValueAtTime(.0005,t+len);
      o.connect(am);o2.connect(am);am.connect(a).connect(n);am.connect(b).connect(n);n.connect(pan);n.connect(G(.4,send));for(const z of[o,o2,chop]){z.start(t);z.stop(t+len+.05)}hiss(open*1.4,1.2,len,g*.35,{at,rise:len*.3})};
    return{bus,
      place(x,c){pan.pan?.setTargetAtTime?.(clamp(x*.55,-.85,.85),ac.currentTime,.12);far.frequency.setTargetAtTime(1400+c*7000,ac.currentTime,.3)},
      drone(g,cut=.5){drone.gain.setTargetAtTime(on()?g:0,ac.currentTime,cut)},
      heart(f){const g=.16+f*.42;tone(170,.13,g,{to:bus,f2:62,type:'triangle'});hiss(300,1,.07,g*1.1,{to:bus,tail:0});tone(150,.12,g*.7,{to:bus,f2:56,type:'triangle',at:.17-.05*f});hiss(270,1,.06,g*.75,{to:bus,tail:0,at:.17-.05*f})},
      sniff(g){hiss(1500,1.6,.16,g,{f2:2300,rise:.07});hiss(1400,1.6,.13,g*.8,{f2:2100,rise:.05,at:.21});if(R()<.5)hiss(700,1,.5,g*.7,{f2:380,rise:.08,at:.45})},
      breath(g){hiss(620,1.1,.85,g,{f2:980,rise:.4});hiss(520,1,1.1,g*1.3,{f2:260,rise:.15,at:1})},
      step(g){hiss(240,1,.12,g,{});hiss(2600,.8,.09,g*.35,{at:.02});tone(70,.12,g*.7,{f2:40,type:'triangle'})},
      snap(){hiss(1900,1.5,.05,.5,{});hiss(900,2,.09,.35,{at:.012});hiss(3200,1,.04,.25,{at:.05})},
      look(){for(const[f,a]of[[587,.05],[622,.05],[880,.028],[932,.028]])tone(f,1.7,a,{to:bus,type:'triangle',rise:.02,tail:.9});tone(58,.5,.4,{to:bus,f2:38,type:'triangle'});hiss(5200,.6,.5,.05,{to:bus})},
      warn(){growl(.75,.5,84,72,430)},growl,
      caught(){hiss(1700,1,.12,.35,{to:bus});tone(196,.25,.14,{to:bus,f2:120,type:'sawtooth'})},
      roar(big=1){growl(1.25,1.15*big,96,128,640);growl(1.1,.9*big,142,70,980,.06);hiss(900,.6,1.1,.5*big,{f2:2200,rise:.2})},
      boom(){tone(120,.7,.9,{to:bus,f2:30,type:'triangle',tail:.5});hiss(300,.7,.5,.9,{to:bus,f2:90,tail:.6});for(let i=0;i<16;i++)hiss(500+R()*1800,2,.07,.4*R()+.1,{to:bus,at:.03+i*.028+R()*.03,tail:.3})},
      patter(){for(let i=0;i<12;i++)hiss(700+R()*1200,3,.05,.12*R()+.03,{to:bus,at:.45+i*.07+R()*.05,tail:.2})},
      flick(d){for(let i=0;i<6;i++)hiss(2600+R()*2400,3,.03,.09+R()*.1,{to:bus,at:R()*d})},rush(){for(let i=0;i<7;i++)hiss(260+R()*160,1.2,.07,.16+i*.03,{to:bus,at:.06+i*.075,tail:.3});hiss(500,.7,.6,.14,{to:bus,f2:1500,rise:.35})},
      release(){tone(330,.35,.1,{to:bus,f2:660})},
      stop(){const t=ac.currentTime;bus.gain.setTargetAtTime(0,t,.15);setTimeout(()=>{for(const o of live)try{o.stop()}catch{}bus.disconnect()},900)}}}

  /* ---------- What happens on each beat ---------- */
  const SPOT=()=>[V(-1.15,0,-9.7),V(-.55,0,-7.1),V(.5,0,-4.7),V(side*4.6,0,-6.2),V(-side*1,0,-2.5),V(-side*.75,0,-1.6),V(side*.5,0,-1.2),V(.02,0,-.75)];
  const lens=()=>V(eye.x,1.9,eye.z);
  /* How each friend hides. Ears lie back, so ears going up always means something */
  const HIDE={rabbit:{ear:-1.05,pitch:.02},fox:{neck:.75,head:.1,ear:-.85,rise:-.05},fawn:{neck:1.55,head:-.75,ear:-.5},raccoon:{neck:.45,head:.2,ear:-.8,rise:-.04},squirrel:{pitch:.12,head:.4,ear:-.6}},FIT={rabbit:1,fox:.92,fawn:.74,raccoon:.92,squirrel:.8};
  function brave(mood){friend.mood(mood);Object.assign(friend.want,HIDE[coat.kind])}
  function aimHead(b,k=1){const dx=eye.x-b.p.x,dz=eye.z-b.p.z,a=Math.atan2(dx,dz)-b.yaw;return clamp(Math.atan2(Math.sin(a),Math.cos(a)),-1.1,1.1)*k}
  /* Aim the camera's worry at whichever one matters */
  function swap(who){if(twin&&who!==undefined&&beast.who!==who){const t=beast;beast=twin;twin=t}}
  function follow(){/* the other twin keeps nosing around on its own side */
    if(!twin)return;const t=twin,z=beast.to.z;t.to.set(clamp(-beast.to.x*1.1-(beast.to.x<0?-.55:.55),-1.5,1.5),0,Math.min(-1.9,z-1.3));t.speed=1.5;t.face=lens();t.sniff=true;t.stiff=t.growl=t.stare=t.back=false;t.prowl=true;t.quick=.2;t.wantBurn=.18;beastPose({neck:.6,head:.2,crouch:.05},t)}
  function on(ev){
    const S=SPOT(),beat=m.beat||{};swap(beat.who);const b=beast,dark=m.night===4;b.stiff=b.growl=b.stare=b.back=false;b.prowl=true;b.leap=false;
    if(ev==='brush'){for(const o of[beast,twin])if(o){o.p.copy(S[0]);if(o!==beast)o.p.x+=1.7;o.to.copy(o.p);o.face=lens();o.sniff=!dark;o.wantBurn=0;beastPose({neck:.75,crouch:dark?0:.8},o)}brave('snug');say(m.beast.name,m.night===1?`Keep your thumb on ${friend.name}. Pet it slowly to keep it calm.`:m.beast.tip)}
    if(ev==='stalk'){const s=S[beat.spot].clone();if(beat.who)s.x*=-1;b.face=lens();brave('snug');sound?.drone(.05+beat.c*.1,.7);env.dim(1);
      if(dark){b.to.copy(b.p);b.stiff=true;b.sniff=false;b.wantBurn=.22;b.quick=.3;beastPose({neck:.35,head:0,roll:.12*side})}
      else{b.to.copy(s);b.speed=Math.max(.55,b.p.distanceTo(s)/(beat.d*.72));b.sniff=true;b.wantBurn=.16;b.quick=.2;beastPose({neck:beat.spot>6?.3:.62,head:.2,crouch:beat.spot>4?.12:.05})}
      follow();if(m.night===5&&R()<.6)env.mimic()}
    if(ev==='stood')env.stood?.(friend.name);
    if(ev==='tease'){friend.perk=.5;friend.mood('alert')}
    if(ev==='snap'){sound?.snap();friend.perk=.6;friend.mood('alert');friend.sq=1;b.to.copy(b.p);b.sniff=false;b.wantBurn=.3;kick=.3;env.buzz('light')}
    if(ev==='warn'){b.sniff=false;b.growl=true;b.wantBurn=.35;b.to.copy(b.p);b.quick=.24;beastPose({neck:.2,head:.1,jaw:.12});friend.perk=.55;friend.mood('alert');sound?.warn();env.glow(.12);env.buzz('light')}
    if(ev==='flick'){b.sniff=false;b.stiff=dark;b.to.copy(b.p);b.wantBurn=.22;sound?.flick(m.beat.d);env.glow(.2);env.buzz('light')}
    if(ev==='dark'){b.p.copy(S[beat.spot]);b.to.copy(b.p);b.face=lens();b.yaw=b.wantYaw=Math.atan2(eye.x-b.p.x,eye.z-b.p.z);b.sniff=false;b.stiff=true;b.wantBurn=0;b.burn=0;env.dim(.16);env.glow(0);sound?.drone(0,.05);sound?.rush();friend.mood('bolt')}
    if(ev==='stare'||ev==='loom'){env.dim(1);b.to.copy(b.p);b.sniff=false;b.stiff=true;b.wantBurn=1;b.quick=.07;b.face=lens();friend.mood('bolt');sound?.drone(0,.05);sound?.look();env.glow(0);kick=Math.max(kick,.25);env.buzz('medium');
      if(ev==='loom'){b.quick=.3;b.stiff=false;beastPose(b.type===3?{neck:.15,head:.35,roll:.3*side,jaw:.4}:{neck:.1,head:.42,roll:.34*side,jaw:.34});sound?.breath(.2);if(twin){twin.wantBurn=.7;twin.sniff=false;twin.stare=true}}else{beastPose({neck:b.type===2?.1:-.12,head:.1,jaw:.28,roll:.1*side});b.stare=true}}
    if(ev==='leave'){b.quick=.25;b.wantBurn=.1;b.to.copy(S[3]);b.speed=2.6;b.prowl=false;b.sniff=true;beastPose({neck:.3});brave('snug');sound?.drone(.02,.8);env.glow(.7);say("It's leaving...",'')}
    if(ev==='quiet'){b.p.set(-side*3.3,0,-3.1);b.to.copy(b.p);b.wantBurn=0;brave('snug');sound?.drone(0,.6);env.glow(1);say('Quiet again','')}
    if(ev==='back'){b.p.set(-side*2.7,0,-2.9);b.to.copy(S[4]);b.speed=5.2;b.face=lens();b.yaw=side*.9;b.sniff=false;b.wantBurn=.5;b.quick=.12;beastPose({neck:.05,crouch:.25});sound?.snap();friend.perk=.5;friend.mood('alert');env.glow(.1);env.buzz('medium')}
    if(ev==='coil'){env.dim(1);b.sniff=false;b.wantBurn=.8;b.growl=true;b.quick=.2;b.speed=1.3;b.back=true;b.to.set(b.p.x,0,Math.min(b.p.z-.5,-1.9));b.stare=true;beastPose({neck:-.1,head:.05,jaw:.6,crouch:b.type===3?.45:.75,pitch:-.12});sound?.growl(1.3,.85,70,104,520);friend.mood('alert')}
    if(ev==='lunge'||ev==='feint'){b.quick=.09;b.wantBurn=1;b.growl=true;b.leap=true;b.copy?.mood('bolt');beastPose({neck:.12,head:-.15,jaw:.95,crouch:-.12,pitch:-.25});gone=0;b.from=b.p.clone();
      if(ev==='lunge'){sound?.roar();slow=calm?.6:.32;kick=.8;env.buzz('heavy')}else{sound?.roar(.5);kick=.6;env.buzz('medium')}}
    if(ev==='charge'){friend.lean=null;friend.mood('bolt');friend.yaw=friend.wantYaw=PI;hit={t:0,from:friend.p.clone(),done:false};sound?.release();slow=calm?.7:.5;$('pause').hidden=true;$('hud').hidden=true}
    if(ev==='caught'){b.growl=!b.stiff;b.stiff=m.looking&&m.state==='stare';b.stare=m.state==='stare';kick=Math.max(kick,.5);sound?.caught();b.blink=.07;env.buzz('medium')}
    if(ev==='lost'){end=0;env.dim(1);$('pause').hidden=true;$('hud').hidden=true;b.growl=true;b.wantBurn=1;b.quick=.08;b.leap=true;slow=1;env.buzz('fail');
      if(m.why==='panic'){friend.lean=null;friend.mood('bolt');friend.ondone=null;friend.go([V(side*1.5,0,1.1),V(side*4.4,0,-1.5)],'bolt');b.face=null;b.to.set(side*3.6,0,-2.6);b.speed=4;beastPose({neck:.1,jaw:.7});sound?.roar(.7)}
      else{beastPose({neck:.05,head:-.1,jaw:1,pitch:-.2});b.from=b.p.clone();sound?.roar(1.15);kick=1.2}}
    if(ev==='won'){end=0;wantNight=0;slow=1;$('pause').hidden=true;env.buzz('win')}
  }
  function say(a,b='',hot=m.looking||m.state==='lunge'){env.tell(a,hot);$('far').textContent=b}
  function words(){
    if(!m||m.over)return;if(waiting)return promptHold();const n=friend.name,st=m.state,N=m.night;
    if(st==='lunge')return say('LET GO!',`Let ${n} charge`);
    if(st==='brush'&&m.off<=.3)return say(m.beast.name,N===1?'Pet slowly. Keep your thumb down until it says LET GO.':N===2?'Pet slowly. It hears everything.':'Pet slowly to fill the heart ring.');
    if(st==='feint')return say('Not yet!','Keep holding');
    if(st==='loom')return say("Don't move",'');
    if(st==='stare')return say(N===2?"It's listening. Freeze!":N===3&&m.beat.who?'The other one! Freeze!':"It's looking. Freeze!",'');
    if(st==='dark')return say("Don't move",'');
    if(st==='flick')return say('The lantern...','');
    if(st==='warn'||st==='tease')return say(N===3&&m.beat.who?'Other twin! Freeze!':'Ears up! Freeze!','');
    if(st==='coil')return say('Hold on...','Wait for LET GO');
    if(st==='back')return say('Behind you! Freeze!','');
    if(m.off>.3)return say('Hold on to '+n+'!','Put your thumb back');
    if(m.loud)return say('Too loud!','Slow down',true);
    if(st==='snap')return say('A branch snapped!',`${n} is spooked. Pet it`);
    if(st==='quiet'||st==='leave')return say(st==='quiet'?'Quiet again':"It's leaving...",'Pet slowly');
    if(st==='stalk')return say(m.fear>.55?`${n} is scared. Pet it`:N===4?"It's standing still":N===3?'One of them is close':"It's sniffing around",m.fear>.55?'':N===2?`Pet ${n} very gently`:`Pet ${n} slowly`)}

  /* ---------- Start, stop ---------- */
  function prepare(f,c,name){friend=f;coat=c;friend.name=name;friend.p.set(STUMP[0]-.04,STUMP[1],STUMP[2]);friend.watch=null;friend.ondone=null;friend.hops=null;if(friend.sizeGoal){friend.sizeGoal.multiplyScalar(FIT[c.kind]);friend.root.scale.copy(friend.sizeGoal)}
    lamp=makeLamp();dim=1;env.sky(1);env.dim(1);env.glow(1)}
  /* Camp: your friend by the lantern, before the night starts */
  function rest(f,c,name){stop(false);active=camp=true;night=wantNight=1;m=null;prepare(f,c,name);friend.yaw=friend.wantYaw=.12;friend.mood('snug');look.set(0,1.5,0)}
  function start(f,c,opts={}){
    stop(false);careOf=opts.care||careOf;onEnd=opts.onEnd||onEnd;
    m=new Hunt({night:opts.night||1,level:opts.level||opts.night||1,...careOf});side=m.side;active=true;camp=false;night=1;wantNight=1;end=0;slow=1;flash=0;kick=0;gone=0;hit=null;beatIn=.6;aim.set(0,1.62,0);look.copy(aim);
    prepare(f,c,opts.name||'your friend');friend.yaw=friend.wantYaw=PI;
    beast=makeBeast(m.night-1);beast.who=0;if(m.night===3){twin=makeBeast(2,true);twin.who=1}shards=makeShards();sound=makeSound();
    $('huntWash').style.transition='none';$('huntWash').style.opacity=1;requestAnimationFrame(()=>requestAnimationFrame(()=>{$('huntWash').style.transition='';$('huntWash').style.opacity=0}));
    while(m.events.length)on(m.events.shift());
    lesson=opts.teach?{good:0,loud:0,done:0}:null;waiting='start';promptHold()}
  /* The Listener, the first time: find out how slow is slow while nothing can hear you. The clock doesn't start until you have */
  function practice(real,speed){
    const L=lesson,on=touch.down;L.loud=Math.max(0,L.loud-real);
    if(L.done){L.done-=real;if(L.done<=0){lesson=null;waiting=null;m.off=0;env.learned?.();words();return}}
    else if(on&&speed>m.loudAt){if(!L.loud)sound?.caught();L.loud=.7}
    else if(on&&speed>38&&!L.loud){L.good+=real;m.fear=Math.max(.06,m.fear-.1*real);if(L.good>1.8){L.done=2.4;env.hearts();env.buzz('light')}}
    act(real,real,speed)}
  function promptHold(){
    if(waiting==='practice'){const L=lesson;
      return L.done?say("Good. That's quiet.",'Now keep your thumb down until it says LET GO.'):!touch.down?say('Hold '+friend.name,"Practice first. It can't hear you yet."):L.loud?say('Too loud!','Slower. Stay in the green.',true):say('Pet slowly',"Practice. It has no eyes, but it hears everything. Stay in the green.")}
    say(waiting==='start'?'Hold '+friend.name:'Hold again to resume',
      waiting==='start'?'Pet it to fill the heart ring. Freeze when the ears go up.':'The night waits for your touch.',false)
  }
  function interrupt(){
    if(!m||m.over||waiting)return;
    waiting='resume';
    promptHold();
  }
  function press(){
    if(!m||m.over)return;
    if(!waiting){m.grab();return}
    if(waiting==='practice')return;
    if(lesson){waiting='practice';words();return}
    waiting=null;
    m.off=0;
    if(m.state==='lunge'){
      m.left=m.len;
      beast.p.copy(beast.from);
      on('lunge');
    }
    words();
  }
  function drop(b){if(!b)return;b.lite.dispose();releaseObject(b.root,true);b.glow.map.dispose();b.glow.dispose()}
  function stop(reset=true){
    drop(beast);drop(twin);beast=twin=null;
    if(lamp){releaseObject(lamp.g,true);lamp=null}
    if(shards){shards.o.removeFromParent();shards.o.geometry.dispose();shards.o.material.dispose();shards.o.dispose();shards=null}
    sound?.stop();sound=null;if(friend)friend.watch=null;friend=null;m=null;waiting=null;hit=null;camp=false;
    if(active&&reset){env.dim(1);env.sky(0,true);env.glow(1);env.hush(1)}active=false}

  /* ---------- One frame ---------- */
  function lantern(real,t){lamp.lv+=(lamp.want-lamp.lv)*ease(real,lamp.want<.05?.03:.18);const fl=calm?1:.9+.1*Math.sin(t*13)+.06*Math.sin(t*31);lamp.light.intensity=5.2*lamp.lv*fl;lamp.fire.color.setRGB(1.1*lamp.lv*fl,.72*lamp.lv*fl,.34*lamp.lv*fl)}
  function tick(real){
    if(!active)return;if(camp){lamp.want=1.05;lantern(real,friend.clock);return}
    /* Before the first touch the woods are alive, but the night's clock isn't running. A resumed night stays frozen. */
    if(waiting==='start'){act(real,real,0);return}
    const dt=real*slow,b=beast,w=Math.max(1,Math.min(innerWidth,520)),speed=touch.speed*390/w;hush=speed/m.loudAt;
    if(waiting==='practice'){practice(real,speed);return}
    if(waiting){promptHold();return}
    if(!m.over)m.step(real,touch.down,speed);
    while(m.events.length)on(m.events.shift());
    act(real,dt,speed)}
  function act(real,dt,speed){
    const b=beast;words();
    /* the lunge, in slow motion. A fake one stops short */
    if(m.state==='lunge'){gone=clamp(gone+real/m.len);const k=gone*gone;b.p.set(lerp(b.from.x,.02,k),Math.sin(gone*PI*.8)*.42,lerp(b.from.z,-.1,k));b.to.copy(b.p);b.to.y=0}
    if(m.state==='feint'){gone=clamp(gone+real/m.len);const k=Math.sin(gone*PI);b.p.set(b.from.x,k*.3,b.from.z+k*.95);b.to.set(b.p.x,0,b.p.z)}else if(m.state==='stalk'||m.state==='warn')b.p.y=0;
    /* your friend goes */
    if(hit&&!hit.done){hit.t+=real/.34;const k=clamp(hit.t),q=k*k*(3-2*k);b.head.getWorldPosition(tmp2);friend.p.set(lerp(hit.from.x,tmp2.x*.6,q),lerp(hit.from.y,tmp2.y-.55,q)+Math.sin(k*PI)*.35,lerp(hit.from.z,tmp2.z-.05,q));friend.sq=-.6;
      if(k>=1){hit.done=true;hit.t=0;slow=calm?.6:.06;flash=1;kick=1.6;sound?.boom();env.buzz('heavy');shards.burst(friend.p.clone().setY(friend.p.y+.4),V(0,0,-1));for(const o of[beast,twin])if(o){o.root.visible=false;o.lite.intensity=0}m.finish();sound?.patter();sound?.drone(0,.05)}}
    else if(hit?.done){hit.t+=real;if(hit.t>.13)slow=lerp(slow,1,ease(real,.22));
      if(!hit.land){friend.p.y-=(hit.vy=(hit.vy||-1.2)+7*dt)*dt;friend.p.z-=.9*dt;if(friend.p.y<=0){friend.p.y=0;friend.sq=1;hit.land=true;hit.at=hit.t}}
      else if(!hit.home&&hit.t>hit.at+1.1){hit.home=true;friend.mood('hop');friend.go([V(-.35,0,.5),V(STUMP[0],STUMP[1],STUMP[2]-.05)],'leap');friend.ondone=()=>{friend.ondone=null;friend.mood('snug');friend.wantYaw=0;env.hearts();env.cheer()}}}
    /* caught: it comes for the lens */
    if(m.state==='lost'){end+=real;if(m.why!=='panic'){const k=clamp(end/.42);b.p.set(lerp(b.from.x,.02,k),lerp(0,.35,k),lerp(b.from.z,2.1,k*k));b.to.copy(b.p);b.wantYaw=0;if(end>.36){$('huntWash').style.transition='none';$('huntWash').style.opacity=1}}
      else{if(end<.1)touch.down=false;if(end>1.5)$('huntWash').style.opacity=1}
      if(end>(m.why==='panic'?2.3:1.25)&&onEnd){const f=onEnd;onEnd=null;env.hush(1);f(false,m);return}}
    if(m.state==='won'){end+=real;if(end>4.6&&!m.told){m.told=true;onEnd?.(true,m)}}
    for(const o of[beast,twin])if(o)moveBeast(o,dt);shards.tick(dt);
    /* footsteps, sniffing, and its breath when it's right there */
    if(b.walk>.3&&b.root.visible&&m.state!=='lost'){const s=Math.floor(b.ph/PI);if(s!==lastStep){lastStep=s;const near=clamp(1-(1.7-b.p.z)/12);sound?.step(.05+near*.3);if(near>.55)kick=Math.max(kick,.1*near)}}
    tease-=dt;if(b.sniff&&tease<0&&b.root.visible&&m.state!=='quiet'){tease=1.1+R()*.9;sound?.sniff(.05+(m.beat?.c||0)*.3)}
    sound?.place(b.p.x,m.beat?.c||0);
    /* your friend: trembles, watches it, leans into your thumb */
    const alive=!m.over,fear=m.fear,stroking=alive&&touch.down&&speed>38&&m.canStroke;friend.watch=alive&&b.root.visible?b.p:null;
    if(alive){friend.p.set(STUMP[0]-.04+(calm?0:Math.sin(friend.clock*(m.looking?71:47))*(.002+fear*.012)),STUMP[1],STUMP[2]);friend.lean=stroking?{turn:clamp(touch.vx/500,-.35,.35),head:-.12}:m.looking?{turn:0,head:.1}:null;if(stroking)friend.sq=Math.max(friend.sq,.12);
      friend.wantYaw=PI+(coat.kind==='squirrel'?.42:0)-(b.root.visible&&m.state!=='quiet'?clamp(Math.atan2(b.p.x-STUMP[0],-(b.p.z-STUMP[2]))*.8,-.5,.5):0)}
    /* heartbeat you can see, hear and (in the app) feel */
    pulse*=Math.exp(-real/.16);beatIn-=real*(alive?1.05+fear*1.75+(m.looking?.35:0):.8);if(beatIn<=0){beatIn=1;pulse=1;if(alive){sound?.heart(fear);if(touch.down)env.buzz(fear>.6?'beat2':'beat')}friend.sq=Math.max(friend.sq,.1+fear*.25)}
    /* light */
    lamp.want=m.state==='dark'?0:m.state==='flick'?(calm?.3:Math.sin(b.clock*15)>0?.9:.12):m.state==='loom'?.32:m.looking?.55:m.state==='quiet'?1.05:1-.35*(m.beat?.c||0);if(m.state==='won'||m.state==='charge')lamp.want=1.2;if(m.state==='flick')lamp.lv=lamp.want;lantern(real,b.clock);
    if(night!==wantNight&&(m.state!=='won'||end>1.1)){night=Math.max(wantNight,night-real/3.2);env.sky(night)}
    env.hush(m.over?(m.state==='won'&&end>1.2?1:0):m.looking||['warn','flick','dark'].includes(m.state)?0:m.state==='quiet'?1:clamp(.75-(m.beat?.c||0)));
    flash*=Math.exp(-real/.12);kick*=Math.exp(-real/.18);
    $('huntFlash').style.opacity=calm?flash*.25:flash*.8;$('dread').style.opacity=m.over?(m.state==='lost'?.8:0):clamp(m.seen*.85+(m.looking?.3:0)+fear*.12);
    env.pips(m.seen,m.block)}
  function camera(cam,base){
    if(!active)return;if(camp){const t=friend.clock;cam.position.set(calm?0:Math.sin(t*.3)*.08,2.5,5.6);/* the friend's face sits above the menu */cam.lookAt(0,innerHeight<700?.35:.05,0);cam.fov=base;cam.updateProjectionMatrix();return}
    const t=beast.clock,b=beast;
    const follow=m.state==='won'||m.state==='charge'?0:b.root.visible&&m.state!=='quiet'?clamp(b.p.x*(m.state==='leave'?.42:.36),-1.1,1.1):0;
    aim.set(follow,m.state==='won'?1.45:1.62+(['loom','coil','lunge','feint'].includes(m.state)?.2:0),0);look.lerp(aim,m.state==='back'||m.state==='stare'&&b.p.x*side<0?.09:.035);
    const lean=m.looking?-.12:0,s=calm?.2:1,j=calm?kick*.02:kick*.055;
    cam.position.set(eye.x+(Math.sin(t*.5)*.03+Math.sin(t*47)*j)*s,eye.y+(Math.sin(t*.9)*.018+Math.cos(t*53)*j)*s,eye.z+lean+(m.state==='won'?clamp(end*.12)*-.3:0));cam.lookAt(look);
    fov+=((m.looking?-3.5:m.state==='lunge'?5:0)-fov)*.08;cam.fov=base+(calm?0:fov);cam.updateProjectionMatrix()}

  /* Ring around your thumb: how calm your friend is */
  function draw(ink){
    if(!active||!m||m.over)return;friend.root.updateMatrixWorld();const w=innerWidth,h=innerHeight,p=env.project(tmp.set(STUMP[0],STUMP[1]+.42,STUMP[2]));
    const on=touch.down,x=on?touch.x:p[0],y=on?touch.y:p[1],n=20,lit=Math.round((1-m.fear)*n),r=(on?56:46)+pulse*(3+m.fear*7),col=m.fear>.72?'#ff5a4a':m.fear>.45?'#ffc24d':'#8fe39d',c=col;
    for(let i=0;i<n;i++){const a=-PI/2+i/n*PI*2,cx=x+Math.cos(a)*r,cy=y+Math.sin(a)*r,s=i<lit?9:5;ink.globalAlpha=.55;ink.fillStyle='#0b0814';ink.fillRect(Math.round(cx-s/2)-2,Math.round(cy-s/2)-2,s+4,s+4);if(i<lit){ink.globalAlpha=1;ink.fillStyle=c;ink.fillRect(Math.round(cx-s/2),Math.round(cy-s/2),s,s)}}
    ink.globalAlpha=1;
    if(!on){const k=6+Math.sin(beast.clock*5)*2;ink.fillStyle='#fff1d6';ink.globalAlpha=.9;ink.fillRect(Math.round(x-k),Math.round(y-k),k*2,k*2);ink.globalAlpha=1;ink.font='700 17px "Pixelify Sans","Trebuchet MS",sans-serif';const t='Hold '+friend.name,tw=Math.ceil(ink.measureText(t).width)+20;ink.fillStyle='#120d1fe8';ink.fillRect(Math.round(x-tw/2),Math.round(y-r-44),tw,29);ink.fillStyle='#fff1d6';ink.textAlign='center';ink.textBaseline='middle';ink.fillText(t,x,y-r-29);ink.textAlign='start';ink.textBaseline='alphabetic'}
    /* how loud your hand is. Only the Listener cares */
    if(m.night===2&&on&&!m.looking&&waiting!=='start')env.meter(x,Math.max(y-r-30,h*.4),hush);
    /* pixel heart, beating */
    const hs=3+pulse*(.5+m.fear),hx=x,hy=y+r+18;ink.fillStyle=c;['.11.11.','1111111','1111111','.11111.','..111..','...1...'].forEach((row,j)=>[...row].forEach((k,i)=>{if(k==='1')ink.fillRect(Math.round(hx+(i-3.5)*hs),Math.round(hy+(j-3)*hs),Math.ceil(hs),Math.ceil(hs))}))}
  return{start,rest,stop,tick,camera,draw,interrupt,press,lift(){m?.release()},get active(){return active},get m(){return m},get beast(){return beast},get twin(){return twin},get camp(){return camp},get friend(){return friend},get glowing(){return m&&!m.looking}}
}
