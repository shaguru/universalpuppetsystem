export function setupMic(state,editor){
 const d=document.createElement('dialog')
 document.body.append(d);d.id='mic'
 d.innerHTML=`<header><strong>Record voice</strong><span></span><button id="micClose">Close</button></header>
 <button id="recordMic">● Record</button> <input type="file" accept="audio/*" aria-label="Load recording">
 <audio controls></audio><select aria-label="Voice effect"></select>
 <section></section><button id="saveFX">Save for character</button> <button id="hearFX">Preview effect</button>
 <audio controls></audio><label>Start frame <input type="number" min="0" max="7199"></label>
 <label id="micReplace"><input type="checkbox"> Replace selected line</label><button id="syncFX">Add & lip sync</button><p role="status"></p>`
 const q=s=>d.querySelector(s),msg=t=>q('p').textContent=t,rec=q('#recordMic'),[dry,wet]=d.querySelectorAll('audio'),menu=q('select'),at=q('[type=number]')
 const presets={'Natural':[0,1,0,0,0,0],'Grumpy elder':[-3,.86,-2,0,47,0],'Higher · feminine':[4,1,2.5,0,0,0],'Lower · masculine':[-4,1,-2.5,0,0,0],'Tiny squeak':[9,1.17,5,0,0,0],'Deep robot':[-6,.94,-3,86,24,32],'Arcade bot':[3,1.08,1,98,10,15],'Cave giant':[-8,.8,-5,0,25,68]}
 for(const name in presets)menu.add(new Option(name,name))
 const sliders={}
 for(const [key,title,min,max,step] of [['pitch','Pitch · semitones',-12,12,.5],['speed','Speed',.6,1.6,.05],['formant','Resonance · formants',-8,8,.5],['metal','Robot',0,100,1],['grit','Grit',0,100,1],['echo','Echo',0,100,1]]){
  const l=document.createElement('label')
  l.innerHTML=title+' <output></output><input type="range" min="'+min+'" max="'+max+'" step="'+step+'">'
  sliders[key]=l.lastChild
  l.lastChild.oninput=()=>{l.firstElementChild.value=l.lastChild.value;clear(wet)}
  q('section').append(l)
 }
 let id,actorName,info,record,stream,timer,source,processed,locked=false
 function clear(a){a.pause();if(a.src)URL.revokeObjectURL(a.src);a.removeAttribute('src');if(a===wet)processed=null}
 function load(a,f){clear(a);a.src=URL.createObjectURL(f)}
 function set(values){Object.values(sliders).forEach((s,i)=>{s.value=values[i];s.oninput()})}
 const settings=()=>Object.fromEntries(Object.entries(sliders).map(([k,v])=>[k,+v.value]))
 menu.onchange=()=>set(presets[menu.value])
 q('#saveFX').onclick=()=>{
  localStorage.setItem('fx.'+id,JSON.stringify(Object.values(settings())))
  presets.Saved=Object.values(settings());if(![...menu.options].some(o=>o.value==='Saved'))menu.add(new Option('Saved','Saved'))
  menu.value='Saved';msg('Saved for '+actorName+' in this browser')
 }
 function stop(){clearInterval(timer);if(record?.state==='recording')record.stop();stream?.getTracks().forEach(t=>t.stop());rec.textContent='● Record'}
 function use(blob){source=blob;load(dry,blob);clear(wet);msg('Original ready. Preview an effect or add to the timeline.')}
 q('[type=file]').onchange=e=>{if(e.target.files[0])use(e.target.files[0]);e.target.value=''}
 rec.onclick=async()=>{
  if(record?.state==='recording'){stop();return}
  dry.pause();wet.pause();rec.disabled=true
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true})
   if(!d.open){stop();return}
   const chunks=[],r=record=new MediaRecorder(stream)
   r.ondataavailable=e=>chunks.push(e.data)
   r.onstop=()=>{if(d.open&&record===r){stop();use(new Blob(chunks,{type:r.mimeType}))}}
   r.start();let seconds=0;rec.textContent='■ Stop';msg('Recording…')
   timer=setInterval(()=>{msg('Recording · '+(++seconds)+' s');if(seconds>=299)stop()},1000)
  }catch(e){stop();msg('Microphone unavailable. Check browser permission. '+e.message)}
  finally{rec.disabled=false}
 }
 async function process(add){
  if(!source||record?.state==='recording')return msg('Finish recording or load an audio file first.')
  if(add&&(!at.checkValidity()||at.value===''))return msg('Choose a valid starting frame.')

  locked=d.inert=true;dry.pause();wet.pause()
  try{
   if(!processed){
    msg('Processing locally…')
    const buffer=await new OfflineAudioContext(1,1,24000).decodeAudioData(await source.arrayBuffer())
    if(buffer.duration>300)throw Error('Use a recording under five minutes.')
    const a=new Int16Array(buffer.length)
    const samples=buffer.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=32767*Math.max(-1,Math.min(1,samples[i]))
    const audio=await new Promise((resolve,reject)=>{const f=new FileReader();f.onerror=reject;f.onload=()=>resolve(f.result.split(',')[1]);f.readAsDataURL(new Blob([a]))})
    const res=await fetch('/api/recording',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({audio,...settings()})})
    if(!res.ok)throw Error((await res.text()).slice(-300))
    const file=new File([await res.blob()],'Recording.wav',{type:'audio/wav'})
    load(wet,file);processed=file
   }
   if(!add){msg('Effect ready');await wet.play();return}
   if(state.activeSlug!==id||info.actor!==editor.voiceInfo().actor||q('#micReplace input').checked&&editor.voiceInfo().number!==info.number)throw Error('Select '+actorName+' and the original line to add this take.')
   msg('Creating mouth keys…');await editor.putVoice(processed,+at.value,!q('#micReplace input').checked);d.close()
  }catch(e){msg(e.message)}finally{locked=d.inert=false}
 }
 q('#hearFX').onclick=()=>process(false);q('#syncFX').onclick=()=>process(true)
 d.onkeydown=e=>e.stopPropagation()
 d.oncancel=e=>{if(locked)e.preventDefault()}
 d.onclose=()=>{stop();record=null;clear(dry);clear(wet);source=null}
 q('#micClose').onclick=()=>d.close()
 document.querySelector('#openMic').onclick=()=>{
  editor.pause();state.playing=false;window.studioElement('btnPlay').textContent='Play'
  actorName=state.rig.name;id=state.activeSlug;info=editor.voiceInfo();at.value=info.hasAudio?info.after:info.at
  q('#micReplace').lastChild.textContent=' Replace line '+info.number+' at '+info.replaceAt+'f';q('#micReplace').hidden=!info.hasAudio;q('#micReplace input').checked=false
  q('#micReplace input').onchange=e=>at.value=e.target.checked?info.replaceAt:info.after
  q('header span').textContent=state.rig.name
  if(presets.Saved){menu.remove(menu.length-1);delete presets.Saved}
  const saved=localStorage.getItem('fx.'+id)
  if(saved){presets.Saved=JSON.parse(saved);menu.add(new Option('Saved','Saved'))}
  menu.value=saved?'Saved':'Natural';menu.onchange();msg('Record up to five minutes. Closing discards the original take.');d.showModal()
 }
}