// SI units internally. Angles accumulate without wrapping. Clockwise, viewed
// from the drive side, is positive. Display signed speed only when requested.
export const TAU = 2 * Math.PI;
export const CIRC = 2.10, RADIUS = CIRC / TAU, CRANK = .17, PITCH = .0127;
export const FRONTS = [28,32,40,48], REARS = [12,16,20,24,28,32], GEARS = [20,24,30,32,40,48,60,72];
export const defaults = {front:32,rear:16,a:20,b:40,c:20,d:60,layout:'pair',
  rpm:90, torque:24, efficiency:1, direction:1,grade:6,mass:80,speed:12,rolling:false};
function number(value,min,max,label) {
  if (!Number.isFinite(value) || value<min || value>max) throw new RangeError(label);
  return value;
}
function teeth(value) {
  number(value,8,120,'Invalid tooth count');
  if (!Number.isInteger(value)) throw new RangeError('Use a whole tooth count');
  return value;
}
export function transmission(factor,rpm,torque,efficiency) {
  if (!Number.isFinite(factor) || !factor) throw new RangeError('Invalid speed ratio');
  number(rpm,-1e6,1e6,'Invalid input speed');
  number(torque,0,1e6,'Invalid input torque');
  number(efficiency,Number.EPSILON,1,'Efficiency must be greater than zero and at most one');
  const outputTorque=efficiency*torque/Math.abs(factor),inputPower=Math.abs(rpm)*TAU/60*torque;
  return {factor, rpm,outputRPM:rpm*factor, torque,outputTorque, inputPower,
    outputPower:inputPower*efficiency,loss:inputPower*(1-efficiency)};
}
export function trainFactor(s) {
  const a=teeth(s.a), b=teeth(s.b);
  if (s.layout==='pair') return -a/b;
  if (s.layout==='idler') return a/teeth(s.d);
  if (s.layout==='compound') return a/b*teeth(s.c)/teeth(s.d);
  throw new RangeError('Unknown shaft arrangement');
}
export function bicycle(front,rear,rpm,torque,efficiency=1,circ=CIRC) {
  number(circ,Number.EPSILON,10,'Invalid wheel circumference');
  const x=transmission(teeth(front)/teeth(rear),rpm,torque,efficiency);
  return {...x, speed:Math.abs(x.outputRPM)*circ*.06, traction:x.outputTorque/(circ/TAU),
    pedalForce:torque/CRANK,chainSpeed:front*PITCH*rpm/60};
}
export function climb(s) {
  number(s.grade,0,35,'Invalid gradient'); number(s.mass,1,300,'Invalid mass');
  number(s.speed,0,80,'Invalid road speed'); number(s.efficiency,Number.EPSILON,1,'Invalid efficiency');
  const beta=Math.atan(s.grade/100), gravity=s.mass*9.81*Math.sin(beta);
  const rolling=s.rolling?.005*s.mass*9.81*Math.cos(beta):0;
  const required=gravity+rolling, wheelTorque=required*RADIUS, G=teeth(s.front)/teeth(s.rear);
  const rpm=s.speed/(.06*CIRC*G),torque=G*wheelTorque/s.efficiency;
  return {beta,gravity,rolling,required,rpm,torque,pedalForce:torque/CRANK,wheelTorque,power:required*s.speed/3.6};
}
export function study(s,actualRPM) {
  if (s.exhibit==='gear'||s.exhibit==='train') return transmission(trainFactor(s),actualRPM,s.torque,s.efficiency);
  const load=s.exhibit==='hill'?climb(s).torque:s.torque;
  return bicycle(s.front,s.rear,actualRPM,load,s.efficiency);
}
export function fresh(exhibit) {
  return {...defaults,exhibit,...(exhibit==='gear'||exhibit==='train'?{rpm:60,torque:4}:{}),
    ...(exhibit==='train'?{layout:'idler'}:{}), input:0, output:0, travel:0, time:0, workIn:0,workOut:0,
    liveRPM:0,running:false,remaining:0,trace:[],events:[]};
}
export function advance(s,radians,dt) {
  number(dt,0,1e6,'Invalid time interval'); number(radians,-1e12,1e12,'Invalid angle');
  if (!dt) return;
  const x=study(s,radians/TAU*60/dt);
  s.input+=radians; s.output+=radians*x.factor;
  s.time+=dt; s.liveRPM=x.rpm;
  s.workIn+=x.torque*Math.abs(radians); s.workOut+=x.outputTorque*Math.abs(radians*x.factor);
  if(s.exhibit==='bike'||s.exhibit==='hill') s.travel+=radians/TAU*s.front*PITCH;
}
export function halt(s) {s.running=false;s.remaining=0;s.liveRPM=0;}
export function tick(s,dt,rate=1) {
  if(!s.running || !dt) return;
  const rpm=s.exhibit==='hill'?climb(s).rpm:s.rpm*s.direction;
  if(!rpm){halt(s);return;}
  let t=dt*rate,angle=rpm*TAU/60*t;
  if(s.remaining>0) {
    const span=Math.min(s.remaining,Math.abs(angle));
    angle=Math.sign(rpm)*span;t=span/(Math.abs(rpm)*TAU/60);
    s.remaining=Math.max(0,s.remaining-span);
  } else {advance(s,angle,t);return;}
  advance(s,angle,t);
  if(s.remaining<1e-10) halt(s);
}
export function comparison(mode,front,rear,value,eta,companion=null) {
  const g=teeth(front)/teeth(rear);
  number(value,0,1e5,'Invalid comparison constraint');number(eta,Number.EPSILON,1,'Invalid efficiency');
  const moving=mode==='cadence'||mode==='speed';
  if(!moving&&mode!=='torque'&&mode!=='wheelTorque') throw new RangeError('Unknown comparison condition');
  if(companion!==null)number(companion,0,1e5,'Invalid companion condition');
  const rpm=moving?(mode==='cadence'?value:value/(CIRC*.06*g)):companion;
  const torque=moving?companion:(mode==='torque'?value:value*g/eta);
  const result={g};
  if(rpm!==null)Object.assign(result,{rpm,wheelRPM:rpm*g,speed:rpm*g*CIRC*.06});
  if(torque!==null)Object.assign(result,{torque,wheelTorque:torque*eta/g,force:torque/CRANK});
  if(rpm!==null&&torque!==null){const m=bicycle(front,rear,rpm,torque,eta);Object.assign(result,{inputPower:m.inputPower,outputPower:m.outputPower});}
  return result;
}
