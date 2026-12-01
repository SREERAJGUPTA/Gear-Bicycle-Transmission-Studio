import {TAU,CIRC,CRANK,GEARS,FRONTS,REARS,fresh,study,climb,tick,advance,halt,comparison} from './physics.js';
import {createView} from './render.js';
import {comparisonGraphic,updateComparison} from './diagrams.js';
import {icon,blossom} from './icons.js';
import {parts,stories,lessons} from './learning.js';
import {snapshot,readRecords,writeRecords,csv} from './records.js';

const by=id=>document.getElementById(id),q=(s)=>document.querySelector(s);
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const fmt=(n,d=1)=>Number(n).toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:0});
const names={bike:'Bicycle transmission',gear:'Precision gear bench',train:'Gear train builder',hill:'Hill climb laboratory'};
const icons={bike:'bike',gear:'gear',train:'train',hill:'hill'};
const tabs={guide:['book','Field notes'],compare:['compare','Compare bikes'],telemetry:['chart','Telemetry'],inspect:['inspect','Inspector'],records:['note','Notebook'],classroom:['sliders','Classroom']};
const configs=Object.fromEntries(Object.keys(names).map(ex=>[ex,fresh(ex)]));
let s=configs[names[location.hash.slice(1)]?location.hash.slice(1):'bike'];
let storage;try{storage=window.localStorage;}catch{}
let records=readRecords(storage),undoRows=null,trialNote='',panel='guide',selectedPart='',cameraName='Hero',rafTime=0,lastUI=0,toastTimer,sessionClock=0;
const u={depth:'foundation',rate:1,geometry:false,arrows:true,teeth:false,force:false,labels:false,exploded:false,
 reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,petals:false,quality:'Balanced',measure:true,equations:false,large:false,simple:false,
 lesson:null,hint:false,reveal:false,graph:'angle',compare:{mode:'cadence',value:90,complete:false,second:24,A:{front:32,rear:32},B:{front:32,rear:16},a:0,b:0,t:0,run:false}};
const isGear=()=>['gear','train'].includes(s.exhibit);
function message(t){by('toast').textContent=t;by('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>by('toast').classList.remove('show'),2800);}
function stop(){halt(s);syncPlayback();live();}
function recordSample(force=false){
 const x=study(s,s.liveRPM),prev=s.trace.at(-1);
 if(!force&&prev&&s.time-prev.t<.12)return;
 const row={t:s.time,angle:[s.input/TAU,s.output/TAU],rpm:[x.rpm,x.outputRPM],torque:[x.torque,x.outputTorque],power:[x.inputPower,x.outputPower],work:[s.workIn,s.workOut]};
 if(prev&&prev.t===row.t&&!prev.event)s.trace[s.trace.length-1]=row;else s.trace.push(row);
 if(s.trace.length>600)s.trace.splice(0,s.trace.length-600);
}
const view=createView(by('stage'),{stop,message,name:p=>parts[p]?.[0]||p,pick(p){if(!parts[p])return;selectedPart=p;view.pin(p);panel='inspect';studyPanel();},drag(a,dt){advance(s,a,dt);recordSample();live();}});
const button=(act,text,active=false)=>'<button data-act="'+act+'"'+(active?' class="on" aria-pressed="true"':'')+'>'+text+'</button>';
function options(items,choice){return items.map(e=>{let [v,n]=Array.isArray(e)?e:[e,e];return '<option value="'+v+'"'+(String(v)===String(choice)?' selected':'')+'>'+n+'</option>';}).join('');}
function select(label,key,values,chosen){return '<label class="ctrl full"><span class="ctrlhead">'+label+'</span><select data-key="'+key+'">'+options(values,chosen)+'</select></label>';}
function choices(label,key,arr,val){return '<div class="ctrl"><div class="ctrlhead">'+label+'<output>'+val+' T</output></div><div class="choices" role="group" aria-label="'+label+'">'+arr.map(n=>'<button aria-label="'+label+' '+n+' teeth" data-key="'+key+'" data-val="'+n+'" aria-pressed="'+(n===val)+'" class="'+(n===val?'on':'')+'">'+n+'</button>').join('')+'</div></div>';}
function slider(label,key,val,min,max,step,unit){return '<label class="ctrl" style="display:block"><span class="ctrlhead">'+label+'<output data-out="'+key+'">'+fmt(val,2)+' '+unit+'</output></span><input aria-label="'+label+'" data-key="'+key+'" data-unit="'+unit+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"></label>';}
function check(label,key,v){return '<label class="check"><input type="checkbox" data-key="'+key+'"'+(v?' checked':'')+'>'+label+'</label>';}
function init(){
 by('blossom').innerHTML=blossom;by('notebookTop').innerHTML=icon('note')+'Notebook';by('fullscreen').innerHTML=icon('expand');
 by('cameraIcon').innerHTML=icon('camera',16);by('turn').innerHTML=icon('turn',16)+'One turn';by('step').innerHTML=icon('step',16)+'15°';by('reset').innerHTML=icon('reset',16);
 by('exhibits').innerHTML=Object.keys(names).map(k=>'<button data-ex="'+k+'">'+icon(icons[k],20)+names[k]+'</button>').join('');
 switchEx(s.exhibit,false);
}
function switchEx(ex,updateHash=true){
 halt(s);u.compare.run=false;s=configs[ex];halt(s);selectedPart='';cameraName='Hero';u.exploded=false;
 if(u.lesson!==null&&lessons[u.lesson].ex!==ex){u.lesson=null;u.hint=false;u.reveal=false;}
 if(panel==='inspect'&&ex==='hill')panel='guide';
 if(updateHash)history.replaceState(null,'','#'+ex);
 by('exhibits').querySelectorAll('button').forEach(b=>{const sel=b.dataset.ex===ex;b.classList.toggle('on',sel);b.setAttribute('aria-pressed',sel);});
 by('title').textContent=names[ex]+(ex==='bike'?' studio':'');
 view.set(s);view.camera('Hero',true);chrome();controls();studyPanel();live();recordSample();
}
function chrome(){
 const views=s.exhibit==='bike'?['Hero','Side','Transmission','Macro','Wheel','Geometry','Exploded','Diagram']:['Hero','Side','Macro','Geometry','Exploded','Diagram'];
 by('camera').innerHTML=options(views.map(n=>[n,({Diagram:'Vector diagram',Hero:'Hero view',Side:'Side view',Macro:'Contact macro',Wheel:'Rear wheel',Geometry:'Pitch geometry',Exploded:'Exploded view',Transmission:'Transmission'})[n]]),cameraName);
 by('cameraWrap').hidden=!view.available||s.exhibit==='hill';
 by('stageHint').innerHTML=icon(s.exhibit==='hill'?'hill':'hand',15)+(u.exploded?'Frozen inspection · select a component':s.exhibit==='hill'?'Steady-speed climb · no slip':!view.is3D?'Vector instrument · use the drive controls':isGear()?'Turn the driver. Follow the output marker.':'Turn the pedals. Discover what changes.');
 by('measurements').hidden=!u.measure;document.documentElement.classList.toggle('large',u.large);document.body.classList.toggle('simple',u.simple);
 by('rate').value=u.rate;by('depth').value=u.depth;syncPlayback();
}
function syncPlayback(){
 if(!by('motor'))return;
 by('motor').innerHTML=icon(s.running?'pause':'play',15)+(s.running?'Pause':s.exhibit==='hill'?'Run climb':'Run motor');
 by('motor').setAttribute('aria-pressed',s.running);by('stageStatus').textContent=u.exploded?'Frozen inspection':s.running?s.remaining?'One revolution':'Drive engaged':'Manual drive';
 by('stageStatus').parentElement.classList.toggle('running',s.running);
}
function controls(){
 const open=q('#driveSettings')?.open||u.depth!=='foundation';let html='<div class="paneltitle"><h2>'+({bike:'Drivetrain',gear:'Gear settings',train:'Shaft assembly',hill:'Climb conditions'}[s.exhibit])+'</h2>'+icon('sliders')+'</div>';
 if(isGear()){
 if(s.exhibit==='train')html+=select('Arrangement','layout',[['pair','Simple pair'],['idler','Insert an idler'],['compound','Compound shaft']],s.layout);
 const rows=s.layout==='pair'?[['Driver A','a'],['Driven B','b']]:s.layout==='idler'?[['Driver A','a'],['Idler B','b'],['Output D','d']]:[['Driver A','a'],['Driven B · shared shaft','b'],['Driver C · shared shaft','c'],['Output D','d']];
 html+='<div class="gearsizes">'+rows.map(([label,k])=>select(label+' · teeth',k,GEARS,s[k])).join('')+'</div>';
 }else{
 html+=choices('Front chainring','front',FRONTS,s.front)+choices('Rear sprocket','rear',REARS,s.rear);
 }
 if(s.exhibit==='hill')html+=slider('Road gradient','grade',s.grade,0,20,.5,'%')+slider('Target road speed','speed',s.speed,1,35,.5,'km/h');
 else html+=slider(isGear()?'Input speed':'Pedal cadence','rpm',s.rpm,0,150,1,'RPM');
 html+='<div class="ratioLine"><span>'+(isGear()?'Reduction ratio · i':'Bicycle ratio · G')+'</span><strong id="controlRatio"></strong></div>';
 html+='<details id="driveSettings"'+(open?' open':'')+'><summary>Drive settings</summary>';
 if(s.exhibit==='hill')html+=slider('Rider + bicycle mass','mass',s.mass,35,150,1,'kg')+check('Rolling resistance · Crr 0.005','rolling',s.rolling);
 else html+=slider(isGear()?'Input torque':'Crank torque','torque',s.torque,0,isGear()?24:60,.5,'N·m');
 html+=select('Assumed efficiency','efficiency',[[1,'100% · ideal'],[.95,'95%'],[.9,'90%'],[.8,'80%']],s.efficiency);
 if(isGear())html+=select('Driver direction','direction',[[1,'Clockwise'],[-1,'Anticlockwise']],s.direction);
 html+='</details>';by('controls').innerHTML=html;live();
}
function measurements(){
 const x=study(s,s.liveRPM),hill=s.exhibit==='hill'?climb(s):null;
 if(hill)return [['Required cadence',hill.rpm,'RPM',180],['Pedal force',hill.pedalForce,'N',300],['Wheel torque',hill.wheelTorque,'N·m',70],['Useful power at target',hill.power,'W',600],['Road gradient',s.grade,'%',20]];
 return [[isGear()?'Driver speed':'Pedal cadence',Math.abs(x.rpm),'RPM',150],[isGear()?'Output speed':'Wheel speed',Math.abs(x.outputRPM),'RPM',300],
 [isGear()?'Input torque':'Road speed',isGear()?x.torque:x.speed,isGear()?'N·m':'km/h',isGear()?24:40],[isGear()?'Output torque':'Wheel torque',x.outputTorque,'N·m',60],['Input turns',s.input,'rev',TAU*4]];
}
function live(){
 if(!s)return;
 const x=study(s,s.liveRPM);
 if(by('controlRatio'))by('controlRatio').textContent=fmt(isGear()?1/Math.abs(x.factor):x.factor,3)+' : 1';
 by('readstatus').textContent=(s.running?'Running':'At rest')+'  ·  '+fmt(s.time,1)+' s';
 const rows=measurements(),where=by('instruments');
 rows.forEach(([name,n,unit,max],i)=>{let el=where.children[i];if(!el){el=document.createElement('div');el.className='meter';el.innerHTML='<span></span><div><strong></strong><small></small></div><div class="meterline"><i></i></div>';where.append(el);}
 el.children[0].textContent=name;el.querySelector('strong').textContent=fmt(name==='Input turns'?n/TAU:n,unit==='km/h'||unit==='rev'?2:1);
 el.querySelector('small').textContent=unit;el.querySelector('i').style.width=Math.min(100,Math.abs(n)/max*100)+'%';});
 if(panel==='telemetry')telemetryLive(x);if(panel==='guide'&&by('lessonFeedback')){const l=lessons[u.lesson];by('lessonFeedback').textContent=l.check(s,u)?'Observed in this configuration.': 'Explore the condition on the apparatus.';}
 if(by('counters'))by('counters').textContent='Input '+fmt(s.input/TAU,3)+' rev  ·  Output '+fmt(s.output/TAU,3)+' rev'+(isGear()?'  ·  '+Math.floor(Math.abs(s.input)*s.a/TAU+1e-8)+' tooth passages':'  ·  '+fmt(s.travel,3)+' m chain advance');
}
function clearMotion(keepTrace=false){
 halt(s);s.input=s.output=s.travel=s.workIn=s.workOut=0;
 if(keepTrace){s.trace.push({event:true,t:s.time});s.events.push(s.time);s.events=s.events.slice(-100);}else{s.time=0;s.trace=[];s.events=[];}
}
function configure(k,val){
 if(['front','rear','a','b','c','d','layout'].includes(k)){
 if(s[k]===val)return;
 const allowed=k==='front'?FRONTS:k==='rear'?REARS:k==='layout'?['pair','idler','compound']:GEARS;
 if(!allowed.includes(val)){message('Choose an indexed size for this shaft.');return;}
 clearMotion(true);s[k]=val;selectedPart='';view.set(s);recordSample(true);controls();studyPanel();syncPlayback();
 message('Stationary change complete. Turn and work counters restarted.');return;
 }
 if(k in s){s[k]=val;if(panel==='guide'&&u.equations)studyPanel();if(k==='efficiency'&&panel==='compare')studyPanel();if(k==='rpm'&&val===0)halt(s);if(s.running)s.liveRPM=(s.exhibit==='hill'?climb(s).rpm:s.rpm*s.direction);syncPlayback();live();return;}
 if(k in u){u[k]=val;if(k==='quality')view.quality(val);chrome();if(k!=='petals')studyPanel();live();}
}
function camera(n){
 if(!view.available||s.exhibit==='hill')return;
 cameraName=n;u.exploded=n==='Exploded';if(u.exploded)stop();
 view.camera(n,u.reduced);chrome();by('camera').value=n;syncPlayback();if(panel==='inspect')studyPanel();
}
function drive(kind){
 if(u.exploded)camera('Hero');
 view.seat();
 if(kind==='motor'&&s.running){stop();return;}
 if(kind==='step'){
 halt(s);const rpm=s.exhibit==='hill'?climb(s).rpm:s.rpm;if(!rpm){message('Set an input speed above zero to step.');return;}
 advance(s,s.direction*TAU/24,60/(24*rpm));recordSample(true);halt(s);live();
 }else{
 if((s.exhibit==='hill'?s.speed:s.rpm)===0){message('Set an input speed above zero to run.');return;}
 s.remaining=kind==='turn'?TAU:0;s.running=true;
 }syncPlayback();
}
function reset(){
 const ex=s.exhibit;configs[ex]=fresh(ex);s=configs[ex];switchEx(ex);message('Apparatus reset. Observations retained.');
}
function openPanel(k,scroll=false){if(panel==='compare'&&k!=='compare')u.compare.run=false;panel=k;studyPanel();if(scroll)by('studyTabs').scrollIntoView({behavior:u.reduced?'instant':'smooth',block:'start'});}
function studyPanel(){
 by('studyTabs').innerHTML=Object.entries(tabs).filter(([k])=>k!=='inspect'||s.exhibit!=='hill').map(([k,[ic,name]])=>'<button data-panel="'+k+'" class="'+(panel===k?'on':'')+'" aria-pressed="'+(panel===k)+'">'+icon(ic,17)+name+'</button>').join('');
 const content=by('studyContent');if(panel==='guide'){
 const t=stories[s.exhibit],l=u.lesson!==null?lessons[u.lesson]:null;
 content.innerHTML='<div class="studyGrid"><div class="insight"><h3>'+t[0]+'</h3><p>'+t[1]+'</p>'+(u.depth!=='foundation'?'<p>'+t[2]+'</p>':'')+(u.equations?'<div class="formula">'+t[3]+'</div>'+modelNote():'')+'<div class="btnrow">'+button('equations',u.equations?'Hide equation':'Reveal equation')+'</div></div><div class="studybox"><div class="eyebrow">GUIDED EXPERIMENT</div><select class="lessonselect" id="lesson" aria-label="Guided experiment">'+options([['','Choose an experiment'],...lessons.map((v,i)=>[i,v.name])],u.lesson??'')+'</select>'+(l?'<h3>'+l.ask+'</h3><p>'+l.condition+'</p><p id="lessonFeedback"></p><div class="btnrow">'+button('hint','Hint',u.hint)+button('why','Explanation',u.reveal)+button('trialreset','Reset trial')+'</div>'+(u.hint?'<p>'+l.hint+'</p>':'')+(u.reveal?'<p>'+l.why+'</p>':''):'<p>Choose a question to investigate on a working mechanism.</p>')+'</div></div>';
 }else if(panel==='inspect'){
 const keys=isGear()?['driver','driven','shaft','teeth','pitch','centre','contact']:['pedal','crank','bracket','chainring','chain','sprocket','cassette','hub','wheel','freewheel','derailleur'];
 if(!keys.includes(selectedPart))selectedPart=keys[0];view.pin(selectedPart);
 content.innerHTML='<div class="studyGrid"><div><h3>Component inspector</h3><p>Select a part on the apparatus or choose it here.</p><select id="part" aria-label="Inspected component">'+options(keys.map(k=>[k,parts[k][0]]),selectedPart)+'</select><p>'+parts[selectedPart][1]+'</p></div><div class="studybox"><div class="eyebrow">INSPECTION LAYERS</div>'+layers()+'<div class="btnrow">'+(view.is3D?button('explode',u.exploded?'Reassemble mechanism':'Explode assembly',u.exploded):'')+'</div></div></div>';
 }else if(panel==='telemetry'){
 content.innerHTML='<div class="studyGrid"><div><h3>Power through the transmission</h3><p id="powerText"></p><div class="flow"><i class="useful"></i><i class="lost"></i></div><div class="legend"><span>Useful output</span><span>Modeled dissipation</span></div></div><div><h3>Revolutions and work</h3><p id="counters"></p><p id="workText"></p></div></div><div class="btnrow"><label>Graph <select id="graph">'+options([['angle','Angular displacement · rev'],['rpm','Rotational speed · RPM'],['torque','Torque magnitude · N·m'],['power','Mechanical power · W'],['work','Cumulative work · J']],u.graph)+'</select></label><span class="smallnote">Input in green · output in rose · gear changes dashed</span></div><canvas class="graph" id="traceGraph" aria-label="Synchronized graph of input and output against simulation time"></canvas>';
 }else if(panel==='compare'){renderCompare(content);}
 else if(panel==='records'){renderRecords(content);}
 else if(panel==='classroom'){
 content.innerHTML='<div class="studyGrid"><div><h3>Classroom controls</h3><div class="toggles">'+check('Large text','large',u.large)+check('Simplified layout','simple',u.simple)+check('Show instruments','measure',u.measure)+check('Show equations','equations',u.equations)+check('Reduced motion','reduced',u.reduced)+'</div><div class="btnrow">'+button('freeze','Freeze apparatus')+button('full','Fullscreen')+'</div></div><div class="studybox"><div class="eyebrow">APPARATUS VIEW</div>'+layers()+'<p class="smallnote">'+by('stage').dataset.render+' renderer</p><div class="inline">'+(view.is3D?'<label>Graphics <select data-key="quality">'+options(['Performance','Balanced','High','Cinematic'],u.quality)+'</select></label>'+check('Garden petals','petals',u.petals):'')+'</div></div></div><details><summary>Teacher notes and keyboard controls</summary><p>Use Space to run or pause, R for one turn, and the right arrow to step 15°. Show the motion first. Freeze the mechanism, reveal the turn counters in Telemetry, then compare work across one complete turn. Grade 9 emphasizes observation. Detailed torque and power models are enrichment.</p></details>';
 }
 live();
}
function modelNote(){
 const x=study(s,s.liveRPM);
 if(isGear()){
  const radius=.0075*s.a/2,ft=s.torque/radius,firstDistance=.0075*(s.a+s.b)/2;
  return '<p>Module 7.5 mm · pressure angle 20°. A has a '+fmt(radius*1000,1)+' mm pitch radius. A–B shaft spacing is '+fmt(firstDistance*1000,1)+' mm. At the first input mesh, the ideal tangential component is '+fmt(ft,1)+' N (τ/r). The normal force is Ft / cos 20°. Each tooth passage advances one mating tooth.</p>';
 }
 if(s.exhibit==='hill'){
  const h=climb(s);return '<p>At '+fmt(s.speed)+' km/h, gravity contributes '+fmt(h.gravity,2)+' N and rolling resistance contributes '+fmt(h.rolling,2)+' N. A vertical rise of 10 m adds '+fmt(s.mass*9.81*10,1)+' J of gravitational potential energy in any gear. Air drag is omitted.</p>';
 }
 return '<p>Crank length 170 mm · chain pitch 12.7 mm · wheel circumference 2.10 m. Each crank turn advances '+fmt(s.front*.0127,4)+' m of chain. At '+fmt(x.torque)+' N·m, the equivalent tangential pedal force is '+fmt(x.pedalForce)+' N and idealized wheel traction is '+fmt(x.traction)+' N. No-slip traction assumes adequate grip.</p>';
}
function layers(){if(!view.is3D)return '<p>Use the side-view instrument and numerical controls.</p>';return '<div class="toggles">'+check('Pitch geometry','geometry',u.geometry)+check('Component label','labels',u.labels)+(isGear()?check('Direction arrows','arrows',u.arrows)+check('Count teeth','teeth',u.teeth)+check('Tangential forces','force',u.force):'')+'</div>';}
function telemetryLive(x){
 if(!by('powerText'))return;
 by('powerText').textContent=fmt(x.inputPower)+' W input → '+fmt(x.outputPower)+' W useful + '+fmt(x.loss)+' W dissipated.';
 q('.flow .useful').style.width=x.inputPower?s.efficiency*100+'%':'0';q('.flow .lost').style.width=x.inputPower?(1-s.efficiency)*100+'%':'0';
 by('workText').textContent=fmt(s.workIn,2)+' J in · '+fmt(s.workOut,2)+' J useful · '+fmt(s.workIn-s.workOut,2)+' J dissipated.';
 const can=by('traceGraph'),w=can.clientWidth,h=can.clientHeight;if(!w||!h)return;const pr=Math.min(devicePixelRatio,2);
 if(can.width!==Math.round(w*pr)||can.height!==Math.round(h*pr)){can.width=Math.round(w*pr);can.height=Math.round(h*pr);}
 const c=can.getContext('2d');if(!c)return;c.setTransform(pr,0,0,pr,0,0);c.clearRect(0,0,w,h);const data=s.trace,first=data[0]?.t??0,last=Math.max(first+1,s.time);
 const vals=data.filter(v=>v[u.graph]).flatMap(v=>v[u.graph]),lo=Math.min(0,...vals),hi=Math.max(lo+1,...vals);
 const X=t=>58+(w-75)*(t-first)/(last-first),Y=v=>h-24-(h-42)*(v-lo)/(hi-lo);
 c.font='12px monospace';c.fillStyle='#526454';for(let i=0;i<=3;i++){const v=lo+(hi-lo)*i/3;c.fillText(fmt(v,1),2,Y(v));c.strokeStyle='#d6dacc';c.beginPath();c.moveTo(55,Y(v));c.lineTo(w-12,Y(v));c.stroke();}
 c.fillText(fmt(first,1)+' s',58,h-4);c.fillText(fmt(last,1)+' s',w-62,h-4);
 for(const e of data.filter(r=>r.event)){c.strokeStyle='#8d7b63';c.setLineDash([3,4]);c.beginPath();c.moveTo(X(e.t),7);c.lineTo(X(e.t),h-24);c.stroke();}c.setLineDash([]);
 ['#325b48','#ac6a74'].forEach((color,j)=>{c.beginPath();c.strokeStyle=color;c.lineWidth=2;let pen=false;for(const r of data){if(!r[u.graph]){pen=false;continue;}c[pen?'lineTo':'moveTo'](X(r.t),Y(r[u.graph][j]));pen=true;}c.stroke();});
}
function renderCompare(el){
 const c=u.compare;const modes=[['cadence','Pedal cadence'],['torque','Crank torque'],['speed','Target road speed'],['wheelTorque','Required wheel torque']];
 const moving=['cadence','speed'].includes(c.mode),unit={cadence:'RPM',torque:'N·m',speed:'km/h',wheelTorque:'N·m'}[c.mode];
 const results=['A','B'].map(k=>comparison(c.mode,c[k].front,c[k].rear,c.value,s.efficiency,c.complete?c.second:null));
 const fields=[['Ratio G','g',''],['Cadence','rpm','RPM'],['Wheel speed','wheelRPM','RPM'],['Road speed','speed','km/h'],['Crank torque','torque','N·m'],['Wheel torque','wheelTorque','N·m'],['Equivalent pedal force','force','N'],['Input power','inputPower','W'],['Useful output power','outputPower','W']].filter(([,k])=>k in results[0]);
 el.innerHTML='<div class="inline"><h3>Paired transmissions</h3><label>Hold <select id="compareMode">'+options(modes,c.mode)+'</select></label><label><input style="width:6em" id="compareValue" type="number" min="0" max="500" step="any" value="'+c.value+'"> '+unit+'</label>'+'<label class="check"><input id="pairedLoad" type="checkbox"'+(c.complete?' checked':'')+'>Specify '+(moving?'crank torque':'pedal cadence')+'</label>'+(c.complete?'<label><input style="width:5em" id="compareSecond" type="number" min="0" max="500" step="any" value="'+c.second+'"> '+(moving?'N·m':'RPM')+'</label>':'')+(moving||c.complete?button('compareRun',c.run?'Pause comparison':'Run comparison'):'')+'</div><p class="smallnote">'+(c.complete?'Both the motion and load conditions are specified. Useful power uses '+fmt(s.efficiency*100)+'% assumed efficiency.':moving?'Both bicycles share the selected motion constraint. Torque and power require a specified load.':'Both bicycles share the selected torque constraint and assumed efficiency of '+fmt(s.efficiency*100)+'%. Speed and power require a specified cadence.')+'</p><div class="compareGrid">'+['A','B'].map(k=>'<div class="compareCard"><header><strong>Bicycle '+k+'</strong><div>'+['front','rear'].map(z=>'<label class="smallnote">'+z+' <select aria-label="Bicycle '+k+' '+z+' teeth" data-compare="'+k+'" data-field="'+z+'">'+options(z==='front'?FRONTS:REARS,c[k][z])+'</select></label>').join(' ')+'</div></header><div id="bike'+k+'">'+comparisonGraphic(k,c[k].front,c[k].rear)+'</div></div>').join('')+'</div><div class="tablewrap"><table><thead><tr><th>Measurement</th><th>Bicycle A</th><th>Bicycle B</th></tr></thead><tbody>'+fields.map(([n,key,unit])=>'<tr><td>'+n+'</td>'+results.map(v=>'<td>'+fmt(v[key],2)+' '+unit+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';compareFrame(0);
}
function compareFrame(dt){const c=u.compare;if(panel!=='compare')return;for(const [k,idx] of [['A','a'],['B','b']]){const el=by('bike'+k)?.firstElementChild;if(!el)continue;const r=comparison(c.mode,c[k].front,c[k].rear,c.value,s.efficiency,c.complete?c.second:null);
 if(c.run&&r.rpm!==undefined)c[idx]+=dt*u.rate*r.rpm*TAU/60;updateComparison(el,c[idx],c[idx]*r.g);}}
function renderRecords(el){
 const shown=records.filter(r=>r.exhibit===s.exhibit);
 el.innerHTML='<div class="inline"><h3>Observation notebook</h3><label>Trial note <input class="noteinput" id="trialNote" maxlength="300" value="'+escape(trialNote)+'" placeholder="What changed?"></label>'+button('capture',icon('plus',15)+'Capture trial')+'</div><p class="smallnote">Showing '+names[s.exhibit].toLowerCase()+' observations. CSV includes all experiments and their saved settings.</p><div class="tablewrap">'+(shown.length?'<table><thead><tr>'+['Trial','Gearing','Input RPM','Output RPM','Input N·m','Output N·m','Note'].map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+shown.map(r=>'<tr>'+[r.trial,r.front_teeth?r.front_teeth+'/'+r.rear_teeth:r.layout+' '+[r.driver_A,r.gear_B,r.gear_C,r.output_D].filter(Boolean).join(' / '),fmt(r.input_rpm),fmt(r.output_rpm),fmt(r.input_Nm),fmt(r.output_Nm),r.note].map(t=>'<td>'+escape(t)+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'<p>Capture a trial to keep this configuration and its live readings.</p>')+'</div><div class="btnrow">'+(records.length?button('csv',icon('save',15)+'Export CSV')+button('clearRecords','Clear observations'):'')+(undoRows?button('undoRecords','Undo clear'):'')+'</div>';
}
function saveData(){if(!writeRecords(storage,records))message('Observation retained for this session. Use CSV to keep a copy.');}
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{message('Fullscreen is unavailable in this browser window.');}}
function perform(a){
 switch(a){
 case 'equations':u.equations=!u.equations;break;case 'hint':u.hint=!u.hint;break;case 'why':u.reveal=!u.reveal;break;
 case 'trialreset':clearMotion();view.set(s);syncPlayback();break;
 case 'explode':camera(u.exploded?'Hero':'Exploded');return;
 case 'freeze':stop();u.compare.run=false;message('Mechanism frozen.');break;
 case 'full':fullscreen();return;
 case 'compareRun':u.compare.run=!u.compare.run;break;
 case 'capture':records.push(snapshot(s,study(s,s.liveRPM),trialNote,1+Math.max(0,...records.map(r=>r.trial))));trialNote='';saveData();break;
 case 'csv':{const url=URL.createObjectURL(new Blob(['\ufeff'+csv(records)],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='sakura-transmission-trials.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);return;}
 case 'clearRecords':undoRows=records;records=[];saveData();break;
 case 'undoRecords':records=[...undoRows,...records].map((v,i)=>({...v,trial:i+1}));undoRows=null;saveData();break;
 }studyPanel();
}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const {ex,act,key,val,panel:k}=b.dataset;
 if(ex)switchEx(ex);else if(k){if(panel==='inspect')view.pin('');openPanel(k);}else if(act)perform(act);else if(key)configure(key,Number(val));
 else if(['motor','turn','step'].includes(b.id))drive(b.id);else if(b.id==='reset')reset();else if(b.id==='fullscreen')fullscreen();else if(b.id==='notebookTop')openPanel('records',true);});
document.addEventListener('input',e=>{const el=e.target;if(el.id==='trialNote'){trialNote=el.value;return;}if(el.type!=='range')return;const k=el.dataset.key;configure(k,Number(el.value));el.previousElementSibling.querySelector('output').textContent=el.value+' '+el.dataset.unit;});
document.addEventListener('change',e=>{const el=e.target,k=el.dataset.key;
 if(el.type==='range')return;
 if(el.dataset.compare){const c=u.compare;c[el.dataset.compare][el.dataset.field]=+el.value;c.run=false;c.a=c.b=0;studyPanel();return;}
 if(k){configure(k,el.type==='checkbox'?el.checked:['layout','quality'].includes(k)?el.value:Number(el.value));return;}
 switch(el.id){
 case 'depth':u.depth=el.value;u.equations=u.depth!=='foundation';if(by('driveSettings'))by('driveSettings').open=u.depth!=='foundation';controls();studyPanel();break;
 case 'rate':u.rate=+el.value;break;case 'camera':camera(el.value);break;
 case 'graph':u.graph=el.value;live();break;
 case 'lesson':{if(el.value===''){u.lesson=null;}else{const i=+el.value;u.lesson=i;switchEx(lessons[i].ex);u.lesson=i;}u.hint=u.reveal=false;studyPanel();break;}
 case 'part':selectedPart=el.value;view.pin(selectedPart);studyPanel();break;
 case 'pairedLoad':u.compare.complete=el.checked;u.compare.run=false;studyPanel();break;
 case 'compareSecond':if(el.valueAsNumber>=0&&el.valueAsNumber<=500)u.compare.second=el.valueAsNumber;studyPanel();break;
 case 'compareMode':u.compare.mode=el.value;u.compare.second=['cadence','speed'].includes(el.value)?24:90;u.compare.value=({speed:22.68,torque:24,cadence:90,wheelTorque:12})[el.value];u.compare.run=false;u.compare.a=u.compare.b=0;studyPanel();break;
 case 'compareValue':if(Number.isFinite(el.valueAsNumber)&&el.valueAsNumber>=0&&el.valueAsNumber<=500)u.compare.value=el.valueAsNumber;studyPanel();break;
 }});
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||['INPUT','SELECT','TEXTAREA','BUTTON','SUMMARY','A'].includes(e.target.tagName))return;
 const action={Space:'motor',KeyR:'turn',ArrowRight:'step'}[e.code];if(action){e.preventDefault();drive(action);}});
window.addEventListener('hashchange',()=>{const ex=location.hash.slice(1);if(names[ex]&&ex!==s.exhibit)switchEx(ex,false);});
document.addEventListener('visibilitychange',()=>{rafTime=0;if(document.hidden){stop();u.compare.run=false;if(panel==='compare')studyPanel();}});
function frame(t){
 const dt=rafTime?Math.min(.25,Math.max(0,(t-rafTime)/1000)):0;rafTime=t;sessionClock+=dt;
 if(!document.hidden){
 const was=s.running;if(was){tick(s,dt,u.rate);recordSample();if(!s.running){recordSample(true);syncPlayback();live();}}
 view.update(s,u,dt,sessionClock);if(panel==='compare'&&u.compare.run)compareFrame(dt);
 if(t-lastUI>120&&(s.running||was)){live();lastUI=t;}
 }requestAnimationFrame(frame);
}
init();requestAnimationFrame(frame);
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
