import test from 'node:test';
import assert from 'node:assert/strict';
import {MODULE,buildGears,gearLayout,toothProfile} from '../src/gears.js';

const tau = 2*Math.PI;
function near(actual,expected,tolerance=1e-10) {
  assert.ok(Math.abs(actual-expected)<tolerance, `Expected ${actual} near ${expected}`);
}
function phaseResidue(left,right,angle) {
  // How many tooth pitches away from the closest tooth at each contact bearing?
  const leftPhase = left.phase-angle*left.rate;
  const rightPhase = right.phase-angle*right.rate;
  const sum = (-leftPhase*left.n + (Math.PI-rightPhase)*right.n)/tau;
  return Math.abs(sum-Math.round(sum));
}

test('each nominal pitch radius and changing centre distance use a common module',()=>{
  const {gears:[a,b]}=gearLayout({a:20,b:40});
  near(b.x-a.x,.225); near(MODULE*20/2,.075);
  near(gearLayout({a:40,b:60}).gears[1].x-gearLayout({a:40,b:60}).gears[0].x,.375);
});
test('the sampled flank has symmetric involutes, 1m addendum and 1.25m clearance depth',()=>{
  for (const n of [20,24,40,60,72]) {
    const points=toothProfile(n), radii=points.map(([x,y])=>Math.hypot(x,y));
    const r=n*.0075/2;
    near(Math.min(...radii),r-1.25*.0075);
    near(Math.max(...radii),r+.0075);
    const topPoint=points.find(([x,y])=>x>r && Math.abs(y)<1e-14);
    assert.ok(topPoint);
    const tipHalfAngle=Math.atan2(points[8][1],points[8][0])*-1;
    const alphaR=Math.acos(r*Math.cos(Math.PI/9)/(r+.0075));
    near(tipHalfAngle,Math.PI/(2*n)+Math.tan(Math.PI/9)-Math.PI/9-(Math.tan(alphaR)-alphaR));
  }
});
test('a facing tooth aligns with a gap at every mesh through long runs and reversal',()=>{
  for (const layout of ['pair','idler','compound']) {
    const {gears}=gearLayout({layout,a:21,b:39,c:23,d:61});
    const pairs=layout==='compound'?[[0,1],[2,3]]:layout==='idler'?[[0,1],[1,2]]:[[0,1]];
    for(const [left,right] of pairs) {
      for (const angle of [0,Math.PI/7,-Math.PI/13,3.2e5]) near(phaseResidue(gears[left],gears[right],angle),.5,1e-8);
    }
  }
});
test('compound physically separates stages on a correctly keyed shared shaft',()=>{
  const {gears:[a,b,c,d]}=gearLayout({layout:'compound',a:20,b:40,c:20,d:60});
  near(b.x,c.x); near(a.z,b.z); near(c.z,d.z); assert.ok(c.z-b.z>.019);
  near(b.rate,c.rate); near(d.rate,1/6);
});
test('input, driven and highlighted tooth transforms share the same analytic phase',()=>{
  const assembly=buildGears({layout:'pair',a:20,b:40});
  assembly.update({input:tau-.173,geometry:1,direction:-1,arrows:true,teeth:true,force:true});
  const wheel=assembly.group.getObjectByName('B / 40 teeth').parent;
  const angle=wheel.rotation.z,phase=Math.PI-Math.PI/40;
  near(angle,phase + (tau-.173)/2);
  assert.ok(assembly.bounds.width>.40);
  assert.ok(assembly.anchors.contact.x>assembly.anchors.driver.x);
});
test('unsupported tooth counts cannot be used to build apparent gears',()=>{
  for(const n of [0,12,Infinity,NaN,20.5,200]) assert.throws(()=>toothProfile(n),RangeError);
  assert.throws(()=>gearLayout({layout:'compound',a:20,b:32,c:12,d:60}),RangeError);
});

test('tooth flank polygons have no crossing segments across a full engagement cycle',()=>{
  function points(n,phase,dx) {
    const profile=toothProfile(n), polygon=[];
    for(let k=0;k<n;k++) {
      const angle=phase+k*tau/n, cos=Math.cos(angle), sin=Math.sin(angle);
      for(const [x,y] of profile) polygon.push([dx+cos*x-sin*y,sin*x+cos*y]);
    }
    return polygon;
  }
  function edges(poly,keep) {
    return poly.map((p,i)=>[p,poly[(i+1)%poly.length]]).filter(([p,q])=>keep(p,q));
  }
  function orient(a,b,c) { return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]); }
  for(const [a,b] of [[20,20],[20,40],[40,20],[24,72],[60,30]]) {
    const {gears:[driver,driven]}=gearLayout({a,b});
    const r=a*MODULE/2, centres=driven.x-driver.x;
    for(let i=0;i<60;i++) {
      const input=tau*i/(60*a);
      const A=points(a,-input,0), B=points(b,driven.phase-input*driven.rate,centres);
      const left=edges(A,(p,q)=>Math.max(p[0],q[0])>=r-MODULE);
      const right=edges(B,(p,q)=>Math.min(p[0],q[0])<=r+MODULE);
      for(const [p,q] of left) for(const [s,t] of right) {
        assert.ok(orient(p,q,s)*orient(p,q,t)>=-1e-22 || orient(s,t,p)*orient(s,t,q)>=-1e-22,
          `Crossing flanks for ${a}T to ${b}T at ${i}/60 pitch`);
      }
    }
  }
});
