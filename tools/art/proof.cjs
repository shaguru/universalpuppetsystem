// Offline renderer for the actual Studio Canvas code.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const cast=require('./cast.json')
const root=path.resolve(__dirname,'../..')
process.chdir(root)
const lib=JSON.parse(fs.readFileSync('pose_motion_library.json'))
const runtime=vm.runInNewContext(fs.readFileSync('studio/web/app.js','utf8').replace(/^import .*$/gm,'').split('const api41=')[0]+
  '\n;({drawPuppetOnContext,solveFK,evaluateCycleState,state,imgCache,samplePose,handArt})',{performance})
const {imgCache,state,drawPuppetOnContext:draw,evaluateCycleState:cycle}=runtime
const save=(canvas,name)=>fs.writeFileSync(name,canvas.toBuffer('image/png'))
async function prepare(c,legacy=false){
  const base=(legacy===21?'backup_v21/':legacy===2?'backup_v2/':legacy?'backup_v1/':'')+'puppets/'+c.slug
  const rig=JSON.parse(fs.readFileSync(base+'/rig.json'))
  for(const view of Object.keys(rig.views)){
    for(const f of fs.readdirSync(base+'/'+view).filter(f=>f.endsWith('.png'))){
      imgCache.set('/puppets/'+c.slug+'/'+view+'/'+f,{__resolvedImg:await loadImage(base+'/'+view+'/'+f)})
    }
  }
  state.propEnabled=Object.fromEntries((rig.props_catalog||[]).map(p=>[p.key,p.default_on]))
  return rig
}
function pose(rig,v,id){
  if(typeof id==='number')return cycle(rig,v,lib.cycles[0],id)
  const p=lib.poses.find(p=>p.id===id)
  return runtime.samplePose(rig,v,p)
}
function tile(ctx,rig,v,p,x,y,k,xray=false){
  ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.translate(-600,-1035)
  draw(ctx,rig,rig.slug,v,typeof p==='object'?p:pose(rig,v,p),1,xray)
  ctx.restore()
}
function sheet(w,h,bg='#fff8ee'){
  const canvas=createCanvas(w,h),ctx=canvas.getContext('2d')
  if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)}
  return [canvas,ctx]
}
async function main(){
  const [board,ctx]=sheet(1560,1140)
  for(let i=0;i<6;i++){
    const c=cast[i],rig=await prepare(c)
    const x=i%3*520+260,y=Math.floor(i/3)*570+528
    const view=process.argv[2]||'front'
    const p=process.argv[3]||'idle_neutral'
    tile(ctx,rig,view,p==='walk'?i/6:p,x,y,.55)
    imgCache.clear()
  }
  save(board,'exports/proof_'+(process.argv[2]||'front')+'.png')
}
if(require.main===module)main()
module.exports={cast,lib,prepare,pose,tile,sheet,save,cycle,state,imgCache,runtime}
