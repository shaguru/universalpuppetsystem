// View-only transform, in projected camera pixels. Never serialized in the scene.
export function workspaceView($,getActors){
 const canvas=$('stageCanvas'),bar=$('viewTools'),lost=$('lostActor')
 const config={zoom:.78,cx:640,cy:360,camera:false,pan:false}
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
 let last,drag
 function update(){
  for(const [id,on] of [['workView',!config.camera],['cameraView',config.camera],['panView',config.pan]])$(id).setAttribute('aria-pressed',String(on))
  $('viewReset').textContent=Math.round(100*(config.camera?1:config.zoom))+'%'
  canvas.classList.toggle('panning',config.pan)
  $('viewMinus').disabled=!config.camera&&config.zoom<=.01
  $('viewPlus').disabled=!config.camera&&config.zoom>=6
 }
 function setCamera(on){
  config.camera=on;config.pan=false;update()
 }
 function reset(){
  Object.assign(config,{zoom:.78,cx:640,cy:360})
  setCamera(false)
 }
 function layout(w,h,clean){
  const camera=config.camera||clean,base=Math.min(w/1280,h/720)
  const k=base*(camera?1:config.zoom)
  last={w,h,k,left:w/2-k*(camera?640:config.cx),top:h/2-k*(camera?360:config.cy),camera,base}
  return last
 }
 function zoom(factor,offsetX=0,offsetY=0){
  if(!last)return
  const {w,h,k,left,top,base}=last
  config.zoom=clamp((k/base)*factor,.01,6)
  config.cx=(w/2+offsetX-left)/k-offsetX/(config.zoom*base)
  config.cy=(h/2+offsetY-top)/k-offsetY/(config.zoom*base)
  setCamera(false)
 }
 function bounds(a,cam){
  const [x,y,z]=a.root,top=y-a.height*z,rad=(cam?.roll||0)*Math.PI/180
  const dx=Math.cos(rad)*(cam?.z||1),dy=Math.sin(rad)*(cam?.z||1)
  const cx=x-(cam?.x??640),cy=(y+top)/2-(cam?.y??360)
  const midX=640+cx*dx-cy*dy,midY=360+cx*dy+cy*dx
  const ux=Math.abs(dx)*350*z+Math.abs(dy)*a.height*z*.57
  const uy=Math.abs(dy)*350*z+Math.abs(dx)*a.height*z*.57
  return {midX,midY,l:midX-ux,r:midX+ux,t:midY-uy,b:midY+uy}
 }
 function fit(all){
  if(!last)return
  const {w,h,base,cam}=last
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  if(all){l=0;r=1280;t=0;b=720}
  for(const a of getActors()){
   if(!all&&!a.selected)continue
   const box=bounds(a,cam)
   l=Math.min(l,box.l);r=Math.max(r,box.r);t=Math.min(t,box.t);b=Math.max(b,box.b)
  }
  if(!Number.isFinite(l))return
  config.zoom=clamp(.86*Math.min(w/(r-l),h/(b-t))/base,.01,all?.9:2)
  config.cx=(l+r)/2;config.cy=(t+b)/2
  setCamera(false)
 }
 function overlay(ctx,v,cam,playing){
  v.cam=cam
  const {k,w,h,top,left,camera}=v
  const x=left+1280*k
  if(!camera){
   ctx.save()
   ctx.beginPath();ctx.rect(0,0,w,h);ctx.rect(left,top,1280*k,720*k)
   ctx.fillStyle='rgba(17,24,39,.23)';ctx.fill('evenodd')
   ctx.strokeStyle='#101926';ctx.lineWidth=3;ctx.strokeRect(left,top,1280*k,720*k)
   ctx.strokeStyle='#ffdc70';ctx.lineWidth=1.4;ctx.strokeRect(left,top,1280*k,720*k)
   if(top>19&&left<w&&x>0){
    ctx.fillStyle='#ffdc70';ctx.font='600 10px Segoe UI, sans-serif'
    ctx.fillText('CAMERA  •  1280 × 720',Math.max(6,left),top-6)
   }
   ctx.restore()
  }
  const a=!camera&&!playing&&getActors().find(a=>a.selected)
  if(!a){if(!lost.hidden)lost.hidden=true;return}
  const {midX,midY}=bounds(a,cam),px=left+k*midX,py=top+k*midY
  const out=px<0||px>w||py<0||py>h
  if(lost.hidden===out)lost.hidden=!out
  if(out){
   const text=(px<0?'← ':px>w?'→ ':py<0?'↑ ':'↓ ')+'Find '+a.name
   if(lost.textContent!==text)lost.textContent=text
   lost.style.left=clamp(px,Math.min(w/2,97),Math.max(w/2,w-97))+'px'
   lost.style.top=clamp(py,22,h-22)+'px'
  }
 }
 $('viewMinus').onclick=()=>zoom(.8)
 $('viewPlus').onclick=()=>zoom(1.25)
 $('viewReset').onclick=reset
 $('cameraView').onclick=()=>setCamera(true)
 $('workView').onclick=()=>setCamera(false)
 $('fitActors').onclick=()=>fit(true)
 $('findActor').onclick=lost.onclick=()=>fit(false)
 $('panView').onclick=()=>{
  if(config.camera)reset()
  config.pan=!config.pan;update()
 }
 canvas.addEventListener('wheel',e=>{
  if(bar.hidden||!last||e.ctrlKey||e.metaKey||drag||canvas.closest('.cleanPreview'))return
  e.preventDefault()
  const r=canvas.getBoundingClientRect()
  zoom(Math.exp(-clamp(e.deltaY*(e.deltaMode?20:1),-200,200)*.002),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
 },{passive:false})
 canvas.addEventListener('pointerdown',e=>{
  if(bar.hidden||!last||drag||!(config.pan||e.button===1)||canvas.closest('.cleanPreview'))return
  e.stopImmediatePropagation();e.preventDefault()
  if(config.camera){Object.assign(config,{cx:640,cy:360,zoom:1});setCamera(false)}
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:config.cx,cy:config.cy,k:last.k}
  canvas.setPointerCapture(e.pointerId)
 },true)
 canvas.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return
  e.stopImmediatePropagation()
  config.cx=drag.cx-(e.clientX-drag.x)/drag.k;config.cy=drag.cy-(e.clientY-drag.y)/drag.k
 },true)
 canvas.addEventListener('lostpointercapture',()=>drag=null)
 function shortcut(k){
  if(bar.hidden)return false
  if(k==='v')setCamera(!config.camera)
  else if(k==='a')fit(true)
  else if(k==='h')fit(false)
  else if(k==='0')reset()
  else if(k==='escape'&&config.pan)setCamera(false)
  else return false
  return true
 }
 function enable(on){bar.hidden=!on;lost.hidden=true;reset()}
 update()
 return {layout,overlay,enable,shortcut,edit:()=>setCamera(false)}
}
