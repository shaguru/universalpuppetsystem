// Vạn Tích cutout art. All measurements are local to a joint, in model units.
const fs = require('node:fs'), path = require('node:path')
const {Resvg} = require('@resvg/resvg-js')
const {PNG} = require('pngjs')
const cast = [...require('./cast.json'),...require('./vantich.json'),...require('./mla.json'),...require('./support.json'),...require('./atlas.json'),...require('./neighbors.json')]
const root = path.resolve(__dirname,'../..'), puppets = path.join(root,'puppets')
const S=1.4, ink='#382337', dark='#2a1929', white='#fff9eb'
const colors={
  orchid:['#ff89bb','#e63c87','#a41d61'], mauve:['#ecd0e3','#b58da9','#835875'], indigo:['#9566c9','#5e3196','#33195b'],
  lilac:['#f4eaff','#b5a3ee','#7962be'], violet:['#a390db','#66599e','#3c2e61'],
  peach:['#ffcb91','#ff895a','#d94442'], mango:['#ffef9d','#ffcb54','#e2872e'],
  jet:['#51404a','#29232c','#151624'], cocoa:['#79503c','#40271f','#251a21'],
  tan:['#ffc995','#eea477','#c05d44'], honey:['#f9b677','#d98b52','#a24433'],
  copper:['#eaa16b','#c97a47','#8f4230'], coffee:['#c18149','#875035','#50302b'],
  amber:['#ffdf6a','#ffac22','#dd6212'], scarlet:['#ff6555','#d92b36','#861435'],
  aqua:['#5bd2c4','#238d8e','#16546b'], sage:['#b3d9ad','#80ad96','#44695f'],
  spruce:['#7baa97','#467769','#253d45'], denim:['#89b8dd','#537baa','#32486c'],
  sky:['#c0e1ff','#86b3dd','#486997'], ivory:['#fffef3','#ffefd0','#dab895'],
  linen:['#fffefa','#f4f0e9','#b8bfd1'], steel:['#f1f4f6','#a7b3bc','#515064'],
  khaki:['#e8cd8f','#b8935a','#715034'], wheat:['#ffe4a8','#d6ae80','#9b6144'],
  plum:['#ea81a4','#a53968','#602142'], mint:['#d9eed0','#a7cdae','#719e8c'],
  foil:['#ffffff','#d2d9e8','#7b889f'], flame:['#ffd226','#ff7e13','#f32d26'],
  skin:['#ffe6ca','#ffccab','#f19674'], sea:['#b5ffff','#70e4eb','#38adcd'],
  hair:['#704033','#422633','#281928'], blue:['#5685ff','#3159d7','#19378f'],
  azure:['#609dff','#3469ea','#233b9e'], orange:['#ffc34e','#ff8030','#ec442a'],
  gold:['#fff574','#ffce21','#f28a1d'], rose:['#ff92ac','#ff5284','#cd1754'],
  berry:['#ff6287','#e62554','#aa124b'], pearl:['#fffcef','#ffe0e8','#ffa5c2'],
  jade:['#67efbe','#22b88b','#027b6b'], fern:['#97dc57','#4ab53d','#19804a'],
  lime:['#bce351','#71c439','#398731'], red:['#ff7556','#fa393e','#b71438'],
  ice:['#d0fff9','#6ce1ed','#2ba6ca'], cream:['#ffffec','#ffebbe','#f6b07c']
}
Object.assign(colors,require('./colors.cjs').colors)
const defs='<defs>'+Object.entries(colors).map(([id,[a,b,c]])=>
  '<radialGradient id="'+id+'" cx="39%" cy="26%" r="81%"><stop stop-color="'+a+'"/><stop offset=".64" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></radialGradient>').join('')+Object.entries(colors).map(([id,[a,b,c]])=>
  '<linearGradient id="'+id+'L"><stop stop-color="'+c+'"/><stop offset=".23" stop-color="'+b+'"/><stop offset=".73" stop-color="'+b+'"/><stop offset="1" stop-color="'+a+'"/></linearGradient>').join('')+'</defs>'
const fill=c=>colors[c]||colors[c.slice(0,-1)]?'url(#'+c+')':c
const style=(c,w,edge)=>' fill="'+fill(c)+'" stroke="'+(w?edge:'none')+'" stroke-width="'+w+'"'
const P=(d,c,w=4,edge=ink)=>'<path d="'+d+'"'+style(c,w,edge)+'/>'
const L=(d,c=ink,w=3)=>P(d,'none',w,c)
const E=(x,y,rx,ry,c,w=0,edge=ink)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'"'+style(c,w,edge)+'/>'
const G=(s,transform='',opacity=1)=>'<g transform="'+transform+'" opacity="'+opacity+'">'+s+'</g>'
const at=(s,x,y,sx=1,sy=1)=>G(s,'translate('+x+' '+y+') scale('+sx+' '+sy+')')
const pair=s=>s+at(s,0,0,-1)
const glow=(d,w=5)=>G(L(d,'#ffffff',w),'',.52)
const shine=(x,y,r)=>E(x,y,r,r*.74,white)
const gem=(x,y,r,c='gold')=>E(x,y,r,r,c,3)+shine(x-r*.32,y-r*.43,r*.24)
const json=(p,obj)=>fs.writeFileSync(p,JSON.stringify(obj,null,2)+'\n')
const round=x=>Math.round(x*100)/100
const plus=([x,y],dx,dy)=>[round(x+dx*S),round(y+dy*S)]
const svg=(s,box,k=S)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+box.join(' ')+'" width="'+Math.round(box[2]*k)+'" height="'+Math.round(box[3]*k)+'" stroke-linecap="round" stroke-linejoin="round">'+defs+s+'</svg>'

// Parts in a weld group use the same ink silhouette and fill geometry.
// Other pieces retain internal contour strokes on the color pass.
function paint(dir,name,pivot,art,box,split=true){
  const [outline,color,outer,blend]=Array.isArray(art)?art:['',art]
  const render=s=>new Resvg(svg(s,box),{font:{loadSystemFonts:false}}).render()
  const full=render(outline+color), {width:w,height:h,pixels}=full
  let l=w,t=h,r=0,b=0
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(pixels[4*(y*w+x)+3]){
    l=Math.min(x,l); t=Math.min(y,t); r=Math.max(x,r); b=Math.max(y,b)
  }
  if(l<2||t<2||r>w-3||b>h-3||l>r)throw Error([dir,name,l,t,r,b,w,h].join(' '))
  l-=2;t-=2;r+=2;b+=2
  const asset={bbox:[Math.round(pivot[0]+box[0]*S+l),Math.round(pivot[1]+box[1]*S+t),r-l+1,b-t+1]}
  asset.pivot_local=pivot.map((v,i)=>round(v-asset.bbox[i]))
  function save(type,img){
    const out=new PNG({width:r-l+1,height:b-t+1})
    PNG.bitblt({width:w,height:h,data:PNG.sync.read(img.asPng()).data},out,l,t,out.width,out.height,0,0)
    asset[type]=name+(type==='composite'?'':'_'+type)+'.png'
    fs.writeFileSync(path.join(dir,asset[type]),PNG.sync.write(out))
  }
  save('composite',full)
  if(split){
    // For standalone clothing, separate the ink underlay from the painted detail.
    save('line',render(outline||'<g opacity="1">'+color.replace(/fill="(?!none)[^"]*"/g,'fill="'+ink+'"')+'</g>'))
    save('fill',render(color))
    if(outer)save('limb_ink',render(outer))
    if(blend)save('limb_blend',render(blend))
  }
  return asset
}

function portrait(id,q,layers){
  const sea=id===1, girl=[2,7,8,21].includes(id), skin=sea?'sea':id===11?'orchid':'skin'
  const faceX=q*(id===16?32:38), wide=({1:1.02,2:.97,8:.94,9:1.04,10:1,16:.96})[id]||1
  const across=s=>at(s,faceX,0,q?.82:1)
  const ear=P('M100 -79 C115 -116 159 -98 146 -60 Q135 -32 106 -43Z',skin)+
    L('M119 -68 Q131 -86 136 -70', '#de8069',4)
  const cheek=sea?'M-122 -115 C-125 -208 -69 -232 0 -232 C84 -232 125 -198 120 -104 C133 -32 99 6 0 6 C-97 6 -137 -28 -122 -115Z':
    girl?'M-114 -98 C-124 -198 -49 -218 0 -218 C59 -218 116 -179 113 -100 C143 -33 71 7 0 7 C-76 7 -140 -37 -114 -98Z':
    'M-118 -112 C-124 -201 -58 -229 0 -229 C86 -229 121 -179 118 -109 C138 -19 65 6 0 6 C-84 6 -144 -33 -118 -112Z'
  let base=sea?'':q?at(ear,1,-6,.9):pair(ear)
  base+=P(cheek,skin,4.5)+G(P('M-114 -56 C-77 12 80 8 114 -55 Q94 0 0 3 Q-87 2 -114 -56Z',sea?'#187cb0':'#de6c68',0),'',.26)
  if(q&&!sea)base+=at(P('M-97 -48 Q-117 -39 -125 -66 C-131 -106 -84 -110 -84 -80',skin,3.5)+L('M-114 -75 Q-101 -91 -96 -67','#dc8065',4),0,0)
  if(id===8)base+=at(pair(P('M111 -43 Q119 -63 131 -46 L136 -24 Q132 -12 111 -18 Q104 -20 111 -43Z','berry',3)+shine(117,-41,3)),q*14,0,q?.86:1)
  base+=across(pair(G(E(76,-56,23,11,sea?'#299ccf':'#ff6278'),' ',.42)+
    L('M67 -59 l-4 6 M77 -59 l-4 6 M87 -59 l-4 6',sea?'#379ec3':'#ef7475',2.5))+
    E(q*9,-63,10,8,sea?'#42b7ce':'#ee9878')+E(q*9,-66,10,7,skin)+shine(q*9-3,-68,2.6))
  const eyeX=id===1?47:id===9?46:id===16?44:41
  function eyes(s){
    return at(s,faceX-eyeX-(q?2:0),-92,q?1.08:1)+at(s,faceX+eyeX-(q?4:0),-92,q?-.83:-1)
  }
  const iris=sea?'#102448':dark, rad=girl?14:id===9?15:id===1?10:12
  const eye=E(0,0,rad,22,iris)+E(1,9,rad*.72,9,sea?'#214673':'#603541')+
    shine(-4,-10,4.8)+shine(5,9,2.3)+(girl?L('M-11 -10 Q-19 -12 -19 -17',iris,4):'')
  const eyeArt={
    open:eyes(id===16?G(eye,'rotate(-12)')+L('M-16 -21 L14 -13',iris,5):eye),half:eyes(E(0,6,12,11,iris)+L('M-16 -3 H15',iris,5)+shine(-4,3,3)),
    closed:eyes(L('M-15 1 Q-1 13 15 1',iris,5)),
    happy:eyes(L('M-16 5 C-11 -12 8 -13 14 4',iris,6)),
    shocked:eyes(E(0,0,19,26,white,3)+E(0,1,8,14,iris)+shine(-3,-6,3)),
    angry:eyes(P('M-14 -17 L14 -3 C12 29 -19 22 -14 -17Z',iris,0)+L('M-18 -18 L16 -4',iris,5)+shine(-6,-6,3))
  }
  const brow=(d,w)=>eyes(P(d,sea?'blue':'hair',w,dark))
  const browArt={
    neutral:brow(girl?'M-20 -34 Q-6 -53 17 -35 Q19 -28 13 -29 Q-2 -39 -16 -30 Q-22 -28 -20 -34Z':
      'M-26 -48 Q-25 -56 -15 -53 L21 -35 Q26 -24 14 -25 L-22 -36 Q-29 -38 -26 -48Z',2),
    sad:brow('M-21 -32 Q0 -35 15 -49 Q23 -52 21 -41 Q6 -26 -20 -26Z',2),
    angry:brow('M-26 -45 Q-22 -53 -15 -50 L23 -26 Q28 -14 12 -18 L-21 -31 Q-32 -36 -26 -45Z',2)
  }
  const mouth=s=>at(s,faceX+q*7,-37)
  const laugh=P('M-30 -6 Q-31 -15 -20 -12 Q0 -9 22 -12 Q33 -13 30 -4 C25 31 -21 33 -30 -6Z','#82203d',3.5)+
    P('M-19 11 Q-4 0 19 10 Q1 27 -19 11Z','#ff7276',0)+
    P('M-24 -9 Q0 -6 25 -9 L21 -3 Q0 1 -21 -3Z',white,0)
  const mouthArt={
    rest:sea?L('M-5 -7 Q7 -9 4 -2 Q-2 0 4 2 Q9 9 -6 7',iris,3.6):(id===2||id===9)?at(laugh,0,0,.88,.85):L('M-19 -4 Q0 13 19 -4',ink,4),
    smile:at(laugh,0,-1,girl?1.05:.94,.99), a:at(laugh,0,-2,.7,1.12),
    ei:P('M-26 -7 Q-3 0 26 -7 Q25 13 2 12 Q-22 12 -26 -7Z',white,3),
    o:E(0,0,13,16,'#8b2546',3)+E(0,8,8,5,'#ff7e82'), u:E(0,2,7,8,'#8d2947',3),
    fv:P('M-18 -5 Q-1 -9 19 -4 Q7 15 -10 6Z',white,3)+L('M-7 6 Q-4 -1 12 4',ink,3),
    shout:at(laugh,0,-4,1.35,1.32), frown:L('M-20 6 Q0 -11 20 6',ink,4)
  }
  const layer=layers||gear(id,q)
  const adapt=s=>at(s,0,0,wide*(q?.95:1))
  return {head_base:adapt(base),...Object.fromEntries(Object.entries(layer).map(([k,v])=>[k,adapt(v)])),
    switches:{eye:eyeArt,brow:browArt,mouth:Object.fromEntries(Object.entries(mouthArt).map(([k,v])=>[k,mouth(v)]))}}
}

// The face turns inside the silhouette. The far side foreshortens and the
// crest, hair part and helmet plate move toward the leading cheek.
function gear(id,q){
  const center=(s,x=0)=>at(s,x+q*39,0,q?.93:1)
  const cap=P('M-127 -92 C-169 -302 168 -302 127 -92 L116 -77 Q117 -191 0 -190 Q-109 -192 -113 -72Z','hair')
  if(id===1){
    const fin=P('M110 -94 C122 -135 175 -183 186 -149 Q196 -125 168 -94 C183 -81 162 -59 149 -54 Q151 -27 115 -31 Q100 -39 110 -94Z','orange')+
      L('M122 -71 Q142 -104 168 -124 M128 -60 Q147 -68 168 -94 M128 -45 L149 -54','#d44326',3)+glow('M144 -134 Q161 -156 172 -148')
    const helm=P(q?'M-129 -99 C-168 -306 140 -320 130 -136 Q106 -197 48 -147 Q-23 -191 -129 -99Z':
      'M-127 -123 C-165 -290 160 -292 127 -123 Q101 -206 0 -146 Q-95 -204 -127 -123Z','blue')+
      L(q?'M-124 -138 Q-71 -203 47 -163 Q92 -205 128 -161':'M-124 -157 Q-89 -215 0 -163 Q82 -214 124 -159','#20358e',5)+glow('M-104 -195 Q-83 -224 -56 -224',6)
    const plume=P('M-5 -166 C-24 -186 -85 -273 -37 -320 C0 -357 72 -332 54 -256 Q47 -210 4 -166 Q-1 -161 -5 -166Z','orange',5)+
      P('M-5 -176 Q-26 -239 9 -295 Q-13 -234 3 -176Z','#e85426',0)+glow('M-37 -263 Q-44 -302 -10 -317',9)+shine(-36,-245,5)
    return {headgear:helm+center(plume)+at(fin,q*34,0,q?.72:1)+at(fin,q*22,0,q?-1.22:-1)}
  }
  if(id===2||id===8){
    const back=P('M-145 -66 C-207 -179 -112 -241 -9 -239 C98 -249 191 -174 145 -67 C170 -9 206 -6 178 54 Q168 81 142 91 C146 144 70 165 0 144 C-49 171 -134 147 -140 111 C-202 97 -206 32 -178 9 Q-165 -17 -145 -66Z','hair',5)+
      L('M-141 111 Q-106 117 -89 86 M142 91 Q107 93 103 73','#281827',5)+glow('M-171 22 Q-188 46 -175 65',6)
    const fringe=P('M22 -181 C-8 -155 -121 -69 -155 -104 C-202 -160 -112 -240 -14 -237 Q24 -241 34 -218 C80 -240 175 -184 154 -113 Q128 -66 82 -108 Q45 -134 22 -181Z','hair',4.7)+
      P('M-151 -139 Q-136 -201 -43 -216 Q-92 -198 -113 -165Z','#825049',0)+L('M22 -180 Q37 -196 34 -218','#271723',4)+
      glow('M-131 -170 Q-116 -189 -92 -196 M76 -199 Q104 -191 118 -174',7)
    const hair_front=at(fringe,q*23,id===8?-3:-5,q?.94:1)
    const crown=P('M-40 -218 C-127 -248 -68 -349 0 -291 C57 -348 126 -259 45 -217Z','gold',5)+
      L('M1 -290 Q10 -278 9 -267','#ef8716',4)+
      P('M-60 -223 C-58 -251 57 -252 62 -224 Q65 -209 50 -210 Q2 -224 -45 -209 Q-61 -202 -60 -223Z','gold')+
      glow('M-61 -272 Q-57 -295 -37 -291 M34 -291 Q53 -294 60 -277',8)+shine(-56,-257,4)
    let hat=''
    for(let i=0;i<2;i++)hat+=at(P('M-6 -198 Q98 -184 142 -222 C187 -249 215 -161 150 -149 Q87 -134 -6 -198Z',i?'gold':'jade')+
      glow('M148 -208 Q163 -219 170 -205'),q*-11,-11-i*43)
    hat+=P('M-157 -137 C-149 -228 -77 -271 8 -266 C69 -263 52 -279 35 -282 C5 -285 21 -339 71 -316 C143 -286 126 -210 80 -216 Q153 -194 151 -123 Q111 -196 -12 -177 Q-98 -190 -157 -137Z','rose',5)+
      P('M-151 -145 Q-69 -239 59 -206 Q127 -187 146 -135 Q112 -182 -13 -175 Q-86 -188 -151 -145Z','berry',0)+
      glow('M-109 -211 Q-75 -246 -26 -246 M43 -303 Q65 -309 82 -287',7)
    const bird=pair(E(46,-221,9,14,dark)+shine(44,-226,3))+
      P('M-40 -191 Q-40 -233 0 -233 Q33 -231 43 -192 Q42 -182 29 -183 C14 -188 13 -159 0 -160 C-16 -160 -16 -188 -31 -182 Q-42 -181 -40 -191Z','gold')+
      shine(-11,-216,8)
    return {hair_back:at(back,-q*46,0),hair_front,headgear:id===2?center(crown):hat+center(bird,-6)}
  }
  if(id===9){
    const plume=['orange','gold','red'].map((c,i)=>at(P('M-90 -63 C-186 -20 -208 -92 -183 -124 C-167 -143 -153 -99 -97 -117Z',c)+
      glow('M-180 -97 Q-183 -81 -164 -74'),q*-14,0-i*43,1+i*.047)).join('')
    const hood=P('M-127 -89 C-161 -158 -116 -261 -12 -267 Q142 -275 127 -91 Q99 -175 12 -176 Q-87 -181 -127 -89Z','fern',5)+
      P('M-124 -105 Q-88 -215 17 -201 Q102 -196 124 -100 Q92 -177 10 -173 Q-86 -176 -124 -105Z','#277744',0)+
      glow('M-100 -178 Q-85 -206 -57 -217',6)
    const dragon=pair(P('M34 -232 C31 -323 118 -306 101 -227 Q95 -206 70 -212Z','fern')+E(68,-256,19,24,white,3)+E(64,-251,12,17,dark)+shine(60,-259,4))+
      pair(P('M18 -186 Q26 -122 47 -173 L49 -193Z',white,3))+
      P('M-69 -210 Q-63 -245 -33 -251 C-40 -281 -11 -286 0 -265 Q27 -293 35 -252 C68 -247 87 -192 53 -180 Q-5 -160 -54 -182 Q-73 -188 -69 -210Z','fern')+
      pair(E(18,-256,6,9,'#215238')+E(46,-204,9,5,'#88d439'))+glow('M-47 -226 Q-36 -241 -14 -238',6)
    return {hair_back:at(plume,0,-16)+at(P('M-114 -65 C-166 -3 -124 25 -88 19 Q-64 45 43 24 Q120 42 105 -61Z','hair'),-q*32,0),
      headgear:cap+hood+at(dragon,q?66:13,0,q?.92:1)}
  }
  if(id===10){
    const tufts=P('M-74 -155 C-184 -110 -163 -167 -131 -189 C-192 -178 -140 -261 -89 -239 Q-60 -222 -57 -201Z','red')+
        L('M-131 -189 Q-102 -190 -94 -175','#a41837',4)+glow('M-140 -207 Q-125 -228 -108 -221',6)
    const feather=P('M-6 -194 C-94 -298 -15 -388 33 -311 C98 -345 99 -244 40 -196Z','red',5)+
        L('M33 -310 Q39 -298 37 -282','#c71738',4)+glow('M-32 -286 Q-29 -319 -6 -318',8)
    return {hair_front:cap,headgear:at(tufts,-q*12,0)+center(feather,23)+
      P('M-131 -106 C-183 -255 164 -261 132 -106 Q61 -218 -105 -133 L-123 -100Z','lime',4.5)+glow('M-107 -163 Q-81 -190 -21 -192',7)}
  }
  const pony=P('M29 -232 C32 -325 149 -346 192 -272 C219 -234 233 -287 241 -243 C250 -182 176 -126 102 -163Z','hair',5)+
    P('M46 -262 Q113 -281 144 -191 L116 -181 L49 -228Z','orange')+glow('M95 -293 Q134 -308 162 -279',8)
  const helmet=P('M-116 -32 C-180 -169 -111 -275 0 -274 C118 -274 174 -167 117 -31 L103 -35 Q129 -173 42 -182 Q6 -189 -48 -178 Q-120 -165 -104 -33Z','azure',5)+
    glow('M-105 -198 Q-82 -233 -56 -238',7)
  const plate=P('M-28 -174 C-117 -185 -79 -279 1 -276 C95 -275 110 -194 29 -173 C32 -139 -31 -138 -28 -174Z','azure')+gem(1,-224,30,'orange')+glow('M-54 -231 Q-48 -250 -27 -254')
  const pad=P('M106 -130 Q146 -169 166 -130 L160 -63 Q155 -29 109 -33 Q97 -50 106 -130Z','ice')+
    L('M114 -130 L151 -140 L143 -65 L112 -47','#3198bb',3)+glow('M120 -117 L140 -124',6)
  return {hair_back:q?at(pony,0,0,-1):pony,headgear:helmet+center(plate)+at(pad,q*39,0,q?.71:1)+at(pad,48*q,0,q?-1.44:-1)}
}

// Waist origin. The costume front covers the thigh roots through the stride.
function costume(id,q){
  const skin=id===1?'sea':'skin'
  const center=s=>at(s,q*24,0,q?.93:1)
  const bib='M-95 0 C-94 -34 -77 -69 -63 -104 C-47 -147 46 -147 63 -104 C76 -70 94 -34 95 0 Q4 33 -95 0Z'
  const bodyInk=P(bib,ink,8)
  let torso=P(bib,id===2?'pearl':id===8?'jade':skin,0)
  if(id===1)torso+=P('M-87 -11 Q-39 -34 36 -119 L63 -90 Q16 -28 -52 6Z','orange')+
    G(P('M-23 -23 H23 V23 H-23Z','gold',3)+P('M-14 -14 H14 V14 H-14Z','#ffad21',2,'#fff78d'),'translate('+(16+q*13)+' -74) rotate(-42)')
  if(id===2)torso+=center(P('M-61 -108 L-40 -117 L12 -63 L49 -120 L63 -90 L-8 11 L-39 5 L-6 -42Z','rose',3)+
    L('M-6 -42 L13 -64','#9e2042',3)+L('M63 -66 L6 0','#f295a7',3))
  if(id===8)torso+=P('M-62 -116 Q2 -73 67 -118 Q67 -76 6 -64 Q-52 -72 -62 -116Z','rose')+
    L('M-46 -98 Q7 -69 50 -98','#ae154e',3)
  if([9,10,16].includes(id))torso+=center(E(0,-22,7,8,'#e68d65')+E(0,-19,7,6,'skin')+glow('M-20 -50 Q-6 -57 7 -54'))
  if(id===9)torso+=P('M-72 -120 Q0 -87 69 -121 Q76 -78 1 -80 Q-69 -79 -72 -120Z','fern')+center(gem(0,-86,16,'lime'))
  if(id===10)torso+=pair(P('M45 -81 Q67 -56 73 -9 L53 -4 Q51 -51 34 -78Z','lime',3)+gem(43,-80,17))
  if(id===16)torso+=P('M-54 -121 Q-14 -93 54 -121 Q60 -92 67 -48 Q2 -38 -67 -49Z','azure')+
    center(pair(L('M4 -68 V-76 H31 V-64 M10 -63 V-55 H48','#ff9023',9)))
  const belt=({1:'orange',2:'berry',8:'gold',9:'red',10:'lime',16:'azure'})[id]
  let hip=P('M-91 -8 L90 -8 Q91 42 0 72 Q-77 43 -91 -8Z',id===1?'blue':belt)
  if(id===2){
    hip=P('M-80 -6 Q-148 61 -133 106 Q-125 134 0 127 Q134 135 134 94 Q133 42 80 -6Z','berry')+
      pair(P('M0 6 L80 -5 Q133 36 146 94 C158 140 22 102 0 6Z','rose')+
        L('M14 40 Q78 104 140 96','#ff9ab3',5)+glow('M76 24 Q94 41 95 56',5))
  }
  if(id===8){
    hip=P('M-78 -9 C-121 38 -188 105 -116 117 Q0 137 116 117 C188 102 121 38 78 -9Z','jade',4.5)+
      pair(P('M54 3 Q68 55 114 66 Q123 56 77 4Z','gold',3))+
      center(P('M-35 1 Q-118 122 -50 124 Q20 131 63 120 Q92 104 32 1Z','gold',3)+
      P('M-14 3 Q-34 76 -22 126 Q6 133 32 125 Q37 81 13 3Z','rose',3))
  }
  if(id===9)hip+=center(P('M-40 4 L42 4 L47 112 Q0 135 -47 111Z','red')+P('M-20 6 L21 6 L22 120 Q0 127 -22 120Z','gold',2))
  if(id===10)hip+=center(P('M-40 9 L42 9 L25 89 L1 109 L-24 92Z','lime'))
  if(id===16)hip+=center(P('M-65 2 L65 2 L60 59 Q0 99 -60 59Z','blue')+L('M-50 10 L-48 50 Q1 80 48 50 L50 10','#ff962b',6))
  hip+=P(id===10?'M-89 -26 Q0 18 89 -26 Q101 -21 96 6 Q0 64 -96 6 Q-104 -14 -89 -26Z':
    'M-91 -18 Q0 -6 91 -18 Q101 -15 97 12 Q0 32 -97 12 Q-103 -12 -91 -18Z',belt,4)+
    (id===10?glow('M-67 -5 Q-43 8 -26 9'):glow('M-77 -7 Q-50 -4 -22 -4',4))
  let back_acc
  if(id===9)back_acc=at(P('M-61 -112 Q-89 -21 -174 58 Q-204 101 -147 103 Q-123 139 -73 118 Q-17 150 14 119 Q82 149 117 110 Q173 116 176 74 Q98 -6 58 -113Z','fern',5)+
    L('M-148 102 Q-105 55 -96 6 M-73 118 L-37 55 M117 110 Q76 51 74 12','#27743c',5),q*-54,0,q?1.07:1.21)
  if(id===8)back_acc=at(pair(P('M73 -5 C132 -117 214 -45 151 3 C175 14 136 60 90 36Z','cream')+
    L('M151 3 Q122 16 97 10','#ce8c6a',3)+shine(146,-34,10)),q*-49,0,q?1.06:1.18)
  const shape=s=>at(s,0,0,(q?.93:1)*({1:1.03,2:1,8:.95,9:1.14,10:1.09,16:1})[id])
  return {torso:[shape(bodyInk),shape(torso)],hip:shape(hip),back_acc}
}

// Bone silhouettes use a shared interior disk at each socket. Small garment
// details sit in the color layer, clear of the next part's weld region.
function limb(id,side,q,m){
  const skin=m?.skin||(id===1?'sea':'skin'), dress=!m&&id===2, wing=!m&&id===8
  const band=({1:'blue',2:'rose',8:'rose',9:'fern',10:'red',16:'azure'})[id]
  const boot=wing?'jade':dress?'skin':band
  const mirror=s=>at(s,0,0,side)
  function cut(d,c,deco='',sign=side){
    return [at(P(d,ink,8),0,0,sign),at(P(d,c+'L',0)+deco,0,0,sign)]
  }
  const profile=m?.sleeveShape || (dress?'M-30 0 C-30 -40 30 -40 30 0 Q37 31 38 65 A38 38 0 0 1 -38 65Z':
    'M-30 0 C-30 -40 30 -40 30 0 Q35 29 30 65 A30 30 0 0 1 -30 65Z')
  const upper=m?m.sleeve(profile,cut,side):cut(profile,dress?'pearl':skin,
    wing?P('M-30 0 C-30 -40 30 -40 30 0 L32 26 Q0 35 -30 26Z','jade',0)+L('M-30 26 Q0 35 32 26',ink,3):glow('M21 12 Q24 22 23 30'))
  // Full ink below the torso. Fade in a second contour toward the elbow
  // so a crossed arm still reads clearly against the costume.
  upper.push('<defs><linearGradient id="fade" x1="0" x2="0" y1="0" y2="1"><stop offset=".38" stop-color="'+ink+'" stop-opacity="0"/><stop offset=".63" stop-color="'+ink+'"/></linearGradient></defs>'+
    mirror(P(profile,'url(#fade)',8,'url(#fade)')))
  // The full fill supports the shoulder from behind. Over the chest the
  // same color comes in gradually, preserving the sash and collar details.
  const radius=q?74:51, solid=id===16?.98:q?.94:.74
  const feather='<radialGradient id="soft" gradientUnits="userSpaceOnUse" cx="0" cy="47" r="'+radius+'"><stop offset="'+solid+'" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>'
  upper.push('<defs>'+feather+'<mask maskUnits="userSpaceOnUse" id="shoulder" x="-65" y="-50" width="130" height="165"><rect x="-65" y="-50" width="130" height="165" fill="url(#soft)"/><rect x="-65" y="38" width="130" height="78" fill="white"/></mask></defs><g mask="url(#shoulder)">'+upper[1]+'</g>')
  const fore=m?m.cuff(cut,side):cut(dress?'M-38 0 A38 38 0 0 1 38 0 L55 50 Q58 66 38 68 L-39 68 Q-55 65 -52 48Z':
    'M-30 0 A30 30 0 0 1 30 0 Q34 24 24 52 A24 24 0 0 1 -24 52Z',dress?'pearl':skin)
  const cuff=m?'':dress?P('M-49 31 Q0 41 48 31 Q62 50 51 65 Q3 79 -51 65 Q-60 51 -49 31Z','rose',4)+
    P('M-47 60 Q0 46 47 60 Q19 81 -47 60Z','#952149',2):P('M-32 6 Q-5 12 32 6 Q36 28 29 47 Q0 53 -29 47 Q-36 28 -32 6Z',band,3.5)+
    (id===16?L('M-32 14 Q0 20 32 14 M-30 39 Q0 45 30 39','#ff9f2e',4):glow('M22 16 L20 26',4))
  if(!m)fore[1]+=mirror(cuff)
  const hands={}
  const palm='M-24 0 A24 24 0 0 1 24 0 '
  // Open palms face the viewer at full extension. Thumb leads on the upper edge.
  hands.open=cut(palm+'Q33 22 24 43 Q20 50 13 48 Q8 59 0 54 Q-10 61 -16 51 Q-26 51 -24 34 C-38 47 -48 31 -34 16Z',skin,
    L('M-24 34 Q-20 26 -12 25 M-16 51 L-15 41 M0 54 V44 M13 48 L14 39',skin==='sea'?'#339abb':skin==='copper'?'#944431':'#cb765e',2.5)+shine(12,15,4),-side)
  hands.fist=cut(palm+'C40 16 35 51 17 53 Q-12 63 -28 42 Q-45 10 -24 0Z',skin,
    L('M-31 17 Q6 9 -7 27 Q-12 31 -22 31 M-9 47 L-8 38 M7 49 L8 40',ink,3)+shine(18,16,5),-side)
  hands.grip=cut(palm+'Q35 11 31 35 Q30 54 11 52 Q-18 58 -29 42 Q-40 16 -24 0Z',skin,
    L('M-29 12 Q0 6 0 22 Q-3 32 -20 28 M-26 40 L-6 40 M13 47 L15 37',ink,3),-side)
  hands.point=cut(palm+'Q34 13 31 33 Q30 45 20 44 Q15 56 5 50 Q-1 57 -9 49 L-9 78 C-9 93 -29 92 -29 77 L-29 35 C-44 31 -41 13 -24 0Z',skin,
    L('M-9 49 L-9 37 M5 50 L5 39 M20 44 L19 35 M-29 35 Q-15 36 -11 23 Q-9 16 -20 15',ink,2.7)+shine(-19,71,3),-side)
  if(m)return {upper,fore,hands:m.hands?m.hands(cut,side):hands,...m.legs(cut,side)}
  const thigh=cut('M-42 0 C-40 -54 39 -60 42 -2 Q53 23 43 54 A43 43 0 0 1 -43 54Z',id===1?'blue':skin,
    id===1?P('M-42 17 Q0 -2 45 17 L43 57 L-42 55Z','seaL',0)+L('M-42 17 Q0 -2 45 17',ink,3):glow('M33 17 L34 25',5))
  const shin=cut('M-43 0 A43 43 0 0 1 43 0 Q46 25 41 50 A41 38 0 0 1 -41 50Z',id===1?'sea':skin,
    dress?'':P('M-47 3 Q-1 -6 47 3 L44 53 L-43 54Z',boot+'L',3)+
      (id===16?L('M-44 10 Q0 2 44 10 M-12 9 V16 H12 V9','#ff9429',6):L('M-40 9 Q0 5 40 9','#ffffff65',4)))
  const foot=cut('M-43 0 C-42 -51 35 -51 46 -9 C67 1 75 32 54 36 C29 41 -23 39 -40 36 Q-56 33 -43 0Z',boot,
    glow('M23 -6 Q42 -10 51 5',7)+G(P('M-45 25 Q-4 34 64 24 Q62 40 0 38 Q-45 39 -45 25Z',id===16?'#ff9a35':ink,0),'',id===16?1:.18),q?1:side)
  return {upper,fore,hands,thigh,shin,foot}
}

const extraOffsets={
  gag_water_puddle:[258,56],gag_fa_cloud:[103,588],gag_rich_sparkles:[258,168],
  gag_cctv_radar:[219,535],gag_dragon_wave:[268,77],gag_face_mask:[206,117],
  gag_mecha_aura:[252,881],prop_trident:[290,161],prop_blossom:[59,152],
  prop_egg_pouch:[69,57],prop_dragon_pearl:[57,91],prop_mountain:[87,132],prop_bamboo_staff:[226,124]
}
function extra(dir,key,piv){
  const composite=(key.startsWith('gag')?'z7_':'z6_')+key+'.png'
  const src=path.join(__dirname,'extras',composite)
  const {width,height}=PNG.sync.read(fs.readFileSync(src))
  fs.copyFileSync(src,path.join(dir,composite))
  const [x,y]=extraOffsets[key]||cast.find(c=>c.props_catalog[0]?.key===key).propPivot
  return {composite,bbox:[round(piv[0]-x),round(piv[1]-y),width,height].map(Math.round),pivot_local:[x,y]}
}
const ground=[600,1035]
const makeMla=require('./mla.cjs')({P,L,E,G,at,pair,glow,shine,gem,ink,dark,white,colors})
const makeVT=require('./vantich.cjs')({P,L,E,G,at,pair,glow,shine,gem,ink,dark,white,portrait})
const newSlugs=new Set(require('./vantich.json').map(c=>c.slug))
const ensemble=require('./ensemble.cjs')({P,L,E,G,at,pair,glow,shine,gem,ink,dark,white,colors,portrait,mla:makeMla})
const accessory=require('./story_props.cjs')({P,L,E,G,at,pair,glow,shine,gem,ink,white,mla:makeMla})
function layout(c,q){
  const m=c.design?ensemble(c,q):c.ip==='MyLittleAsians'?makeMla(Number(c.id.slice(-2))+(c.id.startsWith('MLAS')?100:0),q):newSlugs.has(c.slug)?makeVT(+c.id,q):null
  if(c.design&&c.props_catalog.length)m.prop=accessory(c)
  const waist=plus(ground,0,-(m?.legHeight||181)),neck=plus(waist,m?.neckX||0,-(m?.height||111))
  return {waist,neck,m}
}
function buildView(c,view,work){
  const q=+(view==='three_quarter'),id=+c.id,dir=path.join(work,view)
  const {waist,neck,m}=layout(c,q)
  fs.mkdirSync(dir,{recursive:true})
  const bones={},switches={},gags={},draw_order=[]
  const headBox=c.design?[-350,-430,700,640]:[-300,-405,600,605],bodyBox=[-270,-255,540,490],armBox=m?.hands?[-150,-100,300,310]:[-95,-65,190,220],legBox=[-90,-65,180,215]
  function add(name,parent,pivot,tip,socket,end,art,zone,box,limit=0,weld=null){
    const sprite=art.composite?art:paint(dir,'z'+zone+'_'+name,pivot,art,box)
    bones[name]={id:name,parent,pivot_canvas:pivot,tip_canvas:tip,
      length:round(Math.hypot(tip[0]-pivot[0],tip[1]-pivot[1])),rest_angle_deg:0,
      socket_radius:round(socket*S),distal_radius:round(end*S),weld_group:weld,sprite}
    if(limit)bones[name].angle_limits_deg=[-limit,limit]
  }
  const clothes=m?.clothes||costume(id,q),head=m?.head||portrait(id,q)
  add('hip',null,waist,plus(waist,0,50),13,13,clothes.hip,2,bodyBox,25)
  add('torso','hip',waist,neck,13,25,clothes.torso,2,bodyBox,40)
  add('head_base','torso',neck,plus(neck,0,-224),25,0,head.head_base,1,headBox,45)
  for(const key of ['hair_back','hair_front','headgear'])if(head[key])add(key,'head_base',neck,neck,0,0,c.look&&key==='headgear'?paint(dir,'z1_headgear',neck,head[key],headBox,false):head[key],1,headBox)
  if(m?.tail){
      const pin=plus(waist,...m.tail.pin)
      add('tail','hip',pin,plus(pin,-86,10),12,0,m.tail.art,2,[-245,-255,470,510],58)
    }
    if(m?.trunk){
      const pin=plus(neck,...m.trunk.pin)
      add('trunk','head_base',pin,plus(pin,-22,120),18,0,m.trunk.art,1,[-220,-115,405,390],55)
    }
    if(clothes.back_acc)add('back_acc','torso',waist,waist,0,0,clothes.back_acc,2,c.design?[-365,-290,730,560]:bodyBox)
  for(const [key,variants] of Object.entries(head.switches)){
    const sw=switches[key]={attach_bone:'head_base',default:key+'_'+({eye:'open',brow:'neutral',mouth:'rest'})[key],variants:{}}
    for(const [v,s] of Object.entries(variants)){
      const tag=key+'_'+v, art=m?s:at(s,0,0,({1:1.02,2:.97,8:.94,9:1.04,10:1,16:.96})[id]*(q?.95:1))
      sw.variants[tag]=paint(dir,(key==='mouth'?'z5_':'z1_')+tag,neck,art,[-190,-195,380,265],false)
    }
  }
  require('./speech.cjs')(dir,{switches})
  const arms={},legs={}
  for(const side of [-1,1]){
    const k=side<0?'l':'r',a='arm_'+k,l='leg_'+k
    const part=limb(id,side,q,m),el=c.kind==='quadruped'?34:!m&&id===2?38:30
    const shoulder=m?.shoulderAt?plus(waist,...m.shoulderAt(side)):plus(waist,side*(m?.shoulder||(q?54:({1:70,2:67,8:64,9:79,10:76,16:69})[id])),m?32-m.height:-78), elbow=plus(shoulder,0,m?.arm||65),wrist=plus(elbow,0,m?.fore||52)
    const thigh=m?.hipAt?plus(waist,...m.hipAt(side)):plus(waist,side*(m?.hip||(q?41:({1:52,2:45,8:46,9:56,10:54,16:51})[id])),36),knee=plus(thigh,0,m?.thigh||54),ankle=plus(knee,0,m?.shin||50)
    const hand='hand_'+k
    add('arm_upper_'+k,'torso',shoulder,elbow,c.kind==='quadruped'?37:30,el,part.upper,3,armBox,170,a)
    add('arm_fore_'+k,'arm_upper_'+k,elbow,wrist,el,c.kind==='quadruped'?36:24,part.fore,3,armBox,145,a)
    const sw=switches[hand]={attach_bone:hand,default:'hand_open',weld_group:a,variants:{}}
    for(const [v,s] of Object.entries(part.hands))sw.variants['hand_'+v]=paint(dir,'z3_hand_'+v+'_'+k,wrist,s,armBox)
    add(hand,'arm_fore_'+k,wrist,plus(wrist,0,c.kind==='quadruped'?41:50),c.kind==='quadruped'?36:24,0,sw.variants.hand_open,3,armBox,100,a)
    const kr=m?.kneeRadius||(m?.height>160?34:43),ar=m?.ankleRadius||(m?.height>160?29:37)
    add('leg_upper_'+k,'hip',thigh,knee,m?.legRadius||(kr===34?33:41),kr,part.thigh,4,legBox,105,l)
    add('leg_lower_'+k,'leg_upper_'+k,knee,ankle,kr,ar,part.shin,4,legBox,140,l)
    add('foot_'+k,'leg_lower_'+k,ankle,plus(ankle,0,41),ar,0,part.foot,4,legBox,75,l)
    arms[k]=m?.hands?['arm_upper_'+k,'arm_fore_'+k,hand]:['arm_upper_'+k,hand,'arm_fore_'+k]
    // Paint shorts over the calf while keeping the knee in one weld group.
    legs[k]=m?.shorts?['leg_lower_'+k,'leg_upper_'+k,'foot_'+k]:['leg_upper_'+k,'leg_lower_'+k,'foot_'+k]
  }
  for(const p of c.props_catalog){
    const anchor=plus(bones[p.attach_bone].pivot_canvas,0,27)
    add(p.key,p.attach_bone,anchor,anchor,0,0,m?.prop?paint(dir,'z6_'+p.key,anchor,m.prop,[-180,-180,360,360],false):extra(dir,p.key,anchor))
    Object.assign(bones[p.key],{is_prop:true,default_on:c.design?false:p.default_on,...(c.design?{upright:true}:{})})
    arms.l.unshift(p.key)
  }
  const fx=[]
  for(const {key,default_on} of c.gags_catalog){
    const floor=['gag_cloud','gag_water_puddle','gag_dragon_wave','gag_mecha_aura'].includes(key),p=floor?ground:neck
    gags[key]={key,attach:floor?'ground':'head_base',pivot_canvas:p,default_on,sprite:m?.cloud?paint(dir,'z7_'+key,p,m.cloud,[-230,-170,460,220],false):extra(dir,key,p)}
    ;(floor&&!m?.cloud?draw_order:fx).push('gag:'+key)
  }
  for(const key of ['tail','hair_back','back_acc'])if(bones[key])draw_order.push(key)
  // The far hand should disappear behind the thighs on the backswing.
  if(m?.order)draw_order.push(...m.order(arms,legs))
  else {
  if(q)draw_order.push('ink:torso','ink:arm_upper_r','base:arm_upper_r',...arms.r)
  draw_order.push(...legs.r,...legs.l)
  if(!q)draw_order.push('ink:torso','ink:arm_upper_r','base:arm_upper_r')
  draw_order.push('ink:arm_upper_l','base:arm_upper_l')
  draw_order.push(...(m?['hip','torso']:['torso','hip']))
  if(!q)draw_order.push(...arms.r)
  draw_order.push(...arms.l)
  }
  draw_order.push('head_base','switch:eye','switch:brow','switch:mouth')
  if(bones.trunk)draw_order.push('trunk')
  if(bones.hair_front)draw_order.push('hair_front')
  if(m?.beard){
    draw_order.splice(draw_order.indexOf('switch:mouth'),1)
    draw_order.push('switch:mouth')
  }
  if(bones.headgear)draw_order.push('headgear')
  draw_order.push(...fx)
  for(const k of ['l','r']){
    // Sample the lower envelope of the painted sole in local pixels.
    for(const limb of c.kind==='quadruped'?['foot_','hand_']:['foot_']){
    const bone=bones[limb+k],a=bone.sprite
    const png=PNG.sync.read(fs.readFileSync(path.join(dir,a.composite)))
    bone.sole=[]
    for(let x=0;x<png.width;x+=2){
      for(let y=png.height-1;y>=0;y--)if(png.data[(png.width*y+x)*4+3]>127){
        bone.sole.push([round(x+.5-a.pivot_local[0]),round(y+1-a.pivot_local[1])])
        break
      }
    }
  }
  }
  return {view,facing_sign:1,orient_hands:!m?.hands,bones,switches,gags,draw_order}
}
const portraitsOnly=process.argv.includes('--portraits')
const filter=process.argv[2]==='--new'?cast.filter(c=>c.design&&(!process.argv[3]||c.ip===process.argv[3])).map(c=>c.slug):process.argv.slice(2)
if(process.env.CHECK_ART) {
 for(const c of cast.filter(c=>c.design))for(const q of [0,1]){
  const {m}=layout(c,q);limb(+c.id,1,q,m);limb(+c.id,-1,q,m)
 }
 process.exit(0)
}
const catalogPath=path.join(puppets,'catalog.json')
const catalog=fs.existsSync(catalogPath)?require(catalogPath):{version:'1.0.0',characters:[]}
for(const c of cast){
  if(filter.length&&!filter.includes(c.slug))continue
  const work=path.join(puppets,c.slug)
  if(!c.design)for(const p of [...c.props_catalog,...c.gags_catalog])p.default_on=false
  const views=process.env.RESUME_ART&&fs.existsSync(path.join(work,'rig.json'))?require(path.join(work,'rig.json')).views:portraitsOnly&&c.look?require(path.join(work,'rig.json')).views: Object.fromEntries(c.views.map(view=>[view,buildView(c,view,work)]))
  if(portraitsOnly&&c.look)for(const [view,v] of Object.entries(views)){
    const {neck,m}=layout(c,+(view==='three_quarter'))
    for(const key of ['headgear','hair_front','hair_back','head_base'])if(m.head[key]){
      v.bones[key].sprite=paint(path.join(work,view),'z1_'+key,neck,m.head[key],[-300,-405,600,605],key!=='headgear')
    }
  }
  const {m,neck}=layout(c,0)
  if(m?.palette)c.palette=m.palette
  if(c.look)c.palette=['skin','hair','shirt','pants'].map(k=>colors[c.look[k]][1])
  const top=Math.min(...Object.values(views.front.bones).filter(b=>!b.is_prop).map(b=>b.sprite.bbox[1]))+2
  const h=ground[1]-top, ratio=round(h/(neck[1]+6*S-top))
  const subtitle=c.subtitle.split(' (')[0]
  const {id,ip,name,slug,palette,props_catalog,gags_catalog}=c
  const default_eye=m?.eye||(id==='11'?'eye_angry':m?({MLAS01:'eye_half',MLAS06:'eye_angry',MLAS09:'eye_happy',MLAS11:'eye_angry',MLAS16:'eye_half',MLAS17:'eye_angry',MLAS19:'eye_angry',MLAS31:'eye_half',MLAS34:'eye_half',MLAS46:'eye_closed',MLA02:'eye_half',MLA03:'eye_half',MLA04:'eye_angry',MLA05:'eye_closed',MLA06:'eye_happy',MLA07:'eye_angry',MLA09:'eye_half',MLA10:'eye_angry',MLA11:'eye_half',MLA12:'eye_angry',MLA13:'eye_angry',MLA15:'eye_happy'})[id]:undefined)
  const rig={kind:c.kind,default_eye,schema_version:'1.0.0',id,ip,slug,name,palette,subtitle,props_catalog,gags_catalog,
    canvas:{width:1200,height:1200,ground_y:ground[1],outline_px:5.6},
    proportion_metrics:{head_to_body_ratio:ratio,total_height_px:h,leg_chain_px:round((m?m.legHeight-36:145)*S),arm_chain_px:round((m?m.arm+m.fore+50:167)*S)},views}
  json(path.join(work,'rig.json'),rig)
  const entry={id,ip,name,slug,palette,subtitle,head_to_body_ratio:ratio,views:c.views}
  const previous=catalog.characters.find(t=>t.slug===c.slug)
  if(previous)Object.assign(previous,entry)
  else catalog.characters.push(entry)
  console.log(slug,h,ratio)
}
const rank=new Map(cast.map((c,i)=>[c.slug,i]))
catalog.characters.sort((a,b)=>(rank.get(a.slug)??Infinity)-(rank.get(b.slug)??Infinity))
json(catalogPath,catalog)
async function previews(){
  const {prepare,imgCache}=require('./proof.cjs')
  const {thumb,breakdown}=require('./gallery.cjs')
  fs.mkdirSync('exports/breakdowns',{recursive:true})
  for(const [i,c] of cast.entries()){
    if(filter.length&&!filter.includes(c.slug))continue
    const rig=await prepare(c)
    thumb(rig)
    for(const view of c.views)breakdown(rig,view,i)
    imgCache.clear()
  }
}
previews()



