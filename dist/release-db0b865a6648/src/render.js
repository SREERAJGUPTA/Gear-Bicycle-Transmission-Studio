import * as T from 'three';
import {buildBicycle} from './bicycle.js';
import {createSoftwareRenderer} from './softwareRenderer.js';
import {buildGears} from './gears.js';
import {createWorkshop} from './workshop.js';
import {fallbackGraphic,updateFallback,hillGraphic,updateHill} from './diagrams.js';

export function createView(host,handlers) {
  let canvas=host.querySelector('canvas');
  const diagram=host.querySelector('.vector'), label=host.querySelector('.annotation');
  let software=false,renderer,world,room,obj,cam,state,options={},viewName='Hero',lost=false,dirty=true,size='',cache='';
  let alpha=0,unfold=0,grab=null,dragAngle=0,dragTime=0,didDrag=false,part='',pin='';
  let dragZ=.083,W=1,H=1,aspect=1,span=1,baseSpan=1,mode3D=false,quality='Balanced';
  let adaptive=1,renderCost=12,lastTune=0;
  const target=new T.Vector3(),dest=new T.Vector3(),eye=new T.Vector3(),looking=new T.Vector3(),up=new T.Vector3(0,1,0);
  const ray=new T.Raycaster(),pointer=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,0,1),0),point=new T.Vector3();

  function init() {
    software=false;
    try {
      renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
      renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
      world=new T.Scene();room=createWorkshop(renderer,world);cam=new T.OrthographicCamera(-1,1,1,-1,.01,35);
      room.setQuality(quality);return true;
    } catch(error) {
      console.info('WebGL unavailable. Selecting the software mesh renderer.');
      try {
        // A canvas that has negotiated a WebGL context cannot obtain a 2D context.
        const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;
        const sw=createSoftwareRenderer(canvas);renderer=sw.renderer;room=sw.room;world=new T.Scene();
        cam=new T.OrthographicCamera(-1,1,1,-1,.01,35);software=true;return true;
      } catch { return false; }
    }
  }
  let available=init();
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;handlers.stop();set(state);handlers.message('Graphics interrupted. The working diagram is available.');});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;room?.dispose();renderer?.dispose();available=init();set(state);});
  function free() {
    if(!obj)return;world?.remove(obj.group);
    const gs=new Set(),ms=new Set(),ts=new Set();
    obj.group.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>ms.add(m));if(o.isInstancedMesh)o.dispose();});
    if(obj.dispose)obj.dispose();else {gs.forEach(g=>g.dispose());ms.forEach(m=>{for(const k of Object.keys(m))if(m[k]?.isTexture)ts.add(m[k]);m.dispose()});ts.forEach(t=>t.dispose());}
    obj=null;
  }
  function set(s) {
    state=s;free();pin='';label.hidden=true;
    mode3D=available&&!lost&&s.exhibit!=='hill'&&viewName!=='Diagram'; canvas.hidden=!mode3D;diagram.hidden=mode3D;
    host.classList.toggle('is-vector',!mode3D);host.dataset.render=mode3D?(software?'Software 3D':'WebGL 3D'):s.exhibit==='hill'?'Incline instrument':'Vector fallback';
    if(mode3D){
      obj=s.exhibit==='bike'?buildBicycle(s):buildGears(s);world.add(obj.group);
      obj.group.updateMatrixWorld(true);
      const box=new T.Box3().setFromObject(obj.group),dim=box.getSize(new T.Vector3());
      baseSpan=Math.max(dim.x*.70,dim.y*1.14);room.setFloor(box.min.y-.003);
    }else{
      diagram.innerHTML=s.exhibit==='hill'?hillGraphic():fallbackGraphic(s);
      baseSpan=1;
    }
    camera(viewName,true);dirty=true;cache='';
  }
  function camera(name,instant=false) {
    const togglesDiagram=(viewName==='Diagram')!==(name==='Diagram');
    viewName=name;
    if(togglesDiagram&&state){set(state);return;}
    if(!mode3D)return;
    const bike=state.exhibit==='bike';
    const usePerspective=['Hero','Wheel','Exploded'].includes(name);
    if(usePerspective!==Boolean(cam.isPerspectiveCamera)){
      const zoom=cam.zoom;cam=usePerspective?new T.PerspectiveCamera(34,aspect,.06,35):new T.OrthographicCamera(-1,1,1,-1,.01,35);cam.zoom=zoom;
    }
    const at=key=>obj.anchors[key]?.clone()??new T.Vector3();
    const focus=name==='Macro'?at(bike?'sprocket':'contact'):name==='Wheel'?at(bike?'hub':'driven'):name==='Transmission'&&bike?new T.Vector3(0,-.06,.04):new T.Vector3(bike?-.03:0,bike?-.004:-.025,0);
    target.copy(focus);
    let offset=name==='Hero'?new T.Vector3(.48,.20,1.52):name==='Exploded'?new T.Vector3(.84,.39,1.6):new T.Vector3(0,0,1.6);
    if(name==='Wheel')offset.set(-.25,.1,1.6);
    dest.copy(focus).add(offset);
    span=baseSpan*(name==='Macro'?.28:name==='Transmission'?.75:name==='Wheel'?.88:name==='Exploded'?1.2:1);
    if(instant||options.reduced){eye.copy(dest);looking.copy(target);cam.zoom=1/span;}
    dirty=true;
  }
  const dragPivot=()=>state.exhibit==='bike'?new T.Vector3(.22,-.055,.083):(obj?.anchors.centre??obj?.anchors.driver??new T.Vector3());
  function projectRay(e){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(pointer,cam);}
  function hit(e) {
    if(!obj)return '';
    projectRay(e);for(const h of ray.intersectObjects(obj.group.children,true)){let parent=h.object;while(parent&&parent.visible)parent=parent.parent;if(parent)continue;let o=h.object;while(o){if(o.userData.part){dragZ=h.point.z;return o.userData.part;}o=o.parent;}}
    return '';
  }
  function angle(e) {
    projectRay(e);const p=dragPivot();plane.constant=-dragZ; if(!ray.ray.intersectPlane(plane,point))return null;
    return Math.atan2(point.y-p.y,point.x-p.x);
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!mode3D||grab!==null||e.button!==0)return;
    part=hit(e);didDrag=false;
    if(!options.exploded&&unfold<.005&&['pedal','crank','chainring','driver','handle','rim'].includes(part)){
      grab=e.pointerId;dragAngle=angle(e);dragTime=performance.now();handlers.stop();canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';e.preventDefault();
    }else if(part)handlers.pick(part);
  });
  canvas.addEventListener('pointermove',e=>{
    if(grab===null){if(mode3D&&e.pointerType==='mouse')canvas.style.cursor=hit(e)?'grab':'default';return;}
    if(grab!==e.pointerId)return;
    const a=angle(e);if(a===null||dragAngle===null)return;
    let delta=Math.atan2(Math.sin(dragAngle-a),Math.cos(dragAngle-a));dragAngle=a;
    if(state.exhibit==='bike')delta=Math.max(0,delta);
    const now=performance.now(),dt=Math.max(.004,(now-dragTime)/1000);dragTime=now;
    if(Math.abs(delta)>.0001){handlers.drag(delta,dt);didDrag=true;dirty=true;}
  });
  const end=e=>{if(grab!==e.pointerId)return;grab=null;canvas.style.cursor='grab';handlers.stop();if(!didDrag&&part)handlers.pick(part);};
  canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);
  function update(s,opt,dt,clock) {
    options=opt;
    const geometry=opt.geometry||viewName==='Geometry'?1:0,exploded=opt.exploded?1:0;
    const approach=options.reduced?1:1-Math.exp(-dt*12);
    function ease(x,y){const v=x+(y-x)*approach;return Math.abs(y-v)<.001?y:v;}
    alpha=ease(alpha,geometry);unfold=ease(unfold,exploded);
    const pose={input:s.input,output:s.output,travel:s.travel,exploded:unfold,geometry:alpha,direction:Math.sign(s.liveRPM)||s.direction,
      arrows:opt.arrows,teeth:opt.teeth,force:opt.force};
    if(!mode3D){
      const vectorKey=[s.input,s.output,s.grade,s.speed,s.front,s.rear].join('/');
      if(!dirty&&cache===vectorKey)return;cache=vectorKey;dirty=false;
      const svg=diagram.firstElementChild;if(svg){if(s.exhibit==='hill')updateHill(svg,{...s,input:s.input,output:s.output});else updateFallback(svg,pose,s);}
      return;
    }
    const w=Math.round(host.clientWidth),h=Math.round(host.clientHeight);
    const active=s.running||grab!==null;
    const desired={Performance:1,Balanced:1.25,High:1.65,Cinematic:2}[quality];
    if(active&&clock-lastTune>.7){
      if(renderCost>26)adaptive=Math.max(.55,adaptive-.13);
      else if(renderCost<10)adaptive=Math.min(1,adaptive+.08);
      lastTune=clock;
    }
    const dpr=software?(active?Math.min(1.25,devicePixelRatio||1)*adaptive:Math.max(1.45,devicePixelRatio||1)):Math.min(devicePixelRatio||1,desired)*adaptive;
    const dims=w+'x'+h+quality+dpr;
    if(dims!==size&&w&&h){W=w;H=h;aspect=w/h;renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);size=dims;dirty=true;}
    const before=cam.zoom;
    cam.zoom=ease(cam.zoom,1/span);eye.lerp(dest,approach);looking.lerp(target,approach);
    const moving=eye.distanceToSquared(dest)>1e-9||looking.distanceToSquared(target)>1e-9||before!==cam.zoom;
    const key=[s.input,s.output,s.travel,unfold,alpha,pose.direction,opt.arrows,opt.teeth,opt.force,opt.labels,pin,opt.petals].join('/');
    if(key===cache&&!dirty&&!moving&&(!opt.petals||opt.reduced))return;
    dirty=false;cache=key;
    const minAspect=state.exhibit==='bike'?1.55:1.6;
    const vh=Math.max(1,minAspect/aspect);
    if(cam.isPerspectiveCamera){cam.aspect=aspect;cam.fov=T.MathUtils.radToDeg(2*Math.atan(vh/(2*eye.distanceTo(looking))));}
    else {cam.left=-vh*aspect/2;cam.right=vh*aspect/2;cam.top=vh/2;cam.bottom=-vh/2;}
    cam.position.copy(eye);cam.up.copy(up);cam.lookAt(looking);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    obj.update(pose);room.update(clock,opt.petals&&!opt.reduced);
    const which=pin||(opt.labels?(state.exhibit==='bike'?'chainring':'driver'):'');
    if(which&&obj.anchors[which]){const p=obj.anchors[which].clone().project(cam);label.hidden=p.x<-.92||p.x>.85||p.y> .9||p.y<-.9;
      label.style.left=(p.x*.5+.5)*100+'%';label.style.top=(-p.y*.5+.5)*100+'%';label.textContent=handlers.name(which);}
    else label.hidden=true;
    const drawStart=performance.now();renderer.render(world,cam);
    const drawMs=performance.now()-drawStart;renderCost=.85*renderCost+.15*drawMs;
    canvas.dataset.drawMs=drawMs.toFixed(2);
  }
  return {set,camera,update,seat(){unfold=0;dirty=true;},pin(k){pin=k;dirty=true;},quality(k){quality=k;room?.setQuality(k);dirty=true;},
    get is3D(){return mode3D;},get renderer(){return renderer;},get object(){return obj;},get cameraObject(){return cam;},
    get label(){return pin;},get software(){return software;},get available(){return available&&!lost;}};
}
