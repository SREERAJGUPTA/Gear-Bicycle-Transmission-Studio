import test from 'node:test';import assert from 'node:assert/strict';
import {makeChainPath,pitchRadius} from '../src/chain.js';
import {FRONTS,REARS} from '../src/physics.js';
test('indexed sprockets match regular polygon pitch chords',()=>{for(const n of [...FRONTS,...REARS])assert.ok(Math.abs(2*pitchRadius(n)*Math.sin(Math.PI/n)-.0127)<1e-14);});
test('all 24 indexed combinations close with identical 120-link length and seat in active plane',()=>{
 for(const f of FRONTS)for(const r of REARS){const path=makeChainPath(f,r),a=path.sample(0),b=path.sample(1.524);assert.equal(path.linkCount,120);assert.ok(Math.abs(path.length-1.524)<1e-12);
 assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<1e-12);assert.equal(path.stations[0].teeth,r);assert.equal(path.stations[1].teeth,f);
 for(let i=0;i<512;i++){const v=path.sample(i/512*1.524),w=path.sample(i/512*1.524+.0127);assert.ok(Math.abs(Math.hypot(v.x-w.x,v.y-w.y,v.z-w.z)-.0127)<.000041);}}
});
test('unsupported cassette station rejected',()=>assert.throws(()=>makeChainPath(32,17),RangeError));
