import {sourceFrame,displayFrame,voiceAt} from './timeline.js'
import {clamp,curves,ease,profiles,masks,faceKeys,cues,links,shots,rootAt,facingAt,actorSample,value,cameraAt,loadArt,loadSets} from './performance.js'
import {effects} from './reactions.js'
import {assets,decode,download} from './art.js'
const pairs=['Look at each other','Handshake','High five','Hug','Argument','Whisper','Push','Slapstick punch','Hand over','Pull along','Chase','Dance together','Carry']
const parts=['hand_l','hand_r','foot_l','foot_r']
const armTypes=['Standard','Reach','Folded','Bent','Point','Punch','Behind']
const options=names=>names.map(k=>'<option>'+k+'</option>').join('')
const combo=(id,label,names)=>'<label>'+label+'<select id="dr'+id+'">'+options(names)+'</select></label>'
const num=(id,label,v,min,max,step=1)=>'<label>'+label+'<input type="number" id="dr'+id+'" value="'+v+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>'
const btn=(id,label,prime=false)=>'<button type="button" id="dr'+id+'" class="'+(prime?'prime':'')+'">'+label+'</button>'
const row=(...fields)=>'<div class="drRow">'+fields.join('')+'</div>'
const title=s=>'<h3>'+s+'</h3>'
const tabs=['Perform','Pose','Face','Timing','Camera','Effects','Script']
const clip=(d,k)=>d[k]??=[]
const key=(d,k,f,v)=>{(d[k]??={})[f]=v}
const clone=structuredClone
export function setupDirect(ui,ed,api){
 const panel=ui('directPane'),$=k=>panel.querySelector('#dr'+k)
 const {read,ensure,pause,refresh,seek}=ed
 panel.innerHTML=`<header><strong>Direct</strong><span id="drCounter"></span>${btn('Undo','↶')+btn('Redo','↷')}<button class="detach" data-pop="direct" title="Detach direction">↗</button></header>
 <nav></nav>
 <div class="drRow" id="drTarget">${combo('Actor','Performer',[])+num('Length','Duration · frames',24,1,7200)+btn('Play','▶ Play')}</div>
 <div id="drStatus" role="status">Place the playhead where the change should begin.</div>
 <article id="drPerform">
 ${title('Layer a motion')}
 ${row(combo('Motion','Motion or pose',[]),combo('Mask','Body region',Object.keys(masks)))}
 ${row(num('Weight','Mix %',100,0,100),num('Speed','Speed ×',1,.1,4,.1),num('Offset','Offset',0,0,7200),num('Fade','Fade',3,0,240))}
 ${row(btn('Layer','Add at playhead',true),btn('SaveReplay','Save as replay'))}
 <div id="drLayers"></div>
 ${title('Record a performance')}
 ${row(combo('Record','Drag on stage',['Root','Left hand','Right hand','Look','Root + walk / run']),num('Smooth','Smoothing %',30,0,92),btn('RecordGo','● Arm'))}
 <p>Arm, then drag on the stage. Release to keep the keys. Record another pass for a different body part.</p>
 ${title('Performance keys')}
 <div id="drTriggers" class="drTiles"></div>
 <p>Use 1–9 and 0 while Direct is visible. Trigger while playing to record a timed reaction.</p>
 <div id="drReplays"></div>
 </article>
 <article id="drPose" hidden>
 ${title('Pins & inverse kinematics')}
 ${row(combo('Pin','End point',parts),combo('Bend','Elbow / knee',['Natural','Reverse']),btn('PinGo','Drag pin',true))}
 ${row(btn('Lock','Pin here'),btn('Feet','Plant feet'),btn('FollowPin','Pin to partner'),btn('Release','Release'),btn('Free','Free all'))}
 <p>Pin a wrist or ankle in the scene. Move the root to test the reach. Pink marks show unreachable targets.</p>
 <div id="drPins"></div>
 ${title('Arm configurations')}
 ${row(combo('Side','Side',['Left','Right']),combo('Arm','Shape',armTypes),btn('ArmKey','Key arm'))}
 <label class="drCheck"><input id="drCorrect" type="checkbox"> Correct tight elbows, knees and wrist angles</label>
 ${title('Pair animation')}
 ${row(combo('Other','Partner',[]),combo('Pair','Action',pairs))}
 ${row(btn('PairGo','Stage both actors',true),btn('Look','Track partner'),btn('Unlook','Stop tracking'))}
 <p>Staging places both performers and adds keys over the chosen duration. Use ↶ to restore their positions.</p>
 ${title('Mesh deformation')}
 ${row(combo('Mesh','Sprite',[]),num('BendPx','Bend px',15,-120,120),num('Bulge','Width %',0,-70,100))}
 ${row(btn('Warp','Key mesh'),btn('Straight','Clear mesh'))}
 </article>
 <article id="drFace" hidden>
 ${title('Acting controls')}
 <div class="drPads"></div>
 <p>Drag a dot to key both axes. Double-click to center. Look tracking is on the Pose tab.</p>
 ${row(btn('ResetFace','Key neutral'),btn('ClearFace','Remove key'))}
 ${title('Reaction drawings')}
 <div id="drExpressions" class="drTiles"></div>
 ${title('Drawing picker')}
 ${combo('Switch','Channel',['eye','brow','mouth','hand_l','hand_r'])}<div id="drSwatches" class="drTiles"></div>
 ${title('Personality')}
 ${row(combo('Profile','Starting point',Object.keys(profiles)),btn('ApplyProfile','Apply'))}
 <div id="drSliders"></div>
 </article>
 <article id="drTiming" hidden>
 ${title('Actor timing curve')}
 ${row(combo('Ease','Interpolation',curves),num('A','Handle 1',.15,-2,3,.05),num('B','Handle 2',.85,-2,3,.05))}
 <canvas id="drGraph" width="760" height="260"></canvas>
 ${row(btn('Curve','Apply to actor',true),btn('Segment','From this key'),btn('Unset','Clear here'))}
 <div id="drSegments"></div>
 <p>Drag the two handles to shape Bézier timing. From this key affects root, joint and face intervals starting on the current frame. Drawing swaps hold.</p>
 ${title('Exposure sheet')}
 ${row(combo('Track','Channel',['eye','brow','mouth','hand_l','hand_r','head_base','torso','arm_upper_l','arm_upper_r','arm_fore_l','arm_fore_r','leg_upper_l','leg_upper_r']),num('First','First frame',0,0,7199),btn('Here','Current'))}
 <div id="drSheet"></div>
 ${row(btn('Prev','← 12 frames'),btn('Next','12 frames →'))}
 <p>Blank cells follow the underlying motion. Edit a cell to override that channel until the next key. Joint numbers are offsets in degrees.</p>
 </article>
 <article id="drCamera" hidden>
 ${title('Background cuts')}
 ${row(combo('Set','Set',[]),btn('CutSet','Cut here',true))}
 <div id="drSetCuts"></div>
 ${title('Performer visibility')}
 ${row(btn('ShowHere','Show here'),btn('HideHere','Hide here'),btn('ClearHere','Remove key'))}
 <div id="drVisibility"></div>
 ${title('Shot design')}
 ${row(combo('Shot','Preset',shots),btn('Frame','Stage shot',true))}
 ${row(num('X','Center X',640,-5000,5000),num('Y','Center Y',360,-5000,5000),num('Zoom','Zoom ×',1,.25,6,.05))}
 ${row(num('Roll','Roll °',0,-180,180),num('Focus','Plate blur',0,0,18),num('Shake','Shake',0,0,100))}
 ${row(combo('CamEase','Incoming ease',curves),btn('CamDrag','Drag camera'),btn('CamKey','Key view',true))}
 ${row(btn('CamRead','Read view'),btn('CamRemove','Delete key'),btn('CamReset','Clear track'))}
 <div id="drShots"></div>
 ${title('Multiplane scenery')}
 ${row(combo('Art','Library image',[]),btn('NewPlane','Art Studio'))}
 ${row(combo('Plane','Placement',['Background','Behind cast','In front']),num('Depth','Depth ×',.7,0,2,.1),num('Opacity','Opacity %',100,0,100))}
 ${row(num('PlaneX','Offset X',0,-3000,3000),num('PlaneY','Offset Y',0,-3000,3000),num('PlaneZoom','Size ×',1,.05,6,.05))}
 ${row(btn('Place','Place image',true),btn('Restore','Use set backdrop'))}
 <div id="drPlanes"></div>
 <p>Depth 0 fixes a layer to the screen. Depth 1 matches the actors. Leave room around a plate for camera moves.</p>
 </article>
 <article id="drEffects" hidden>
 ${title('Cartoon effects')}
 ${row(num('Size','Size %',100,10,260),num('FxX','X',0,-1400,1400),num('FxY','Y',0,-1400,1400),'<label>Color<input id="drColor" type="color" value="#ffcc30"></label>')}
 <input id="drText" placeholder="Speech or thought bubble" maxlength="65">
 <div id="drFx" class="drTiles"></div>
 ${title('Secondary motion')}
 ${combo('Bone','Attachment',[])}
 ${row(num('Mass','Weight',60,0,150),num('Stiff','Stiffness',50,0,100),num('Wind','Wind',15,0,130),num('Damp','Damping',50,0,100))}
 ${row(btn('Physics','Apply physics'),btn('Still','Remove physics'))}
 ${title('Linked behaviours')}
 ${row(combo('Link','Motion driver',links.slice(1)),num('Strength','Amount %',65,0,150),btn('Connect','Link'))}
 <div id="drLinks"></div>
 </article>
 <article id="drScript" hidden>
 ${title('Director')}
 ${row(combo('Engine','Input',['Shot list','Local Ollama']),'<label id="drModelBox" hidden>Local model<input id="drModel" value="gemma3:4b"></label>')}
 <textarea id="drStory" rows="8" spellcheck="false"></textarea>
 <p id="drPrompt"></p>
 ${combo('Score','Soundtrack',['Auto score + accents','Score only','Accents only','Silent'])}
 ${row(btn('Draft','Build draft',true),btn('Example','Example'))}
 <div id="drDraftInfo"></div>
 ${row(btn('Open','Open draft'),btn('Download','Save draft JSON'))}
 ${title('Dialogue notes')}<div id="drNotes"></div>
 <p>Drafts contain silent dialogue timing and speech bubbles. Select a line to open Voice for that actor and generate a recording.</p>
 </article>
 <section id="drEvents"><h3>Performance cues</h3><div id="drList"></div></section>`
 const tell=msg=>{$('Status').textContent=msg}
 const guard=fn=>async(...args)=>{try{await fn(...args)}catch(e){tell(e.message)}}
 const click=(k,fn)=>$(k).onclick=guard(fn)
 function add(el,label,fn,cls=''){
  const b=document.createElement('button');b.textContent=label;b.className=cls;b.onclick=guard(fn);el.append(b);return b
 }
 function pick(el,items){
  const old=el.value
  el.replaceChildren(...items.map(([v,t])=>new Option(t,v)))
  if(items.some(([v])=>String(v)===old))el.value=old
 }
 const val=k=>$(k).value,n=k=>clamp(Number(val(k))||0,+$(k).min,+$(k).max)
 const local=s=>sourceFrame(s.take,s.frame)
 const history=[],redo=[]
 let tab='Perform',armed='',drag=null,previous='',lastFrame=-1,stale=true,dirtyCam=false,draft
 const visible=()=>!panel.hidden&&panel.isConnected
 const snap=s=>({stage:clone(s.stage),actors:s.actors.map(({t})=>clone({direction:t.direction,root:t.root,tracks:t.tracks,uid:t.uid}))})
 function remember(s){history.push(snap(s));if(history.length>50)history.shift();redo.length=0}
 function revert(from,to){
  if(!from.length)return
  pause();const s=read(),data=from.at(-1)
  if(s.actors.length!==data.actors.length||s.actors.some(({t},i)=>t.uid!==data.actors[i].uid))return tell('Actor order changed. Restore the original cast order to undo.')
  to.push(snap(s));from.pop();stale=true;dirtyCam=false;ed.replace(data)
 }
 click('Undo',()=>revert(history,redo));click('Redo',()=>revert(redo,history))
 function change(fn,msg='Updated',live=false){
  ensure();if(!live)pause()
  const s=read();remember(s)
  try{fn(s.take.direction??={},local(s),s)}catch(e){ed.replace(history.pop());throw e}
  stale=true;refresh();tell(msg)
 }
 function timing(s,f){return {at:f,length:Math.min(n('Length'),7200-f,Math.max(1,s.take.frames-s.frame))}}
 function insert(key,data,live=false){
  change((d,f,s)=>clip(d,key).push({...timing(s,f),...data}), 'Added '+(data.name||data.motion)+' at frame '+read().frame,live)
 }
 function arm(k){
  ensure();pause();ed.editViewer();armed=armed===k?'':k;stale=true;sync()
  tell(armed?'Drag on the stage. Click the highlighted tool again to finish.':'Stage controls restored.')
 }
 function section(t){
  tab=t;armed='';stale=true
  for(const a of panel.querySelectorAll('article'))a.hidden=a.id!=='dr'+t
  for(const b of panel.querySelectorAll('nav button'))b.classList.toggle('chosen',b.textContent===t)
  $('Events').hidden=['Timing','Script','Camera'].includes(t)
  $('Target').hidden=t==='Script'
  panel.scrollTop=0;sync()
 }
 for(const t of tabs)add(panel.querySelector('nav'),t,()=>section(t))
 pick($('Motion'),[...api.state.library.cycles,...api.state.library.poses].map(x=>[x.id,x.name]))
 $('Motion').value='act_hello_wave';$('Mask').value='Right arm'
 const motion=()=>({motion:val('Motion'),weight:n('Weight'),fade:n('Fade'),speed:n('Speed'),offset:n('Offset'),mask:val('Mask')})
 click('Layer',()=>insert('layers',motion()))
 click('Play',()=>{ensure();ed.play()})
 $('Actor').onchange=()=>{armed='';ed.selectSlot(+val('Actor'))}
 click('RecordGo',()=>arm('live'));click('PinGo',()=>arm('pin'));click('CamDrag',()=>arm('camera'))
 function trigger(i){insert('cues',{name:cues[i],...(i===0?{length:3}:{})},true)}
 for(let i=0;i<10;i++)add($('Triggers'),((i+1)%10)+' · '+cues[i],()=>trigger(i))
 for(const name of cues.slice(10))add($('Expressions'),name,()=>insert('cues',{name},true))
 for(const name of effects)add($('Fx'),name,()=>insert('effects',{name,size:n('Size'),color:val('Color'),text:val('Text'),x:n('FxX'),y:n('FxY')},true))
 const replays=()=>JSON.parse(localStorage.getItem('studio.replays')||'[]')
 function showReplays(){
  $('Replays').replaceChildren()
  replays().forEach((item,i)=>{
   const row=document.createElement('div');row.className='drRow'
   add(row,'▶ '+item.mask+' · '+item.motion,()=>insert('layers',item,true))
   add(row,'×',()=>{const a=replays();a.splice(i,1);localStorage.setItem('studio.replays',JSON.stringify(a));showReplays()})
   $('Replays').append(row)
  })
 }
 click('SaveReplay',()=>{localStorage.setItem('studio.replays',JSON.stringify([...replays(),{...motion(),length:n('Length')}].slice(-24)));showReplays()})
 showReplays()
 function pin(d,f,id,target,bend=0,follow){
  const track=(d.pins??={})[id]??={}
  const side=id.endsWith('l')?-1:1
  track[f]=target?{target,bend:bend||side*(val('Bend')==='Natural'?1:-1),follow}:null
 }
 const planted=(id,s)=>{
  const tf=s.tf?.[id]
  if(!tf)throw Error('Wait for the stage, then try again.')
  const [x,y,z]=rootAt(s.take,s.frame),[a,b]=tf.worldPivot
  return [x+(a-600)*z*(facingAt(s.actors[s.active].t,s.frame).flip?-1:1),y+(b-1035)*z]
 }
 click('Lock',()=>change((d,f,s)=>pin(d,f,val('Pin'),planted(val('Pin'),s))))
 click('Feet',()=>change((d,f,s)=>{for(const id of parts.slice(2))pin(d,f,id,planted(id,s))}))
 click('Free',()=>change((d,f)=>parts.forEach(id=>pin(d,f,id,null))))
 click('Release',()=>change((d,f)=>pin(d,f,val('Pin'),null)))
 click('ArmKey',()=>change((d,f)=>key(d.arms??={},val('Side')==='Left'?'l':'r',f,val('Arm'))))
 $('Correct').onchange=()=>change(d=>d.correct=$('Correct').checked)
 click('Warp',()=>change((d,f)=>{
  const m=(d.mesh??={})[val('Mesh')]??={}
  m.keys??={bend:{0:m.bend||0},bulge:{0:m.bulge||0}}
  m.keys.bend[f]=n('BendPx');m.keys.bulge[f]=n('Bulge')
 }))
 click('Straight',()=>change(d=>delete d.mesh?.[val('Mesh')]))
 const partner=s=>{const t=s.actors[+val('Other')]?.t;if(!t||t.uid===s.take.uid)throw Error('Ctrl-click another cast member first.');return t}
 click('FollowPin',()=>change((d,f,s)=>{
  const other=partner(s),[x,y]=rootAt(other,s.frame),id=val('Pin'),p=planted(id,s)
  pin(d,f,id,[p[0]-x,p[1]-y],0,other.uid)
 },'Pinned relative to the partner’s root.'))
 click('Look',()=>change((d,f,s)=>{d.look=partner(s).uid;d.lookAt=f}))
 click('Unlook',()=>change(d=>delete d.look))
 click('PairGo',()=>change((d,f,s)=>{
  const t=s.take,o=partner(s),q=o.direction??={},g=sourceFrame(o,s.frame),action=val('Pair'),i=pairs.indexOf(action)
  if(i&&[t,o].some(a=>a.motion&&(s.frame<a.motion.start||s.frame>=a.motion.start+a.motion.length)))throw Error('Place the playhead inside both clips first.')
  const length=Math.min(timing(s,f).length,7200-g)
  d.look=o.uid;q.look=t.uid;d.lookAt=f;q.lookAt=g
  if(!i)return
  // Each interaction owns contact for its window. Preserve the artist's original curves outside.
  const [ax,ay,az]=rootAt(t,s.frame),[bx,by,bz]=rootAt(o,s.frame)
  for(const [dst,start] of [[d,f],[q,g]]){
   for(const id of parts)if(dst.pins?.[id]){
    const map=dst.pins[id],after=value(map,start+length,null,'hold')
    for(const k in map)if(+k>=start&&+k<start+length)delete map[k]
    map[start]=null
    if(start+length<7200&&after)map[start+length]=after
   }
   for(const side of ['l','r'])if(dst.arms?.[side])dst.arms[side][start]='Standard'
  }
  const center=clamp((ax+bx)/2,310,970),y=Math.max(ay,by)
  const facing=bx>=ax?1:-1
  const joint=i===1||i===2||i===8||i===9,close=i===3||i===5||i===12
  const gap=joint?116:close?76:i===10?262:160
  const aX=center-gap*facing,bX=center+gap*facing
  for(const [actor,start] of [[t,f],[o,g]]){
   for(const map of [actor.root.x,actor.root.y]){
    for(const key in map)if(+key>start&&+key<start+length)delete map[key]
   }
  }
  t.root.x[f]=aX;o.root.x[g]=bX;t.root.y[f]=o.root.y[g]=y
  const actionIds=['','act_hello_wave','act_high_five','act_welcome_home','act_scolding_finger','act_tell_a_secret','act_get_out','act_victory_punch','act_peace_offering','act_call_over','run_hero','act_disco_point','act_welcome_home']
  const otherIds=['','act_hello_wave','act_high_five','act_welcome_home','act_demand_answers','act_lean_closer','act_spring_recoil','act_shocked_retreat','act_after_you','walk_happy','run_hero','act_twist_and_shout','act_happy_feet']
  for(const [dst,start,motion] of [[d,f,actionIds[i]],[q,g,otherIds[i]]])clip(dst,'layers').push({motion,mask:'All',weight:100,at:start,length,fade:3})
  const end=Math.max(0,length-1)
  if(joint){
   t.root.x[f]=center-185*az*facing;o.root.x[g]=center+185*bz*facing
   const contactY=y-Math.min((az+bz)*.5*(i===2?441:350),Math.min(az,bz)*477)
   const prop=i===8&&s.actors[s.active].t.base.enable.find(k=>api.state.rig.views[api.state.view].bones[k]?.is_prop)
   if(i===8&&!prop)tell('Add an enabled hand prop to the first actor for a visible transfer.')
   for(const [dst,start,actor,side] of [[d,f,t,facing],[q,g,o,-facing]]){
    const flip=actor===t?s.actors[s.active].t.base.flip:actor.base.flip
    const id='hand_'+(side*(flip?-1:1)>0?'r':'l')
    const target=[center,contactY]
    if(i===8&&prop){
     const handoff=Math.floor(length/2),at=start+handoff
     if(actor===t){
      ;(dst.transfers??=[]).push({at:start,until:at,prop,id,give:true})
     }else (dst.transfers??=[]).push({at,prop,id,owner:t.uid})
    }
    pin(dst,start,id,target,side*(flip?-1:1))
    if(i===1||i===9)for(let k=1;k<length;k++){
     const offset=i===1?7*Math.sin(4*Math.PI*k/length):185*facing*k/Math.max(1,length-1)
     pin(dst,start+k,id,[center+(i===9?offset:0),contactY+(i===1?offset:0)],side*(flip?-1:1))
    }
    if(start+length<=7199&& !dst.pins[id][start+length])pin(dst,start+length,id,null)
   }
  }
  for(const [actor,start] of [[t,f],[o,g]])for(const id of ['x','y'])actor.root[id][start+end]=actor.root[id][start]
  if(i===8&&!s.actors[s.active].t.base.enable.some(k=>api.state.rig.views[api.state.view].bones[k]?.is_prop))throw Error('Enable a hand prop on the selected actor before staging a handoff.')
  if(i===6||i===7){o.root.x[g+end]=bX+facing*140;clip(q,'effects').push({name:'Impact',at:g,length:Math.min(10,length)})}
  if(i===10||i===9||i===12){
   t.root.x[f+end]=t.root.x[f]+185*facing;o.root.x[g+end]=o.root.x[g]+185*facing
   if(i===12)o.root.y[g]=o.root.y[g+end]=y-410*az
  }
 },'Pair staged. Check contact and facing on the stage.'))

 const pads=[]
 for(const [label,x,y] of [['Head','turn','nod'],['Eye line','gazeX','gazeY'],['Mood','joy','anger'],['Body','lean','crouch'],['Expression','smile','fear'],['Head size / breath','size','breath'],['Build / grip','roundness','clench']]){
  const l=document.createElement('label'),pad=document.createElement('div'),dot=document.createElement('i')
  pad.title=x+' / '+y;pad.className='drPad';pad.append(dot);l.append(label,pad)
  const help=document.createElement('small');help.textContent=x+' · '+y;l.append(help)
  panel.querySelector('.drPads').append(l);pads.push({x,y,dot})
  function move(e){
   const r=pad.getBoundingClientRect(),a=read(),d=a.take.direction??={},f=local(a)
   const keys=d.keys??={}
   for(const [id,v] of [[x,(e.clientX-r.left)/r.width],[y,(e.clientY-r.top)/r.height]])key(keys,id,f,Math.round(clamp((v-.5)*200,-100,100)))
   refresh()
  }
  pad.onpointerdown=e=>{ensure();pause();remember(read());pad.setPointerCapture(e.pointerId);move(e)}
  pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))move(e)}
  pad.ondblclick=()=>change((d,f)=>{for(const k of [x,y])key(d.keys??={},k,f,0)})
 }
 click('ResetFace',()=>change((d,f)=>faceKeys.forEach(k=>key(d.keys??={},k,f,0))))
 click('ClearFace',()=>change((d,f)=>Object.values(d.keys||{}).forEach(m=>delete m[f])))
 click('ApplyProfile',()=>change(d=>{d.profile={...profiles[val('Profile')]}}))
 const sliders={}
 for(const k in profiles.Neutral){
  const l=document.createElement('label'),input=document.createElement('input'),out=document.createElement('output')
  input.type='range';input.min=['confidence','nerves','blink'].includes(k)?0:10;input.max=input.min==='0'?100:180
  l.append(k,input,out);$('Sliders').append(l);sliders[k]=[input,out]
  input.onpointerdown=()=>{ensure();pause();remember(read())}
  input.oninput=()=>{ensure();const d=read().take.direction??={};(d.profile??={})[k]=+input.value;refresh()}
 }
 const field=k=>k.replace('hand_','gesture_')
 function variants(k){return api.state.rig.views[api.state.view].switches[k]?.variants}
 function swatches(){
  const k=val('Switch')
  $('Swatches').replaceChildren()
  for(const [id,a] of Object.entries(variants(k)||{})){
   const b=add($('Swatches'),id.split('_').slice(1).join(' '),()=>change((d,f,s)=>key(s.take.tracks,field(k),f,id)))
   const im=new Image();im.src='/puppets/'+api.state.activeSlug+'/'+api.state.view+'/'+a.composite;b.prepend(im)
  }
 }
 $('Switch').onchange=swatches
 function graph(){
  const c=$('Graph').getContext('2d')
  c.clearRect(0,0,760,260);c.lineWidth=2;c.strokeStyle='#8798b755'
  for(let i=0;i<=8;i++){c.beginPath();c.moveTo(30+87.5*i,14);c.lineTo(30+87.5*i,246);c.stroke()}
  for(let j=0;j<=4;j++){c.beginPath();c.moveTo(30,210-j*40);c.lineTo(730,210-j*40);c.stroke()}
  c.beginPath()
  for(let i=0;i<=200;i++)c.lineTo(30+i*3.5,210-160*ease(i/200,val('Ease'),[n('A'),n('B')]))
  c.strokeStyle='#527bfe';c.lineWidth=5;c.stroke()
  for(const [x,k] of [[263,'A'],[497,'B']]){
   c.beginPath();c.arc(x,clamp(210-n(k)*160,10,250),10,0,7);c.fillStyle='#ed8550';c.fill()
  }
 }
 for(const k of ['A','B','Ease'])$(k).oninput=graph
 $('Graph').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);$('Graph').onpointermove(e)}
 $('Graph').onpointermove=e=>{
  if(!e.target.hasPointerCapture(e.pointerId))return
  const r=e.target.getBoundingClientRect()
  $(e.clientX-r.left<r.width/2?'A':'B').value=((210-(e.clientY-r.top)/r.height*260)/160).toFixed(2)
  $('Ease').value='bezier';graph()
 }
 click('Curve',()=>change(d=>{d.ease=val('Ease');d.handles=[n('A'),n('B')]}))
 click('Segment',()=>change((d,f,s)=>{
  const maps=[...Object.values(s.take.root),...Object.values(s.take.tracks),...Object.values(d.keys||{})]
  if(!maps.some(m=>typeof m[f]==='number'))throw Error('Move to a numeric root, joint or face key first.')
  ;(d.segments??={})[f]={ease:val('Ease'),handles:[n('A'),n('B')]}
 }))
 click('Unset',()=>change((d,f)=>delete d.segments?.[f]))
 function sheet(s){
  const channel=val('Track'),id=field(channel),list=variants(channel),body=$('Sheet')
  body.replaceChildren()
  if(!s.actors.length)return
  const labels=['Frame','Voice / action','Eye','Mouth','Override']
  for(const l of labels){const b=document.createElement('b');b.textContent=l;body.append(b)}
  for(let f=n('First');f<Math.min(s.take.frames,n('First')+12);f++){
   const localF=sourceFrame(s.take,f),t=s.take,voice=voiceAt(t,f),a=t.actions?.findLast(x=>x.at<=localF)||s.actors[s.active].t.base
   add(body,String(f),()=>seek(f),s.frame===f?'chosen':'')
   const pose=actorSample(api,s.actors,s.active,f).pose
   const note=s.stage.notes?.find(n=>n.uid===t.uid&&f>=n.at&&f<n.at+n.length)
   const cells=[note?.text||voice?.name||a.cycle||a.pose,pose.eye||'—',pose.mouth||'—']
   for(const v of cells){const span=document.createElement('span');span.textContent=String(v).replace(/^(eye|mouth|act)_/,'');span.title=v;body.append(span)}
   const input=document.createElement(list?'select':'input')
   if(list)for(const k of ['',...Object.keys(list)])input.add(new Option(k||'—',k))
   else input.type='number'
   input.value=t.tracks[id]?.[localF]??''
   input.onchange=()=>change((d,_,s)=>{
    const map=s.take.tracks[id]??={}
    if(input.value==='')delete map[localF]
    else map[localF]=list?input.value:clamp(+input.value,-180,180)
   })
   body.append(input)
  }
 }
 for(const k of ['First','Track'])$(k).onchange=()=>sheet(read())
 for(const [k,v] of [['Here',0],['Prev',-12],['Next',12]])click(k,()=>{
  ensure();$('First').value=clamp(v?n('First')+v:read().frame,0,read().take.frames-1);sheet(read())
 })
 const camFields={X:'x',Y:'y',Zoom:'z',Roll:'roll',Focus:'blur',Shake:'shake'}
 function readCam(s){
  const current=cameraAt(s.stage,s.actors,s.frame)
  for(const [k,id] of Object.entries(camFields))$(k).value=+(current[id]||0).toFixed(2)
  dirtyCam=false
 }
 for(const k in camFields)$(k).oninput=()=>dirtyCam=true
 const sets=api.sets()
 pick($('Set'),sets.map((s,i)=>[i,s.ip+' · '+s.name]))
 click('ShowHere',()=>change((d,f,s)=>key(d,'visible',s.frame,true)))
 click('HideHere',()=>change((d,f,s)=>key(d,'visible',s.frame,false)))
 click('ClearHere',()=>change((d,f,s)=>delete d.visible?.[s.frame]))
 click('CutSet',async()=>{
  ensure();pause()
  const {stage,frame}=read(),file=sets[+val('Set')].file
  const next={...stage.sets,[frame]:file}
  await loadSets({sets:next},sets,api.loadImg)
  if(read().stage!==stage)throw Error('Scene changed')
  change(()=>stage.sets=next,'Set changes at F'+frame)
 })
 click('CamRead',()=>readCam(read()))
 click('CamKey',()=>change((d,f,s)=>{
  const a={ease:val('CamEase')}
  for(const k in camFields)a[camFields[k]]=n(k)
  ;(s.stage.camera??={})[s.frame]=a;dirtyCam=false
 }))
 click('CamRemove',()=>change((d,f,s)=>delete s.stage.camera?.[s.frame]))
 click('CamReset',()=>change((d,f,s)=>delete s.stage.camera))
 click('Frame',()=>change((d,f,s)=>{
  const shot=val('Shot'),cam=s.stage.camera??={},frame=s.frame,end=Math.min(frame+n('Length')-1,s.take.frames-1)
  const before=cameraAt(s.stage,s.actors,frame)
  const i=s.active,{rig,t}=s.actors[i],r=rootAt(t,frame),h=rig.proportion_metrics.total_height_px*r[2]
  const k={x:r[0],y:r[1]-.66*h,z:clamp(660/h,1,4),roll:0,ease:'hold'}
  if(shot==='Wide')Object.assign(k,{x:640,y:360,z:1})
  if(shot==='Two shot'){
   const target=partner(s),other=rootAt(target,frame),maxH=Math.max(h,s.actors[+val('Other')].rig.proportion_metrics.total_height_px*other[2])
   Object.assign(k,{x:(r[0]+other[0])/2,y:Math.max(r[1],other[1])-maxH*.52,z:clamp(Math.min(960/(Math.abs(r[0]-other[0])+175),575/maxH),.5,2.1)})
  }
  if(['Follow','Chase','Dialogue','Reaction'].includes(shot)){
   k.follow=shot==='Reaction'?partner(s).uid:t.uid
   k.height=shot==='Chase'?.48:.68;k.delay=shot==='Chase'?3:0
   if(['Dialogue','Reaction'].includes(shot)){
    const other=shot==='Reaction'?s.actors[+val('Other')]:s.actors[i]
    const tall=other.rig.proportion_metrics.total_height_px*rootAt(other.t,frame)[2]
    k.blur=4;k.z=clamp(820/tall,1.3,3.3)
   }
  }
  if(shot==='Impact shake')Object.assign(k,{...before,z:Math.max(1.1,before.z),shake:20})
  if(shot==='Dutch angle')Object.assign(k,{roll:-9,z:Math.max(1.4,k.z)})
  if(shot==='Hero')Object.assign(k,{roll:-4,z:1.48,y:r[1]-h*.43})
  if(['Whip pan','Crash zoom','Reveal'].includes(shot)){
   cam[frame]={...before,ease:'hold'}
   k.z=shot==='Whip pan'?before.z:Math.min(4,k.z*1.37)
   k.ease=shot==='Reveal'?'smooth':shot==='Whip pan'?'out':'snap'
   cam[Math.min(end,frame+(shot==='Reveal'?n('Length'):8))]=k
  }else cam[frame]=k
  dirtyCam=false
 },'Shot added. Camera timing uses the scene clock.'))
 async function art(a,placement=a.slot==='background'?'Background':'Behind cast'){
  if(!a)throw Error('Draw a plate or import an image in Art Studio first.')
  const p={name:a.name,png:a.png}
  await loadArt({background:p},decode)
  change((d,f,s)=>{
   if(placement==='Background'){s.stage.background=p;s.stage.depth=n('Depth')}
   else (s.stage.planes??=[]).push({...p,x:n('PlaneX'),y:n('PlaneY'),zoom:n('PlaneZoom'),depth:n('Depth'),opacity:n('Opacity'),front:placement==='In front'})
  },'Added '+a.name)
  ui('modeDirect').click();section('Camera')
 }
 click('NewPlane',()=>window.launchArt('background',()=>{}))
 click('Place',()=>art(assets.get(val('Art')),val('Plane')))
 click('Restore',()=>change((d,f,s)=>delete s.stage.background))
 click('Physics',()=>change(d=>{
  const props={weight:n('Mass'),stiff:n('Stiff'),wind:n('Wind'),damping:n('Damp')}
  if(val('Bone')==='All')d.physics=props
  else{d.physics??={weight:0,stiff:100,wind:0,damping:50};(d.bones??={})[val('Bone')]=props}
 }))
 click('Still',()=>change(d=>{if(val('Bone')==='All'){delete d.physics;delete d.bones}else(d.bones??={})[val('Bone')]={weight:0,wind:0,stiff:100}}))
 click('Connect',()=>change(d=>{(d.links??={})[val('Link')]=n('Strength')}))
 function example(){
  const ai=val('Engine')==='Local Ollama'
  $('ModelBox').hidden=!ai
  $('Prompt').textContent=ai?'Use cast names in the script. Requires Ollama on this PC and an installed model. Review the draft before opening.':'One beat per line. Actor | action or motion ID | frames | wide, close, shake or follow | optional dialogue.'
  $('Story').value=ai?'Mama Wok enters. Phat Wang looks scared. Mama Wok asks "Where is my lunch?" Cut to Phat Wang backing away.':'Mama Wok | walk | 32 | follow\nPhat Wang | shock | 20 | close\nMama Wok | angry | 40 | wide | Where is my lunch?\nPhat Wang | hide | 32 | close'
 }
 $('Engine').onchange=example;click('Example',example);example()
 $('Open').disabled=$('Download').disabled=true
 click('Draft',async()=>{
  $('Draft').disabled=true;tell('Preparing an editable scene…')
  try{
   const result=await fetch('/api/dialogue',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'direct',model:val('Engine')==='Local Ollama'?val('Model'):null,text:val('Story')})})
   if(!result.ok)throw Error((await result.text()).slice(-300))
   draft=await result.json()
   if(val('Score')==='Silent')delete draft.music
   if(val('Score')==='Score only')draft.music.accents=[]
   if(val('Score')==='Accents only')Object.assign(draft.music,{melody:0,harmony:0,bass:0,drums:0,gain:65})
   const list=draft.actors.flatMap(a=>[{...a.base,at:0},...a.actions].filter(c=>c.cycle!=='idle_breathe').map(c=>({...c,label:a.base.character}))).sort((a,b)=>a.at-b.at)
   $('DraftInfo').textContent=draft.frames+' frames · '+draft.actors.length+' actors\n'+list.map(c=>'F'+c.at+'   '+c.label+'   '+(c.cycle||c.pose)).join('\n')
   $('Open').disabled=$('Download').disabled=false;tell('Review the draft below. The active scene is unchanged.')
  }finally{$('Draft').disabled=false}
 })
 click('Open',async()=>{
  if(!confirm('Open this draft and replace the current scene? Save edits first.'))return
  pause();await ed.loadScene(clone(draft));tell('Draft loaded. Click Play or choose a dialogue note.')
 })
 click('Download',()=>download(draft,'Director.json'))

 function eventRow(parent,label,go,del){
  const el=document.createElement('div');el.className='drEvent'
  add(el,label,go);if(del)add(el,'×',del).title='Remove'
  parent.append(el);return el
 }
 function events(s,d){
  for(const k of ['Segments','List','Layers','Pins','Shots','Planes','Links','Notes','SetCuts','Visibility'])$(k).replaceChildren()
  for(const [f,k] of Object.entries(d.segments||{}))eventRow($('Segments'),'F'+(displayFrame(s.take,+f)??'—')+' · '+k.ease,()=>{
   seek(displayFrame(s.take,+f)??0);$('Ease').value=k.ease;$('A').value=k.handles[0];$('B').value=k.handles[1];graph()
  },()=>change(d=>delete d.segments[f]))
  for(const list of ['layers','effects','cues']){
   const host=list==='layers'?$('Layers'):$('List')
   for(const [i,item] of (d[list]||[]).entries()){
    const f=displayFrame(s.take,item.at),label=(f==null?'Trimmed':'F'+f)+'   '+(item.name||item.mask+' · '+item.motion)
    const el=eventRow(host,label,()=>seek(f??0),()=>change(d=>d[list].splice(i,1)))
    const time=document.createElement('input');time.type='number';time.title='Start frame in source clip';time.value=item.at;time.min=0;time.max=7199
    time.onchange=()=>change(d=>d[list][i].at=clamp(Math.round(+time.value),0,7199));el.append(time)
    const len=time.cloneNode();len.value=item.length;len.title='Frames';len.min=1;len.max=7200
    len.onchange=()=>change(d=>d[list][i].length=clamp(Math.round(+len.value),1,7200));el.append(len)
    add(el,item.mute?'Off':'On',()=>change(d=>d[list][i].mute=!item.mute))
    if(list==='layers'){
     add(el,'Edit',()=>{for(const k of ['Motion','Weight','Length','Offset','Speed','Fade','Mask'])$(k).value=item[k.toLowerCase()]??0;tell('Adjust the layer controls, then click Update on this row.')})
     add(el,'Update',()=>change(d=>Object.assign(d.layers[i],motion(),{length:n('Length')})))
    }
   }
  }
  for(const [id,map] of Object.entries(d.pins||{})){
   const keys=Object.keys(map)
   if(!keys.length)continue
   eventRow($('Pins'),id+' · '+keys.length+' keys',()=>seek(displayFrame(s.take,+keys[0])??0),()=>change(d=>delete d.pins[id]))
  }
  let shown=true
  for(const [f,on] of Object.entries(d.visible||{})){
   if(on!==shown)eventRow($('Visibility'),'F'+f+' · '+(on?'Show':'Hide'),()=>seek(+f),()=>change(d=>delete d.visible[f]))
   shown=on
  }
  for(const [f,file] of Object.entries(s.stage.sets||{})){
   const idx=sets.findIndex(v=>v.file===file)
   eventRow($('SetCuts'),'F'+f+' · '+sets[idx]?.name,()=>{seek(+f);$('Set').value=idx},()=>change(()=>delete s.stage.sets[f]))
  }
  for(const [f,key] of Object.entries(s.stage.camera||{}))eventRow($('Shots'),'F'+f+' · '+key.z.toFixed(2)+'× · '+(key.follow?'Follow':key.ease||'Smooth'),()=>{seek(+f);readCam(read())},()=>change(()=>delete s.stage.camera[f]))
  if(s.stage.background)eventRow($('Planes'),'Backdrop · '+s.stage.background.name,()=>{},()=>change(()=>delete s.stage.background))
  for(const [i,p] of (s.stage.planes||[]).entries())eventRow($('Planes'),(p.front?'Front · ':'Rear · ')+p.name+' · '+p.depth+'×',()=>{},()=>change(()=>s.stage.planes.splice(i,1)))
  for(const [name,v] of Object.entries(d.links||{}))eventRow($('Links'),name+' · '+v+'%',()=>{$('Link').value=name;$('Strength').value=v},()=>change(d=>delete d.links[name]))
  for(const note of s.stage.notes||[]){
   const i=s.actors.findIndex(a=>a.t.uid===note.uid)
   if(i<0)continue
   eventRow($('Notes'),'F'+note.at+' · '+s.actors[i].rig.name+' · '+note.text,async()=>{
    ed.selectSlot(i);seek(note.at);ui('openVoice').click()
    const box=ui('voiceStudio').querySelector('textarea');box.value=note.text;box.dispatchEvent(new Event('input',{bubbles:true}));ui('vAt').value=note.at
   })
  }
 }
 function sync(){
  if(!visible()||!api.state.rig)return
  const s=read(),d=s.take.direction||{},f=local(s),b=api.state
  $('Counter').textContent='F '+s.frame
  $('Play').textContent=s.playing?'Pause':'▶ Play'
  $('Undo').disabled=!history.length;$('Redo').disabled=!redo.length
  for(const [k,name] of [['RecordGo','live'],['PinGo','pin'],['CamDrag','camera']])$(k).classList.toggle('armed',armed===name)
  const tag=b.activeSlug+b.view+s.active+s.actors.map(a=>a.t.uid||a.rig.slug).join('|')+assets.size
  if(tag!==previous||stale){
   const list=s.actors.map((a,i)=>[i,(i+1)+' · '+a.rig.name])
   pick($('Actor'),list.length?list:[[0,b.rig.name]])
   $('Actor').value=s.active
   pick($('Other'),list.filter(([i])=>i!==s.active))
   const bones=Object.keys(b.rig.views[b.view].bones)
   pick($('Bone'),['All',...bones.filter(k=>/hair|headgear|back_acc|tail|trunk|earring|beard|^torso$/.test(k))].map(k=>[k,k]))
   pick($('Mesh'),bones.map(k=>[k,k]))
   pick($('Art'),[...assets.values()].filter(a=>!a.unlisted).map(a=>[a.slug,a.name]))
   if(tag!==previous||tab==='Timing'&&stale){
    $('Ease').value=d.ease||'smooth';$('A').value=d.handles?.[0]??.15;$('B').value=d.handles?.[1]??.85;graph()
   }
   $('Correct').checked=!!d.correct
   if(tab==='Face')swatches()
   events(s,d)
   if(tab==='Timing')sheet(s)
   stale=false;previous=tag
  }
  if(tab==='Face'){
   for(const {dot,x,y} of pads){
    dot.style.left=(50+clamp(value(d.keys?.[x],f,0,d,d.handles),-100,100)/2)+'%'
    dot.style.top=(50+clamp(value(d.keys?.[y],f,0,d,d.handles),-100,100)/2)+'%'
   }
   for(const [k,[input,out]] of Object.entries(sliders)){
    input.value=d.profile?.[k]??profiles.Neutral[k];out.textContent=input.value
   }
  }
  if(tab==='Camera'&&!dirtyCam&&!s.playing)readCam(s)
  if(tab==='Timing'&&s.frame!==lastFrame&&!s.playing)sheet(s)
  lastFrame=s.frame
 }
 function point(e,xy){
  if(!visible()||!armed||!drag&&e.type!=='pointerdown')return false
  e.stopImmediatePropagation();e.preventDefault()
  if(e.type==='pointerdown'){
   ensure();pause()
   const s=read();remember(s)
   drag={xy,initial:xy,cam:cameraAt(s.stage,s.actors,s.frame),start:s.frame,last:s.frame,first:local(s),time:performance.now(),mode:val('Record'),active:s.active}
   e.currentTarget.setPointerCapture(e.pointerId)
   if(armed==='live'&&s.frame<s.take.frames-1)ed.play()
  }
  const s=read()
  if(s.active!==drag.active){end();return true}
  const d=s.take.direction??={},f=local(s),a=armed==='live'?n('Smooth')/100:0
  const p=xy.map((x,i)=>x*(1-a)+drag.xy[i]*a)
  drag.xy=p;drag.last=f
  if(armed==='camera'){
   const [x,y]=xy
   const cam=cameraAt(s.stage,s.actors,s.frame)
   ;(s.stage.camera??={})[s.frame]={...cam,x:clamp(cam.x+drag.initial[0]-x,-5000,5000),y:clamp(cam.y+drag.initial[1]-y,-5000,5000)}
   dirtyCam=false
  }else if(armed==='pin')pin(d,f,val('Pin'),p)
  else if(drag.mode==='Look'){
   const [x,y,z]=rootAt(s.take,s.frame)
   key(d.keys??={},'gazeX',f,clamp((p[0]-x)/(z*3)*(api.state.facingFlip?-1:1),-100,100))
   key(d.keys,'gazeY',f,clamp((p[1]-y+500*z)/(z*3),-100,100))
  }else if(drag.mode.includes('hand'))pin(d,f,drag.mode==='Left hand'?'hand_l':'hand_r',p)
  else{
   const r=s.take.root;r.x[f]=clamp(p[0],-2560,3840);r.y[f]=clamp(p[1],-1440,2160)
  }
  refresh();return true
 }
 function end(){
  if(!drag)return
  if(armed==='live'){
   pause()
   const s=read(),d=s.take.direction??={}
   if(drag.mode==='Root + walk / run'){
    const r=s.take.root,end=Math.max(drag.first,drag.last),at=drag.first
    const face=d.facing??={},restore=value(face,end+1,null,'hold')
    for(const k in face)if(+k>=at&&+k<=end)delete face[k]
    let current,sign=0
    for(let f=at;f<=end;f++){
     const start=Math.max(at,f-3),stop=Math.min(end,f+3),delta=Math.max(1,stop-start)
     const dx=value(r.x,stop,0)-value(r.x,start,0),dy=value(r.y,stop,0)-value(r.y,start,0)
     const speed=Math.hypot(dx,dy)/delta
     if(Math.abs(dx)>delta&&Math.sign(dx)!==sign){face[f]=dx<0;sign=Math.sign(dx)}
     const motion=speed<.65?'idle_breathe':speed>13?'run_hero':'walk_happy'
     if(!current||current.motion!==motion&&current.length>=4){
      current={at:f,length:0,motion,mask:'All',weight:100,fade:1};clip(d,'layers').push(current)
     }
     current.length++
    }
    if(end<7199)face[end+1]=restore
   }
   tell('Recorded a pass. Drag again to continue, or use ↶ to undo.')
  }
  drag=null;stale=true;refresh()
 }
 function guides(ctx,tf,k,playing){
  if(!visible()||tab!=='Pose'||playing||!tf)return
  const s=read(),f=local(s)
  for(const id of parts){
   const pos=value(s.take.direction?.pins?.[id],f,null,'hold')
   if(!tf[id]||!pos&&id!==val('Pin'))continue
   const [x,y]=planted(id,s)
   ctx.save();ctx.lineWidth=2/k;ctx.strokeStyle='#00b88f'
   ctx.beginPath();ctx.arc(x,y,8/k,0,7);ctx.stroke()
   const other=pos?.follow&&s.actors.find(a=>a.t.uid===pos.follow),r=other?rootAt(other.t,s.frame):[0,0]
   const target=pos?.target.map((q,i)=>q+r[i])
   if(target&&Math.hypot(x-target[0],y-target[1])>3){
    ctx.beginPath();ctx.strokeStyle='#fb4c84';ctx.moveTo(x,y);ctx.lineTo(...target);ctx.stroke()
   }
   ctx.restore()
  }
 }
 function hotkey(e){
  if(!visible()||e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target.closest('input,select,textarea'))return false
  if(e.key==='Escape'&&armed){arm(armed);return true}
  if(!/^\d$/.test(e.key))return false
  e.preventDefault();trigger((+e.key+9)%10);return true
 }
 function clear(){history.length=redo.length=0;previous='';stale=true;drag=null;armed='';dirtyCam=false}
 document.addEventListener('panellayout',()=>{if(!visible()){armed='';return}ensure();stale=true;sync()})
 panel.addEventListener('keydown',e=>{if(e.target.matches('input,textarea,select'))e.stopPropagation()})
 section('Perform')
 return {sync,clear,pointer:point,dragging:()=>!!drag,end,guides,hotkey,art}
}

