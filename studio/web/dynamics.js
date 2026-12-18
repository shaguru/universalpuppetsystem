// Mirror studio/src/dynamics.rs. Sample the animation, never elapsed wall time.
export const defaults={spring:false,squash:65,sway:60,settle:16,blur:false,shutter:180}
const clamp=(v,n)=>Math.min(n,Math.max(-n,v))
function drive({pose:p,root,walk}){
 const a=p.angles
 return {root,lift:p.hopPx,bend:Math.min(160,Math.abs(a.leg_lower_l||0)+Math.abs(a.leg_lower_r||0)),
    tilt:(a.hip||0)+(a.torso||0),walk:+walk}
}
function velocity(a,b){
 const [x,y,z]=a.root
 return [clamp((x-b.root[0])/z,90),clamp((y-b.root[1])/z-(a.lift-b.lift),85),
    clamp(a.bend-b.bend,28),clamp(a.tilt-b.tilt,18)]
}
function spring(sample,f,fx,flip,quad){
 const p=sample(f).pose
 let stretch=0,lean=0
 let a=drive(sample(f)),b=drive(sample(f-1)),v=velocity(a,b)
 for(let age=0;age<fx.settle;age++){
   const c=drive(sample(f-age-2)),pv=velocity(b,c)
   const [vx,vy,k,t]=v,[px,py,,pt]=pv
   const stop=Math.max(0,b.walk-a.walk),time=age+1
   const env=Math.exp(-3.8*time/fx.settle)*(1-(time/fx.settle)**3)
   const brake=Math.max(0,Math.abs(px)-Math.abs(vx))
   stretch+=env*Math.sin(time*.84)*((vy-py)*.0024-brake*.0016-k*.0013-stop*.105)
   lean+=env*Math.sin(time*.59)*((vx-px)*(flip?-.118:.118)-(t-pt)*.095-stop*2.3)
   a=b;b=c;v=pv
 }
 const s=Math.min(.14,Math.max(-.16,stretch*fx.squash/100)),l=clamp(lean*fx.sway/100,7)
 if(Math.abs(s)+Math.abs(l)<.00001)return p
 const bone=quad?'head_base':'torso',sy=1+s*(quad?.45:1)
 const [x,y]=p.scales?.[bone]||[1,1]
 const angles={...p.angles,[bone]:(p.angles[bone]||0)+l}
 if(!quad)angles.head_base=(angles.head_base||0)-l*.28
 return {...p,angles,scales:{...p.scales,[bone]:[x/Math.sqrt(sy),y*sy]}}
}

function between(a,b,u){
 const angles={},scales={}
 for(const k in {...a.angles,...b.angles}){
   const x=a.angles[k]||0,y=b.angles[k]||0
   angles[k]=x+(((y-x+180)%360+360)%360-180)*u
 }
 for(const k in {...a.scales,...b.scales}){
   const x=a.scales?.[k]||[1,1],y=b.scales?.[k]||[1,1]
   scales[k]=x.map((v,i)=>v+(y[i]-v)*u)
 }
 return {...a,angles,scales,hopPx:a.hopPx+(b.hopPx-a.hopPx)*u,hipShiftY:a.hipShiftY+(b.hipShiftY-a.hipShiftY)*u}
}

// Reuse two isolated surfaces. Add whole exposures in premultiplied alpha,
// keeping the plate, other actors, and editing guides outside the shutter.
function surface(size){
 const c=document.createElement('canvas')
 c.width=c.height=size
 return c.getContext('2d')
}
const buffers=new Map()
export function drawFX({ctx,draw,rig,b,fx,read,frame,loop=false,xray=false,preview=true,liveBlur=true}){
 const history=new Map()
 function sample(i){
   if(!loop)i=Math.max(i,0)
   if(!history.has(i))history.set(i,read(i))
   return history.get(i)
 }
 const render=(context,p)=>draw(context,rig,b.character,b.view,p,1,xray)
 const at=i=>fx.spring?spring(sample,i,fx,b.flip,rig.kind==='quadruped'):sample(i).pose
 const now=at(frame)
 if(xray||!fx.blur||(preview&&!liveBlur)||(!loop&&frame===0))return render(ctx,now)
 const key=sample(frame),prior=sample(frame-1)
 const [x,y,z]=key.root,[px,py,pz]=prior.root
 const dx=(px-x)/z*(b.flip?-1:1),dy=(py-y)/z,dz=pz/z-1
 if(key.cut!==prior.cut||Math.max(Math.abs(dx),Math.abs(dy))>160||Math.abs(dz)>.2)return render(ctx,now)
 const prev=at(frame-1)
 const steps=preview?2:4
 // Bucket sizes so a zoom or a scale key doesn't churn GPU allocations.
 const pixels=1200*Math.abs(ctx.getTransform().a)
 const size=preview?(pixels<=300?320:pixels<=500?512:768):1200
 if(!buffers.has(size))buffers.set(size,[surface(size),surface(size)])
 const [buffer,sum]=buffers.get(size)
 sum.clearRect(0,0,1200,1200)
 sum.globalCompositeOperation='lighter'
 sum.globalAlpha=1/(steps+1)
 let result
 for(let i=0;i<=steps;i++){
   const u=i*fx.shutter/(360*steps)
   buffer.clearRect(0,0,1200,1200)
   buffer.save()
   buffer.scale(size/1200,size/1200)
   buffer.translate(600+dx*u,1035+dy*u)
   buffer.scale(1+dz*u,1+dz*u)
   buffer.translate(-600,-1035)
   const tf=render(buffer,i?between(now,prev,u):now)
   if(!i)result=tf
   buffer.restore()
   sum.drawImage(buffer.canvas,0,0)
 }
 ctx.drawImage(sum.canvas,0,0,1200,1200)
 return result
}

export function controls($,fill){
 let fx
 function refresh(){
   for(const [key,value] of Object.entries(fx)){
     const input=$('fx_'+key)
     if(input.type==='checkbox')input.checked=value
     else {
       input.value=value;fill(input)
       $(input.id+'_out').textContent=value+(key==='shutter'?'°':key==='settle'?' fr':'%')
     }
   }
   $('fxSpring').disabled=!fx.spring
   $('fxBlur').disabled=!fx.blur
   $('fxMenu').classList.toggle('active',fx.spring||fx.blur)
   $('fxMenu').textContent=fx.spring||fx.blur?'Motion FX •':'Motion FX'
 }
 function load(config={}){
   const next={...defaults}
   for(const k in next){
     if(config[k]===undefined)continue
     const input=$('fx_'+k),v=config[k]
     if(typeof next[k]!==typeof v||typeof v==='number'&&(!Number.isInteger(v)||v<+input.min||v>+input.max))throw Error('Invalid Motion FX setting '+k)
     next[k]=v
   }
   fx=next;refresh()
 }
 load()
 for(const k in defaults){
   $('fx_'+k).oninput=({target})=>{
     fx[k]=target.type==='checkbox'?target.checked:+target.value
     refresh()
   }
 }
 $('fxReset').onclick=()=>load()
 $('fxOptions').addEventListener('keydown',e=>e.stopPropagation())
 return {load,get settings(){return fx},get live(){return $('fxPreview').checked}}
}
