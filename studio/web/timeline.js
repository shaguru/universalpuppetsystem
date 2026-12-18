// Non-destructive scene editing. Timeline values are integer frames, out points exclusive.
const $=id=>window.studioElement?.(id)||document.getElementById(id)
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const fields=['audio','name','peaks','speech','offset','audioFrames','audioIn','audioTotal','silent','gain','fadeIn','fadeOut']
export const lines=t=>[t,...(t.lines||[])]
const cloneLine=line=>Object.fromEntries(fields.filter(k=>k in line).map(k=>[k,line[k]]))
function replaceFirst(t,line){
 for(const k of fields)delete t[k]
 Object.assign(t,line||{audio:'',name:'',offset:0,audioFrames:0,peaks:[],speech:{}})
}
export function sourceFrame(t,f){
 const w=t.motion
 return w?w.source+clamp(f-w.start,0,w.length-1):f
}
export function displayFrame(t,f){
 const w=t.motion
 return !w?f:f<w.source||f>=w.source+w.length?null:f-w.source+w.start
}
export function voiceAt(t,f){
 let best
 for(const l of lines(t)){
  const off=l.offset||0
  if(f>=off&&f<off+(l.audioFrames||t.frames)&&(!best||off>=(best.offset||0))&&Object.keys(l.speech||{}).length)best=l
 }
 return best
}
export function checkClips(t){
 const n=Number.isInteger,w=t.motion
 if(w&&(!n(w.start)||!n(w.source)||!n(w.length)||w.start<0||w.source<0||w.length<1||w.source+w.length>7200||w.start+w.length>t.frames))throw Error('Invalid motion trim')
 if(t.lines!=null&&(!Array.isArray(t.lines)||t.lines.length>63))throw Error('Limit of 64 lines per actor')
 for(const line of lines(t)){
  const {offset=0,audioFrames=0,audioIn=0,audioTotal=audioFrames}=line
  if(![offset,audioFrames,audioIn,audioTotal].every(n)||offset<0||offset>=t.frames||offset+audioFrames>t.frames||
    audioIn<0||audioFrames<(line.audio?1:0)||audioIn+audioFrames>audioTotal||audioTotal>7200)throw Error('Invalid voice range')
  for(const [key,limit] of [['gain',200],['fadeIn',audioFrames],['fadeOut',audioFrames]]){
   if(line[key]!=null&&(!n(line[key])||line[key]<0||line[key]>limit))throw Error('Invalid '+key)
  }
 }
}
const windowFor=(t,id,frames)=>{
 if(id<0)return t.motion||{start:0,source:0,length:frames}
 const l=lines(t)[id]
 return {start:l.offset||0,source:l.audioIn||0,length:l.audioFrames}
}
const end=w=>w.start+w.length
export function createTimeline(api){
 const dock=$('clipDock'),area=$('tracksArea'),grid=$('tracksGrid'),ruler=$('timeRuler'),rows=$('actorRows')
 const undo=[],redo=[]
 let selected=-1,zoom=1,last='',drag,previous=-1
 const model=()=>api.read()
 const current=()=>model().take
 const line=()=>lines(current())[Math.max(0,selected)]||current()
 const span=()=>windowFor(current(),selected,current().frames)
 const snapshot=()=>{
  const {active,take,frame}=model()
  // Sample data and key dictionaries are immutable during clip operations.
  return {active,selected,frame,first:api.first(),actions:take.actions,frames:take.frames,motion:take.motion,clips:lines(take).map(cloneLine)}
 }
 function remember(s=snapshot()){
  undo.push(s);if(undo.length>80)undo.shift()
  redo.length=0
 }
 function restore(s){
  if(model().active!==s.active)api.select(s.active)
  const t=current()
  replaceFirst(t,s.clips[0])
  if(s.clips.length>1)t.lines=s.clips.slice(1);else delete t.lines
  if(s.motion)t.motion=s.motion;else delete t.motion
  if(s.actions)t.actions=s.actions;else delete t.actions
  api.setFirst({...api.first(),cycle:s.first.cycle,pose:s.first.pose,speed:s.first.speed})
  selected=s.selected
  t.frames=Math.max(s.frames,api.minimum())
  last='';api.seek(s.frame)
 }
 function captureActor(i){
  const {active,take,slots}=model()
  const t=active===i?take:slots[i].t
  return {index:i,clips:lines(t).map(cloneLine)}
 }
 function setLines(t,all){
  replaceFirst(t,all[0])
  if(all.length>1)t.lines=all.slice(1).map(cloneLine)
  else delete t.lines
 }
 function nextVoice(){
  const w=span(),l=line()
  return {...cloneLine(l),offset:end(w)}
 }
 function copyLine(){
  if(selected<0||api.busy())return
  const data=nextVoice()
  if(data.offset+data.audioFrames>7200||lines(current()).length>=64)return api.status('No space for another line.')
  add(data,true);api.seek(data.offset)
 }
 function transfer(index){
  const {active,take,slots}=model()
  if(index===active||selected<0||api.busy())return
  const target=slots[index].t,moved=cloneLine(line())
  if(lines(target).length>=64)return api.status('This actor already has 64 lines.')
  const s=snapshot()
  s.other=captureActor(index)
  remember(s)
  const keep=lines(take).map(cloneLine)
  keep.splice(selected,1);setLines(take,keep)
  const next=target.audio?[...lines(target).map(cloneLine),moved]:[moved]
  setLines(target,next)
  api.select(index);selected=next.length-1
  last='';api.seek(moved.offset)
  api.status('Moved '+moved.name+' and lip keys to '+slots[index].rig.name)
 }
 function linkedDelta(delta,clip){
  if(!$('linkActor').checked)return delta
  // Restrict the whole group to the five-minute stage without changing relative offsets.
  const ws=[clip.motion||{start:0,source:0,length:clip.frames},
    ...clip.clips.filter(l=>l.audio).map(l=>({start:l.offset,length:l.audioFrames}))]
  return clamp(delta,-Math.min(...ws.map(w=>w.start)),7200-Math.max(...ws.map(end)))
 }
 function shift(w,start,original){
  const delta=linkedDelta(clamp(start,0,7200-w.length)-w.start,original)
  if(!$('linkActor').checked)return update({...w,start:w.start+delta},original.frames)
  const t=current(),motion=original.motion||{start:0,source:0,length:original.frames}
  t.motion={...motion,start:motion.start+delta}
  t.frames=Math.max(original.frames,end(t.motion))
  for(const [i,l] of lines(t).entries())if(l.audio){
   l.offset=original.clips[i].offset+delta
   t.frames=Math.max(t.frames,l.offset+l.audioFrames)
  }
 }
 function history(back){
  if(api.busy())return
  const source=back?undo:redo,target=back?redo:undo
  if(!source.length)return
  const s=source.pop()
  if(model().active!==s.active)api.select(s.active)
  const reverse=snapshot()
  if(s.other){
   reverse.other=captureActor(s.other.index)
   setLines(model().slots[s.other.index].t,s.other.clips)
  }
  target.push(reverse);restore(s)
 }
 function reset(){
  undo.length=redo.length=0;previous=selected=-1;zoom=1;last='';drag=null
  $('linkActor').checked=false;dock.hidden=true
 }
 function activate(index,id){
  if(index!==model().active)api.select(index)
  selected=id
  api.pause();api.refresh()
 }
 function update(w,sceneLength=current().frames){
  const t=current()
  if(selected<0)t.motion=w
  else{
   const l=line()
   l.audioTotal??=l.audioFrames
   l.offset=w.start;l.audioIn=w.source;l.audioFrames=w.length
   for(const k of ['fadeIn','fadeOut'])if(l[k]>w.length)l[k]=w.length
  }
  t.frames=Math.max(sceneLength,end(w))
 }
 function edit(fn){
  if(!model().slots.length||api.busy())return
  api.pause()
  const s=snapshot()
  fn()
  remember(s);last='';api.refresh()
 }
 function move(start){
  const w=span()
  edit(()=>shift(w,start,snapshot()))
 }
 const total=()=>selected<0?7200:line().audioTotal||line().audioFrames
 function trim(w,side,pos){
  if(side==='in'){
   const begin=clamp(pos,Math.max(0,w.start-w.source),end(w)-1)
   return {start:begin,source:w.source+begin-w.start,length:end(w)-begin}
  }
  return {...w,length:clamp(pos-w.start,1,Math.min(7200-w.start,total()-w.source))}
 }
 function cut(side,pos){
  edit(()=>update(trim(span(),side,pos)))
 }
 function gap(){
  const w=span()
  const earlier=model().slots.flatMap((s,i)=>lines(i===model().active?current():s.t))
    .filter(l=>l.audio&&l!==line()&&l.offset+l.audioFrames<=w.start)
  edit(()=>update({...w,start:Math.max(0,...earlier.map(l=>l.offset+l.audioFrames))}))
 }
 function trimQuiet(){
  const l=line(),w=span(),peaks=l.peaks||[]
  if(!peaks.length)return api.status('Generate lip sync to analyze the waveform first.')
  const firstIndex=w.source*3,lastIndex=(w.source+w.length)*3
  const samples=peaks.slice(firstIndex,lastIndex)
  const peak=samples.reduce((a,b)=>Math.max(a,b),0)
  const threshold=Math.max(.004,peak*.024)
  const first=samples.findIndex(x=>x>=threshold)
  if(first===-1)return api.status('No clear speech detected. Kept this recording.')
  const last=samples.findLastIndex(x=>x>=threshold)
  const left=Math.max(0,Math.floor(first/3)-1)
  const right=Math.min(w.length,Math.floor(last/3)+2)
  if(right-left===w.length)return api.status('No quiet edges found. Kept this recording.')
  edit(()=>update({start:w.start,source:w.source+left,length:right-left}))
  api.seek(w.start)
  api.status('Trimmed '+left+'f from start and '+(w.length-right)+'f from end. Undo clip to restore.')
 }
 function normalize(){
  const w=span(),l=line()
  const peak=(l.peaks||[]).slice(w.source*3,(w.source+w.length)*3).reduce((a,b)=>Math.max(a,b),0)
  if(!peak)return api.status('No signal to normalize. Analyze the recording first.')
  edit(()=>l.gain=Math.min(200,Math.round(85/peak)))
  api.status('Set level to '+l.gain+'% using the peak in this clip.')
 }
 function rename(){
  if(selected<0)return
  const input=$('lineName')
  const name=input.value.trim()
  if(name&&name!==line().name)edit(()=>line().name=name)
  input.value=line().name
 }
 function remove(){
  if(selected<0)return
  edit(()=>{
   const t=current(),clips=lines(t).map(cloneLine)
   clips.splice(selected,1);replaceFirst(t,clips.shift())
   if(clips.length)t.lines=clips;else delete t.lines
   selected=t.audio?Math.min(selected,clips.length):-1
  })
 }
 function add(data,append){
  const t=current()
  if(append&&t.audio&&lines(t).length>=64)throw Error('Limit of 64 lines per actor')
  remember()
  if(append&&t.audio)selected=(t.lines??=[]).push(data)
  else if(selected>0)t.lines[selected-1]=data
  else{replaceFirst(t,data);selected=0}
  t.frames=Math.max(t.frames,data.offset+data.audioFrames)
  last=''
 }
 function input(id,v){if($(id).ownerDocument.activeElement!==$(id)||drag)$(id).value=v}
 function controls(){
  const {active,slots,take,frame}=model(),audio=selected>=0,w=span()
  const l=line()
  $('clipType').textContent=audio?'Voice '+(selected+1):'Motion'
  $('clipType').dataset.voice=audio
  $('clipActor').textContent=slots[active].rig.name
  $('clipActor').title=audio?l.name:slots[active].rig.name
  $('soundOptions').hidden=!audio
  input('lineName',l.name||'')
  $('moveLineTo').hidden=!audio||slots.length===1
  const targetKey=active+'|'+slots.map(s=>s.rig.slug).join('|')
  if($('moveLineTo').dataset.key!==targetKey){
   $('moveLineTo').replaceChildren(new Option('Move line to…',''),...slots.flatMap((s,i)=>i===active?[]:[new Option((i+1)+' · '+s.rig.name,i)]))
   $('moveLineTo').dataset.key=targetKey
  }
  $('moveLineTo').value=''
  $('duplicateLine').disabled=lines(take).length>=64||end(w)+w.length>7200
  $('splitLine').title=lines(take).length>=64?'Limit of 64 lines':'Split at the playhead'
  $('motionReset').hidden=audio
  $('actionTools').hidden=audio
  const local=sourceFrame(take,frame),action=take.actions?.findLast(a=>a.at<=local)
  $('cutAction').disabled=frame<=w.start||frame>=end(w)||local===action?.at
  $('joinAction').disabled=!action||displayFrame(take,action.at)==null
  $('currentAction').textContent=api.actionName(action||api.first())
  $('currentAction').title=$('currentAction').textContent
  $('linePicker').hidden=!take.audio
  if(take.audio){
   const key=lines(take).map(l=>[l.name,l.offset,l.audioFrames].join()).join('|')
   if($('linePicker').dataset.key!==key){
    $('linePicker').replaceChildren(new Option('Motion',-1),...lines(take).map((l,i)=>new Option('Line '+(i+1)+' · '+l.offset+'f · '+l.name,i)))
    $('linePicker').dataset.key=key
   }
   $('linePicker').value=selected
  }
  $('undoClip').disabled=!undo.length;$('redoClip').disabled=!redo.length
  $('clipGap').disabled=!audio||w.start===0
  $('clipGap').hidden=!audio
  $('clipReset').hidden=!audio
  $('clipReset').disabled=audio&&w.length===total()
  $('motionReset').disabled=!take.motion
  $('splitLine').disabled=lines(take).length>=64||frame<=w.start||frame>=end(w)
  $('trimLeft').disabled=frame<w.start||frame>=end(w)
  $('trimRight').disabled=$('trimLeft').disabled
  $('clipInfo').textContent=w.length+'f · '+(w.length/24).toFixed(2)+'s'
  $('generate').disabled=!l.audio
  $('sourceName').textContent=l.name||'24 fps'
  input('clipStart',w.start);input('clipLength',w.length);input('offset',l.offset||0)
  input('gain',l.gain??100);input('fadeIn',l.fadeIn||0);input('fadeOut',l.fadeOut||0)
  $('silence').checked=!!l.silent
  $('zoomRead').textContent=zoom===1?'Fit':zoom+'×'
  $('zoomOut').disabled=zoom===1;$('zoomIn').disabled=zoom===64
 }
 function button(cls,label){
  const el=document.createElement('button');el.type='button';el.className=cls;el.textContent=label;el.title=label
  return el
 }
 const gutter=152
 function waveform(track,l){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  canvas.width=Math.min(8192,Math.max(1,l.audioFrames*3));canvas.height=48
  ctx.fillStyle='#89f5df'
  const step=3*l.audioFrames/canvas.width
  for(let i=0;i<canvas.width;i++){
   const j=i*step,start=(l.audioIn||0)*3+Math.floor(j)
   let peak=0
   for(let k=0;k<Math.ceil(step);k++)peak=Math.max(peak,l.peaks?.[start+k]||0)
   const fade=Math.min(1,l.fadeIn?j/(3*l.fadeIn):1)*Math.min(1,l.fadeOut?(3*l.audioFrames-j)/(3*l.fadeOut):1)
   const h=Math.max(1,Math.min(22,peak*36*(l.gain??100)/100*fade))
   ctx.fillRect(i,24-h,1,2*h)
  }
  track.append(canvas)
 }
 function draw(){
  const {slots,frame,active,take}=model()
  if(!slots.length){dock.hidden=true;return}
  dock.hidden=false
  const switched=previous!==active
  if(switched){previous=active;selected=take.audio?0:-1}
  if(selected>=0&&!lines(take)[selected]?.audio)selected=-1
  controls()
  const n=take.frames
  const list=slots.map((s,i)=>i===active?take:s.t)
  const width=Math.max(100,area.clientWidth-gutter-8)*zoom
  const key=[active,selected,n,width,...list.flatMap((t,i)=>[slots[i].rig.name,api.title(i),JSON.stringify(t.actions),
    JSON.stringify(t.motion),...lines(t).map(l=>[l.offset,l.audioFrames,l.audioIn,l.silent,l.gain,l.fadeIn,l.fadeOut,l.name].join())])].join('|')
  if(key!==last){
   last=key
   grid.style.width=(width+gutter+8)+'px'
   const step=[1,2,4,6,12,24,48,120,240,480,1200,2400].find(v=>v*width/n>=56)||7200
   grid.style.setProperty('--grid',width*step/n+'px')
   ruler.replaceChildren()
   for(let f=0;f<n;f+=step){
    const tick=document.createElement('span')
    tick.style.left=100*f/n+'%';tick.textContent=f+'f'
    if((n-f)*width/n>32)ruler.append(tick)
   }
   const content=document.createDocumentFragment()
   for(const [i,t] of list.entries()){
    const group=document.createElement('div');group.className='actorTrack'
    group.classList.toggle('chosen',active===i);group.dataset.actor=i
    const actor=button('trackName',(i+1)+'   '+slots[i].rig.name)
    actor.onclick=()=>activate(i,t.audio?0:-1)
    group.append(actor)
    const makeRow=()=>{
     const row=document.createElement('div')
     row.className='trackStrip';group.append(row)
     return row
    }
    const clip=(row,id,label,l)=>{
     const w=windowFor(t,id,n),audio=id>=0
     const b=button('sceneClip '+(audio?'voiceClip':'motionClip'),'')
     b.dataset.line=id
     b.classList.toggle('selected',active===i&&id===selected)
     b.classList.toggle('silent',!!l?.silent)
     b.style.left=100*w.start/n+'%';b.style.width=100*w.length/n+'%'
     if(audio)waveform(b,l)
     else if(t.actions?.length){
      for(const action of t.actions){
       const pos=action.at-w.source
       if(pos<=0||pos>=w.length)continue
       const seg=document.createElement('span')
       seg.style.left=100*pos/w.length+'%';seg.className='actionPart'
       seg.textContent='◆ '+api.actionName(action)
       b.append(seg)
      }
     }
     const text=document.createElement('span')
     const first=!audio&&t.actions?.findLast(a=>a.at<=w.source)
     text.textContent=first?'◆ '+api.actionName(first):(l?.silent?'Muted · ':'')+label
     b.append(text)
     b.title=slots[i].rig.name+' · '+text.textContent+' · '+w.start+'–'+(end(w)-1)+'f · Drag to move, edges to trim. Shift bypasses snap.'
     b.setAttribute('aria-label',b.title)
     for(const side of ['in','out']){
      const edge=document.createElement('i');edge.dataset.edge=side
      edge.title='Trim '+(side==='in'?'start':'end')
      b.append(edge)
     }
     b.onclick=e=>{if(!e.detail)activate(i,id)}
     row.append(b)
    }
    clip(makeRow(),-1,'◆  '+api.title(i),null)
    const stacks=[]
    for(const [id,l] of lines(t).entries()){
     if(!l.audio)continue
     let stack=stacks.find(s=>s.every(a=>a.offset+a.audioFrames<=l.offset||l.offset+l.audioFrames<=a.offset))
     if(!stack){stack=[];stack.row=makeRow();stacks.push(stack)}
     stack.push(l)
     clip(stack.row,id,(id+1)+'  '+(l.name||'Recording'),l)
    }
    if(!stacks.length){
     const empty=button('emptyTrack','+ Record voice')
     empty.onclick=()=>{activate(i,-1);$('openMic').click()}
     makeRow().append(empty)
    }
    content.append(group)
   }
   rows.replaceChildren(content)
   if(switched&&!drag){
    const el=rows.children[active]
    if(el.offsetTop<area.scrollTop+22||el.offsetTop+el.offsetHeight>area.scrollTop+area.clientHeight)
     area.scrollTop=el.offsetTop-22
   }
  }
  const x=gutter+(frame+.5)*width/n
  $('clipNeedle').style.left=x+'px'
  if(!drag&&model().playing&&(x>area.scrollLeft+area.clientWidth-12||x<area.scrollLeft+gutter))area.scrollLeft=x-gutter-20
 }
 function position(e){
  const rect=ruler.getBoundingClientRect()
  return Math.floor((e.clientX-rect.left)*current().frames/rect.width)
 }
 function snap(w,value,side){
  if(!$('magnet').checked)return value
  const {slots,active,frame,take}=model()
  const targets=[0,frame,take.frames]
  for(const [i,s] of slots.entries()){
   const t=i===active?take:s.t
   for(const [id,l] of lines(t).entries())if(l.audio&&(i!==active||selected!==id))targets.push(l.offset,l.offset+l.audioFrames)
   if(t.motion&&(i!==active||selected>=0))targets.push(t.motion.start,end(t.motion))
  }
  let best=0,distance=6
  for(const point of targets)for(const candidate of side?[value]:[value,value+w.length]){
   const d=Math.abs(point-candidate)*drag.px
   if(d<distance){distance=d;best=point-candidate}
  }
  return value+best
 }
 area.onpointerdown=e=>{
  if(e.button!==0||api.busy()||e.target.closest('.trackName,.emptyTrack')||!e.target.closest('.trackStrip,#timeRuler'))return
  e.preventDefault()
  const b=e.target.closest('.sceneClip')
  area.setPointerCapture(e.pointerId);api.pause()
  if(!b){drag={seek:true};api.seek(position(e));return}
  const i=+b.closest('.actorTrack').dataset.actor,id=+b.dataset.line
  drag={};activate(i,id)
  const w=span()
  drag={original:snapshot(),w,x:e.clientX,scroll:area.scrollLeft,px:ruler.clientWidth/current().frames,side:e.target.dataset.edge}
 }
 area.onpointermove=e=>{
  if(!drag||!area.hasPointerCapture(e.pointerId))return
  if(drag.seek){api.seek(position(e));return}
  const {x,w,px,side,original,scroll}=drag
  if(Math.abs(x-e.clientX)<3&&!drag.changed)return
  drag.changed=true
  const delta=Math.round((e.clientX-x+area.scrollLeft-scroll)/px)
  let value=(side==='out'?end(w):w.start)+delta
  if(!e.shiftKey)value=snap(w,value,side)
  if(!side){
   shift(w,value,original);api.refresh();return
  }
  const next=trim(w,side,value)
  if(selected>=0)for(const k of ['fadeIn','fadeOut'])line()[k]=original.clips[selected][k]||0
  update(next,original.frames)
  api.refresh()
 }
 area.onpointerup=e=>{
  if(!drag)return
  const d=drag;drag=null
  if(d.changed)remember(d.original)
  if(!d.seek&&!d.changed)api.seek(position(e))
  else api.refresh()
 }
 area.onlostpointercapture=()=>{
  if(!drag)return
  const d=drag;drag=null;if(d.original)restore(d.original)
 }
 function changeZoom(next){
  zoom=clamp(next,1,64);api.refresh()
  area.scrollLeft=(model().frame+.5)*ruler.clientWidth/current().frames-(area.clientWidth-gutter)/2
 }
 $('zoomIn').onclick=()=>changeZoom(zoom*2)
 $('zoomOut').onclick=()=>changeZoom(zoom/2)
 $('zoomRead').onclick=()=>changeZoom(1)
 $('undoClip').onclick=()=>history(true)
 $('redoClip').onclick=()=>history(false)
 $('clipGap').onclick=gap
 $('trimLeft').onclick=()=>cut('in',model().frame)
 $('trimRight').onclick=()=>cut('out',model().frame+1)
 $('clipStart').onchange=e=>{move(Math.round(+e.target.value));e.target.value=span().start}
 $('clipLength').onchange=e=>{cut('out',span().start+Math.round(+e.target.value));e.target.value=span().length}
 $('motionReset').onclick=()=>edit(()=>{delete current().motion})
 $('clipReset').onclick=()=>edit(()=>update({start:Math.min(7200-total(),Math.max(0,span().start-span().source)),source:0,length:total()}))
 $('silence').onchange=e=>edit(()=>line().silent=e.target.checked)
 for(const k of ['gain','fadeIn','fadeOut'])$(k).onchange=e=>{
  edit(()=>line()[k]=clamp(Math.round(+e.target.value),0,k==='gain'?200:span().length));e.target.value=line()[k]
 }
 $('autoTrim').onclick=trimQuiet
 $('normalizeLine').onclick=normalize
 $('lineName').onchange=rename
 $('lineName').onkeydown=e=>{if(e.key==='Enter')e.target.blur();if(e.key==='Escape'){e.target.value=line().name;e.target.blur()}}
 $('deleteLine').onclick=remove
 $('duplicateLine').onclick=copyLine
 $('moveLineTo').onchange=e=>{if(e.target.value!=='')transfer(+e.target.value)}
 $('linkActor').onchange=()=>api.status($('linkActor').checked?'Moving all voice lines and motion for this actor. Trimming still affects only one clip.':'Moving one clip at a time.')
 $('splitLine').onclick=()=>{
  if(selected<0||lines(current()).length>=64)return
  const w=span(),f=model().frame
  if(f<=w.start||f>=end(w))return
  edit(()=>{
   const copy=cloneLine(line())
   copy.audioTotal??=w.length
   update(trim(w,'out',f))
   line().fadeOut=copy.fadeIn=0
   selected=(current().lines??=[]).push(copy)
   update(trim(w,'in',f))
  })
 }
 $('offset').onchange=e=>{
  if(!current().audio){current().offset=clamp(Math.round(+e.target.value),0,7199);current().frames=Math.max(current().frames,current().offset+1);api.refresh();return}
  if(selected<0)selected=0
  move(Math.round(+e.target.value));e.target.value=span().start
 }
 $('after').onclick=()=>{
  const {slots,active}=model()
  $('offset').value=Math.max(0,...slots.flatMap((s,i)=>lines(i===active?current():s.t)).filter(l=>l.audio&&l!==line()).map(l=>l.offset+l.audioFrames))
  if(current().audio){
   if(selected<0)selected=0
   const w=span()
   edit(()=>update({...w,start:Math.min(7200-w.length,+$('offset').value)}))
  }else $('offset').onchange({target:$('offset')})
 }
 $('linePicker').onchange=e=>{
  const id=+e.target.value
  activate(model().active,id);api.seek(span().start)
 }
 $('cutAction').onclick=()=>edit(()=>{
  const t=current(),f=sourceFrame(t,model().frame)
  const prev=t.actions?.findLast(a=>a.at<=f)||api.first()
  const action={at:f,source:(prev.source||0)+f-(prev.at||0),...(prev.cycle?{cycle:prev.cycle,speed:prev.speed||1}:{pose:prev.pose})}
  if(!t.actions?.length)t.base=api.first()
  t.actions=[...(t.actions||[]),action].sort((a,b)=>a.at-b.at)
  api.status('New section at '+model().frame+'f. Pick a motion or pose for it.')
 })
 $('joinAction').onclick=()=>edit(()=>{
  const t=current(),f=sourceFrame(t,model().frame)
  const currentCut=t.actions?.findLast(a=>a.at<=f)
  t.actions=t.actions.filter(a=>a!==currentCut)
  if(!t.actions.length){delete t.actions;api.setFirst(t.base)}
 })
 $('clipEarlier').onclick=()=>move(span().start-1)
 $('clipLater').onclick=()=>move(span().start+1)
 new ResizeObserver(()=>{if(!dock.hidden)draw()}).observe(area)
 return {draw,reset,add,line,span,history,remember,number:()=>Math.max(0,selected)+1,selectMotion(){selected=-1;api.refresh()},invalidate(){last=''}}
}
