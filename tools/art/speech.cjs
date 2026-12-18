// Additional visemes use the existing EI sprite's center and scale.
const {Resvg}=require('@resvg/resvg-js'),fs=require('fs'),path=require('path')
const art={
 mbp:'<path d="M7 21 Q19 25 31 21 Q44 25 57 21 M25 28 Q32 30 39 28" fill="none"/>',
 cdgk:'<path d="M7 16 Q31 10 57 16 L55 29 Q33 33 9 29Z" fill="#fff9ed"/><path d="M10 22 Q31 24 54 22" stroke-width="2"/>',
 l:'<path d="M11 15 Q32 11 53 15 Q52 38 32 37 Q12 38 11 15Z" fill="#772140"/><path d="M20 32 Q16 11 32 14 Q48 12 44 32 Q32 39 20 32Z" fill="#ff8489" stroke-width="2"/>',
 wq:'<path d="M22 21 Q23 11 32 16 Q42 11 42 21 Q43 33 32 32 Q21 33 22 21Z" fill="#dd696c"/><ellipse cx="32" cy="23" rx="4" ry="5" fill="#511a33"/>',
 soft:'<path d="M15 19 Q32 16 49 19 Q47 31 32 31 Q17 31 15 19Z" fill="#84213c"/><path d="M24 26 Q32 22 40 26" stroke="#ff8792"/>'
}
function add(dir,v){
 const m=v.switches.mouth.variants,ref=m.mouth_ei
 const w=ref.bbox[2],h=Math.round(w*.7),dy=Math.round((h-ref.bbox[3])/2)
 for(const [key,d] of Object.entries(art)){
  const name='z5_mouth_'+key+'.png'
  const img=new Resvg('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 64 45" stroke="#382337" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>').render()
  fs.writeFileSync(path.join(dir,name),img.asPng())
  m['mouth_'+key]={composite:name,pivot_local:[ref.pivot_local[0],ref.pivot_local[1]+dy],bbox:[ref.bbox[0],ref.bbox[1]-dy,w,h]}
 }
}
module.exports=add
if(require.main===module){
 for(const c of require('../../puppets/catalog.json').characters){
  const dir=path.join(__dirname,'../../puppets',c.slug),file=path.join(dir,'rig.json'),rig=require(file)
  for(const [key,v] of Object.entries(rig.views))add(path.join(dir,key),v)
  fs.writeFileSync(file,JSON.stringify(rig,null,2)+'\n')
 }
}