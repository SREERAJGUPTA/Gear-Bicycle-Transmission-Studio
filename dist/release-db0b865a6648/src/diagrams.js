// Responsive teaching illustrations. Positive input angles turn clockwise in SVG's y-down view.
const TAU = 2 * Math.PI;
const DEG = 180 / Math.PI;
const f = value => Number(value.toFixed(3));
const validTeeth = (value, fallback) => Number.isInteger(value) && value >= 8 && value <= 120 ? value : fallback;
const wrap = (angle, period = TAU) => ((angle % period) + period) % period;
let nextGraphicId = 0;

function rootMarkup(viewBox, title, content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="${viewBox}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${title}">${content}</svg>`;
}

function palettes(style) {
  return style === 'rose'
    ? { color: '#8f5862', edge: '#563941', light: '#deb4b0' }
    : { color: '#47766d', edge: '#294b48', light: '#a9c5af' };
}

function defs(uid, style) {
  const p = palettes(style);
  return `<defs>
    <linearGradient id="${uid}-tube" x1="0" y1="0" x2="0.2" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="${p.light}"/><stop offset=".36" stop-color="${p.color}"/><stop offset="1" stop-color="${p.edge}"/></linearGradient>
    <linearGradient id="${uid}-alloy" x2=".2" y2="1"><stop stop-color="#f3e9d1"/><stop offset=".48" stop-color="#b8b8a7"/><stop offset=".68" stop-color="#79837b"/><stop offset="1" stop-color="#d8d9c8"/></linearGradient>
    <linearGradient id="${uid}-brass" x2=".7" y2=".85"><stop stop-color="#f7dfaa"/><stop offset=".44" stop-color="#bb9059"/><stop offset=".72" stop-color="#ddc493"/><stop offset="1" stop-color="#987545"/></linearGradient>
    <radialGradient id="${uid}-paper"><stop stop-color="#faf3df"/><stop offset="1" stop-color="#e5d9bc"/></radialGradient>
  </defs>`;
}

// Bicycle chain, sprockets and wheel share a scale. SVG wheel radius 47 corresponds to C = 2.10 m.
const wheelRadius = 47;
const svgScale = wheelRadius / (2.10 / TAU);
const chainPitch = 0.0127 * svgScale;
const rearHub = { x: 71, y: 95 };
const crank = { x: 135, y: 107 };
const headHub = { x: 228, y: 95 };
const sprocketRadius = teeth => chainPitch / (2 * Math.sin(Math.PI / teeth));

function polar(x, y, r, a) {
  return [f(x + r * Math.cos(a)), f(y + r * Math.sin(a))].join(' ');
}
function wheel(uid, centre, isRear) {
  const {x, y} = centre;
  let spokes = '';
  for (let index = 0; index < 26; index++) {
    const a = index * TAU / 26, b = a + (index % 2 ? 0.63 : -0.63);
    spokes += `M${polar(0, 0, 41.7, a)}L${polar(0, 0, 4.35, b)}`;
  }
  return `<g transform="translate(${x} ${y})">
    <circle r="44.5" fill="none" stroke="#323c38" stroke-width="5"/>
    <circle r="44.8" fill="none" stroke="#b89871" stroke-width="1.5"/>
    <circle r="42" fill="none" stroke="url(#${uid}-alloy)" stroke-width="1.6"/>
    <g data-bike-wheel="${isRear ? 'rear':'front'}"><path d="${spokes}" fill="none" stroke="#8c9589" stroke-width=".62"/>
      <path d="M0 -40.6v3.1" stroke="#755d42" stroke-width="1.8"/>
      <circle cy="42.2" r="1.23" fill="#c19258"/>
    </g><circle r="4.4" fill="url(#${uid}-alloy)" stroke="#45574f" stroke-width=".9"/>
    <circle r="1.65" fill="#384840"/></g>`;
}

function sprocket(uid, centre, teeth, isFront) {
  const r = sprocketRadius(teeth), {x,y}=centre, segments=[];
  for (let i=0;i<teeth;i++) {
    const a=i*TAU/teeth;
    for (const [phase,rad] of [[-.5,r-.49],[-.25,r-.37],[-.12,r+.43],[.12,r+.43],[.25,r-.37]]) {
      segments.push(polar(0,0,rad,a+phase*TAU/teeth));
    }
  }
  const spokePath = Array.from({length:5}, (_,i) => `M0 0L${polar(0,0,r-1.4,TAU*i/5)}`).join('');
  return `<g transform="translate(${x} ${y})"><g data-bike-sprocket="${isFront?'front':'rear'}">
    <path d="M${segments.join('L')}Z M${r-1.75} 0A${r-1.75} ${r-1.75} 0 1 0 ${1.75-r} 0A${r-1.75} ${r-1.75} 0 1 0 ${r-1.75} 0Z" fill="url(#${uid}-brass)" fill-rule="evenodd" stroke="#807358" stroke-width=".46"/>
    <path d="${spokePath}" stroke="#707469" stroke-width="1.6" stroke-linecap="round"/>
    <circle r="2.8" fill="#919787" stroke="#586259" stroke-width=".6"/>
    <circle cy="${f(1.2-r)}" r=".78" fill="#a34f4a"/>
  </g></g>`;
}

// Two external common tangents and two circular contact arcs make a continuous mean pitch line.
function bikeChain(uid, front, rear) {
  const R=sprocketRadius(front), r=sprocketRadius(rear);
  const dx=rearHub.x-crank.x, dy=rearHub.y-crank.y;
  const phi=Math.atan2(dy,dx);
  const delta=Math.acos((R-r)/Math.hypot(dx,dy));
  const top=phi+delta, lower=phi-delta;
  // Clockwise path: upper run goes rear to front, lower run front to rear.
  const path=`M${polar(rearHub.x,rearHub.y,r,top)}L${polar(crank.x,crank.y,R,top)}A${f(R)} ${f(R)} 0 ${R>=r?1:0} 1 ${polar(crank.x,crank.y,R,lower)}L${polar(rearHub.x,rearHub.y,r,lower)}A${f(r)} ${f(r)} 0 ${r>R?1:0} 1 ${polar(rearHub.x,rearHub.y,r,top)}Z`;
  return `<path d="${path}" stroke="#73766a" fill="none" stroke-width="1.75"/>
    <path data-bike-chain="true" data-front="${front}" d="${path}" stroke="#dfdabf" stroke-dasharray="${f(chainPitch*.72)} ${f(chainPitch*.28)}" stroke-linecap="round" fill="none" stroke-width=".74"/>`;
}

function driveMarkup(uid, front, rear) {
  return sprocket(uid, rearHub, rear, false) + sprocket(uid, crank, front, true) + bikeChain(uid, front, rear);
}

function bicycle(uid, style, front, rear, stand = false) {
  const p=palettes(style);
  const tube=`url(#${uid}-tube)`;
  return `<g data-bicycle-art="" data-stand="${stand}" transform="translate(0 0)">
    ${stand ? `<g fill="none" stroke-linejoin="round"><path d="M43 145L71 95l27 50M36 146h70" stroke="#bba985" stroke-width="3.8"/><path d="M43 145L71 95l27 50" stroke="#e2d1b0" stroke-width="1.2"/></g>`:''}
    ${wheel(uid, rearHub, true)}${wheel(uid, headHub, false)}
    <g stroke-linejoin="round" stroke-linecap="round" fill="none">
      <path d="M71 95l41-54 23 66-64-12M112 41l82-7 6 14-65 59" stroke="${p.edge}" stroke-width="5.2"/>
      <path d="M71 95l41-54 23 66-64-12M112 41l82-7 6 14-65 59" stroke="${p.color}" stroke-width="3.9"/>
      <path d="M112 40l82-7M136 105l63-58M70.8 94l41-54" stroke="${p.light}" stroke-width="1"/>
      <path d="M195 31l5 17" stroke="${tube}" stroke-width="6"/>
      <path d="M199.8 47l14.5 35q4.1 9 13.7 13" stroke="${p.edge}" stroke-width="4.5"/>
      <path d="M200 47l14 34q4.9 10 13 13" stroke="${p.color}" stroke-width="2.7"/>
      <path d="M111.5 40l-4-13M194 31l-2.7-9 12.7-4.6" stroke="#68776b" stroke-width="3.4"/>
      <path d="M204 17q6-3 12-1c8 3.2 4.8 12.1-2.5 12.4l-3.2-.5" stroke="#39493f" stroke-width="3.7"/>
      <path d="M212 17.5c7.2 8.2-2.7 21.8-12.9 30.4" stroke="#8d9285" stroke-width=".65"/>
      <path d="M196 36l3 8" stroke="#c6a664" stroke-width="2.8"/>
      <path d="M142 38.5l14-1.1" stroke="#d9c495" stroke-width="1.25"/>
    </g>
    <path d="M96 23.8c4.8-2.1 9 0 13 .8 4 .6 6.8-.2 11.8-1.4 1.2 0 1.5 1.7.1 2.5l-11.8 3.2c-5.7.6-12.8-.8-14.2-2.6-.9-1-.3-1.6 1.1-2.5Z" fill="#53453c"/>
    <circle cx="107.7" cy="28.3" r="1.1" fill="#ba946c"/>
    <g data-bike-drive="" data-id="${uid}" data-front="${front}" data-rear="${rear}">${driveMarkup(uid,front,rear)}</g>
    <g transform="translate(${crank.x} ${crank.y})"><g data-bike-crank="">
      <path d="M-18.6 10.75L0 0l18.6-10.75" stroke="#60695e" fill="none" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M0 0l18.6-10.75" stroke="url(#${uid}-alloy)" fill="none" stroke-width="3.7" stroke-linecap="round"/>
      <circle r="2" fill="#455648" stroke="#c1c8b9" stroke-width=".7"/>
      <g transform="translate(18.6 -10.75)"><g data-bike-pedal=""><path d="M-5.2 0h10.4" stroke="#524e42" stroke-width="2.9" stroke-linecap="round"/><path d="M-2.7 .2h5.8" stroke="#cba468" stroke-width=".85"/></g></g>
      <g transform="translate(-18.6 10.75)"><g data-bike-pedal=""><path d="M-4.3 0h8.6" stroke="#657268" stroke-width="2.4" stroke-linecap="round"/></g></g>
    </g></g>
  </g>`;
}

export function comparisonGraphic(id, front = 32, rear = 16) {
  const uid=`sa-bike-${++nextGraphicId}`;
  const style=String(id).toLowerCase().includes('b') ? 'rose' : 'teal';
  front=validTeeth(front,32); rear=validTeeth(rear,16);
  return rootMarkup('0 0 300 163', `Bicycle with a ${front}-tooth chainring and ${rear}-tooth rear sprocket`,
    defs(uid,style)+`<path d="M8 148.5h284" stroke="#c6baa2" stroke-width=".7"/><ellipse cx="145" cy="146.1" rx="116" ry="2.3" fill="#8a8472" opacity=".12"/>`+bicycle(uid,style,front,rear,true));
}

const mobileCache=new WeakMap();
function getMobile(svg) {
  let group=mobileCache.get(svg);
  if (!group) {
    group={
      wheels:[...svg.querySelectorAll('[data-bike-wheel]')].filter(wheel=>wheel.dataset.bikeWheel==='rear'||wheel.closest('[data-stand]')?.dataset.stand!=='true'),
      pedals:[...svg.querySelectorAll('[data-bike-pedal]')],
      crank:svg.querySelector('[data-bike-crank]'),
      front:svg.querySelector('[data-bike-sprocket="front"]'),
      rear:svg.querySelector('[data-bike-sprocket="rear"]'),
      chain:svg.querySelector('[data-bike-chain]'),
    };
    mobileCache.set(svg,group);
  }
  return group;
}
export function updateComparison(svg,inputRad,outputRad) {
  if (!svg) return;
  const parts=getMobile(svg);
  if (parts.lastInput===inputRad && parts.lastOutput===outputRad) return;
  parts.lastInput=inputRad; parts.lastOutput=outputRad;
  const inputDegrees=f(wrap(inputRad)*DEG), outputDegrees=f(wrap(outputRad)*DEG);
  const input=`rotate(${inputDegrees})`, output=`rotate(${outputDegrees})`;
  for (const wheel of parts.wheels) wheel.setAttribute('transform',output);
  for (const pedal of parts.pedals) pedal.setAttribute('transform',`rotate(${-inputDegrees})`);
  parts.crank?.setAttribute('transform',input);
  parts.front?.setAttribute('transform',input);
  parts.rear?.setAttribute('transform',output);
  if (parts.chain) {
    const travel=inputRad/TAU*Number(parts.chain.dataset.front)*chainPitch;
    parts.chain.setAttribute('stroke-dashoffset',f(-wrap(travel,chainPitch)));
  }
}

function floweringBranch() {
  const tips=[[3,28,15],[18,24,10],[30,19,10],[44,34,9],[52,36,9],[22,49,10],[36,54,7],[58,48,8],[73,40,8],[81,36,8],[92,31,6],[60,20,5],[70,13,6],[92,54,6],[105,53,5],[115,48,4]];
  const colors=['#bd9290','#e0b9ad','#dfbab0','#f2d2c0','#dfa9a1','#efd2c2'];
  const clusters=tips.map(([x,y,size],k)=>{
    const petals=[];
    for(let j=0;j<8;j++){
      const a=j*2.39996+k, r=size*Math.sqrt(j/8);
      petals.push(`<ellipse cx="${f(x+Math.cos(a)*r)}" cy="${f(y+Math.sin(a)*r*.63)}" rx="${f(size*(.38+(j%3)*.07))}" ry="${f(size*(.20+(j%3)*.075))}" fill="${colors[(j+k)%colors.length]}"/>`);
    }
    return petals.join('');
  }).join('');
  return `<g opacity=".9" aria-hidden="true"><g stroke="#806f60" fill="none" stroke-linecap="round"><path d="M-8 72Q17 57 38 45T79 37" stroke-width="3.1"/><path d="M2 68q15-18 24-32l7-14M30 51q15 1 27-1l15-8M47 43l17-20 6-10M68 39q16 0 27-10M48 44q20 8 42 10l22-5" stroke-width="1.4"/><path d="M-3 57l11-23 14-10M6 51q10-11 31-15" stroke-width="2"/></g>${clusters}</g>`;
}

function landscape(uid) {
  // Deterministic linework, so resizing, pausing or reopening does not change the view.
  const birches = [14,28,48,66,86,104,124,138,653,678,695,718,746,762,781,800];
  const conifers=birches.map((x,i)=>{
    const h=14+((i*23)%27),y=210+Math.sin(x*.025)*9;
    return `<g transform="translate(${x} ${f(y)})"><path d="M0 ${-h}l-3.8 ${f(h*.38)} 1.7-1-4 ${f(h*.36)} 2.2-1-4 ${f(h*.3)}h15.8l-4-7 2.2 1-4.4-8 1.8.8Z" fill="#839785"/><path d="M.2 1v-16" stroke="#637b69" stroke-width=".8"/></g>`;
  }).join('');
  return `<defs>
    <linearGradient id="${uid}-sky" x2=".1" y2="1"><stop stop-color="#dce9e5"/><stop offset=".68" stop-color="#f1e7cf"/><stop offset="1" stop-color="#e3d2b2"/></linearGradient>
    <linearGradient id="${uid}-ground" x2=".1" y2="1"><stop stop-color="#d4c3a3"/><stop offset="1" stop-color="#e9dfc8"/></linearGradient>
    <pattern id="${uid}-hatch" width="10" height="9" patternUnits="userSpaceOnUse"><path d="M0 7.5l4-3" stroke="#8b7d61" stroke-width=".6" opacity=".37"/></pattern>
  </defs>
  <rect width="800" height="330" fill="url(#${uid}-sky)"/>
  <circle cx="597" cy="83" r="25" fill="#f9e5b8" opacity=".86"/>
  <g fill="none" stroke-linecap="round"><path d="M52 73q36-6 73-1 21-9 42-5M606 107q22-6 57-3 18-5 36-3M325 53q23-3 46 .4" stroke="#fbf3e0" opacity=".87" stroke-width="3"/></g>
  <path d="M0 142q48-15 100 4 54 4 112-14 33-13 65-14 75-3 121-35 32-19 56-37l13-4 12 4q13 15 37 33 38 27 70 42 74 25 129 24 40-1 85-9v91H0Z" fill="#abbab0"/>
  <path d="M385 91q40-24 69-45l13-4 12 4q15 17 41 36l-20-8-10-2 6 9-18-12-9-2-5 6-5-6-11 7-9 7 4-11-22 10-11 8 6-9Z" fill="#e7e7d9"/>
  <g fill="none" stroke="#8fa49b" stroke-width="1.2" opacity=".8"><path d="M449 74q-21 22-63 39l-34 8M482 73q17 21 41 32l18 9M466 80l-8 11-11 7M501 88l13 11"/></g>
  <path d="M0 148q64-14 130 9 71 19 125 7 48-8 89-20 53-17 108-8t92 16q85 14 134-14t122-19v125H0Z" fill="#9caf9f"/>
  <path d="M0 179q66-12 132 8 84 24 163-6 57-22 116-11 95 23 168 12 66-7 127-26 58-11 94-8v88H0Z" fill="#b6bd9e"/>
  <path d="M0 208q87-25 163 1 51 16 115 12 62-9 122-21 64-11 132 1 78 15 138-6 68-24 130-14v82H0Z" fill="#c3bd97"/>
  ${conifers}
  ${floweringBranch()}
  <g fill="none" stroke-linecap="round" opacity=".55"><path d="M75 161q32 12 64 16m381-19q24 3 58 0M282 156q32-8 47-14m-39 17q19-5 32-10" stroke="#82988b" stroke-width=".85"/><path d="M13 190q41-3 82 10m343-22q36 5 53 7m14 1q11 1 22 1M622 179q34-8 51-14" stroke="#99a68b" stroke-width=".85"/></g>
  <g fill="none" opacity=".68" stroke="#9f9e7d" stroke-width="1"><path d="M0 211q56-8 102-1t72 9M586 212q70-3 143-28M39 202q32 2 57 7"/></g>`;
}

export function hillGraphic() {
  const uid=`sa-hill-${++nextGraphicId}`,style='teal';
  return rootMarkup('0 0 800 330','Steady-speed hill climb with a bicycle and adjustable road grade',
    defs(uid,style)+landscape(uid)+`<g transform="translate(395 245)"><g data-hill-road="">
      <path d="M-600 0H600V230H-600Z" fill="url(#${uid}-ground)"/>
      <path d="M-600 5H600v9H-600Z" fill="url(#${uid}-hatch)"/>
      <path d="M-600 0H600" stroke="#7d806a" stroke-width="2.1"/>
      <path d="M-600 3H600" stroke="#f9edd3" stroke-width="3.2"/>
      <ellipse cx="1" cy="-.5" rx="113" ry="2.1" fill="#615f51" opacity=".13"/>
      <g transform="translate(-121.5 -119.28) scale(.84)">${bicycle(uid,style,32,16)}</g>
    </g></g>
    <g data-hill-angle="" aria-hidden="true" fill="none"><path data-hill-triangle="" stroke="#ac8762" stroke-width="1" fill="#eee0be" fill-opacity=".56"/><path data-hill-base="" stroke="#776d55" stroke-width="1" stroke-dasharray="3 3"/></g>
    <text data-hill-note="" font-family="ui-monospace, monospace" font-size="12" fill="#4c4c3c" text-anchor="end" x="734" y="270"></text>`);
}

export function updateHill(svg, {grade=0,input=0,output=0,front,rear}={}) {
  if (!svg) return;
  const degrees=Math.atan(grade/100)*DEG;
  const road=svg.querySelector('[data-hill-road]');
  if (!road) return;
  if (road.dataset.grade !== String(grade)) {
    road.dataset.grade=String(grade);
    road.setAttribute('transform',`rotate(${f(-degrees)})`);
    const run=126,x=600,y=245-(x-395)*grade/100,rise=run*grade/100;
    svg.querySelector('[data-hill-triangle]').setAttribute('d',`M${x} ${f(y)}h${run}v${f(-rise)}Z`);
    svg.querySelector('[data-hill-base]').setAttribute('d',`M${x-10} ${f(y)}h${run+22}`);
    const note=svg.querySelector('[data-hill-note]');
    note.setAttribute('y',f(y+20)); note.textContent=`${f(grade)}%  ·  ${degrees.toFixed(1)}°`;
  }
  const drive=svg.querySelector('[data-bike-drive]');
  if (drive) {
    front=validTeeth(front,Number(drive.dataset.front));
    rear=validTeeth(rear,Number(drive.dataset.rear));
    if(drive.dataset.front!==String(front)||drive.dataset.rear!==String(rear)) {
      drive.innerHTML=driveMarkup(drive.dataset.id,front,rear);
      drive.dataset.front=String(front); drive.dataset.rear=String(rear);
      mobileCache.delete(svg);
    }
  }
  updateComparison(svg,input,output);
}

function gearDimensions(n) {
  const r=n/2,pressure=20/DEG;
  return {r,base:r*Math.cos(pressure),tip:r+1,root:r-1.25};
}
function involuteOutline(n) {
  const {r,base,tip,root}=gearDimensions(n), pressure=20/DEG;
  const inv=angle=>Math.tan(angle)-angle;
  const points=[];
  const half=rad=>Math.PI/(2*n)+inv(pressure)-inv(Math.acos(Math.min(1,base/rad)));
  for(let i=0;i<n;i++) {
    const axis=i*TAU/n,lower=Math.max(root,base);
    points.push(polar(0,0,root,axis-Math.PI/n));
    points.push(polar(0,0,root,axis-half(lower)));
    for(let k=0;k<=4;k++){
      const rr=lower+(tip-lower)*k/4;
      points.push(polar(0,0,rr,axis-half(rr)));
    }
    for(let k=4;k>=0;k--){
      const rr=lower+(tip-lower)*k/4;
      points.push(polar(0,0,rr,axis+half(rr)));
    }
    points.push(polar(0,0,root,axis+half(lower)));
  }
  return 'M'+points.join('L')+'Z';
}

// A sectioned front view separates the compound's second mesh along the projected layshaft.
function gearStations(config) {
  const a=validTeeth(config.a,20), b=validTeeth(config.b,40), c=validTeeth(config.c,20), d=validTeeth(config.d,60);
  const pair=config.exhibit==='gear'||config.layout==='pair';
  const meshPhase=(na,pa,nb)=>Math.PI-(Math.PI+na*pa)/nb;
  const Bphase=meshPhase(a,0,b);
  const stations=[{label:'A',n:a,x:0,y:0,phase:0,mult:1},{label:'B',n:b,x:(a+b)/2,y:0,phase:Bphase,mult:-a/b}];
  if(!pair){
    if(config.layout==='compound') {
      const x=(a+b)/2+c*.18, y=-Math.max(b,c)*.69;
      stations.push({label:'C',n:c,x,y,phase:Bphase,mult:-a/b},{label:'D',n:d,x:x+(c+d)/2,y,phase:meshPhase(c,Bphase,d),mult:a*c/(b*d)});
    } else {
      stations.push({label:'D',n:d,x:(a+2*b+d)/2,y:0,phase:meshPhase(b,Bphase,d),mult:a/d});
    }
  }
  return stations;
}
function gearGraphic(config) {
  const stations=gearStations(config), uid=`sa-spur-${++nextGraphicId}`;
  const minX=Math.min(...stations.map(s=>s.x-s.n/2-1)),maxX=Math.max(...stations.map(s=>s.x+s.n/2+1));
  const minY=Math.min(...stations.map(s=>s.y-s.n/2-1)),maxY=Math.max(...stations.map(s=>s.y+s.n/2+1));
  const pad=Math.max(4,(maxY-minY)*.12),unit=(maxX-minX)/95, labelSize=Math.max(2.2,unit*2.6);
  const startLabel=maxY+pad+labelSize*.75;
  let marks = '';
  for (const s of stations) {
    const {r,root}=gearDimensions(s.n),slots=[];
    for(let j=0;j<5;j++){
      const angle=j*TAU/5;
      const inner=r*.35,outer=root*.77;
      slots.push(`M${polar(0,0,inner,angle-.14)}L${polar(0,0,outer,angle-.39)}A${f(outer)} ${f(outer)} 0 0 1 ${polar(0,0,outer,angle+.39)}L${polar(0,0,inner,angle+.14)}Z`);
    }
    const metal=s.label==='A'||s.label==='C'?'brass':'alloy';
    marks+=`<g transform="translate(${f(s.x)} ${f(s.y)})"><g data-fallback-gear="" data-mult="${s.mult}" data-phase="${s.phase}"><path d="${involuteOutline(s.n)} ${slots.join(' ')}" fill="url(#${uid}-${metal})" fill-rule="evenodd" stroke="#636c60" stroke-width=".28" stroke-linejoin="round"/><circle r="${f(root*.9)}" fill="none" stroke="#fff2cb" opacity=".48" stroke-width=".3"/><path d="M${f(r*.57)} 0h${f(r*.25)}" stroke="#a24e48" stroke-width=".8" stroke-linecap="round"/></g><circle r="${f(r*.16)}" fill="#677369" stroke="#dbc89d" stroke-width=".6"/><circle r="${f(r*.065)}" fill="#35413d"/></g>`;
    const labelY = stations.length===4 && s.label==='C' ? minY-pad*.35 : startLabel;
    marks+=`<text x="${f(s.x)}" y="${f(labelY)}" fill="#404e43" text-anchor="middle" font-family="ui-monospace,monospace" font-size="${f(labelSize)}">${s.label} · ${s.n}T</text>`;
  }
  const shaft=stations.length===4 ? `<path d="M${stations[1].x} ${stations[1].y}L${stations[2].x} ${stations[2].y}" stroke="#41564b" stroke-width="3" stroke-linecap="round" opacity=".85"/><path d="M${stations[1].x} ${stations[1].y}L${stations[2].x} ${stations[2].y}" stroke="#d2caa9" stroke-width=".7" stroke-dasharray="1.7 1.5"/>`: '';
  return rootMarkup(`${f(minX-pad)} ${f(minY-pad*1.6)} ${f(maxX-minX+pad*2)} ${f(maxY-minY+pad*3.5+labelSize)}`, 'Vector gear train with individual involute teeth',defs(uid,'teal')+marks+shaft);
}

export function fallbackGraphic(config) {
  if(config.exhibit==='hill') return hillGraphic();
  if(config.exhibit==='bike') return comparisonGraphic('A',config.front,config.rear);
  return gearGraphic(config);
}

const gearCache=new WeakMap();
export function updateFallback(svg,pose,config) {
  if(!svg) return;
  if(config.exhibit==='bike') return updateComparison(svg,pose.input,pose.output);
  if(config.exhibit==='hill') return updateHill(svg,{...config,...pose});
  let gears=gearCache.get(svg);
  if(!gears){
    gears=[...svg.querySelectorAll('[data-fallback-gear]')].map(node=>({node,phase:Number(node.dataset.phase),mult:Number(node.dataset.mult)}));
    gearCache.set(svg,gears);
  }
  for (const {node,phase,mult} of gears) {
    node.setAttribute('transform',`rotate(${f(wrap(phase+pose.input*mult)*DEG)})`);
  }
}
