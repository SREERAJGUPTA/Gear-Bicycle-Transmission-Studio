import * as THREE from 'three';
import { CRANK, RADIUS } from './physics.js';
import { CASSETTE, PITCH, pitchRadius, makeChainPath, rearZ, frontZ } from './chain.js';

const TAU = Math.PI * 2;
const v = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const front = v(.22,-.055,frontZ);
const rear = v(-.22,0,0);
const WHEEL_RADIUS = RADIUS;
const clock = a => -(a % TAU);
const material = (color, metallic=.35, roughness=.38) =>
  new THREE.MeshStandardMaterial({color,metalness:metallic,roughness});
function part(parent,key) {
  const g = new THREE.Group();
  if (key) g.userData.part=key;
  parent.add(g);
  return g;
}
function mesh(parent,geometry,mat,x=0,y=0,z=0) {
  const m=new THREE.Mesh(geometry,mat);
  m.position.set(x,y,z); parent.add(m);
  return m;
}
function cylinder(parent,x,y,z,r,length,mat,segments=32) {
  const geo = new THREE.CylinderGeometry(r,r,length,segments);
  geo.rotateX(Math.PI/2);
  return mesh(parent,geo,mat,x,y,z);
}
function torus(parent,x,y,z,r,t,mat,seg=100,sides=8) {
  return mesh(parent,new THREE.TorusGeometry(r,t,sides,seg),mat,x,y,z);
}
function rod(parent,a,b,r,mat,rEnd=r,segments=12) {
  const A=v(...a), B=v(...b), delta=B.clone().sub(A);
  const obj=mesh(parent,new THREE.CylinderGeometry(rEnd,r,delta.length(),segments),mat);
  obj.position.copy(A).lerp(B,.5);
  obj.quaternion.setFromUnitVectors(v(0,1,0),delta.normalize());
  return obj;
}
function ellipsoid(parent,center,scale,mat) {
  const m=mesh(parent,new THREE.SphereGeometry(1,24,12),mat,...center);
  m.scale.set(...scale);
  return m;
}
function zShape(shape,thickness,bevel=0) {
  const g=new THREE.ExtrudeGeometry(shape,{depth:thickness,bevelEnabled:bevel>0,
    bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,curveSegments:5});
  g.translate(0,0,-thickness/2);
  return g;
}
function hole(shape,x,y,r) {
  const h=new THREE.Path(); h.absarc(x,y,r,0,TAU,true); shape.holes.push(h);
}
function polar(r,a){return [r*Math.cos(a),r*Math.sin(a)];}

/** Roller-sprocket teaching profile: valleys at the pin angles and clear central
 * space for rollers, discrete tooth tips between adjacent roller seats. */
export function sprocketGeometry(teeth, type='cassette') {
  const radius=pitchRadius(teeth), shape=new THREE.Shape();
  const rr=.0039, step=TAU/teeth;
  const samples=[[0,-rr],[.11,-rr*.94],[.21,-rr*.62],[.28,-rr*.12],
    [.36,.0010],[.43,.0024],[.50,.0029],[.57,.0024],[.64,.0010],
    [.72,-rr*.12],[.79,-rr*.62],[.89,-rr*.94]];
  for(let i=0;i<teeth;i++) for(let k=0;k<samples.length;k++) {
    const [u,h]=samples[k],xy=polar(radius+h,(i+u)*step);
    if(i===0&&k===0) shape.moveTo(...xy); else shape.lineTo(...xy);
  }
  shape.closePath();
  const inner=Math.max(.005,radius*.15);
  hole(shape,0,0,inner);
  const openings=type==='front'?5:teeth<18?4:6;
  const outer=radius-Math.min(.011,radius*.35), low=Math.max(inner+.0023,outer*.46);
  for(let i=0;i<openings;i++) {
    const mid=(i+.5)*TAU/openings, width=Math.PI/openings*.70;
    const h=new THREE.Path();
    h.moveTo(...polar(low,mid-width*.58));
    h.quadraticCurveTo(...polar(low*.93,mid),...polar(low,mid+width*.58));
    h.lineTo(...polar(outer*.88,mid+width));
    h.quadraticCurveTo(...polar(outer,mid+width*1.03),...polar(outer,mid+width*.74));
    h.absarc(0,0,outer,mid+width*.74,mid-width*.74,true);
    h.quadraticCurveTo(...polar(outer,mid-width*1.03),...polar(outer*.88,mid-width));
    h.closePath();
    shape.holes.push(h);
  }
  return zShape(shape,type==='front'?.0022:.0018,.00022);
}
function perforatedPlate(length,width) {
  const s=new THREE.Shape(), end=length/2, r=width/2;
  s.moveTo(-end,r); s.quadraticCurveTo(0,r*.43,end,r);
  s.absarc(end,0,r,Math.PI/2,-Math.PI/2,true);
  s.quadraticCurveTo(0,-r*.43,-end,-r);
  s.absarc(-end,0,r,-Math.PI/2,Math.PI/2,true);
  s.closePath();
  return zShape(s,.0008);
}
function inst(parent,geo,mat,count,dynamic=false) {
  const obj = new THREE.InstancedMesh(geo,mat,count);
  if(dynamic) obj.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  obj.frustumCulled=false;
  parent.add(obj); return obj;
}
function buildChain(parent,path,m) {
  const group=part(parent,'chain'), count=path.linkCount;
  const links=perforatedPlate(PITCH,.0084);
  const outer=inst(group,links,m.plate,count,true);
  const inner=inst(group,links,m.iron,count,true);
  const cg=(r,l)=>new THREE.CylinderGeometry(r,r,l,10).rotateX(Math.PI/2);
  const rollers=inst(group,cg(.0038,.0039),m.roller,count,true);
  const pins=inst(group,cg(.00155,.0086),m.pin,count,true);
  const points=Array.from({length:count},()=>v());
  const tmp=new THREE.Object3D(), dir=v(), axis=v(1,0,0), midpoint=v();
  const eachPitch=path.length/count;
  function move(travel) {
    const progress=((travel%path.length)+path.length)%path.length;
    for(let i=0;i<count;i++) path.sample(progress+i*eachPitch,points[i]);
    for(let i=0;i<count;i++) {
      const a=points[i], b=points[(i+1)%count];
      tmp.rotation.set(0,0,0); tmp.scale.setScalar(1); tmp.position.copy(a); tmp.updateMatrix();
      rollers.setMatrixAt(i,tmp.matrix); pins.setMatrixAt(i,tmp.matrix);
      midpoint.copy(a).lerp(b,.5); dir.subVectors(b,a);
      tmp.scale.x=dir.length()/PITCH;
      tmp.quaternion.setFromUnitVectors(axis,dir.normalize());
      const plate=i%2===0 ? outer : inner, side=i%2===0?.00365:.00253;
      tmp.position.copy(midpoint); tmp.position.z+=side; tmp.updateMatrix();
      plate.setMatrixAt((i>>1)*2,tmp.matrix);
      tmp.position.z-=side*2; tmp.updateMatrix(); plate.setMatrixAt((i>>1)*2+1,tmp.matrix);
    }
    for(const obj of [pins,rollers,outer,inner]) obj.instanceMatrix.needsUpdate=true;
  }
  return {group,move};
}
function fixedBars(parent, pairs, radius, mat) {
  const obj=inst(parent,new THREE.CylinderGeometry(radius,radius,1,6),mat,pairs.length);
  const tmp=new THREE.Object3D(), axis=v(0,1,0), dir=v();
  pairs.forEach(([a,b],i)=>{
    dir.subVectors(b,a); tmp.scale.set(1,dir.length(),1);
    tmp.quaternion.setFromUnitVectors(axis,dir.normalize());
    tmp.position.copy(a).lerp(b,.5); tmp.updateMatrix(); obj.setMatrixAt(i,tmp.matrix);
  });
  obj.instanceMatrix.needsUpdate=true;
  return obj;
}
function wheelAssembly(root,m) {
  const group=part(root,'wheel'), hub=part(root,'hub');
  group.position.copy(rear); hub.position.copy(rear);
  // A deep-section rim leaves the tyre, machined track and spoke bed distinct.
  const rimShape=[
    [.279,-.001],[.288,-.008],[.306,-.012],[.315,-.011],
    [.317,-.006],[.317,.006],[.315,.011],[.306,.012],[.288,.008],[.279,.001],[.279,-.001]
  ].map(([r,z])=>new THREE.Vector2(r,z));
  const rimGeo=new THREE.LatheGeometry(rimShape,112); rimGeo.rotateX(Math.PI/2);
  mesh(group,rimGeo,m.rim);
  torus(group,0,0,0,WHEEL_RADIUS-.013,.013,m.rubber,144,12);
  for(const side of [-1,1]) {
    torus(group,0,0,.0108*side,.321,.0022,m.sidewall,128);
    torus(group,0,0,.0108*side,.312,.0010,m.silver,112);
    torus(group,0,0,.0098*side,.299,.00075,m.iron,112);
  }
  const spokes=[], nipples=[];
  for(let i=0;i<28;i++) {
    const angle=TAU*i/28, side=i%2===0?1:-1;
    const crossing=(i%4<2?1:-1)*TAU*2/14;
    const a=v(...polar(.0275,angle+crossing),side*.024), b=v(...polar(.281,angle),side*.002);
    spokes.push([a,b]); nipples.push([b,v(...polar(.290,angle),side*.002)]);
  }
  fixedBars(group,spokes,.00105,m.spoke); fixedBars(group,nipples,.0018,m.silver);
  const an=.32;
  rod(group,[...polar(.278,an),0],[...polar(.259,an),0],.0023,m.brass, .0022,10);
  rod(group,[...polar(.259,an),0],[...polar(.255,an),0],.0027,m.rubber);
  // Small paired champagne rim decals make angular displacement easy to see.
  for (const center of [.64,.64+Math.PI]) for(let i=0;i<3;i++) {
    const start=center + i*.037, r=.303;
    const arc=new THREE.RingGeometry(r-.0045,r+.0045,10,1,start,.018);
    mesh(group,arc,m.brass,0,0,.0122);
  }
  cylinder(hub,0,0,0,.025,.053,m.iron);
  for(const side of [-1,1]) {
    cylinder(hub,0,0,.025*side,.032,.004,m.silver);
    cylinder(hub,0,0,.031*side,.020,.009,m.iron);
  }
  const freewheel=part(root,'freewheel'); freewheel.position.copy(rear);
  cylinder(freewheel,0,0,.053,.0155,.047,m.brass);
  for(let k=0;k<9;k++) {
    const a=TAU*k/9;
    const spline=mesh(freewheel,new THREE.BoxGeometry(.003,.003,.035),m.iron,...polar(.0158,a),.052);
    spline.rotation.z=a;
  }
  return {group,hub,freewheel};
}
function frameAssembly(root,m) {
  const frame=part(root);
  const bottom=[front.x,front.y,0], seat=[.114,.286,0], head=[.553,.242,0], top=[.541,.307,0];
  // A drive-side cutaway omits the fork and front wheel so the transmission
  // occupies the exhibit. Both stays connect to the corresponding dropout.
  rod(frame,bottom,seat,.0155,m.enamel,.0138,24);
  rod(frame,bottom,head,.022,m.enamel,.020,28);
  rod(frame,seat,top,.0142,m.enamel,.0128,24);
  rod(frame,[.558,.221,0],[.539,.320,0],.0192,m.enamel,.019,28);
  rod(frame,[.559,.216,0],[.558,.224,0],.0206,m.champagne,.0206,28);
  rod(frame,[.539,.316,0],[.538,.325,0],.020,m.champagne,.020,28);
  // Headset and unbuilt fork interface visible at the cutaway.
  rod(frame,[.538,.325,0],[.537,.330,0],.0158,m.iron);
  for(const s of [-1,1]) {
    const end=[-.22,0,s*.072], mid=[-.097,-.013,s*.053];
    rod(frame,end,mid,.0065,m.enamel,.009,18);
    rod(frame,mid,[front.x,front.y,s*.024],.009,m.enamel,.011,18);
    rod(frame,end,[seat[0],seat[1]-.023,s*.006],.0063,m.enamel,.008,18);
    cylinder(frame,-.22,0,s*.072,.014,.007,m.titanium);
    cylinder(frame,-.22,0,s*.078,.007,.008,m.iron,6);
    ellipsoid(frame,mid,[.009,.009,.009],m.enamel);
  }
  ellipsoid(frame,seat,[.015,.017,.016],m.enamel);
  ellipsoid(frame,head,[.020,.019,.020],m.enamel);
  // Pinstriping follows the tube axis. A local canvas is used only for paint.
  const A=v(...bottom), B=v(...head);
  for(const [fraction,width] of [[.72,.013],[.751,.003],[.78,.004]]) {
    const c=A.clone().lerp(B,fraction),d=c.clone().add(B.clone().sub(A).normalize().multiplyScalar(width));
    rod(frame,c.toArray(),d.toArray(),.02115,m.champagne,.02115,26);
  }
  if(typeof document!=='undefined') {
    const canvas=document.createElement('canvas'); canvas.width=512; canvas.height=80;
    const ctx=canvas.getContext('2d');
    if(ctx) {
      ctx.fillStyle='#ede1c9'; ctx.font='bold 56px sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText('S A K U R A',256,41);
      const texture=new THREE.CanvasTexture(canvas); texture.colorSpace=THREE.SRGBColorSpace;
      const logo=mesh(frame,new THREE.PlaneGeometry(.122,.0191),new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
      logo.position.copy(A.clone().lerp(B,.48));logo.position.z=.022;
      logo.rotation.z=Math.atan2(B.y-A.y,B.x-A.x);
    }
  }
  rod(frame,[.119,.273,0],[.112,.296,0],.0163,m.iron,.016,22);
  rod(frame,[.112,.296,0],[.099,.341,0],.0108,m.titanium);
  for(const side of [-1,1]) {
    rod(frame,[.063,.347,side*.012],[.145,.344,side*.012],.0027,m.iron);
    rod(frame,[.103,.339,side*.008],[.077,.346,side*.012],.003,m.iron);
  }
  const saddle=ellipsoid(frame,[.102,.358,0],[.066,.012,.026],m.saddle);
  saddle.rotation.z=-.025;
  const nose=ellipsoid(frame,[.153,.353,0],[.047,.008,.013],m.saddle);
  nose.rotation.z=-.04;
  const bb=part(root,'bracket'); bb.position.set(front.x,front.y,0);
  cylinder(bb,0,0,0,.0275,.069,m.enamel);
  for(const side of [-1,1]) {
    cylinder(bb,0,0,side*.035,.024,.006,m.titanium);
    cylinder(bb,0,0,side*.041,.020,.007,m.iron);
    torus(bb,0,0,side*.045,.018,.0012,m.brass,48);
  }
  cylinder(bb,0,0,0,.012,.154,m.silver,24);
  return {frame,bb};
}
function crankShape() {
  const s=new THREE.Shape();
  s.moveTo(-.002,-.018);
  s.quadraticCurveTo(.036,-.015,.087,-.011);
  s.lineTo(.17,-.009);
  s.quadraticCurveTo(.181,-.008,.182,0);
  s.quadraticCurveTo(.181,.010,.169,.010);
  s.lineTo(.09,.009);
  s.quadraticCurveTo(.036,.012,.011,.018);
  s.quadraticCurveTo(-.016,.025,-.018,.006);
  s.quadraticCurveTo(-.024,-.012,-.002,-.018);
  return s;
}
function crankArm(parent,m,side) {
  const sideG=part(parent,'crank');
  sideG.position.z=side*.082;
  sideG.rotation.z=side>0?-.50:Math.PI-.50;
  mesh(sideG,zShape(crankShape(),.011,.0013),m.crank);
  rod(sideG,[.042,0,.0062*side],[.139,.0003,.0062*side],.0015,m.iron);
  cylinder(sideG,0,0,side*.006,.014,.006,m.titanium);
  cylinder(sideG,0,0,side*.010,.0062,.003,m.iron,6);
  const pedal=part(sideG,'pedal'); pedal.position.set(CRANK,0,side*.009);
  cylinder(pedal,0,0,side*.015,.0053,.035,m.silver);
  const body=part(pedal,'pedal');
  const offset=side*.039;
  // Open cage, two transverse tread bars and replaceable pins.
  for(const dx of [-.034,.034]) {
    const rail=mesh(body,new THREE.BoxGeometry(.009,.009,.056),m.pedal,dx,0,offset);
    mesh(body,new THREE.BoxGeometry(.004,.004,.030),m.brass,dx+Math.sign(dx)*.0047,0,offset);
    for(const dz of [-.023,0,.023]) {
      mesh(body,new THREE.CylinderGeometry(.0016,.0016,.012,7),m.iron,dx,0,offset+dz);
    }
  }
  for(const dz of [-.024,0,.024]) mesh(body,new THREE.BoxGeometry(.066,.008,.0055),m.pedal,0,0,offset+dz);
  return {sideG,pedal,body,offset};
}
function makeStand(parent,m) {
  const g=part(parent);
  const foot=mesh(g,new THREE.BoxGeometry(.40,.014,.24),m.stand,.04,-.37,-.08);
  for(const x of [-.124,.202]) for(const z of [-.167,.007]) {
    mesh(g,new THREE.CylinderGeometry(.013,.015,.008,16),m.rubber,x,-.381,z);
    mesh(g,new THREE.CylinderGeometry(.004,.004,.003,6),m.brass,x,-.3618,z);
  }
  rod(g,[-.085,-.363,-.104],[-.085,.015,-.104],.017,m.stand,.014,22);
  rod(g,[-.085,-.181,-.104],[-.085,-.155,-.104],.0184,m.champagne);
  rod(g,[-.085,.014,-.104],[-.22,0,-.098],.0125,m.stand);
  cylinder(g,-.22,0,-.098,.018,.045,m.brass);
  rod(g,[.17,-.361,-.105],[.22,-.069,-.075],.0125,m.stand,.011,20);
  rod(g,[.22,-.069,-.075],[.22,-.055,-.050],.012,m.titanium);
  for(const x of [-.085,.17]) cylinder(g,x,-.344,-.104,.012,.031,m.brass);
  return g;
}

// Bake stationary details that share a material into their parent's local
// coordinates. Keep moving joints, exploded parts and inspector targets separate.
function batchFixedDetails(parent) {
  const batches=new Map();
  for (const child of parent.children) {
    if (!child.isMesh || child.isInstancedMesh || child.children.length || child.userData.part) continue;
    const key=child.material.uuid + (child.castShadow ? '/shadow':'');
    if (!batches.has(key)) batches.set(key,[]);
    batches.get(key).push(child);
  }
  for (const children of batches.values()) {
    if (children.length<2) continue;
    let count=0;
    for (const child of children) count+=child.geometry.index?.count ?? child.geometry.attributes.position.count;
    const attributes={position:new Float32Array(count*3),normal:new Float32Array(count*3),uv:new Float32Array(count*2)};
    let offset=0;
    for (const child of children) {
      child.updateMatrix();
      const src=child.geometry, g=src.index ? src.toNonIndexed() : src.clone();
      g.applyMatrix4(child.matrix);
      for (const [key,dst] of Object.entries(attributes)) {
        const attr=g.getAttribute(key);
        if (attr) dst.set(attr.array,offset*attr.itemSize);
      }
      offset+=g.attributes.position.count;
      parent.remove(child); g.dispose();src.dispose();
    }
    const geometry=new THREE.BufferGeometry();
    for (const [key,array] of Object.entries(attributes)) geometry.setAttribute(key,new THREE.BufferAttribute(array,key==='uv'?2:3));
    const merged=mesh(parent,geometry,children[0].material);
    merged.castShadow=children[0].castShadow;
  }
}

function geometryMarks(root,path) {
  const group=part(root), mat=new THREE.LineBasicMaterial({color:0x096c65,transparent:true,opacity:0,depthTest:false});
  function line(points) {
    const obj=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),mat);
    obj.renderOrder=4;group.add(obj);
  }
  for(const a of path.stations.slice(0,2)) {
    const points=Array.from({length:97},(_,i)=>v(a.x+a.radius*Math.cos(TAU*i/96),a.y+a.radius*Math.sin(TAU*i/96),a.z+.012));
    line(points);line([v(a.x,a.y,a.z+.012), v(a.x,a.y+a.radius,a.z+.012)]);
    line([v(a.x-.005,a.y,a.z+.012),v(a.x+.005,a.y,a.z+.012)]);
  }
  for(const s of path.segments.filter(x=>x.kind==='line')) line([v(s.x0,s.y0,s.z0+.009),v(s.x1,s.y1,s.z1+.009)]);
  return {group,mat};
}

export function buildBicycle(config) {
  const path=makeChainPath(config.front,config.rear);
  const m={
    enamel:material(0x27564e,.54,.25), champagne:material(0xc7a778,.72,.32),
    iron:material(0x34403f,.64,.36), titanium:material(0x84918e,.74,.31),
    silver:material(0xc5cdcb,.70,.27), brass:material(0xd0a064,.70,.30),
    rubber:material(0x272b2a,.02,.85), sidewall:material(0x917458,.14,.68),
    rim:material(0x404846,.61,.37), spoke:material(0x69716c,.62,.38),
    plate:material(0xbac0b6,.72,.30), roller:material(0x6c7876,.70,.30), pin:material(0xd9c390,.68,.26),
    crank:material(0xa4adaa,.73,.28), pedal:material(0x464b45,.67,.39),
    saddle:material(0x5a3c31,.10,.67), stand:material(0x54605a,.62,.38),
    selected:material(0xc3ae80,.68,.30), cog:material(0x899492,.68,.35)
  };
  const group=new THREE.Group();group.name='Drivetrain cutaway';
  const {frame,bb}=frameAssembly(group,m), stand=makeStand(group,m);
  const wheel=wheelAssembly(group,m);
  const drive=part(group,'chainring');drive.position.copy(front);
  const ring=mesh(drive,sprocketGeometry(config.front,'front'),m.selected);
  const frontStation=path.stations[1], rearStation=path.stations[0];
  const boltCircle=pitchRadius(config.front)*.48;
  for(let i=0;i<5;i++) {
    const [x,y]=polar(boltCircle,i*TAU/5);
    cylinder(ring,x,y,.0021,.0048,.0022,m.titanium,12);
    cylinder(ring,x,y,.0034,.0021,.0008,m.iron,6);
  }
  cylinder(drive,0,0,0,.014,.015,m.iron);
  const crank=part(group,'crank');crank.position.set(front.x,front.y,0);
  const right=crankArm(crank,m,1), left=crankArm(crank,m,-1);
  const cassette=part(group,'cassette');cassette.position.copy(rear);
  const cogs=[];
  for(const teeth of CASSETTE) {
    const z=rearZ(teeth);
    const gear=mesh(cassette,sprocketGeometry(teeth),teeth===config.rear?m.selected:m.cog,0,0,z);
    gear.userData.part=teeth===config.rear?'sprocket':'cassette';
    cogs.push(gear);
  }
  cylinder(cassette,0,0,.069,.015,.005,m.iron);
  torus(cassette,0,0,.072,.012,.0012,m.champagne,42);
  const derailleur=part(group,'derailleur');
  const pulleys=[];
  for(const a of path.stations.slice(2)) {
    const p=mesh(derailleur,sprocketGeometry(11,'pulley'),m.iron,a.x,a.y,a.z);
    cylinder(p,0,0,0,.006,.010,m.titanium);
    pulleys.push(p);
  }
  const [, , lower, upper]=path.stations;
  const cageZ=upper.z+.008;
  for(const offset of [.008,-.008]) {
    const z=upper.z+offset;
    rod(derailleur,[lower.x,lower.y,z],[upper.x,upper.y,z],.004,m.titanium,.005,12);
    for(const a of [lower,upper]) cylinder(derailleur,a.x,a.y,z,.008,.004,m.iron);
  }
  const hinge=[-.252,-.039,.081];
  const base=[-.224,-.019,.078];
  rod(derailleur,[-.22,0,.076],base,.007,m.titanium);
  for(const off of [-.006,.006]) rod(derailleur,[base[0]+off,base[1],base[2]],[hinge[0]+off,hinge[1],hinge[2]],.004,m.iron);
  cylinder(derailleur,...hinge,.009,.011,m.brass);
  rod(derailleur,hinge,[upper.x,upper.y,cageZ],.006,m.titanium);
  const chain=buildChain(group,path,m), marks=geometryMarks(group,path);
  const anchors={
    pedal:v(),crank:v(),bracket:v(front.x,front.y,.038),chainring:v(),chain:v(),sprocket:v(),
    cassette:v(),hub:v(),wheel:v(),freewheel:v(),derailleur:v()
  };
  const chainMid=path.segments[1];
  const ghost=[m.enamel,m.rubber,m.sidewall,m.rim,m.saddle,m.stand,m.spoke];
  let previousShape=NaN,previousTravel=NaN;
  function update({input=0,output=0,travel=0,exploded=0,geometry=0}={}) {
    const ex=exploded;
    crank.rotation.z=clock(input);
    right.body.rotation.z=-(crank.rotation.z+right.sideG.rotation.z);
    left.body.rotation.z=-(crank.rotation.z+left.sideG.rotation.z);
    // The angular datum of each tooth valley is chosen from the chain's
    // distance coordinate. Changes of crank and wheel angle are exact.
    ring.rotation.z=frontStation.phase+clock(travel/frontStation.meanRadius);
    wheel.group.rotation.z=wheel.hub.rotation.z=wheel.freewheel.rotation.z=clock(output);
    cassette.rotation.z=rearStation.phase+clock(travel/rearStation.meanRadius);
    pulleys.forEach((p,i)=>{const a=path.stations[i+2];p.rotation.z=a.phase+a.sense*clock(travel/a.meanRadius);});
    wheel.group.position.z=-.125*ex;
    wheel.hub.position.z=-.066*ex;
    wheel.freewheel.position.z=-.018*ex;
    for(let i=0;i<cogs.length;i++) cogs[i].position.z=rearZ(CASSETTE[i])+(.033+i*.007)*ex;
    drive.position.z=front.z+.092*ex;
    right.sideG.position.z=.082+.151*ex; left.sideG.position.z=-.082-.082*ex;
    chain.group.position.z=.127*ex;derailleur.position.z=.045*ex;
    if(travel!==previousTravel) { chain.move(travel); previousTravel=travel; }
    marks.group.visible=geometry>.002&&ex<.01;marks.mat.opacity=geometry;
    if(geometry!==previousShape) {
      for(const mat of ghost) {
        const transparent=geometry>.002;
        if(mat.transparent!==transparent) {mat.transparent=transparent;mat.depthWrite=!transparent;mat.needsUpdate=true;}
        mat.opacity=1-.72*geometry;
      }
      previousShape=geometry;
    }
    const a=crank.rotation.z+right.sideG.rotation.z;
    anchors.pedal.set(front.x+CRANK*Math.cos(a),front.y+CRANK*Math.sin(a),right.sideG.position.z+.048);
    anchors.crank.set(front.x+.086*Math.cos(a),front.y+.086*Math.sin(a),right.sideG.position.z+.007);
    anchors.chainring.set(front.x,front.y+frontStation.radius,drive.position.z);
    anchors.chain.set((chainMid.x0+chainMid.x1)/2,(chainMid.y0+chainMid.y1)/2,(chainMid.z0+chainMid.z1)/2+chain.group.position.z);
    anchors.sprocket.set(rear.x,rearStation.radius,cogs[CASSETTE.indexOf(config.rear)].position.z);
    anchors.cassette.set(rear.x+.021,-.016,cogs[CASSETTE.length-1].position.z);
    anchors.hub.set(rear.x,rear.y,wheel.hub.position.z+.026);
    anchors.wheel.set(rear.x-.272,.162,wheel.group.position.z);
    anchors.freewheel.set(rear.x+.008,rear.y+.004,.061+wheel.freewheel.position.z);
    anchors.derailleur.set((lower.x+upper.x)/2,(lower.y+upper.y)/2,cageZ+derailleur.position.z);
  }
  for(const parent of [frame,stand,bb,drive,crank,cassette]) parent.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  // Only broad silhouettes need to shadow the work surface. Small moving
  // pins, links, spokes, and pulley screws stay out of the shadow pass.
  wheel.group.children[0].castShadow=true;wheel.group.children[1].castShadow=true;
  for(const fixed of [frame,stand,bb,ring,wheel.group,wheel.hub,wheel.freewheel,right.sideG,left.sideG,right.body,left.body]) batchFixedDetails(fixed);
  for(const fixed of [frame,stand,bb])fixed.traverse(o=>{if(o.isMesh)o.userData.fixed=true;});
  update(config);
  return {group,anchors,update,path};
}
