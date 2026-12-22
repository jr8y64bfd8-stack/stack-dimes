// Optional title panorama. No camera access, location, sensor history or save data.
function createLook({THREE,scene,cam,Critter,COATS,Blocks,releaseObject,calm,$}){
  const overlay=document.createElement('section');
  overlay.id='lookAround';
  overlay.hidden=true;
  overlay.setAttribute('aria-label','Look around the forest');
  overlay.style.cssText='position:fixed;inset:0;z-index:20;touch-action:none;user-select:none;-webkit-user-select:none;background:linear-gradient(#15132a66,transparent 20%,transparent 78%,#15132a77)';
  overlay.innerHTML=`
    <div style="display:flex;justify-content:space-between;padding:calc(var(--top) + 14px) calc(var(--right) + 14px) 0 calc(var(--left) + 14px)">
      <button class="go alt" id="lookBack">Back</button>
      <button class="go alt" id="lookMotion" style="padding:5px 8px;font-size:15px" aria-pressed="false">Use motion</button>
      <button class="go alt" id="lookCenter">Center</button>
    </div>
    <div id="lookHint" role="status" style="position:absolute;bottom:calc(var(--bot) + 18px);left:50%;transform:translateX(-50%);width:max-content;max-width:90%;padding:8px 15px;border-radius:12px;background:#211a31e6;font:600 17px/1.3 var(--pix);text-align:center"></div>`;
  document.body.append(overlay);
  const hint=$('lookHint'),group=new THREE.Group(),animals=[],shadows=[];
  const clamp=THREE.MathUtils.clamp,rad=THREE.MathUtils.degToRad;
  let session=0,active=false,drag=null,previous=null,origin=null;
  let yaw=0,pitch=0,target=0,lift=0,elapsed=0,explored=0;
  const dragHint='Drag to explore the trees, or use the arrow keys';

  function watcher(side){
    // Shade is part of the grove before anything looks back. Only the eyes
    // emerge, behind the foreground foliage and the visiting animals.
    const grove=new THREE.Group();
    grove.position.set(side*5.2,1.38,.7);
    grove.rotation.y=-side*.75;
    group.add(grove);
    const shade=new THREE.Mesh(new THREE.PlaneGeometry(5.6,4.6),new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,
      vertexShader:`varying vec2 vUv;
        void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 vUv;
        void main(){
          vec2 p=2.*vUv-1.;
          float d=length(p)+.045*sin(13.*p.x+4.*p.y)*sin(9.*p.y);
          float a=1.-smoothstep(.19,.98,d);
          gl_FragColor=vec4(.029,.032,.087,a*.98);
        }`
    }));
    shade.position.z=.35;
    grove.add(shade);
    const brush=new Blocks();
    for(const sign of [-1,1]){
      const near=sign===side;
      const x=sign<0?(near?-11:-15):(near?6:10);
      brush.box(x,-14,2,5,46,5,0x241c32)
        .box(x+1,-14,7,2,43,1,0x37293c)
        .box(x+(sign<0?4:-3),near?4:8,4,4,3,3,0x281e35);
      for(let i=0;i<9;i++){
        const u=sign*((near?3:5)+(i*7)%13);
        brush.ball(u,-10+(near?3:0)+i%3,7,3,3,2,i%2?0x172034:0x243749);
        brush.ball(u,(near?6:10)+(i*3)%7,6,4,3,3,i%2?0x17192c:0x232e42);
      }
    }
    brush.ball(-side*2,-8,8,5,3,2,0x15192d)
      .ball(side*6,2,8,3,2,2,0x17192c)
      .ball(-side*8,-4,8,4,3,2,0x172034);
    const foliage=brush.mesh(.10,new THREE.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false}));
    foliage.castShadow=false;
    grove.add(foliage);
    const mat=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false,transparent:true});
    const eyes=new Blocks().box(-5,0,0,3,1,1,0xff1025).box(2,0,0,3,1,1,0xff1025)
      .put(-5,1,0,0xb20721).put(4,1,0,0xb20721).put(-4,0,1,0xff7651).put(3,0,1,0xff7651)
      .mesh(.051,mat,{jit:0});
    eyes.position.set(-side*.085,0,.47);
    eyes.renderOrder=1;
    eyes.castShadow=eyes.visible=false;
    grove.add(eyes);
    shadows.push({eyes,side});
  }

  function pan(dx,dy){
    target=clamp(target+dx,-.82,.82);
    lift=clamp(lift+dy,-.22,.29);
  }
  function center(){
    target=lift=0;
    drag=previous=null;
  }
  // Rotate the back of the phone into earth coordinates (W3C Z-X'-Y'').
  // Relative heading avoids requiring a compass and handles the 360° seam.
  const direction=new THREE.Vector3(),rotation=new THREE.Euler();
  function orient(e){
    if(!active||![e.alpha,e.beta,e.gamma].every(Number.isFinite))return;
    rotation.set(rad(e.beta),rad(e.gamma),rad(e.alpha),'ZXY');
    direction.set(0,0,-1).applyEuler(rotation);
    if(Math.hypot(direction.x,direction.y)<.12){previous=null;return}
    const x=Math.atan2(direction.x,direction.y),y=Math.asin(clamp(direction.z,-1,1));
    if(previous&&!drag){
      const dx=x-previous.x;
      pan(Math.atan2(Math.sin(dx),Math.cos(dx)),y-previous.y);
    }
    if(!previous&&elapsed<4)hint.textContent='Turn your phone or drag to look';
    previous={x,y};
  }
  const motion=$('lookMotion');let told=false;
  motion.onclick=async()=>{
    const id=session,D=window.DeviceOrientationEvent;
    if(motion.getAttribute('aria-pressed')==='true'){
      removeEventListener('deviceorientation',orient);
      previous=null;
      motion.setAttribute('aria-pressed','false');
      motion.textContent='Use motion';
      elapsed=0;
      hint.textContent=dragHint;
      return;
    }
    if(!told&&D.requestPermission){told=true;elapsed=-4;hint.textContent="This uses your phone's motion sensor to turn the view. Nothing is saved or sent. Tap again and choose Allow.";return}
    motion.disabled=true;
    let allowed=false;
    try{allowed=!D.requestPermission||await D.requestPermission()==='granted'}catch{}
    if(!active||id!==session)return;
    motion.disabled=false;
    elapsed=0;
    if(!allowed){hint.textContent='Motion unavailable. Drag to look.';return}
    addEventListener('deviceorientation',orient);
    motion.setAttribute('aria-pressed','true');
    motion.textContent='Drag only';
    hint.textContent='Turn your phone or drag to look';
  };
  overlay.onpointerdown=e=>{
    if(drag||e.target.closest('button')||e.button!==0)return;
    overlay.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  overlay.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    pan((drag.x-e.clientX)/innerWidth*1.18,(e.clientY-drag.y)/innerHeight*.8);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  overlay.onpointerup=overlay.onpointercancel=overlay.onlostpointercapture=e=>{
    if(e.pointerId===drag?.id)drag=null;
  };
  function keys(e){
    if(e.key==='Escape')stop();
    if(e.key==='ArrowRight')pan(.12,0);
    if(e.key==='ArrowLeft')pan(-.12,0);
    if(e.key==='ArrowUp')pan(0,.06);
    if(e.key==='ArrowDown')pan(0,-.06);
  }
  function start(){
    if(active)return;
    active=true;
    center();
    yaw=pitch=elapsed=explored=0;
    origin=document.activeElement;
    hint.textContent=dragHint;
    session++;
    motion.hidden=!window.DeviceOrientationEvent||!isSecureContext;
    motion.disabled=false;
    motion.textContent='Use motion';
    motion.setAttribute('aria-pressed','false');
    $('start').hidden=$('tips').hidden=true;
    overlay.hidden=false;
    $('lookBack').focus({preventScroll:true});
    addEventListener('keydown',keys);
    for(const side of [-1,1]){
      const animal=new Critter(COATS[side<0?1:3]);
      animal.p.set(side*3.1,0,1.95);
      animal.yaw=animal.wantYaw=-side*.68;
      group.add(animal.root);
      animals.push({animal,side});
      watcher(side);
    }
    scene.add(group);
  }
  function stop(){
    if(!active)return;
    active=false;
    $('atmosphere').style.opacity='';
    removeEventListener('deviceorientation',orient);
    removeEventListener('keydown',keys);
    releaseObject(group,true);
    group.clear();
    animals.length=shadows.length=0;
    overlay.hidden=true;
    $('start').hidden=$('tips').hidden=false;
    origin?.focus({preventScroll:true});
    origin=drag=previous=null;
  }
  function tick(dt){
    if(!active)return;
    const k=calm?1:1-Math.exp(-dt*12);
    yaw+=(target-yaw)*k;
    pitch+=(lift-pitch)*k;
    cam.rotation.set(-.15+pitch,-yaw,0,'YXZ');
    elapsed+=dt;
    if(Math.abs(yaw)>.32)explored+=dt;
    if(elapsed>4&&hint.textContent)hint.textContent='';
    for(const {animal,side} of animals){
      const mood=yaw*side>.35?'alert':'graze';
      if(animal.m!==mood)animal.mood(mood);
      animal.update(dt);
    }
    $('atmosphere').style.opacity=String(1-clamp(Math.abs(yaw)*1.8,0,1));
    for(const {eyes,side} of shadows){
      const opacity=clamp((explored-2)*1.5,0,1)*clamp((yaw*side-.38)*5,0,1);
      eyes.visible=opacity>0&&(calm||(elapsed+side*.85)%4.3>.13);
      eyes.material.opacity=opacity;
      eyes.position.y=calm?0:Math.sin(elapsed*1.7)*.018;
    }
  }
  $('lookBack').onclick=stop;
  $('lookCenter').onclick=center;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  addEventListener('pagehide',stop);
  return {start,stop,tick,get active(){return active}};
}
