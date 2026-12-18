// Offline Canvas renderer for projects with production tracks.
// Only bundled modules and validated project resources are loaded.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const root=path.join(__dirname,'..')
const {createCanvas,loadImage}=require('../runtime/canvas/modules/canvas')
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''))
const web=path.join(root,'studio/web')
const moduleAt=name=>import(pathToFileURL(path.join(web,name+'.js')).href)
global.document={createElement:()=>createCanvas(1,1)}
const cache=new Map()
async function image(p){
 if(!cache.has(p))cache.set(p,loadImage(p))
 return cache.get(p)
}
async function main(){
 const [file,out,mode]=process.argv.slice(2)
 const doc=read(file),stage=doc.stage||{}
 // Distribute long PNG runs across independent canvases. Each frame samples absolute time.
 const {isMainThread,Worker,workerData}=require('node:worker_threads')
 const count=Math.min(8,Math.floor(require('node:os').availableParallelism()/2),Math.floor(doc.frames/180))
 if(isMainThread&&mode==='movie'&&count>1){
  await Promise.all(Array.from({length:count},(_,index)=>new Promise((resolve,reject)=>{
   const worker=new Worker(__filename,{argv:[file,out,mode],workerData:{index,count}})
   worker.on('error',reject)
   worker.on('exit',code=>code?reject(Error('Frame worker exited '+code)):resolve())
  })))
  return
 }
 const engine=await moduleAt('performance')
 await moduleAt('app')
 const api=global.puppetRenderer
 api.connect(engine)
 api.state.library=read(path.join(root,'pose_motion_library.json'))
 const actors=[]
 for(const t of doc.actors){
  const {view,character}=t.base
  if(!/^[a-zA-Z0-9_-]+$/.test(character)||!['front','three_quarter'].includes(view))throw Error('Invalid actor')
  const folder=path.join(root,'puppets',character),rig=read(path.join(folder,'rig.json'))
  const dir=path.join(folder,view)
  for(const name of fs.readdirSync(dir)){
   if(!name.endsWith('.png'))continue
   const key='/puppets/'+character+'/'+view+'/'+name
   if(!api.imgCache.has(key))api.imgCache.set(key,{__resolvedImg:await image(path.join(dir,name))})
  }
  actors.push({t,rig})
 }
 engine.validate(stage,actors,api)
 await engine.loadSets(stage,read(path.join(web,'backdrops/index.json')),file=>image(path.join(web,file)))
 await engine.loadArt(stage,async png=>image(Buffer.from(png.split(',')[1],'base64')))
 const plate=doc.backdrop&&doc.backdrop!=='paper'?await image(path.join(web,doc.backdrop)):null
 const fx={...(await moduleAt('dynamics')).defaults,...doc.fx}
 const canvas=createCanvas(1280,720),ctx=canvas.getContext('2d')
 const layers=mode==='layers'?['bg',...actors.keys(),...((stage.planes||[]).some(p=>p.front)?['front']:[])]:['all']
 for(const only of layers){
  const dir=path.join(out,String(only))
  fs.mkdirSync(dir,{recursive:true})
  const n=only==='bg'&&!Object.keys(stage.camera||{}).length&&!Object.keys(stage.sets||{}).length?1:doc.frames
  for(let i=workerData?.index||0;i<n;i+=workerData?.count||1){
   ctx.clearRect(0,0,1280,720)
   engine.renderScene(ctx,api,actors,stage,i,fx,plate,{only})
   fs.writeFileSync(path.join(dir,'frame_'+String(i).padStart(5,'0')+'.png'),canvas.toBuffer('image/png'))
  }
 }
}
main().catch(e=>{console.error(e.stack);process.exitCode=1})

