// Make the cast chooser, review sheets and animation directly from the runtime rig.
const {cast,lib,prepare,pose,tile,sheet,save,cycle,state,imgCache}=require('./proof.cjs')
const {loadImage}=require('@napi-rs/canvas')
const fs=require('node:fs'),{spawn}=require('node:child_process'),{once}=require('node:events')
const names=['Thủy Tinh','Mỵ Nương','Âu Cơ','Lạc Long Quân','Sơn Tinh','Thánh Gióng']
const acts=['sulk_fa','banh_beo_swoon','wave_hello','dragon_roar','ceo_flex','bamboo_ready']
const out='exports/breakdowns/'
const label=(ctx,s,x,y,size,color='#332737',align='center',bold=true)=>{
  ctx.font=(bold?'bold ':'')+size+'px "Segoe UI"'
  ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(s,x,y)
}
function card(ctx,x,y,w,h,c='#fffdf9'){
  ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,20);ctx.fill()
}
function thumb(rig){
  const [a,g]=sheet(240,240,null)
  tile(g,rig,'front','idle_neutral',120,229,218/rig.proportion_metrics.total_height_px)
  save(a,'puppets/'+rig.slug+'/thumb.png')
}
function breakdown(rig,v,i){
  const [a,g]=sheet(2400,1450,'#f4eee5'),vr=rig.views[v]
  label(g,(rig.ip==='VanTich'?'VẠN TÍCH':rig.ip==='MyLittleAsians'?'MY LITTLE ASIANS':rig.ip.toUpperCase())+'     /     '+rig.id+'     /     '+(v==='front'?'FRONT':'THREE-QUARTER'),50,58,26,'#984631','left')
  label(g,names[i]||rig.name,48,138,64,'#332737','left')
  label(g,'1200 × 1200 px     /     '+Object.keys(vr.bones).length+' bones     /     31 switches',2340,118,28,'#655465','right')
  const items=[]
  for(const [k,b] of Object.entries(vr.bones))if(!k.startsWith('hand_'))items.push([k,b.sprite])
  for(const [k,sw] of Object.entries(vr.switches))for(const [variant,asset] of Object.entries(sw.variants))items.push([variant+(k.startsWith('hand_')?k.slice(-2):''),asset])
  for(const [k,b] of Object.entries(vr.gags))items.push([k,b.sprite])
  card(g,45,183,655,1208)
  tile(g,rig,v,'idle_neutral',372,739,Math.min(.575,524/rig.proportion_metrics.total_height_px))
  tile(g,rig,v,'turnaround',372,1300,Math.min(.545,508/rig.proportion_metrics.total_height_px),true)
  label(g,'Pivot and socket overlay',372,1356,23,'#746477')
  items.forEach(([id,a],n)=>{
    const x=728+n%7*232,y=183+Math.floor(n/7)*153
    card(g,x,y,221,146)
    const image=imgCache.get('/puppets/'+rig.slug+'/'+v+'/'+a.composite).__resolvedImg
    const scale=Math.min(194/image.width,108/image.height,1.6)
    g.drawImage(image,x+110-image.width*scale/2,y+65-image.height*scale/2,image.width*scale,image.height*scale)
    label(g,id,x+110,y+135,19,'#4a3a4b')
  })
  save(a,out+rig.slug+'__'+v+'.png')
}
async function gallery(){
  fs.mkdirSync(out,{recursive:true})
  const [a,g]=sheet(1800,1260,'#f5efe6')
  const [b,h]=sheet(1800,1160,'#f5efe6')
  const [d,k]=sheet(1800,1280,'#f5efe6')
  const [poses,p]=sheet(1970,1590,'#f5efe6')
  const old=fs.existsSync('backup_v1/puppets/catalog.json')
  const previous=fs.existsSync('backup_v2/puppets/catalog.json')
  const original=previous?require('../../backup_v2/pose_motion_library.json'):null
  const [pass,w]=sheet(2010,1390,'#f5efe6')
  label(w,'VẠN TÍCH     /     TURNAROUND STUDY',46,60,25,'#984631','left')
  label(w,'Shoulders, stance and hands',44,132,55,'#332737','left')
  label(w,'Previous on the left   /   Revised on the right',1960,121,27,'#675365','right')
  const legacyPose=(r,id)=>require('./proof.cjs').runtime.samplePose(r,'front',original.poses.find(p=>p.id===id))
  const refs='../VanTich_Miniseries_Kit/02_Characters_Turnarounds/'
  const compare=fs.existsSync(refs)&&old
  label(g,'VẠN TÍCH     /     CHARACTER STUDIES',56,65,26,'#8f4033','left')
  label(g,'The six leads',52,139,62,'#332737','left')
  label(g,'02     /     Articulated cutouts',1746,120,28,'#675365','right')
  label(h,'VẠN TÍCH     /     SAME STANCE, TWO RIGS',46,60,26,'#8f4033','left')
  label(h,'Original studio',46,131,44,'#332737','left')
  label(h,'Revised studio',46,650,44,'#332737','left')
  label(k,'VẠN TÍCH     /     TURNAROUND STUDY',50,60,26,'#8f4033','left')
  label(k,'Front reference and 2D puppet',46,137,54,'#332737','left')
  const rigs=[]
  for(let i=0;i<6;i++){
    const c=cast[i],xx=i%3*572,yy=Math.floor(i/3)*534
    if(old){
      const legacy=await prepare(c,true)
      tile(h,legacy,'front',previous?legacyPose(legacy,'idle_neutral'):'idle_neutral',150+300*i,534,.47)
    }
    const dx=i%3*660,dy=Math.floor(i/3)*603
    if(previous){
      card(w,30+dx,175+dy,630,578)
      const prev=await prepare(c,2)
      tile(w,prev,'front',legacyPose(prev,'turnaround'),dx+187,dy+626,.385)
    }
    const rig=await prepare(c);rigs.push(rig)
    if(previous){
      tile(w,rig,'front','turnaround',dx+505,dy+626,.385)
      label(w,names[i],dx+345,dy+698,30)
    }
    thumb(rig)
    for(const v of c.views)breakdown(rig,v,i)
    card(g,50+xx,178+yy,553,509,['#d7f4f2','#fde2e3','#daf3e6','#e5efce','#ffe6ce','#dfe9fc'][i])
    tile(g,rig,'front',acts[i],xx+331,yy+609,.444)
    label(g,names[i],xx+327,yy+661,29)
    tile(h,rig,'front','idle_neutral',150+i*300,1052,.418)
    label(h,names[i],150+i*300,1119,24)
    if(compare){
      const ref=await loadImage(refs+c.slug+'_turnaround.png')
      const [cx,top,w]=[[440,395,502],[429,437,480],[422,410,466],[432,426,487],[436,406,493],[419,449,460]][i]
      const rh=1020-top,scale=257/w
      card(k,40+xx,176+yy,560,513)
      k.drawImage(ref,cx-w/2,top,w,rh,xx+54,yy+600-rh*scale,257,rh*scale)
      tile(k,rig,'front','turnaround',xx+459,yy+595,Math.min(.329,(rh-11)*scale/rig.proportion_metrics.total_height_px))
      label(k,names[i],xx+320,yy+656,26)
    }
    for(let n=0;n<lib.poses.length;n++){
      const x=n*103+56,y=i*237+380
      tile(p,rig,'front',lib.poses[n].id,x,y,.123)
      tile(p,rig,'three_quarter',lib.poses[n].id,x,y-119,.123)
      if(!i){p.save();p.translate(x-12,123);p.rotate(-1.15);label(p,lib.poses[n].id,0,0,12,'#463646','left');p.restore()}
    }
  }
  if(previous)save(pass,'exports/shoulders_and_stance.png')
  save(a,'exports/cast.png')
  if(old)save(b,'exports/before_after.png')
  if(compare)save(d,'exports/turnarounds.png')
  save(poses,'exports/pose_audit.png')
  if(process.argv.includes('--video'))await movie(rigs)
}
async function movie(rigs){
  const ff=spawn('ffmpeg',['-y','-v','error','-f','rawvideo','-pix_fmt','rgba','-s','1920x1080','-r','24','-i','-','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','exports/walk.mp4'],{windowsHide:true,stdio:['pipe','inherit','inherit']})
  const finished=once(ff,'close')
  const [a,g]=sheet(1920,1080)
  for(let frame=0;frame<144;frame++){
    g.fillStyle='#f6efe4';g.fillRect(0,0,1920,1080)
    for(let i=0;i<6;i++){
      const x=i%3*620+335,y=Math.floor(i/3)*515+467
      const view=frame<72?'three_quarter':'front'
      const sample=pose(rigs[i],view,(frame/20.4+i/6)%1)
      if((frame+11*i)%65<3)sample.eye='eye_closed'
      tile(g,rigs[i],view,sample,x,y,.46)
      label(g,names[i],x,y+45,26)
    }
    if(!ff.stdin.write(a.data())) await once(ff.stdin,'drain')
  }
  ff.stdin.end()
  if((await finished)[0])throw Error('FFmpeg export failed')
}
if(require.main===module)gallery()
module.exports={thumb,breakdown,gallery}
