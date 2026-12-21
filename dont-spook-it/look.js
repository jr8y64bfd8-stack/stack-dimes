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
      <button class="go alt" id="lookCenter">Center</button>
    </div>
    <div id="lookHint" role="status" style="position:absolute;bottom:calc(var(--bot) + 18px);left:50%;transform:translateX(-50%);width:max-content;max-width:90%;padding:8px 15px;border-radius:12px;background:#211a31e6;font:600 17px/1.3 var(--pix);text-align:center"></div>`;
  document.body.append(overlay);
  const hint=$('lookHint'),group=new THREE.Group(),animals=[],shadows=[];
  const clamp=THREE.MathUtils.clamp,rad=THREE.MathUtils.degToRad;
  let session=0,active=false,drag=null,previous=null,origin=null;
  let yaw=0,pitch=0,target=0,lift=0,elapsed=0,explored=0;
  const dragHint='Drag to explore the trees';

  function watcher(side){
    const dark=0x100e1c,fur=0x1d1627;
    const body=new Blocks().ball(0,7,-2,7,7,5,dark).box(-5,9,0,10,7,6,fur)
      .box(-4,8,1,8,2,5,dark).box(-2,9,6,4,2,2,dark);
    for(const x of [-5,2])body.box(x,16,1,3,2,3,dark).box(x<0?x:x+1,18,1,2,2,2,dark);
    const mat=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false,transparent:true});
    const shape=body.mesh(.105,mat,{jit:0});
    const eyes=new Blocks().box(-4,12,6,3,1,1,0xff1729).box(1,12,6,3,1,1,0xff1729)
      .put(-4,13,6,0xff1729).put(3,13,6,0xff1729).put(-3,12,7,0xffab72).put(2,12,7,0xffab72)
      .mesh(.105,mat,{jit:0});
    shape.add(eyes);
    shape.castShadow=eyes.castShadow=false;
    shape.visible=false;
    shape.position.set(side*5.2,0,.7);
    shape.rotation.y=-side*.75;
    group.add(shape);
    shadows.push({shape,eyes,side});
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
  async function sensors(id){
    const D=window.DeviceOrientationEvent;
    if(!D||!isSecureContext)return;
    try{
      if(D.requestPermission&&await D.requestPermission()!=='granted')return;
      if(active&&session===id)addEventListener('deviceorientation',orient);
    }catch{/* Permission unavailable. Drag controls remain active. */}
  }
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
  }
  function start(){
    if(active)return;
    active=true;
    center();
    yaw=pitch=elapsed=explored=0;
    origin=document.activeElement;
    hint.textContent=dragHint;
    sensors(++session);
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
    for(const {shape,eyes,side} of shadows){
      const opacity=clamp((explored-2)*1.5,0,1)*clamp((yaw*side-.38)*5,0,1);
      shape.visible=opacity>0;
      if(!shape.visible)continue;
      shape.material.opacity=opacity;
      shape.position.y=calm?0:Math.sin(elapsed*1.7)*.035;
      eyes.visible=calm||(elapsed+side*.85)%4.3>.13;
    }
  }
  $('lookBack').onclick=stop;
  $('lookCenter').onclick=center;
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  addEventListener('pagehide',stop);
  return {start,stop,tick,get active(){return active}};
}
