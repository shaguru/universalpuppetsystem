// Same-origin windows adopt the original DOM nodes. One transport and undo
// history stay in the opener. Restore on pagehide as well as the Dock button.
export function workspace({ui,uiOne,panels,editor,nextTick,renderMinis,scoreUI}){
 const shell=uiOne('.studio-shell'),left=uiOne('.left-panel'),audio=ui('audioPane')
 const parts={
  cast:['Cast',uiOne('.cast-pane'),530,810],
  motion:['Motion & poses',uiOne('.motion-pane'),535,820],
  stage:['Viewer',uiOne('.stage-area'),1040,710],
  timeline:['Timeline',ui('editor'),1200,550],
  layers:['Animation layers',uiOne('.right-panel'),385,840],
  direct:['Direction',ui('directPane'),505,815],
  audio:['Audio',audio,465,650],
  music:['Music',ui('musicPane'),495,745],
  voice:['Voice',ui('voiceStudio'),530,695],
  mic:['Microphone',ui('mic'),545,772],
  creator:['Character Creator',ui('creator'),1210,850]
 }
 const detached=new Map()
 let mode='cast',castOnly=false,flashTimer
 const flash=message=>{
  const el=ui('workspaceStatus')
  el.textContent=message;el.hidden=false;clearTimeout(flashTimer);flashTimer=setTimeout(()=>el.hidden=true,5400)
 }
 const refreshAudio=()=>{
  ui('audioName').textContent=ui('hudCharName').textContent
  ui('audioStatus').textContent=ui('editStatus').textContent
  ui('previewDialogue').textContent=ui('takePlay').textContent
  ui('audioGenerate').disabled=ui('generate').disabled
  ui('audioAppend').checked=ui('appendFile').checked
  ui('audioAppendLabel').hidden=ui('appendSetting').hidden
 }
 audio.innerHTML=`<div class="audioIntro"><b>Dialogue</b><button class="detach" data-pop="audio" title="Detach audio">↗</button></div>
 <div class="speaker"><small>ACTIVE SPEAKER</small><strong id="audioName"></strong><select id="speakerPick" aria-label="Choose speaker"></select></div>
 <div class="audioCards">
 <button data-link="openMic"><b>● Record</b>Mic &amp; voice effects</button><button data-link="openVoice"><b>Voice</b>Type dialogue</button>
 <button data-link="pickVoice"><b>Import</b>WAV or MP3</button><button data-link="modeMusic"><b>♫ Music</b>Make a score</button></div>
 <label id="audioAppendLabel"><input id="audioAppend" type="checkbox" checked> Add as new line</label>
 <h3>Lip sync</h3><div class="cueFields" id="lipSettings"></div>
 <div class="cueActions"><button id="audioGenerate" data-link="generate">Generate lip sync</button><button data-link="sceneMode">Edit clips</button><button id="previewDialogue">Play take</button></div>
 <p id="audioStatus"></p><div class="audioGuide">Select a teal waveform to switch speakers. Drag the middle to move a line or the ends to trim. Choose Close gap to bring it up to the previous line.</div>`
 function speakers(){
  const list=ui('actors'),el=ui('speakerPick')
  el.hidden=!editor.sceneOn()
  if(!el.hidden){
   el.replaceChildren(...[...list.options].map(o=>new Option(o.text,o.value)))
   el.value=list.value
  }
  refreshAudio()
 }
 ui('speakerPick').onchange=e=>{ui('actors').value=e.target.value;ui('actors').dispatchEvent(new Event('change'))}
 ui('audioAppend').onchange=()=>{ui('appendFile').checked=ui('audioAppend').checked}
 ui('previewDialogue').onclick=()=>{if(!editor.enabled)editor.toggle(true);ui('takePlay').click()}
 for(const b of audio.querySelectorAll('[data-link]'))b.onclick=()=>{if(detached.has('audio'))window.focus();ui(b.dataset.link).click()}
 for(const k of ['strength','hold','lead']){
  const field=ui(k),wrap=field.parentElement.cloneNode(true),other=wrap.querySelector('input')
  other.id='audio'+k
  for(const [a,b] of [[field,other],[other,field]])a.addEventListener('input',()=>{b.value=a.value})
  ui('lipSettings').append(wrap)
 }
 const obs=new MutationObserver(speakers)
 for(const id of ['actors','hudCharName','editStatus','generate','appendSetting','takePlay','sceneBar'])obs.observe(ui(id),{attributes:true,childList:true,subtree:true})
 ui('appendFile').addEventListener('change',refreshAudio)
 speakers()
 const detachButton=(key)=>{
  const b=document.createElement('button');b.className='detach';b.type='button';b.dataset.pop=key
  b.textContent='↗';b.title='Detach '+parts[key][0];return b
 }
 ui('musicPane').querySelector('.audioIntro').append(detachButton('music'))
 ui('creator').querySelector('header').insertBefore(detachButton('creator'),ui('ccClose'))
 const options=ui('layoutOptions')
 const controls=new Map()
 function positionMenu(){
  const r=ui('layoutMenu').getBoundingClientRect()
  options.style.top=(r.bottom+5)+'px'
  options.style.left=Math.max(6,Math.min(innerWidth-348,r.left-60))+'px'
 }
 options.addEventListener('beforetoggle',positionMenu)
 window.addEventListener('resize',positionMenu)
 const hub=document.createElement('div')
 hub.className='panelHub'
 hub.innerHTML='<div><b>Your workspace is open in separate windows</b><p>Choose a panel to bring it forward.</p><nav></nav><button class="mini-btn">Dock all panels</button></div>'
 shell.append(hub)
 hub.querySelector('button').onclick=()=>ui('dockAll').click()
 for(const [key,[title]] of Object.entries(parts)){
  const b=document.createElement('button')
  b.className='mini-btn';b.textContent=title+' ↗';b.dataset.window=key
  b.onclick=()=>detached.get(key)?.win.focus()
  hub.querySelector('nav').append(b)
 }
 for(const b of ['browseSets','keysHelp'])ui(b).addEventListener('click',()=>{if(detached.has('stage'))window.focus()},true)

 function layout(){
  if(detached.has(mode))mode=['cast','motion','audio','music'].find(k=>!detached.has(k))||'cast'
  shell.dataset.mode=mode
  for(const k of ['cast','motion','audio','music','direct']){
   const outside=detached.has(k)
   parts[k][1].hidden=!(outside||k===mode||mode==='cast'&&k==='motion'&&!castOnly)
   if(controls.get(k))controls.get(k).setAttribute('aria-pressed',mode===k&&!outside)
  }
  left.classList.toggle('singlePane',mode!=='cast'||castOnly||detached.has('cast')||detached.has('motion'))
  left.classList.toggle('wideMotions',mode==='motion')
  left.classList.toggle('castOnly',mode==='cast'&&(castOnly||detached.has('motion')))
  ui('expandCast').textContent=castOnly?'Split':'Expand'
  ui('expandCast').setAttribute('aria-pressed',String(castOnly))
  ui('expandCast').hidden=detached.has('cast')||detached.has('motion')
  ui('foldCast').textContent=mode==='motion'?'Show cast':'Hide cast'
  shell.classList.toggle('emptyLibrary',['cast','motion','audio','music'].every(k=>detached.has(k))&&(mode!=='direct'||detached.has('direct')))
  for(const [key,[title]] of Object.entries(parts)){
   const b=ui('pop_'+key)
   if(b)b.textContent=title+(detached.has(key)?'  ·  Dock ↙':'  ↗')
   shell.classList.toggle('out-'+key,detached.has(key))
  }
  for(const b of hub.querySelectorAll('[data-window]'))b.hidden=!detached.has(b.dataset.window)
  if(mode==='audio')speakers()
  document.dispatchEvent(new Event('panellayout'))
  nextTick()
  requestAnimationFrame(()=>{editor.refresh();renderMinis()})
 }
 function switchTo(k){
  if(shell.classList.contains('stageFocus'))ui('stageFocus').click()
  if(detached.has(k)){detached.get(k).win.focus();return}
  if(mode==='music'&&!detached.has('music')&&k!=='music')scoreUI.stop()
  mode=k;layout()
 }
 for(const b of document.querySelectorAll('[data-mode]')){
  controls.set(b.dataset.mode,b);b.onclick=()=>switchTo(b.dataset.mode)
 }
 ui('expandCast').onclick=()=>{castOnly=!castOnly;layout()}
 ui('foldCast').onclick=()=>{castOnly=false;switchTo(mode==='motion'?'cast':'motion')}
 ui('foldMix').addEventListener('click',()=>{if(!ui('mixBox').hidden&&!detached.has('motion'))switchTo('motion')})
 ui('castAll').addEventListener('click',()=>switchTo('cast'))
 const launch={}
 for(const [key,id] of Object.entries({creator:'openCreator',voice:'openVoice',mic:'openMic'})){
  const button=ui(id),node=parts[key][1]
  launch[key]=button.onclick
  if(key!=='creator'){
   const header=node.querySelector('header')
   header.insertBefore(detachButton(key),header.lastElementChild)
  }
  button.onclick=()=>{
   if(detached.has(key)){detached.get(key).win.focus();return}
   scoreUI.stop()
   launch[key]()
  }
 }
 function uiStageButton(node,external){
  const btn=node.querySelector('#stageFocus')
  btn.textContent=external?'Clean view':'Focus'
  btn.title=external?'Hide the viewer controls · G to restore':'Toggle side panels · G'
 }
 function dock(key,close=true){
  const item=detached.get(key)
  if(!item)return
  const {marker,node,win,doc}=item
  detached.delete(key)
  panels.delete(doc)
  if(key==='mic'&&node.querySelector('#recordMic').textContent.includes('Stop'))node.querySelector('#recordMic').click()
  if(launch[key]){
   node.removeEventListener('close',item.onClose)
   if(!node.open)item.ending=true
   node.removeAttribute('open')
  }
  if(key==='stage'){
   item.restoreView?.()
   node.classList.remove('cleanPreview')
   uiStageButton(node,false)
  }
  marker.replaceWith(node)
  if(launch[key]&&!item.ending){node.showModal();node.dispatchEvent(new Event('redraw'))}
  if(key==='cast'||key==='motion'){mode='cast';castOnly=false}
  if(key==='audio'||key==='music'||key==='direct')mode=key
  if(close&&!win.closed)win.close()
  layout()
 }
 function detach(key){
  options.hidePopover?.()
  if(detached.has(key))return dock(key)
  const [title,node,width,height]=parts[key]
  const win=window.open('','_blank','popup=yes,resizable=yes,scrollbars=yes,width='+width+',height='+height)
  if(!win){flash('Allow pop-up windows for this local Studio address to detach panels.');return}
  if(key==='timeline'&&node.hidden)ui('editorToggle').click()
  if(key==='stage'&&shell.classList.contains('stageFocus'))ui('stageFocus').click()
  if(launch[key]&&!node.open){scoreUI.stop();launch[key]()}
  const marker=document.createComment('Dock '+key)
  node.before(marker)
  const doc=win.document
  doc.title=title+' · Puppet Studio'
  for(const link of document.querySelectorAll('link[rel=stylesheet]')){
   const l=doc.createElement('link');l.rel='stylesheet';l.href=link.href;doc.head.append(l)
   l.onload=()=>{if(detached.has(key)){editor.refresh();if(key==='motion')renderMinis()}}
  }
  const item={node,marker,doc,win}
  detached.set(key,item);panels.add(doc)
  doc.body.className='floating float-'+key
  doc.body.innerHTML='<div class="floatHeader"><b></b><span>Puppet Studio</span><button>↙ Dock</button></div><main class="floatBody"></main>'
  doc.querySelector('b').textContent=title
  doc.querySelector('button').onclick=()=>dock(key)
  if(launch[key])node.removeAttribute('open')
  doc.querySelector('.floatBody').append(node)
  if(key==='stage'){
   uiStageButton(node,true)
   const reveal=doc.createElement('button')
   reveal.className='mini-btn revealPreview';reveal.textContent='Show controls · G'
   reveal.onclick=()=>node.classList.remove('cleanPreview')
   node.append(reveal)
   item.restoreView=()=>reveal.remove()
  }
  if(launch[key]){
   node.setAttribute('open','')
   node.dispatchEvent(new Event('redraw'))
   item.onClose=()=>{if(detached.get(key)===item&&!node.open){item.ending=true;dock(key)}}
   node.addEventListener('close',item.onClose)
  }
  if(key==='timeline'){
   const reopen=doc.createElement('button');reopen.textContent='Open timeline';reopen.className='reopen'
   reopen.onclick=()=>ui('editorToggle').click()
   node.after(reopen)
  }
  doc.addEventListener('keydown',editor.shortcuts)
  win.addEventListener('resize',()=>editor.refresh())
  doc.addEventListener('visibilitychange',nextTick)
  win.addEventListener('pagehide',()=>{if(detached.get(key)===item)dock(key,false)},{once:true})
  layout()
 }
 for(const [key,[title]] of Object.entries(parts)){
  const b=document.createElement('button')
  b.id='pop_'+key;b.textContent=title+' ↗';b.onclick=()=>detach(key);ui('panelList').append(b)
 }
 for(const b of document.querySelectorAll('[data-pop]')){
  b.setAttribute('aria-label',b.title);b.onclick=()=>detach(b.dataset.pop)
 }
 ui('dockAll').onclick=()=>{
  options.hidePopover?.()
  for(const key of [...detached.keys()])dock(key)
  switchTo('cast')
 }
 document.addEventListener('visibilitychange',nextTick)
 window.addEventListener('pagehide',()=>{for(const {win} of detached.values())win.close()})
 setInterval(()=>{for(const [key,v] of detached)if(v.win.closed)dock(key,false)},700)
 layout()
}
