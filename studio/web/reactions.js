// Procedural, resolution-independent drawings shared by preview and CLI.
const tau=2*Math.PI,ink='#312137',white='#fff8de',red='#f14864',gold='#ffcf35',blue='#6ad9ff'
function shape(c,x,y,r,h,color,outline=ink,w=4){
 c.beginPath();c.ellipse(x,y,Math.abs(r),Math.abs(h),0,0,tau);finish(c,color,outline,w)
}
function finish(c,fill,line=ink,w=4){
 if(fill){c.fillStyle=fill;c.fill()}
 if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke()}
}
function star(c,x,y,r,color=gold,n=5,inset=.46){
 c.beginPath()
 for(let i=0;i<n*2;i++){const a=i*Math.PI/n-Math.PI/2,d=i%2?r*inset:r;c.lineTo(x+d*Math.cos(a),y+d*Math.sin(a))}
 c.closePath();finish(c,color)
}
function heart(c,x,y,k){
 c.save();c.translate(x,y);c.scale(k,k);c.beginPath();c.moveTo(0,29)
 c.bezierCurveTo(-80,-22,-14,-49,0,-18);c.bezierCurveTo(14,-49,80,-22,0,29)
 finish(c,red);shape(c,-18,-18,6,4,white,null);c.restore()
}
function stroke(c,pts,color=ink,w=5){
 c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);finish(c,null,color,w)
}
export const effects=['Impact','Speed lines','Dust','Sweat','Pressure','Sparks','Tears','Dizzy stars','Hearts','Steam','Afterimage','Smear','Action arms','Shockwave','Speech','Thought','Streaks','Anger','Surprise','Confetti','Blush','Smoke','Flatten','Rebound','Dramatic rays','Nosebleed','Vein','Anticipation','Lunch box']
// Draft dialogue lives in screen space. Keep a readable text size across
// actors and zooms, preferring the space above a head, then the open side.
export function caption(ctx,e,headX,top,actorWidth){
 ctx.save();ctx.font='bold 23px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
 const lines=[]
 let line=''
 for(const word of String(e.text||'…').slice(0,150).split(/\s+/)){
  const next=line?line+' '+word:word
  if(line&&ctx.measureText(next).width>370){lines.push(line);line=word}
  else line=next
 }
 lines.push(line)
 const half=Math.max(59,Math.min(217,Math.max(...lines.map(l=>ctx.measureText(l).width))/2+24)),h=14+lines.length*14
 const clamp=(x,a,b)=>Math.min(Math.max(x,a),b)
 const dir=headX>640?-1:1,above=top>2*h+58
 const x=clamp(headX+dir*(above?45:actorWidth+half+24),half+16,1264-half)
 const y=clamp(above?top-h-34:top+h+38,h+14,706-h)
 ctx.beginPath();ctx.roundRect(x-half,y-h,half*2,h*2,22);finish(ctx,white,ink,4)
 const ax=clamp(headX-x,-half+26,half-26)
 ctx.beginPath();ctx.moveTo(x+ax-12,y+h-3)
 ctx.lineTo(x+ax+(above?0:-dir*36),y+h+20);ctx.lineTo(x+ax+12,y+h-3)
 ctx.fillStyle=white;ctx.fill();ctx.stroke()
 ctx.fillStyle=ink;lines.forEach((s,i)=>ctx.fillText(s,x,y+28*(i-(lines.length-1)/2),2*half-28))
 ctx.restore()
}
export function drawReaction(c,tf,e,f,flip){
 const t=f/e.length,k=(e.size||100)/100,name=e.name,color=e.color||gold
 const [x,y]=tf.head_base.worldPivot
 c.save();c.translate(x+(e.x||0),y-158+(e.y||0));c.scale(k,k);c.lineJoin='round';c.lineCap='round';c.globalAlpha=Math.min(1,(1-t)*6)
 switch(name){
 case 'Lunch box':{
  // Cartoon reveal pinned to the actor's shoulder with a short overshoot.
  const body=tf.torso?.worldPivot||[x,y+110]
  c.translate(body[0]-x-194,body[1]-y+247)
  const b=1-Math.exp(-f*.24)*Math.cos(f*.54)
  c.rotate(-.18+.05*Math.sin(f*.2));c.scale(b,b)
  const box=(x,y,w,h,r,fill,line=ink)=>{c.beginPath();c.roundRect(x,y,w,h,r);finish(c,fill,line,7)}
  box(-52,-121,104,69,21,'#e44d3c');box(-30,-102,60,42,12,'#ffe3ae')
  box(-124,-62,248,156,28,'#be263b');box(-117,-58,229,134,25,'#ff5841',null)
  box(-133,-78,266,50,18,'#ffb535');box(-109,-68,190,9,4,'#fff1a1',null)
  box(-22,-45,44,43,9,'#89e8e2');star(c,-54,32,31,gold)
  box(51,-92,36,209,3,'#fff0bfaa',null)
  for(const [i,j] of [[-170,38],[-122,-130],[141,-108]])star(c,i,j,17+9*Math.sin(f*.28+i),gold,4)
  break
 }
 case 'Speech':case 'Thought':{
  c.translate(100,-272);if(flip)c.scale(-1,1)
  const msg=String(e.text||'!?').slice(0,65)
  c.font='bold 39px Arial';c.textAlign='center'
  const lines=msg.match(/.{1,24}(?:\s|$)|.{1,24}/gu)||['!?']
  const w=Math.max(98,...lines.map(s=>c.measureText(s).width/2+50)),h=lines.length*27+38
  shape(c,0,0,w,h,white)
  if(name==='Thought'){shape(c,-36,h+12,15,12,white);shape(c,-57,h+39,8,7,white)}
  else{c.beginPath();c.moveTo(-65,h-12);c.lineTo(-88,h+50);c.lineTo(-5,h-6);finish(c,white)}
  c.fillStyle=ink;lines.forEach((s,i)=>c.fillText(s,0,13+(i-(lines.length-1)/2)*44))
  break}
 case 'Hearts':case 'Dizzy stars':case 'Sparks':
  for(let i=0;i<5;i++){const a=i*tau/5+f*.18,r=184*Math.cos(a),v=-224+40*Math.sin(a)-t*55
   if(name==='Hearts')heart(c,r,v,.85+Math.sin(a)*.24);else star(c,r,v,36,color,name==='Sparks'?4:5)}
  break
 case 'Sweat':case 'Tears':case 'Nosebleed':
  for(const s of name==='Tears'?[-1,1]:[1]){
   c.save();c.translate(s*(name==='Sweat'?172:name==='Tears'?82:13),name==='Sweat'?-95+90*t:38+120*t);c.scale(.8,1.1)
   c.beginPath();c.moveTo(0,-46);c.bezierCurveTo(68,54,-66,54,0,-46);finish(c,name==='Nosebleed'?red:blue);shape(c,-7,6,5,8,white,null);c.restore()
  }break
 case 'Blush':for(const s of [-1,1])shape(c,s*112,47,42,17,'#ff7b8188',null);break
 case 'Pressure':case 'Vein':case 'Anger':
  c.translate(145+Math.sin(2*f)*5,-118)
  for(let i=0;i<4;i++){c.rotate(tau/4);c.beginPath();c.moveTo(36,9);c.quadraticCurveTo(9,9,9,36);finish(c,null,white,17);finish(c,null,red,10)}break
 case 'Surprise':for(let i=-1;i<=1;i++){c.save();c.rotate(.32*i);stroke(c,[[0,-205],[0,-264]],ink,27);stroke(c,[[0,-205],[0,-264]],color,17);c.restore()}break
 case 'Shockwave':shape(c,0,375,40+t*410,10+t*65,null,color,18*(1-t));break
 case 'Steam':case 'Dust':case 'Smoke':
  for(let i=0;i<12;i++){
   const r=(i%3+2)*10*(1+t),s=i%2?1:-1
   shape(c,s*((name==='Dust'?76:164)+t*(145+25*Math.sin(i))), (name==='Dust'?375:-62)-t*18*i,r,r*.81,'#fff9edbb','#553d5844',3)
  }break
 case 'Confetti':for(let i=0;i<32;i++){
  c.save();c.translate(Math.sin(i*12)*340,-300+t*650+Math.cos(i)*120);c.rotate(i+f*.23);c.fillStyle=[color,red,blue,white][i%4];c.fillRect(-8,-14,16,28);c.restore()
 }break
 case 'Speed lines':case 'Streaks':case 'Smear':
  for(let i=0;i<13;i++){const y=-165+i*39,v=(f*16+i*51)%160;stroke(c,[[-165-v,y],[-295-v-i%4*38,y]],i%2?color:white,name==='Smear'?20:5)}
  break
 case 'Impact':c.translate(200,96);c.rotate(f*.08);star(c,0,0,110*(1.28-t),color,10);star(c,0,0,56*(1.28-t),white,8);break
 }
 c.restore()
}
export function decorate(ctx,p,draw){
 const e=p.extra?.effects?.find(e=>!e.mute&&p.time>=e.at&&p.time<e.at+e.length&&['Afterimage','Action arms','Dramatic rays','Flatten','Rebound','Anticipation'].includes(e.name))
 if(!e)return draw(p)
 const u=(p.time-e.at)/e.length,v=Math.sin(u*Math.PI)*(e.size||100)/100
 if(e.name==='Dramatic rays'){
  ctx.save();ctx.translate(600,570);ctx.rotate(.3*u)
  for(let i=0;i<24;i++){ctx.rotate(tau/24);ctx.beginPath();ctx.moveTo(120,0);ctx.lineTo(870,0);ctx.lineTo(870,95);finish(ctx,e.color||gold,null)}
  ctx.restore()
 }
 if(e.name==='Afterimage'||e.name==='Action arms'){
  for(let j=3;j>=1;j--){
   ctx.save();ctx.globalAlpha*=.13*(4-j)
   const q={...p,angles:{...p.angles}}
   if(e.name==='Afterimage')ctx.translate(-j*60*v,0)
   else for(const side of ['l','r'])q.angles['arm_upper_'+side]+=(side==='r'?1:-1)*j*29*v
   draw(q);ctx.restore()
  }
 }
 if(['Flatten','Rebound','Anticipation'].includes(e.name)){
  const y=Math.max(.18,1+(e.name==='Flatten'?-.72:e.name==='Rebound'?.36*Math.sin(tau*u):-.22)*v)
  ctx.save();ctx.translate(600,1035);ctx.scale(1/Math.sqrt(y),y);ctx.translate(-600,-1035)
  const tf=draw(p);ctx.restore();return tf
 }
 return draw(p)
}
export function drawFace(c,tf,p,key,asset){
 const n=p.act?.reaction
 if(!n||!['eye','mouth'].includes(key))return false
 c.save();c.translate(...tf.worldPivot);c.rotate(-tf.worldAngleRad);c.scale(...tf.scale)
 const [,,w,h]=asset.bbox;c.translate(w/2-asset.pivot_local[0],h/2-asset.pivot_local[1])
 c.lineCap='round';c.lineJoin='round'
 let replace=false
 if(key==='eye'){
  if(n==='Blush'||n==='Flustered')for(const s of [-1,1])shape(c,s*102,47,44,18,'#ff507c88',null)
  if(n==='Old age')for(const s of [-1,1])for(let j=0;j<3;j++)stroke(c,[[s*93,14*j],[s*122,14*j-6]],ink,3)
  if(['Heart eyes','Money eyes','Dizzy','Sparkles','Tears','Deadpan','Rage','Skeleton','Twitch','Bloodshot','Tiny pupils','Glamour','Squashed'].includes(n)){
   replace=true
   for(const s of [-1,1]){
    c.save();c.translate(w*.34*s,0)
    if(n==='Heart eyes')heart(c,0,0,1.13)
    else if(n==='Deadpan'||n==='Squashed'||(n==='Twitch'&&s===1))stroke(c,[[-25,0],[25,n==='Twitch'?Math.sin(p.time*2)*14:0]],ink,8)
    else if(n==='Dizzy')stroke(c,Array.from({length:54},(_,i)=>[.62*i*Math.cos(i*.35),.62*i*Math.sin(i*.35)]))
    else if(n==='Money eyes'){shape(c,0,0,35,40,gold);c.font='bold 54px Arial';c.fillStyle=ink;c.textAlign='center';c.fillText('$',0,19)}
    else if(n==='Skeleton')shape(c,0,0,34,40,ink)
    else{
     shape(c,0,0,35,42,n==='Bloodshot'?'#ffcccc':white)
     shape(c,0,0,n==='Tiny pupils'?5:21,n==='Tiny pupils'?6:30,n==='Rage'?red:ink)
     if(n==='Sparkles'||n==='Glamour')star(c,0,-2,21,white,4)
     if(n==='Tears')shape(c,0,57,18,26,blue)
     if(n==='Bloodshot')for(const j of [-1,1])stroke(c,[[j*32,-7],[j*26,2],[j*31,12]],red,3)
     if(n==='Rage')stroke(c,[[-s*36,-17],[s*42,-47]],ink,10)
    }
    c.restore()
   }
  }
 }else if(['Grin','Grit','Scream','Tongue','Nervous smile','Puff','Skeleton','Squashed','Flustered','Glamour'].includes(n)){
  replace=true
  if(n==='Puff')for(const s of [-1,1])shape(c,s*60,1,38,28,'#ffad90')
  else if(n==='Nervous smile'||n==='Squashed')stroke(c,[[-41,-9],[-19,4],[0,-5],[23,4],[42,-9]],ink,7)
  else if(n==='Scream'){shape(c,0,13,62,73,'#632239');shape(c,0,48,44,24,red)}
  else if(n==='Glamour'||n==='Flustered')shape(c,0,0,21,15,red)
  else{
   shape(c,0,4,60,22,white)
   if(n==='Tongue')shape(c,0,26,29,30,red)
   else if(n==='Grin')stroke(c,[[-50,1],[0,10],[50,1]])
   else{stroke(c,[[-59,4],[59,4]]);for(let j=-2;j<=2;j++)stroke(c,[[j*18,-12],[j*18,19]],ink,3)}
  }
 }
 c.restore();return replace
}
// A strip mesh in sprite space. Each row shares both vertices with the next.
// Bend is zero at each socket. Width and curvature are independently editable.
export function drawMesh(ctx,img,pivot,mesh){
 const [px,py]=pivot,w=img.width,h=img.height,rows=32
 const edge=i=>{
  const y=h*i/rows,v=clamp01((y-py)/Math.max(1,mesh.length||h-py))
  const wave=Math.sin(Math.PI*v)
  return [wave*mesh.bend,1+wave*mesh.bulge/100]
 }
 for(let i=0;i<rows;i++){
  const [x,s]=edge(i),[x2,s2]=edge(i+1),y=i*h/rows,dy=h/rows
  ctx.save();ctx.translate(x,y-py);ctx.transform(s,0,(x2-x)/dy,1,0,0)
  ctx.drawImage(img,0,y,w,dy,-px,0,w*(s+s2)/(2*s),dy+.45);ctx.restore()
 }
}
const clamp01=x=>Math.max(0,Math.min(1,x))

