// Editable vector recipes, with an embedded PNG snapshot for portable projects.
import {starters} from './starters.js'
const names={eye:'Eyes',mouth:'Mouth',brow:'Eyebrows',head_base:'Face shape',hair_front:'Front hair',hair_back:'Back hair',headgear:'Headwear',eyewear:'Glasses',beard:'Facial hair',prop:'Hand prop',back_acc:'Back accessory',hand:'Hands',foot:'Shoes',torso:'Shirt',hip:'Waist',background:'Background',plane:'Scenery'}
const types=['Select','Ellipse','Box','Star','Pen','Polygon','Pivot']
const sizes={eye:[260,100],mouth:[160,100],brow:[240,75],prop:[210,280],hand:[128,128],foot:[180,140],torso:[300,230],hip:[320,180],background:[1280,720],plane:[1280,720]}
export const assets=new Map()
const pictures=new Map()
const isPng=s=>typeof s==='string'&&/^data:image\/png;base64,/.test(s)&&s.length<14000000
export function check(a){
 if(!a||!Object.hasOwn(names,a.slot)||!/^draw_[a-f0-9-]+$/.test(a.slug)||!isPng(a.png)||typeof a.name!=='string'||!Array.isArray(a.shapes)||a.shapes.length>500||!Array.isArray(a.pivot)||a.pivot.length!==2||!a.pivot.every(n=>Number.isFinite(n)&&n>=0&&n<=1))throw Error('Choose an Art Studio asset')
 for(const p of a.shapes){
  if(!['Image','Pen','Polygon','Ellipse','Star','Box'].includes(p.kind)||p.w<=0||p.h<=0||p.kind==='Image'&&!isPng(p.image)||!['stroke','fill','end'].every(k=>/^#[0-9a-f]{6}$/i.test(p[k]))||!['x','y','w','h','angle','line','opacity'].every(k=>Number.isFinite(p[k])&&Math.abs(p[k])<8192)||p.image&&!isPng(p.image)||p.points&&(!Array.isArray(p.points)||p.points.length>20000||p.points.some(q=>!Array.isArray(q)||q.length!==2||q.some(n=>!Number.isFinite(n)))))throw Error('Invalid shape')
 }
 return a
}
function storage(mode,operation){
 return new Promise((ok,fail)=>{
  const req=indexedDB.open('PuppetArt',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('library',{keyPath:'slug'})
  req.onerror=()=>fail(req.error)
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('library',mode)
   const result=operation(tx.objectStore('library'))
   tx.oncomplete=()=>{db.close();ok(result.result)}
   tx.onabort=()=>fail(tx.error)
  }
 })
}
export function download(data,name){
 const a=document.createElement('a')
 a.download=name;a.href=typeof data==='string'?data:URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
 a.click();if(a.href.startsWith('blob:'))setTimeout(()=>URL.revokeObjectURL(a.href),15000)
}
export async function decode(s){
 if(!isPng(s))throw Error('Invalid embedded art')
 if(!pictures.has(s)){const im=new Image();im.src=s;await im.decode();pictures.set(s,im)}
 return pictures.get(s)
}
export function sourceArt(a,view,target){
 const ref=structuredClone(target.views[view]),bones=ref.bones,k=a.slot
 const targets=['foot','hand'].includes(k)?[k+'_l',k+'_r']:[k]
 for(const id of targets){
  const sw=ref.switches[id],prop=id==='prop'
  const n=prop?'prop_studio':id
  if(prop)for(const key in bones)if(bones[key].is_prop)delete bones[key]
  const parent=prop?'hand_l':id==='back_acc'?'torso':'head_base'
  const base=bones[parent]
  const bone=bones[n]||{...structuredClone(base),parent,id:n,socket_radius:0,length:0,weld_group:null,is_prop:prop,default_on:true,angle_limits_deg:null}
  const old=sw?sw.variants[sw.default]:bones[n]?.sprite
  const [w,h]=sizes[k]||[440,365]
  const box=old?.bbox||[0,0,w,h]
  const ratio=k==='prop'?1:Math.min(box[2]/w,box[3]/h)
  const W=w*ratio,H=h*ratio
  const x=old?old.pivot_local[0]-box[2]*.5:k==='prop'?0:0
  const y=old?old.pivot_local[1]-box[3]*.5:k==='headgear'?270:({eyewear:150,beard:55,hair_front:185,hair_back:125}[k]||0)
  const sprite={bbox:[0,0,W,H],pivot_local:[x+W*a.pivot[0],y+H*a.pivot[1]],composite:view==='three_quarter'&&isPng(a.three)?a.three:a.png}
  if(sw){
   const variant=Object.hasOwn(sw.variants,a.variant)?a.variant:sw.default
   // Only substitute the requested pose. Retain blinks, visemes and grip shapes.
   sw.variants[variant]=sprite
   if(k==='eye'&&variant==='eye_open')sw.default=variant
   if(bones[n])bones[n].sprite=sw.variants[sw.default]
  }else{bone.sprite=sprite;bones[n]=bone}
 }
 return ref
}
export async function setupArt(open,apply,report){
 try{for(const a of await storage('readonly',s=>s.getAll()))assets.set(a.slug,check(a))}catch{report('Art library unavailable. Export your recipes before closing.')}
 const d=document.createElement('dialog')
 d.id='artBoard'
 d.innerHTML=`<header><strong>Art Studio</strong><input id="artName" maxlength="60" aria-label="Part name"><select id="artSlot" aria-label="Part type"></select><select id="artPose" aria-label="Substitution"></select><button id="artNew">New</button><button id="artSave" class="prime">Save copy</button><button id="artUse">Save & use</button><button id="artClose" aria-label="Close Art Studio">✕</button></header>
 <main><aside><strong>Art library</strong><input type="search" id="artFind" placeholder="Filter library"><div id="artAssets"></div><button id="artRemove">Remove selected from library</button><button id="artExamples">Add starter set</button><button id="artImport">Open part file</button><button id="artPack">Export library</button><input type="file" accept=".json" id="artFile" hidden></aside>
 <section><nav id="artTools"></nav><div id="artPad"><canvas></canvas></div><footer><button id="artUndo">↶</button><button id="artRedo">↷</button><button id="artImage">Place PNG / SVG</button><input id="artPick" type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden><button id="artPng">PNG</button><button id="artSvg" title="Vector shapes and embedded image layers">SVG</button><button id="artRecipe">Part file</button></footer><p id="artHint" role="status"></p></section>
 <aside><strong>Appearance</strong><div id="artStyle"></div><strong>Layers</strong><div id="artLayers"></div><footer><button id="artUp">↑</button><button id="artDown">↓</button><button id="artCopy">Copy</button><button id="artMirror" title="Reflect a copy across the artboard">Mirror</button><button id="artDelete">Delete</button></footer>
 <button id="artAngle">Attach ¾ view PNG</button><input type="file" accept="image/png" id="artThird" hidden></aside></main>`
 document.body.append(d)
 const $=id=>d.querySelector('#art'+id),canvas=d.querySelector('canvas'),c=canvas.getContext('2d')
 const say=msg=>$('Hint').textContent=msg
 let doc,sel,tool,undo=[],redo=[],drag,callback
 const clone=structuredClone,shape=()=>doc.shapes[sel]
 const style={fill:'#58cacc',end:'#3169c9',stroke:'#30213b',gradient:'Vertical',line:5,opacity:100,angle:0}
 for(const k in names)$('Slot').add(new Option(names[k],k))
 function history(){undo.push(clone(doc));if(undo.length>60)undo.shift();redo=[]}
 const button=(parent,name,click)=>{const b=document.createElement('button');b.textContent=name;b.onclick=click;parent.append(b);return b}
 function setTool(t){
  tool=t
  for(const b of $('Tools').children)b.classList.toggle('chosen',b.textContent===t)
  say(({Select:'Drag a shape. Drag its lower corner to resize.',Polygon:'Click points. Double-click the last point to finish.',Pivot:'Click to place the socket or grip point.',Pen:'Drag to draw a freehand stroke.'})[t]||'Drag on the artboard to draw. Colors apply to the selected shape.')
 }
 for(const t of types)button($('Tools'),t,()=>{drag=null;setTool(t)})
 let boardW,boardH
 function fit(){
  const s=Math.min(($('Pad').clientWidth-25)/boardW,($('Pad').clientHeight-25)/boardH)
  if(s>0){canvas.style.width=s*boardW+'px';canvas.style.height=s*boardH+'px'}
 }
 new ResizeObserver(fit).observe($('Pad'))
 function resize(){
  const [w,h]=sizes[doc.slot]||[440,365]
  boardW=w;boardH=h
  const density=w<800?3:1
  canvas.width=w*density;canvas.height=h*density;c.scale(density,density)
  canvas.style.aspectRatio=w+'/'+h;fit()
  $('Slot').value=doc.slot
  const variants={eye:'open half closed happy angry shocked',brow:'neutral sad angry',mouth:'rest smile a ei o u fv shout frown mbp cdgk l wq soft',hand:'open fist grip point'}[doc.slot]
  $('Pose').hidden=!variants
  $('Pose').replaceChildren(...(variants||'').split(' ').map(k=>new Option(k,doc.slot+'_'+k)))
  if(doc.variant)$('Pose').value=doc.variant
  doc.variant=$('Pose').value
  $('Angle').textContent=doc.three?'Replace ¾ view PNG':'Attach ¾ view PNG'
 }
 function load(a){
  doc=clone(a);delete doc.unlisted;sel=doc.shapes.length-1;resize();$('Name').value=doc.name;setTool('Select');update()
 }
 function fresh(k='eye'){
  undo=[];redo=[]
  load({slot:k,name:'New '+names[k].toLowerCase(),pivot:k==='prop'?[.5,.82]:[.5,.5],shapes:[]})
  setTool('Ellipse')
 }
 function paint(p){
  c.save();c.translate(p.x+p.w/2,p.y+p.h/2);c.rotate(p.angle*Math.PI/180);c.translate(-p.w/2,-p.h/2)
  c.globalAlpha=p.opacity/100;c.lineJoin=c.lineCap='round'
  if(p.kind==='Image'){
   if(p.reverse){c.translate(p.w,0);c.scale(-1,1)}
   if(pictures.has(p.image))c.drawImage(pictures.get(p.image),0,0,p.w,p.h)
  }else{
   c.beginPath()
   if(p.kind==='Ellipse')c.ellipse(p.w/2,p.h/2,p.w/2,p.h/2,0,0,2*Math.PI)
   if(p.kind==='Box')c.roundRect(0,0,p.w,p.h,Math.min(12,p.w/3,p.h/3))
   if(p.kind==='Star')for(let j=0;j<10;j++){const a=j*Math.PI/5,r=j%2?.22:.5;c.lineTo(p.w*(.5+r*Math.sin(a)),p.h*(.5-r*Math.cos(a)))}
   for(const [x,y] of p.points||[])c.lineTo(x*p.w,y*p.h)
   if(p.kind!=='Pen'){
    c.closePath();let fill=p.fill
    if(p.gradient!=='Flat'){
     fill=p.gradient==='Radial'?c.createRadialGradient(.38*p.w,.27*p.h,0,p.w/2,p.h/2,Math.max(1,p.w,p.h)*.61):c.createLinearGradient(0,0,p.gradient==='Horizontal'?p.w:0,p.gradient==='Horizontal'?0:p.h)
     fill.addColorStop(0,p.fill);fill.addColorStop(1,p.end)
    }
    c.fillStyle=fill;c.fill()
   }
   if(p.line){c.strokeStyle=p.stroke;c.lineWidth=p.line;c.stroke()}
  }
  c.restore()
 }
 function draw(guides=true){
  c.clearRect(0,0,boardW,boardH);doc.shapes.forEach(paint)
  if(!guides)return
  const k=boardW/510,p=shape()
  if(p){
   c.save();c.strokeStyle='#1678ff';c.lineWidth=1.5*k;c.setLineDash([5*k,3*k]);c.strokeRect(p.x,p.y,p.w,p.h)
   c.fillStyle='#1678ff';c.fillRect(p.x+p.w-5*k,p.y+p.h-5*k,10*k,10*k);c.restore()
  }
  c.save();c.translate(doc.pivot[0]*boardW,doc.pivot[1]*boardH);c.scale(k,k);c.beginPath();c.arc(0,0,7,0,7);c.moveTo(-13,0);c.lineTo(13,0);c.moveTo(0,-13);c.lineTo(0,13);c.strokeStyle='#fff';c.lineWidth=4;c.stroke();c.strokeStyle='#ee3864';c.lineWidth=2;c.stroke();c.restore()
 }
 function update(){
  draw();$('Style').replaceChildren()
  for(const [k,label,type] of [['fill','Fill','color'],['end','End','color'],['stroke','Stroke','color'],['gradient','Gradient','select'],['line','Width','number'],['opacity','Opacity','number'],['angle','Angle','number']]){
   const l=document.createElement('label'),input=document.createElement(type==='select'?'select':'input')
   if(type==='select')for(const s of ['Flat','Vertical','Horizontal','Radial'])input.add(new Option(s,s))
   else input.type=type
   input.value=(shape()||style)[k];input.onfocus=history
   input.oninput=()=>{const val=type==='number'?Math.min(k==='angle'?360:100,Math.max(k==='angle'?-360:0,+input.value)):input.value;style[k]=val;if(shape())shape()[k]=val;draw()}
   l.append(label,input);$('Style').append(l)
  }
  $('Layers').replaceChildren()
  doc.shapes.forEach((p,i)=>button($('Layers'),(i+1)+' · '+p.kind,()=>{sel=i;setTool('Select');update()}).classList.toggle('chosen',i===sel))
  $('Undo').disabled=!undo.length;$('Redo').disabled=!redo.length
 }
 const point=e=>{const r=canvas.getBoundingClientRect();return [Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*boardW,Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))*boardH]}
 function path(p,pts){
  const xs=pts.map(a=>a[0]),ys=pts.map(a=>a[1])
  p.x=Math.min(...xs);p.y=Math.min(...ys);p.w=Math.max(1,Math.max(...xs)-p.x);p.h=Math.max(1,Math.max(...ys)-p.y)
  p.points=pts.map(([x,y])=>[(x-p.x)/p.w,(y-p.y)/p.h])
 }
 canvas.onpointerdown=e=>{
  const [x,y]=point(e)
  if(tool==='Polygon'&&drag){drag.points.push([x,y]);path(shape(),drag.points);draw();return}
  history()
  if(tool==='Pivot'){doc.pivot=[x/boardW,y/boardH];update();return}
  if(tool==='Select'){
   const p=shape(),size=p&&Math.hypot(x-p.x-p.w,y-p.y-p.h)<boardW/38
   if(!size)sel=doc.shapes.findLastIndex(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h)
   drag=shape()?{x,y,old:clone(shape()),size}:null
  }else{
   sel=doc.shapes.push({...style,kind:tool,x,y,w:1,h:1})-1;drag={x,y,points:[[x,y]]}
  }
  if(tool!=='Polygon')canvas.setPointerCapture(e.pointerId)
  update()
 }
 canvas.onpointermove=e=>{
  if(!drag||tool==='Polygon')return
  const [x,y]=point(e),p=shape(),dx=x-drag.x,dy=y-drag.y
  if(drag.old){
   if(drag.size){p.w=Math.max(2,drag.old.w+dx);p.h=Math.max(2,drag.old.h+dy)}
   else{p.x=drag.old.x+dx;p.y=drag.old.y+dy}
  }else if(tool==='Pen'){
   if(drag.points.length<4000)drag.points.push([x,y]);path(p,drag.points)
  }else Object.assign(p,{x:Math.min(x,drag.x),y:Math.min(y,drag.y),w:Math.max(1,Math.abs(dx)),h:Math.max(1,Math.abs(dy))})
  draw()
 }
 canvas.onlostpointercapture=()=>{drag=null;update()}
 canvas.ondblclick=()=>{drag=null;setTool('Select');update()}
 $('Slot').onchange=e=>{
  history();const w=boardW,h=boardH;doc.slot=e.target.value;if(!doc.shapes.length)doc.pivot=doc.slot==='prop'?[.5,.82]:[.5,.5];delete doc.variant;resize()
  for(const p of doc.shapes){p.x*=boardW/w;p.w*=boardW/w;p.y*=boardH/h;p.h*=boardH/h}
  update()
 }
 $('Pose').onchange=()=>doc.variant=$('Pose').value
 $('Name').oninput=()=>doc.name=$('Name').value
 for(const [key,dir] of [['Up',1],['Down',-1],['Copy',0],['Delete',null]])$(key).onclick=()=>{
  const p=shape();if(!p)return
  history();drag=null
  if(dir===null){doc.shapes.splice(sel,1);sel=Math.min(sel,doc.shapes.length-1)}
  else if(!dir)sel=doc.shapes.push({...clone(p),x:p.x+10,y:p.y+8})-1
  else if(doc.shapes[sel+dir]){doc.shapes.splice(sel,1);sel+=dir;doc.shapes.splice(sel,0,p)}
  update()
 }
 function restore(from,to){if(from.length){drag=null;to.push(doc);load(from.pop())}}
 $('Undo').onclick=()=>restore(undo,redo);$('Redo').onclick=()=>restore(redo,undo)
 $('Mirror').onclick=()=>{
  if(!shape())return
  history()
  const q=clone(shape());q.x=boardW-q.x-q.w;q.angle=-q.angle
  if(q.points)q.points=q.points.map(([x,y])=>[1-x,y])
  if(q.kind==='Image')q.reverse=!q.reverse
  sel=doc.shapes.push(q)-1;update()
 }
 $('New').onclick=()=>{if(!doc.shapes.length||confirm('Start a new part? Save anything you want to keep first.'))fresh(doc.slot)}
 $('Close').onclick=()=>d.close()
 $('Image').onclick=()=>$('Pick').click();$('Angle').onclick=()=>$('Third').click()
 for(const k of ['Pick','Third'])$(k).onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return
  const url=URL.createObjectURL(file)
  try{
   const im=new Image();im.src=url;await im.decode()
   const s=Math.min(boardW/im.width,boardH/im.height),c=document.createElement('canvas')
   c.width=Math.max(1,im.width*s);c.height=Math.max(1,im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height)
   const image=c.toDataURL();await decode(image);history()
   if(k==='Third'){doc.three=image;resize()}
   else sel=doc.shapes.push({...style,kind:'Image',image,x:(boardW-c.width)/2,y:(boardH-c.height)/2,w:c.width,h:c.height})-1
   setTool('Select');update()
  }catch{say('Use a valid PNG, SVG, JPEG or WebP image.')}finally{URL.revokeObjectURL(url)}
 }
 function asset(){
  draw(false)
  const out=document.createElement('canvas');out.width=boardW;out.height=boardH
  const g=out.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(canvas,0,0,boardW,boardH)
  const png=out.toDataURL();draw()
  return check({...clone(doc),name:doc.name||'Untitled',slug:'draw_'+crypto.randomUUID(),png})
 }
 function list(){
  $('Assets').replaceChildren()
  for(const a of [...assets.values()].reverse()){
   if(a.unlisted||!(a.name+' '+names[a.slot]).toLowerCase().includes($('Find').value.toLowerCase()))continue
   const b=button($('Assets'),a.name,async()=>{for(const p of a.shapes)if(p.image)await decode(p.image);undo=[];redo=[];load(a)})
   const im=new Image();im.src=a.png;b.prepend(im);b.title=names[a.slot]
  }
 }
 async function save(use){
  try{
   if(!doc.shapes.length)throw Error('Draw or place an image first.')
   const a=asset(),same=use&&assets.get(doc.slug)
   if(same&&same.name===a.name&&same.slot===a.slot&&same.variant===a.variant&&same.three===a.three&&JSON.stringify(same.shapes)===JSON.stringify(a.shapes)&&JSON.stringify(same.pivot)===JSON.stringify(a.pivot))a.slug=same.slug
   await storage('readwrite',s=>s.put(a));assets.set(a.slug,a);doc.slug=a.slug;list()
   if(use){
    if(callback&&!['plane','background'].includes(a.slot))callback(a)
    else await apply(a)
    d.close()
   }else say('Saved in this browser. Export a part file to share with your team.')
  }catch(e){say(e.message)}
 }
 $('Remove').onclick=async()=>{
  if(!assets.has(doc.slug))return say('Select a saved part from the library.')
  if(!confirm('Remove this library entry? Export a part file first if you need a backup.'))return
  try{
   await storage('readwrite',s=>s.delete(doc.slug))
   // Retain the current drawing for open Creator recipes until this page closes.
   assets.get(doc.slug).unlisted=true;delete doc.slug;list()
   say('Removed. Save the drawing again to restore a copy.')
  }catch(e){say(e.message)}
 }
 $('Examples').onclick=async()=>{
  const old=doc,keep=sel,mode=tool
  try{
   const added=[]
   for(const [i,part] of starters.entries()){
    load({pivot:[.5,.5],...part})
    const entry={...asset(),slug:'draw_00000000-0000-0000-0000-00000000000'+i}
    added.push(entry)
   }
   if(old.shapes.length){load(old);sel=keep;setTool(mode);update()}
   else load(added[0])
   for(const a of added){assets.set(a.slug,a);await storage('readwrite',s=>s.put(a))}
   $('Find').value='';list();say('Select a starter in the library. Save a copy to keep your edits.')
  }catch(e){load(old);say(e.message)}
 }
 $('Find').oninput=list;$('Save').onclick=()=>save(false);$('Use').onclick=()=>save(true)
 $('Png').onclick=()=>download(asset().png,doc.name+'.png')
 $('Svg').onclick=()=>{
  try{
   const a=asset(),w=boardW,h=boardH
   const el=(tag,attrs,parent)=>{
    const node=document.createElementNS('http://www.w3.org/2000/svg',tag)
    for(const [key,v] of Object.entries(attrs))node.setAttribute(key,v)
    parent?.append(node);return node
   }
   const svg=el('svg',{width:w,height:h,viewBox:[0,0,w,h],'data-pivot':a.pivot.join(' ')})
   const defs=el('defs',{},svg)
   a.shapes.forEach((p,i)=>{
    const {x,y,w,h,kind,angle,opacity}=p
    const g=el('g',{transform:'translate('+x+' '+y+') rotate('+angle+' '+w/2+' '+h/2+')',opacity:opacity/100},svg)
    if(kind==='Image'){el('image',{transform:p.reverse?'translate('+w+' 0) scale(-1 1)':'scale(1)',width:w,height:h,href:p.image,preserveAspectRatio:'none'},g);return}
    let fill=kind==='Pen'?'none':p.fill
    if(fill!=='none'&&p.gradient!=='Flat'){
     const radial=p.gradient==='Radial',hor=p.gradient==='Horizontal'
     const coords=radial?{cx:w/2,cy:h/2,fx:w*.38,fy:h*.27,r:Math.max(1,w,h)*.61}:{x1:0,y1:0,x2:hor?w:0,y2:hor?0:h}
     const color=el(radial?'radialGradient':'linearGradient',{id:'paint'+i,gradientUnits:'userSpaceOnUse',...coords},defs)
     el('stop',{offset:0,'stop-color':p.fill},color);el('stop',{offset:1,'stop-color':p.end},color);fill='url(#paint'+i+')'
    }
    const attr={fill,stroke:p.line?p.stroke:'none','stroke-width':p.line,'stroke-linecap':'round','stroke-linejoin':'round'}
    if(kind==='Ellipse')el('ellipse',{...attr,cx:w/2,cy:h/2,rx:w/2,ry:h/2},g)
    else if(kind==='Box')el('rect',{...attr,width:w,height:h,rx:Math.min(12,w/3,h/3)},g)
    else{
     const points=kind==='Star'?Array.from({length:10},(_,j)=>{const t=j*Math.PI/5,r=j%2?.22:.5;return [.5+r*Math.sin(t),.5-r*Math.cos(t)]}):p.points||[]
     el(kind==='Pen'?'polyline':'polygon',{...attr,points:points.map(([u,v])=>[w*u,h*v].join(',')).join(' ')},g)
    }
   })
   download(URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'})),doc.name+'.svg')
  }catch(e){say(e.message)}
 }
 $('Recipe').onclick=()=>download(asset(),doc.name+'.part.json')
 $('Pack').onclick=()=>download([...assets.values()].filter(a=>!a.unlisted),'Studio-library.json')
 $('Import').onclick=()=>$('File').click()
 $('File').onchange=async e=>{
  try{
   const a=JSON.parse(await e.target.files[0].text())
   for(const item of (Array.isArray(a)?a:[a]).map(check)){
    item.slug='draw_'+crypto.randomUUID();await storage('readwrite',s=>s.put(item));assets.set(item.slug,item)
   }
   list();$('Assets').firstElementChild?.click()
  }catch(err){say(err.message)}finally{e.target.value=''}
 }
 d.onkeydown=e=>{e.stopPropagation();if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();$('Undo').click()}}
 function launch(slot='eye',cb){
  callback=cb;drag=null;$('Find').value='';list()
  if(!doc||cb)fresh(Object.hasOwn(names,slot)?slot:'eye')
  d.showModal()
 }
 open.onclick=()=>launch()
 return launch
}
