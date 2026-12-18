import {assets,sourceArt,check} from './art.js'
import {extras} from './extras.js'
import {wardrobe} from './wardrobe.js'
let kit,closet
const resolve=url=>kit?.urls.get(url)||url
const slots={
 head_base:'Face shape',hair_front:'Hair · front',hair_back:'Hair · back',headgear:'Headwear',eyewear:'Glasses & details',beard:'Facial hair',
 eye:'Eyes',brow:'Brows',mouth:'Mouth',torso:'Top',hip:'Waist',arm:'Sleeves',hand:'Hands',leg:'Legs',foot:'Shoes',back_acc:'Back accessory',prop:'Hand prop'
}
const optional=['beard','hair_front','hair_back','headgear','eyewear','back_acc','prop']
const head=Object.keys(slots).slice(0,9)
const path=(id,v)=>'/puppets/'+id+'/'+v+'/'
const clone=structuredClone
function key(id,v,k){
 if(assets.has(id))return k==='prop'?'prop_studio':k
 if(id.startsWith('studio_')&&['eyewear','beard'].includes(k))return 'headgear'
 if(k==='prop')return Object.keys(v.bones).find(x=>v.bones[x].is_prop)
 if(['headgear','eyewear'].includes(k)){
  const glasses=/^mla_(01|08|10|12|13|14|15|s06|s07|s08|s19)_/.test(id)
  return glasses===(k==='eyewear')?'headgear':null
 }
 return ({arm:'arm_upper_l',leg:'leg_upper_l',hand:'hand_l',foot:'foot_l'})[k]||k
}
function art(id,v,k){
 if(assets.has(id)){
  const a=assets.get(id)
  return a.slot===k?{composite:a.png,pivot_local:a.pivot.map(v=>v*100),bbox:[0,0,100,100]}:null
 }
 if(closet?.catalog.has(id)){
  const item=closet.catalog.get(id)
  return item.slot===k?{composite:closet.thumb(item),pivot_local:[188,338],bbox:[0,0,376,399]}:null
 }
 if(id.startsWith('studio_')&&kit.list.find(c=>c.slug===id)?.slot!==k)return
 const s=v.switches[k]
 return s?s.variants[s.default]:v.bones[key(id,v,k)]?.sprite
}
function paint(im,w,h,p,ink){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const ctx=c.getContext('2d')
 ctx.drawImage(im,0,0,w,h)
 if(ink||!(p.tint||p.light||p.shade))return c
 const data=ctx.getImageData(0,0,w,h),d=data.data
 const rgb=p.color.slice(1).match(/../g).map(x=>parseInt(x,16))
 for(let i=0;i<d.length;i+=4){
  if(!d[i+3])continue
  const l=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255
  const t=p.tint/100*Math.min(1,l*4,(1-l)*8)
  for(let j=0;j<3;j++){
   const dye=l<.65?rgb[j]*l/.65:rgb[j]+(255-rgb[j])*(l-.65)/.35
   d[i+j]=128+((1-t)*d[i+j]+t*dye-128)*(1+p.shade/100)+p.light
  }
 }
 ctx.putImageData(data,0,0)
 return c
}
async function assemble(r,rigs,views,loadImg,cache){
 const rig=clone(rigs.get(r.base)),images=new Map()
 if(r.collection==='MyLittleAsians'||r.collection==='VanTich')rig.ip=r.collection
 rig.name=r.name;rig.subtitle='Character Creator'
 const prop=r.parts.prop.source
 const tone=r.skin||closet.skinOf(r.parts.head_base.source)
 rig.props_catalog=assets.has(prop)?[{key:'prop_studio',label:assets.get(prop).name,attach_bone:'hand_l',default_on:true}]:closet.catalog.has(prop)?[{key:'prop_studio',label:closet.catalog.get(prop).name,attach_bone:'hand_l',default_on:true}]:prop?rigs.get(prop).props_catalog.map(item=>({...item,default_on:true})):[]
 rig.default_eye=assets.has(r.parts.eye.source)?'eye_open':(rigs.get(r.parts.eye.source)||rigs.get('02_my_nuong')).default_eye
 for(const view of views){
  const v=rig.views[view],b=v.bones,order=v.draw_order
  const jobs=[]
  if(closet.catalog.has(r.parts.arm.source)&&!order.includes('ink:arm_upper_l')){
   const index=Math.min(...['hip','torso','arm_upper_r','arm_upper_l'].map(k=>order.indexOf(k)))
   order.splice(index,0,'ink:torso','ink:arm_upper_r','base:arm_upper_r','ink:arm_upper_l','base:arm_upper_l')
  }
  function sprite(id,s,pivot,p={},sx=1,sy=1){
   const a=clone(s),[x,y,w,h]=a.bbox
   const W=Math.round(w*sx),H=Math.round(h*sy)
   const transform=p.angle||p.flip||p.gripX!=null
   const size=transform?Math.min(2400,Math.ceil(Math.hypot(W,H)*2)):0
   a.pivot_local=[a.pivot_local[0]*W/w-(p.x||0),a.pivot_local[1]*H/h-(p.y||0)]
   a.bbox=[...pivot.map((z,i)=>Math.round(z-a.pivot_local[i])),W,H]
   if(transform){
    a.pivot_local=[size/2-(p.x||0),size/2-(p.y||0)]
    a.bbox=[...pivot.map((z,i)=>Math.round(z-a.pivot_local[i])),size,size]
   }
   // Keep the canvas socket exact even when both projected axes round away.
   if(!p.x&&!p.y)a.pivot_local=pivot.map((z,i)=>z-a.bbox[i])
   for(const layer of ['composite','line','fill','limb_ink','limb_blend']){
    if(!s[layer])continue
    const url=s[layer].startsWith('data:')?s[layer]:path(id,view)+s[layer],hash=JSON.stringify([url,W,H,p.tint,p.color,p.light,p.shade,p.angle,p.flip,p.gripX,p.gripY])
    const file='piece_'+jobs.length+'.png'
    a[layer]=file
    jobs.push((async()=>{
     let c=cache.get(hash)
     if(!c){
      const im=url.startsWith('data:')?await new Promise((resolve,reject)=>{
       const img=new Image()
       img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Could not draw '+id))
       img.src=url
      }):await loadImg(resolve(url))
      if(!im)throw Error('Missing artwork '+url)
      c=paint(im,W,H,p,['line','limb_ink'].includes(layer))
      if(transform){
       const rotated=document.createElement('canvas')
       rotated.width=rotated.height=size
       const ctx=rotated.getContext('2d')
       ctx.translate(size/2,size/2);ctx.rotate((p.angle||0)*Math.PI/180);ctx.scale(p.flip?-1:1,1)
       ctx.drawImage(c,-W*(p.gripX==null?s.pivot_local[0]/w:p.gripX/100),-H*(p.gripY==null?s.pivot_local[1]/h:p.gripY/100))
       c=rotated
      }
      if(cache.size>350)cache.delete(cache.keys().next().value)
      cache.set(hash,c)
     }
     images.set(view+'/'+file,c)
    })())
   }
   return a
  }
  for(const g of Object.values(v.gags))g.sprite=sprite(r.base,g.sprite,g.pivot_canvas)
  const baseHeight=b.head_base.sprite.bbox[3]
  for(const k of Object.keys(slots)){
   const p=r.parts[k],id=p.source
   let index=-1
   if(optional.includes(k)){
    const old=k==='prop'?key(r.base,v,k):k
    index=order.indexOf(old)
    if(index>=0)order.splice(index,1)
    delete b[old]
   }
   if(!id)continue
   if(p.hidden){
    for(let i=order.length-1;i>=0;i--){
     const token=order[i].split(':').pop()
     if(token===k||token.startsWith(k+'_'))order.splice(i,1)
    }
    continue
   }
   const item=closet.catalog.get(id)
   const d=assets.has(id)?sourceArt(assets.get(id),view,rigs.get(r.base)):item?closet.source(item,view,tone,b):rigs.get(id).views[view],src=d.bones
   if(assets.has(id)&&p.variants){
    for(const [variant,slug] of Object.entries(p.variants)){
     const art=assets.get(slug)
     if(!art||art.slot!==k||art.variant!==variant)continue
     const other=sourceArt(art,view,rigs.get(r.base))
     for(const name of k==='hand'?['hand_l','hand_r']:[k])if(other.switches[name]?.variants[variant]){
      d.switches[name].variants[variant]=other.switches[name].variants[variant]
     }
    }
   }
   let sx=p.width/100,sy=p.height/100
   if(head.includes(k)){
    const ratio=baseHeight/(id.startsWith('studio_')?326:src.head_base.sprite.bbox[3])
    sx*=ratio;sy*=ratio
    if(k!=='head_base'){sx*=r.parts.head_base.width/100;sy*=r.parts.head_base.height/100}
   }
   if(optional.includes(k)){
    const a=clone(src[key(id,d,k)]),name=k==='prop'?a.id:k
    a.id=name
    if(k==="prop"){a.default_on=true;delete a.upright}
    const parent=a.parent
    a.pivot_canvas=a.pivot_canvas.map((x,i)=>b[parent].pivot_canvas[i]+x-src[parent].pivot_canvas[i])
    a.tip_canvas=a.tip_canvas.map((x,i)=>b[parent].pivot_canvas[i]+x-src[parent].pivot_canvas[i])
    a.sprite=sprite(id,a.sprite,a.pivot_canvas,p,sx,sy)
    b[name]=a
    if(index<0)index=k==='prop'?order.indexOf(parent):['hair_back','back_acc'].includes(k)?0:order.length
    if(k==='prop'&&p.front!==false)index=order.length
    if(k==='beard')index=Math.max(0,order.indexOf('switch:mouth'))
    order.splice(index,0,name)
    continue
   }
   const names=['hand','leg','foot','arm'].includes(k)?Object.keys(b).filter(n=>n.startsWith(k+'_')):[k]
   for(const n of names){
    const a=b[n],o=src[n]
    if(d.switches[n]){
     const sw=v.switches[n]=clone(d.switches[n])
     for(const [variant,s] of Object.entries(sw.variants))sw.variants[variant]=sprite(assets.has(id)?r.base:id,s,b[sw.attach_bone].pivot_canvas,p,sx,sy)
     if(a)a.sprite=sw.variants[sw.default]
    }else{
     let X=sx,Y=sy
     if(['arm','leg','torso'].includes(k))Y*=a.length/o.length
     if(k==='leg'||item&&k==='foot')X*=a.socket_radius/o.socket_radius
     if(item&&k==='leg')Y=sy*a.socket_radius/o.socket_radius
     if(item&&k==='arm'&&n.includes('upper'))X*=a.socket_radius/o.socket_radius
     if(['hip','torso'].includes(k)){
      const span=z=>z.arm_upper_r.pivot_canvas[0]-z.arm_upper_l.pivot_canvas[0]
      X*=span(b)/span(src)
     }
     if(k==='foot')Y*=(rig.canvas.ground_y-a.pivot_canvas[1])/(rig.canvas.ground_y-o.pivot_canvas[1])
     a.sprite=sprite(id,o.sprite,a.pivot_canvas,p,X,Y)
    }
   }
  }
  const hair=r.parts.hair_front.hidden?null:r.parts.hair_front.source
  if(hair&&!closet.catalog.has(hair)&&!assets.has(hair)){
   const draw=rigs.get(hair).views[view].draw_order
   if(draw.indexOf('switch:mouth')>draw.indexOf('hair_front')){
    order.splice(order.indexOf('switch:mouth'),1)
    order.splice(order.indexOf('hair_front')+1,0,'switch:mouth')
   }
  }
  if(b.beard){
   order.splice(order.indexOf('beard'),1)
   order.splice(Math.max(0,order.indexOf('switch:mouth')),0,'beard')
  }
  if(closet.catalog.has(r.parts.torso.source)&&order.includes('torso')&&order.includes('hip')){
   order.splice(order.indexOf('torso'),1)
   order.splice(order.indexOf('hip')+1,0,'torso')
  }
  for(const name of ['headgear','eyewear']){
   if(!b[name])continue
   order.splice(order.indexOf(name),1)
   const propIndex=order.findIndex(n=>b[n]?.is_prop)
   order.splice(propIndex>order.indexOf('head_base')?propIndex:order.length,0,name)
  }
  await Promise.all(jobs)
  if(view==='front'){
   const top=Math.min(...['head_base','hair_front','hair_back','headgear'].map(n=>b[n]?.sprite.bbox[1]??1200))
   rig.proportion_metrics.total_height_px=rig.canvas.ground_y-top
  }
 }
 return {rig,images}
}
export function setupCreator({state,editor,imgCache,loadImg,drawPuppetOnContext,samplePose,evaluateCycleState,renderCharacterList}){
 const dialog=document.createElement('dialog')
 dialog.id='creator'
 document.body.append(dialog)
 dialog.innerHTML=`
 <header><strong>Character Creator</strong><input id="ccName" maxlength="50" aria-label="Character name" placeholder="Character name">
 <button id="ccUndo" title="Undo Creator edit · Ctrl Z">↶ Undo</button><button id="ccRedo" title="Redo Creator edit · Ctrl Y">↷ Redo</button>
 <button id="ccBlank">Start blank</button><button id="ccExport">Export recipe</button><button id="ccImport">Import recipe</button><input hidden type="file" accept=".json" id="ccFile">
 <button id="ccClose" aria-label="Close">✕</button></header>
 <main>
 <section><label>Body template<select id="ccBase"></select></label><p id="ccNotice" hidden></p>
 <nav></nav><div class="ccFind"><input type="search" id="ccSearch" placeholder="Search styles or cast"><select id="ccFilter" aria-label="Part collection"></select></div>
 <div class="ccCount"><span id="ccCount"></span><label><input type="checkbox" id="ccMatch" checked> Match pieces</label></div><div id="ccGrid"></div></section>
 <article><div class="ccShuffle">
 <select id="ccStyle" aria-label="Wardrobe style"><option>Surprise me</option><option>Everyday</option><option>Formal</option><option>Showtime</option><option>Beach</option></select>
 <button id="ccDice" title="New character using unlocked parts">⚄ Randomize</button>
 <button id="ccOutfit">Outfit only</button>
 </div><div><select id="ccView"><option value="front">Front</option><option value="three_quarter">¾ view</option></select>
 <select id="ccMotion"><option>Still</option></select></div><canvas width="1200" height="1200"></canvas></article>
 <section><strong id="ccTitle"></strong><p id="ccFrom"></p>
 <div class="ccRow"><label><input type="checkbox" id="ccLock"> Lock part</label><button id="ccRandPart" title="Shuffle only this part">Shuffle</button></div>
 <div class="ccRow"><button id="ccUnlock">Unlock all</button><button id="ccFavorite">☆ Favorite</button></div>
 <details id="ccTone"><summary>Skin tone</summary><div></div><input type="color" id="ccSkin" aria-label="Skin color"><button id="ccAuto">Match face</button></details>
 <button id="ccDraw">✎ Draw a part</button><div id="ccTools"></div><button id="ccReset">Reset part</button>
 <p>Locks protect parts when you shuffle. Turn on Match pieces to pair sleeves with tops, legs with waists, and front hair with back hair.</p></section>
 </main><footer><span role="status"></span><button id="ccSave">Save to cast</button><button id="ccUse">Save & use</button></footer>`
 const q=s=>dialog.querySelector(s),base=q('#ccBase'),name=q('#ccName'),view=q('#ccView'),motion=q('#ccMotion'),grid=q('#ccGrid'),search=q('#ccSearch'),status=q('[role=status]')
 const donors=state.catalog.filter(c=>!c.slug.startsWith('custom_')&&!/^\d+_(ngua_|voi_|chim_la|dieu_tinh|ga_)/.test(c.slug))
 const rigs=new Map(),cache=new Map(),filter=document.querySelector('#ipFilter')
 const defaults=(source)=>({source,width:100,height:100,x:0,y:0,tint:0,color:'#dd7354',light:0,shade:0})
 const fresh=id=>({base:id,name:'New character',parts:Object.fromEntries(Object.keys(slots).map(k=>[k,defaults(k!=='prop'&&art(id,rigs.get(id).views.front,k)?id:'')]))})
 let r,slot='head_base',model,seq=0,saving=false,raf,timer,frameHost=window
 for(const c of donors)base.add(new Option(c.name,c.slug))
 for(const c of [...state.library.cycles,...state.library.poses])motion.add(new Option(c.name,c.id))
 for(const [k,title] of Object.entries(slots)){
  const btn=document.createElement('button')
  btn.textContent=title;btn.dataset.slot=k
  btn.onclick=()=>{slot=k;search.value='';rebuildFilter();controls()}
  q('nav').append(btn)
 }
 const collection=q('#ccFilter'),locks=new Set(),undo=[],redo=[]
 const choice=list=>list[Math.floor(Math.random()*list.length)]
 const isKit=id=>closet.catalog.has(id)
 const all=()=>[...[...assets.values()].filter(a=>!a.unlisted).map(a=>({...a,section:'Art Studio'})),...closet.all,...kit.list,...donors]
 const itemFor=id=>assets.get(id)||closet.catalog.get(id)||kit.list.find(c=>c.slug===id)||donors.find(c=>c.slug===id)
 const partArt=(id,k)=>art(id,rigs.get(id)?.views.front,k)
 let favorites
 try{favorites=new Set(JSON.parse(localStorage.getItem('studioFavorites')||'[]'))}catch{favorites=new Set()}
 function rebuildFilter(){
  const sections=[...new Set(closet.all.filter(c=>c.slot===slot).map(c=>c.section))]
  collection.replaceChildren(...['All styles','Favorites',...sections,'Art Studio','Original kit','Cast'].map(x=>new Option(x,x)))
  grid.scrollTop=0
 }
 function remember(){
  undo.push(clone(r));if(undo.length>60)undo.shift();redo.length=0
  q('#ccUndo').disabled=false;q('#ccRedo').disabled=true
 }
 function restore(from,to){
  if(!from.length)return
  to.push(clone(r));start(from.pop())
 }
 function setPart(k,id,keep=false){
  const item=closet.catalog.get(id),old=r.parts[k].variants
  if(!keep||k==='prop'||r.parts[k].hidden)r.parts[k]=defaults(id)
  Object.assign(r.parts[k],{source:id,hidden:false})
  if(assets.has(id)&&['eye','mouth','brow','hand'].includes(k))r.parts[k].variants={...old,[assets.get(id).variant]:id}
  else delete r.parts[k].variants
  if(k==='prop'&&item)Object.assign(r.parts[k],{gripX:50,gripY:85,angle:0,front:true})
 }
 function choose(k,id,match=q('#ccMatch').checked){
  setPart(k,id,!isKit(id))
  const item=closet.catalog.get(id)
  if(match&&item)for(const [other,slug] of Object.entries(item.pair))if(other!==k&&!locks.has(other))setPart(other,slug)
  if(match&&!id&&['hair_front','hair_back'].includes(k)){
   const other=k==='hair_front'?'hair_back':'hair_front'
   if(!locks.has(other))setPart(other,'')
  }
 }
 function showGrid(){
  grid.replaceChildren()
  const term=search.value.trim().toLowerCase()
  const filter=collection.value
  let shown=0
  const cards=document.createDocumentFragment()
  const pool=all().filter(c=>!c.slot||c.slot===slot)
  if(['leg','hip'].includes(slot))pool.sort((a,b)=>{
   const rank=c=>({pants:0,shorts:1,swim:2})[c.type]??3
   return rank(a)-rank(b)
  })
  const linked=closet.catalog.get(r.parts[slot].source)
  if(linked?.linkOnly)pool.unshift(linked)
  if(!term&&optional.includes(slot))pool.unshift({slug:'',name:'None'})
  for(const c of pool){
   const id=c.slug
   if(!id&&!optional.includes(slot))continue
   if(id&&filter!=='All styles'&&(filter==='Favorites'?!favorites.has(id):filter==='Cast'?!!c.slot:filter==='Original kit'?!c.slot||isKit(id):c.section!==filter))continue
   if(id&&term&&!term.split(/\s+/).every(word=>(c.name+' '+(c.tags||'')).toLowerCase().includes(word)))continue
   const a=id&&partArt(id,slot)
   if(id&&!a)continue
   const btn=document.createElement('button')
   btn.classList.toggle('chosen',!r.parts[slot].hidden&&id===r.parts[slot].source)
   btn.dataset.source=id
   if(id){
    const img=new Image()
    img.loading='lazy'
    img.src=assets.has(id)||isKit(id)?a.composite:resolve(path(id,'front')+a.composite)
    img.alt=''
    btn.append(img)
   }
   btn.append((favorites.has(id)?'★ ':'')+c.name)
   btn.title=c.name+(c.section?' · '+c.section:'')
   btn.onclick=()=>{
    remember();choose(slot,id);controls();update()
   }
   cards.append(btn);if(id)shown++
  }
  grid.append(cards)
  q('#ccCount').textContent=shown+' choices'
  if(!shown){
   const clear=document.createElement('button')
   clear.textContent='No matches · Show all'
   clear.onclick=()=>{search.value='';rebuildFilter();showGrid()}
   grid.append(clear)
  }
 }
 function controls(){
  for(const btn of dialog.querySelectorAll('nav button')){
   btn.classList.toggle('chosen',btn.dataset.slot===slot)
   btn.classList.toggle('locked',locks.has(btn.dataset.slot))
  }
  q('#ccUndo').disabled=!undo.length;q('#ccRedo').disabled=!redo.length
  q('#ccLock').checked=locks.has(slot)
  q('#ccUnlock').disabled=!locks.size
  q('#ccSkin').value=r.skin||closet.skinOf(r.parts.head_base.source)
  showGrid()
  const p=r.parts[slot],tools=q('#ccTools')
  q('#ccTitle').textContent=slots[slot]
  q('#ccFrom').textContent=p.hidden?'Empty':itemFor(p.source)?.name||'None'
  if(p.variants)q('#ccFrom').textContent+=' · '+Object.keys(p.variants).map(k=>k.split('_')[1]).join(', ')
  q('#ccFavorite').disabled=!p.source||p.hidden
  q('#ccFavorite').textContent=favorites.has(p.source)?'★ Saved':'☆ Favorite'
  q('#ccRandPart').disabled=locks.has(slot)
  tools.replaceChildren()
  if(!p.source||p.hidden)return
  const propTools=[]
  if(slot==='prop'){
   const sp=partArt(p.source,slot)
   for(const [key,label] of [['flip','Mirror'],['front','Draw in front']]){
    const l=document.createElement('label'),box=document.createElement('input')
    box.type='checkbox';box.checked=p[key]??(key==='front')
    box.onchange=()=>{remember();p[key]=box.checked;update()}
    l.append(box,label);tools.append(l)
   }
   propTools.push(['angle','Rotation',-180,180],['gripX','Grip X %',0,100],['gripY','Grip Y %',0,100])
   p.angle??=0
   p.gripX??=Math.round(100*sp.pivot_local[0]/sp.bbox[2])
   p.gripY??=Math.round(100*sp.pivot_local[1]/sp.bbox[3])
  }
  const free=head.includes(slot)||optional.includes(slot)
  const source=closet.catalog.get(p.source)
  if(source&&!free&&['arm','torso','hip','leg'].includes(slot)){
   const match=document.createElement('button')
   match.id='ccMatchColor';match.textContent='Apply color to matching pieces'
   match.onclick=()=>{
    remember()
    for(const [k,id] of Object.entries(source.pair)){
     const target=r.parts[k]
     if(!locks.has(k)&&target.source===id)for(const key of ['light','shade','tint','color'])target[key]=p[key]
    }
    update()
   }
   tools.append(match)
  }
  for(const [id,title,min,max] of [...propTools,['width','Width',free?55:90,free?150:120],['height','Height',55,150],['x','Across',-180,180],['y','Vertical',-180,180],['color','Color'],['tint','Tint',0,100],['light','Brightness',-70,70],['shade','Contrast',-80,80]]){
   if(!free&&['height','x','y'].includes(id)||slot==='head_base'&&['x','y'].includes(id))continue
   const label=document.createElement('label')
   label.innerHTML=title+'<output></output><input id="cc_'+id+'" type="'+(id==='color'?'color':'range')+'" min="'+min+'" max="'+max+'">'
   const input=label.querySelector('input'),out=label.querySelector('output')
   input.value=p[id];out.value=p[id]
   let editing=false
   input.onchange=()=>editing=false
   input.oninput=()=>{
    if(!editing){remember();editing=true}
    out.value=input.value;p[id]=id==='color'?input.value:+input.value
    if(id==='color'&&!p.tint){
     p.tint=80;q('#cc_tint').value=80;q('#cc_tint').previousElementSibling.value=80
    }
    update()
   }
   tools.append(label)
  }
 }
 function shuffle(onlyClothes){
  remember()
  const mode=q('#ccStyle').value==='Surprise me'?choice(['Everyday','Everyday','Formal','Showtime','Showtime','Beach']):q('#ccStyle').value
  const wild=mode==='Showtime',beach=mode==='Beach',formal=mode==='Formal'
  function pick(k,prefer=()=>true,chance=1){
   if(locks.has(k))return
   const pool=closet.all.filter(c=>c.slot===k&&prefer(c))
   let item=choice(pool)
   if(['leg','foot'].includes(k)&&!wild&&!beach){
    const neutral=pool.filter(c=>[0,2,11].includes(c.style[3])&&(!formal||[0,11].includes(c.style[3])))
    if(neutral.length&&Math.random()<(formal?.95:.78))item=choice(neutral)
   }
   if(!item||Math.random()>=chance){if(optional.includes(k))setPart(k,'');return}
   setPart(k,item.slug)
   for(const [other,id] of Object.entries(item.pair)){
    if(k!==other&&!locks.has(other))setPart(other,id)
   }
  }
  if(!onlyClothes){
   if(!locks.has('head_base'))r.skin=choice(closet.skinTones.slice(0,wild?9:6))
   pick('head_base')
   pick('hair_front',c=>wild?c.variation===2:c.variation<2&&c.cut<26)
   pick('eye');pick('mouth')
   const style=closet.catalog.get(r.parts.hair_front.source)?.style
   pick('brow',c=>style?c.style[1]===style[1]:c.variation<2)
   pick('beard',c=>!style||c.style[1]===style[1],wild?.48:.25)
   pick('eyewear',c=>wild||c.section==='Everyday',beach?.83:.37)
  }
  pick('torso',c=>c.section===(beach?'Swimwear':wild?'Showtime':formal?'Formal':'Casual'))
  if(!beach||locks.has('torso'))pick('leg',c=>c.section===(beach?'Swimwear':wild?'Showtime':formal?'Formal':'Pants')||!formal&&!wild&&!beach&&c.type==='shorts')
  pick('foot',c=>c.section===(wild?'Showtime':formal?'Formal':'Everyday'))
  if(wild||formal&&Math.random()<.2)pick('hand')
  else if(!locks.has('hand')){
   const color=r.skin||closet.skinOf(r.parts.head_base.source)
   const source=donors.filter(c=>c.slug.startsWith('mla_')).sort((a,b)=>colorDistance(color,closet.skinOf(a.slug))-colorDistance(color,closet.skinOf(b.slug)))[0]
   setPart('hand',source.slug)
  }
  const hair=closet.catalog.get(r.parts.hair_front.source)
  const tall=hair&&[8,9,10,11,15,16,20,21,22,25,27,28].includes(hair.cut)
  pick('headgear',c=>wild?c.section==='Showtime':formal?[3,7,8,11,12].includes(c.cut):c.section==='Everyday'&&c.variation<2,tall?0:wild?.88:.46)
  pick('back_acc',c=>wild?c.cut<10||c.cut>=14:c.cut>=10&&c.cut<=12,wild?.55:formal||beach?0:.18)
  pick('prop',c=>wild||c.cut<9,wild?.74:.22)
  if(!onlyClothes&&(!r.name||r.name==='New character'||r.name===lastGeneratedName)){
   name.value=lastGeneratedName=r.name=choice(['Pip','Remy','Jun','Mika','Coco','Lin','Beau','Toto','Sunny','Bo','Lulu','Kit','Jules','Momo'])+' '+choice(['Sprout','Moon','Puff','Peach','Bloom','River','Reed','Dew','Dash','Blue','Bell','Cloud','Star','Sage'])
  }
  controls();update()
 }
 function colorDistance(a,b){
  return [1,3,5].reduce((sum,i)=>sum+(parseInt(a.slice(i,i+2),16)-parseInt(b.slice(i,i+2),16))**2,0)
 }
 let lastGeneratedName=''
 function setupShuffle(){
  const swatches=q('#ccTone div')
  swatches.replaceChildren()
  for(const color of closet.skinTones){
   const btn=document.createElement('button')
   btn.style.background=color;btn.title=color;btn.setAttribute('aria-label','Skin '+color)
   btn.onclick=()=>{remember();r.skin=color;controls();update()}
   swatches.append(btn)
  }
 }
 q('#ccAuto').onclick=()=>{remember();delete r.skin;controls();update()}
 q('#ccSkin').onchange=e=>{remember();r.skin=e.target.value;update()}
 q('#ccDice').onclick=()=>shuffle(false)
 q('#ccOutfit').onclick=()=>shuffle(true)
 q('#ccLock').onchange=e=>{if(e.target.checked)locks.add(slot);else locks.delete(slot);controls()}
 q('#ccUnlock').onclick=()=>{locks.clear();controls()}
 q('#ccFavorite').onclick=()=>{
  const id=r.parts[slot].source
  if(favorites.has(id))favorites.delete(id);else favorites.add(id)
  try{localStorage.setItem('studioFavorites',JSON.stringify([...favorites]))}catch{}
  controls()
 }
 q('#ccUndo').onclick=()=>restore(undo,redo)
 q('#ccRedo').onclick=()=>restore(redo,undo)
 q('#ccRandPart').onclick=()=>{
  const options=[...grid.children].filter(b=>b.dataset.source&&b.dataset.source!==r.parts[slot].source)
  if(options.length)choice(options).click()
 }
 collection.onchange=()=>{showGrid();grid.scrollTop=0}
 function bind(result){
  for(const url of imgCache.keys())if(url.startsWith('/puppets/_preview/'))imgCache.delete(url)
  if(result)for(const [key,c] of result.images)imgCache.set('/puppets/_preview/'+key,{__resolvedImg:c})
 }
 function draw(canvas,m,v,time,still=false){
  const ctx=canvas.getContext('2d'),rig=m.rig
  const cycle=!still&&state.library.cycles.find(c=>c.id===motion.value)
  const pose=cycle?evaluateCycleState(rig,v,cycle,time/1000/cycle.period_sec%1):samplePose(rig,v,state.library.poses.find(p=>!still&&p.id===motion.value)||state.library.poses[0])
  if(!still&&!cycle&&r.parts[slot].variants){
   const a=assets.get(r.parts[slot].source)
   if(a&&slot==='hand')pose.hand_l=pose.hand_r=a.variant
   else if(a)pose[slot]=a.variant
  }
  ctx.clearRect(0,0,canvas.width,canvas.height)
  ctx.save();ctx.scale(canvas.width/1200,canvas.width/1200)
  const props=state.propEnabled,gags=state.gagEnabled
  state.propEnabled=Object.fromEntries(Object.keys(rig.views[v].bones).map(x=>[x,true]))
  state.gagEnabled={}
  try{drawPuppetOnContext(ctx,rig,'_preview',v,pose)}
  finally{ctx.restore();state.propEnabled=props;state.gagEnabled=gags}
 }
 function frame(t){
  if(model&&!saving)draw(q('canvas'),model,model.view,t)
  if(!frameHost.closed)frameHost.cancelAnimationFrame(raf)
  frameHost=dialog.ownerDocument.defaultView||window
  if(dialog.open)raf=frameHost.requestAnimationFrame(frame)
 }
 function update(){
  const n=++seq,v=view.value
  clearTimeout(timer)
  status.textContent='Fitting parts…'
  timer=setTimeout(async()=>{
   try{
    const m=await assemble(clone(r),rigs,[v],loadImg,cache)
    if(n!==seq)return
    model={...m,view:v};bind(m);status.textContent='Ready'
   }catch(e){if(n===seq)status.textContent=e.message}
  },45)
 }
 function portable(){
  const ids=new Set(Object.values(r.parts).flatMap(p=>[p.source,...Object.values(p.variants||{})]))
  return {...r,art:[...ids].map(id=>assets.get(id)).filter(Boolean)}
 }
 function start(recipe){
  for(const a of recipe.art||[])assets.set(a.slug,check(a))
  delete recipe.art
  if(!donors.some(c=>c.slug===recipe.base))throw Error('Unknown template')
  recipe.parts.beard??=defaults('')
  if(recipe.skin&&!/^#[a-f0-9]{6}$/i.test(recipe.skin))throw Error('Invalid skin color')
  for(const k in slots){
   const p=recipe.parts[k]
   if(!(p.source?(rigs.has(p.source)||isKit(p.source)||assets.has(p.source))&&partArt(p.source,k):optional.includes(k))||
    !/^#[a-f0-9]{6}$/i.test(p.color)||!['x','y','width','height','light','shade','tint'].every(x=>Number.isFinite(p[x])&&Math.abs(p[x])<=180)||Math.min(p.width,p.height)<55)throw Error('Invalid recipe')
  }
  r=recipe;base.value=r.base;name.value=r.name;controls();update()
 }
 q('#ccBlank').onclick=()=>{
  remember();const blank=fresh(base.value)
  for(const [k,p] of Object.entries(blank.parts)){
   if(optional.includes(k))p.source=''
   else p.hidden=true
  }
  search.value='';slot='head_base';locks.clear();rebuildFilter();start(blank)
 }
 base.onchange=()=>{remember();r.base=base.value;update()}
 name.oninput=()=>r.name=name.value
 view.onchange=update
 search.oninput=showGrid
 q('#ccReset').onclick=()=>{remember();r.parts[slot]=fresh(r.base).parts[slot];controls();update()}
 q('#ccExport').onclick=()=>{
  const a=document.createElement('a')
  a.download=r.name+'.recipe.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(portable(),null,2)]))
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
 q('#ccImport').onclick=()=>q('#ccFile').click()
 q('#ccFile').onchange=async e=>{
  try{remember();start(JSON.parse(await e.target.files[0].text()))}
  catch{status.textContent='Choose a valid Creator recipe.'}
  e.target.value=''
 }
 async function save(use){
  const missing=Object.keys(slots).filter(k=>r.parts[k].hidden&&!optional.includes(k))
  if(missing.length){status.textContent='Add '+missing.map(k=>slots[k]).join(', ');return}
  if(!r.name.trim()){name.focus();return}
  saving=true;seq++;clearTimeout(timer);dialog.inert=true
  status.textContent='Building both views and checking joints…'
  try{
   const entry=await persist(portable())
   filter.value='Custom';window.studioElement('castGroup').value='';window.studioElement('castSearch').value='';renderCharacterList();dialog.close()
   if(use)await editor.pick(entry.slug,editor.sceneOn())
  }catch(e){bind(model);status.textContent=e.message}
  finally{dialog.inert=false;saving=false}
 }
 q('#ccSave').onclick=()=>save(false)
 q('#ccUse').onclick=()=>save(true)
 q('#ccClose').onclick=()=>dialog.close()
 dialog.oncancel=e=>{if(saving)e.preventDefault()}
 dialog.addEventListener('redraw',()=>frame(0))
 dialog.onclose=()=>{seq++;clearTimeout(timer);frameHost.cancelAnimationFrame(raf);model=null;bind(null);cache.clear()}
 dialog.onkeydown=e=>{
  e.stopPropagation()
  if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())&&!e.target.matches('input[type=text],input[type=search],#ccName')){
   e.preventDefault();q(e.shiftKey||e.key.toLowerCase()==='y'?'#ccRedo':'#ccUndo').click()
  }
 }
 function useArt(a){
  remember();slot=a.slot;search.value='';setPart(slot,a.slug)
  rebuildFilter();collection.value='Art Studio';controls();update()
 }
 q('#ccDraw').onclick=()=>window.launchArt(slot,useArt)
 document.querySelector('#openCreator').onclick=async()=>{
  editor.pause();state.playing=false;window.studioElement('btnPlay').textContent='Play'
  dialog.showModal();dialog.inert=true;status.textContent='Loading parts…'
  try{
   await prepareParts()
   undo.length=redo.length=0;locks.clear()
   setupShuffle()
   const id=rigs.has(state.activeSlug)||state.activeSlug.startsWith('custom_')?state.activeSlug:donors[0].slug
   search.value='';slot='head_base';motion.selectedIndex=0;view.value=state.view
   rebuildFilter()
   start(rigs.has(id)?fresh(id):await (await fetch('/puppets/'+id+'/recipe.json')).json())
   if(window.pendingArt){useArt(window.pendingArt);window.pendingArt=null}
   frame(0)
   q('#ccNotice').hidden=id===state.activeSlug
   q('#ccNotice').textContent='Creator uses two-legged costume parts. You can pose the animal in Animate.'
  }catch(e){status.textContent=e.message}
  finally{dialog.inert=false}
 }

 async function persist(recipe){
   const result=await assemble(recipe,rigs,['front','three_quarter'],loadImg,cache)
   bind(result)
   const thumb=document.createElement('canvas')
   thumb.width=thumb.height=240;draw(thumb,result,'front',0,true)
   result.images.set('thumb.png',thumb)
   const files={}
   for(const [key,c] of result.images)files[key]=c.toDataURL().split(',')[1]
   const res=await fetch('/api/creator',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({rig:result.rig,files,recipe})})
   if(!res.ok)throw Error(await res.text())
   const entry=await res.json()
   state.catalog.unshift(entry)
   for(const o of filter.options)if(['ALL','Custom',entry.ip].includes(o.value))o.textContent=o.textContent.replace(/\((\d+)\)$/,(_,n)=>'('+(+n+1)+')')

   return entry
 }
 async function prepareParts(){
   await Promise.all(donors.map(async c=>{
    if(!rigs.has(c.slug))rigs.set(c.slug,await (await fetch('/puppets/'+c.slug+'/rig.json')).json())
   }))
   kit??=extras(rigs)
   closet??=wardrobe(rigs,kit)

 }
 const categories=['head_base','hair_front','brow','eye','mouth','torso','leg','foot','headgear','eyewear','beard','back_acc','prop']
 const choices=k=>closet.all.filter(i=>i.slot===k&&i.variation===0&&i.type!=='swim')
 return {
  async menu(){
   await prepareParts()
   return Object.fromEntries(categories.map(k=>[k,choices(k).map(i=>i.name.split(' · ')[0])]))
  },
  design(name,parts={},colors={}){
   const recipe=fresh('mla_02_don_tuan')
   recipe.collection='MyLittleAsians'
   recipe.name=name
   for(const k of optional)recipe.parts[k]=defaults('')
   const labels=[]
   for(const k of categories){
    const options=choices(k)
    let item=options.find(i=>parts[k]&&i.name.split(' · ')[0].toLowerCase()===String(parts[k]).toLowerCase())
    if(!item&&optional.includes(k)&&!parts[k])continue
    item??=options[0]
    if(!item)continue
    labels.push(item.name.split(' · ')[0])
    for(const [slot,id] of Object.entries(item.pair)){
      const p=recipe.parts[slot]=defaults(id)
      if(/^#[0-9a-f]{6}$/i.test(colors[k])){p.tint=92;p.color=colors[k]}
      if(slot==='prop')Object.assign(p,{gripX:50,gripY:85,front:true})
    }
   }
   if(/^#[0-9a-f]{6}$/i.test(colors.skin))recipe.skin=colors.skin
   return {recipe,labels}
  },
  async preview(recipe,canvas){
   const result=await assemble(recipe,rigs,['front'],loadImg,cache)
   bind(result)
   try{draw(canvas,result,'front',0,true)}finally{bind(model)}
  },
  async publish(recipe){
   try{
    const entry=await persist(recipe)
    renderCharacterList()
    return entry
   }finally{bind(model)}
  }
 }
}
