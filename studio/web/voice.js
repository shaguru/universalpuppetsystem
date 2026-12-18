export function setupVoice(state,editor){
 const d=document.createElement('dialog')
 d.id='voiceStudio'
 document.body.append(d)
 d.innerHTML=`<form>
 <header><strong>Voice</strong><span></span><button type="button" id="vClose">Close</button></header>
 <fieldset>
 <label>Engine<select id="vEngine"></select></label>
 <label>Voice<select id="vSpeaker"></select></label>
 <label>Pitch <output></output><input id="vPitch" type="range" min="-8" max="8" step=".5"></label>
 <label>Speed <output></output><input id="vSpeed" type="range" min=".65" max="1.5" step=".05"></label>
 </fieldset>
 <button type="button" id="vSave">Save voice for character</button>
 <label>Dialogue<textarea required maxlength="500" rows="4" placeholder="Type a line for this character…"></textarea></label>
 <audio controls></audio>
 <label>Start frame · 24 fps<input type="number" min="0" max="7199" required id="vAt"></label>
 <label id="vReplace"><input type="checkbox"> Replace selected line and lip keys</label>
 <footer><button type="button" id="vPreview">Preview</button><button id="vApply">Add & lip sync</button></footer>
 <div role="status"></div></form>`
 const q=s=>d.querySelector(s), engine=q('#vEngine'), speaker=q('#vSpeaker'),pitch=q('#vPitch'),speed=q('#vSpeed'),line=q('textarea'),player=q('audio'),at=q('#vAt'),replace=q('[type=checkbox]')
 let voices,key,id,actorName,info,url,file,cacheKey,busy=false
 const drafts=new Map()
 const status=s=>q('[role=status]').textContent=s
 const settings=()=>({engine:engine.value,voice:speaker.value,pitch:+pitch.value,speed:+speed.value})
 const speakers=()=>speaker.replaceChildren(...voices[engine.value].map(s=>new Option(s,s)))
 function sliders(){
  pitch.previousElementSibling.value=pitch.value+' st'
  speed.previousElementSibling.value=speed.value+'×'
 }
 function clear(){
  player.pause();player.removeAttribute('src');player.load()
  if(url)URL.revokeObjectURL(url)
  file=url=null;status('')
 }
 engine.onchange=speakers
 d.oninput=e=>{if(![at,replace].includes(e.target)){clear();sliders()}}
 d.onkeydown=e=>e.stopPropagation()
 d.oncancel=e=>{if(busy)e.preventDefault()}
 d.onclose=()=>{drafts.set(id,line.value);clear()}
 q('#vClose').onclick=()=>d.close()
 q('#vSave').onclick=()=>{
  try{localStorage.setItem(key,JSON.stringify(settings()));editor.saveVoiceProfile(settings());status('Voice saved in this browser for '+actorName)}
  catch{status('Browser storage unavailable')}
 }
 document.querySelector('#openVoice').disabled=false
 document.querySelector('#openVoice').onclick=async()=>{
  editor.pause();state.playing=false;window.studioElement('btnPlay').textContent='Play'
  actorName=state.rig.name;id=state.activeSlug;info=editor.voiceInfo();key='puppet.voice.'+id
  q('header span').textContent=state.rig.name
  at.value=info.hasAudio?info.after:info.at;replace.onchange=()=>at.value=replace.checked?info.replaceAt:info.after;replace.checked=false;q('#vReplace').hidden=!info.hasAudio;q('#vReplace').lastChild.textContent=' Replace line '+info.number+' at '+info.replaceAt+'f'
  line.value=drafts.get(id)||''
  d.showModal()
  try{
   voices??=await (await fetch('/voices.json')).json()
   engine.replaceChildren(...Object.keys(voices).map(s=>new Option(s,s)))
   let saved
   try{saved=JSON.parse(localStorage.getItem(key))}catch{}
   const profile=info.profile
   if(Array.isArray(voices[profile?.engine])&&voices[profile.engine].includes(profile.voice)&&Number.isFinite(profile.pitch)&&Number.isFinite(profile.speed))saved=profile
   const special={'mla_10_mama_wok':'Mama Wok','mla_01_phat_wang':'Phat Wang'}[id]
   engine.value=saved?.engine||(special?'VelvetVoice':state.rig.ip==='VanTich'?'VieNeu':'Paradee')
   speakers()
   speaker.value=saved?.voice||special||(engine.value==='VieNeu'?(id==='02_my_nuong'?'Mai Anh':'Hải Đăng'):speaker.value)
   pitch.value=saved?.pitch??0;speed.value=saved?.speed??1;sliders()
   line.focus()
  }catch(e){status(e.message)}
 }
 async function render(apply){
  if(busy)return
  if(!line.value.trim()){status('Type some dialogue first.');return}

  busy=true;d.inert=true;player.pause()
  try{
   const body=JSON.stringify({...settings(),text:line.value.trim()})
   if(!file||cacheKey!==body){
    clear();status('Generating locally with '+engine.value+'… Loading the model can take several minutes.')
    const res=await fetch('/api/voice',{method:'POST',headers:{'Content-Type':'application/json'},body})
    if(!res.ok)throw Error((await res.text()).trim().slice(-350))
    file=new File([await res.blob()],engine.value+'.wav',{type:'audio/wav'})
    cacheKey=body;player.src=url=URL.createObjectURL(file)
   }
   if(!apply){status('Preview ready');await player.play();return}
   if(state.activeSlug!==id||editor.voiceInfo().actor!==info.actor||replace.checked&&editor.voiceInfo().number!==info.number)throw Error('Select '+actorName+' and the original line to add this take.')
   status('Generating mouth keys…')
   await editor.putVoice(file,+at.value,!replace.checked)
   d.close()
  }catch(e){status(e.message)}
  finally{busy=false;d.inert=false}
 }
 q('#vPreview').onclick=()=>render(false)
 q('form').onsubmit=e=>{e.preventDefault();render(true)}
}