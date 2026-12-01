// Build an optional single-file edition from the same sources. Blob module
// dependencies are resolved in topological order, including Three.js itself.
import {readFile,readdir,writeFile,mkdir} from 'node:fs/promises';
import {resolve,dirname,posix} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),modules=new Map();
modules.set('three',await readFile(resolve(root,'vendor/three/three.module.min.js'),'utf8'));
for(const file of await readdir(resolve(root,'src'))){
 if(!file.endsWith('.js'))continue;
 let code=await readFile(resolve(root,'src',file),'utf8');
 if(file==='app.js')code=code.replace(/^if\('serviceWorker' in navigator.*$/m,'');
 modules.set('src/'+file,code);
}
const ordered=[],complete=new Set();
function visit(name){
 if(complete.has(name))return;
 const deps={},source=modules.get(name);
 for(const match of source.matchAll(/^import[^;]*?\bfrom\s*['"]([^'"]+)['"];?/gm)){
  const spec=match[1],target=spec==='three'?'three':posix.normalize(posix.join(posix.dirname(name),spec));
  if(!modules.has(target))throw Error('Unresolved import '+target);
  deps[spec]=target;visit(target);
 }
 complete.add(name);ordered.push({name,deps,data:Buffer.from(source).toString('base64')});
}
visit('src/app.js');
let html=await readFile(resolve(root,'index.html'),'utf8');
const css=await readFile(resolve(root,'style.css'),'utf8'),icon=await readFile(resolve(root,'icon.svg'),'utf8');
html=html.replace('<link rel="icon" href="./icon.svg">','<link rel="icon" href="data:image/svg+xml;base64,'+Buffer.from(icon).toString('base64')+'">')
.replace('<link rel="manifest" href="./manifest.webmanifest">','')
.replace('<link rel="stylesheet" href="./style.css">','<style>'+css+'</style>')
.replace(/<script type="importmap">.*?<\/script>/,'');
const license=await readFile(resolve(root,'vendor/three/LICENSE'),'utf8');
const boot=`<script type="application/json" id="package">${JSON.stringify(ordered)}</script>
<script type="module">
const modules=JSON.parse(document.getElementById('package').textContent);
const refs=new Map(),decoder=new TextDecoder();
for(const entry of modules){
 let source=decoder.decode(Uint8Array.from(atob(entry.data),ch=>ch.charCodeAt(0)));
 source=source.replace(/(^import[^;]*?\\bfrom\\s*)(['"])([^'"]+)\\2/gm,(full,head,quote,path)=>head+quote+refs.get(entry.deps[path])+quote);
 refs.set(entry.name,URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
}
document.getElementById('package').remove();
try{await import(refs.get('src/app.js'));}catch(error){document.querySelector('#stageHint').textContent='This browser could not open the portable edition. Use the local-server build in the release ZIP.';throw error;}
</script>`;
html=html.replace('<script type="module" src="./src/app.js"></script>',()=>boot);
html=html.replace('</body>',()=>'<script type="text/plain" id="third-party-notice">'+license+'</script></body>');
const out=resolve(root,'portable/Gear-Bicycle-Transmission-Studio.html');
await mkdir(dirname(out),{recursive:true});await writeFile(out,html);
console.log('Built portable HTML with '+ordered.length+' local modules.');
