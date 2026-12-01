/** Distances in metres; +Z is the drive side. Four tangent runs and four
 * circular wraps model a taut roller chain. Polygonal speed ripple is omitted.
 * Arc travel uses N pitches per revolution, so roller phase cannot precess. */
import { PITCH, FRONTS, REARS } from './physics.js';
export { PITCH };
export const LINKS = 120;
export const CASSETTE = [...REARS].reverse();
export const frontZ = .060;
export const rearZ = teeth => .041 + CASSETTE.indexOf(teeth) * .005;
const TAU = Math.PI * 2;
const mod = (x, period) => ((x % period) + period) % period;
export function pitchRadius(teeth) {
  if (!Number.isInteger(teeth) || teeth < 3) throw new RangeError('An integer sprocket tooth count of at least three is required.');
  return PITCH / (2 * Math.sin(Math.PI / teeth));
}

function route(front, rear, cageAngle) {
  const rz = rearZ(rear), gy = -.04 - pitchRadius(rear);
  const stations = [
    {key:'sprocket', x:-.22, y:0, z:rz, teeth:rear, sense:1},
    {key:'chainring', x:.22, y:-.055, z:frontZ, teeth:front, sense:1},
    {key:'tension', x:-.24 + .14 * Math.cos(cageAngle), y:gy - .14 * Math.sin(cageAngle), z:rz, teeth:11, sense:1},
    {key:'guide', x:-.24, y:gy, z:rz, teeth:11, sense:-1}
  ];
  for (const station of stations) {
    station.radius = pitchRadius(station.teeth);
    station.meanRadius = station.teeth * PITCH / TAU;
  }
  const tangents = stations.map((a, i) => {
    const b = stations[(i + 1) % 4], dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.atan2(dy, dx) - Math.asin((a.sense * a.radius - b.sense * b.radius) / Math.hypot(dx, dy));
    const nx = -Math.sin(t), ny = Math.cos(t);
    const x0 = a.x + a.sense * a.radius * nx, y0 = a.y + a.sense * a.radius * ny;
    const x1 = b.x + b.sense * b.radius * nx, y1 = b.y + b.sense * b.radius * ny;
    return {kind:'line', x0,y0,z0:a.z,x1,y1,z1:b.z, t, length:Math.hypot(x1-x0,y1-y0,b.z-a.z)};
  });
  const segments = [];
  let length = 0;
  for (let i = 0; i < stations.length; i++) {
    const a = stations[i], incoming = tangents[(i+3)%4], outgoing = tangents[i];
    const phi = incoming.t + a.sense * Math.PI/2;
    const angle = mod(-a.sense * (outgoing.t - incoming.t), TAU);
    const arc = {kind:'arc', station:a, phi, start:length, length:angle*a.meanRadius};
    a.phase = phi + a.sense * length / a.meanRadius;
    segments.push(arc);
    length += arc.length;
    outgoing.start = length;
    length += outgoing.length;
    segments.push(outgoing);
  }
  return {length,segments,stations};
}

export function makeChainPath(front, rear) {
  if (!FRONTS.includes(front) || !CASSETTE.includes(rear)) throw new RangeError('Choose one of the indexed bicycle combinations.');
  // Rotate a rigid 140 mm derailleur cage until the same 120-link chain fits.
  let lo = 50 * Math.PI / 180, hi = 155 * Math.PI / 180;
  const target = LINKS * PITCH;
  if (route(front,rear,lo).length > target || route(front,rear,hi).length < target) throw new RangeError('Chain length exceeds the cage capacity.');
  for (let j=0; j<48; j++) {
    const mid = (lo+hi)/2;
    if (route(front,rear,mid).length < target) lo=mid;
    else hi=mid;
  }
  const path = route(front,rear,(lo+hi)/2);
  path.linkCount = LINKS;
  path.sample = (distance, out = {}) => {
    const s = mod(distance,path.length);
    let i=0;
    while (i+1<path.segments.length && s>=path.segments[i+1].start) i++;
    const seg = path.segments[i], d = s-seg.start;
    if (seg.kind==='line') {
      const t=d/seg.length;
      out.x=seg.x0+(seg.x1-seg.x0)*t;
      out.y=seg.y0+(seg.y1-seg.y0)*t;
      out.z=seg.z0+(seg.z1-seg.z0)*t;
    } else {
      const a=seg.station, phi=seg.phi-a.sense*d/a.meanRadius;
      out.x=a.x+a.radius*Math.cos(phi);
      out.y=a.y+a.radius*Math.sin(phi);
      out.z=a.z;
    }
    return out;
  };
  return path;
}
