const KEY='sakura-transmission:records:v1';
export function readRecords(storage){try{const a=JSON.parse(storage.getItem(KEY)||'[]');return Array.isArray(a)?a.filter(r=>r&&typeof r==='object'&&typeof r.exhibit==='string'):[];}catch{return [];}}
export function writeRecords(storage,rows){try{storage.setItem(KEY,JSON.stringify(rows));return true;}catch{return false;}}
export function snapshot(s,x,note,id){
 const {exhibit,front,rear,a,b,c,d,layout,rpm,torque,efficiency,direction,grade,mass,speed,rolling,input,output,time,workIn,workOut}=s;
 return {trial:id,exhibit,layout:exhibit==='train'?layout:exhibit==='gear'?'pair':'',...(exhibit==='gear'||exhibit==='train'?{driver_A:a,gear_B:b,...(layout==='compound'?{gear_C:c}:{}),...(layout!=='pair'?{output_D:d}:{})}:{front_teeth:front,rear_teeth:rear}),
 ...(exhibit==='hill'?{grade_percent:grade,mass_kg:mass,target_kmh:speed,rolling_Crr:rolling?.005:0}: {set_rpm:rpm,input_direction:direction}),
 efficiency,speed_factor_signed:x.factor,input_rpm:x.rpm,output_rpm:x.outputRPM,input_Nm:x.torque,output_Nm:x.outputTorque,...(x.speed!==undefined?{road_kmh:x.speed}:{}),
 input_W:x.inputPower,output_W:x.outputPower,loss_W:x.loss,input_turns:input/(2*Math.PI),output_turns:output/(2*Math.PI),simulation_s:time,input_J:workIn,output_J:workOut,note:String(note)};
}
export function csv(rows){if(!rows.length)return '';const keys=[...new Set(rows.flatMap(Object.keys))];const cell=v=>{let t=v==null?'':typeof v==='number'?String(+v.toFixed(7)):String(v);if(typeof v==='string'&&/^\s*[=+@\-]/.test(t)) t="'"+t;return '"'+t.replaceAll('"','""')+'"';};return [keys,...rows.map(r=>keys.map(k=>r[k]))].map(row=>row.map(cell).join(',')).join('\r\n');}
