import {effects} from './reactions.js'
import {scored} from './music.js'
const cams=['wide','close','follow','shake'],moods=['happy','sad','mystery','comedy','chase','dream','hero','village','spooky','tender']
function check(cond,msg){if(!cond)throw Error(msg)}
function node(tag,parent,label=''){const n=document.createElement(tag);n.textContent=label;parent.append(n);return n}
function choice(host,label,list,selected,fn){
 const el=node('select',node('label',host,label))
 for(const [id,name] of list)el.add(new Option(name,id))
 el.value=selected;el.onchange=()=>fn(el.value)
 return el
}
const pairs=list=>list.map(s=>[s,s])
function input(host,name,v,fn,type='text',min,max,step=1){
 const el=node('input',node('label',host,name))
 el.type=type;el.value=v
 if(type==='number'){el.min=min;el.max=max;el.step=step;el.required=true}else el.maxLength=500
 el.onchange=()=>{if(el.reportValidity())fn(type==='number'?+el.value:el.value);else el.value=v}
 return el
}
const encoded=blob=>new Promise((resolve,reject)=>{
 const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=reject;r.readAsDataURL(blob)
})
const stamp=f=>Math.floor(f/1440)+':'+String(Math.floor(f%1440/24)).padStart(2,'0')
export function storyboard(studio){
 const {designer,state}=studio
 const dialog=node('dialog',document.body);dialog.id='storyboard'
 dialog.innerHTML=`<header><b>Storyboard</b><span></span><button id="sbSave">Save draft</button><button id="sbClose">Back to chat</button></header>
 <nav></nav><section></section><footer><div role="status"></div><audio controls hidden></audio><button id="sbPrev">Back</button><button id="sbNext">Approve cast</button></footer>`
 const $=s=>dialog.querySelector(s),body=$('section'),nav=$('nav'),next=$('#sbNext'),prev=$('#sbPrev'),audio=$('audio')
 const say=s=>$('[role=status]').textContent=s
 let voices,menu,board,step=0,approved=0,waiting=false,url,origin,active=0
 const renders=new Map(),motions=()=>[...state.library.cycles,...state.library.poses]
 const roles=()=>board.cast.map((c,i)=>[i,c.name])
 const frames=()=>board.shots.reduce((s,b)=>s+b.frames,0)
 const summary=()=>{$('header span').textContent=board.shots.length+' shots · '+stamp(frames())+' · '+frames()+'f'}
 const stop=()=>{audio.pause();audio.hidden=true;if(url)URL.revokeObjectURL(url);url=null}
 dialog.onclose=stop;dialog.onkeydown=e=>e.stopPropagation();dialog.oncancel=e=>{if(waiting)e.preventDefault()}
 $('#sbClose').onclick=()=>dialog.close()
 function changed(){approved=step;summary();tabs();say('Review changes before approving.')}
 async function task(fn){
  if(waiting)return
  waiting=dialog.inert=true
  try{await fn()}catch(e){say(e.message)}finally{waiting=dialog.inert=false}
 }
 function portable(){
  return {reply:board.reply,mood:board.mood,cast:board.cast.map(c=>({name:c.name,slug:c.published?.slug||c.slug,parts:c.parts,colors:c.colors,...c.settings})),
   shots:board.shots.map(({frames,...s})=>({...s,seconds:frames/24,location:studio.sets()[s.set].file}))}
 }
 $('#sbSave').onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(portable(),null,2)],{type:'application/json'}))
  a.download='Storyboard.story.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 async function prompt(q,history){
  menu=await designer.menu()
  voices=await (await fetch('/voices.json')).json()
  return `You are a cartoon storyboard director. No tools. Output only compact JSON. Schema:
{"reply":"short synopsis","mood":"comedy","cast":[{"slug":"existing slug or new","name":"Pip","parts":{"head_base":"Round","torso":"Hoodie"},"colors":{"torso":"#7833cc"},"engine":"Paradee","voice":"am_puck","pitch":1,"speed":1}],"shots":[{"actor":0,"with":[1],"set":0,"motion":"walk_happy","camera":"wide","seconds":4,"line":"Hello!","beat":"He arrives."}]}
Use zero-based actor and set indices. Up to 12 performers, 1–150 shots and 300 seconds total. For long stories use 5–12 second shots. Honor requested duration exactly. Use separate shots for distinct beats. with lists other visible actor indices. Use only listed slugs or "new" for described new actors. For new choose exact menu names for head_base, hair_front, eye, brow, mouth, torso, leg, foot and relevant accessories. Optional hex colors by part key. For existing actors omit parts/colors. Choose a fitting voice. English Paradee af/bf feminine and am/bm masculine or VelvetVoice. Vietnamese VieNeu. pitch -8..8, speed 0.65..1.5. Only one speaker per shot. Empty line means silent. Keep lines short enough. Only provided IDs. Optional effect per shot can be one of ${effects.filter(x=>x!=="Speech"&&x!=="Thought").join(", ")}.
Cameras ${cams} moods ${moods}
Voices ${JSON.stringify(voices)}
Parts ${JSON.stringify(menu)}
Models ${state.catalog.map(c=>c.slug).join(' ')}
Motions ${motions().map(m=>m.id).join(' ')}
Sets ${studio.sets().map((s,i)=>i+' '+s.name).join('|')}
Earlier chat ${JSON.stringify(history)}
${history.length&&board?'Previous draft for revisions: '+JSON.stringify(portable()).slice(0,14000):''}
User story ${JSON.stringify(q)}`
 }
 function validate(raw){
  check(Array.isArray(raw.cast)&&raw.cast.length&&raw.cast.length<=12&&Array.isArray(raw.shots)&&raw.shots.length&&raw.shots.length<=150,'Ask for 1–12 performers and 1–150 shots.')
  const cast=raw.cast.map((c,i)=>{
   const match=state.catalog.find(x=>x.slug===c.slug)
   check(match||c.slug==='new','Unknown performer '+(i+1)+'. Try the exact cast name.')
   const name=match?.name||String(c.name||'').trim()
   check(name&&name.length<=50&&!/[<>"&\x00-\x1f]/.test(name),'Use a simple character name.')
   const settings={engine:c.engine,voice:c.voice,pitch:+c.pitch||0,speed:+c.speed||1}
   check(Object.hasOwn(voices,c.engine)&&voices[c.engine].includes(c.voice)&&Math.abs(settings.pitch)<=8&&settings.speed>=.65&&settings.speed<=1.5,'Invalid voice for '+name)
   return {name,slug:c.slug,settings,parts:{...c.parts},colors:{...c.colors}}
  })
  const shots=raw.shots.map((s,i)=>{
   if(typeof s.location==='string')s.set=studio.sets().findIndex(place=>place.file===s.location)
   const frames=Math.round(s.seconds*24)
   check(Number.isInteger(s.actor)&&cast[s.actor]&&Number.isInteger(s.set)&&studio.sets()[s.set]&&motions().some(m=>m.id===s.motion)&&cams.includes(s.camera)&&frames>=2&&frames<=7200,'Check shot '+(i+1)+' for an unknown performer, location, motion or duration.')
   const others=Array.isArray(s.with)?s.with.filter(n=>Number.isInteger(n)&&cast[n]&&n!==s.actor):[]
   return {effect:effects.includes(s.effect)?s.effect:'None',actor:s.actor,with:[...new Set(others)],frames,set:s.set,motion:s.motion,camera:s.camera,line:String(s.line||'').slice(0,500),beat:String(s.beat||'').slice(0,200)}
  })
  check(shots.reduce((n,b)=>n+b.frames,0)<=7200,'This draft exceeds five minutes. Ask for fewer shots or a shorter story.')
  return {cast,shots,mood:[...moods,'Silent'].includes(raw.mood)?raw.mood:'comedy',reply:String(raw.reply||'').slice(0,600)}
 }
 function tabs(){
  nav.replaceChildren()
  for(const [i,name] of ['Cast','Shots','Voices','Final review'].entries()){
   const b=node('button',nav,(i<approved?'✓ ':i+1+'  ')+name)
   b.disabled=i>approved;b.setAttribute('aria-pressed',step===i);b.onclick=()=>task(()=>show(i))
  }
 }
 async function show(n){
  step=n;stop();tabs();body.replaceChildren();body.scrollTop=0;summary()
  prev.disabled=!n;next.textContent=['Approve cast','Approve shots','Approve voices','Create timeline'][n]
  say(['Draft only. New puppets are saved after final approval.','Click a shot to adjust timing, location or performance.','Audition locally. Generated lines include lip sync.','Save your current scene before replacing it.'][n])
  if(n===0)await castPage()
  if(n===1)shotsPage()
  if(n===2)voicePage()
  if(n===3)finalPage()
 }
 async function castPage(){
  node('p',body,board.reply)
  for(const c of board.cast){
   const card=node('article',body),pic=node('div',card),right=node('div',card)
   node('h3',right,c.name)
   const options=[[c.slug,c.slug==='new'?'New puppet':'From cast'],...state.catalog.filter(a=>a.slug!==c.slug).map(a=>[a.slug,a.name])]
   choice(right,'Performer',options,c.slug,v=>{
    const entry=state.catalog.find(a=>a.slug===v)
    if(!entry)return
    c.slug=v;c.name=entry.name;delete c.published;changed();task(()=>show(0))
   })
   if(c.slug!=='new'){const im=node('img',pic);im.src='/puppets/'+c.slug+'/thumb.png';im.alt=c.name;continue}
   const cv=node('canvas',pic);cv.width=cv.height=260
   const parts=node('details',right)
   node('summary',parts,'Adjust parts & colors')
   const grid=node('div',parts);grid.className='sbFields'
   const info=node('p',right)
   const render=async()=>{
    const {recipe,labels}=designer.design(c.name,c.parts,c.colors)
    if(board.cast.some(a=>state.catalog.find(x=>x.slug===a.slug)?.ip==='VanTich'))recipe.collection='VanTich'
    c.recipe=recipe;info.textContent=labels.join(' · ')
    await designer.preview(recipe,cv);c.thumb=cv.toDataURL()
   }
   for(const [slot,list] of Object.entries(menu)){
    const pair=node('div',grid),update=()=>{delete c.published;changed();task(render)}
    choice(pair,slot.replaceAll('_',' '),[['','Default'],...pairs(list)],c.parts[slot]||'',v=>{c.parts[slot]=v;update()})
    const tint=node('input',pair);tint.type='color';tint.title='Tint '+slot
    tint.value=/^#[0-9a-f]{6}$/i.test(c.colors[slot])?c.colors[slot]:'#888888'
    tint.onchange=()=>{c.colors[slot]=tint.value;update()}
   }
   await render()
  }
 }
 function strip(host){
  const list=node('div',host);list.className='sbStrip'
  let f=0
  board.shots.forEach((s,i)=>{
   const b=node('button',list),place=studio.sets()[s.set]
   const img=node('img',b);img.src=place.file+'.thumb.jpg';img.alt=place.name;img.loading='lazy'
   const plate=node('div',b);plate.className='sbPlate';plate.append(img)
   const onstage=[s.actor,...s.with].sort((x,y)=>x-y)
   for(const [j,index] of onstage.entries()){
    if(s.camera==='close'&&index!==s.actor)continue
    const c=board.cast[index],p=node('img',plate)
    p.alt=c.name;p.src=c.thumb||'/puppets/'+c.slug+'/thumb.png'
    p.style.left=(s.camera==='close'?50:50+(j-(onstage.length-1)/2)*Math.min(35,84/onstage.length))+'%'
    p.style.height=(s.camera==='close'?119:c.slug==='mla_01_phat_wang'?49:c.slug==='mla_10_mama_wok'?81:65)+'%'
    if(j>0)p.style.transform='translateX(-50%) scaleX(-1)'
   }
   node('b',b,(i+1)+' · '+stamp(f)+' · '+board.cast[s.actor].name)
   node('span',b,place.name);node('span',b,s.camera+' · '+s.frames+'f')
   b.setAttribute('aria-pressed',step===1&&active===i)
   b.onclick=()=>{active=i;task(()=>show(1))}
   f+=s.frames
  })
  return list
 }
 function shotsPage(){
  const s=board.shots[active],grid=node('div',body);grid.className='sbFields'
  const refresh=()=>{changed();shots.remove();shots=strip(body)}
  choice(grid,'Performer',roles(),s.actor,v=>{s.actor=+v;s.with=s.with.filter(i=>i!==+v);changed();task(()=>show(1))})
  choice(grid,'Location',studio.sets().map((a,i)=>[i,a.name]),s.set,v=>{s.set=+v;refresh()})
  choice(grid,'Motion',motions().map(m=>[m.id,m.name]),s.motion,v=>{s.motion=v;changed()})
  choice(grid,'Effect',pairs(['None',...effects.filter(x=>x!=='Speech'&&x!=='Thought')]),s.effect,v=>{s.effect=v;changed()})
  choice(grid,'Camera',pairs(cams),s.camera,v=>{s.camera=v;refresh()})
  input(grid,'Frames · 24 fps',s.frames,v=>{s.frames=v;refresh()},'number',2,7200)
  input(grid,'Dialogue',s.line,v=>{s.line=v;changed()})
  const row=node('div',body);row.className='sbRow'
  for(const [i,name] of roles())if(i!==s.actor){
   const l=node('label',row),cb=node('input',l);cb.type='checkbox';cb.checked=s.with.includes(i);l.append('Show '+name)
   cb.onchange=()=>{s.with=cb.checked?[...s.with,i]:s.with.filter(j=>j!==i);changed()}
  }
  node('p',body,'Shot '+(active+1)+' · '+s.beat)
  let shots=strip(body)
 }

 function voicePage(){
  const row=node('div',body);row.className='sbRow'
  const cb=node('input',row);cb.type='checkbox';cb.id='sbSpeak';cb.checked=board.speak||false
  const label=node('label',row,'Generate all spoken lines & lip sync on approval');label.htmlFor=cb.id
  cb.onchange=()=>{board.speak=cb.checked;changed()}
  node('p',body,'Leave unchecked for silent speech bubbles and dialogue notes. Local generation requires VoiceLab and can take several minutes.')
  for(const [i,c] of board.cast.entries()){
   const card=node('article',body),left=node('div',card),grid=node('div',card);grid.className='sbFields'
   node('h3',left,c.name)
   const b=node('button',left,'▶ Audition')
   const v=c.settings
   choice(grid,'Engine',pairs(Object.keys(voices)),v.engine,id=>{v.engine=id;v.voice=voices[id][0];changed();task(()=>show(2))})
   choice(grid,'Voice',pairs(voices[v.engine]),v.voice,id=>{v.voice=id;changed()})
   input(grid,'Pitch · semitones',v.pitch,x=>{v.pitch=x;changed()},'number',-8,8,.1)
   input(grid,'Speed ×',v.speed,x=>{v.speed=x;changed()},'number',.65,1.5,.01)
   const line=board.shots.find(s=>s.actor===i&&s.line)?.line||(v.engine==='VieNeu'?'Xin chào, tôi đã sẵn sàng.':'Hello! I am ready for my scene.')
   const sample=input(grid,'Audition text',line,()=>{})
   b.onclick=()=>task(async()=>{
    stop();say('Generating '+c.name+' locally…')
    const {blob}=await speech(v,sample.value.trim())
    audio.src=url=URL.createObjectURL(blob);audio.hidden=false;await audio.play();say('Listen and adjust before approval.')
   })
  }
 }
 async function speech(v,text){
  const body=JSON.stringify({...v,text})
  if(!renders.has(body)){
   const r=await fetch('/api/voice',{method:'POST',headers:{'Content-Type':'application/json'},body})
   if(!r.ok)throw Error('VoiceLab unavailable for '+v.engine+'. Choose another engine or use silent timing. '+(await r.text()).slice(-120))
   renders.set(body,{blob:await r.blob()})
  }
  return renders.get(body)
 }
 async function voicedLine(settings,text){
  const take=await speech(settings,text)
  if(!take.line){
   const audio=await encoded(take.blob),{frames,speech:keys,peaks}=await studio.analyzeLine(audio)
   take.line={audio,audioFrames:frames,speech:keys,peaks}
  }
  return take.line
 }
 // Render into a private copy. The open timeline stays intact on cancellation or failure.
 const generate=studio.ui('voiceNotes'),progress=node('dialog',document.body)
 progress.id='voiceProgress'
 const heading=node('h3',progress,'Generating voices locally')
 const message=node('p',progress),meter=node('progress',progress),stopBtn=node('button',progress,'Cancel')
 message.setAttribute('role','status')
 let running=false
 generate.onclick=async()=>{
  if(running)return
  const api=studio.editor.production
  api.pause()
  running=true
  let cancelled=false
  stopBtn.onclick=()=>{cancelled=true;progress.close()}
  progress.oncancel=()=>{cancelled=true}
  generate.disabled=true
  try{
   const origin=studio.snapshot(),copy=structuredClone(origin)
   const {actors,stage}=copy.doc,notes=stage.notes
   check(notes?.length&&actors.every(a=>!a.audio&&!a.lines?.length),'Only silent timelines can be voiced in bulk.')
   meter.max=notes.length;meter.value=0
   heading.textContent='Generating voices locally'
   stopBtn.textContent='Cancel'
   progress.showModal()
   for(const [i,n] of notes.entries()){
    const a=actors.find(t=>t.uid===n.uid)
    check(a?.voiceProfile,'Select a voice for line '+(i+1))
    message.textContent='Line '+(i+1)+' of '+notes.length+' · '+n.text
    const clip=await voicedLine(a.voiceProfile,n.text)
    if(cancelled)return
    check(clip.audioFrames<=n.length,'Line '+(i+1)+' needs '+clip.audioFrames+' frames. Shorten the text or increase the voice speed.')
    const line={...clip,offset:n.at,name:n.text.slice(0,70)}
    if(a.audio)(a.lines??=[]).push(line)
    else Object.assign(a,line)
    if(a.direction?.scratch)for(const f of Object.keys(a.direction.scratch)){
     if(+f>=n.at&&+f<n.at+n.length)delete a.direction.scratch[f]
    }
    meter.value=i+1
   }
   check(JSON.stringify(studio.snapshot().doc)===JSON.stringify(origin.doc),'The scene changed. Try again to voice the updated timeline.')
   progress.close()
   await studio.commit(copy)
   api.status(notes.length+' spoken lines ready. Press Play take and save the voiced project.')
   renders.clear()
  }catch(e){
   if(cancelled)return
   heading.textContent='Could not finish dialogue'
   message.textContent=e.message
   stopBtn.textContent='Close'
   if(!progress.open)progress.showModal()
  }finally{running=false;generate.disabled=false}
 }
 async function lines(){
  const clips=[]
  for(const [i,s] of board.shots.entries()){
   if(!s.line||!board.speak){clips.push(null);continue}
   say('Rendering dialogue · shot '+(i+1)+' of '+board.shots.length)
   const clip=await voicedLine(board.cast[s.actor].settings,s.line)
   check(clip.audioFrames<=s.frames,'Shot '+(i+1)+' needs '+clip.audioFrames+' frames. Increase its length in Shots or shorten the line.')
   clips.push(clip)
  }
  board.clips=clips
 }
 function finalPage(){
  node('h3',body,'Review before creating the timeline')
  node('p',body,board.reply)
  node('p',body,board.cast.map(c=>c.name+' · '+c.settings.voice+(c.slug==='new'?' (new puppet)':'')).join('   /   '))
  node('p',body,board.speak?board.clips.filter(Boolean).length+' recorded lines with lip sync.':'Text only with mouth timing. Choose Generate voices on the timeline to add speech later.')
  choice(body,'Score',pairs([...moods,'Silent']),board.mood,v=>{board.mood=v})
  if(board.speak){
   const lines=node('details',body)
   node('summary',lines,'Listen to the finished lines')
   board.clips.forEach((clip,i)=>{
    if(!clip)return
    const row=node('p',lines)
    const b=node('button',row,'▶ '+(i+1)+' · '+board.cast[board.shots[i].actor].name)
    b.onclick=()=>task(async()=>{
     stop()
     audio.src=url=URL.createObjectURL(new Blob([Uint8Array.from(atob(clip.audio),c=>c.charCodeAt(0))],{type:'audio/wav'}))
     audio.hidden=false;await audio.play()
    })
    row.append(' '+board.shots[i].line)
   })
  }
  node('p',body,'Create timeline saves new puppets to Cast and replaces the open shot. You can still edit the result before exporting.')
  strip(body)
 }
 async function commit(){
  const now=studio.snapshot()
  check(JSON.stringify(now.doc)===JSON.stringify(origin.doc),'The current scene changed. Save your edits first, then reopen Review draft.')
  if(!confirm('Save new characters to Cast and replace the current timeline with this storyboard? Save the current project first if needed.'))return
  const actors=[],duration=frames()
  for(const [i,c] of board.cast.entries()){
   say('Preparing '+c.name+'…')
   if(c.slug==='new'&&!c.published)c.published=await designer.publish(c.recipe)
   const actor=await studio.newActor(c.published?.slug||c.slug,duration,640)
   actor.uid=crypto.randomUUID();actor.base.view='three_quarter';actor.actions=[]
   actor.direction={visible:{},facing:{},effects:[],scratch:{}}
   actor.voiceProfile={...c.settings}
   actors.push(actor)
  }
  const stage={sets:{},camera:{},notes:[]}
  let f=0,previous
  for(const [i,s] of board.shots.entries()){
   const a=actors[s.actor],d=a.direction,end=f+s.frames-1,place=studio.sets()[s.set].file
   if(place!==previous)stage.sets[f]=place
   previous=place
   const visible=[s.actor,...s.with].sort((x,y)=>x-y)
   for(const [j,t] of actors.entries()){
    const rank=visible.indexOf(j)
    if(!f||Object.values(t.direction.visible).at(-1)!==(rank>=0))t.direction.visible[f]=rank>=0
    if(rank<0)continue
    const x=640+(rank-(visible.length-1)/2)*Math.min(446,1070/visible.length)
    const m=s.actor===j?s.motion:'idle_breathe'
    const choice=state.library.cycles.some(c=>c.id===m)?{cycle:m,speed:1}:{pose:m}
    if(f)t.actions.push({at:f,...choice})
    else{delete t.base.cycle;Object.assign(t.base,choice)}
    const travel=/^walk_|^run_/.test(m)?(x>640?-1:1)*(visible.length===1?490:152):0
    t.root.x[f]=x-travel/2;t.root.x[end]=x+travel/2;t.direction.facing[f]=x>640
   }
   const camera=stage.camera[f]={x:640,y:360,z:1,roll:0,ease:'hold'}
   if(['close','follow'].includes(s.camera))Object.assign(camera,{z:s.camera==='close'?1.85:1.25,follow:a.uid,height:.58})
   if(s.camera==='shake')Object.assign(camera,{z:1.1,shake:12})
   if(s.effect!=='None')d.effects.push({at:f,length:s.frames,name:s.effect})
   if(s.line){
    const clip=board.clips[i],length=clip?.audioFrames||s.frames
    stage.notes.push({at:f,length,uid:a.uid,text:s.line})
    d.effects.push({at:f,length,name:'Speech',text:s.line,size:60,y:105})
    if(clip){
     const line={...clip,name:board.cast[s.actor].name+' · '+(i+1),offset:f}
     if(a.audio)(a.lines??=[]).push(line);else Object.assign(a,line)
    }else{
     for(let n=0;n<length-2;n+=3)d.scratch[f+n]=['mouth_a','mouth_o','mouth_ei','mouth_mbp'][n/3%4]
     d.scratch[end]=null
    }
   }
   f+=s.frames
  }
  const doc={version:2,fps:24,frames:duration,actors,stage,backdrop:'paper'}
  if(board.mood!=='Silent')doc.music=scored(null,duration,{mood:board.mood,random:'all',gain:28})
  await studio.commit({doc,active:board.shots[0].actor,frame:0})
  dialog.close();studio.ui('closeAgent').click();studio.ui('cameraView').click()
  studio.editor.production.status('Storyboard ready. Play take previews the scene. Use Generate voices for text-only dialogue.')
 }
 prev.onclick=()=>task(()=>show(step-1))
 next.onclick=()=>task(async()=>{
  check(frames()<=7200,'Shorten the draft to five minutes or less.')
  if(step===3){stop();return commit()}
  if(step===2){stop();await lines()}
  approved=Math.max(approved,step+1);await show(step+1)
 })
 return {prompt,async load(file){
  const data=JSON.parse(await file.text())
  await prompt('',[])
  await this.review(data,studio.snapshot())
 },async review(packet,ctx){
  const candidate=validate(packet)
  board=candidate;active=approved=0;origin=ctx;renders.clear()
  dialog.showModal();await show(0)
 },open(){origin=studio.snapshot();dialog.showModal();task(()=>show(step))}}
}
