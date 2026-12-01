// The software renderer projects the mechanism separately. Cache the scenery at
// display resolution so painting the workshop costs one image composite per frame.
let cached = null;
function rng(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}
function gradient(ctx, x, y, u, v, stops) {
  const g = ctx.createLinearGradient(x,y,u,v);
  for (const [at,color] of stops) g.addColorStop(at,color);
  return g;
}
function wash(ctx,x,y,rx,ry,color) {
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(rx,ry);
  const g = ctx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);
  g.addColorStop(.5,color.replace(/,[.\d]+\)$/, (_,off,s) => ',' + parseFloat(s.slice(off+1)) * .56 + ')'));
  g.addColorStop(1,color.replace(/,[.\d]+\)$/,',0)'));
  ctx.fillStyle = g;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
}
function paint(ctx,w,h,desk) {
  const rand=rng(632939);
  const X=x=>x*w, Y=y=>y*h;
  ctx.fillStyle=gradient(ctx,0,0,w,h,[[0,'#ecede4'],[.29,'#f1eee5'],[.64,'#dfddcf'],[1,'#d6cabb']]);
  ctx.fillRect(0,0,w,h);
  const wndX=-.074*w, wndY=-.18*h, wndW=.30*w, wndH=desk+.06*h;
  ctx.save();
  ctx.beginPath(); ctx.rect(wndX,wndY,wndW,wndH); ctx.clip();
  ctx.fillStyle=gradient(ctx,0,0,X(.24),desk,[[0,'#dce7e1'],[.46,'#edf0e6'],[1,'#dacfb9']]);
  ctx.fillRect(wndX,wndY,wndW,wndH);
  for(let i=0;i<40;i++){
    const rx=wndW*(.04+rand()*.2), ry=rx*(.55+rand());
    wash(ctx,wndX+rand()*wndW,wndY+wndH*(.30+rand()*.9),rx,ry,'rgba(146,157,132,.19)');
  }
  ctx.save();
  ctx.filter='blur('+Math.max(1,h*.0023)+'px)';
  ctx.lineCap='round';
  for(const [x,y,cx,cy,ex,ey,r] of [[-.04,.5,.035,.18,.2,.04,.007],[-.04,.40,.056,.29,.15,.27,.003],[.004,.32,.018,.18,.06,.07,.003],[.07,.16,.09,.11,.15,.12,.002]]) {
    ctx.beginPath(); ctx.moveTo(X(x),Y(y)); ctx.quadraticCurveTo(X(cx),Y(cy),X(ex),Y(ey));
    ctx.strokeStyle='rgba(119,106,87,.36)';ctx.lineWidth=w*r;ctx.stroke();
  }
  for (const [cx,cy,sx,sy] of [[.02,.19,.063,.07],[.075,.15,.06,.05],[.13,.073,.046,.046],[.11,.27,.039,.042]]) {
    for(let i=0;i<61;i++){
      const a=rand()*Math.PI*2, r=Math.sqrt(rand());
      const px=X(cx+sx*Math.cos(a)*r),py=Y(cy+sy*Math.sin(a)*r);
      wash(ctx,px,py,X(.003+rand()*.008),Y(.005+rand()*.014),i%3?'rgba(214,175,171,.49)':'rgba(255,244,232,.82)');
    }
  }
  ctx.restore();
  ctx.restore();
  const jamb=wndX+wndW, base=wndY+wndH;
  function trim(x,y,ww,hh,vertical) {
    ctx.fillStyle=gradient(ctx,x,y,vertical?x+ww:x,vertical?y:y+hh,[[0,'#c7bba4'],[.28,'#e4d8bf'],[.72,'#d5c5aa'],[1,'#bdb299']]);
    ctx.fillRect(x,y,ww,hh);
  }
  trim(X(.081),wndY,Math.max(2,w*.005),wndH,true);
  trim(wndX,Y(.32),wndW,Math.max(2,h*.008),false);
  trim(jamb-.008*w,wndY,w*.010,wndH,true);
  trim(wndX,base-.004*h,wndW+.012*w,h*.016,false);
  ctx.fillStyle=gradient(ctx,jamb,0,jamb+.07*w,.02*h,[[0,'rgba(105,99,81,.10)'],[1,'rgba(105,99,81,0)']]);
  ctx.fillRect(jamb+.002*w,0,w*.07,base);
  // Diffuse oblique daylight on the plaster, with broad edges.
  ctx.save();
  ctx.filter='blur('+Math.max(2,h*.018)+'px)';
  ctx.fillStyle='rgba(255,251,229,.26)';
  ctx.beginPath();ctx.moveTo(X(.18),0);ctx.lineTo(X(.38),0);ctx.lineTo(X(.72),desk);ctx.lineTo(X(.54),desk);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(255,252,232,.17)';
  ctx.beginPath();ctx.moveTo(X(.41),0);ctx.lineTo(X(.48),0);ctx.lineTo(X(.83),desk);ctx.lineTo(X(.76),desk);ctx.closePath();ctx.fill();
  ctx.restore();
  ctx.fillStyle=gradient(ctx,0,desk-h*.018,0,desk,[[0,'rgba(100,83,58,0)'],[1,'rgba(100,83,58,.085)']]);
  ctx.fillRect(0,desk-h*.018,w,h*.018);
  ctx.fillStyle=gradient(ctx,0,desk,w*.28,h,[[0,'#d3bea0'],[.19,'#e4d1b5'],[.63,'#d7bea0'],[1,'#c5aa89']]);
  ctx.fillRect(0,desk,w,h-desk);
  ctx.save();ctx.beginPath();ctx.rect(0,desk,w,h-desk);ctx.clip();
  const depth=Math.max(h*.09,h-desk);
  for(let i=0;i<170;i++){
    const y=desk+rand()*depth, x=w*(rand()*1.23-.16), len=w*(.03+rand()*.36);
    const arch =depth*(.001+rand()*.007);
    ctx.lineWidth=Math.max(.4,h*(.00030+rand()*.0012));
    ctx.strokeStyle=i%3?'rgba(112,85,56,.065)':'rgba(255,242,204,.23)';
    ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+len*.25,y+arch,x+len*.62,y-arch,x+len,y-depth*.035);ctx.stroke();
  }
  wash(ctx,X(.18),desk+depth*.21,X(.45),depth*.65,'rgba(255,239,193,.27)');
  ctx.restore();
  // A small amount of stationary paper-like grain ties the two planes together.
  ctx.fillStyle='rgba(97,83,62,.027)';
  for(let i=0;i<Math.min(14000,w*h/45);i++) ctx.fillRect(rand()*w,rand()*h,Math.max(1,w/1600),Math.max(1,h/1200));
}
export function drawBackdrop(ctx,w,h,{floorY=h*.82,view='hero',petals=false,time=0,centerX=w*.5,shadowWidth=w*.65}={}) {
  if(!w||!h) return;
  const desk=Math.max(h*.18,Math.min(h*.88,floorY-h*.14));
  const key=w+':'+h+':'+Math.round(desk);
  if(!cached||cached.key!==key){
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    paint(canvas.getContext('2d'),w,h,desk);
    cached={canvas,key};
  }
  ctx.save();
  ctx.drawImage(cached.canvas,0,0,w,h);
  if(petals && view!=='geometry') {
    ctx.fillStyle='rgba(186,130,132,.50)';
    for(let i=0;i<4;i++){
      const u=(time*(.016+i*.0013)+i*.247)%1;
      const x=w*(.038+i*.04+.008*Math.sin(u*12+i)),y=h*(u*.52-.045);
      ctx.save();ctx.translate(x,y);ctx.rotate(u*5+i);ctx.beginPath();
      ctx.ellipse(0,0,Math.max(1,w*.0020),Math.max(1,h*.0041),0,0,2*Math.PI);
      ctx.fill();ctx.restore();
    }
  }
  const width=Math.max(1,shadowWidth);
  wash(ctx,centerX,floorY,width*.56,Math.max(3,h*.043),'rgba(67,54,39,.24)');
  wash(ctx,centerX,floorY-h*.0015,width*.32,Math.max(2,h*.015),'rgba(59,46,38,.17)');
  ctx.restore();
}
