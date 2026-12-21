// A separate orthographic stage keeps the daytime forest and its lighting intact.
function createArena({THREE:T,Critter,COATS,releaseObject,calm}){
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-4,4,6,-6,.1,60);
  scene.fog=new T.FogExp2(0x62568b,.029);
  let friend,beast,eyes,horns,particles,shadows,clock,moonlight,aspect;
  const pose=new T.Object3D(),bits=[],timers={};
  const sin=Math.sin,pi=Math.PI;
  function fit(){
    aspect=innerWidth/innerHeight;
    const half=Math.max(2.5,3.5/aspect);
    cam.left=-half*aspect;cam.right=-cam.left;cam.top=half;cam.bottom=-half;
    cam.position.set(0,4,12);cam.lookAt(0,.75,0);cam.updateProjectionMatrix();
  }
  function scenery(){
    const sky=document.createElement('canvas');sky.width=320;sky.height=640;
    const ctx=sky.getContext('2d'),g=ctx.createLinearGradient(0,0,0,370);
    g.addColorStop(0,'#080d28');g.addColorStop(.45,'#253560');g.addColorStop(1,'#ab719a');
    ctx.fillStyle=g;ctx.fillRect(0,0,320,640);
    let seed=17;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    for(let j=0;j<100;j++){
      ctx.fillStyle=j%4?'#8fafd6':'#ffefbf';ctx.fillRect(rand()*320,rand()*300,1,1);
    }
    scene.background=new T.CanvasTexture(sky);scene.background.colorSpace=T.SRGBColorSpace;
    const boxes=[];
    function box(x,y,z,w,h,d,color){boxes.push([x,y,z,w,h,d,color])}
    // Stepped spruce silhouettes and staggered ridges.
    for(let i=-16;i<=16;i++){
      const h=1+rand()*2;box(i,h/2,-10,1,h,2,0x48426e);
    }
    for(let row=0;row<3;row++)for(let i=-9;i<=9;i++){
      const x=i*1.65+rand()*.7,z=-8+row*2+rand(),h=3+rand()*4;
      if(Math.abs(x)<2.3)continue;
      box(x,h*.42,z,.36,h,.36,0x201831);
      for(let j=0;j<5;j++){
        const r=2.25-j*.42;
        box(x,h*(.35+j*.16),z,r,h*.19,r,j%2?0x173651:0x215063);
      }
    }
    box(0,-.28,0,40,.5,24,0x192746);
    // Foreground drops into blue-black forest below the near lip.
    box(0,-6,5,40,11.8,3,0x10162e);
    for(let i=-12;i<=12;i++){
      const h=.12+rand()*.32;
      box(i*.34,-.4,4.6,.35,h+1,.55,0x182c45);
      for(let j=0;j<4;j++){
        const x=i*.34+rand()*.28,y=rand()*.72;
        box(x,y/2,4.3+rand(),.06,y,.08,j%2?0x21516a:0x163c52);
        if(j===0)box(x,y,4.7,.055,.055,.055,0x8bdcca);
      }
    }
    for(const side of [-1,1]){
      for(let j=0;j<5;j++){
        const width=1.8-j*.31;
        box(side*3.7,.6+j*.38,5.4,width,.52,width,0x101c36);
      }
    }
    for(let i=-16;i<=16;i++)for(let j=-12;j<=12;j++){
      const edge=i*i+j*j>85;
      box(i*.36,edge?rand()*.24-.1:-.1,j*.36,.36,.2,.36,
        edge?(rand()<.4?0x162846:0x1d3854):(rand()<.5?0x584967:0x4d4766));
      if(edge&&rand()<.12)box(i*.36,.24,j*.36,.09,.3,.09,0x59b7a8);
    }
    const terrain=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),boxes.length);
    boxes.forEach(([x,y,z,w,h,d,c],i)=>{
      pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.updateMatrix();
      terrain.setMatrixAt(i,pose.matrix);terrain.setColorAt(i,new T.Color(c));
    });scene.add(terrain);
    for(let i=-5;i<=5;i++){
      const w=(2*Math.round(Math.sqrt(30-i*i))+1)*.17;
      const strip=new T.Mesh(new T.BoxGeometry(w,.171,.2),new T.MeshBasicMaterial({color:0xffedd3,fog:false}));
      strip.position.set(0,3.45+i*.17,-7);scene.add(strip);
    }
    scene.add(new T.HemisphereLight(0xc4dfff,0xb586ae,1.75));
    const key=new T.DirectionalLight(0xffebc6,2);key.position.set(-3,5,4);scene.add(key);
    moonlight=new T.PointLight(0x74ebff,30,8);moonlight.position.set(0,2.4,-2);scene.add(moonlight);
    shadows=[-1,1].map(()=>{
      const s=new T.Mesh(new T.CircleGeometry(1,16),new T.MeshBasicMaterial({color:0x100d29,transparent:true,opacity:.63}));
      s.rotation.x=-pi/2;s.scale.set(.88,.49,1);scene.add(s);return s;
    });
    particles=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),70);
    particles.count=0;particles.frustumCulled=false;scene.add(particles);
  }
  function start(index){
    if(!friend){scenery();fit();clock=0}
    else releaseObject(friend.root,true);
    friend=new Critter(COATS[index]);friend.mood('alert');friend.yaw=friend.wantYaw=1.27;
    friend.root.scale.multiplyScalar(2.15/friend.K.top);scene.add(friend.root);
    if(!beast){
      beast=new Critter({...COATS[1],fur:0x423350,dark:0x201d36,pale:0x896577});
      beast.mood('bolt');beast.yaw=beast.wantYaw=-.85;scene.add(beast.root);
      beast.eyes.visible=false;
      eyes=new T.MeshBasicMaterial({color:0xff132b,fog:false});horns=new T.Group();beast.head.add(horns);
      function detail(parent,material,x,y,z,w,h,d,roll){
        const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material);
        mesh.position.set(x,y,z);mesh.rotation.z=roll;parent.add(mesh);
      }
      for(const s of [-1,1]){
        detail(beast.head,eyes,s*.16,.18,.312,.15,.08,.075,s*.36);
        const bone=new T.MeshLambertMaterial({color:0xffdda8});
        detail(beast.head,bone,s*.064,-.025,.388,.04,.105,.054,0);
        detail(horns,bone,s*.23,.39,.11,.07,.27,.08,-s*.6);
        detail(horns,bone,s*.31,.54,.11,.05,.11,.06,0);
      }
    }
    bits.length=0;particles.count=0;for(const key in timers)timers[key]=0;
    tick(0,{wave:1,phase:'ready',events:[]});
  }
  function spray(x,burst,color){
    const count=calm?4:burst?36:9;
    for(let i=0;i<count;i++)bits.push({x,y:.8,z:.6,vx:(Math.random()-.5)*5,vy:Math.random()*5,vz:Math.random()*2,
      age:0,life:burst?.76:.32,size:burst?.14:.075,c:new T.Color(burst?[0xff3438,0x891332,0x402043][i%3]:color)});
    if(bits.length>70)bits.splice(0,bits.length-70);
  }
  function tick(dt,m,events=m.events){
    if(!friend)return;
    if(aspect!==innerWidth/innerHeight)fit();clock+=dt;
    for(const key in timers)timers[key]=Math.max(0,timers[key]-dt);
    for(const event of events){
      timers[event]=event==='special'?.48:.34;
      if(event==='burst')spray(1.42,true);
      if(event==='hit'||event==='special')spray(.72,false,event==='hit'?0xffce76:0x75ffff);
      if(event==='hurt')spray(-.68,false,0xff6142);
    }
    const pulse=k=>sin(pi*(timers[k]||0)/(k==='special'?.48:.34));
    const strike=Math.max(pulse('hit'),pulse('special')),evade=pulse('dodge'),hurt=pulse('hurt');
    const lunge=Math.max(hurt,pulse('evade')),motion=calm?.25:1;
    friend.p.set(-1.48+motion*(strike*1.05-evade*.42-hurt*.18),motion*(strike*.39+evade*.82),0);
    beast.p.set(1.4+motion*(strike*.14-lunge*.96),motion*lunge*.3,0);
    beast.root.visible=shadows[1].visible=!['won','between'].includes(m.phase);
    beast.root.scale.setScalar(1.38+m.wave*.16);horns.visible=m.wave>=3;
    eyes.color.setHex(m.warning?0xff441a:0xff102f);
    moonlight.color.setHex(m.warning?0xff223a:0x74ebff);
    moonlight.intensity=m.warning?65:30+sin(clock*2)*3;
    friend.update(dt);beast.update(dt);
    friend.hull.rotation.x=motion*(strike*.32-hurt*.42-evade*.4);
    beast.hull.rotation.x=motion*(lunge*.34-strike*.28);
    beast.head.rotation.x+=m.warning?-.16:.08;
    beast.head.rotation.y=.06;
    beast.hull.scale.y*=m.warning?.77:1;
    shadows[0].position.set(friend.p.x,.015,0);shadows[1].position.set(beast.p.x,.015,0);
    for(let i=bits.length-1;i>=0;i--){
      const b=bits[i];b.age+=dt;if(b.age>b.life){bits.splice(i,1);continue}
    }
    particles.count=bits.length;
    bits.forEach((b,i)=>{
      const t=b.age*motion;
      pose.position.set(b.x+t*b.vx,Math.max(.08,b.y+t*(b.vy-8*t)),b.z+t*b.vz);
      pose.rotation.set(t*9,t*5,t*2);pose.scale.setScalar(b.size*(1-(b.age/b.life)**3));pose.updateMatrix();
      particles.setMatrixAt(i,pose.matrix);particles.setColorAt(i,b.c);
    });
    if(bits.length){particles.instanceMatrix.needsUpdate=true;particles.instanceColor.needsUpdate=true}
  }
  function stop(){
    if(!friend)return;
    scene.background.dispose();scene.background=null;
    scene.traverse(o=>{if(o.isInstancedMesh)o.dispose()});releaseObject(scene,true);scene.clear();bits.length=0;
    friend=beast=particles=shadows=moonlight=eyes=horns=null;pose.rotation.set(0,0,0);
  }
  return {scene,cam,start,tick,stop};
}
