// A depth-buffered CPU renderer for WebGL-disabled classroom devices. It
// projects the very same Three.js geometry, hierarchy and instance matrices.
// Lighting is a simplified studio-light model. The normal WebGL path uses PBR.
import * as T from 'three';
import {drawBackdrop} from './workshopBackdrop.js';

const encoded=c=>Math.round(255*Math.min(1,c<=.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-.055));
const clamp=x=>Math.min(255,Math.max(0,x|0));
function prepare(geo){
 const pos=geo.getAttribute('position');if(!pos)return null;
 const index=geo.index?.array,indices=new Uint32Array(index||Array.from({length:pos.count},(_,i)=>i));
 // Extruded tooth flanks have repeated vertices. Project their shared points once.
 const ids=new Map(),verts=[],mapping=new Uint32Array(pos.count);
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),key=x+','+y+','+z;
 let j=ids.get(key);if(j===undefined){j=verts.length/3;ids.set(key,j);verts.push(x,y,z);}mapping[i]=j;}
 for(let i=0;i<indices.length;i++)indices[i]=mapping[indices[i]];
 return {p:Float32Array.from(verts),i:indices,buff:new Float32Array(verts.length),groups:geo.groups};
}
export function createSoftwareRenderer(canvas){
 const ctx=canvas.getContext('2d',{alpha:false}),bg=document.createElement('canvas'),bgCtx=bg.getContext('2d',{alpha:false});
 if(!ctx||!bgCtx)throw Error('Canvas rendering unavailable');
 const cache=new WeakMap(),colors=new WeakMap(),vp=new T.Matrix4(),matrix=new T.Matrix4(),model=new T.Matrix4(),instance=new T.Matrix4(),floorPoint=new T.Vector3(),rightPoint=new T.Vector3();
 let staticPixels,staticDepth,staticKey='',w=0,h=0,lightStrips,grain,data,screen,depth,background,backgroundKey='',yFloor=-.38,level='Balanced',petals=false,time=0,ratio=1;
 const get=o=>{let g=cache.get(o.geometry);if(!g){g=prepare(o.geometry);if(g)cache.set(o.geometry,g);}return g;};
 function material(m){let c=colors.get(m);if(!c){const col=m.color||new T.Color(1,1,1);c=[encoded(col.r),encoded(col.g),encoded(col.b),m.metalness||0,m.roughness??.5];colors.set(m,c);}return c;}
 function size(width,height){const max={Performance:680,Balanced:1380,High:1620,Cinematic:1840}[level];
 const scale=Math.min(ratio,max/width,810/height),nw=Math.max(1,Math.round(width*scale)),nh=Math.max(1,Math.round(height*scale));
 if(nw===w&&nh===h)return;w=canvas.width=bg.width=nw;h=canvas.height=bg.height=nh;
 // Broad studio reflections give planar machined faces readable highlights.
 lightStrips=new Float32Array(2*w+2*h+3);
 for(let j=0;j<lightStrips.length;j++){const t=j/w;lightStrips[j]=19*Math.cos(t*13-.8)+10*Math.cos(t*26+1)+14*Math.exp(-Math.pow((t-.72)*6,2));}
 grain=new Float32Array(h);for(let j=0;j<h;j++)grain[j]=1.8*Math.sin(j*1.91);
 data=ctx.createImageData(w,h);screen=new Uint32Array(data.data.buffer);depth=new Float32Array(w*h);backgroundKey='';
 }
 function project(g,m){
 const a=m.elements,p=g.p,b=g.buff;
 for(let i=0;i<p.length;i+=3){const x=p[i],y=p[i+1],z=p[i+2];
 const iw=1/(a[3]*x+a[7]*y+a[11]*z+a[15]);
 b[i]=((a[0]*x+a[4]*y+a[8]*z+a[12])*iw+1)*w*.5;
 b[i+1]=(1-(a[1]*x+a[5]*y+a[9]*z+a[13])*iw)*h*.5;
 b[i+2]=(a[2]*x+a[6]*y+a[10]*z+a[14])*iw;}
 }
 function shade(c,nx,ny,nz,flat){
 // Normals are camera-space in screen axes (x right, y up, z toward lens).
 const nd=Math.max(0,-nx*.48+ny*.69+nz*.53);
 const sheen=Math.max(0,ny*.64+nz*.74-nx*.2);
 const reflection=Math.pow(sheen,Math.max(5,28*(1-c[4])))*c[3];
 const edge=Math.max(0,nx*.78+ny*.24+nz*.42);
 const key=flat?1:.53+.48*nd+.10*edge+(.21*c[3]*ny);
 const spec=flat?0:reflection*105+Math.pow(edge,12)*c[3]*48;
 return (255<<24)|(clamp(c[2]*key+spec*.90)<<16)|(clamp(c[1]*key+spec*.98)<<8)|clamp(c[0]*key+spec);
 }
 function fill(g,start,count,m,cam){
 if(!m||m.visible===false||m.opacity<.015)return;
 const p=g.buff,idx=g.i,c=material(m),op=m.opacity??1;
 const sx=cam.projectionMatrix.elements[0]*w*.5,sy=cam.projectionMatrix.elements[5]*h*.5,sz=cam.projectionMatrix.elements[10];
 for(let k=start;k<start+count;k+=3){
 const i=idx[k]*3,j=idx[k+1]*3,l=idx[k+2]*3;
 const x=p[i],y=p[i+1],z=p[i+2],ux=p[j]-x,uy=p[j+1]-y,uz=p[j+2]-z,vx=p[l]-x,vy=p[l+1]-y,vz=p[l+2]-z;
 const det=ux*vy-uy*vx;if(Math.abs(det)<.012||(det>0&&m.side!==T.DoubleSide))continue;
 let xmin=Math.max(0,Math.ceil(Math.min(x,x+ux,x+vx)-.5)),xmax=Math.min(w-1,Math.floor(Math.max(x,x+ux,x+vx)-.5));
 const ymin=Math.max(0,Math.ceil(Math.min(y,y+uy,y+vy)-.5)),ymax=Math.min(h-1,Math.floor(Math.max(y,y+uy,y+vy)-.5));
 if(xmax<xmin||ymax<ymin)continue;
 const distance=cam.isPerspectiveCamera?cam.projectionMatrix.elements[14]/(z+sz):1;
 const depthScale=cam.isPerspectiveCamera?cam.projectionMatrix.elements[14]/(distance*distance):sz;
 const a=ux*distance/sx,b=-uy*distance/sy,e=uz/depthScale,d=vx*distance/sx,f=-vy*distance/sy,zz=vz/depthScale;
 let nx=b*zz-e*f,ny=e*d-a*zz,nz=a*f-b*d;
 const norm=(det>0?-1:1)/Math.sqrt(nx*nx+ny*ny+nz*nz||1);nx*=norm;ny*=norm;nz*=norm;
 const color=shade(c,nx,ny,nz,m.isMeshBasicMaterial);
 const iu=vy/det,iv=-uy/det,ju=-vx/det,jv=ux/det;
 for(let yy=ymin;yy<=ymax;yy++){
 let U=(xmin+.5-x)*iu+(yy+.5-y)*ju,V=(xmin+.5-x)*iv+(yy+.5-y)*jv;
 let n=yy*w+xmin;
 for(let xx=xmin;xx<=xmax;xx++,n++,U+=iu,V+=iv){
 if(U<-.00001||V<-.00001||U+V>1.00001)continue;const Z=z+U*uz+V*vz;
 if(Z>depth[n]+1e-8)continue;
 let finish=color;
 if(c[3]>.36){const refl=(lightStrips[xx+(yy>>1)] + grain[yy])*c[3]*Math.max(.2,nz);
 finish=0xff000000|(clamp((color>>>16&255)+refl*.93)<<16)|(clamp((color>>>8&255)+refl*.98)<<8)|clamp((color&255)+refl);}
 if(op>.995){screen[n]=finish;depth[n]=Z;}
 else{const prev=screen[n],inv=1-op;
 screen[n]=0xff000000|(((color>>>16&255)*op+(prev>>>16&255)*inv)<<16)|(((color>>>8&255)*op+(prev>>>8&255)*inv)<<8)|((color&255)*op+(prev&255)*inv);
 if(m.depthWrite)depth[n]=Z;}
 }
 }
 }
 }
 function drawMesh(o,cam){
 const g=get(o);if(!g)return;const count=o.isInstancedMesh?o.count:1;
 for(let i=0;i<count;i++){if(o.isInstancedMesh){o.getMatrixAt(i,instance);model.multiplyMatrices(o.matrixWorld,instance);}else model.copy(o.matrixWorld);
 matrix.multiplyMatrices(vp,model);project(g,matrix);
 if(Array.isArray(o.material)){for(const group of g.groups)fill(g,group.start,group.count,o.material[group.materialIndex],cam);}
 else fill(g,0,g.i.length,o.material,cam);}
 }
 function lines(o){
 const g=get(o);if(!g||o.material.opacity<.03)return;matrix.multiplyMatrices(vp,o.matrixWorld);project(g,matrix);const p=g.buff,i=g.i;
 ctx.strokeStyle='#'+o.material.color.getHexString();ctx.globalAlpha=o.material.opacity;ctx.lineWidth=o.material.isLineDashedMaterial?1.3:1;
 ctx.setLineDash(o.material.isLineDashedMaterial?[5,3]:[]);ctx.beginPath();
 for(let k=0;k<i.length;k++){const j=i[k]*3;if(k===0||(o.isLineSegments&&k%2===0))ctx.moveTo(p[j],p[j+1]);else ctx.lineTo(p[j],p[j+1]);}
 if(o.isLineLoop)ctx.closePath();ctx.stroke();ctx.globalAlpha=1;ctx.setLineDash([]);
 }
 function render(scene,cam){
 if(!screen)return;scene.updateMatrixWorld();vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
 floorPoint.set(0,yFloor,0).project(cam);rightPoint.set(.5,yFloor,0).project(cam);
 const floorY=(1-floorPoint.y)*h*.5,centerX=(1+floorPoint.x)*w*.5,shadowWidth=Math.abs(rightPoint.x-floorPoint.x)*w*.9;
 const key=[w,h,Math.round(floorY),Math.round(centerX),Math.round(shadowWidth),petals?Math.floor(time*4):0].join('/');
 if(key!==backgroundKey){drawBackdrop(bgCtx,w,h,{floorY,centerX,shadowWidth,petals,time,view:'workshop'});background=new Uint32Array(bgCtx.getImageData(0,0,w,h).data.buffer);backgroundKey=key;}
 screen.set(background);depth.fill(Infinity);
 const opaque=[],fixed=[],transparent=[],lineObjects=[],decals=[];
 scene.traverseVisible(o=>{if(o.isLine)lineObjects.push(o);else if(o.isMesh){const mat=Array.isArray(o.material)?o.material[0]:o.material;
 if(mat.map?.image&&o.geometry.type==='PlaneGeometry'){decals.push(o);return;}
 if(mat.opacity<.995)transparent.push(o);else if(o.userData.fixed)fixed.push(o);else opaque.push(o);}});
 const signature=key+'|'+scene.children[0]?.uuid+'|'+vp.elements.join(',')+'|'+fixed.length;
 if(signature!==staticKey){for(const o of fixed)drawMesh(o,cam);staticPixels=screen.slice();staticDepth=depth.slice();staticKey=signature;}
 else{screen.set(staticPixels);depth.set(staticDepth);}
 for(const o of opaque)drawMesh(o,cam);
 transparent.sort((a,b)=>a.matrixWorld.elements[14]-b.matrixWorld.elements[14]);for(const o of transparent)drawMesh(o,cam);
 ctx.putImageData(data,0,0);
 for(const obj of decals){
   const g=get(obj);matrix.multiplyMatrices(vp,obj.matrixWorld);project(g,matrix);const p=g.buff,im=obj.material.map.image;
   ctx.save();ctx.transform((p[3]-p[0])/im.width,(p[4]-p[1])/im.width,(p[6]-p[0])/im.height,(p[7]-p[1])/im.height,p[0],p[1]);ctx.drawImage(im,0,0);ctx.restore();
 }
 for(const o of lineObjects)lines(o);
 }
 return {renderer:{setPixelRatio(v){ratio=v;},setSize:size,render,dispose(){}},room:{setFloor(v){yFloor=v;},setQuality(v){level=v;},update(t,p){time=t;petals=p;},dispose(){}}};
}
