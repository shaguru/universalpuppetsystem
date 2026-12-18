// Scene production engine. No DOM or transport clock dependencies.
import {sourceFrame,voiceAt} from './timeline.js'
import {drawFX} from './dynamics.js'
import {caption,decorate,drawReaction,drawFace,drawMesh} from './reactions.js'
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const pi=Math.PI,rad=pi/180,lerp=(a,b,t)=>a+(b-a)*t
export const curves=['smooth','linear','hold','in','out','bezier','snap','overshoot','bounce','elastic','anticipate','spring']
export function ease(t,style='smooth',handles=[.15,.85]){
 t=clamp(t,0,1)
 if(!t||t===1)return t
 const a=1-t
 switch(style){
 case 'linear':return t
 case 'hold':return 0
 case 'in':return t*t*t
 case 'out':return 1-a**3
 case 'bezier':return 3*t*a*a*handles[0]+3*t*t*a*handles[1]+t**3
 case 'snap':return 1-a**7*Math.cos(10*t)
 case 'overshoot':return 1+1.7*a*a-2.7*a**3
 case 'anticipate':return t*t*(2.7*t-1.7)
 case 'bounce':return 1-a*a*Math.abs(Math.cos(10*t))
 case 'elastic':return 1-a**4*Math.cos(17*t)
 case 'spring':return 1-a**3*Math.cos(9*t)
 default:return t*t*(3-2*t)
 }
}
export function value(keys,f,def,style='smooth',handles){
 let start
 for(const k in keys){
  if(+k>f){
   if(start==null)return def
   const x=keys[start],y=keys[k]
   if(typeof x!=='number'||typeof y!=='number')return x
   const override=typeof style==='object'&&style?.segments?.[start]
   return lerp(x,y,ease((f-start)/(k-start),override?.ease||style?.ease||style,override?.handles||handles))
  }
  start=+k
 }
 return start==null?def:keys[start]
}
export function rootAt(t,when){
 const d=t.direction||{},f=sourceFrame(t,when)
 return ['x','y','scale'].map((k,i)=>clamp(value(t.root?.[k],f,[640,630,.455][i],d,d.handles),[-2560,-1440,.1][i],[3840,2160,2][i]))
}
export const masks={'Upper body':/^(arm_|hand_|torso|head_base)/,'Arms':/^(arm_|hand_)/,'Left arm':/^(arm_|hand_).*_?l$/,'Right arm':/^(arm_|hand_).*_?r$/,'Legs':/^(leg_|foot_)/,'Head':/^head_base$/,'Torso':/^(torso|hip)$/,'Face':/^(eye|mouth|brow)$/,'All':/.*/}
const profile={energy:100,confidence:50,bounce:100,weight:50,gesture:100,nerves:0,blink:0,exaggerate:100}
export const profiles={Neutral:profile,Shy:{...profile,energy:74,gesture:55,nerves:52,confidence:15,blink:65},Boss:{...profile,energy:115,gesture:132,confidence:95,bounce:63,weight:85,blink:26},'Bouncy kid':{...profile,energy:138,gesture:125,bounce:155,confidence:65,weight:18,blink:56,exaggerate:120},Sleepy:{...profile,energy:50,weight:94,confidence:34,bounce:55,gesture:65,blink:20},Diva:{...profile,confidence:95,exaggerate:140,gesture:140,bounce:120,blink:80}}
export const faceKeys=['turn','nod','gazeX','gazeY','joy','anger','fear','size','smile','lean','crouch','breath','roundness','clench']
export const cues=['Blink','Eyebrow','Suspicious','Laugh','Angry','Shock','Point','Shrug','Facepalm','Neutral','Heart eyes','Money eyes','Dizzy','Sparkles','Tears','Deadpan','Grin','Grit','Scream','Blush','Puff','Tongue','Skeleton','Old age','Glamour','Squashed','Flustered','Rage','Twitch','Bloodshot','Tiny pupils','Nervous smile']
export const links=['None','Speed → swing','Speed → lean','Voice → exaggerate','Anger → shake','Fear → tremble','Lift → hair','Speed → blur']
const on=(item,f)=>!item.mute&&f>=item.at&&f<item.at+item.length
function projectPoint([x,y,z],b,[u,v]){return [x+(u-600)*z*(b.flip?-1:1),y+(v-1035)*z]}
export function localPoint([x,y,z],b,[u,v]){return [600+(u-x)/z*(b.flip?-1:1),1035+(v-y)/z]}
function controls(d,f){
 const c={}
 for(const k of faceKeys)c[k]=clamp(value(d.keys?.[k],f,0,d,d.handles),-100,100)/100
 return c
}
function applyMask(p,src,mask,weight){
 const re=masks[mask]||masks.All
 for(const [k,a] of Object.entries(src.angles)){
  if(!re.test(k))continue
  p.angles[k]=lerp(p.angles[k]||0,a,weight)
  if(src.scales?.[k]||p.scales[k])p.scales[k]=[0,1].map(i=>lerp(p.scales[k]?.[i]??1,src.scales?.[k]?.[i]??1,weight))
 }
 if(re.test('leg_upper_l'))p.hopPx=lerp(p.hopPx,src.hopPx,weight)
 if(weight>=.5){
  for(const k of ['eye','brow','mouth','hand_l','hand_r'])if(re.test(k)&&src[k])p[k]=src[k]
  for(const k of ['rearArm','foregroundArm']){
   if(p[k]&&re.test('hand_'+p[k].slice(-1)))delete p[k]
   if(src[k]&&re.test('hand_'+src[k].slice(-1)))p[k]=src[k]
  }
 }
}
function perform(p,d,f,rig,b,env,when,root,voice){
 const c=controls(d,f),a=p.angles,pr={...profile,...d.profile}
 const prev=rootAt(env.t,Math.max(0,when-1)),dx=(root[0]-prev[0])/root[2],speed=Math.min(1,Math.abs(dx)/45),link=k=>(d.links?.[k]||0)/100
 const amp=(voice?.peaks?.[Math.max(0,Math.floor(when-(voice.offset||0)+(voice.audioIn||0)))*3]||0)
 const factor=pr.exaggerate/100+amp*link(links[3])
 const extra=pr.energy/100
 for(const k in a){
  if(/^(hand_|arm_)/.test(k)&&rig.kind!=='quadruped')a[k]*=clamp(pr.gesture/100*factor*(.65+.35*extra)+speed*link(links[1]),.1,2.2)
  else if(k==='torso'||k==='head_base')a[k]*=factor*(.65+.35*extra)
 }
 p.hopPx*=clamp(pr.bounce/100*(1.25-pr.weight/200)*extra,0,2.1)
 let look=d.look&&f>=(d.lookAt||0)&&env.actors.find(s=>s.t.uid===d.look)
 if(look){
  const target=rootAt(look.t,when),offset=look.rig.proportion_metrics.total_height_px*target[2]*.69
  const point=localPoint(root,b,[target[0],target[1]-offset])
  const eye=rig.views[b.view].bones.head_base.pivot_canvas
  const gx=clamp((point[0]-eye[0])/420,-1,1),gy=clamp((point[1]-eye[1]+130)/380,-1,1)
  c.gazeX=gx;c.gazeY=gy
  c.turn=clamp(c.turn+gx*ease((f-(d.lookAt||0))/6)*.67,-1,1);c.nod=clamp(c.nod+gy*.6,-1,1)
 }
 const tremble=pr.nerves/85+Math.abs(c.anger)*link(links[4])*2+Math.abs(c.fear)*link(links[5])*3
 a.torso=(a.torso||0)-c.lean*23-(dx*(b.flip?-1:1))*.22*link(links[2])+Math.sin(when*2.5)*tremble
 a.head_base=(a.head_base||0)-c.turn*7+c.nod*6+(pr.confidence-50)*.08+Math.sin(when*2.3)*tremble
 if(c.crouch>0&&rig.kind!=='quadruped')for(const [side,sign] of [['l',-1],['r',1]]){
  const bend=c.crouch*(b.view==='front'?sign:1)*42
  a['leg_upper_'+side]+=bend*.5;a['leg_lower_'+side]-=bend;a['foot_'+side]+=bend*.5
 }
 const h=1+c.size*.19
 if(h!==1)p.scales.head_base=[h,h]
 if(c.breath||c.crouch)p.scales.torso=[1+.08*c.crouch,1-.14*c.crouch+.055*Math.sin(when*.18)*c.breath]
 if(c.roundness)for(const k of ['torso','hip','head_base','arm_upper_l','arm_upper_r','leg_upper_l','leg_upper_r']){
  const [w,h]=p.scales[k]||[1,1];p.scales[k]=[w*(1+c.roundness*(k==='head_base'?.075:.16)),h]
 }
 if(c.clench>.35){p.hand_l=p.hand_r='hand_fist';a.hand_l=(a.hand_l||0)-c.clench*14;a.hand_r=(a.hand_r||0)+c.clench*14}
 if(c.anger>.35){p.brow='brow_angry';p.eye='eye_angry'}
 if(c.fear>.45){p.brow='brow_sad';p.eye='eye_shocked'}
 if(c.joy>.55)p.eye='eye_happy'
 if(c.joy<-.4)p.brow='brow_sad'
 if(Math.abs(c.smile)>.2||Math.abs(c.joy)>.3)p.mouth=c.smile+c.joy>0?'mouth_smile':'mouth_frown'
 if(pr.blink&&f%Math.round(155-pr.blink*1.15)<3)p.eye='eye_closed'
 for(const q of d.cues||[])if(on(q,f)){
  const {name}=q
  const id={Laugh:'laugh_bounce',Point:'point_accuse',Shrug:'shrug_confused',Facepalm:'facepalm_cringe'}[name]
  if(id)applyMask(p,env.motion(id,(f-q.at)/24),q.mask||'Upper body',1)
  if(name==='Neutral'){p.eye='eye_open';p.mouth='mouth_rest';p.brow='brow_neutral';delete c.reaction}
  else if(name==='Blink')p.eye='eye_closed'
  else if(name==='Eyebrow'){p.brow='brow_sad';c.raise=1}
  else if(name==='Suspicious'){p.eye='eye_half';p.brow='brow_angry'}
  else if(name==='Laugh'){p.eye='eye_happy';p.mouth='mouth_shout'}
  else if(name==='Angry'){p.brow='brow_angry';p.eye='eye_angry';p.mouth='mouth_frown'}
  else if(name==='Shock'){p.eye='eye_shocked';p.mouth='mouth_o'}
  else if(!id)c.reaction=name
 }
 for(const side of ['l','r']){
  const arm=value(d.arms?.[side],f,'Standard','hold'),s=side==='l'?-1:1
  const config={Folded:[s*56,s*102],Reach:[s*32,-s*62],Point:[s*90,0],Behind:[-s*19,-s*28],Bent:[s*43,s*84],Punch:[s*80,s*13]}[arm]
  if(config){
   a['arm_upper_'+side]=config[0];a['arm_fore_'+side]=config[1]
   let order=arm==='Behind'?'rearArm':'foregroundArm'
   p[order]='arm_'+side
   if(arm==='Point')p['hand_'+side]='hand_point'
   if(arm==='Reach'||arm==='Punch'){
    p.scales['arm_upper_'+side]=[1.12,.72];p.scales['arm_fore_'+side]=[1.16,.58]
    p.scales['hand_'+side]=arm==='Punch'?[1.95,1.95]:[1.42,1.42]
    p['hand_'+side]=arm==='Punch'?'hand_fist':'hand_open'
   }
  }
 }
 p.act=c;p.extra=d;p.time=f;p.blurDrive=speed*link(links[7])
 const prev2=rootAt(env.t,Math.max(0,when-3))
 p.inertia=clamp((root[0]-prev2[0])/root[2]/7,-16,16)*(b.flip?-1:1)+link(links[6])*p.hopPx*.08
 if(d.physics){
  p.impulses=[]
  let a=root,before=prev
  for(let j=0;j<Math.min(24,when);j++){
   const prev=rootAt(env.t,Math.max(0,when-j-2))
   p.impulses.push(clamp(((a[0]-2*before[0]+prev[0])*(b.flip?-1:1)+.32*(a[1]-2*before[1]+prev[1]))/root[2],-65,65))
   a=before;before=prev
  }
 }
 return p
}
// Two rigid links per pin. World targets are re-solved after floor lock and spring.
// Descendants are moved with their parent. Unreachable targets stay on the reach circle.
function pinChain(tfs,id,target,sign,rig,vr){
 const side=id.slice(-1),leg=id.startsWith('foot'),u=(leg?'leg_upper_':'arm_upper_')+side,v=(leg?'leg_lower_':'arm_fore_')+side
 const start=tfs[u],mid=tfs[v],end=tfs[id]
 if(!start||!mid||!end)return
 const [x,y]=start.worldPivot,[mx,my]=mid.worldPivot,[ex,ey]=end.worldPivot
 const a=Math.hypot(mx-x,my-y),b=Math.hypot(ex-mx,ey-my)
 if(!a||!b)return
 const d=clamp(Math.hypot(target[0]-x,target[1]-y),Math.abs(a-b)+.001,a+b-.001)
 const theta=Math.atan2(target[1]-y,target[0]-x),phi=theta+sign*Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1))
 const m=[x+a*Math.cos(phi),y+a*Math.sin(phi)],e=[x+d*Math.cos(theta),y+d*Math.sin(theta)]
 start.worldAngleRad+=Math.atan2(my-y,mx-x)-phi
 mid.worldAngleRad+=Math.atan2(ey-my,ex-mx)-Math.atan2(e[1]-m[1],e[0]-m[0])
 mid.worldPivot=m;end.worldPivot=e
 for(const [k,bone] of Object.entries(vr.bones))if(bone.parent===id){
  tfs[k].worldPivot=tfs[k].worldPivot.map((n,i)=>n+e[i]-[ex,ey][i])
 }
}
export function modify(tfs,p,rig,vr){
 if(!p.extra)return
 const d=p.extra
 for(const [id,pin] of Object.entries(p.targets||{}))pinChain(tfs,id,pin.point,pin.bend,rig,vr)
 if(d.correct)for(const s of ['l','r']){
  for(const k of ['arm_fore_','leg_lower_']){
   const tf=tfs[k+s],angle=Math.abs(Math.sin((p.angles[k+s]||0)*rad/2))
   if(tf)tf.scale=[tf.scale[0]*(1+angle*.12),tf.scale[1]]
  }
  const hand=tfs['hand_'+s]
  if(hand&&!p.targets?.['hand_'+s]&&rig.kind!=='quadruped'){
   const flex=Math.abs(p.angles['arm_fore_'+s]||0)
   if(flex>90)hand.worldAngleRad+=clamp((flex-90)*.003,0,.25)*(s==='l'?1:-1)
  }
 }
 if(d.physics)for(const [k,tf] of Object.entries(tfs)){
  if(!/hair|headgear|back_acc|tail|trunk|beard|earring|^torso$/.test(k))continue
  const opts=d.bones?.[k]||d.physics
  const delay=(k.length%6)+1,t=p.time-delay
  const drive=(p.angles.hip||0)*.45+(p.angles.torso||0)*.3+p.inertia
  const sway=(Math.sin(t*.22)+Math.sin(t*.46)*.45)*opts.wind*.075
  const lag=(drive+Math.sin(t*.41)*p.hopPx*.065)*opts.weight/100*(1-opts.stiff/125)*(1-(opts.damping??50)*.006)
  const decay=.075+(opts.damping??50)*.003,rate=.31+opts.stiff*.006
  let response=0
  for(let i=0;i<(p.impulses||[]).length;i++)response+=Math.sin((i+1)*rate)*Math.exp(-decay*i)*p.impulses[i]
  if(k==='torso'){
   const flex=clamp((lag*.002+response*.000005*opts.weight),-.068,.068)
   tf.scale=[tf.scale[0]*(1+flex),tf.scale[1]*(1-flex*.36)];continue
  }
  tf.worldAngleRad+=clamp(sway-lag-response*opts.weight*.002,-24,24)*rad
 }
}
export function faceTransform(tf,key,p){
 if(!p.act||!['eye','mouth','brow'].includes(key))return tf
 const a=p.act,m=key==='mouth',e=key==='eye'
 const x=a.turn*(m?38:31)+(e?a.gazeX*13:0)
 const y=a.nod*24+(e?a.gazeY*10:key==='brow'?-(a.raise||0)*28:0)
 const t=tf.worldAngleRad
 return {...tf,worldPivot:[tf.worldPivot[0]+x*Math.cos(t)+y*Math.sin(t),tf.worldPivot[1]-x*Math.sin(t)+y*Math.cos(t)],
  scale:[tf.scale[0]*(1-Math.abs(a.turn)*.09+(m?a.smile*.19:0)),tf.scale[1]*(1-(e?a.joy*.12:0))]}
}
export {decorate,drawFace,drawMesh}

export function facingAt(t,when){
 const flip=value(t.direction?.facing,sourceFrame(t,when),null,'hold')
 return flip==null?t.base:{...t.base,flip}
}
export function actorSample(api,actors,index,when,edits=true){
 const {t,rig}=actors[index],b=facingAt(t,when),f=sourceFrame(t,when),action=t.actions?.findLast(a=>a.at<=f),base=action||b
 const motion=(id,seconds)=>{
  const cyc=api.motionById(id)
  if(cyc)return api.evaluateCycleState(rig,b.view,cyc,((seconds/cyc.period_sec)%1+1)%1)
  const pose=api.state.library.poses.find(a=>a.id===id)
  if(!pose)throw Error('Unknown motion '+id)
  return api.samplePose(rig,b.view,pose)
 }
 const cycle=api.motionById(base.cycle)
 const p=motion(base.cycle||base.pose,(f-(base.at||0)+(base.source||0))*(base.speed||1)/24+(cycle?.period_sec||0)*(base.phase||0))
 const root=rootAt(t,when),d=t.direction||{},voice=!t.muteSpeech&&voiceAt(t,when)
 for(const l of d.layers||[])if(on(l,f)){
  const w=(l.weight??100)/100*(l.fade?clamp(Math.min(f-l.at+1,l.at+l.length-f)/l.fade,0,1):1)
  applyMask(p,motion(l.motion,(f-l.at+(l.offset||0))*(l.speed||1)/24),l.mask,w)
 }
 perform(p,d,f,rig,b,{motion,actors,t},when,root,voice)
 if(!voice&&!t.muteSpeech&&d.scratch)p.mouth=value(d.scratch,f,null,'hold')||p.mouth
 if(voice)p.mouth=value(voice.speech,when-(voice.offset||0)+(voice.audioIn||0),'mouth_mbp','hold')
 for(const set of [!t.mutePerformance&&t.performance,edits&&!t.mute&&t.tracks]){
  for(const [key,map] of Object.entries(set||{})){
   const v=value(map,f,null,d,d.handles)
   if(v==null)continue
   if(typeof v==='number'){
    const lim=rig.views[b.view].bones[key]?.angle_limits_deg
    if(lim)p.angles[key]=clamp((p.angles[key]||0)+v,...lim)
   }else if(['gesture_l','gesture_r','mouth','brow','eye'].includes(key))p[key.replace('gesture_','hand_')]=v
  }
 }
 for(const id of Object.keys(p.angles))if(!Number.isFinite(p.angles[id]))p.angles[id]=0
 for(const id in d.pins){
  const pin=value(d.pins[id],f,null,'hold')
  if(pin&&/^(hand|foot)_[lr]$/.test(id)){
   let target=pin.target
   if(pin.follow){
    const partner=actors.find(a=>a.t.uid===pin.follow)
    if(partner){const [x,y]=rootAt(partner.t,when);target=[target[0]+x,target[1]+y]}
   }
   ;(p.targets??={})[id]={point:localPoint(root,b,target),bend:pin.bend||1}
  }
 }
 const walk=(!t.motion||when>=t.motion.start&&when<t.motion.start+t.motion.length)&&/^(walk_|run_)/.test(base.cycle)
 return {pose:p,root,walk,cut:action?.at}
}
export const shots=['Wide','Two shot','Follow','Dialogue','Reaction','Reveal','Crash zoom','Whip pan','Dutch angle','Impact shake','Chase','Hero']
export function cameraAt(scene,actors,f){
 const keys=scene?.camera||{}
 let a={at:0,x:640,y:360,z:1,roll:0},b
 for(const k in keys)if(+k<=f)a={...keys[k],at:+k};else{b={...keys[k],at:+k};break}
 function target(k){
  const actor=k.follow&&actors.find(s=>s.t.uid===k.follow)
  if(!actor)return k
  const [x,y,z]=rootAt(actor.t,Math.max(0,f-(k.delay||0)))
  const h=z*actor.rig.proportion_metrics.total_height_px
  const point={...k,x:x+(k.dx||0),y:y-h*(k.height??.65)+(k.dy||0)}
  if(scene.notes&&k.height===.58){
   // Keep the feet and crown in a follow shot. Give smaller speakers a tighter single.
   if(k.z>1.5)point.z=clamp(760/h,1.35,3.25)
   else{
    point.y=y-h*.5;point.z=clamp(574/h,1,1.34)
    // Keep scene partners fully framed while they share the follow shot.
    let left=x-275*z,right=x+275*z,top=y-h,bottom=y
    for(const other of actors){
     const [u,v,s]=rootAt(other.t,f)
     if(value(other.t.direction?.visible,f,true,'hold')===false||other===actor||Math.abs(u-x)>640/point.z+245*s)continue
     left=Math.min(left,u-275*s);right=Math.max(right,u+275*s)
     top=Math.min(top,v-other.rig.proportion_metrics.total_height_px*s);bottom=Math.max(bottom,v)
    }
    point.z=Math.min(point.z,635/(bottom-top),1170/(right-left))
    point.x=clamp(point.x,right-585/point.z,left+585/point.z)
    point.y=clamp(point.y,bottom-317.5/point.z,top+317.5/point.z)
   }
  }
  return point
 }
 const u=b?ease((f-a.at)/(b.at-a.at),b.ease):0,now=target(a),next=b?target(b):now
 const pick=(k,def)=>lerp(now[k]??def,next[k]??def,u)
 const t=f-a.at,r=(a.shake||0)*clamp(1-t/12,0,1)
 return {x:pick('x',640)+r*Math.sin(t*4.2),y:pick('y',360)+r*Math.sin(t*3.4),z:clamp(pick('z',1),.25,6),roll:pick('roll',0),blur:clamp(pick('blur',0),0,18)}
}
export function cameraTransform(ctx,c,depth=1){
 ctx.translate(640,360);ctx.rotate(c.roll*rad);const z=c.z**depth;ctx.scale(z,z);ctx.translate(-640-(c.x-640)*depth,-360-(c.y-360)*depth)
}
export function unproject(c,x,y){
 const r=-c.roll*rad,a=(x-640)/c.z,b=(y-360)/c.z
 return [c.x+a*Math.cos(r)-b*Math.sin(r),c.y+a*Math.sin(r)+b*Math.cos(r)]
}
export const screens=new Map()
export function setAt(scene,frame){
 let file
 for(const k in scene?.sets)if(+k<=frame)file=scene.sets[k];else break
 return file
}
export async function loadSets(scene,library,load){
 const entries=Object.entries(scene?.sets||{})
 if(entries.length>150)throw Error('Limit 150 set changes')
 const files=new Set(library.map(s=>s.file))
 for(const [k,file] of entries){
  if(!/^(0|[1-9][0-9]*)$/.test(k)||+k>7199||!files.has(file))throw Error('Unknown timed set')
  if(!screens.has(file)){
   const image=await load(file)
   if(!image)throw Error('Set unavailable')
   screens.set(file,image)
  }
 }
}
export async function loadArt(scene,decode){
 const inputs=[scene?.background,...(scene?.planes||[])].filter(Boolean)
 for(const item of inputs){
  if(!/^data:image\/png;base64,/.test(item.png))throw Error('Use an embedded PNG plate')
  if(!screens.has(item.png)){
   const im=await decode(item.png)
   if(!im)throw Error('Image unavailable')
   screens.set(item.png,im)
  }
 }
}
export function renderScene(ctx,api,actors,scene,frame,fx,plate,options={}){
 const {selected=-1,guides=false,preview=false,only='all'}=options
 const camera=cameraAt(scene,actors,frame),all=only==='all',bg=all||only==='bg'
 const state=api.state,props=state.propEnabled,gags=state.gagEnabled
 const drawPlate=(im,depth,blur,plane)=>{
  ctx.save()
  if(guides){ctx.beginPath();ctx.rect(0,0,1280,720);ctx.clip()}
  if(blur)ctx.filter='blur('+blur+'px)'
  cameraTransform(ctx,camera,depth)
  if(im){
   const w=im.width,h=im.height,k=Math.max(1280/w,720/h)*(plane?.zoom||1)
   ctx.globalAlpha=(plane?.opacity??100)/100
   ctx.drawImage(im,640-w*k/2+(plane?.x||0),360-h*k/2+(plane?.y||0),w*k,h*k)
  }
  ctx.restore()
 }
 if(bg){
  ctx.fillStyle=scene?.matte||'#f4efe2';ctx.fillRect(0,0,1280,720)
  drawPlate(screens.get(setAt(scene,frame))||screens.get(scene?.background?.png)||plate,scene?.depth??1,camera.blur)
  for(const p of scene?.planes||[])if(!p.front)drawPlate(screens.get(p.png),p.depth,p.blur,p)
 }
 let result
 for(const [i,s] of actors.entries()){
  if(!all&&only!==i)continue
  if(s.t.direction?.visible&&value(s.t.direction.visible,frame,true,'hold')===false)continue
  const {rig,t}=s,b=facingAt(t,frame),d=t.direction||{},[x,y,z]=rootAt(t,frame)
  state.propEnabled=state.gagEnabled=Object.fromEntries((b.enable||[]).map(k=>[k,true]))
  const now=sourceFrame(t,frame),items=(d.transfers||[]).filter(q=>q.at<=now)
  for(const q of items)if(q.give)delete state.propEnabled[q.prop]
  ctx.save();cameraTransform(ctx,camera);ctx.translate(x,y);ctx.scale(b.flip?-z:z,z);ctx.translate(-600,-1035)
  const read=when=>actorSample(api,actors,i,when)
  const blur=d.links?.[links[7]]&&read(frame).pose.blurDrive
  const localFx=blur?{...fx,blur:true,shutter:clamp(blur*360,30,360)}:fx
  const tf=drawFX({ctx,draw:api.drawPuppetOnContext,rig,b,fx:localFx,read,frame,xray:guides&&selected===i&&state.xrayMode,preview,liveBlur:options.liveBlur!==false})
  for(const q of items){
   if(q.give&&now>=q.until)continue
   const owner=q.give?s:actors.find(a=>a.t.uid===q.owner)
   if(!owner||!tf[q.id])continue
   const source=owner.t.base,art=owner.rig.views[source.view].bones[q.prop]?.sprite
   const im=art&&api.imgCache.get('/puppets/'+source.character+'/'+source.view+'/'+art.composite)?.__resolvedImg
   if(im){
    ctx.save();ctx.translate(...tf[q.id].worldPivot)
    const z0=rootAt(owner.t,frame)[2]/z;ctx.scale(z0,z0)
    ctx.drawImage(im,-art.pivot_local[0],-art.pivot_local[1]);ctx.restore()
   }
  }
  if(i===selected)result=tf
  const captions=[]
  for(const effect of d.effects||[])if(on(effect,now)){
   if(effect.name==='Speech'&&scene.notes?.some(note=>note.uid===t.uid&&note.text===effect.text))captions.push(effect)
   else drawReaction(ctx,tf,effect,now-effect.at,b.flip)
  }
  ctx.restore()
  for(const e of captions){
   const [hx,hy]=projectPoint([x,y,z],b,tf.head_base.worldPivot)
   const angle=camera.roll*rad
   const u=hx-camera.x,v=hy-camera.y
   const px=640+camera.z*(u*Math.cos(angle)-v*Math.sin(angle)),py=360+camera.z*(u*Math.sin(angle)+v*Math.cos(angle))
   const top=Math.min(py-375*z*camera.z,360+(y-z*rig.proportion_metrics.total_height_px-camera.y)*camera.z)
   caption(ctx,e,px,top,268*z*camera.z)
  }
 }
 state.propEnabled=props;state.gagEnabled=gags
 if(all||only==='front')for(const p of scene?.planes||[])if(p.front)drawPlate(screens.get(p.png),p.depth,p.blur,p)
 return {tf:result,camera}
}
export function validate(scene,actors,api){
 const valid=k=>api.motionById(k)||api.state.library.poses.some(p=>p.id===k)
 const check=(v,info)=>{if(!v)throw Error('Invalid '+info)}
 const num=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max
 const key=n=>Number.isInteger(+n)&&num(+n,0,7199)
 for(const {t,rig} of actors){
  const d=t.direction||{}
  check(rig.views[t.base.view]&&valid(t.base.cycle||t.base.pose),'base')
  for(const a of t.actions||[])check(valid(a.cycle||a.pose),'cut')
  for(const k of ['layers','cues','effects']){
   const list=d[k]||[]
   check(Array.isArray(list)&&list.length<=1024,k)
   for(const item of list){
    check(key(item.at)&&num(item.length,1,7200),k+' duration')
    if(k==='layers')check(valid(item.motion)&&Object.hasOwn(masks,item.mask)&&num(item.weight??100,0,100)&&num(item.speed??1,.1,4),'layer')
   }
  }
  for(const [f,v] of Object.entries(d.visible||{}))check(key(f)&&typeof v==='boolean','visibility')
  for(const map of Object.values(d.pins||{}))for(const [f,p] of Object.entries(map))check(key(f)&&(!p||p.target?.length===2&&p.target.every(x=>num(x,-10000,10000))),'pin')
  for(const [k,map] of Object.entries(d.keys||{}))for(const f in map)check(faceKeys.includes(k)&&key(f)&&num(map[f],-100,100),'performance key')
 }
 check(Array.isArray(scene.planes||[])&&(scene.planes||[]).length<=24,'plane count')
 for(const k in scene.camera){
  const a=scene.camera[k]
  check(key(k)&&num(a.z,.25,6)&&num(a.x,-5000,5000)&&num(a.y,-5000,5000),'camera')
 }
}

