// All dimensions are metres. Positive input displacement is clockwise from +Z.
// The root below the involute is a short radial clearance flank, not a generated hob fillet.
import * as THREE from 'three';
import {trainFactor} from './physics.js';

export const MODULE = 0.0075;
export const PRESSURE_ANGLE = Math.PI / 9;
const TAU = 2 * Math.PI;
const pitch = n => MODULE * n / 2;
const vector = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const at = (r, angle) => [r * Math.cos(angle), r * Math.sin(angle)];
const involute = angle => Math.tan(angle) - angle;
const phaseAfter = (phase, first, next) => Math.PI - (Math.PI + first * phase) / next;

function toothCount(n) {
  if (!Number.isInteger(n) || n < 18 || n > 96) throw new RangeError('Use an integer gear with 18 to 96 teeth.');
  return n;
}

export function gearLayout(config) {
  const {layout = 'pair', a = 20, b = 40, c = 20, d = 60} = config;
  if (!['pair', 'idler', 'compound'].includes(layout)) throw new RangeError('Unknown train arrangement.');
  const A = toothCount(a), B = toothCount(b);
  const gears = [
    {id:'A', n:A, x:0, z:0, rate:1, phase:0},
    {id:'B', n:B, x:pitch(A+B), z:0, rate:trainFactor({layout:'pair',a:A,b:B}), phase:phaseAfter(0, A, B)}
  ];
  if (layout === 'idler') {
    const D = toothCount(d);
    gears.push({id:'D', n:D, x:gears[1].x + pitch(B+D), z:0, rate:trainFactor(config),
      phase:phaseAfter(gears[1].phase, B, D)});
  }
  if (layout === 'compound') {
    const C = toothCount(c), D = toothCount(d);
    const z = 0.068;
    gears.push({id:'C', n:C, x:gears[1].x, z, rate:trainFactor({layout:'pair',a:A,b:B}), phase:0},
      {id:'D', n:D, x:gears[1].x + pitch(C+D), z, rate:trainFactor(config), phase:phaseAfter(0,C,D)});
  }
  const left = Math.min(...gears.map(g => g.x - pitch(g.n) - MODULE));
  const right = Math.max(...gears.map(g => g.x + pitch(g.n) + MODULE));
  for (const gear of gears) gear.x -= (left + right) / 2;
  return {gears, width:right-left, maxRadius:Math.max(...gears.map(g => pitch(g.n) + MODULE))};
}

// A tooth is symmetric about its local +X radius. Angular spacing is exactly 2π/N.
// Samples have true involute thickness from the base circle through the addendum.
export function toothProfile(n) {
  toothCount(n);
  const r = pitch(n), base = r * Math.cos(PRESSURE_ANGLE), root = r - 1.25*MODULE;
  const tip = r + MODULE, low = Math.max(root, base), halfPitch = Math.PI/n;
  const half = radius => halfPitch/2 + involute(PRESSURE_ANGLE) -
    involute(Math.acos(Math.min(1, base/radius)));
  const points = [at(root,-halfPitch), at(root,-half(low))];
  for (let i=0; i<=6; i++) {
    const radius = low + (tip-low)*i/6;
    points.push(at(radius,-half(radius)));
  }
  points.push(at(tip,0));
  for (let i=6; i>=0; i--) {
    const radius = low + (tip-low)*i/6;
    points.push(at(radius,half(radius)));
  }
  points.push(at(root,half(low)));
  return points;
}

function blankGeometry(n, depth, single = false) {
  const outline = new THREE.Shape(), profile = toothProfile(n);
  for (let k=0; k<(single ? 1 : n); k++) {
    const cos = Math.cos(TAU*k/n), sin = Math.sin(TAU*k/n);
    profile.forEach(([x,y], index) => {
      const X=x*cos-y*sin, Y=x*sin+y*cos;
      if (k === 0 && index === 0) outline.moveTo(X,Y);
      else outline.lineTo(X,Y);
    });
  }
  outline.closePath();
  if (!single) {
    const r = pitch(n);
    const bore = new THREE.Path();
    bore.absarc(0,0,r*.105,0,TAU,true);
    outline.holes.push(bore);
    // Radiused sector windows leave a stiff web and a continuous rim under the teeth.
    const spokes = n < 30 ? 4 : n < 60 ? 5 : 6;
    const inner = r*.33, outer = r - 2.35*MODULE, window = .63*Math.PI/spokes;
    for (let i=0; i<spokes; i++) {
      const angle = TAU*(i+.5)/spokes, start=angle-window, end=angle+window;
      const hole = new THREE.Path();
      hole.absarc(0,0,outer,start,end,false);
      hole.lineTo(...at(inner,end));
      hole.absarc(0,0,inner,end,start,true);
      hole.closePath();
      outline.holes.push(hole);
    }
  }
  const geo = new THREE.ExtrudeGeometry(outline,{depth,bevelEnabled:false,curveSegments:24});
  return geo.translate(0,0,-depth/2);
}

function standard(color, metalness, roughness) {
  return new THREE.MeshStandardMaterial({color,metalness,roughness});
}
function mesh(group,geo,mat,x,y,z,part) {
  const item = new THREE.Mesh(geo,mat);
  item.position.set(x,y,z);
  item.castShadow=true;
  item.receiveShadow=true;
  if (part) item.userData.part=part;
  group.add(item);
  return item;
}
function disc(group, radius, depth, x,y,z, material, part, sides=48) {
  const geo = new THREE.CylinderGeometry(radius,radius,depth,sides);
  geo.rotateX(Math.PI/2);
  return mesh(group,geo,material,x,y,z,part);
}
function ringLine(group, radius, x,y,z, material, dashed = false) {
  const points=Array.from({length:129},(_,i) => vector(...at(radius,TAU*i/128),0));
  const ring=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),material);
  if (dashed) ring.computeLineDistances();
  ring.position.set(x,y,z);
  group.add(ring);
  return ring;
}
function line(group, points, material) {
  const obj = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material);
  group.add(obj);
  return obj;
}
function block(group,w,h,d,x,y,z,mat) {
  return mesh(group,new THREE.BoxGeometry(w,h,d),mat,x,y,z);
}
function arrowStrip(radius,sign) {
  const end = sign>0 ? -.2 : Math.PI+.2;
  const start=end+sign*1.75, shaft = Math.max(.0014,radius*.025);
  const shape = new THREE.Shape();
  shape.absarc(0,0,radius+shaft,start,end-sign*.01,sign>0);
  const angle=end-sign*.01, tip=end-sign*.21;
  shape.lineTo(...at(radius+shaft*3,angle));
  shape.lineTo(...at(radius,tip));
  shape.lineTo(...at(radius-shaft*3,angle));
  shape.lineTo(...at(radius-shaft,angle));
  shape.absarc(0,0,radius-shaft,angle,start,sign<0);
  shape.closePath();
  return new THREE.ShapeGeometry(shape,20);
}
function axialArrow(group, x, y, z, length, dir, mat) {
  const shaft=.0022;
  const shape=new THREE.Shape();
  const points=[[-shaft,0],[shaft,0],[shaft,length*.71],[shaft*3,length*.71],
    [0,length],[-shaft*3,length*.71],[-shaft,length*.71]];
  points.forEach(([px,py],i)=>i?shape.lineTo(px,py*dir):shape.moveTo(px,py*dir));
  shape.closePath();
  return mesh(group,new THREE.ShapeGeometry(shape),mat,x,y,z);
}

export function buildGears(config) {
  const layout=gearLayout(config), {gears,maxRadius,width}=layout;
  const group=new THREE.Group();
  group.name='Precision gear instrument';
  const mats={
    iron:standard(0x40574f,.47,.38), rubber:standard(0x292e30,.15,.74),
    steel:standard(0x727d83,.72,.31), bright:standard(0xbcc5c4,.69,.26),
    brass:standard(0xb88945,.65,.33), lightBrass:standard(0xe7c77b,.64,.29),
    oak:standard(0x9c7252,.05,.60), darkWood:standard(0x674a37,.10,.51),
    mark:new THREE.MeshBasicMaterial({color:0x982d53,side:THREE.DoubleSide}),
    pink:new THREE.MeshBasicMaterial({color:0xe282a1,side:THREE.DoubleSide}),
    gold:new THREE.MeshBasicMaterial({color:0xd9ab48,side:THREE.DoubleSide})
  };
  const dimmer=[];
  function faceMaterial(template) {
    const material=template.clone(); material.transparent=true; dimmer.push(material); return material;
  }
  const construction = new THREE.Group(); group.add(construction);
  const constructionMats=[], actionLines=[];
  function lineMaterial(color,dash=false) {
    const options={color,transparent:true,opacity:1,depthTest:false};
    const material=dash ? new THREE.LineDashedMaterial({...options,dashSize:.006,gapSize:.003}) : new THREE.LineBasicMaterial(options);
    constructionMats.push(material); return material;
  }
  const pitchMat=lineMaterial(0xb33f6b,true), dimensionMat=lineMaterial(0x2c6d6b), actionMat=lineMaterial(0xb67c1a,true);
  const floor=-maxRadius-.046, baseWidth=Math.max(.50,width+.112);
  const bed=new THREE.Group(); group.add(bed);
  block(bed,baseWidth,.032,.245,0,floor,-.032,mats.oak);
  block(bed,baseWidth*.988,.008,.234,0,floor-.020,-.032,mats.darkWood);
  block(bed,baseWidth*.945,.005,.188,0,floor+.018,-.030,mats.brass);
  block(bed,baseWidth*.938,.006,.18,0,floor+.023,-.030,mats.iron);
  for (const side of [-1,1]) {
    for (const end of [-1,1]) {
      block(bed,.039,.010,.044,side*(baseWidth/2-.042),floor-.028,-.03+end*.077,mats.rubber);
      const head = disc(bed,.006,.003,side*(baseWidth/2-.028),floor+.028,-.03+end*.069,mats.bright,'shaft',6);
      head.rotation.x=Math.PI/2;
    }
  }
  // Paired rails let the bearing pedestals be physically repositioned for each module-compatible pair.
  for (const z of [-.108,-.051]) block(bed,baseWidth*.87,.011,.012,0,floor+.030,z,mats.bright);
  const shafts = gears.filter((g,i) => !i || gears[i-1].x!==g.x);
  for (const shaft of shafts) {
    const zRear=-.088;
    const y0=floor+.033;
    const pedestal=new THREE.Shape();
    pedestal.moveTo(-.042,y0); pedestal.lineTo(.042,y0); pedestal.lineTo(.025,-.014);
    pedestal.absarc(0,0,.028,-.48,Math.PI+.48,false); pedestal.closePath();
    const support=mesh(bed,new THREE.ExtrudeGeometry(pedestal,{depth:.036,bevelEnabled:true,
      bevelSegments:2,bevelSize:.002,bevelThickness:.002}),mats.iron,shaft.x,0,zRear-.017,'shaft');
    support.name='Bearing pedestal';
    block(bed,.10,.012,.089,shaft.x,y0,-.079,mats.iron);
    for (const z of [zRear-.019,zRear+.020]) disc(bed,.024,.007,shaft.x,0,z,mats.brass,'shaft');
    const axleEnd=gears.filter(g=>g.x===shaft.x).reduce((m,g)=>Math.max(m,g.z),0)+.054;
    disc(bed,.009,axleEnd-zRear+.042,shaft.x,0,(axleEnd+zRear-.042)/2,mats.bright,'shaft');
  }
  const rigs=[], directionGroup=new THREE.Group(), forces=new THREE.Group();
  group.add(directionGroup,forces);
  const meshes=config.layout==='compound' ? [[0,1],[2,3]] : gears.length===3 ? [[0,1],[1,2]] : [[0,1]];
  for(const [leftIndex,rightIndex] of meshes) {
    const left=gears[leftIndex], right=gears[rightIndex], x=left.x+pitch(left.n), y=-maxRadius-.012;
    line(construction,[vector(left.x,0,left.z+.030),vector(left.x,y,left.z+.030),
      vector(right.x,y,right.z+.030),vector(right.x,0,right.z+.030)],dimensionMat);
    const half=Math.min(pitch(left.n),pitch(right.n))*.45;
    const vx=Math.sin(PRESSURE_ANGLE)*half, vy=Math.cos(PRESSURE_ANGLE)*half;
    const normal=line(construction,[vector(x-vx,vy*Math.sign(left.rate),left.z+.037),
      vector(x+vx,-vy*Math.sign(left.rate),left.z+.037)],actionMat);
    actionLines.push(normal);
    const length=Math.min(pitch(left.n),pitch(right.n))*.57;
    for (const sign of [-1,1]) {
      // At +X the driving surface moves downward for clockwise input. Contact reaction on driver is upward.
      const pair=new THREE.Group(); pair.userData.sign=sign;
      const leftDirection=Math.sign(left.rate)*sign;
      axialArrow(pair,x-.004,0,left.z+.038,length,leftDirection,mats.pink);
      axialArrow(pair,x+.004,0,left.z+.038,length,-leftDirection,mats.gold);
      forces.add(pair);
    }
  }
  for (let i=0;i<gears.length;i++) {
    const gear=gears[i], r=pitch(gear.n), depth=.019, isDriver=i===0, out=i===gears.length-1;
    const part=isDriver?'driver':out?'driven':'shaft';
    const carrier=new THREE.Group(); carrier.position.set(gear.x,0,gear.z); carrier.userData.part=part; group.add(carrier);
    const wheel=new THREE.Group(); carrier.add(wheel);
    const face=faceMaterial(isDriver || gear.id==='C' ? mats.brass : mats.bright);
    const edge=faceMaterial(isDriver || gear.id==='C' ? mats.lightBrass : mats.steel);
    const toothed=mesh(wheel,blankGeometry(gear.n,depth),[face,edge],0,0,0,part);
    toothed.name=gear.id+' / '+gear.n+' teeth';
    // Machining witness rings and a dark turned boss make angular displacement legible.
    const rimMat=new THREE.LineBasicMaterial({color:isDriver?0x8c672f:0x667275,transparent:true,opacity:.82});
    for(const rr of [r-1.48*MODULE,r-1.72*MODULE]) ringLine(wheel,rr,0,0,depth/2+.0001,rimMat);
    disc(wheel,r*.249,.025,0,0,.003,mats.steel,part);
    disc(wheel,r*.191,.033,0,0,.005,mats.brass,part);
    disc(wheel,r*.117,.042,0,0,.006,mats.iron,'shaft',6);
    for(let j=0;j<4;j++) {
      const [x,y]=at(r*.235,TAU*(j+.5)/4);
      disc(wheel,Math.min(.0036,r*.036),.003,x,y,.0171,mats.bright,part,6);
    }
    const mark=disc(wheel,Math.max(.0028,r*.026),.001,...at(r-2.06*MODULE,0),depth/2+.001,mats.mark,part);
    mark.name='Revolution witness mark';
    const highlight=mesh(wheel,blankGeometry(gear.n,.001,true),isDriver?mats.gold:mats.pink,0,0,.011,'teeth');
    const trace=new THREE.Group(); group.add(trace);
    trace.position.set(gear.x,0,gear.z);
    ringLine(trace,r,0,0,.035,pitchMat,true);
    line(trace,[vector(-r*.14,0,.035),vector(r,.0,.035)],dimensionMat);
    line(trace,[vector(0,-r*.14,.035),vector(0,r*.14,.035)],dimensionMat);
    const plus=[], minus=[];
    for (const sign of [1,-1]) {
      const arr=mesh(directionGroup,arrowStrip(r*.72,sign*Math.sign(gear.rate)),isDriver?mats.gold:mats.pink,gear.x,0,gear.z+.039);
      (sign>0?plus:minus).push(arr);
    }
    if(isDriver) {
      const lever=.56*r, z=.035;
      const arm=block(wheel,lever,.010,.010,lever/2,0,z,mats.steel); arm.userData.part='driver';
      disc(wheel,.013,.013,0,0,z,mats.brass,'driver',12);
      disc(wheel,.007,.027,lever,0,z+.016,mats.bright,'driver');
      disc(wheel,.010,.033,lever,0,z+.040,mats.darkWood,'driver');
      disc(wheel,.0065,.002,lever,0,z+.057,mats.brass,'driver');
    }
    rigs.push({gear,wheel,carrier,highlight,trace,plus,minus});
  }
  const first=gears[0], last=gears.at(-1), next=gears[1];
  const anchors={
    driver:vector(first.x,0,first.z+.028), driven:vector(last.x,0,last.z+.028),
    shaft:vector(next.x,0,next.z+.035), centre:vector(first.x,0,.039),
    teeth:vector(first.x,pitch(first.n)+MODULE,.011), pitch:vector(last.x,pitch(last.n),last.z+.035),
    contact:vector(first.x+pitch(first.n),0,.025)
  };
  group.userData.gears=gears; group.userData.inputCentre=anchors.driver;
  const bounds={width:baseWidth,height:maxRadius+.035-floor+.03,minY:floor-.033,
    maxY:maxRadius+.012,minX:-baseWidth/2,maxX:baseWidth/2,
    centre:vector(0,(maxRadius+floor)/2,0),inputCentre:anchors.driver};
  function update(pose={}) {
    const angle=pose.input || 0, blend=THREE.MathUtils.clamp(pose.geometry || 0,0,1);
    const sign=pose.direction < 0 ? -1 : 1, exploded=pose.exploded || 0;
    construction.visible=blend>.002;
    for (const mat of constructionMats) mat.opacity=blend;
    for (const normal of actionLines) normal.scale.y=sign;
    for (const mat of dimmer) {mat.opacity=1-.78*blend; mat.depthWrite=blend<.01;}
    directionGroup.visible=!!pose.arrows;
    forces.visible=!!pose.force;
    for (const arrows of forces.children) arrows.visible=arrows.userData.sign===sign;
    for (const [index,rig] of rigs.entries()) {
      const {gear,wheel,carrier,highlight,trace}=rig;
      wheel.rotation.z=gear.phase - (angle*gear.rate)%TAU;
      carrier.position.z=gear.z+exploded*(.025 + .035*(index+1));
      trace.position.z=carrier.position.z; trace.visible=construction.visible;
      highlight.visible=!!pose.teeth;
      if(highlight.visible) {
        const bearing=index===0 || gear.id==='C' ? 0 : Math.PI;
        highlight.rotation.z=Math.round((bearing-wheel.rotation.z)*gear.n/TAU)*TAU/gear.n;
      }
      for (const arrow of rig.plus) arrow.visible=sign>0;
      for (const arrow of rig.minus) arrow.visible=sign<0;
    }
  }
  bed.traverse(o=>{if(o.isMesh)o.userData.fixed=true;});
  update();
  return {group,anchors,bounds,update};
}
