import {readFile, writeFile, readdir, mkdir, rm, copyFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),out=resolve(root,'dist');
const modules=(await readdir(resolve(root,'src'))).sort().filter(f=>f.endsWith('.js')).map(f=>'src/'+f);
const assets=['style.css','vendor/three/three.module.min.js',...modules];
const common=['icon.svg','icon-192.png','icon-512.png','manifest.webmanifest'];
const digest=createHash('sha256');
for(const f of [...assets,...common,'index.html','tools/build.mjs']){digest.update(f);digest.update(await readFile(resolve(root,f)));}
const revision=digest.digest('hex').slice(0,12),folder='release-'+revision;
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
let html=await readFile(resolve(root,'index.html'),'utf8');
for(const f of assets){const dest=resolve(out,folder,f);await mkdir(dirname(dest),{recursive:true});await copyFile(resolve(root,f),dest);html=html.replaceAll('./'+f,'./'+folder+'/'+f);}
for(const f of common)await copyFile(resolve(root,f),resolve(out,f));
await writeFile(resolve(out,'index.html'),html);await writeFile(resolve(out,'.nojekyll'),'');
await copyFile(resolve(root,'vendor/three/LICENSE'),resolve(out,'THREE-LICENSE.txt'));
const urls=['./','./index.html',...common.map(f=>'./'+f),...assets.map(f=>'./'+folder+'/'+f)];
const sw=`const PREFIX='sakura-transmission:'+self.registration.scope+':';
const CACHE=PREFIX+'${revision}';
const SHELL=new URL('./index.html',self.registration.scope).href;
const FILES=${JSON.stringify(urls)};
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 try{await cache.addAll(FILES.map(f=>new Request(new URL(f,self.registration.scope),{cache:'reload'})));}
 catch(err){await caches.delete(CACHE);throw err;}
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return;
 event.respondWith((async()=>{const c=await caches.open(CACHE);
 const found=await c.match(event.request);if(found)return found;
 if(event.request.mode==='navigate'){const shell=await c.match(SHELL);if(shell)return shell;}
 return fetch(event.request);})());
});`;
await writeFile(resolve(out,'sw.js'),sw);
console.log(`Built ${folder} with ${urls.length} precached paths. Open dist/index.html via HTTP.`);
