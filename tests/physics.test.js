import test from 'node:test';
import assert from 'node:assert/strict';
import {TAU,defaults,trainFactor,bicycle,transmission,climb,advance,fresh,halt,tick,comparison} from '../src/physics.js';
const near=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,`${a} ≠ ${b}`);
for(const [a,b,speed,tq] of [[20,20,-60,4],[20,40,-30,8],[40,20,-120,2]]) test(`external pair ${a}/${b}`,()=>{
 const x=transmission(trainFactor({a,b,layout:'pair'}),60,4,1);
 near(x.outputRPM,speed);near(x.outputTorque,tq);near(x.inputPower,25.1327412287);near(x.outputPower,x.inputPower);
});
test('idler cancels independently of its size',()=>{for(const b of [20,40,72]) near(trainFactor({a:20,b,d:60,layout:'idler'}),1/3)});
test('compound shared shaft 20:40 then 20:60',()=>near(trainFactor({...defaults,layout:'compound'}),1/6));
test('high and low bicycles with fixed circumference',()=>{
 for(const [rear,rpm,speed,torque] of [[16,180,22.68,12],[32,90,11.34,24]]){
 const x=bicycle(32,rear,90,24);near(x.outputRPM,rpm);near(x.speed,speed);near(x.outputTorque,torque);near(x.chainSpeed,.6096);}
});
test('efficiency changes output torque and power only',()=>{const x=bicycle(32,16,90,24,.9);near(x.outputTorque,10.8);near(x.outputRPM,180);near(x.outputPower,203.57520395,1e-7);near(x.loss+x.outputPower,x.inputPower)});
test('reverse motion / static torque at zero RPM',()=>{const s=fresh('gear');advance(s,-Math.PI,1);near(s.output,Math.PI/2);near(s.liveRPM,-30);const x=transmission(-.5,0,4,1);near(x.outputTorque,8);near(x.inputPower,0)});
test('nonfinite arguments, invalid lengths, teeth and efficiencies rejected',()=>{
 for(const args of [[32,0,90,24],[32.1,16,90,24],[32,16,NaN,24],[32,16,90,24,1.1],[32,16,90,24,0],[32,16,90,24,1,0],[32,16,90,Infinity]]) assert.throws(()=>bicycle(...args),RangeError);
});
test('fixed distance work and dissipation accumulate across efficiency changes',()=>{const s=fresh('bike');advance(s,TAU,1);near(s.workIn,150.796447372);near(s.workOut,s.workIn);s.efficiency=.9;advance(s,TAU,1);near(s.workIn-s.workOut,15.079644737);near(s.travel,.8128)});
test('cadence, elapsed time and chain travel independent of refresh',()=>{for(const hz of [30,60,120,144]){const s=fresh('bike');s.running=true;for(let j=0;j<hz*100;j++)tick(s,1/hz);near(s.input/TAU,150);near(s.output/TAU,300);near(s.time,100);near(s.travel,60.96)}});
test('slow playback, pause/resume and exact single turn',()=>{const s=fresh('gear');s.running=true;tick(s,1,.25);halt(s);tick(s,100);near(s.input,Math.PI/2);s.running=true;s.remaining=TAU;tick(s,2);near(s.output,-1.25*Math.PI);assert.equal(s.running,false);near(s.time,1.25)});
test('climbing at same speed preserves useful power; half ratio halves torque',()=>{const high=climb(defaults),low=climb({...defaults,rear:32});near(high.power,low.power);near(low.torque,high.torque/2);near(low.rpm,2*high.rpm);near(climb({...defaults,grade:0}).power,0);assert.ok(climb({...defaults,rolling:true}).power>high.power)});
test('comparison constrains only determined quantities',()=>{near(comparison('speed',32,16,22.68,1).rpm,90);near(comparison('wheelTorque',32,16,12,1).torque,24);assert.equal(comparison('torque',32,16,24,1).rpm,undefined)});
test('supplying complementary control determines paired power',()=>{const high=comparison('cadence',32,16,90,.9,24),low=comparison('wheelTorque',32,32,24,1,90);near(high.speed,22.68);near(high.wheelTorque,10.8);near(high.inputPower,226.19467106,1e-7);near(high.outputPower,203.57520395,1e-7);near(low.speed,11.34);near(low.torque,24);});
