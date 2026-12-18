// Original vector pieces, expressed in socket-local coordinates.
export function extras(rigs){
 const list=[],urls=new Map()
 const fill='url(#paint)',ink='#312339',gold='#ffbd42'
 const P=(d,c=fill)=>'<path d="'+d+'" fill="'+c+'"/>'
 const E=(x,y,a,b,c=fill)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+c+'"/>'
 const R=(x,y,w,h,r,c=fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
 const mirror=s=>s+'<g transform="scale(-1 1)">'+s+'</g>'
 const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 function add(slot,name,color,shape,box=[-270,-520,540,540]){
  const slug='studio_'+list.length
  list.push({name,slug,slot})
  const donor=structuredClone(rigs.get(slot==='back_acc'?'07_cam':'02_my_nuong'))
  rigs.set(slug,donor)
  for(const [view,v] of Object.entries(donor.views)){
   const quarter=view==='three_quarter'
   function sprite(b,right=false,variant=''){
    const [x,y,w,h]=box
    const face=['head_base','headgear','hair_front','eyewear'].includes(slot)
    const transform=face&&quarter?'translate('+(slot==='eyewear'?42:7)+' 0) scale(.87 1)':right?'scale(-1 1)':''
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="'+box.join(' ')+'"><defs><linearGradient id="paint" x2=".04" y2="1"><stop stop-color="#fff"/><stop offset=".19" stop-color="'+color+'"/><stop offset=".78" stop-color="'+color+'"/><stop offset="1" stop-color="'+color.replace(/[a-f0-9]{2}/gi,h=>Math.round(parseInt(h,16)*.78).toString(16).padStart(2,'0'))+'"/></linearGradient></defs><g transform="'+transform+'" stroke="'+ink+'" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">'+(typeof shape==='function'?shape(variant):shape)+'</g></svg>'
    const file=b.id+variant+'.png'
    urls.set('/puppets/'+slug+'/'+view+'/'+file,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg))
    return {composite:file,line:file,fill:file,pivot_local:[-x,-y],bbox:[Math.round(b.pivot_canvas[0]+x),Math.round(b.pivot_canvas[1]+y),w,h]}
   }
   if(slot==='hand'||slot==='foot'){
    for(const side of ['l','r']){
     const k=slot+'_'+side,b=v.bones[k]
     if(slot==='hand'){
      const sw=v.switches[k]
      for(const n in sw.variants)sw.variants[n]=sprite(b,side==='r',n)
      b.sprite=sw.variants[sw.default]
     }else b.sprite=sprite(b,side==='r')
    }
   }else{
    const b=v.bones[slot==='eyewear'?'headgear':slot]
    b.sprite=sprite(b)
   }
  }
 }
 const hat=(n,c,s)=>add('headgear',n,c,s,[-260,-540,520,520])
 const brim=E(0,-260,205,31)
 const band=R(-147,-298,294,41,12,gold)
 const dome=P('M-166 -263 Q-160 -414 0 -414 Q160 -414 166 -263Z')
 hat('Baseball cap','#e33e50',dome+P('M0 -411 Q80 -366 81 -267','none')+P('M-150 -265 Q68 -304 232 -244 Q156 -216 -150 -265')+E(0,-411,15,8)+E(3,-334,31,31,'#fff5ca')+P('M-14 -313 L0 -355 14 -313Z',gold))
 hat('Stovepipe top hat','#464266',R(-132,-514,264,264,22)+band+brim)
 hat('Pineapple crown','#ffad25',P('M0 -375 Q-104 -445 -108 -505 L-36 -456 -10 -532 26 -451 91 -508 Q92 -435 0 -375','#4aa863')+E(0,-335,102,93)+repeat(4,i=>P('M'+(-90+i*39)+' -383 l60 95','none'))+P('M-90 -330 L85 -355 M-55 -275 L82 -305','none'))
 hat('Kippah and curls','#26375a',P('M-139 -304 Q-12 -433 139 -304 Q8 -278 -139 -304')+mirror(P('M177 -241 C242 -250 160 -190 213 -167 S162 -103 204 -64 Q150 -76 179 -133 C142 -158 208 -192 169 -211Z','#552e27')))
 hat('Sun visor','#30bfad',R(-175,-289,350,48,20)+P('M-80 -265 Q100 -285 247 -239 Q107 -207 -80 -265'))
 hat('Bowler','#524663',dome+band+brim)
 hat('Chef toque','#fff9eb',P('M-127 -294 L-133 -363 C-261 -411 -132 -512 -71 -450 Q0 -551 85 -449 C174 -502 239 -384 132 -366 L126 -293Z')+R(-138,-333,276,64,14))
 hat('Party cone','#bf57ee',P('M-106 -275 L10 -496 106 -275Z')+E(10,-498,28,28,gold)+P('M-67 -350 L50 -405 68 -364 -89 -312Z','#46dbd8'))
 hat('Winter pom beanie','#5585ef',dome+E(0,-442,43,43)+R(-183,-310,366,68,22)+repeat(11,i=>P('M'+(-151+30*i)+' -297 v41','none')))
 hat('Cowboy','#c37332',P('M-140 -277 L-103 -433 Q-65 -462 0 -418 Q78 -466 107 -426 L146 -277Z')+band+P('M-245 -325 Q-142 -227 245 -325 Q221 -180 -40 -247 Q-207 -213 -245 -325'))
 hat('Beret','#c93351',E(-36,-320,180,70)+R(-151,-292,304,32,16)+R(-40,-412,19,29,8))
 hat('Space antennae','#43c8bc',mirror(P('M58 -296 L134 -429','none')+E(134,-434,35,35))+R(-119,-322,238,32,15))
 hat('Cat ear band','#f07499',mirror(P('M62 -309 Q173 -458 182 -416 L174 -251Z')+P('M109 -302 L157 -374 157 -273Z','#ffcfbf'))+P('M-194 -206 Q0 -458 194 -206','none'))
 hat('Straw boater','#f3c865',R(-146,-384,292,131,23)+R(-150,-306,300,43,6,'#d84744')+brim)
 const hair=(n,c,s)=>add('hair_front',n,c,s,[-260,-470,520,490])
 const cap=P('M-213 -137 Q-243 -356 -23 -354 Q197 -376 214 -159 Q136 -257 33 -231 Q-152 -306 -213 -137')
 hair('Bowl cut','#533341',P('M-214 -148 Q-235 -357 0 -357 Q232 -357 214 -147 L175 -191 128 -182 119 -206 99 -181 -132 -181 -153 -203Z'))
 hair('Electric mohawk','#ef388c',P('M-66 -251 L-102 -403 -49 -378 -37 -460 6 -413 67 -461 49 -383 117 -408 68 -258 0 -206Z'))
 hair('Ocean quiff','#29547e',cap+P('M-182 -220 Q-213 -346 -55 -357 Q95 -368 177 -441 Q209 -254 17 -271 Q98 -242 104 -175 Q-37 -239 -182 -220'))
 hair('Twin buns','#493051',mirror(E(160,-347,84,83)+R(92,-307,96,25,10,gold))+cap)
 hair('Cloud curls','#663924',cap+repeat(9,i=>E(-192+48*i,-213-96*Math.sin(i*Math.PI/8),60,60)))
 hair('Flat top','#433246',P('M-195 -131 L-218 -361 Q-218 -399 -185 -399 H189 Q214 -397 210 -370 L192 -133 148 -248 -158 -248Z'))
 hair('Silver widow peak','#b3bfd3',P('M-209 -126 Q-268 -352 -44 -340 Q177 -404 210 -139 Q105 -323 0 -192 Q-136 -315 -209 -126'))
 hair('Punk spikes','#ef6e32',P('M-201 -128 L-246 -334 -151 -301 -171 -412 -64 -341 -19 -454 35 -342 143 -424 132 -330 239 -352 198 -147 107 -231 46 -189 -7 -251 -147 -200Z'))
 hair('Side swept bob','#8d416b',mirror(E(186,-145,54,142))+cap+P('M127 -305 Q77 -174 -193 -169 Q-133 -365 127 -305'))
 hair('Pageboy','#b26336',cap+mirror(P('M148 -284 Q238 -267 209 -105 L249 -51 Q140 -40 161 -169Z')))
 hair('Braided bunches','#883d29',mirror(repeat(5,i=>E(200+i*6,-190+i*41,31,36))+E(224,-5,25,14,gold))+cap)
 hair('Bald fringe','#a9b8bf',mirror(P('M182 -236 Q255 -272 216 -144 L244 -111 192 -93Z')))
 hair('Little sprout','#5d3425',P('M-14 -290 Q-133 -426 -12 -376 L2 -327 Q72 -458 106 -362 Q66 -379 12 -289Z'))
 hair('Curtain bangs','#373556',cap+mirror(P('M0 -323 Q-25 -179 -205 -171 Q-194 -355 0 -323')))
 hair('High bun','#613d2c',E(0,-388,97,78)+R(-94,-345,188,31,13,gold)+cap)
 const face=(name,shape)=>add('head_base',name,'#ffbd90',shape+mirror(E(127,-94,31,12,'#ff997c'))+E(0,-103,11,9,'#ffe6bb'),[-310,-420,620,440])
 face('Lantern jaw',P('M-169 -161 Q-189 -348 0 -338 Q190 -348 169 -161 C315 -137 275 13 0 11 C-275 13 -315 -137 -169 -161'))
 face('Wide sunset',E(0,-142,302,151))
 face('Tall pear',P('M-148 -228 C-123 -461 123 -461 148 -228 C330 88 -330 88 -148 -228'))
 face('Soft cube',R(-200,-345,400,351,52))
 face('Space almond',P('M0 11 C-121 11 -288 -271 -148 -355 Q0 -425 148 -355 C288 -271 121 11 0 11'))
 face('Bean cheeks',P('M-192 -180 C-214 -387 -10 -325 0 -291 C76 -407 247 -274 196 -165 C264 -8 74 10 0 8 C-137 10 -265 -55 -192 -180'))
 face('Acorn',P('M0 -391 Q249 -331 214 -135 Q190 -21 0 10 Q-201 -15 -217 -135 Q-249 -330 0 -391'))
 face('Long loaf',R(-160,-395,320,404,137))
 const back=(n,c,s)=>add('back_acc',n,c,s,[-500,-420,1000,750])
 back('Hero cape','#ce2744',P('M-113 -137 Q-268 -4 -378 263 Q-191 211 0 298 Q218 208 378 263 Q259 -32 113 -137Z')+mirror(P('M-115 -83 L-239 212 -128 171Z','#842246')))
 back('Bat wings','#774590',mirror(P('M5 -57 Q265 -384 485 -222 Q357 -201 411 21 Q291 -60 254 118 Q162 35 101 222Z')+P('M90 -60 L344 -235 254 118 M344 -235 L411 21','none')))
 back('Angel wings','#edf7ff',mirror(repeat(6,i=>P('M42 -56 Q'+(280-i*17)+' '+(-114+i*28)+' '+(461-i*43)+' '+(-364+i*100)+' Q'+(457-i*30)+' '+(-91+i*67)+' 76 '+(3+i*26)+'Z'))))
 back('Butterfly wings','#56d2ca',mirror(E(254,-154,178,159)+E(208,84,121,131)+E(328,-199,56,57,gold)+E(235,111,43,48,'#914fd9')))
 back('Jet pack','#8f98be',mirror(R(99,-160,112,307,38)+P('M109 142 L154 296 200 142Z','#ff9735')+R(91,81,128,42,10,gold)))
 const spec=(n,s)=>add('eyewear',n,'#604768',s,[-260,-245,520,285])
 spec('Round spectacles',mirror(E(78,-151,61,58,'#c0ffff33')+P('M140 -166 L194 -181','none'))+P('M-17 -152 Q0 -170 17 -152','none'))
 spec('Square shades',mirror(R(16,-196,143,96,24)+P('M49 -130 L108 -182','none'))+P('M-17 -157 H17','none'))
 spec('Monocle',E(77,-152,59,57,'#ffe8b533')+P('M135 -141 Q183 -92 148 -3','none'))
 spec('Curled moustache',mirror(P('M0 -89 Q34 -113 78 -80 Q119 -61 138 -100 Q126 -29 0 -68Z')))
 spec('Bubble pipe',P('M21 -49 Q173 27 191 -66','none')+R(161,-92,64,61,20,'#aa5937')+E(193,-118,15,15,'#90e5ff')+E(220,-166,24,24,'#90e5ff'))
 add('foot','Garden clog','#60c56a',P('M-58 -40 Q-16 -68 47 -41 L57 27 Q61 57 33 57 H-104 Q-132 55 -113 20 Q-104 -2 -57 -7Z')+P('M-114 35 Q62 55 37 55 H-100 Q-113 55 -114 35Z','#ffdf83')+P('M-52 4 L32 -34','none')+repeat(4,i=>E(-88+i*22,17,4,3,ink)),[-135,-68,270,140])
 for(const [n,c] of [['Boxing mitt','#ed343f'],['Motorbike glove','#43405b'],['Studded leather','#685271'],['Lobster claw','#ff523b'],['Space glove','#dbeaff']]){
  add('hand',n,c,k=>{
   const cuff=R(-42,-29,84,49,13)+R(-39,-17,78,13,5,gold)
   if(n==='Lobster claw')return P('M-29 -19 Q-102 49 -40 114 L-12 51 17 107 Q77 55 29 -19Z')+cuff
   const punch=n==='Boxing mitt'
   return R(-58,-24,106,punch?126:104,42)+E(34,44,25,32)+
    (punch?P('M-39 41 Q-26 18 5 25','none'):repeat(4,i=>R(-55+i*25,47,25,(k==='hand_point'&&i===3)?80:k==='hand_open'?54:31,12)))+
    (n==='Studded leather'?repeat(4,i=>E(-43+i*24,39,7,7,'#e2e5ff')):'')+cuff
  },[-110,-50,220,190])
 }
 return {list,urls}
}
