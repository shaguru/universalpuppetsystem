// Independent of the Rust rest test. Verify transformed sprite coverage with
// the exact angles, switch choices and sole samples used by Studio.
const {lib,cast,prepare,pose,cycle,runtime,imgCache}=require('./proof.cjs')
const fs=require('fs'),assert=require('node:assert/strict'),{PNG}=require('pngjs')
const report={views:0,samples:0,shoulders:0,limbJoints:0,handChecks:0,shortsChecks:0,projectedArmChecks:0,danceChecks:0,groundedSamples:0,maxGroundError:0,issues:[]}
const rot=([x,y],a)=>[x*Math.cos(a)+y*Math.sin(a),-x*Math.sin(a)+y*Math.cos(a)]
async function check(){
 for(const c of [...cast,...require("./vantich.json"),...require("./mla.json"),...require("./support.json")]){
  const r=await prepare(c)
  for(const [v,vr] of Object.entries(r.views)){
    report.views++
    const cache=new Map()
    function opaque(sp,point){
      if(!cache.has(sp.fill))cache.set(sp.fill,PNG.sync.read(fs.readFileSync('puppets/'+c.slug+'/'+v+'/'+sp.fill)))
      const a=cache.get(sp.fill)
      const [x,y]=point.map((n,i)=>Math.floor(n+sp.pivot_local[i]))
      return x>=0&&x<a.width&&y>=0&&y<a.height&&a.data[4*(y*a.width+x)+3]>230
    }
    // Compare the painted fingertip or thumb against the wrist in screen space.
    // At a sideways reach the finger extends above the folded fingers.
    function checkHand(ev,side,key,tag){
      const tf=runtime.solveFK(r,vr,ev.angles,ev.hopPx,ev.hipShiftY,ev.scales)[side]
      const art=runtime.handArt(vr,side,key,tf.worldAngleRad)
      const png=PNG.sync.read(fs.readFileSync('puppets/'+c.slug+'/'+v+'/'+art.fill))
      const dir=Math.sign(Math.sin(tf.worldAngleRad))
      let top=Infinity,bottom=-Infinity
      for(let y=0;y<png.height;y++)for(let x=0;x<png.width;x++){
        if(png.data[4*(y*png.width+x)+3]<230)continue
        const [dx,dy]=rot([x-art.pivot_local[0],y-art.pivot_local[1]],tf.worldAngleRad)
        if(key==='hand_point'?dx*dir>90:dx*dir>12&&dx*dir<49){
          top=Math.min(top,dy)
          bottom=Math.max(bottom,dy)
        }
      }
      report.handChecks++
      if(!Number.isFinite(top)||top+bottom>=0)report.issues.push([r.slug,v,tag,side+' inverted or missing'])
    }
    checkHand(pose(r,v,'point_accuse'),'hand_r','hand_point','point_accuse')
    for(const side of ['hand_l','hand_r'])checkHand(pose(r,v,'turnaround'),side,'hand_open','turnaround')
    if(v==='three_quarter')checkHand(cycle(r,v,lib.cycles.find(m=>m.id==='walk_sneak'),.75),'hand_l','hand_open','walk_sneak')
    // The lower leg must not overpaint the thigh panel. Sample its own
    // fabric near the moving hem so a hip-only costume fails this check.
    if(["MLA01","MLA11","MLA14","MLA15"].includes(r.id)){
      for(const side of ["l","r"]){
        const id="leg_upper_"+side, thigh=vr.bones[id], sprite=thigh.sprite
        assert.equal(thigh.parent,"hip")
        assert.ok(vr.draw_order.indexOf("leg_lower_"+side)<vr.draw_order.indexOf(id))
        const png=PNG.sync.read(fs.readFileSync("puppets/"+r.slug+"/"+v+"/"+sprite.fill))
        let fabric=0
        for(let y=14;y<=42;y++)for(let x=-26;x<=26;x++){
          const off=4*((Math.floor(sprite.pivot_local[1])+y)*png.width+Math.floor(sprite.pivot_local[0])+x)
          if(png.data[off+3]>230 && (png.data[off+1]>png.data[off] || png.data[off+2]>png.data[off]))fabric++
        }
        assert.ok(fabric>300,r.slug+" "+v+" "+id+" missing fabric")
        report.shortsChecks++
      }
    }
    const sample=(ev,tag,grounded)=>{
      report.samples++
      const t=runtime.solveFK(r,vr,ev.angles,ev.hopPx,ev.hipShiftY,ev.scales)
      const fail=msg=>report.issues.push([r.slug,v,tag,msg])
      if(tag.startsWith("victory_dance/")){
        const expected=v==="three_quarter"||ev.angles.arm_upper_l < -86?"arm_l":"arm_r"
        if(ev.foregroundArm!==expected)fail("raised arm hidden")
        report.danceChecks++
      }
      if(v==="front" && /^(walk_|run_)/.test(tag)){
        const near=ev.rearArm==="arm_l"?"r":"l"
        if(!ev.rearArm || t["hand_"+near].scale[0]<1 || t["arm_fore_"+near].scale[1]>1)fail("arm projection missing")
        report.projectedArmChecks++
      }
      for(const b of Object.values(vr.bones)){
        const parent=vr.bones[b.parent]
        if(b.id.startsWith('arm_upper_')){
          const arm=t[b.id],body=t.torso
          const local=b.pivot_canvas.map((x,i)=>x-parent.pivot_canvas[i])
          const d=rot(local,body.worldAngleRad)
          if(Math.hypot(...d.map((x,i)=>body.worldPivot[i]+x-arm.worldPivot[i]))>.5)fail(b.id+' shoulder drift')
          const mask=b.sprite
          if(!mask.limb_blend||!mask.limb_ink||!vr.draw_order.includes('base:'+b.id))fail('missing shoulder layers')
          for(let k=0;k<24;k++){
            const pt=rot([.84*b.socket_radius,0],Math.PI*k/12)
            if(!opaque(mask,rot(pt,-arm.worldAngleRad))){fail(b.id+' shoulder gap');break}
          }
          report.shoulders++
        }
        if(!b.weld_group||!parent?.weld_group)continue
        const pt=t[b.id],prev=t[b.parent]
        const tip=rot(parent.tip_canvas.map((n,i)=>(n-parent.pivot_canvas[i])*prev.scale[i]),prev.worldAngleRad)
        if(Math.hypot(...tip.map((n,i)=>prev.worldPivot[i]+n-pt.worldPivot[i]))>.5)fail(b.id+' drift')
        const child=b.id.startsWith('hand_')?runtime.handArt(vr,b.id,ev[b.id],pt.worldAngleRad):b.sprite
        for(let k=0;k<24;k++){
          const d=rot([.85*b.socket_radius*Math.min(...pt.scale,...prev.scale),0],Math.PI*k/12)
          const one=rot(d.map((n,i)=>n+pt.worldPivot[i]-prev.worldPivot[i]),-prev.worldAngleRad)
          const two=rot(d,-pt.worldAngleRad)
          if(!opaque(parent.sprite,one.map((n,i)=>n/prev.scale[i]))&&!opaque(child,two.map((n,i)=>n/pt.scale[i]))){fail(b.id+' exposed interior');break}
        }
        report.limbJoints++
      }
      if(grounded){
        const lowest=Math.max(...['foot_l','foot_r'].flatMap(id=>vr.bones[id].sole.map(p=>rot(p,t[id].worldAngleRad)[1]+t[id].worldPivot[1])))
        const error=Math.abs(lowest-r.canvas.ground_y)
        if(error>.05)fail('sole offset '+error)
        report.maxGroundError=Math.max(report.maxGroundError,error)
        report.groundedSamples++
      }
    }
    for(const p of lib.poses)sample(pose(r,v,p.id),p.id,false)
    for(const motion of lib.cycles)for(let i=0;i<24;i++){
      const ev=cycle(r,v,motion,i/24)
      sample(ev,motion.id+'/'+i,motion.id.startsWith('walk_'))
    }
  }
  imgCache.clear()
 }
 fs.writeFileSync('exports/motion_checks.json',JSON.stringify(report,null,2))
 console.log({...report,issues:report.issues.slice(0,5)})
 assert.equal(report.issues.length,0)
}
check()
