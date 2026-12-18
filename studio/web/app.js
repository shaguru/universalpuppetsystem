// Universal 2D Puppet Studio — Interactive Two-Pass Seam-Welded Kinematics & Pose Library Frontend

import {workspaceView} from './viewer.js'
import {setupGuide} from './guide.js'

// Panels keep their original nodes and listeners when moved to another window.
const panels=new Set()
function ui(id){
 const main=document.getElementById(id)
 if(main)return main
 for(const d of panels){const node=d.getElementById(id);if(node)return node}
 return null
}
function uiOne(selector){return document.querySelector(selector)||[...panels].map(d=>d.querySelector(selector)).find(Boolean)}
function uiAll(selector){return [document,...panels].flatMap(d=>Array.from(d.querySelectorAll(selector)))}
const state = {
  catalog: [],
  library: { poses: [], cycles: [] },
  activeSlug: "01_thuy_tinh",
  rig: null,
  view: "front",
  facingFlip: false,
  weldedMode: true,
  xrayMode: false,
  onionMode: false,
  twosMode: false,
  backdrop: "paper",

  mode: "pose", // "cycle" | "pose" | "manual"
  activeCycleId: "walk_happy",
  activePoseId: "idle_neutral",
  playing: false,
  phase: 0.0,
  speed: 1.0,

  // Live overrides
  angles: {},
  eye: "eye_open",
  brow: "brow_neutral",
  mouth: "mouth_rest",
  hand_l: "hand_open",
  hand_r: "hand_open",
  hopPx: 0,
  hipShiftY: 0,
  propEnabled: {},
  gagEnabled: {},

  // Vietnamese text-to-viseme player
  speakingVisemes: null,
  speakingTimer: 0,

  // Drag gizmo
  draggingBone: null,
};

const imgCache = new Map();
const EDITABLE_BONES = [
  ["torso", "Torso Lean"],
  ["head_base", "Head Tilt"],
  ["arm_upper_l", "Shoulder L"],
  ["arm_fore_l", "Elbow L"],
  ["hand_l", "Wrist L"],
  ["arm_upper_r", "Shoulder R"],
  ["arm_fore_r", "Elbow R"],
  ["hand_r", "Wrist R"],
  ["leg_upper_l", "Hip L"],
  ["leg_lower_l", "Knee L"],
  ["foot_l", "Ankle L"],
  ["leg_upper_r", "Hip R"],
  ["leg_lower_r", "Knee R"],
  ["foot_r", "Ankle R"],
  ["tail", "Tail swing"], ["trunk","Trunk curl"],
];

function syncSliderFill(slider) {
  const min = parseFloat(slider.min || "0");
  const max = parseFloat(slider.max || "100");
  const val = parseFloat(slider.value || "0");
  const pct = ((val - min) / Math.max(1e-6, max - min)) * 100;
  slider.style.setProperty("--slider-progress", `${pct.toFixed(1)}%`);
}

function loadImg(url) {
  if (imgCache.has(url)) return imgCache.get(url);
  const p = new Promise((resolve) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = url;
  });
  p.then(im => { p.__resolvedImg = im; });
  imgCache.set(url, p);
  return p;
}

function rotVec(dx, dy, rad) {
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return [dx * c + dy * s, -dx * s + dy * c];
}

// Forward Kinematics matching Rust `solve_fk` 1:1
function solveFK(rig, vr, anglesDeg, hopPx, hipShiftY, scales = {}) {
  const solved = {};
  function solveOne(id) {
    if (solved[id]) return solved[id];
    const b = vr.bones[id];
    if (!b) return { worldPivot: [600, 600], worldAngleRad: 0 };
    const localRad = ((anglesDeg[id] || 0) * Math.PI) / 180;
    let tf;
    if (b.parent && vr.bones[b.parent]) {
      const pTf = solveOne(b.parent);
      const pBone = vr.bones[b.parent];
      const dx = b.pivot_canvas[0] - pBone.pivot_canvas[0];
      const dy = b.pivot_canvas[1] - pBone.pivot_canvas[1];
      const off = rotVec(dx*pTf.scale[0], dy*pTf.scale[1], pTf.worldAngleRad);
      tf = {
        worldPivot: [pTf.worldPivot[0] + off[0], pTf.worldPivot[1] + off[1]],
        worldAngleRad: pTf.worldAngleRad + localRad,
      };
    } else {
      tf = {
        worldPivot: [b.pivot_canvas[0], b.pivot_canvas[1] + hipShiftY - hopPx],
        worldAngleRad: localRad,
      };
    }
    if(b.is_prop&&b.upright){
      const rest=-32*Math.PI/180
      tf.worldAngleRad=rest+.16*Math.sin(tf.worldAngleRad-rest)
    }
    tf.scale = scales[id] || [1,1];
    solved[id] = tf;
    return tf;
  }

  for (const id of Object.keys(vr.bones)) solveOne(id);

  // Automatic Floor-Contact Lock (keeps lowest foot sole planted on ground_y - hopPx)
  let maxSoleY = -Infinity;
  for (const fid of rig.kind==="quadruped"?["foot_l","foot_r","hand_l","hand_r"]:["foot_l", "foot_r"]) {
    const fb = vr.bones[fid];
    const ftf = solved[fid];
    if (fb && ftf) {
      if (fb.sole?.length) {
        for (const [x,y] of fb.sole) {
          maxSoleY = Math.max(maxSoleY, ftf.worldPivot[1] + rotVec(x,y,ftf.worldAngleRad)[1]);
        }
        continue;
      }
      const dx = fb.tip_canvas[0] - fb.pivot_canvas[0];
      const dy = fb.tip_canvas[1] - fb.pivot_canvas[1];
      const off = rotVec(dx, dy, ftf.worldAngleRad);
      const sy = ftf.worldPivot[1] + off[1];
      if (sy > maxSoleY) maxSoleY = sy;
    }
  }
  if (Number.isFinite(maxSoleY)) {
    const dyFix = rig.canvas.ground_y - hopPx - maxSoleY;
    for (const k of Object.keys(solved)) {
      solved[k].worldPivot[1] += dyFix;
    }
  }
  return solved;
}

function motionById(id){
 if(!id)return
 const find=k=>state.library.cycles.find(c=>c.id===k)
 if(!id.startsWith('mix:'))return find(id)
 const [,mode,fade,spec,...extra]=id.split(':')
 if(extra.length||!spec||!['blend','sequence'].includes(mode)||!(+fade>=0&&+fade<=50))return
 const rows=spec.split(',').map(pair=>{
  const [key,w]=pair.split('=')
  return {cycle:find(key),weight:+w}
 })
 if(rows.length>3||rows.some(r=>!r.cycle||!(r.weight>=0&&r.weight<=100)))return
 const total=rows.reduce((t,r)=>t+r.weight,0)
 if(!total)return
 const parts=rows.filter(r=>r.weight).map(r=>[r.cycle,r.weight/total])
 const period_sec=parts.reduce((t,[c,w])=>t+c.period_sec*(mode==='blend'?w:1),0)
 return {id,mode,fade:+fade/100,rows,parts,period_sec}
}
function mixMotion(rig,view,m,t){
 let parts=m.parts
 const sample=(c,p)=>evaluateCycleState(rig,view,c,p)
 let poses=[]
 if(m.mode==='blend')poses=parts.map(([c,w])=>[sample(c,t),w])
 else{
  let start=0
  for(let i=0;i<parts.length;i++){
   const [c,w]=parts[i],u=(t-start)/w
   start+=w
   if(t<start||i===parts.length-1){
    const x=m.fade?Math.min(1,Math.max(0,(u-1+m.fade)/m.fade)):0
    const f=x*x*(3-2*x)
    poses=[[sample(c,u),1-f],[sample(parts[(i+1)%parts.length][0],0),f]]
    break
   }
  }
 }
 const out={...poses.reduce((a,b)=>a[1]>b[1]?a:b)[0],angles:{},scales:{},hopPx:0,hipShiftY:0}
 for(const [p,w] of poses){
  for(const [k,a] of Object.entries(p.angles))out.angles[k]=(out.angles[k]||0)+a*w
  for(const [k,s] of Object.entries(p.scales)){
   const z=out.scales[k]??=[1,1]
   for(let i=0;i<2;i++)z[i]+=w*(s[i]-1)
  }
  out.hopPx+=p.hopPx*w;out.hipShiftY+=p.hipShiftY*w
 }
 return out
}
function beatMotion(rig,view,c,t){
 const a={},seq=c.samples,x=((t%1+1)%1)*seq.length,i=Math.floor(x),f=x-i
 const at=k=>seq[i][k]*(1-f)+seq[(i+1)%seq.length][k]*f
 ;'hip torso head_base arm_upper_l arm_fore_l hand_l arm_upper_r arm_fore_r hand_r'.split(' ').forEach((key,j)=>a[key]=at(j))
 for(const [side,s,k] of [['l',-1,9],['r',1,10]]){
  const flex=at(k),front=view==='front'
  const thigh=front?s*(5+flex*.55):s*5+flex*.49,calf=front?-s*flex:-flex
  a['leg_upper_'+side]=thigh;a['leg_lower_'+side]=calf;a['foot_'+side]=-a.hip-thigh-calf
 }
 return {angles:a,scales:{},eye:t>.92?'eye_closed':c.eye==='eye_open'&&rig.default_eye||c.eye,brow:c.brow,mouth:c.mouth,
 hand_l:c.hand,hand_r:c.hand,hopPx:at(11)*Math.min(rig.proportion_metrics.leg_chain_px,Math.max(0,rig.canvas.ground_y-rig.proportion_metrics.total_height_px-12)*1.75),hipShiftY:0}
}
let syncMixer=()=>{}
function setupMotions(){
 const $=id=>ui(id),lib=state.library.cycles
 const pane=uiOne('.motion-pane'),left=uiOne('.left-panel')
 const tools=document.createElement('div')
 tools.id='motionTools'
 tools.innerHTML=`<div class="motionRow"><button id="foldCast">Hide cast</button><button id="foldMix">Mixer</button><span id="motionCount"></span></div>
 <input type="search" id="findMotion" placeholder="Search motions…" aria-label="Search motions">
 <div class="motionRow"><select id="motionCat" aria-label="Category"><option value="">All motions</option></select><button id="toPoses">Poses ↓</button></div>
 <button hidden id="dashIn" title="Adds editable root keys at frame zero">Stage entrance + rebound</button>
 <section id="mixBox" hidden>
 <select id="mixMode"><option value="blend">Blend together</option><option value="sequence">Sequence · fade</option></select>
 <div id="mixRows"></div>
 <label id="fadeLabel" hidden>Fade <output></output><input type="range" id="mixFade" min="0" max="50" value="20"></label>
 <small id="mixInfo"></small><button id="playMix">Play mix</button></section>`
 pane.prepend(tools)
 const cast=collapsed=>{
  left.classList.toggle('wideMotions',collapsed)
  $('foldCast').textContent=collapsed?'Show cast':'Hide cast'
 }
 $('dashIn').onclick=()=>editor.entrance()
 $('foldCast').onclick=()=>cast(!left.classList.contains('wideMotions'))
 $('foldMix').onclick=()=>{
  $('mixBox').hidden=!$('mixBox').hidden
  if(!$('mixBox').hidden){if(pane.ownerDocument===document)cast(true);syncMixer()}
 }
 $('toPoses').onclick=()=>{ $('mixBox').hidden=true;pane.scrollTop=$('poseList').parentElement.offsetTop-tools.offsetHeight-14 }
 for(const cat of new Set(lib.map(c=>c.category)))$('motionCat').add(new Option(cat,cat))
 const filter=()=>{
  const words=$('findMotion').value.toLowerCase().trim().split(/\s+/)
  let count=0
  lib.forEach((c,i)=>{
   const visible=(!$('motionCat').value||$('motionCat').value===c.category)&&words.every(w=>(c.name+' '+c.id+' '+c.category).toLowerCase().includes(w))
   $('cycleList').children[i].hidden=!visible
   count+=+visible
  })
  $('motionCount').textContent=count+(count===1?' clip':' clips');pane.scrollTop=0
 }
 $('findMotion').oninput=$('motionCat').onchange=filter;filter()
 const rows=[]
 for(let i=0;i<3;i++){
  const row=document.createElement('div')
  row.innerHTML='<select aria-label="Motion '+(i+1)+'"></select><input type="range" min="0" max="100" aria-label="Weight '+(i+1)+'"><output></output>'
  const [select,slider,out]=row.children
  if(i)select.add(new Option('Add motion '+(i+1),''))
  lib.forEach(c=>select.add(new Option(c.name,c.id)))
  rows.push({select,slider,out});$('mixRows').append(row)
 }
 function read(){
  const spec=rows.filter(r=>r.select.value).map(r=>r.select.value+'='+r.slider.value)
  const m=motionById('mix:'+$('mixMode').value+':'+$('mixFade').value+':'+spec.join(','))
  const sum=rows.reduce((t,r)=>t+(r.select.value?+r.slider.value:0),0)
  for(const r of rows){
   r.slider.disabled=!r.select.value
   r.out.value=r.select.value&&sum?Math.round(100*r.slider.value/sum)+'%':'—'
  }
  $('fadeLabel').hidden=$('mixMode').value!=='sequence'
  $('mixFade').previousElementSibling.value=$('mixFade').value+'%'
  $('mixInfo').textContent=m?m.period_sec.toFixed(2)+' s at 1× · % of '+(m.mode==='blend'?'influence':'time'):'Raise a weight'
  $('playMix').disabled=!m
  return m
 }
 syncMixer=()=>{
  const m=motionById(state.activeCycleId)
  $('mixMode').value=m?.mode||'blend';$('mixFade').value=(m?.fade??.2)*100
  rows.forEach((r,i)=>{
   r.select.value=m?.rows?.[i]?.cycle.id||(!i?m?.id||lib[0].id:'')
   r.slider.value=m?.rows?.[i]?.weight??50
  })
  read()
 }
 $('mixBox').oninput=()=>{
  const m=read()
  if(m){editor?.changeAction({cycle:m.id,speed:state.speed});state.mode='cycle';state.activeCycleId=m.id;highlightActiveButtons();editor?.refresh()}
 }
 $('playMix').onclick=()=>{
  const m=read()
  if(!m)return
  state.phase=0;applyCycle(m)
  if(editor.enabled)editor.playMix(m.period_sec)
 }
 syncMixer()
}

// The same four chains are forelegs and hind legs on a four-footed rig.
// Delay the forelegs for a walk, pair diagonals for a trot and gather for a gallop.
function animalMotion(rig,view,p,id,phase){
 const a=p.angles,side=view==='three_quarter',moving=phase!=null,t=(phase||0)*Math.PI*2
 const power=id==='run_hero'?1:id.startsWith('walk_')?.7:.34
 if(rig.views[view].bones.tail)a.tail=moving?power*(18*Math.sin(t-.7)+6*Math.sin(2*t-1.4)):0
 if(rig.views[view].bones.trunk)a.trunk=moving?power*(23*Math.sin(t-.47)+6*Math.sin(2*t-1.3)):0
 if(rig.kind==='bird'){
  const flap=moving&&(id.startsWith('walk_')||id==='run_hero'||id==='victory_dance')
  if(flap){
   for(const [k,d] of [['l',-1],['r',1]]){
    a['arm_upper_'+k]=d*(60+43*Math.sin(2*t))
    a['arm_fore_'+k]=d*(12+25*Math.sin(2*t-.88))
    a['hand_'+k]=d*16*Math.sin(2*t-1.6)
   }
   p.scales={};p.rearArm=p.foregroundArm=undefined
   p.hopPx+=12*(1-Math.cos(2*t))
  }
 }else if(rig.kind==='quadruped'){
  const run=id==='run_hero',walk=id.startsWith('walk_'),idle=['idle_neutral','turnaround','idle_breathe'].includes(id)
  const stride=run?32:walk?19:idle?0:6,step=run||walk
  const drive=idle?0:Math.max(-1,Math.min(1,((a.arm_upper_r||0)-(a.arm_upper_l||0))/160))
  a.hip=0;a.torso=0;a.head_base=Math.max(-23,Math.min(23,(a.head_base||0)*.65+(moving?Math.sin(t*2-.6)*(step?5:2):0)))
  p.scales={};p.foregroundArm=p.rearArm=undefined;p.hipShiftY=0
  p.hopPx=run?25*Math.max(0,Math.cos(t-.8)):Math.min(p.hopPx,40)
  for(const front of [false,true])for(const [k,d] of [['l',-1],['r',1]]){
   const u=(front?'arm_upper_':'leg_upper_')+k,b=(front?'arm_fore_':'leg_lower_')+k,f=(front?'hand_':'foot_')+k
   const phi=t+(front?(run?2.5:id==='walk_strut'?Math.PI:1.76):0)+(d>0?(run?.85:Math.PI):0)
   const lift=step?Math.max(0,Math.cos(phi)):front?Math.abs(drive)*.52:0
   const flex=(front?-1:1)*lift*(run?46:31)
   a[u]=side?(moving?Math.sin(phi)*stride:0)-.48*flex:d*((front?3:8)+lift*5)
   a[b]=side?flex:-d*lift*8
   a[f]=-a[u]-a[b]
   p.scales[b]=[1,1-lift*(side?.15:.4)]
  }
 }
 return p
}
function evaluateCycleState(rig,view,cycle,phase){
 if(cycle.parts)return mixMotion(rig,view,cycle,phase)
 return animalMotion(rig,view,cycleSample(rig,view,cycle,phase),cycle.id,phase)
}
function cycleSample(rig, view, cycle, phase) {
  if(cycle.parts)return mixMotion(rig,view,cycle,phase)
  if(cycle.samples)return beatMotion(rig,view,cycle,phase)
  const tau = Math.PI * 2 * phase;
  const legPx = rig.proportion_metrics.leg_chain_px;
  const ratio = rig.proportion_metrics.head_to_body_ratio;
  const swingScale = Math.min(1.08, Math.max(0.75, 2.6 / ratio));

  const s = Math.sin(tau);
  const sOpp = Math.sin(tau + Math.PI);
  const grounded = cycle.id.startsWith("walk_") || ["idle_breathe", "talk_vietnamese"].includes(cycle.id);
  const bounce = grounded ? 0 : Math.cos(tau) ** 2 * cycle.bounce_norm * legPx;

  const a = {
    hip: s * 2.5,
    torso: cycle.torso_lean_deg + Math.sin(tau * 2) * 2.2,
    head_base: -cycle.torso_lean_deg * 0.45 + Math.sin(tau * 2 - 0.5) * cycle.head_bob_deg,
  };

  if (view === "three_quarter") {
    const thL = s * cycle.stride_deg * swingScale;
    const thR = sOpp * cycle.stride_deg * swingScale;
    const liftL = Math.max(0, Math.sin(tau + 0.6));
    const liftR = Math.max(0, Math.sin(tau + Math.PI + 0.6));
    const knL = -(0.22 + 0.78 * liftL) * cycle.knee_flex_deg;
    const knR = -(0.22 + 0.78 * liftR) * cycle.knee_flex_deg;

    a.leg_upper_l = thL;
    a.leg_lower_l = knL;
    a.foot_l = -thL * 0.35 - knL * 0.35;

    a.leg_upper_r = thR;
    a.leg_lower_r = knR;
    a.foot_r = -thR * 0.35 - knR * 0.35;

    const base = cycle.arm_base_deg || 0;
    a.arm_upper_l = base + sOpp * cycle.arm_swing_deg * swingScale;
    a.arm_fore_l = cycle.elbow_flex_deg * (0.55 + 0.45 * Math.max(0, sOpp));
    a.arm_upper_r = base + s * cycle.arm_swing_deg * swingScale;
    a.arm_fore_r = cycle.elbow_flex_deg * (0.55 + 0.45 * Math.max(0, s));
  } else {
    const liftL = Math.max(0, s);
    const liftR = Math.max(0, sOpp);
    a.leg_upper_l = -5 - liftL * cycle.stride_deg * 0.35;
    a.leg_lower_l = liftL * cycle.knee_flex_deg * 0.45;
    a.foot_l = -liftL * 10;

    a.leg_upper_r = 5 + liftR * cycle.stride_deg * 0.35;
    a.leg_lower_r = -liftR * cycle.knee_flex_deg * 0.45;
    a.foot_r = liftR * 10;

    const base = Math.abs(cycle.arm_base_deg || 0) > 1 ? cycle.arm_base_deg : 20;
    a.arm_upper_l = -base - sOpp * cycle.arm_swing_deg * 0.55;
    a.arm_fore_l = -cycle.elbow_flex_deg * 0.45;
    a.arm_upper_r = base + s * cycle.arm_swing_deg * 0.55;
    a.arm_fore_r = cycle.elbow_flex_deg * 0.45;
  }

  // A passing leg folds under the body. The supporting foot rolls to flat.
  if (grounded || cycle.id === "run_hero") {
    for (const [side, sign] of [["l", -1], ["r", 1]]) {
      const passing = Math.max(0, -sign * Math.cos(tau));
      const knee = cycle.knee_flex_deg;
      const load = (cycle.crouch_norm || 0) * 280 + cycle.bounce_norm * 145 * s * s;
      const flex = load + knee * passing;
      const front = view === "front";
      const thigh = front ? sign * (5 + flex * .55) :
        -sign * s * cycle.stride_deg * swingScale + flex * .49;
      const calf = front ? -sign * flex : -flex;
      a["leg_upper_" + side] = thigh;
      a["leg_lower_" + side] = calf;
      a["foot_" + side] = -a.hip - thigh - calf + passing * (front ? sign * 9 : -14);
    }
  }
  // Project depth onto the length of each limb. Keep hip and shoulder
  // anchors fixed and let solveFK carry each scaled tip to its child.
  const scales = {};
  let foregroundArm, rearArm;
  if (view === "front" && cycle.front_reach) {
    const {bend,reach,hand,lift} = cycle.front_reach;
    const drive = Math.cos(tau-.50);
    a.torso = -5*drive;
    a.head_base = 3*drive + Math.sin(2*tau)*1.5;
    for (const [side, sign] of [["l",-1],["r",1]]) {
      const z = sign*drive, near = Math.max(0,z), far = Math.max(0,-z);
      const upper = sign*(38 - 23*near - 12*far);
      const fore = -sign*(Math.min(145-Math.abs(upper), (bend+reach)*near) - 7*far);
      a["arm_upper_"+side] = upper;
      a["arm_fore_"+side] = fore-upper;
      a["hand_"+side] = -sign*((12+hand)*near+6*far)-fore;
      scales["arm_upper_"+side] = [1+.065*z,1-.22*near-.27*far];
      scales["arm_fore_"+side] = [1+.12*z,1-.37*near-.28*far];
      const palm = 1+.25*near-.13*far;
      scales["hand_"+side] = [palm,palm];
      if (z < 0) rearArm = "arm_"+side;
      const passing = Math.max(0,-sign*Math.cos(tau));
      const flex = 8+passing*lift;
      a["leg_upper_"+side] = sign*(7+.34*flex);
      a["leg_lower_"+side] = -sign*flex;
      a["foot_"+side] = -a.hip - a["leg_upper_"+side] - a["leg_lower_"+side] + sign*passing*6;
      scales["leg_lower_"+side] = [1,1-passing*lift*.008];
    }
  }
  if (cycle.id === "victory_dance") {
    if (view === "three_quarter") {
      foregroundArm = "arm_l";
      a.arm_upper_l = 82-57*s;
      a.arm_fore_l = 34-6*s;
      a.arm_upper_r = 93+41*s;
      a.arm_fore_r = 22;
    } else {
      foregroundArm = s<0 ? "arm_l" : "arm_r";
      a.arm_upper_l = -86+46*s;
      a.arm_upper_r = 86+46*s;
      a.arm_fore_l = -20+12*s;
      a.arm_fore_r = 20+12*s;
    }
  }
  const gesture = cycle.hand || "hand_open";
  let mouth = cycle.mouth;
  if (cycle.lip_sync_sequence && cycle.lip_sync_sequence.length > 0) {
    const idx = Math.floor(phase * cycle.lip_sync_sequence.length) % cycle.lip_sync_sequence.length;
    mouth = cycle.lip_sync_sequence[idx];
  }
  const eye = cycle.auto_blink && phase > 0.92 ? "eye_closed" :
    (cycle.eye === "eye_open" && rig.default_eye || cycle.eye);

  return {
    angles: a, scales, foregroundArm, rearArm, hand_l:gesture, hand_r:gesture,
    eye,
    brow: cycle.brow,
    mouth,
    hopPx: bounce,
    hipShiftY: (cycle.crouch_norm || 0) * legPx,
  };
}

function poseAngles(rig,view,preset) {
  return {...preset[view], ...preset.overrides?.[rig.ip]?.[view]};
}

function samplePose(rig,view,preset) {
  const angles = poseAngles(rig,view,preset);
  if (rig.proportion_metrics.head_to_body_ratio < 2.25) {
    for (const key of Object.keys(angles)) {
      if (key.includes("fore") || key.includes("lower")) angles[key] *= .92;
    }
  }
  const leg = rig.proportion_metrics.leg_chain_px;
  const {brow,mouth,hand_l,hand_r} = preset;
  const eye = ['idle_neutral','turnaround'].includes(preset.id) && rig.default_eye || preset.eye;
  return animalMotion(rig,view,{angles,eye,brow,mouth,hand_l,hand_r,scales:{},rearArm:undefined,foregroundArm:preset.foreground_arm?.[rig.ip]?.[view],
    hopPx: (preset.hop_norm || 0) * leg, hipShiftY: (preset.crouch_norm || 0) * leg},preset.id,null);
}

function applyPosePreset(preset) {
  if (!state.rig) return;
  editor?.changeAction({pose:preset.id})
  state.mode = "pose";
  state.playing = false;
  state.activePoseId = preset.id;
  editor?.pause()
  ui("btnPlay").textContent = "Play";
  ui("activeModeTag").textContent = "POSE";

  Object.assign(state,samplePose(state.rig,state.view,preset));
  editor?.refresh()
  refreshRightControls();
  highlightActiveButtons();
}

function applyCycle(cycle) {
  editor?.changeAction({cycle:cycle.id,speed:state.speed})
  state.mode = "cycle";
  state.activeCycleId = cycle.id; syncMixer();
  editor?.pause()
  state.playing = !editor?.enabled;
  state.hand_l = state.hand_r = cycle.hand || "hand_open";
  editor?.refresh()
  refreshRightControls();
  ui("btnPlay").textContent = "Pause";
  ui("activeModeTag").textContent = "CYCLE";
  highlightActiveButtons();
}

async function prefetchRigSprites(slug, rig) {
  const jobs = [];
  for (const [vname, vr] of Object.entries(rig.views)) {
    const base = `/puppets/${slug}/${vname}/`;
    const queueAsset = (a) => {
      if (!a) return;
      jobs.push(loadImg(base + a.composite));
      if (a.line) jobs.push(loadImg(base + a.line));
      if (a.limb_ink) jobs.push(loadImg(base + a.limb_ink));
      if (a.limb_blend) jobs.push(loadImg(base + a.limb_blend));
      if (a.fill) jobs.push(loadImg(base + a.fill));
    };
    for (const b of Object.values(vr.bones)) queueAsset(b.sprite);
    for (const sw of Object.values(vr.switches)) {
      for (const va of Object.values(sw.variants)) queueAsset(va);
    }
    for (const g of Object.values(vr.gags || {})) queueAsset(g.sprite);
  }
  await Promise.all(jobs);
}

let selection = 0;
async function selectCharacter(slug) {
  const task = ++selection;
  const res = await fetch(`/puppets/${slug}/rig.json`);
  const rig = await res.json();
  await prefetchRigSprites(slug, rig);
  if (selection !== task) return;
  editor?.pause()
  state.activeSlug = slug;
  state.rig = rig;
  state.draggingBone = null;

  state.propEnabled = {};
  for (const p of rig.props_catalog || []) state.propEnabled[p.key] = !!p.default_on;
  state.gagEnabled = {};
  for (const g of rig.gags_catalog || []) state.gagEnabled[g.key] = !!g.default_on;



  ui("hudCharName").textContent = `${rig.name}`;
  ui("hudCharMeta").textContent =
    `${rig.ip} · ${rig.proportion_metrics.head_to_body_ratio.toFixed(2)} heads`;

  editor?.refresh()
  buildRightPanelForRig();
  renderCharacterList();
  renderMinis();

  if (state.mode === "pose") {
    const p = state.library.poses.find((x) => x.id === state.activePoseId) || state.library.poses[0];
    if (p) applyPosePreset(p);
  }
}

function drawSpriteAt(ctx, img, pivotLocal, worldPivot, worldAngleRad, alpha = 1.0, scale = [1,1]) {
  if (!img) return;
  ctx.save();
  if (alpha < 0.999) ctx.globalAlpha *= alpha;
  ctx.translate(worldPivot[0], worldPivot[1]);
  // Positive worldAngleRad swings +Y toward +X (CCW on screen), which is -rad in Canvas2D CW convention!
  ctx.rotate(-worldAngleRad);
  ctx.scale(...scale);
  if(scale.mesh)production.drawMesh(ctx,img,pivotLocal,scale.mesh)
  else ctx.drawImage(img, -pivotLocal[0], -pivotLocal[1]);
  ctx.restore();
}

// Choose the palm for the direction of reach. Each alternative shares
// the same wrist pivot. The three-quarter near hand faces forward even
// on the relaxed part of a walk, avoiding a flip at the vertical.
function handArt(vr,id,key,angle) {
  const side = id === "hand_l" ? -1 : 1;
  const horizontal = Math.sin(angle);
  const threshold = vr.view === "three_quarter" && side === -1 ? -.66 : .42;
  const swap = vr.orient_hands && -side*horizontal > threshold;
  const sw = vr.switches[swap ? (side<0?"hand_r":"hand_l") : id];
  return sw?.variants[key] || vr.bones[id].sprite;
}

function drawPuppetOnContext(ctx, rig, slug, view, poseState, alpha = 1.0, showXray = false) {
  const vr = rig.views[view];
  if (!vr) return null;
  const base = `/puppets/${slug}/${view}/`;
  const getIm = (fname) => {
    const p = imgCache.get(base + fname);
    return p && p.__resolvedImg ? p.__resolvedImg : null;
  };

  if(poseState.extra&&!poseState.decorated)return production.decorate(ctx,poseState,p=>drawPuppetOnContext(ctx,rig,slug,view,{...p,decorated:true},alpha,showXray))
  const tfs = solveFK(rig, vr, poseState.angles, poseState.hopPx, poseState.hipShiftY, poseState.scales);
  if(poseState.extra){
    production.modify(tfs,poseState,rig,vr)
    for(const [id,spec] of Object.entries(poseState.extra.mesh||{})){
      const mesh=spec.keys?{bend:production.value(spec.keys.bend,poseState.time,0,poseState.extra.ease,poseState.extra.handles),bulge:production.value(spec.keys.bulge,poseState.time,0,poseState.extra.ease,poseState.extra.handles)}:spec
      if(tfs[id])tfs[id].scale=Object.assign([...tfs[id].scale],{mesh:{...mesh,length:vr.bones[id].length}})
    }
  }

  // Soft ground shadow
  if (alpha > 0.5) {
    const shScale = Math.max(0.5, Math.min(1.0, 1.0 - poseState.hopPx / 350));
    ctx.save();
    ctx.fillStyle = "rgba(0, 0, 0, 0.26)";
    ctx.beginPath();
    ctx.ellipse(rig.canvas.width * 0.5, rig.canvas.ground_y + 4, 145 * shScale, 19 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const items = [];
  const order = [...vr.draw_order];
  const armLayer=id=>{
    const b=vr.bones[id]
    return b?.is_prop?vr.bones[b.parent]?.weld_group:b?.weld_group
  }
  if (poseState.rearArm) {
    const rear = id => armLayer(id) === poseState.rearArm;
    const group = order.filter(rear);
    for (const token of group) order.splice(order.indexOf(token),1);
    const body = order.findIndex(id => id==="hip" || id==="torso");
    order.splice(body,0,...group);
  }
  if (poseState.foregroundArm) {
    const inFront = id => Number(armLayer(id) === poseState.foregroundArm);
    order.sort((a,b) => inFront(a) - inFront(b));
  }
  // A split contour paints the outer shoulder and torso silhouette together.
  // Defer the fill and the elbow-side contour to their normal depth.
  // Hold these props over the sleeve, keeping the closed fingers above the handle.
  // The welded arm below remains continuous at the wrist.
  const carried=order.filter(key=>vr.bones[key]?.upright&&state.propEnabled[key])
  for(const key of carried){
    const b=vr.bones[key],group=armLayer(key)
    if(!group)continue
    order.splice(order.indexOf(key),1)
    const end=order.findLastIndex(id=>vr.bones[id]?.weld_group===group)
    order.splice(end+1,0,key)
  }
  const inked = new Set();
  for (const token of order) {
    if (token.startsWith("ink:")) {
      if (!state.weldedMode) continue;
      const id = token.slice(4), asset = vr.bones[id]?.sprite;
      if (asset?.line && tfs[id]) {
        items.push({asset:{composite:asset.line,pivot_local:asset.pivot_local},tf:tfs[id]});
        inked.add(id);
      }
    } else if (token.startsWith("base:")) {
      const id = token.slice(5), asset = vr.bones[id]?.sprite;
      if (inked.has(id) && asset?.fill) {
        items.push({asset:{composite:asset.fill,pivot_local:asset.pivot_local},tf:tfs[id]});
      }
    } else if (token.startsWith("switch:")) {
      const sname = token.slice(7);
      const sw = vr.switches[sname];
      if (!sw) continue;
      const key = sname === "eye" ? poseState.eye : sname === "brow" ? poseState.brow : poseState.mouth;
      const asset = sw.variants[key] || sw.variants[sw.default];
      const tf = tfs[sw.attach_bone];
      if (asset && tf)items.push({weldGroup:poseState.act?null:sw.weld_group||null,asset,face:sname,tf:poseState.act?production.faceTransform(tf,sname,poseState):tf})
    } else if (token.startsWith("gag:")) {
      const gname = token.slice(4);
      if (!state.gagEnabled[gname]) continue;
      const g = (vr.gags || {})[gname];
      if (!g) continue;
      const tf =
        g.attach === "head_base" && tfs.head_base
          ? tfs.head_base
          : { worldPivot: g.pivot_canvas, worldAngleRad: 0 };
      items.push({ weldGroup: null, asset: g.sprite, tf });
    } else {
      const b = vr.bones[token];
      if (!b) continue;
      if (b.is_prop && !state.propEnabled[token]) continue;
      let asset = b.sprite;
      if (token === "hand_l" || token === "hand_r") {
        asset = handArt(vr,token,poseState[token],tfs[token].worldAngleRad);
      }
      if (inked.has(token)) asset = {...asset, line:asset.limb_ink, fill:asset.limb_blend || asset.fill, composite:asset.fill};
      const tf = tfs[token];
      if (asset && tf) items.push({ weldGroup: b.weld_group || null, asset, tf });
      if(b.upright&&b.is_prop){
        const palm=tfs[b.parent]
        const grip=handArt(vr,b.parent,'hand_grip',palm.worldAngleRad)
        items.push({asset:{composite:grip.composite,pivot_local:grip.pivot_local},tf:palm})
      }
    }
  }

  let idx = 0;
  while (idx < items.length) {
    if (state.weldedMode && items[idx].weldGroup) {
      const wg = items[idx].weldGroup;
      let end = idx + 1;
      while (end < items.length && items[end].weldGroup === wg) end++;
      for (let k = idx; k < end; k++) {
        const it = items[k];
        const fn = it.asset.line || it.asset.composite;
        drawSpriteAt(ctx, getIm(fn), it.asset.pivot_local, it.tf.worldPivot, it.tf.worldAngleRad, alpha, it.tf.scale);
      }
      for (let k = idx; k < end; k++) {
        const it = items[k];
        const fn = it.asset.fill || it.asset.composite;
        drawSpriteAt(ctx, getIm(fn), it.asset.pivot_local, it.tf.worldPivot, it.tf.worldAngleRad, alpha, it.tf.scale);
      }
      idx = end;
    } else {
      const it = items[idx];
      if(it.face&&poseState.act&&production.drawFace(ctx,it.tf,poseState,it.face,it.asset)){idx++;continue}
      if (state.weldedMode && it.asset.line && it.asset.fill) {
        drawSpriteAt(ctx, getIm(it.asset.line), it.asset.pivot_local, it.tf.worldPivot, it.tf.worldAngleRad, alpha, it.tf.scale);
        drawSpriteAt(ctx, getIm(it.asset.fill), it.asset.pivot_local, it.tf.worldPivot, it.tf.worldAngleRad, alpha, it.tf.scale);
      } else {
        drawSpriteAt(ctx, getIm(it.asset.composite), it.asset.pivot_local, it.tf.worldPivot, it.tf.worldAngleRad, alpha, it.tf.scale);
      }
      idx++;
    }
  }

  if (showXray) {
    ctx.save();
    for (const [bid, b] of Object.entries(vr.bones)) {
      if (b.is_prop) continue;
      const tf = tfs[bid];
      if (!tf) continue;
      if (b.socket_radius > 1) {
        ctx.strokeStyle = "rgba(32, 245, 195, 0.9)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(tf.worldPivot[0], tf.worldPivot[1], b.socket_radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      const dx = b.tip_canvas[0] - b.pivot_canvas[0];
      const dy = b.tip_canvas[1] - b.pivot_canvas[1];
      const tipOff = rotVec(dx*tf.scale[0], dy*tf.scale[1], tf.worldAngleRad);
      ctx.strokeStyle = "rgba(255, 210, 70, 0.85)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(tf.worldPivot[0], tf.worldPivot[1]);
      ctx.lineTo(tf.worldPivot[0] + tipOff[0], tf.worldPivot[1] + tipOff[1]);
      ctx.stroke();

      ctx.fillStyle = state.draggingBone === bid ? "#fbbf24" : "#ff4664";
      ctx.beginPath();
      ctx.arc(tf.worldPivot[0], tf.worldPivot[1], 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  return tfs;
}

function drawBackdrop(ctx, w, h, scale, ox, oy, groundY) {
  if (plate && state.backdrop.startsWith('/backdrops/')) {
    const k=Math.max(w/plate.width,h/plate.height)
    ctx.drawImage(plate,(w-plate.width*k)/2,(h-plate.height*k)/2,plate.width*k,plate.height*k)
  } else if (state.backdrop === "studio") {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#1d2332");
    g.addColorStop(1, "#141824");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = "rgba(255,255,255,0.045)";
    ctx.lineWidth = 1;
    const step = 48;
    for (let x = 0; x < w; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
    const gy = oy + groundY * scale;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
  } else if (state.backdrop === "paper") {
    ctx.fillStyle = "#f4efe2";
    ctx.fillRect(0, 0, w, h);
    const gy = oy + groundY * scale;
    ctx.strokeStyle = "#c8bea8";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
  } else if (state.backdrop === "village") {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, "#68c7f5");
    sky.addColorStop(1, "#ccf2ff");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    const gy = oy + groundY * scale;
    ctx.fillStyle = "#5bbd68";
    ctx.fillRect(0, gy - 45, w, h - gy + 45);
    ctx.fillStyle = "#d9c293";
    ctx.fillRect(0, gy - 14, w, 56);
  } else {
    const sz = 20;
    for (let y = 0; y < h; y += sz) {
      for (let x = 0; x < w; x += sz) {
        ctx.fillStyle = ((x / sz + y / sz) & 1) ? "#2b303d" : "#20242e";
        ctx.fillRect(x, y, sz, sz);
      }
    }
  }
}

let lastTfs = null;
let lastStageTransform = { scale: 1, ox: 0, oy: 0 };

function currentPoseSnapshot(phaseVal) {
  if(editor?.enabled)return editor.sample()
  let snap;
  if (state.mode === "cycle") {
    const cyc = motionById(state.activeCycleId) || state.library.cycles[0];
    const steps = Math.max(1, Math.round(cyc.period_sec * 12));
    const pQuant = state.twosMode ? Math.floor(phaseVal * steps) / steps : phaseVal;
    const ev = evaluateCycleState(state.rig, state.view, cyc, pQuant % 1);
    snap = {
      ...ev,
      ...(cyc.parts?{}:{hand_l:state.hand_l,hand_r:state.hand_r}),

    };
  } else {
    snap = {
      foregroundArm: state.foregroundArm, rearArm:state.rearArm, scales:state.scales,
      angles: state.angles,
      eye: state.eye,
      brow: state.brow,
      mouth: state.mouth,
      hand_l: state.hand_l,
      hand_r: state.hand_r,
      hopPx: state.hopPx,
      hipShiftY: state.hipShiftY,
    };
  }
  if (state.speakingVisemes && state.speakingVisemes.length > 0) {
    const idx = Math.min(state.speakingVisemes.length - 1, Math.floor(state.speakingTimer / 0.11));
    snap.mouth = state.speakingVisemes[idx];
  }
  return snap;
}

// A detached stage may be visible while the main tab is covered.
let prevTime = performance.now(),tickId,tickHost
function nextTick(){
 const host=[document,...panels].find(d=>!d.hidden&&d.defaultView&&!d.defaultView.closed)?.defaultView||window
 if(tickHost)tickHost.cancelAnimationFrame(tickId)
 tickHost=host;tickId=host.requestAnimationFrame(()=>tick(performance.now()))
}
function tick(now) {
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;

  if (state.rig) {


    editor?.tick(now)
    if (state.mode === "cycle" && state.playing) {
      const cyc = motionById(state.activeCycleId) || state.library.cycles[0];
      const period = Math.max(0.2, cyc.period_sec || 1.0);
      state.phase = (state.phase + (dt * state.speed) / period) % 1.0;
      const ps = ui("phaseSlider");
      ps.value = (state.phase * 100).toFixed(1);
      syncSliderFill(ps);
      ui("phaseReadout").textContent = `${Math.round(state.phase * 100)}%`;
    }

    if (state.speakingVisemes) {
      state.speakingTimer += dt;
      if (state.speakingTimer >= state.speakingVisemes.length * 0.11) {
        state.speakingVisemes = null;
      }
    }

    const canvas = ui("stageCanvas");
    const wrap = ui("canvasWrap");
    const dpr = canvas.ownerDocument.defaultView.devicePixelRatio || 1;
    const cw = Math.max(1, wrap.clientWidth);
    const ch = Math.max(1, wrap.clientHeight);
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if(editor?.sceneOn()){editor.paint(ctx,cw,ch);nextTick();return}
    const scale = Math.min(cw / 1020, ch / 1090) * 0.96;
    const ox = (cw - state.rig.canvas.width * scale) * 0.5;
    const oy = (ch - state.rig.canvas.height * scale) * 0.5;
    lastStageTransform = { scale, ox, oy, cw };

    drawBackdrop(ctx, cw, ch, scale, ox, oy, state.rig.canvas.ground_y);

    ctx.save();
    if (state.facingFlip) {
      ctx.translate(cw, 0);
      ctx.scale(-1, 1);
    }
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    if (!editor?.enabled && state.onionMode && state.mode === "cycle") {
      const prevPhase = (state.phase + 0.84) % 1.0;
      const onionSnap = currentPoseSnapshot(prevPhase);
      drawPuppetOnContext(ctx, state.rig, state.activeSlug, state.view, onionSnap, 0.24, false);
    }

    const mainSnap = currentPoseSnapshot(state.phase);
    if (state.mode === "cycle") {
      Object.assign(state, mainSnap);
      syncBoneSliderDisplays();
    }
    lastTfs = drawSingle(ctx,mainSnap,state.phase,state.xrayMode);
    ctx.restore();
  }

  nextTick();
}

// Convert Vietnamese/English text into a crisp 9-viseme sequence!
function textToVietnameseVisemes(txt) {
  const norm = txt.toLowerCase();
  const out = ["mouth_rest"];
  for (const word of norm.split(/\s+/).filter(Boolean)) {
    if (word.includes("ph") || word.includes("v") || word.includes("f")) out.push("mouth_fv");
    if (/[uưúùủũụứừửữự]/.test(word)) out.push("mouth_u");
    else if (/[oôơóòỏõọốồổỗộớờởỡợ]/.test(word)) out.push("mouth_o");
    else if (/[eêiíìỉĩịéèẻẽẹếềểễệy]/.test(word)) out.push("mouth_ei");
    else out.push("mouth_a");
    if (/[mpb]$/.test(word)) out.push("mouth_rest");
    else out.push("mouth_smile");
  }
  out.push("mouth_rest");
  return out;
}

// UI Builders
function renderCharacterList() {
  const filter = ui("ipFilter").value;
  const host = ui("charList");
  const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d')
  const terms=fold(ui('castSearch').value.trim()).split(/\s+/)
  host.innerHTML = "";
  const cast=ui('castGroup')?.value==='support'?[...state.catalog].sort((a,b)=>a.id.localeCompare(b.id)):state.catalog
  for (const ch of cast) {
    if (filter === "Custom" ? !ch.slug.startsWith("custom_") : filter !== "ALL" && ch.ip !== filter) continue;
    const group=ui('castGroup')?.value
    const creature=/^\d+_(ngua_|voi_|ga_|chim_la|dieu_tinh|cu_rua)/.test(ch.slug)
    if(group==='support'&&!ch.slug.startsWith('mla_s')||group==='animals'&&!creature||group==='people'&&creature)continue
    if(!terms.every(term=>fold(ch.name+' '+ch.slug+' '+ch.ip+' '+ch.subtitle).includes(term)))continue
    const btn = document.createElement("button");
    btn.type = "button";btn.dataset.slug=ch.slug;btn.title=ch.name+" · "+ch.subtitle;
    btn.className = `char-card ${ch.slug === state.activeSlug && !editor?.assistant.empty ? "active" : ""}`;
    btn.innerHTML = `
      <img class="char-thumb" src="/puppets/${ch.slug}/thumb.png" alt="${ch.name}">
      <div class="char-info">
        <span class="char-name">${ch.name}</span>
        <span class="char-ip">${ch.ip}</span>
      </div>
      <span class="ratio-tag">${ch.head_to_body_ratio.toFixed(1)}H</span>
    `;
    btn.addEventListener("click", e => editor?editor.pick(ch.slug,e.ctrlKey||e.metaKey):selectCharacter(ch.slug));
    host.appendChild(btn);
  }
  if(!host.children.length){
   const clear=document.createElement('button')
   clear.className='mini-btn';clear.style.gridColumn='1 / -1'
   clear.textContent='No match · Clear search'
   clear.onclick=()=>{ui('castSearch').value='';renderCharacterList()}
   host.append(clear)
  }
}

function renderPoseAndCycleLists() {
  const cycHost = ui("cycleList");
  cycHost.innerHTML = "";
  for (const cyc of state.library.cycles) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "preset-btn";
    b.dataset.cycleId = cyc.id;
    b.textContent = cyc.name;
    b.addEventListener("click", () => applyCycle(cyc));
    cycHost.appendChild(b);
  }

  const catSel = ui("poseCatFilter");
  const cats = [...new Set(state.library.poses.map((p) => p.category))];
  catSel.innerHTML = `<option value="ALL">All Categories (${state.library.poses.length})</option>` +
    cats.map((c) => `<option value="${c}">${c}</option>`).join("");

  const drawPoses = () => {
    const chosenCat = catSel.value;
    const poseHost = ui("poseList");
    poseHost.innerHTML = "";
    for (const p of state.library.poses) {
      if (chosenCat !== "ALL" && p.category !== chosenCat) continue;
      const b = document.createElement("button");
      b.type = "button";
      b.className = "preset-btn";
      b.dataset.poseId = p.id;
      b.textContent = p.name;
      b.addEventListener("click", () => applyPosePreset(p));
      poseHost.appendChild(b);
    }
    highlightActiveButtons();
    renderMinis();
  };
  catSel.addEventListener("change", drawPoses);
  drawPoses();
}

// Render the same rig, view and layer ordering used on the stage.
let miniObserver
function renderMinis() {
  miniObserver?.disconnect()
  const miniHost=uiOne('.motion-pane').ownerDocument.defaultView
  miniObserver=new miniHost.IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){
      paintMini(e.target)
      miniObserver.unobserve(e.target)
    }
  },{root:uiOne('.motion-pane'),rootMargin:'150px'})
  const score=a=>Math.abs(a[3])+Math.abs(a[6])+Math.abs(a[2])*2+200*a[11]
  const rig = state.rig;
  if (!rig) return;
  for (const btn of uiAll("[data-pose-id], [data-cycle-id]")) {
    let mini = btn.querySelector("canvas");
    if (!mini) {
      mini = document.createElement("canvas");
      mini.width = mini.height = 180;
      mini.setAttribute("aria-hidden", "true");
      btn.prepend(mini);
    }
    miniObserver.observe(btn)
  }
  function paintMini(btn){
    const mini=btn.querySelector('canvas')
    const ctx = mini.getContext("2d");
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,180,180);
    const p = state.library.poses.find(p => p.id === btn.dataset.poseId);
    const cyc = state.library.cycles.find(c => c.id === btn.dataset.cycleId);
    const sample = p ? samplePose(rig,state.view,p) :
      evaluateCycleState(rig,state.view,cyc,cyc.samples?cyc.samples.reduce((best,a,i)=>score(a)>score(cyc.samples[best])?i:best,0)/cyc.samples.length:.71);
    const scale = Math.min(.164, 150 / rig.proportion_metrics.total_height_px);
    ctx.translate(90,165);
    ctx.scale(scale,scale);
    ctx.translate(-rig.canvas.width/2,-rig.canvas.ground_y);
    drawPuppetOnContext(ctx,rig,rig.slug,state.view,sample);
  }
}

function highlightActiveButtons() {
  const dash=ui('dashIn')
  if(dash)dash.hidden=state.mode!=='cycle'||state.activeCycleId!=='act_dash_and_brake'
  for (const b of uiAll("[data-cycle-id]")) {
    b.classList.toggle("active", state.mode === "cycle" && b.dataset.cycleId === state.activeCycleId);
  }
  for (const b of uiAll("[data-pose-id]")) {
    b.classList.toggle("active", state.mode === "pose" && b.dataset.poseId === state.activePoseId);
  }
}

function buildRightPanelForRig() {
  ui('handLSelect').closest('section').hidden=['quadruped','bird'].includes(state.rig.kind)
  const vr = state.rig.views[state.view];
  if (!vr) return;

  const makeChips = (hostId, variants, activeKey, onPick) => {
    const host = ui(hostId);
    host.innerHTML = "";
    for (const k of Object.keys(variants)) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `chip-btn ${k === activeKey ? "active" : ""}`;
      b.textContent = k.replace(/^(eye_|brow_|mouth_)/, "").toUpperCase();
      b.addEventListener("click", () => {
        if(editor?.enabled)return editor.record(k.split("_")[0],k)
        if (state.mode === "cycle") {
          state.mode = "manual";
          state.playing = false;
          ui("btnPlay").textContent = "Play";
          ui("activeModeTag").textContent = "MANUAL";
          highlightActiveButtons();
        }
        onPick(k);
        refreshRightControls();
      });
      host.appendChild(b);
    }
  };

  makeChips("mouthSwitches", vr.switches.mouth.variants, state.mouth, (k) => { state.mouth = k; });
  makeChips("eyeSwitches", vr.switches.eye.variants, state.eye, (k) => { state.eye = k; });
  makeChips("browSwitches", vr.switches.brow.variants, state.brow, (k) => { state.brow = k; });

  const fillHandSelect = (selId, val, onChg) => {
    const sel = ui(selId);
    sel.innerHTML = ["hand_open", "hand_fist", "hand_grip", "hand_point"]
      .map((h) => `<option value="${h}" ${h === val ? "selected" : ""}>${h.replace("hand_", "").toUpperCase()}</option>`)
      .join("");
    sel.onchange = () => editor?.enabled?editor.record(selId==="handLSelect"?"gesture_l":"gesture_r",sel.value):onChg(sel.value);
  };
  fillHandSelect("handLSelect", state.hand_l, (v) => { state.hand_l = v; });
  fillHandSelect("handRSelect", state.hand_r, (v) => { state.hand_r = v; });

  // Props & Gags toggles
  const togHost = ui("propToggles");
  togHost.innerHTML = "";
  for (const p of state.rig.props_catalog || []) {
    const lbl = document.createElement("label");
    lbl.className = "toggle-item";
    lbl.innerHTML = `<input type="checkbox" ${state.propEnabled[p.key] ? "checked" : ""}> <span>Prop: ${p.label}</span>`;
    lbl.querySelector("input").addEventListener("change", (e) => {
      state.propEnabled[p.key] = e.target.checked;
      renderMinis();
    });
    togHost.appendChild(lbl);
  }
  for (const g of state.rig.gags_catalog || []) {
    const lbl = document.createElement("label");
    lbl.className = "toggle-item";
    lbl.innerHTML = `<input type="checkbox" ${state.gagEnabled[g.key] ? "checked" : ""}> <span>Gag/FX: ${g.label}</span>`;
    lbl.querySelector("input").addEventListener("change", (e) => {
      state.gagEnabled[g.key] = e.target.checked;
      renderMinis();
    });
    togHost.appendChild(lbl);
  }

  // Bone FK Sliders
  const sHost = ui("boneSliders");
  sHost.innerHTML = "";
  for (const [bid, original] of EDITABLE_BONES) {
    const label=state.rig.kind==='quadruped'?original.replace('Shoulder','Front hip').replace('Elbow','Front knee').replace('Wrist','Front hoof').replace('Hip','Rear hip').replace('Knee','Rear knee').replace('Ankle','Rear hoof'):state.rig.kind==='bird'?original.replace('Shoulder','Wing').replace('Wrist','Wingtip'):original
    const option=uiOne('#channel option[value="'+bid+'"]')
    if(option){
      option.textContent=label
      option.disabled=option.hidden=!vr.bones[bid]
      if(option.hidden&&ui('channel').value===bid)ui('channel').value='head_base'
    }
    const b = vr.bones[bid];
    if (!b) continue;
    const lim = b.angle_limits_deg || [-150, 150];
    const cur = Math.round(state.angles[bid] || 0);
    const row = document.createElement("div");
    row.className = "bone-row";
    row.innerHTML = `
      <label for="sl_${bid}">${label}</label>
      <input type="range" id="sl_${bid}" data-bone="${bid}" min="${lim[0]}" max="${lim[1]}" step="1" value="${cur}">
      <span class="bone-val" id="val_${bid}">${cur}°</span>
    `;
    const inp = row.querySelector("input");
    syncSliderFill(inp);
    inp.addEventListener("input", () => {
      if(editor?.enabled)return editor.record(bid,+inp.value)
      state.mode = "manual";
      state.playing = false;
      ui("btnPlay").textContent = "Play";
      ui("activeModeTag").textContent = "MANUAL";
      highlightActiveButtons();
      const v = parseFloat(inp.value);
      state.angles[bid] = v;
      ui(`val_${bid}`).textContent = `${Math.round(v)}°`;
      syncSliderFill(inp);
    });
    sHost.appendChild(row);
  }
}

function refreshRightControls() {
  buildRightPanelForRig();
}

function syncBoneSliderDisplays() {
  for (const [bid] of EDITABLE_BONES) {
    const inp = ui(`sl_${bid}`);
    const val = ui(`val_${bid}`);
    if (inp && val) {
      const v = Math.round(state.angles[bid] || 0);
      inp.value = v;
      val.textContent = `${v}°`;
      syncSliderFill(inp);
    }
  }
}

// Interactive Direct-on-Canvas Joint Dragging!
function setupCanvasDragging() {
  const canvas = ui("stageCanvas");

  const toRigCoords = (e) => {
    if(editor?.sceneOn())return editor.local(e)
    const r = canvas.getBoundingClientRect();
    let sx = e.clientX - r.left;
    const sy = e.clientY - r.top;
    if (state.facingFlip) sx = lastStageTransform.cw - sx;
    return [
      (sx - lastStageTransform.ox) / lastStageTransform.scale,
      (sy - lastStageTransform.oy) / lastStageTransform.scale,
    ];
  };

  canvas.addEventListener("pointerdown", (e) => {
    if (!state.rig || !lastTfs) return;
    const [rx, ry] = toRigCoords(e);
    const vr = state.rig.views[state.view];
    let bestId = null;
    let bestDist = 75;
    for (const [bid] of EDITABLE_BONES) {
      const b = vr.bones[bid];
      const tf = lastTfs[bid];
      if (!b || !tf) continue;
      const dx = b.tip_canvas[0] - b.pivot_canvas[0];
      const dy = b.tip_canvas[1] - b.pivot_canvas[1];
      const tipOff = rotVec(dx*tf.scale[0], dy*tf.scale[1], tf.worldAngleRad);
      const mx = tf.worldPivot[0] + tipOff[0] * 0.55;
      const my = tf.worldPivot[1] + tipOff[1] * 0.55;
      const d = Math.hypot(rx - mx, ry - my);
      if (d < bestDist) {
        bestDist = d;
        bestId = bid;
      }
    }
    if (bestId) {
      state.draggingBone = bestId;
      if(editor?.enabled){editor.pause();canvas.setPointerCapture(e.pointerId);return}
      state.mode = "manual";
      state.playing = false;
      ui("btnPlay").textContent = "Play";
      ui("activeModeTag").textContent = "MANUAL FK";
      highlightActiveButtons();
      canvas.setPointerCapture(e.pointerId);
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!state.draggingBone || !lastTfs || !state.rig) return;
    const [rx, ry] = toRigCoords(e);
    const vr = state.rig.views[state.view];
    const bid = state.draggingBone;
    const b = vr.bones[bid];
    const tf = lastTfs[bid];
    if (!b || !tf) return;
    const vx = rx - tf.worldPivot[0];
    const vy = ry - tf.worldPivot[1];
    // Rest vector of bone
    const rdx = b.tip_canvas[0] - b.pivot_canvas[0];
    const rdy = b.tip_canvas[1] - b.pivot_canvas[1];
    const restAng = Math.atan2(rdx, rdy);
    const targetWorldAng = Math.atan2(vx, vy) - restAng;
    const parentWorldAng = b.parent && lastTfs[b.parent] ? lastTfs[b.parent].worldAngleRad : 0;
    let localDeg = ((targetWorldAng - parentWorldAng) * 180) / Math.PI;
    while (localDeg > 180) localDeg -= 360;
    while (localDeg < -180) localDeg += 360;
    if (b.angle_limits_deg) {
      localDeg = Math.max(b.angle_limits_deg[0], Math.min(b.angle_limits_deg[1], localDeg));
    }
    if(editor?.enabled)return editor.record(bid,localDeg)
    state.angles[bid] = localDeg;
    syncBoneSliderDisplays();
  });

  const endDrag = () => { state.draggingBone = null; };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
}

// Export Current Pose PNG & 8-Frame Walk Strip PNG
function exportPosePng() {
  if (!state.rig) return;
  const off = document.createElement("canvas");
  off.width = state.rig.canvas.width;
  off.height = state.rig.canvas.height;
  const octx = off.getContext("2d");
  if (editor?.sceneOn()?editor.facing():state.facingFlip) octx.setTransform(-1,0,0,1,off.width,0);
  drawSingle(octx,currentPoseSnapshot(state.phase),state.phase,false,false);
  const a = document.createElement("a");
  a.download = `${state.activeSlug}__${state.view}__pose.png`;
  a.href = off.toDataURL("image/png");
  a.click();
}

function exportWalkSpritesheet() {
  if (!state.rig) return;
  const frames = 8;
  const fw = 420;
  const fh = 440;
  const off = document.createElement("canvas");
  off.width = fw * frames;
  off.height = fh;
  const octx = off.getContext("2d");
  const cyc = motionById(state.activeCycleId) || state.library.cycles[0];
  for (let i = 0; i < frames; i++) {
    const ev = evaluateCycleState(state.rig, state.view, cyc, i / frames);
    const snap = {
      ...ev,
      ...(cyc.parts?{}:{hand_l:state.hand_l,hand_r:state.hand_r}),

    };
    octx.save();
    octx.translate(i * fw, 0);
    octx.beginPath();
    octx.rect(0,0,fw,fh);
    octx.clip();
    if (state.facingFlip) { octx.translate(fw,0); octx.scale(-1,1); }
    const sc = Math.min(fw / state.rig.canvas.width,fh / state.rig.canvas.height);
    octx.translate((fw-sc*state.rig.canvas.width)/2,(fh-sc*state.rig.canvas.height)/2);
    octx.scale(sc, sc);
    drawSingle(octx,snap,i/frames,false,false,true);
    octx.restore();
  }
  const a = document.createElement("a");
  a.download = `${state.activeSlug}__${state.view}__${cyc.id}_8frames.png`;
  a.href = off.toDataURL("image/png");
  a.click();
}

async function openRustQaDialog() {
  const dlg = ui("qaDialog");
  const body = ui("qaDialogBody");
  body.textContent = "Querying Rust Concentric Socket Validator (/api/validate)...";
  dlg.showModal();
  try {
    const res = await fetch("/api/validate");
    const data = await res.json();
    let html = `<p><strong>Status</strong> <span class="${data.all_passed ? "qa-pass" : "qa-fail"}">${
      data.all_passed ? "100% ALL PASSED" : "ISSUES FOUND"
    }</span> — ${data.total_characters} Characters · ${data.total_views} Views · ${
      data.total_joints_checked
    } joint checks</p>`;
    html += `<table class="qa-table"><thead><tr><th>Character</th><th>IP</th><th>Head Ratio</th><th>View</th><th>Bones</th><th>Switches</th><th>Max Pivot Drift</th><th>Max Socket ΔR</th><th>Min overlap</th><th>Status</th></tr></thead><tbody>`;
    for (const r of data.reports) {
      for (const v of r.views) {
        html += `<tr>
          <td><strong>${r.name}</strong></td>
          <td>${r.ip}</td>
          <td>${r.head_to_body_ratio.toFixed(2)}H</td>
          <td><code>${v.view}</code></td>
          <td>${v.bone_count}</td>
          <td>${v.switch_variant_count}</td>
          <td><code>${v.max_pivot_drift_px.toFixed(3)} px</code></td>
          <td><code>${v.max_radius_mismatch_px.toFixed(3)} px</code></td>
          <td>${v.joint_checks[0]?.overlap_px === undefined ? "Legacy" : Math.min(...v.joint_checks.map(j => j.overlap_px)) + " px²"}</td>
          <td class="${v.passed ? "qa-pass" : "qa-fail"}">${v.passed ? "PASS" : "FAIL " + v.joint_checks.filter(j=>!j.passed).map(j=>j.joint_name).join(", ")}</td>
        </tr>`;
      }
    }
    html += `</tbody></table>`;
    body.innerHTML = html;
  } catch (err) {
    body.textContent = `Validator error: ${err}`;
  }
}

function setupDialogFallbacks() {
  if (!("closedBy" in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of uiAll('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener("pointerdown", (e) => { pressedOutside = outside(e, dialog); });
      dialog.addEventListener("pointerup", (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
    }
  }
}

let setLibrary,plate = null
function setupLibrary(){
  const grip=uiOne('#libraryGrip')
  let preferred=Number(localStorage.getItem('studio.libraryWidth'))||505
  function size(width){
    const max=Math.max(300,innerWidth-(uiOne('.studio-shell').classList.contains('out-layers')?0:Math.min(310,innerWidth*.22))-350)
    const value=Math.round(Math.min(max,Math.max(300,width)))
    document.documentElement.style.setProperty('--library',value+'px')
    grip.setAttribute('aria-valuenow',value)
    grip.setAttribute('aria-valuemax',Math.round(max))
    return value
  }
  function change(width){
    preferred=size(width)
    localStorage.setItem('studio.libraryWidth',preferred)
  }
  grip.onpointerdown=e=>grip.setPointerCapture(e.pointerId)
  grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId))change(e.clientX+5)}
  grip.ondblclick=()=>change(505)
  grip.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
      e.preventDefault()
      change(e.key==='Home'?300:e.key==='End'?innerWidth:Number(grip.getAttribute('aria-valuenow'))+(e.key==='ArrowLeft'?-36:36))
    }
  }
  addEventListener('resize',()=>size(preferred))
  document.addEventListener('panellayout',()=>size(preferred))
  size(preferred)
}

async function setupSets(){
  const $=id=>ui(id)
  const dialog=$('sets'), grid=$('setGrid'), group=$('setGroup'), search=$('setSearch'), select=$('bgSelect')
  const status=$('setStatus')
  let entries=[]
  function draw(){
    grid.replaceChildren()
    const query=search.value.toLowerCase().trim()
    for(const s of entries){
      if($("setIP").value && $("setIP").value!==s.ip || group.value && group.value!==s.group ||
         !(s.name+' '+s.group).toLowerCase().includes(query))continue
      const btn=document.createElement('button'),img=new Image()
      img.loading='lazy'
      img.src=s.file+'.thumb.jpg'
      img.alt=''
      btn.append(img,s.name)
      btn.title=s.group
      btn.classList.toggle('selected',s.file===state.backdrop)
      btn.dataset.file=s.file
      btn.onclick=async()=>{try{await apply(s.file);dialog.close()}catch{status.textContent='Could not load '+s.name}}
      grid.append(btn)
    }
    grid.scrollTop=0
    status.textContent=grid.childElementCount+' matches'
  }
  let request=0
  async function apply(file){
    const s=entries.find(v=>v.file===file)
    if(!s)throw Error('Backdrop not found')
    const token=++request,next=new Image()
    next.src=file
    await next.decode()
    if(token!==request)return
    plate=next;state.backdrop=file
    $('currentSet')?.remove()
    const opt=new Option(s.name,file,true,true)
    opt.id='currentSet';select.add(opt);select.value=file;select.title=s.name
  }
  setLibrary={apply,entries:()=>entries,step:delta=>{
    const shown=[...grid.children].map(el=>el.dataset.file)
    const files=shown.length?shown:entries.map(s=>s.file)
    const i=files.indexOf(state.backdrop)
    if(files.length)apply(files[i<0?(delta===1?0:files.length-1):(i+delta+files.length)%files.length])
  }}

  function groups(){
    group.replaceChildren(new Option('All categories',''))
    for(const name of new Set(entries.filter(s=>!$("setIP").value||s.ip===$("setIP").value).map(s=>s.group)))group.add(new Option(name,name))
    draw()
  }

  $('setIP').onchange=groups
  group.onchange=search.oninput=draw
  dialog.onclose=()=>request++
  $('browseSets').onclick=()=>{

    $('setIP').value=['MyLittleAsians','VanTich'].includes(state.rig.ip)?state.rig.ip:''
    search.value=''
    groups()
    dialog.showModal()
    search.focus()
  }
  select.onchange=()=>{
    state.backdrop=select.value
    select.title=select.selectedOptions[0].text
  }
  $('saveScene').onclick=()=>{
    const a=document.createElement('a')
    a.download=state.activeSlug+'__scene.png'
    if(editor?.sceneOn()){
      const c=document.createElement('canvas');c.width=1280;c.height=720;editor.paint(c.getContext('2d'),1280,720,false);a.href=c.toDataURL()
    }else a.href=$('stageCanvas').toDataURL()
    a.click()
  }
  try{
    entries=await (await fetch('/backdrops/index.json')).json()
    $('browseSets').disabled=false
  }catch{ $('browseSets').textContent='Sets unavailable' }
}

// One take at 24 fps. Only the editor writes keys. Base motion stays procedural.
let editor=null,dynamics,motionFX,production,studioTools
function drawSingle(ctx,snap,phase,xray,preview=true,sheet=false){
 const rig=state.rig,b={character:state.activeSlug,view:state.view,flip:state.facingFlip}
 if(!sheet&&editor?.enabled)return editor.drawActive(ctx,xray,preview)
 if((!sheet&&state.mode!=='cycle')||!motionFX)return drawPuppetOnContext(ctx,rig,b.character,b.view,snap,1,xray)
 const cycle=motionById(state.activeCycleId)||state.library.cycles[0]
 const step=state.speed/(24*cycle.period_sec)
 const read=i=>{
   const t=((phase+i*step)%1+1)%1
   const pose=i===0?snap:sheet?evaluateCycleState(rig,b.view,cycle,t):currentPoseSnapshot(t)
   return {pose,root:[0,0,1],walk:/^(walk_|run_)/.test(cycle.id)}
 }
 return dynamics.drawFX({ctx,rig,b,fx:motionFX.settings,draw:drawPuppetOnContext,read,frame:0,loop:true,
    xray,preview,liveBlur:motionFX.live})
}
let scoreUI
function createEditor({createTimeline,sourceFrame,displayFrame,lines,voiceAt,checkClips},{musicBuffer,playScore,checkCue}){
 let music=null,stage={}
 const actorsNow=()=>slots.map((s,i)=>i===active?{...s,t:project()}:s)
 const advanced=()=>Object.keys(stage).length||slots.some((s,i)=>(i===active?take:s.t).direction)
 function newId(){return crypto.randomUUID()}
 function identify(){for(const s of slots)s.t.uid??=newId();take.uid??=slots[active]?.t.uid||newId()}

 const $=id=>ui(id), fps=24
 const tracks=['mouth','eye','brow','gesture_l','gesture_r']
 const field=id=>id.replace('gesture_','hand_')
 const joints=EDITABLE_BONES.map(([id])=>id)
 const channel=$('channel'), lanes=$('lanes'), audio=new Audio()
 let take={version:1,fps,frames:96,speech:{},peaks:[],tracks:{},audio:'',name:''}
 let frame=0, enabled=false,playing=false,start=0,history=[],url='',busy=false
 const status=s=>$('editStatus').textContent=s
 function motionChoice(){
  return state.mode==='cycle'?{cycle:state.activeCycleId,speed:state.speed}:{pose:state.activePoseId}
 }
 function firstAction(){
  if(!take.actions?.length)return motionChoice()
  const b=take.base
  return b.cycle?{cycle:b.cycle,speed:b.speed||1}:{pose:b.pose}
 }
 function selectAction(b){
  state.mode=b.cycle?'cycle':'pose'
  if(b.cycle)state.activeCycleId=b.cycle
  else state.activePoseId=b.pose
  state.speed=b.speed||1
  $('speedSlider').value=state.speed
  $('speedReadout').textContent=state.speed.toFixed(1)+'x'
  syncSliderFill($('speedSlider'))
  $('activeModeTag').textContent=state.mode.toUpperCase()
  syncMixer();highlightActiveButtons()
 }
 function currentAction(t,f){
  return t.actions?.findLast(a=>a.at<=f)
 }
 function putAction(m){
  const first=base()
  delete first.cycle;delete first.pose;delete first.speed
  take.base={...first,...m}
 }
 function changeAction(m){
  if(!sceneOn())return
  clips.remember()
  const f=playhead(),a=currentAction(take,f)
  if(!a)putAction(m)
  else take.actions=take.actions.map(x=>x===a?{at:a.at,source:0,...m}:x)
  clips.invalidate()
 }
 function playAction(t,b,rig,when=frame){
   const f=sourceFrame(t,when),a=currentAction(t,f)
   const action=a||b,local=a?f-a.at+(a.source||0):f
   const cyc=motionById(action.cycle)
   return cyc?evaluateCycleState(rig,b.view,cyc,(local/fps*(action.speed||1)/cyc.period_sec)%1):
      samplePose(rig,b.view,state.library.poses.find(p=>p.id===action.pose))
 }
 function actionName(b){
  return (b.cycle?motionById(b.cycle):state.library.poses.find(p=>p.id===b.pose))?.name||(b.cycle?.startsWith('mix:')?'Motion mix':b.cycle||b.pose)
 }
 function base(){
   return {character:state.activeSlug,view:state.view,flip:state.facingFlip,
    enable:Object.entries({...state.propEnabled,...state.gagEnabled}).filter(([,v])=>v).map(([k])=>k),
    ...firstAction()}
 }
 function project(){return {...take,base:base(),mutePerformance:$('mutePerformance').checked,mute:$('mute').checked,muteSpeech:$('muteSpeech').checked}}
 function raw(){return playAction(take,base(),state.rig)}
 const playhead=()=>sourceFrame(take,frame)
 const inMotion=()=>!take.motion||(frame>=take.motion.start&&frame<take.motion.start+take.motion.length)
 function canKey(){
   if(inMotion())return true
   status('Move the playhead inside the motion clip to edit keys.');return false
 }
 function at(map,linear=false,frame=playhead()){
   let last
   for(const key in map){
     const n=Number(key)
     if(n>frame){
       if(linear && last!=null){
         const t=(frame-last)/(n-last)
         return map[last]+(map[n]-map[last])*t*t*(3-2*t)
       }
       break
     }
     last=n
   }
   return map?.[last]
 }
 function sample(includeEdits=true){
   if(sceneOn()&&take.direction&&slots[active])return production.actorSample(api41,actorsNow(),active,frame,includeEdits).pose
   const p=raw()
   return layers(p,{...take,mute:$('mute').checked,mutePerformance:$('mutePerformance').checked,muteSpeech:$('muteSpeech').checked},state.rig,state.view,includeEdits)
 }
 function layers(p,t,rig,view,includeEdits,when=frame){
   if(!t.muteSpeech&&lines(t).some(l=>Object.keys(l.speech||{}).length)){
     const line=voiceAt(t,when)
     p.mouth=line?at(line.speech,false,when-(line.offset||0)+(line.audioIn||0))??'mouth_mbp':'mouth_mbp'
   }
   const layers=[t.mutePerformance?{}:t.performance||{},includeEdits&&!t.mute?t.tracks:{}]
   for(const layer of layers)for(const [id,map] of Object.entries(layer)){
     const joint=joints.includes(id),value=at(map,joint,sourceFrame(t,when))
     if(value==null)continue
     if(joint){
       const [lo,hi]=rig.views[view].bones[id].angle_limits_deg
       p.angles[id]=Math.min(hi,Math.max(lo,(p.angles[id]||0)+value))
     }else p[field(id)]=value
   }
   return p
 }
 function keyScale(){
   if(!sceneOn())return {left:70,width:lanes.width/2-72,clip:70}
   const ruler=$('timeRuler').getBoundingClientRect(),left=lanes.getBoundingClientRect().left
   return {left:ruler.left-left,width:ruler.width,clip:$('tracksArea').getBoundingClientRect().left-left+152}
 }
 function draw(){
   scoreUI?.draw();clips.draw()
   const detail=!$('detailKeys').hidden&&!$('editor').hidden
   const w=lanes.width=Math.max(150,lanes.clientWidth)*2,ctx=lanes.getContext('2d')
   lanes.height=188
   ctx.scale(2,2)
   const {width,left,clip}=keyScale(),x=f=>left+width*(f+.5)/take.frames
   ctx.font='11px Segoe UI'
   ctx.fillStyle='#202635';ctx.fillRect(0,0,w,94)
   ctx.fillStyle='#d3daec'
   ;['Voice','Lip sync','All edits','Selected'].forEach((s,i)=>ctx.fillText(s,7,18+i*22))
   ctx.beginPath();ctx.rect(clip,0,w/2-clip,94);ctx.clip()
   ctx.fillStyle='#91d7df'
   function marks(map,y,c,line){
     ctx.fillStyle=c
     for(const f in map){
       const k=line?+f-(line.audioIn||0):displayFrame(take,+f)
       if(k!=null&&(!line||k>=0&&k<(line.audioFrames||take.frames)))ctx.fillRect(x(k+(line?.offset||0))-2,y,4,12)
     }
   }
   if(detail)for(const line of lines(take)){
     ctx.fillStyle=line.silent?'#646974':'#91d7df'
     const start=line.audioIn||0
     line.peaks?.forEach((v,i)=>{
       const f=i/3-start
       if(f>=0&&f<(line.audioFrames||take.frames))ctx.fillRect(x((line.offset||0)+f),14-v*12,Math.max(1,width/take.frames/3),Math.max(1,24*v))
     })
     marks(line.speech,30,$('muteSpeech').checked?'#646974':'#f1bc69',line)
   }
   marks(Object.fromEntries((take.actions||[]).map(a=>[a.at,1])),48,'#ffc97a')
   for(const map of Object.values(take.performance||{}))marks(map,49,$('mutePerformance').checked?'#646974':'#c289ff')
   for(const map of Object.values(take.tracks))marks(map,52,$('mute').checked?'#646974':'#93abff')
   marks(take.tracks[channel.value],74,'#52d9ac')

   $('frameNow').textContent='F '+frame+' · '+(frame/fps).toFixed(2)+'s'
   $('removeKey').disabled=!inMotion()||!Object.hasOwn(take.tracks[channel.value]||{},playhead())
   $('undoKey').disabled=!history.length
   if(!sceneOn())$('sourceName').textContent=take.name||'24 fps'
   if($('frames').ownerDocument.activeElement!==$('frames'))$('frames').value=take.frames
   $('frames').disabled=!sceneOn()&&!!take.audio
   if(sceneOn()){
     for(const map of Object.values(take.root))marks(map,channel.value==='root'?74:53,'#55d7ac')
     if(channel.value==='root'){
       $('removeKey').disabled=!inMotion()||!Object.values(take.root).some(m=>Object.hasOwn(m,playhead()))
       $('undoKey').disabled=!rootUndo.some(r=>r[0]===take.root)
     }
     if($('actorScale').ownerDocument.activeElement!==$('actorScale'))$('actorScale').value=Math.round(rootAt(take)[2]*100)
   }
   $('appendSetting').hidden=!sceneOn()||!take.audio
   $('pickVoice').textContent=sceneOn()&&take.audio?$('appendFile').checked?'Add audio':'Replace line':'Import audio'
   ctx.fillStyle='#ff7387';ctx.fillRect(x(frame)-1,0,2,94)
 }
 function playbackNotice(message=''){
   const el=$('playNotice')
   el.textContent=message;el.hidden=!message
 }
 function refresh(){
   if(!enabled)return
   if(!playing){
    const count=sceneOn()&&stage.notes?.length
    const offer=count&&slots.every((s,i)=>!lines(i===active?take:s.t).some(l=>l.audio))&&stage.notes.every(n=>slots.some((s,i)=>{
     const t=i===active?take:s.t
     return t.uid===n.uid&&t.voiceProfile?.engine&&t.voiceProfile?.voice
    }))
    $('voiceNotes').hidden=!offer
    if(offer)$('voiceNotes').textContent='Generate voices · '+count+(count===1?' line':' lines')
   }
   if(sceneOn()){
    const hidden=production.value(take.direction?.visible,frame,true,'hold')===false
    $('hudCharMeta').textContent='Actor '+(active+1)+(hidden?' · hidden in shot':'')
    const file=production.setAt(stage,frame)
    const timed=$('shotLocation')
    timed.hidden=!file
    if(file)timed.textContent=setLibrary.entries().find(s=>s.file===file)?.name||'Timed set'
   }else $('shotLocation').hidden=true
   studioTools?.sync()
   if(sceneOn()&&take.actions?.length){
    const a=currentAction(take,playhead())||take.base
    if(a.cycle!==motionChoice().cycle||a.pose!==motionChoice().pose||(a.speed||1)!==state.speed)selectAction(a)
   }
   const p=sample()
   Object.assign(state,p)
   syncBoneSliderDisplays()
   for(const k of ['mouth','eye','brow']){
    for(const button of $(k+'Switches').children)button.classList.toggle('active',button.textContent===p[k].split('_')[1].toUpperCase())
   }
   $('handLSelect').value=p.hand_l;$('handRSelect').value=p.hand_r
   draw()
 }
 const shell=uiOne('.studio-shell')
 const editorBox=$('editor')
 function compact(on){
  editorBox.classList.toggle('compact',on)
  $('dockCompact').textContent=on?'Show tracks':'Compact'
  if(on)details(false)
 }
 $('stageFocus').onclick=()=>{
  const viewer=$('stageFocus').closest('.stage-area')
  if(viewer.ownerDocument!==document){viewer.classList.toggle('cleanPreview');return}
  const focus=shell.classList.toggle('stageFocus')
  $('stageFocus').textContent=focus?'Show panels':'Focus'
  $('stageFocus').setAttribute('aria-pressed',focus)
  $('stageFocus').classList.toggle('active',focus)
 }
 $('dockCompact').onclick=()=>compact(!editorBox.classList.contains('compact'))
 const grip=$('dockGrip')
 let height
 grip.onpointerdown=e=>{
  height=$('tracksArea').getBoundingClientRect().height+e.clientY
  grip.setPointerCapture(e.pointerId)
 }
 function setHeight(px){
  compact(false)
  const size=Math.max(82,Math.min(innerHeight*.38,px))
  editorBox.style.setProperty('--trackHeight',size+'px')
  grip.setAttribute('aria-valuenow',Math.round(size))
 }
 grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId))setHeight(height-e.clientY)}
 grip.ondblclick=()=>{editorBox.style.removeProperty('--trackHeight');compact(false)}
 grip.onkeydown=e=>{
  if(['ArrowUp','ArrowDown'].includes(e.key)){
   e.preventDefault();e.stopPropagation()
   setHeight($('tracksArea').clientHeight+(e.key==='ArrowUp'?28:-28))
  }
 }
 const jumpInput=$('jumpFrame')
 function showJump(){
  jumpInput.value=frame;jumpInput.max=take.frames-1
  jumpInput.hidden=false;$('frameNow').hidden=true
  jumpInput.focus();jumpInput.select()
 }
 $('frameNow').onclick=showJump
 $('frameNow').tabIndex=0
 $('frameNow').onkeydown=e=>{if(e.key==='Enter')showJump()}
 jumpInput.onblur=()=>{jumpInput.hidden=true;$('frameNow').hidden=false}
 jumpInput.onchange=()=>seek(+jumpInput.value)
 jumpInput.onkeydown=e=>{
  if(e.key==='Escape'){jumpInput.value=frame;jumpInput.blur()}
  if(e.key==='Enter')jumpInput.blur()
 }
 let range=null
 async function playRange(){
  if(!sceneOn()||busy)return
  if(range&&playing)return pause()
  const w=clips.span()
  seek(w.start)
  range={start:w.start,end:w.start+w.length}
  try{await playScene(range.end)}catch(e){pause();status(e.message)}
 }
 $('playClip').onclick=playRange
 function pause(){
   playbackToken++;playbackNotice();range=null;$('playClip').textContent='▶ Range'
   for(const node of sounds)node.stop();sounds=[]
   playing=false;preparing=false;audio.pause();$('takePlay').textContent='Play take'
 }
 function seek(n){
   pause()
   frame=Math.min(take.frames-1,Math.max(0,Math.round(n)))
   refresh()
 }
 function toggle(on){
   pause()
   if(on && !enabled && state.mode==='manual'){
     const pose=samplePose(state.rig,state.view,state.library.poses.find(p=>p.id===state.activePoseId))
     for(const id of joints)if((state.angles[id]||0)!==(pose.angles[id]||0))(take.tracks[id]??={})[frame]=(state.angles[id]||0)-(pose.angles[id]||0)
     for(const id of tracks)if(state[field(id)]!==pose[field(id)])(take.tracks[id]??={})[frame]=state[field(id)]
     state.mode='pose'
   }
   enabled=on
   $('editor').hidden=!on
   uiOne('.timeline-bar').hidden=on
   $('editorToggle').textContent=on?'Close timeline':'Open timeline'
   state.playing=false;state.speakingVisemes=null
   $('btnPlay').textContent='Play'
   if(on){status('Drag a joint or choose a face or hand to key this frame.');refresh()}
   else{
     Object.assign(state,raw())
     refreshRightControls()
     status('Take retained. Reopen the timeline to resume.')
   }
 }
 function record(id,value,release=false){
   if(!canKey())return
   pause()
   const frame=playhead()
   const map=take.tracks[id]??={}
   if(joints.includes(id))value=release?0:value-(sample(false).angles[id]||0)
   const prev=history.at(-1)
   if(!prev||prev.id!==id||prev.frame!==frame||prev.delete)history.push({id,frame,value:map[frame]})
   map[frame]=value
   channel.value=id
   $('mute').checked=false
   refresh()
 }
 $('editorToggle').onclick=()=>{if(sceneOn()){ $('editor').hidden=!$('editor').hidden;$('editorToggle').textContent=$('editor').hidden?'Open timeline':'Close timeline'}else toggle(!enabled)}
 $('takePlay').onclick=async()=>{
   if(playing||preparing)return pause()
   if(frame===take.frames-1)frame=0
   if(sceneOn()){try{await playScene()}catch(e){status(e.message)}return}
   if(take.audio){
    audio.currentTime=frame/fps
    try{await audio.play()}catch{return status('Audio playback failed. Check the recording.')}
   }
   start=performance.now()-frame*1000/fps
   playing=true;$('takePlay').textContent='Pause'
 }
 audio.onended=()=>seek(take.frames-1)
 function tick(now){
   if(!enabled)return
   state.playing=false
   if(playing){
    const n=Math.max(0,Math.floor((sceneOn()?ac.currentTime-start:take.audio?audio.currentTime:(now-start)/1000)*fps))
    if(range&&n>=range.end){
      if($('repeatClip').checked){
       const loop=range;seek(range.start);range=loop;playScene(range.end).catch(e=>{pause();status(e.message)})
      }else seek(range.end-1)
      return
    }
    if(n>=take.frames){seek(take.frames-1);return}
    if(n!==frame){frame=n;refresh()}
   }
 }
 const rootOption=new Option('Root · X Y scale','root');rootOption.hidden=true;channel.add(rootOption)
 for(const id of tracks)channel.add(new Option(id.replace('_',' '),id))
 for(const [id,label] of EDITABLE_BONES){
   const o=new Option(label,id);o.disabled=o.hidden=!state.rig.views[state.view].bones[id];channel.add(o)
 }
 channel.onchange=draw
 $('prevF').onclick=()=>seek(frame-1)
 $('nextF').onclick=()=>seek(frame+1)
 $('frames').onchange=e=>{
   const n=Math.round(+e.target.value)
   if(n>=(sceneOn()?minimum():2)&&n<=7200&&(sceneOn()||![...Object.values(take.tracks),...Object.values(take.performance||{})].some(m=>Object.keys(m).some(f=>+f>=n))))take.frames=n
   else status('Choose 2–7200 frames and keep all existing keys in range.')
   $('frames').value=take.frames;seek(frame)
 }
 function maps(){
  return channel.value==='root'?Object.values(take.root||{}):[take.tracks[channel.value]].filter(Boolean)
 }
 function jump(direction){
  const keys=new Set((take.actions||[]).map(a=>displayFrame(take,a.at)).filter(f=>f!=null))
  for(const k in stage.camera)keys.add(+k)
  for(const k in stage.sets)keys.add(+k)
  for(const k in take.direction?.visible)keys.add(+k)
  for(const group of ['arms','pins','keys'])for(const map of Object.values(take.direction?.[group]||{}))for(const k in map){
   const at=displayFrame(take,+k);if(at!=null)keys.add(at)
  }
  for(const group of ['layers','cues','effects'])for(const cue of take.direction?.[group]||[]){
   const at=displayFrame(take,cue.at);if(at!=null)keys.add(at)
  }
  for(const l of lines(take))for(const k in l.speech){
   const f=+k-(l.audioIn||0)
   if(f>=0&&f<(l.audioFrames||take.frames))keys.add(f+(l.offset||0))
  }
  for(const map of [...Object.values(take.root||{}),...Object.values(take.tracks),...Object.values(take.performance||{})])
   Object.keys(map).map(f=>displayFrame(take,+f)).filter(f=>f!=null).forEach(f=>keys.add(f))
  const next=[...keys].filter(k=>(k-frame)*direction>0).sort((a,b)=>(a-b)*direction)[0]
  if(next!=null)seek(next)
  else status('No more keys in this direction')
 }
 $('tracksArea').addEventListener('scroll',()=>{if(enabled&&!$('detailKeys').hidden)draw()})
 $('prevKey').onclick=()=>jump(-1)
 $('nextKey').onclick=()=>jump(1)
 const cursor=e=>{
  const rect=lanes.getBoundingClientRect()
  const {left,width}=keyScale()
  return (e.clientX-rect.left-left)*take.frames/width-.5
 }
 let moving=null
 lanes.onpointerdown=e=>{
  lanes.setPointerCapture(e.pointerId)
  const {width}=keyScale(),pos=cursor(e),distance=f=>Math.abs(f-pos)*width/take.frames
  const y=e.clientY-lanes.getBoundingClientRect().top
  const nearest=maps().flatMap(m=>Object.keys(m).map(f=>displayFrame(take,+f)).filter(f=>f!=null)).sort((a,b)=>distance(a)-distance(b))[0]
  moving=y>=70&&distance(nearest)<=6?nearest:null
  seek(moving??pos)
 }
 lanes.onpointermove=e=>{if(lanes.hasPointerCapture(e.pointerId))seek(cursor(e))}
 lanes.onpointercancel=()=>moving=null
 lanes.onpointerup=e=>{
  const origin=moving;moving=null
  if(origin==null)return
  const dest=Math.max(0,Math.min(take.frames-1,Math.round(cursor(e))))
  const from=sourceFrame(take,origin),to=sourceFrame(take,dest)
  if(to===from)return seek(origin)
  const list=maps()
  if(list.some(m=>Object.hasOwn(m,to))){seek(origin);status('Destination already has a key');return}
  if(channel.value==='root')rootUndo.push([take.root,structuredClone(take.root),from])
  else history.push({id:channel.value,frame:from,value:list[0][from],moved:to})
  for(const m of list)if(Object.hasOwn(m,from)){m[to]=m[from];delete m[from]}
  seek(displayFrame(take,to))
 }
 $('insert').onclick=()=>{if(channel.value==='root')return writeRoot(rootAt(take));const p=sample(),id=channel.value;record(id,p.angles[id]??p[field(id)]??0)}
 $('release').onclick=()=>channel.value==='root'?writeRoot([640,630,.455]):record(channel.value,null,true)
 $('removeKey').onclick=()=>{
   if(!canKey())return
   pause()
   const frame=playhead()
   if(channel.value==='root'){writeRoot([]);for(const map of Object.values(take.root))delete map[frame];draw();return}
   const id=channel.value,map=take.tracks[id]
   history.push({id,frame,value:map[frame],delete:true})
   delete map[frame];refresh()
 }
 $('undoKey').onclick=()=>{
   if(channel.value==='root'){
     const i=rootUndo.findLastIndex(r=>r[0]===take.root)
     if(i>=0){const [root,copy,f]=rootUndo.splice(i,1)[0];Object.assign(root,copy);seek(displayFrame(take,f)??frame)}
     return
   }
   const old=history.pop()
   if(!old)return
   const map=take.tracks[old.id]
   if(old.moved!=null)delete map[old.moved]
   if(old.value===undefined)delete map[old.frame]
   else map[old.frame]=old.value
   channel.value=old.id;seek(displayFrame(take,old.frame)??frame)
 }
 $('mutePerformance').onchange=$('mute').onchange=$('muteSpeech').onchange=refresh
 addEventListener('resize',()=>{if(enabled)draw()})
 new ResizeObserver(()=>{if(enabled)draw()}).observe($('editor'))
 function save(blob,ext){
   const a=document.createElement('a')
   a.href=URL.createObjectURL(blob)
   a.download=state.activeSlug+'_take.'+ext
   a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }
 function attach(){
   pause()
   if(url)URL.revokeObjectURL(url)
   audio.removeAttribute('src')
   if(take.audio){
     const bytes=Uint8Array.from(atob(take.audio),c=>c.charCodeAt(0))
     url=URL.createObjectURL(new Blob([bytes]))
     audio.src=url
   }
   $('generate').disabled=!take.audio
 }
 async function api(payload){
   const r=await fetch('/api/dialogue',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
   if(!r.ok)throw Error((await r.text()).slice(0,320))
   return r
 }
 async function task(fn){
   if(busy)return
   pause();busy=true
   const controls=[$('renderFrames'),$('renderLayers'),$('projectOpen'),$('projectSave'),$('projectMovie'),$('examples'),$('exportJson'),$('btnExportPng'),$('btnExportSheet'),$('saveScene')]
   controls.forEach(c=>c.disabled=true)
   try{await fn()}catch(err){status(err.message)}finally{busy=false;controls.forEach(c=>c.disabled=false)}
 }
 async function generate(file,placement){
   if(!enabled)toggle(true)
   status('Analyzing locally…')
   const owner=take,existing=clips.line()
   const data=file?await new Promise((resolve,reject)=>{
     const r=new FileReader()
     r.onload=()=>resolve(r.result.split(',')[1])
     r.onerror=()=>reject(Error('Cannot read audio'))
     r.readAsDataURL(file)
   }):existing.audio
   const result=await (await api({action:'analyze',audio:data,strength:+$('strength').value,hold:+$('hold').value,lead:+$('lead').value})).json()
   if(owner!==take)throw Error('The active actor changed. Choose the recording again.')
   if(placement)startScene()
   if(sceneOn()){
     const offset=placement?.at??existing.offset??0
     if(!file){
       clips.remember()
       Object.assign(existing,{speech:result.speech,peaks:result.peaks})
       clips.invalidate()
     }else{
       if(!Number.isInteger(offset)||offset<0||offset+result.frames>7200)throw Error('Move the voice earlier to fit five minutes')
       clips.add({speech:result.speech,peaks:result.peaks,offset,audioFrames:result.frames,audio:data,name:file.name},placement?.append)
     }
     $('generate').disabled=false;$('muteSpeech').checked=false;seek(offset)
     status(state.rig.name+' · '+Object.keys(result.speech).length+' lip keys');return
   }
   if([...Object.values(take.tracks),...Object.values(take.performance||{})].some(m=>Object.keys(m).some(k=>+k>=result.frames)))throw Error('Recording ends before your last key. Keep the current take or start a new one.')
   Object.assign(take,result,{audio:data,name:file?.name||take.name})
   attach();$('muteSpeech').checked=false
   seek(0)
   status(Object.keys(take.speech).length+' lip keys · '+take.frames+' frames · 24 fps')
 }
 $('appendFile').onchange=draw
 $('pickVoice').onclick=()=>$('voiceFile').click()
 $('voiceFile').onchange=e=>{
   const f=e.target.files[0];e.target.value=''
   if(f)task(()=>generate(f,sceneOn()&&take.audio&&$('appendFile').checked?{at:Math.max(frame,...lines(take).map(l=>l.offset+l.audioFrames)),append:true}:null))
 }
 $('generate').onclick=()=>task(()=>generate())
 $('saveTake').onclick=()=>{
   if(!enabled)toggle(true)
   save(new Blob([JSON.stringify(saveProject(),null,2)],{type:'application/json'}),'json')
 }
 const exportsPanel=$('exportsPanel'),notice=$('layerStatus'),link=$('layerDownload')
 let rendering=false
 function reportExport(message){
   notice.textContent=message
   status(message)
 }
 $('openExport').onclick=()=>{
   if(!busy){
    pause();scoreUI?.stop()
    state.playing=false;$('btnPlay').textContent='Play'
   }
   const cyc=motionById(state.activeCycleId)||state.library.cycles[0]
   $('exportScore').hidden=!music
   $('layerInfo').textContent=(sceneOn()?'1280 × 720 · '+slots.length+' actor'+(slots.length===1?'':'s'):'1200 × 1200 · Solo')+
    ' · '+take.frames+' frames · 24 fps · '+(take.frames/24).toFixed(2)+' s'
   $('cycleHint').textContent='8 poses side by side from '+(state.mode==='cycle'?'':'the last cycle, ')+cyc.name+'. One 3360 × 440 image.'
   $('sceneStillHint').textContent=sceneOn()?'Camera frame '+frame+' with the set and cast. No guides or work margins.':'The current viewer with its backdrop at viewer resolution.'
   if(!rendering&&link.hidden)notice.textContent=sceneOn()?'The timeline uses the camera crop. Viewer zoom and pan stay in Studio.':'Movies and PNG sequences use a plain cream background in solo mode. Choose Scene for a full set.'
   exportsPanel.showModal()
 }
 const exportTask=(label,fn)=>task(async()=>{
   if(!enabled)toggle(true)
   rendering=true;link.hidden=true;$('exportScore').disabled=true
   reportExport('Rendering '+label+'… You can close this panel and reopen it to check progress.')
   $('openExport').textContent='Rendering…'
   try{await fn()}catch(e){reportExport(e.message);throw e}
   finally{rendering=false;$('exportScore').disabled=false;$('openExport').textContent='Export ↗'}
 })
 for(const [id,action,label] of [['renderLayers','layers','PNG layers'],['renderFrames','frames','PNG sequence']]){
  $(id).onclick=()=>exportTask(label,async()=>{
   const {file,bytes}=await (await api({action,project:saveProject()})).json()
   link.href=file;link.download=file.split('/')[2]+'.zip'
   link.textContent='Download '+label+' · '+(bytes/1048576).toFixed(1)+' MB'
   link.hidden=false
   reportExport('Saved in '+file.slice(1))
  })
 }
 $('projectMovie').onclick=()=>exportTask('MP4',async()=>{
   const response=await api({action:'movie',project:saveProject()})
   save(new Blob([await response.arrayBuffer()],{type:'video/mp4'}),'mp4')
   reportExport('Movie rendered · 24 fps')
   exportsPanel.close()
 })
 $('exportScore').onclick=async()=>{
  const error=await scoreUI.download()
  if(error)notice.textContent=error
  else exportsPanel.close()
 }
 $('exportJson').onclick=()=>{$('saveTake').click();exportsPanel.close()}
 for(const id of ['btnExportSheet','btnExportPng','saveScene'])$(id).addEventListener('click',()=>exportsPanel.close())
 function validate(t){
   const b=t.base
   if(t.version!==1||t.fps!==24||!Number.isInteger(t.frames)||t.frames<2||t.frames>7200||
      !state.catalog.some(c=>c.slug===b.character&&c.views.includes(b.view))||
      (!!b.cycle===!!b.pose)||!(b.cycle?motionById(b.cycle):state.library.poses.some(c=>c.id===b.pose))||
      !(typeof (b.speed??1)==='number'&&(b.speed??1)>=.2&&(b.speed??1)<=2)||
      !Array.isArray(t.peaks||[])||!Array.isArray(b.enable||[]))throw Error('Invalid Studio take or base motion')
   if(t.root)checkClips(t)
   let previous=0
   if(t.actions&&!Array.isArray(t.actions))throw Error('Invalid action list')
   for(const a of t.actions||[]){
    if(!t.root||!Number.isInteger(a.at)||a.at<=previous||a.at>=7200||!Number.isInteger(a.source??0)||(a.source??0)<0||(a.source??0)>=7200||
       (!!a.cycle===!!a.pose)||!(a.cycle?motionById(a.cycle):state.library.poses.some(p=>p.id===a.pose))||
       typeof (a.speed??1)!=='number'||(a.speed??1)<.2||(a.speed??1)>2)throw Error('Invalid action cut')
    previous=a.at
   }
   for(const l of lines(t)){
    if(l.audio)atob(l.audio)
    if(!Array.isArray(l.peaks||[])||(l.peaks||[]).some(v=>!Number.isFinite(v)))throw Error('Invalid waveform')
   }
   const vr=state.rig.views[state.view]
   for(const [id,map,limit=t.motion?7200:t.frames] of [...Object.entries(t.performance||{}),...Object.entries(t.tracks),...lines(t).map(l=>['mouth',l.speech||{},l.audioTotal||l.audioFrames||t.frames])]){
    if(!joints.includes(id)&&!tracks.includes(id))throw Error('Unknown channel '+id)
    if((id==='tail'&&!/^\d+_(ngua_|voi_|ga_|chim_la|dieu_tinh)/.test(b.character))||(id==='trunk'&&!/^\d+_voi_/.test(b.character)))throw Error('Missing animal joint '+id)
    for(const [f,v] of Object.entries(map)){
     if(String(+f)!==f||!Number.isInteger(+f)||+f<0||+f>=limit||
        (joints.includes(id)?typeof v!=='number'||Math.abs(v)>360:v!==null&&!Object.hasOwn(vr.switches[field(id)].variants,v)))
        throw Error('Invalid '+id+' key at frame '+f)
    }
   }
 }
 $('loadTake').onclick=()=>$('takeFile').click()
 $('examples').onchange=e=>{
   const name=e.target.value;e.target.value=''
   if(!name||busy)return
   if((enabled||take.audio||state.mode==='manual'||Object.keys(take.tracks).length)&&!confirm('Open example and replace the current scene? Save your edits first.'))return
   task(async()=>{
     const res=await fetch((name==='Lunchbox'?'/exports/Studio43/':name==='StudioTour'?'/exports/Studio41/':name==='Brake'?'/exports/Studio35/':'/exports/Studio34/')+encodeURIComponent(name)+'.json')
     if(!res.ok)throw Error('Example scene unavailable.')
     await loadScene(await res.json())
     status('Example loaded. Press Space to play, or Music to edit the score.')
   })
 }
 for(const [id,target] of [['projectOpen','loadTake'],['projectSave','saveTake']]){
  $(id).onclick=()=>$(target).click()
 }
 $('takeFile').onchange=e=>{
   const f=e.target.files[0];e.target.value=''
   if(!f)return
   task(async()=>{
     const t=JSON.parse(await f.text())
     if(t.version===2)return loadScene(t)
     validate(t)
     motionFX.load(t.fx);delete t.fx
     resetScene()
     const b=t.base
     if(enabled)toggle(false)
     state.view=b.view
     state.mode=b.cycle?'cycle':'pose'
     state.activePoseId=b.pose||'idle_neutral'
     state.activeCycleId=b.cycle||'idle_breathe'
     state.facingFlip=!!b.flip
     $('btnFlip').classList.toggle('active',state.facingFlip)
     $('btnFlip').setAttribute('aria-pressed',state.facingFlip)
     for(const btn of uiAll('[data-view]'))btn.classList.toggle('active',btn.dataset.view===b.view)
     $('ipFilter').value=state.catalog.find(c=>c.slug===b.character).ip
     await selectCharacter(b.character)
     for(const id of Object.keys(state.propEnabled))state.propEnabled[id]=false
     for(const id of b.enable||[]){
       if(Object.hasOwn(state.propEnabled,id))state.propEnabled[id]=true
       if(Object.hasOwn(state.gagEnabled,id))state.gagEnabled[id]=true
     }
     state.speed=b.speed||1
     $('speedSlider').value=state.speed
     $('speedSlider').dispatchEvent(new Event('input'))
     take={audio:'',name:'',peaks:[],...t}
     history=[];frame=0;attach()
     $('mutePerformance').checked=!!t.mutePerformance
     $('mute').checked=!!t.mute;$('muteSpeech').checked=!!t.muteSpeech
     toggle(true);syncMixer();highlightActiveButtons();refreshRightControls()
     $('activeModeTag').textContent=state.mode.toUpperCase()
     status('Loaded '+f.name)
   })
 }
 $('newTake').onclick=()=>{
   if(busy||!confirm('Start a new take? Save any edits first.'))return
   motionFX.load();resetScene();$('editor').hidden=false
   take={version:1,fps,frames:96,speech:{},peaks:[],tracks:{},audio:'',name:''}
   history=[];frame=0;attach();$('mutePerformance').checked=$('mute').checked=$('muteSpeech').checked=false
   state.mode=state.mode==='manual'?'pose':state.mode
   toggle(true)
 }
 // Each slot owns a rig, a take and a separate correction history.
 let playbackToken=0,preparing=false
 let slots=[],active=0,tool='move',drag=null,viewport=null,sounds=[],rootUndo=[]
 const sceneOn=()=>slots.length>0
 const viewer=workspaceView($,()=>slots.map((s,i)=>({selected:i===active,root:rootAt(i===active?take:s.t),height:s.rig.proportion_metrics.total_height_px,name:s.rig.name})))
 const clips=createTimeline({
   read:()=>({slots,active,take,playing,frame}),pause,refresh,seek,minimum,busy:()=>busy,
   select:i=>selectSlot(i),
   title:i=>actionName(i===active?base():slots[i].t.base),
   actionName,first:()=>base(),status,
   setFirst:b=>{take.base=b;selectAction(b)}
 })
 function details(show){
   $('detailKeys').hidden=!show;$('keyDetails').classList.toggle('active',show)
   if(enabled)draw()
 }
 $('editClips').onclick=()=>startScene()
 $('keyDetails').onclick=()=>{compact(false);details($('detailKeys').hidden)}
 $('foldTimeline').onclick=()=>$('editorToggle').click()
 const initial=(x=640,r=state.rig)=>({x:{0:x},y:{0:630},scale:{0:r.slug==='mla_10_mama_wok'?.5:r.slug==='mla_01_phat_wang'?.31:Math.min(.455,385/r.proportion_metrics.total_height_px)}})
 function stash(){
   if(!sceneOn())return
   Object.assign(slots[active],{rig:state.rig,t:project(),history})
 }
 function saveProject(){
   const fx={...motionFX.settings}
   if(!sceneOn())return {...project(),fx}
   stash()
   const doc={version:2,fx,fps,frames:take.frames,...(advanced()?{stage}:{}),...(music?{music}:{}),backdrop:state.backdrop.startsWith('/backdrops/')?state.backdrop:'paper',
    actors:slots.map(({t})=>({...t,frames:take.frames,
      mute:!!t.mute,mutePerformance:!!t.mutePerformance,muteSpeech:!!t.muteSpeech,
      base:{...t.base,flip:!!t.base.flip,enable:t.base.enable||[],...(t.base.cycle?{speed:t.base.speed||1}:{})}
    }))}
   // Splits share sample bytes. References point only to earlier embedded audio.
   const samples=new Map()
   for(const [i,t] of doc.actors.entries()){
    if(t.lines)t.lines=t.lines.map(l=>({...l}))
    for(const [j,l] of lines(t).entries()){
     if(!l.audio)continue
     if(samples.has(l.audio)){
      l.audioRef=samples.get(l.audio);delete l.audio
     }else samples.set(l.audio,[i,j])
    }
   }
   return doc
 }
 function showActors(){
   $('actors').replaceChildren(...slots.map((s,i)=>new Option((i+1)+' · '+s.rig.name,i)))
   $('actors').value=active
   $('editor').hidden=false;$('editorToggle').textContent='Close timeline'
   $('sceneBar').hidden=false
   $('sceneMode').classList.add('active')
   $('sceneMode').textContent='Scene · '+slots.length
   $('offset').value=take.offset||0
   for(const id of ['move','scale','pose'])$(id+'Tool').classList.toggle('active',tool===id)
   channel.querySelector('option[value="root"]').hidden=false
   draw()
 }
 function startScene(){
   if(!enabled)toggle(true)
   if(sceneOn())return
   pause()
   take.audioFrames=take.audio?take.frames:0
   take.offset=0;take.root=initial()
   viewer.enable(true)
   slots=[{rig:state.rig,t:project(),history}]
   active=0
   details(false)
   channel.value='root'
   if(!state.backdrop.startsWith('/backdrops/')){$('bgSelect').value='paper';state.backdrop='paper'}
   showActors()
   status('Ctrl-click cast to add. W moves, S scales, Q poses. Press ? for shortcuts.')
 }
 function resetScene(){
   viewer.enable(false);stage={};studioTools?.clear();pause();music=null;scoreUI?.sync(null,false);slots=[];active=0;rootUndo=[];viewport=null;clips.reset();compact(false);details(true)
   $('editor').hidden=false;$('editorToggle').textContent='Close timeline'
   $('sceneBar').hidden=true;$('sceneMode').classList.remove('active');$('sceneMode').textContent='Scene · zoom & pan'
   channel.value='mouth';channel.querySelector('option[value="root"]').hidden=true
 }
 function selectSlot(index,store=true){
   if(store)stash()
   pause()
   const duration=take.frames
   active=index
   const s=slots[index]
   take=s.t;take.frames=duration;history=s.history
   const b=take.base
   if($('ipFilter').value!=='ALL'&&$('ipFilter').value!==s.rig.ip){$('ipFilter').value=s.rig.ip;$('castGroup').value=''}
   state.rig=s.rig;state.activeSlug=b.character;state.view=b.view;state.facingFlip=!!b.flip
   state.mode=b.cycle?'cycle':'pose'
   state.activePoseId=b.pose||'idle_neutral';state.activeCycleId=b.cycle||'idle_breathe';state.speed=b.speed||1
   state.propEnabled={};state.gagEnabled={}
   for(const id of b.enable||[])(id.startsWith('gag')?state.gagEnabled:state.propEnabled)[id]=true
   $('btnFlip').classList.toggle('active',state.facingFlip)
   $('btnFlip').setAttribute('aria-pressed',state.facingFlip)
   $('hudCharName').textContent=s.rig.name
   $('hudCharMeta').textContent='Actor '+(index+1)
   $('activeModeTag').textContent=state.mode.toUpperCase()
   for(const btn of uiAll('[data-view]'))btn.classList.toggle('active',btn.dataset.view===b.view)
   $('speedSlider').value=state.speed;$('speedSlider').dispatchEvent(new Event('input'))
   $('mutePerformance').checked=!!take.mutePerformance;$('mute').checked=!!take.mute;$('muteSpeech').checked=!!take.muteSpeech
   $('generate').disabled=!take.audio
   showActors();syncMixer();renderCharacterList();renderMinis();highlightActiveButtons();refreshRightControls();refresh()
   status('Editing '+s.rig.name+' · audio and keys apply to this actor.')
 }
 async function rigFor(slug){
   const r=await (await fetch('/puppets/'+slug+'/rig.json')).json()
   await prefetchRigSprites(slug,r)
   return r
 }
 async function pick(slug,add){
   if(busy)return
   if(castCleared){
    await task(async()=>{
     const doc=structuredClone(saveProject())
     const first=await editor.assistant.newActor(slug,doc.frames,640)
     doc.actors=[first]
     if(doc.stage){
      for(const k of Object.values(doc.stage.camera||{}))delete k.follow
      delete doc.stage.notes
     }
     await loadScene(doc)
     emptyStage(false)
    })
    return
   }
   if(!add&&!sceneOn())return selectCharacter(slug)
   startScene()
   const index=slots.findIndex(s=>s.rig.slug===slug)
   if(!add&&index>=0)return selectSlot(index)
   if(slots.length>=12)return status('Scene limit is 12 actors.')
   await task(async()=>{
     const rig=await rigFor(slug)
     stash()
     if(slots.length===1&&JSON.stringify(take.root)===JSON.stringify(initial()))take.root.x[0]=355
     const t={version:1,fps,frames:take.frames,root:initial(slots.length===1?925:250+(slots.length*189)%810,rig),offset:0,audioFrames:0,tracks:{},speech:{},peaks:[],audio:'',name:'',base:{character:slug,view:state.view,cycle:'idle_breathe',enable:(rig.props_catalog||[]).filter(p=>p.default_on).map(p=>p.key)}}
     slots.push({rig,t,history:[]})
     selectSlot(slots.length-1,false)
   })
 }
 function rootAt(t,when=frame){
   if(t.direction)return production.rootAt(t,when)
   return ['x','y','scale'].map((id,j)=>at(t.root[id],true,sourceFrame(t,when))??[640,630,.455][j])
 }
 function writeRoot(values,save=true){
   if(!canKey())return
   pause()
   const frame=playhead()
   if(save)rootUndo.push([take.root,structuredClone(take.root),frame])
   for(const [j,id] of ['x','y','scale'].entries()){
    if(values[j]!=null)take.root[id][frame]=Math.max([-2560,-1440,.1][j],Math.min([3840,2160,2][j],values[j]))
   }
   channel.value='root';draw()
 }
 $('actors').onchange=e=>selectSlot(+e.target.value)
 let castCleared=false,blocked=[]
 function emptyStage(on){
   castCleared=on
   $('emptyCast').hidden=!on
   if(on){
    pause()
    $('modeCast').click()
    blocked=uiAll('.right-panel,.motion-pane,#editor,.stage-hud,.topbar-controls,.quickAudio,.projectTools,#layoutMenu,#audioPane,#musicPane,#directPane,#openArt,#openCreator,button[data-mode]:not(#modeCast),#stageCanvas,#assistant,.reopen,.detach').filter(n=>!n.inert)
    for(const node of blocked)node.inert=true
    $('lostActor').hidden=true
   }else{
    for(const node of blocked)node.inert=false
    blocked=[]
   }
   renderCharacterList()
 }
 $('restoreCast').onclick=()=>{if(!busy)emptyStage(false)}
 $('clearCast').onclick=()=>{
   if(!busy&&confirm('Clear all actors, their animation and dialogue? The set, scene length and score stay. You can restore this cast until you choose another actor.'))emptyStage(true)
 }
 $('dropActor').onclick=()=>{
   if(slots.length===1)return $('clearCast').click()
   if(!confirm('Remove this actor and their animation?'))return
   slots.splice(active,1);rootUndo=[];clips.reset();selectSlot(Math.max(0,active-1),false)
 }
 function reorder(delta){
   const i=active+delta
   if(!slots[i])return
   stash();clips.reset();[slots[i],slots[active]]=[slots[active],slots[i]];active=i;showActors()
 }
 $('forward').onclick=()=>reorder(1);$('backward').onclick=()=>reorder(-1)
 function setTool(id){
   startScene();viewer.edit();tool=id;channel.value=id==='pose'?'head_base':'root';showActors()
 }
 for(const id of ['move','scale','pose'])$(id+'Tool').onclick=()=>setTool(id)
 $('sceneMode').onclick=()=>setTool('move')
 $('actorScale').onchange=e=>writeRoot([null,null,+e.target.value/100])
 function drawActor(ctx,t,rig,b,xray,preview){
   const read=when=>{
     const local=sourceFrame(t,when),action=currentAction(t,local)
     const p=playAction(t,b,rig,when)
     // Face switches do not influence the spring. Skip old dialogue lookups.
     const pose=layers(p,when===frame?t:{...t,muteSpeech:true},rig,b.view,true,when)
     const moving=!t.motion||when>=t.motion.start&&when<t.motion.start+t.motion.length
     return {pose,cut:action?.at,walk:moving&&/^(walk_|run_)/.test((action||b).cycle),
       root:t.root?rootAt(t,when):[0,0,1]}
   }
   return dynamics.drawFX({ctx,draw:drawPuppetOnContext,rig,b,fx:motionFX.settings,frame,read,
     xray,preview,liveBlur:motionFX.live})
 }
 function drawActive(ctx,xray,preview){
   const t=project()
   if(sceneOn()&&advanced()){
    const actors=actorsNow(),read=when=>production.actorSample(api41,actors,active,when)
    return dynamics.drawFX({ctx,draw:drawPuppetOnContext,rig:state.rig,b:t.base,fx:motionFX.settings,frame,read,xray,preview,liveBlur:motionFX.live})
   }
   return drawActor(ctx,t,state.rig,t.base,xray,preview)
 }
 function paint(ctx,w,h,guides=true){
   const clean=guides&&$('stageCanvas').closest('.cleanPreview')
   const v=guides?viewer.layout(w,h,clean):{k:1,left:0,top:0,camera:true}
   const {k,left,top}=v,editing=guides&&!v.camera
   if(guides)viewport=v
   ctx.save();ctx.fillStyle='#222736';ctx.fillRect(0,0,w,h)
   if(editing){
     ctx.strokeStyle='#374052';ctx.lineWidth=1;ctx.beginPath()
     const step=80*k*2**Math.ceil(Math.log2(24/(80*k)))
     for(let u=left%step;u<w;u+=step){ctx.moveTo(u,0);ctx.lineTo(u,h)}
     for(let u=top%step;u<h;u+=step){ctx.moveTo(0,u);ctx.lineTo(w,u)}
     ctx.stroke()
   }
   ctx.translate(left,top);ctx.scale(k,k)
   if(!editing){ctx.beginPath();ctx.rect(0,0,1280,720);ctx.clip()}
   if(castCleared){
     production.renderScene(ctx,api41,[],stage,frame,motionFX.settings,state.backdrop.startsWith('/backdrops/')?plate:null,{guides:true})
     ctx.restore();return
   }
   if(advanced()){
     const result=production.renderScene(ctx,api41,actorsNow(),stage,frame,motionFX.settings,state.backdrop.startsWith('/backdrops/')?plate:null,
        {selected:active,guides:editing,preview:guides,liveBlur:motionFX.live})
     lastTfs=result.tf
     if(guides){viewport.cam=result.camera;production.cameraTransform(ctx,result.camera);if(editing)studioTools?.guides(ctx,lastTfs,k*result.camera.z,playing)}
   }else{
   ctx.save();ctx.beginPath();ctx.rect(0,0,1280,720);ctx.clip()
   drawBackdrop(ctx,1280,720,1,0,0,1600);ctx.restore()
   const props=state.propEnabled,gags=state.gagEnabled
   for(const [i,s] of slots.entries()){
     const selected=i===active,t=selected?take:s.t,b=selected?base():t.base
     const [x,y,z]=rootAt(t)
     state.propEnabled=state.gagEnabled=Object.fromEntries((b.enable||[]).map(key=>[key,true]))
     ctx.save();ctx.translate(x,y);ctx.scale(b.flip?-z:z,z);ctx.translate(-600,-1035)
     const tf=drawActor(ctx,selected?project():t,s.rig,b,editing&&selected&&state.xrayMode,guides)
     if(selected)lastTfs=tf
     ctx.restore()
   }
   state.propEnabled=props;state.gagEnabled=gags
   }
   if(editing&&!playing&&production.value(take.direction?.visible,frame,true,'hold')!==false){
     const k=v.k*(v.cam?.z||1),[x,y,z]=rootAt(take)
     ctx.translate(x,y);ctx.lineWidth=2/k;ctx.strokeStyle='#0089ff';ctx.fillStyle='#fff'
     ctx.beginPath();ctx.arc(0,0,9/k,0,Math.PI*2);ctx.fill();ctx.stroke()
     ctx.beginPath();ctx.moveTo(-15/k,0);ctx.lineTo(15/k,0);ctx.moveTo(0,-15/k);ctx.lineTo(0,15/k);ctx.stroke()
     if(tool==='scale')ctx.strokeRect(-280*z,-state.rig.proportion_metrics.total_height_px*z,560*z,state.rig.proportion_metrics.total_height_px*z)
   }
   ctx.restore()
   if(guides)viewer.overlay(ctx,v,v.cam,playing)
 }
 function pos(e){
   const r=$('stageCanvas').getBoundingClientRect()
   const point=[(e.clientX-r.left-viewport.left)/viewport.k,(e.clientY-r.top-viewport.top)/viewport.k]
   return viewport.cam?production.unproject(viewport.cam,...point):point
 }
 function local(e){
   const [x,y]=pos(e),[a,b,z]=rootAt(take)
   return [600+(x-a)/z*(production.facingAt(project(),frame).flip?-1:1),1035+(y-b)/z]
 }
 const canvas=$('stageCanvas')
 canvas.addEventListener('pointerdown',e=>{
   if(!sceneOn()||!viewport)return
   if(viewport.camera){e.stopImmediatePropagation();return}
   if(studioTools?.pointer(e,pos(e)))return
   const [x,y]=pos(e),[a,b]=rootAt(take)
   const handle=production.value(take.direction?.visible,frame,true,'hold')!==false&&Math.hypot(x-a,y-b)<18/(viewport.k*(viewport.cam?.z||1))
   if(tool==='pose'&&!handle)return
   e.stopImmediatePropagation()
   const hit=slots.findLastIndex((s,i)=>{
     if(production.value((i===active?take:s.t).direction?.visible,frame,true,'hold')===false)return false
     const [px,py,z]=rootAt(i===active?take:s.t)
     return Math.abs(x-px)<280*z&&y<=py+12&&y>=py-s.rig.proportion_metrics.total_height_px*z
   })
   if(!handle&&hit>=0&&hit!==active)selectSlot(hit)
   pause();drag={x,y,root:rootAt(take),save:true,scale:tool==='scale'&&!handle}
   canvas.setPointerCapture(e.pointerId)
 },true)
 canvas.addEventListener('pointermove',e=>{
   if(studioTools?.dragging()){studioTools.pointer(e,pos(e));return}
   if(!drag)return
   const [x,y]=pos(e),[a,b,z]=drag.root
   writeRoot(drag.scale?[null,null,z*Math.exp((drag.y-y)/300)]:[a+x-drag.x,b+y-drag.y],drag.save)
   drag.save=false
 },true)
 canvas.addEventListener('lostpointercapture',()=>{drag=null;studioTools?.end()})
 let ac
 const buffers=new Map()
 async function playScene(until=take.frames){
   const token=++playbackToken
   preparing=true;$('takePlay').textContent='Cancel'
   playbackNotice('Preparing playback…')
   try{await startSceneAudio(until,token)}
   catch(e){
    if(token!==playbackToken)return
    pause();playbackNotice('Playback failed · '+e.message)
    throw e
   }finally{if(token===playbackToken)preparing=false}
 }
 async function startSceneAudio(until,token){
   scoreUI?.stop();stash()
   ac??=new AudioContext()
   await ac.resume()
   const voices=slots.flatMap(s=>lines(s.t)).filter(l=>l.audio&&!l.silent&&l.offset<until&&l.offset+l.audioFrames>frame)
   for(const key of buffers.keys())if(!voices.some(l=>l.audio===key))buffers.delete(key)
   const decoded=await Promise.all(voices.map(l=>{
     if(!buffers.has(l.audio))buffers.set(l.audio,ac.decodeAudioData(Uint8Array.from(atob(l.audio),c=>c.charCodeAt(0)).buffer))
     return buffers.get(l.audio)
   }))
   if(token!==playbackToken)return
   let score=null,warning=''
   if(music&&!music.muted&&music.offset<until&&music.offset+music.frames>frame){
     playbackNotice('Preparing music…')
     let timer
     try{
       score=await Promise.race([musicBuffer(ac,music),new Promise((_,reject)=>{
         timer=setTimeout(()=>reject(Error('Music timed out')),8000)
       })])
     }catch(e){
       warning='Playing without music · press Play again to retry'
       if(token===playbackToken)status('Music unavailable. '+e.message)
     }finally{clearTimeout(timer)}
   }
   if(token!==playbackToken)return
   playbackNotice(warning||(!$('voiceNotes').hidden?'Dialogue is text only':''))

   start=ac.currentTime+.025-frame/fps
   if(score){
     const source=playScore(ac,music,score,slots.flatMap(s=>lines(s.t)),frame,until,start)
     if(source)sounds.push(source)
   }
   voices.forEach((l,i)=>{
     const node=ac.createBufferSource(),skip=Math.max(0,frame-l.offset),when=start+(l.offset+skip)/fps
     node.buffer=decoded[i]
     const gain=ac.createGain()
     gain.gain.value=(l.gain??100)/100
     node.connect(gain)
     let output=gain
     if(l.fadeIn&&skip<l.fadeIn){
       const a=ac.createGain();output.connect(a);output=a
       a.gain.setValueAtTime(skip/l.fadeIn,when)
       a.gain.linearRampToValueAtTime(1,when+(l.fadeIn-skip)/fps)
     }
     if(l.fadeOut){
       const a=ac.createGain();output.connect(a);output=a
       a.gain.setValueAtTime(Math.min(1,(l.audioFrames-skip)/l.fadeOut),when+Math.max(0,l.audioFrames-skip-l.fadeOut)/fps)
       a.gain.linearRampToValueAtTime(0,when+(l.audioFrames-skip)/fps)
     }
     output.connect(ac.destination)
     node.start(when,((l.audioIn||0)+skip)/fps,(Math.min(l.audioFrames,until-l.offset)-skip)/fps)
     sounds.push(node)
   })
   playing=true;$('takePlay').textContent='Pause'
   if(range)$('playClip').textContent='■ Stop'
 }
 async function loadScene(doc){
   if(doc.fps!==24||!Number.isInteger(doc.frames)||doc.frames<2||doc.frames>7200||!doc.actors?.length||doc.actors.length>12)throw Error('Invalid scene length or actor count')
   const cue=checkCue(doc.music,doc.frames)
   const decoded=new Set()
   for(const t of doc.actors){
     if(t.lines!=null&&!Array.isArray(t.lines))throw Error('Invalid recording list')
     for(const l of lines(t)){
      if(l.audioRef!=null){
       const ref=l.audioRef
       if(!Array.isArray(ref)||ref.length!==2||!ref.every(Number.isInteger))throw Error('Invalid audio reference')
       const owner=doc.actors[ref[0]]
       const source=owner&&lines(owner)[ref[1]]
       if(!decoded.has(source)||!source.audio||l.audio)throw Error('Missing original recording')
       l.audio=source.audio;delete l.audioRef
      }
      decoded.add(l)
     }
     t.frames=doc.frames;t.version=1;t.fps=fps;t.offset??=0;t.root??=initial();t.tracks??={};t.speech??={};t.peaks??=[];t.audioFrames??=0
     validate(t)
     if(!Number.isInteger(t.offset)||t.offset<0||t.offset>=doc.frames||t.offset+t.audioFrames>doc.frames)throw Error('Invalid dialogue offset')
     for(const k of ['x','y','scale'])for(const [f,v] of Object.entries(t.root[k]??={})){
       if(!Number.isInteger(+f)||+f<0||+f>=(t.motion?7200:doc.frames)||!Number.isFinite(v)||k==='scale'&&(v<.1||v>2))throw Error('Invalid transform')
     }
   }
   const next=[]
   for(const t of doc.actors)next.push({rig:await rigFor(t.base.character),t,history:[]})
   const ids=doc.actors.map(t=>t.uid).filter(Boolean)
   if(ids.length!==new Set(ids).size)throw Error('Duplicate actor identifier')
   if(doc.stage||doc.actors.some(a=>a.direction)){
     production.validate(doc.stage||{},next,api41)
     if(Object.keys(doc.stage?.sets||{}).some(k=>+k>=doc.frames))throw Error('Set cut beyond the scene')
     await production.loadSets(doc.stage,setLibrary.entries(),loadImg)
     await production.loadArt(doc.stage,loadImg)
   }
   if(doc.backdrop&&doc.backdrop!=='paper')await setLibrary.apply(doc.backdrop)
   else{state.backdrop='paper';$('bgSelect').value='paper'}
   if(!enabled)toggle(true)
   clips.reset();compact(false);$('detailKeys').hidden=true;$('keyDetails').classList.remove('active')
   stage=doc.stage||{};studioTools?.clear();motionFX.load(doc.fx)
   viewer.enable(true);slots=next;take=slots[0].t;music=cue;scoreUI?.sync(cue,false);frame=0;rootUndo=[];tool='move';channel.value='root'
   selectSlot(0,false)
 }
 function minimum(){
   stash()
   return Math.max(2,...Object.keys(stage.camera||{}).map(k=>+k+1),...Object.keys(stage.sets||{}).map(k=>+k+1),music?music.offset+music.frames:0,...slots.map(({t})=>Math.max(
     ...lines(t).map(l=>(l.offset||0)+Math.max(1,l.audioFrames||0)),
     t.motion?t.motion.start+t.motion.length:Math.max(1,...[...Object.values(t.root),...Object.values(t.tracks),...Object.values(t.performance||{})].flatMap(m=>Object.keys(m).map(n=>+n+1)))
   )))
 }
 $('keysHelp').onclick=()=>$('keysDialog').showModal()
 function shortcuts(e){
   if(castCleared){if(e.key==='Escape'&&!busy)emptyStage(false);return}
   const k=e.key.toLowerCase()
   if($('sets').open){
     if(['arrowleft','arrowright','arrowdown','arrowup'].includes(k)&&e.target.tagName!=='SELECT'&&!(e.target=== $('setSearch')&&e.target.value&&k.startsWith('arrow')&&['arrowleft','arrowright'].includes(k))){
       e.preventDefault()
       const items=[...$('setGrid').children],cols=Math.max(1,items.filter(i=>i.offsetTop===items[0].offsetTop).length)
       const i=items.indexOf(document.activeElement)
       items[i<0?0:Math.max(0,Math.min(items.length-1,i+({arrowleft:-1,arrowright:1,arrowup:-cols,arrowdown:cols})[k]))]?.focus()
     }
     return
   }
   if(document.querySelector('dialog[open]')||e.target.closest('dialog[open]')||e.target.matches('textarea,select,input:not([type=range]):not([type=checkbox]),[contenteditable]')||busy)return
   if(k==='f1'){e.preventDefault();window.focus();$('openGuide').click();return}
   if(k==='escape'&&viewer.shortcut(k)){e.preventDefault();return}
   if(studioTools?.hotkey(e))return
   if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&viewer.shortcut(k)){e.preventDefault();return}
   const ctrl=e.ctrlKey||e.metaKey
   if(ctrl&&k==='s')$('saveTake').click()
   else if(k==='/'&&!ctrl){
    if(shell.classList.contains('stageFocus'))$('stageFocus').click()
    if(uiOne('.left-panel').classList.contains('wideMotions'))$('foldCast').click()
    $('modeCast').click();$('castAll').click();$('castSearch').select()
   }
   else if(enabled&&e.altKey&&['arrowleft','arrowright'].includes(k))jump(k==='arrowright'?1:-1)
   else if(ctrl&&sceneOn()&&['z','y'].includes(k)&&($('detailKeys').hidden||e.target.closest('#clipDock,.clipTools')))clips.history(k==='z'&&!e.shiftKey)
   else if(ctrl&&k==='z'&&enabled)$('undoKey').click()
   else if(ctrl||e.altKey)return
   else if(k==='?')$('keysHelp').click()
   else if(k==='g')$('stageFocus').click()
   else if(k==='escape'&&(shell.classList.contains('stageFocus')||uiOne('.cleanPreview')))$('stageFocus').click()
   else if(k==='t'&&sceneOn())$('dockCompact').click()
   else if(k==='p'&&sceneOn())playRange()
   else if(k==='b')$('browseSets').click()
   else if(k==='['||k===']')setLibrary?.step(k==='['?-1:1)
   else if(k==='f')$('btnFlip').click()
   else if(k===' ')$(enabled?'takePlay':'btnPlay').click()
   else if(['w','s','q'].includes(k))setTool({w:'move',s:'scale',q:'pose'}[k])
   else if(!enabled)return
   else if(k==='i')$('insert').click()
   else if(k==='delete')$('removeKey').click()
   else if(k===','||k==='.')seek(frame+(k==='.'?1:-1)*(e.shiftKey?10:1))
   else if(k==='home'||k==='end')seek(k==='home'?0:take.frames-1)
   else if(!sceneOn())return
   else if(k==='tab')selectSlot((active+slots.length+(e.shiftKey?-1:1))%slots.length)
   else if(k==='pageup'||k==='pagedown')reorder(k==='pageup'?1:-1)
   else if(['arrowleft','arrowright','arrowup','arrowdown','+','=','-'].includes(k)){
     const [x,y,z]=rootAt(take),d=e.shiftKey?10:1
     if(k.startsWith('arrow'))writeRoot([x+d*((k==='arrowright')-(k==='arrowleft')),y+d*((k==='arrowdown')-(k==='arrowup'))])
     else writeRoot([null,null,z+(k==='-'?-1:1)*d*.01])
   }else return
   e.preventDefault()
 }
 document.addEventListener('keydown',shortcuts)
 async function putVoice(file,at,append=true){
   if(busy)throw Error('Timeline busy')
   busy=true
   try{await generate(file,{at,append})}finally{busy=false}
 }
 function entrance(){
   pause()
   startScene()
   if(take.motion)return status('Restore Full motion before adding an entrance.')
   if(Object.keys(take.root.x).some(k=>+k>0)||Object.keys(take.root.y).some(k=>+k>0)){
    status('Entrance needs a clear X and Y path. Existing keys kept.');return
   }
   const [x,y,z]=rootAt(take),dir=state.facingFlip?-1:1
   const length=Math.round(2.1*fps/state.speed)
   rootUndo.push([take.root,structuredClone(take.root),frame])
   take.frames=Math.max(take.frames,length+1)
   for(const [t,px,dy] of [[0,dir>0?-400*z:1280+400*z,0],[.37,x+dir*85,0],[.49,x-dir*36,0],[.6,x+dir*16,-32],[.68,x-dir*6,0],[.76,x,-9],[.83,x,0]]){
    const n=Math.round(t*length)
    take.root.x[n]=Math.max(-2560,Math.min(3840,px))
    take.root.y[n]=Math.max(-1440,y+dy)
   }
   channel.value='root';seek(0);$('takePlay').click()
 }
 return {assistant:{
  analyzeLine:async audio=>(await api({action:'analyze',audio,strength:1,hold:2,lead:1})).json(),
  sets:()=>setLibrary?.entries()||[],
  snapshot(){
   if(castCleared)throw Error('Choose an actor from Cast first.')
   if(busy||!state.rig)throw Error('Wait for the current task to finish.')
   if(scoreUI.pending())throw Error('Apply or revert the pending Music draft first.')
   if(state.mode==='manual'&&!enabled)throw Error('Press W to keep your pose in a scene first.')
   const source=saveProject()
   const doc=source.version===2?source:{version:2,fx:source.fx,fps,frames:take.frames,
     backdrop:state.backdrop.startsWith('/backdrops/')?state.backdrop:'paper',
     actors:[{...source,offset:0,root:initial(),audioFrames:take.audio?take.frames:0}]}
   if(source.version!==2)delete doc.actors[0].fx
   return structuredClone({doc,active,frame:enabled?frame:0})
  },
  async newActor(slug,frames,x){
   const rig=await rigFor(slug)
   return {version:1,fps,frames,root:initial(x,rig),offset:0,audioFrames:0,tracks:{},speech:{},peaks:[],audio:'',name:'',
    base:{character:slug,view:state.view,cycle:'idle_breathe',enable:(rig.props_catalog||[]).filter(p=>p.default_on).map(p=>p.key)}}
  },
  get empty(){return castCleared},
  async commit({doc,active:index,frame:at}){
   if(busy)throw Error('Wait for the current task to finish.')
   pause();busy=true
   const nodes=[document,...panels].map(d=>d.body)
   try{
    nodes.forEach(n=>n.inert=true)
    await loadScene(doc)
    if(index)selectSlot(index)
    seek(at)
   }finally{busy=false;nodes.forEach(n=>n.inert=false)}
  }
 },production:{
  read:()=>({actors:actorsNow(),active,take,stage,frame,busy,playing,tf:lastTfs}),
  ensure(){if(busy)throw Error('Finish the current render first.');startScene();identify()},
  editViewer:()=>viewer.edit(),pause,seek,refresh,loadScene,selectSlot,saveProject,play:()=>$('takePlay').click(),status,
  replace(data){
   stage=data.stage
   slots.forEach(({t},i)=>{
    const dest=i===active?take:t
    for(const key of ['direction','root','tracks','uid']){
     if(data.actors[i][key]===undefined)delete dest[key];else dest[key]=data.actors[i][key]
    }
   })
   stash();refresh()
  }
 },facing:()=>production.facingAt(project(),frame).flip,entrance,drawActive,changeAction,shortcuts,duration:()=>take.frames,
 setMusic(c){
  if(busy)throw Error('Wait for the current operation')
  pause();startScene()
  music=c
  if(c)take.frames=Math.max(take.frames,c.offset+c.frames)
  $('editor').hidden=false;compact(false)
  scoreUI.sync(c);showActors();refresh()
  status(c?'Score added. Drag the gold strip to move it.':'Score removed.')
 },saveVoiceProfile:v=>{if(take.voiceProfile)take.voiceProfile=v},playMix(seconds){take.frames=Math.min(7200,Math.max(take.frames,Math.ceil(seconds*fps/state.speed)));seek(0);$("takePlay").click()},putVoice,voiceInfo:()=>({profile:take.voiceProfile,at:enabled?frame:0,hasAudio:!!take.audio,number:clips.number(),replaceAt:clips.line().offset||0,after:Math.max(frame,...lines(take).map(l=>(l.offset||0)+(l.audioFrames||0))),actor:active}),get enabled(){return enabled},sample,tick,record,pause,refresh,toggle,pick,paint,sceneOn,local}
}

async function init() {
  if(typeof window==='undefined')return
  document.body.inert=true
  window.studioElement=ui
  setupLibrary()
  setupDialogFallbacks();
  setupCanvasDragging();

  const [catRes, libRes] = await Promise.all([fetch("/api/catalog"), fetch("/api/library")]);
  const catData = await catRes.json();
  state.catalog = catData.characters;
  state.library = await libRes.json();

  const ipFilter = ui("ipFilter");
  for (const option of ipFilter.options) {
    const count = state.catalog.filter(c => option.value === "ALL" || option.value === c.ip || (option.value==="Custom" && c.slug.startsWith("custom_"))).length;
    option.textContent += " (" + count + ")";
  }
  ui('castGroup').onchange=()=>{if(ui('castGroup').value==='support')ipFilter.value='MyLittleAsians';if(ui('castGroup').value==='animals')ipFilter.value='VanTich';ui('castSearch').value='';renderCharacterList()}
  ipFilter.addEventListener("change",()=>{ui('castGroup').value='';ui('castSearch').value='';renderCharacterList()});
  const findCast=ui('castSearch')
  findCast.oninput=()=>{renderCharacterList();ui('charList').scrollTop=0}
  ui('castAll').onclick=()=>{ipFilter.value='ALL';ui('castGroup').value='';renderCharacterList();findCast.focus()}
  renderPoseAndCycleLists();setupMotions();

  // View Switcher
  for (const btn of uiAll("[data-view]")) {
    btn.addEventListener("click", () => {
      state.view = btn.dataset.view;
      editor?.refresh()
      for (const b of uiAll("[data-view]")) {
        b.classList.toggle("active", b.dataset.view === state.view);
      }
      renderMinis();
      if (state.mode === "pose") {
        const p = state.library.poses.find((x) => x.id === state.activePoseId);
        if (p) applyPosePreset(p);
      } else {
        buildRightPanelForRig();
      }
    });
  }

  const bindToggle = (id, key, labelFn) => {
    const btn = ui(id);
    btn.addEventListener("click", () => {
      state[key] = !state[key];
      btn.classList.toggle("active", state[key]);
      btn.setAttribute("aria-pressed", String(state[key]));
      if (labelFn) btn.textContent = labelFn(state[key]);
    });
  };
  bindToggle("btnFlip", "facingFlip");
  bindToggle("btnWeld", "weldedMode", (on) => `Two-Pass Weld: ${on ? "ON" : "OFF"}`);
  bindToggle("btnXray", "xrayMode");
  bindToggle("btnOnion", "onionMode");
  bindToggle("btnTwos", "twosMode");

  await setupSets()

  ui("btnPlay").addEventListener("click", () => {
    if (state.mode !== "cycle") state.mode = "cycle";
    state.playing = !state.playing;
    ui("btnPlay").textContent = state.playing ? "Pause" : "Play";
    ui("activeModeTag").textContent = "CYCLE";
    highlightActiveButtons();
  });

  const phaseSl = ui("phaseSlider");
  syncSliderFill(phaseSl);
  phaseSl.addEventListener("input", () => {
    state.mode = "cycle";
    ui("activeModeTag").textContent = "CYCLE";
    highlightActiveButtons();
    state.playing = false;
    ui("btnPlay").textContent = "Play";
    state.phase = parseFloat(phaseSl.value) / 100;
    ui("phaseReadout").textContent = `${Math.round(state.phase * 100)}%`;
    syncSliderFill(phaseSl);
  });

  const speedSl = ui("speedSlider");
  syncSliderFill(speedSl);
  speedSl.addEventListener("input", () => {
    state.speed = parseFloat(speedSl.value);
    ui("speedReadout").textContent = `${state.speed.toFixed(1)}x`;
    syncSliderFill(speedSl);
  });

  ui("btnSpeakText").addEventListener("click", () => {
    if(editor?.sceneOn())return
    if(editor?.enabled)editor.toggle(false)
    const txt = ui("lipText").value.trim();
    if (!txt) return;
    state.speakingVisemes = textToVietnameseVisemes(txt);
    state.speakingTimer = 0;
  });

  ui("btnZeroJoints").addEventListener("click", () => {
    if(editor?.sceneOn())return
    if(editor?.enabled)editor.toggle(false)
    state.mode = "manual";
    state.playing = false;
    ui("btnPlay").textContent = "Play";
    state.foregroundArm = state.rearArm = undefined;
    state.scales = {};
    state.angles = {};
    state.hopPx = 0;
    state.hipShiftY = 0;
    ui("activeModeTag").textContent = "MANUAL";
    syncBoneSliderDisplays();
    highlightActiveButtons();
  });

  ui("btnResetView").addEventListener("click", () => {
    applyPosePreset(state.library.poses[0]);
  });

  ui("btnExportPng").addEventListener("click", exportPosePng);
  ui("btnExportSheet").addEventListener("click", exportWalkSpritesheet);
  ui("btnOpenQa").addEventListener("click", openRustQaDialog);

  await selectCharacter(state.activeSlug);
  production=await import('./performance.js')
  dynamics=await import('./dynamics.js')
  motionFX=dynamics.controls(ui,syncSliderFill)
  const score=await import('./music.js')
  editor=createEditor(await import('./timeline.js'),score)
  scoreUI=score.setupMusic(ui('musicPane'),editor,ui)
  const {setupCreator}=await import('./creator.js')
  const designer=setupCreator({state,editor,imgCache,loadImg,drawPuppetOnContext,samplePose,evaluateCycleState,renderCharacterList})
  const {setupVoice}=await import('./voice.js')
  setupVoice(state,editor)
  const {setupMic}=await import("./mic.js")
  setupMic(state,editor)
  const {setupDirect}=await import('./direct.js')
  studioTools=setupDirect(ui,editor.production,api41)
  const {setupArt}=await import('./art.js')
  window.launchArt=await setupArt(ui('openArt'),async a=>{
   if(['background','plane'].includes(a.slot))await studioTools.art(a)
   else{window.pendingArt=a;ui('openCreator').click()}
  },editor.production.status)
  const {workspace}=await import('./workspace.js')
  workspace({ui,uiOne,panels,editor,nextTick,renderMinis,scoreUI})
  setupGuide(ui)
  const {setupAssistant}=await import('./assistant.js')
  setupAssistant({ui,editor,state,designer,...editor.assistant})
  // Open a local export in a fresh Studio tab without replacing an unsaved scene.
  const projectPath=new URLSearchParams(location.search).get('project')
  if(projectPath&&/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.json$/.test(projectPath)){
    try{
      const r=await fetch('/exports/'+projectPath)
      if(!r.ok)throw Error('Local project unavailable.')
      const doc=await r.json()
      if(doc.version!==2)throw Error('Choose a saved scene project.')
      await editor.production.loadScene(doc)
      ui('cameraView').click()
      editor.production.status('Project loaded. Press Play take or Space to preview.')
    }catch(e){alert('Unable to open the project. '+e.message)}
  }
  document.body.inert=false
  highlightActiveButtons();
  nextTick();
}

const api41={sets:()=>setLibrary.entries(),state,imgCache,motionById,evaluateCycleState,samplePose,solveFK,drawPuppetOnContext,loadImg,connect:engine=>production=engine}
if(typeof window==='undefined')globalThis.puppetRenderer=api41
else init().catch(error=>{document.body.inert=false;console.error(error);alert('Studio could not start. '+error.message)})
