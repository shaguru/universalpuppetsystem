// Scene-level score. Store parameters, never the rendered sample buffer.
const presets={happy:[112,0,12],sad:[68,9,0],mystery:[82,2,5],comedy:[134,5,38],chase:[154,4,0],dream:[80,7,16],hero:[118,2,2],village:[99,7,24],spooky:[73,0,26],tender:[76,5,8]}
const titles={happy:'Happy',sad:'Sad',mystery:'Mysterious',comedy:'Comedy',chase:'Chase',dream:'Dreamy',hero:'Heroic',village:'Village',spooky:'Spooky',tender:'Tender'}
export const palette={
 timbre:{auto:'By mood',bell:'Glass bell',pluck:'Plucked',lead:'Soft synth',reed:'Reed',flute:'Air flute',horn:'Brass',chip:'8-bit lead',marimba:'Marimba',vibes:'Vibraphone',twang:'Banjo',keys:'Electric piano',ocarina:'Ocarina'},
 chords:{pad:'Warm pad',organ:'Drawbar organ',choir:'Cloud choir',bow:'Strings',harp:'Harp',keys:'Electric piano'},
 low:{bass:'Round',upright:'Upright',sub:'Deep sub',growl:'FM growl',rubber:'Rubber'},
 kit:{studio:'Studio',wood:'Woodblocks',club:'Club',brushes:'Brushes',arcade:'Arcade'},
 groove:{auto:'By mood',lilt:'Lilt',break:'Breakbeat',march:'March',skank:'Offbeat',pulse:'Four on floor',hush:'Sparse'},
 changes:{auto:'By mood',rise:'Rising',circle:'Circle',drift:'Drifting',pendulum:'Pendulum'}
}
const instruments=['timbre','chords','low','kit']
const randomInt=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n
const another=(arr,v)=>{const pool=arr.filter(x=>x!==v);return pool[randomInt(pool.length)]}
const autoLead={happy:'pluck',sad:'bell',mystery:'bell',comedy:'reed',chase:'pluck',dream:'bell',hero:'lead',village:'pluck',spooky:'reed',tender:'lead'}
export function shuffle(c,mode,locks=new Set()){
 const patch={},all=mode==='all'||mode==='surprise'
 const roll=k=>{
  if(!locks.has(k))patch[k]=another(Object.keys(palette[k]).filter(x=>x!=='auto'),k==='timbre'&&c.timbre==='auto'?autoLead[c.mood]:c[k])
 }
 if(all||mode==='band')instruments.forEach(roll)
 if(mode==='surprise'&&locks.has('timbre')&&c.timbre==='auto')patch.timbre=autoLead[c.mood]
 if(all||mode==='tune')patch.seed=(c.seed+1+randomInt(99999))%100000
 if(all||mode==='rhythm'){roll('groove');patch.swing=another([0,6,14,24,36,48],c.swing)}
 if(all||mode==='harmony')roll('changes')
 if(mode==='surprise'){
  patch.mood=another(Object.keys(titles),c.mood)
  patch.key=another(Array.from({length:12},(_,i)=>i),c.key)
  patch.bpm=presets[patch.mood][0]+randomInt(21)-10
  patch.space=10+randomInt(55)
 }
 return patch
}
const base={chords:'pad',low:'bass',kit:'studio',groove:'auto',changes:'auto',accents:[],mood:'happy',form:'bed',timbre:'auto',bpm:112,key:0,seed:23,swing:12,melody:66,harmony:72,bass:67,drums:49,space:35,frames:192,source:0,sourceFrames:0,offset:0,gain:36,fadeIn:4,fadeOut:12,muted:false,duck:45}
const max={bpm:188,key:11,seed:4294967295,swing:60,frames:7200,source:7199,sourceFrames:7200,offset:7199,fadeIn:7200,fadeOut:7200}
const min={bpm:48,frames:1}
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
const name=c=>titles[c.mood]+' '+(c.form==='theme'?'theme':'bed')+' · '+c.bpm+' bpm'
export function checkCue(raw,length=7200){
 if(raw==null)return null
 const c={...base,...raw}
 if(typeof raw!=='object'||Array.isArray(raw)||typeof c.mood!=='string'||Object.keys(c).some(k=>!Object.hasOwn(base,k))||typeof c.muted!=='boolean'||!Object.hasOwn(presets,c.mood)||!['theme','bed'].includes(c.form)||Object.keys(palette).some(k=>typeof c[k]!=='string'||!Object.hasOwn(palette[k],c[k])))throw Error('Invalid music cue')
 for(const k of Object.keys(base))if(typeof base[k]==='number'&&(!Number.isInteger(c[k])||c[k]<(min[k]??0)||c[k]>(max[k]??100)))throw Error('Invalid music '+k)
 if(!Array.isArray(c.accents)||c.accents.length>256||c.accents.some(a=>!Array.isArray(a)||a.length!==2||!Number.isInteger(a[0])||a[0]<0||a[0]>=7200||!['pop','thump','boing','zip'].includes(a[1])))throw Error('Invalid cartoon accent')
 if(c.source+c.frames>(c.sourceFrames||c.frames))throw Error('Trim exceeds the original score')
 if(c.offset+c.frames>length)throw Error('Music extends beyond the timeline')
 return c
}
export function scored(current,frames,fields){
 const c=checkCue(current||{frames})
 if(fields.mood&&fields.mood!==c.mood){
  if(!Object.hasOwn(presets,fields.mood))throw Error('Unknown mood')
  ;[c.bpm,c.key,c.swing]=presets[fields.mood]
 }
 const {random,...rest}=fields
 if(random&&!['all','band','tune','rhythm','harmony','surprise'].includes(random))throw Error('Unknown shuffle')
 return checkCue({...c,...shuffle(c,random),...rest})
}
let cache
export async function wave(cue){
 const {gain,fadeIn,fadeOut,duck,muted,offset,...notes}=cue
 const body=JSON.stringify(notes)
 if(cache?.body!==body){
  const blob=fetch('/api/music',{cache:'no-store',signal:AbortSignal.timeout(30000),method:'POST',headers:{'Content-Type':'application/json'},body}).then(async r=>{
   if(!r.ok)throw Error(await r.text())
   return new Blob([await r.arrayBuffer()],{type:'audio/wav'})
  })
  cache={body,blob}
  blob.catch(()=>{if(cache?.blob===blob)cache=null})
 }
 return cache.blob
}
export async function musicBuffer(ac,cue){
 const request=wave(cue),active=cache
 const blob=await request
 if(!cache||cache.decodedBlob!==blob){
  const data=await ac.decodeAudioData(await blob.arrayBuffer())
  if(active===cache){active.decodedBlob=blob;active.data=data}
  return data
 }
 return cache.data
}
export function playScore(ac,c,buffer,voices,frame,until,start){
 const from=Math.max(0,frame-c.offset),to=Math.min(c.frames,until-c.offset)
 if(from>=to||c.muted||!buffer)return
 const node=ac.createBufferSource(),gain=ac.createGain(),when=start+(from+c.offset)/24
 node.buffer=buffer;node.connect(gain).connect(ac.destination)
 const f=new Float32Array(to-from+1).fill(1)
 for(const l of voices){
  if(l.silent||!l.audio||l.gain===0)continue
  const a=l.offset-c.offset-from,b=a+l.audioFrames
  for(let i=Math.max(0,a-4);i<=Math.min(b+8,f.length-1);i++)f[i]=Math.min(f[i],1-c.duck/100*Math.min(1,(i-a+4)/4,(b+8-i)/8))
 }
 for(let i=0;i<f.length;i++){
  const at=i+from
  f[i]*=c.gain/100*(c.fadeIn?Math.min(1,at/c.fadeIn):1)*(c.fadeOut?Math.min(1,(c.frames-at)/c.fadeOut):1)
 }
 gain.gain.setValueCurveAtTime(f,when,(to-from)/24)
 node.start(when,from/24,(to-from)/24)
 return node
}
export function setupMusic(panel,editor,find){
 const labels={melody:'Melody',harmony:'Chords',bass:'Bass',drums:'Drums',space:'Echo',swing:'Swing',gain:'Volume',duck:'Lower under voices'}
 const slider=k=>'<label class="mixSlider">'+labels[k]+'<input type="range" data-cue="'+k+'" min="0" max="'+(max[k]??100)+'"><output></output></label>'
 const num=(k,title)=>'<label>'+title+'<input type="number" data-cue="'+k+'" min="'+(min[k]??0)+'" max="'+max[k]+'"></label>'
 const options=items=>Object.entries(items).map(([value,title])=>'<option value="'+value+'">'+title+'</option>').join('')
 const picker=(key,title)=>'<div class="soundField"><span>'+title+(instruments.includes(key)?'<label class="keepSound" title="Keep this instrument during shuffles"><input type="checkbox" data-keep="'+key+'">Keep</label>':'')+'</span><select aria-label="'+title+'" data-cue="'+key+'">'+options(palette[key])+'</select></div>'
 panel.innerHTML=`<div class="audioIntro"><b>Score</b><span>Sample-free stereo synth</span></div>
 <div id="moods">${Object.entries(titles).map(([id,title])=>'<button data-mood="'+id+'">'+title+'</button>').join('')}</div>
 <div class="diceBar"><select id="shuffleMode" aria-label="What to randomize"><option value="all">Full arrangement</option><option value="band">Instruments only</option><option value="tune">Melody seed only</option><option value="rhythm">Groove &amp; swing</option><option value="harmony">Chord progression</option><option value="surprise">Surprise me</option></select><button id="cueDice">⚄ Randomize</button><button id="undoDice" title="Undo last shuffle" aria-label="Undo last shuffle" disabled>↶</button></div>
 <div id="diceHint"></div>
 <div class="scorePreview"><button id="cuePreview">▶ Preview</button><canvas id="scoreWave" width="420" height="50"></canvas><span id="cueTime"></span></div>
 <div class="cueFields bandFields">${picker('timbre','Lead')}${picker('chords','Chords')}${picker('low','Bass')}${picker('kit','Drums')}${picker('groove','Groove')}${picker('changes','Progression')}</div>
 <div class="cueFields">
 <label>Arrangement<select data-cue="form"><option value="bed">Background</option><option value="theme">Theme song</option></select></label>

 <label>Key<select data-cue="key">${options(['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'])}</select></label>
 ${num('bpm','Tempo · BPM')}${num('seed','Variation seed')}<label>Start frame<input type="number" data-cue="offset" min="0" max="7199"></label>
 ${num('frames','Duration · frames')}${num('fadeIn','Fade in · frames')}${num('fadeOut','Fade out · frames')}
 </div>
 <div class="cueActions"><button id="cueFit">Fit scene</button><button id="cueHere">At playhead</button><button id="cueBars">8 bars</button><button id="cueWav" title="Save the isolated stereo score at full level">Save WAV</button></div>
 ${slider('gain')}${slider('duck')}
 <details><summary>Cartoon sound accents · <span id="cueCount"></span></summary>
 <div class="cueActions"><select id="cueNoise"><option>pop</option><option>thump</option><option>zip</option><option>boing</option></select><button id="cueHit">Add at playhead</button></div><div class="cueActions" id="cueHits"></div></details>
 <details><summary>Mixer &amp; echo</summary>${['melody','harmony','bass','drums','space','swing'].map(slider).join('')}</details>
 <div class="cueActions commit"><button id="cueApply">Add to timeline</button><button id="cueRevert">Revert</button><button id="cueMute">Mute</button><button id="cueRemove">Remove</button></div>
 <div id="cueNote" role="status"></div>`
 const $=id=>panel.querySelector('#'+id),fields=[...panel.querySelectorAll('[data-cue]')]
 const row=find('musicTrack'),clip=find('scoreClip'),rail=find('scoreRail')
 let draft={...base,frames:editor.duration()},clean=JSON.stringify(draft),saved=null,previous,ac,player,ticket=0,drag
 const note=t=>$('cueNote').textContent=t
 function stop(){ticket++;if(player){player.stop();player=null}$('cuePreview').textContent='▶ Preview'}
 const dirty=()=>JSON.stringify(draft)!==JSON.stringify(saved)
 $('cueHit').onclick=()=>{
  const f=editor.voiceInfo().at-draft.offset
  if(f<0||f>=draft.frames||draft.accents.length>=256)return note('Move the playhead inside the score. Limit 256 sounds.')
  change({accents:[...draft.accents,[draft.source+f,$('cueNoise').value]].sort((a,b)=>a[0]-b[0])})
 }
 function show(){
  $('cueCount').textContent=draft.accents.length
  $('cueHits').replaceChildren(...draft.accents.map(([f,label],i)=>{
   const b=document.createElement('button');b.textContent='F'+(f-draft.source+draft.offset)+' '+label+' ×';b.title='Remove accent'
   b.onclick=()=>change({accents:draft.accents.filter((_,j)=>j!==i)});return b
  }))
  for(const b of panel.querySelectorAll('[data-mood]'))b.setAttribute('aria-pressed',draft.mood===b.dataset.mood)
  for(const input of fields){
   const k=input.dataset.cue
   if(input.ownerDocument.activeElement!==input||input.type!=='number')input.value=draft[k]
   if(input.type==='range')input.nextElementSibling.textContent=draft[k]+'%'
  }
  $('cueTime').title='Source frame '+draft.source+' · Change duration to recompose from the beginning'
  $('cueTime').textContent=(draft.frames/24).toFixed(1)+'s'
  $('cueApply').textContent=saved?'Update music':'Add to timeline'
  $('cueMute').textContent=saved?.muted?'Unmute':'Mute'
  $('cueRevert').disabled=JSON.stringify(draft)===clean&&previous===undefined
  $('cueRemove').disabled=$('cueMute').disabled=!saved
  $('cueRevert').textContent=JSON.stringify(draft)!==clean?'Revert':'Undo'
  $('cueApply').disabled=!!saved&&!dirty()
  note(saved&&dirty()?'Previewing edits. Choose Update music to keep them.':draft.offset+draft.frames>editor.duration()?'Adding this cue extends the scene.':saved?'In scene · drag the gold clip to move or trim it.':'Choose a mood, then preview the score.')
 }
 function draw(){
  row.hidden=!saved
  if(!saved)return
  const n=editor.duration()
  clip.style.left=saved.offset*100/n+'%';clip.style.width=saved.frames*100/n+'%'
  clip.classList.toggle('quiet',saved.muted)
  clip.firstElementChild.textContent=(saved.muted?'Muted · ':'')+name(saved)
  clip.setAttribute('aria-label',name(saved)+' at frame '+saved.offset+', length '+saved.frames+' frames. Arrow keys move the cue.')
  clip.title=name(saved)+' · '+saved.offset+'–'+(saved.offset+saved.frames-1)+'f'
 }
 const rolls=[]
 function sync(c,remember=true){
  rolls.length=0;$('undoDice').disabled=true
  stop()
  if(remember)previous=saved
  else previous=undefined
  saved=c
  draft={...(c||{...base,frames:editor.duration()})}
  clean=JSON.stringify(draft);draw();show();waveform()
 }
 function apply(c){
  try{editor.setMusic(checkCue(c))}catch(e){note(e.message)}
 }
 function change(next,roll=false){
  if(!roll){rolls.length=0;$('undoDice').disabled=true}
  stop();draft={...draft,...next};draft.frames=clamp(draft.frames,1,7200-draft.offset)
  if(Object.hasOwn(next,'frames')){draft.sourceFrames=0;draft.source=0}
  waveform();show()
 }
 function waveform(buffer){
  const cv=$('scoreWave'),g=cv.getContext('2d')
  g.clearRect(0,0,420,50);g.fillStyle='#7eedde'
  if(!buffer&&cache?.data){const {gain,fadeIn,fadeOut,duck,muted,offset,...notes}=draft;if(cache.body===JSON.stringify(notes))buffer=cache.data}
  if(!buffer){g.fillStyle='#486278';g.fillRect(0,24,420,2);return}
  const a=buffer.getChannelData(0),step=a.length/105
  for(let i=0;i<105;i++){
   let peak=0
   for(let j=0;j<step;j+=Math.ceil(step/160))peak=Math.max(peak,Math.abs(a[Math.floor(i*step+j)]||0))
   g.fillRect(4*i,24-24*peak,2,2+48*peak)
  }
 }
 for(const b of panel.querySelectorAll('[data-mood]'))b.onclick=()=>{
  const mood=b.dataset.mood,[bpm,key,swing]=presets[mood]
  change({mood,bpm,key,swing})
 }
 for(const el of fields)el.addEventListener(el.type==='range'?'input':'change',()=>{
  const k=el.dataset.cue
  const value=typeof base[k]==='number'?clamp(Math.round(+el.value||0),min[k]??0,max[k]??100):el.value
  change({[k]:value});el.value=draft[k]
 })
 const hints={all:'New band, tune, progression and groove. Keeps mood, tempo and key.',band:'Keep the notes and rhythm. Tick Keep to pin a favorite sound.',tune:'Change the note pattern within this groove.',rhythm:'Try a new beat and swing with the same band.',harmony:'Keep the band and beat. Try another chord sequence.',surprise:'New mood, key, tempo, space and arrangement. Keeps timing and mix levels.'}
 const mode=$('shuffleMode')
 mode.onchange=()=>$('diceHint').textContent=hints[mode.value]
 mode.onchange()
 function reroll(patch){
  const preview=!!player
  change(patch,true);$('undoDice').disabled=!rolls.length
  if(preview)$('cuePreview').click()
 }
 $('cueDice').onclick=()=>{
  const locks=new Set([...panel.querySelectorAll('[data-keep]:checked')].map(b=>b.dataset.keep))
  const patch=shuffle(draft,mode.value,locks)
  if(!Object.keys(patch).length)return note('Uncheck Keep for at least one instrument.')
  rolls.push(Object.fromEntries(Object.keys(patch).map(k=>[k,draft[k]])))
  if(rolls.length>20)rolls.shift()
  reroll(patch)
 }
 $('undoDice').onclick=()=>{if(rolls.length)reroll(rolls.pop())}
 $('cueHere').onclick=()=>change({offset:editor.voiceInfo().at})
 $('cueFit').onclick=()=>change({offset:0,frames:editor.duration()})
 $('cueBars').onclick=()=>change({frames:Math.round(32*24*60/draft.bpm)})
 $('cueApply').onclick=()=>apply({...draft})
 $('cueMute').onclick=()=>{const edits={...draft,muted:!saved.muted};apply({...saved,muted:!saved.muted});draft=edits;show()}
 $('cueRemove').onclick=()=>apply(null)
 $('cueRevert').onclick=()=>{if(JSON.stringify(draft)!==clean){draft=JSON.parse(clean);change({})}else apply(previous)}
 async function download(cue){
  try{
   const c=checkCue({...cue}),blob=await wave(c),a=document.createElement('a')
   a.download=c.mood+'-'+c.seed+'.wav';a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }catch(e){note(e.message);return e.message}
 }
 $('cueWav').onclick=()=>download(draft)
 $('cuePreview').onclick=async()=>{
  if(player)return stop()
  const token=++ticket
  try{
   editor.pause()
   ac??=new AudioContext();await ac.resume()
   const c=checkCue({...draft,muted:false,offset:0})
   const buf=await musicBuffer(ac,c)
   if(token!==ticket)return
   waveform(buf);player=playScore(ac,c,buf,[],0,c.frames,ac.currentTime+.025)
   $('cuePreview').textContent='■ Stop'
   player.onended=()=>{if(token===ticket)stop()}
  }catch(e){stop();note(e.message)}
 }
 const open=()=>find('modeMusic').click()
 clip.onclick=e=>{if(!e.detail)open()}
 clip.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key)||!saved)return
  e.preventDefault();e.stopPropagation()
  const delta=(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?12:1)
  apply({...saved,offset:clamp(saved.offset+delta,0,editor.duration()-saved.frames)})
 }
 find('editScore').onclick=open
 clip.onpointerdown=e=>{
  if(e.button!==0)return
  clip.focus({preventScroll:true})
  e.preventDefault();e.stopPropagation();editor.pause()
  drag={x:e.clientX,c:saved,mode:e.target.dataset.edge,scale:editor.duration()/rail.clientWidth}
  clip.setPointerCapture(e.pointerId)
 }
 clip.onpointermove=e=>{
  if(!drag)return
  const {c,x,mode,scale}=drag,d=Math.round((e.clientX-x)*scale),last=c.offset+c.frames
  const offset=mode==='end'?c.offset:clamp(c.offset+d,0,mode==='start'?last-1:editor.duration()-c.frames)
  const frames=mode==='start'?last-offset:mode==='end'?clamp(c.frames+d,1,editor.duration()-offset):c.frames
  saved={...c,offset,frames}
  if(mode&&(offset!==c.offset||frames!==c.frames)){
   const source=mode==='start'?c.source+offset-c.offset:c.source
   saved.source=Math.max(0,source)
   saved.sourceFrames=Math.max(c.sourceFrames||c.frames,saved.source+frames)
   if(saved.source+frames>7200)saved.frames=7200-saved.source
   if(source<0){saved.offset-=source;saved.frames+=source}
  }
  draw()
 }
 clip.onpointerup=()=>{
  if(!drag)return
  const next=saved;saved=drag.c;drag=null
  if(next.offset===saved.offset&&next.frames===saved.frames){draw();open()}
  else apply(next)
 }
 clip.onpointercancel=()=>{if(drag){saved=drag.c;drag=null;draw()}}
 find('takePlay').addEventListener('click',stop)
 show();waveform()
 return {draw,sync,stop,pending:()=>JSON.stringify(draft)!==clean,download:()=>download(saved)}
}
