// Atlas, pass 12. Index follows the source sheet, not the catalog's legacy IDs.
// Hair/helmet shape, tunic, lower garment, trim, shoes and special details.
const recipe=[
'',
'waves scarlet garnet gold skin flowers',
'horns red ivory gold ivory cloud',
'orchard scarlet fern gold ivory cloud',
'clouds red wheat gold cream belly',
'crest red orange gold gold bird',
'beret orchid orchid gold skin skirt',
'comb copper amber honey gold bird',
'phoenix violet orchid gold mango mail',
'knot petrol petrol scarlet petrol mail',
'curl red scarlet gold skin poetry',
'wrap mango mango red red cape',
'crown indigo violet gold coffee beard',
'dragon scarlet red gold gold beard',
'topknot walnut blue amber walnut beard',
'wings midnight midnight ivory coffee scholar',
'earhat jade blue scarlet azure beard',
'plume walnut cocoa red cocoa cape',
'sprout fern lime azure coffee mail',
'wrap pine jade gold fern mail',
'eagle amber copper gold cocoa cape',
'horn orange orange mango scarlet mail',
'feather blue blue pearl blue skirt',
'leaves tan blue gold tan bare',
'knot petrol midnight blue midnight sash',
'pith red scarlet gold skin tunic',
'lotus gold mango cream mango shell',
'fox ivory mango orange gold bird',
'combs mango ivory rose ivory cape',
'baby red red cream skin baby',
'twin sky mint blue skin pouch',
'iron blue blue orange midnight horse',
'elephant ash ash scarlet ivory elephant',
'ivory silver silver fern ivory elephant',
'mane cream cream red coffee horse',
'rooster ivory orange jade orange bird',
'knot mango amber red coffee sash',
'wrap fern pine gold walnut elder',
'knot scarlet coffee amber red beard',
'blossom lime cream ivory fern tabard',
'knot aqua jade mint skin sash',
'tiara scarlet peach gold red skirt',
'moon ivory cream jade jade skirt']
module.exports=(api,c,q)=>{
 const {P,L,E,G,at,pair,glow,shine,gem,ink,dark,white,colors,portrait,mla,oval,star,scaled,band,cap,bow}=api
 const {spin,petal,many,arc,dim}=mla,n=c.design,is=(...a)=>a.includes(n)
 let [hat,coat,pants,trim,shoe,detail]=recipe[n].split(' ')
 const baby=n===29,bird=c.kind==='bird',quad=c.kind==='quadruped',ele=is(32,33)
 if(baby)coat=pants=({A:'red',B:'mango',C:'blue'})[c.id.at(-1)]
 const girl=is(1,3,6,8,9,10,19,22,30,41,42),hair=n===37?'silver':n===30?'blue':is(9,19,42)?'jet':'hair'
 const skin=quad?coat:bird?n===35?'gold':n===27?'cream':coat:n===26?'mango':n===23?'tan':'skin'
 const hairline=cap(hair)+pair(P('M100 -198 Q140 -167 113 -92 Q89 -100 88 -168Z',hair,3))
 const bump=(x,y,r,col=hair)=>oval(x,y,r,r*.92,col)+glow('M'+(x-.62*r)+' '+(y-.22*r)+' q6 '+(-.48*r)+' '+(.59*r)+' '+(-.45*r),r*.12)
 const tuft=(col,angle=0,k=1)=>spin(scaled(P('M0 0 Q-79 -58 0 -136 C-3 -92 87 -80 0 0Z',col)+glow('M-14 -37 Q-35 -65 -10 -92',7),0,0,k),angle)
 const f=s=>at(s,q*38,0,q?.82:1),turn=s=>at(s,q*23,0,q?.92:1)
 const head=portrait(girl?2:10,q,{})
 const fringe=P('M-119 -110 Q-144 -244 -6 -241 Q147 -255 117 -106 Q81 -128 52 -176 Q-4 -140 -46 -153 Q-75 -143 -119 -110Z',hair)+glow('M-81 -194 Q-53 -217 -7 -218',7)
 let top=hairline,back='',badge='',acc='',body='',tail=''
 const knot=bump(-q*46,-245,56)
 const ribbon=at(P('M0 0 Q-46 -56 -103 -41 Q-28 -11 -55 46 Q-13 38 0 0Z',trim),-95,-166)
 const bunBand=col=>band(col)+glow('M-81 -169 Q-57 -175 -31 -175',4)
 const goldwing=pair(P('M105 -135 Q166 -144 149 -198 L135 -181 L132 -205 L112 -183Z','gold',3))
 const plume=col=>at(tuft(col,18,.9),q*52,-201)
 const openHair=P('M-126 -119 Q-161 -252 -4 -241 Q107 -275 122 -130 Q63 -150 9 -194 Q-20 -145 -126 -119Z',hair)+glow('M-91 -185 Q-73 -216 -47 -216',8)
 if(girl)back=P('M-107 -190 Q-144 -87 -169 -22 Q-192 53 -109 80 Q-57 112 -6 74 Q153 113 158 15 L111 -166Z',hair)
 if(is(1,3,10,22,30))back+=pair(many(3,i=>bump(108+i*8,-119+i*66,62-i*3,hair)))
 if(is(1,10,22,30))top=openHair
 if(n===1)top+=turn(oval(26,-224,100,59,hair)+many(4,i=>E(-41+32*i,-250+i*5,10,5,'rose'))+glow('M-12 -253 Q32 -278 85 -238',8))
 if(is(2,3,4)){
  top+=cap('red')+bunBand('gold')+pair(oval(118,-182,23,20,n===4?'steel':'gold'))
  if(n===2)top+=pair(P('M112 -191 Q167 -216 163 -168 Q151 -137 126 -159 Q159 -153 147 -179 Q131 -189 117 -166Z','cream',3))+P('M-62 -218 H62 V-184 H-62Z','scarlet',3)+gem(0,-203,13)
  if(n===3)top+=petal(0,-213,1.57,'cream')+pair(petal(124,-183,1.2,'fern'))
  if(n===4)top+=pair(P('M111 -195 Q134 -252 163 -221 Q181 -182 141 -180 Q165 -203 142 -209 Q134 -187 111 -195Z','silver',3))+oval(0,-258,68,17,'ivory')
  body+=oval(0,-82,26,18,'gold')+pair(oval(22,-74,19,12,'gold'))
 }
 if(n===6){back=knot;top=openHair+spin(oval(1,-231,116,53,'orchid')+glow('M-73 -244 Q-48 -264 0 -264',8),-15,0,-221)}
 if(n===8){top=openHair+bunBand('gold')+pair(P('M91 -173 Q185 -179 152 -256 Q120 -291 149 -315 Q73 -294 109 -237 Q132 -198 91 -196Z','orange')+glow('M140 -210 Q148 -221 129 -245',5))+arc(5,63,-241,-37,(x,y,i)=>spin(oval(x,y,15,37,'mango'),(i-2)*19,x,y))+gem(0,-207,30)}
 if(is(9,11,14,19,36,37,38,39,40,41,42)){top=knot+(girl?openHair:hairline)+(n===14||n===42?'':bunBand(is(9,36,38)?'scarlet':n===39?'lime':n===40?'aqua':'gold'))
  if(is(9,36,38,40))back+=ribbon
  if(n===36)top+=bunBand('scarlet')+ribbon
  if(n===39)top+=arc(5,54,-224,-30,(x,y,i)=>spin(oval(x,y,14,29,'gold'),(i-2)*23,x,y))+gem(0,-213,21)
  if(n===41)top+=pair(petal(93,-178,1.3,'gold'))+gem(0,-194,23)+gem(0,-195,13,'scarlet')
  if(n===42)top+=turn(P('M-18 -251 Q-36 -207 25 -227 Q-16 -184 -37 -231Z','gold',3)+gem(17,-235,10,'linen'))
 }
 if(n===10)top+=P('M-11 -216 C-67 -314 71 -335 52 -268 Q38 -246 31 -262 Q38 -286 11 -283 Q-12 -278 8 -228Z',hair)+petal(-74,-209,1.45,'gold')
 if(is(12,13,15,16,18,20,21,24,25)){
  const col=n===13?'red':n===15?'indigo':is(16,24)?'aqua':n===18?'blue':n===21?'orange':n===20?'walnut':n===25?'gold':'violet'
  top+=cap(col)+bunBand(n===18?'lime':n===15?'ivory':col==='aqua'?col:'gold')
  if(n===12)top+=many(5,i=>oval(-84+42*i,-231-Math.sin(i*.78)*36,25,36,'violet'))+band('gold')+star(0,-179,1)
  if(n===13)top+=at(P('M-106 0 Q-105 -49 -49 -29 L-62 -61 L-19 -41 L5 -64 L26 -31 Q102 -54 116 -91 Q104 15 -106 0Z','gold')+gem(-72,-27,6,'red'),0,-217,.79,.8)
  if(n===15)top+=pair(P('M110 -186 Q194 -170 173 -129 Q154 -100 112 -127Z','indigo')+L('M117 -131 Q168 -110 169 -151',white,6))+gem(0,-185,18,'ice')
  if(is(16,24))back+=bump(-q*44,-254,45,col)+pair(oval(119,-117,28,54,col))
  if(n===18)top+=pair(at(tuft('lime',24,.59),109,-138))+plume('jade')+at(tuft('lime',-12,.65),-16,-243)
  if(n===20)top+=goldwing+gem(0,-192,27)+at(tuft('red',45,.6),0,-251)
  if(n===21)top+=pair(oval(107,-119,29,47,'cream'))+at(tuft('cream',38,.7),0,-218)+at(tuft('copper',66,.76),10,-244)
  if(n===25)top+=bump(0,-259,47,'red')+oval(0,-174,139,24,'gold')
 }
 if(n===17)top+=cap('walnut')+at(P('M-20 0 C-107 -118 -164 13 -159 -109 C-102 -66 -21 -195 17 -11Z','red')+glow('M-67 -83 Q-27 -101 -11 -51',7),q*49,-211)+gem(q*43,-169,19,'red')
 if(n===22)top+=pair(P('M0 -214 Q109 -203 151 -170 Q158 -133 83 -136 Q110 -153 0 -188Z',hair))+plume('aqua')+gem(q*51,-194,19)
 if(n===23)top+=many(5,i=>spin(bump(0,-224,42),(i-2)*30,0,-108))+bunBand('orange')+at(tuft('lime',-18,.76),0,-211)
 if(n===28){top=arc(5,111,-144,-89,(x,y,i)=>bump(x,y,47,'red'))+pair(petal(110,-58,1.08,'pearl'));back=pair(bump(95,-78,53,'red'));tail=oval(-126,-44,64,80,'pearl')}
 if(baby){top=c.id==='19C'?cap('hair'):c.id==='19B'?pair(bump(82,-266,47))+fringe:bump(0,-267,48)+openHair;head.switches.mouth.rest=head.switches.mouth.smile}
 if(n===30)top+=bump(-70,-239,50,'steel')+bump(67,-239,58,'gold')+gem(0,-253,29,'ice')+pair(L('M-109 -142 Q-60 -134 -18 -186','#98faff',7))
 if(is(11,12,13,14,15,16,17,20,37,38)){
  const col=n===37?'silver':n===15?'steel':'hair'
  acc=f(pair(P(n===38?'M0 -53 Q32 -44 48 -69 Q59 -34 4 -46Z':'M0 -54 Q23 -73 47 -39 L9 -48Z',col,2))+P('M-22 -15 Q0 -5 22 -15 Q20 11 0 22 Q-21 11 -22 -15Z',col,2))
  if(is(12,14,37))head.head_base+=f(P('M-80 -73 Q-60 -27 0 -41 Q71 -23 79 -71 Q90 18 0 16 Q-91 15 -80 -73Z',col,3))
 }
 if(is(5,7,26,27,35)||quad){
  head.head_base=oval(0,-112,122,125,skin)+f(pair(dim(E(74,-60,17,10,'rose'),.29)))
  top=glow('M-83 -178 Q-53 -216 -21 -210',8)
  if(bird){
   head.head_base+=f(P('M-31 -61 Q-7 -116 28 -81 L42 -54 L-1 -41Z',n===27?'amber':'gold',3)+shine(-7,-72,8))
   if(n===5)top+=P('M-73 -208 Q-4 -264 88 -287 Q82 -223 37 -207Z','red',3)
   if(n===27){top+=pair(P('M-104 -165 L-135 -254 Q-119 -288 -48 -219Z','orange')+P('M-114 -240 L-76 -216 L-103 -204Z','ivory',2))+pair(bump(20,-215,21,'red'))+P('M-56 -226 Q-123 -317 0 -303 Q133 -320 55 -227Z','gold')+oval(0,-292,80,16,'amber')+petal(66,-291,1.1,'fern')}
   else top+=many(n===5?0:3,i=>spin(bump(-52+i*47,-235-i*9,34,i===2&&n===7?'rose':'red'),15))
   if(n===35||n===27)back=pair(oval(18,1,22,28,'red'))
   if(n===7)acc=scaled(bow('walnut'),0,-1,.62)
   tail=at(many(3,i=>spin(oval(-118,-44,42,113,n===27?'orange':n===35?'jade':skin),-30-i*26,-94,16)),0,0,.78,.8)
  }
  if(n===26){top+=spin(oval(0,-221,133,47,'lime')+at(tuft('fern',39,.47),24,-234),-8,0,-213);tail=oval(0,-36,135,156,'amber');head.switches.brow.neutral=pair(L('M22 -121 Q45 -148 67 -129','#fff4e5',12))}
 }
 if(quad){
  const gear=n===33?'fern':n===31?'orange':'red',hoof=ele?'ivory':shoe
  const nose=ele?P('M-30 -68 C-43 13 -32 85 -92 52 Q-122 19 -129 48 C-125 134 58 151 29 -67',coat,4)+L('M-20 -17 Q-9 -11 12 -17 M-20 6 Q-9 12 12 6',ink+'55',4):oval(0,-39,88,52,coat)+pair(E(32,-55,7,10,'#482d3999'))
  if(!ele)head.head_base+=f(at(nose,0,0,.88,.83))
  const trunk=ele?{pin:[q*38,-56],art:at(nose,0,56,q?.84:1)}:null
  if(ele){
   back=pair(oval(132,-98,76,103,coat)+oval(142,-94,47,75,n===33?'camel':'mauve'))
   top=cap(gear)+bunBand('gold')+gem(q*25,-184,21)
   acc=f(pair(many(n===33?4:1,i=>at(P('M32 -26 Q99 -8 126 -63 Q113 14 40 -4Z','ivory',3),0,i*22,n===33?1:.72,1))))
   if(n===33)acc+=f(P('M-13 -69 Q0 -107 13 -69 L0 -30Z','cream',2))
   tail=P('M-110 -87 Q-204 -46 -190 31 L-180 32 Q-173 -33 -90 -49Z',coat)+oval(-185,28,18,19,'coffee')
  }else{
   const mane=n===31?'orange':'red'
   back=many(n===31?5:9,i=>spin(at(tuft(mane,0,.82),0,-160),-126+i*(n===31?28:24),0,-100))
   top+=pair(P('M-115 -136 Q-176 -309 -102 -253 Q-56 -218 -75 -195Z',coat)+P('M-110 -182 Q-146 -271 -100 -222Z',n===31?'azure':'peach',2))+at(tuft(mane,33,1.06),q*26,-190)
   tail=P('M-97 -81 C-165 -168 -187 -45 -248 -126 Q-252 -62 -196 -38 Q-221 -29 -242 -55 Q-234 12 -163 1 Q-143 -38 -99 -27Z',mane)+glow('M-212 -86 Q-186 -62 -159 -84',6)
  }
  const bodyWidth=q?177:109
  const torso=at('' + P('M-145 -95 Q-88 -148 30 -131 Q72 -171 121 -117 Q190 -49 146 44 Q123 84 13 76 C-111 84 -206 30 -145 -95Z',coat,0),0,0,bodyWidth/160)
  const outline=torso.replace(/fill="[^"]+"/g,'fill="'+ink+'"').replace('stroke="none" stroke-width="0"','stroke="'+ink+'" stroke-width="8"')
  const blanket=at(P('M-144 -102 Q-65 -152 46 -129 L39 -11 Q8 21 -21 0 Q-47 26 -77 -1 Q-118 11 -144 -15Z',gear)+L('M-138 -26 Q-114 -6 -77 -19 Q-49 3 -20 -16 Q7 2 33 -21','#ffce4a',9)+star(-55,-70,1.15),0,0,q?1:.68)
  const neck=at(oval(0,-95,83,71,coat)+P('M-78 -92 Q0 -52 78 -92 L76 -62 L0 -17 L-78 -62Z',gear,3)+gem(0,-53,17),q?97:0,0)
  const clothes={hip:oval(q?-78:0,0,q?92:102,64,coat),torso:[outline,torso+(q?blanket:at(blanket,0,0,1,.6))+neck]}
  const tailRig={pin:[q?-113:-72,-44],art:at(tail,q?113:82,44,q?1:.78)}
  const far=s=>s===1&&q
  const sole=(fn,side,r)=>{
   const deco=ele?many(3,i=>oval(-20+i*21,25,11,12,'ivory')):P('M-37 2 Q0 11 38 1 L40 31 Q0 45 -40 31Z',hoof,3)+glow('M8 15 h18',4)
   return fn('M-38 0 C-39 -44 35 -46 37 -3 Q55 39 34 39 H-35 Q-49 35 -38 0Z',coat,deco,q?1:side)
  }
  const upper='M-37 0 C-38 -51 38 -51 37 0 L34 56 A34 34 0 0 1 -34 56Z'
  const lower='M-34 0 A34 34 0 0 1 34 0 L36 48 A36 36 0 0 1 -36 48Z'
  const limbColor=side=>far(side)?({ash:'smoke',silver:'ash',blue:'midnight',cream:'wheat'})[coat]:coat
  return {tail:tailRig,trunk,head:{...head,hair_back:back,hair_front:top+acc},skin,clothes,height:113,neckX:q?108:0,legHeight:177,
   shoulderAt:s=>[q?(s===1?134:58):s*44,36],hipAt:s=>[q?(s===1?-61:-137):s*83,q?32:16],
   arm:56,fore:48,thigh:56,shin:48,legRadius:37,kneeRadius:34,ankleRadius:36,sleeveShape:upper,
   sleeve:(p,fn,s)=>fn(upper,limbColor(s),glow('M19 0 l-1 20',4)),cuff:(fn,s)=>fn(lower,limbColor(s)),
   hands:(fn,s)=>Object.fromEntries(['open','grip','point','fist'].map(k=>[k,sole(fn,s)])),
   legs:(fn,s)=>({thigh:fn(upper,limbColor(s)),shin:fn(lower,limbColor(s)),foot:sole(fn,s)}),
   order:(a,l)=>['ink:torso','ink:arm_upper_r','base:arm_upper_r','ink:arm_upper_l','base:arm_upper_l',...l.r,...(q?a.r:l.l),'hip','torso',...(q?l.l:a.r),...a.l],
   palette:[skin,gear,hoof].map(k=>colors[k][1])}
 }
 if(back)head.hair_back=back
 if(top)head.hair_front=top
 if(acc)head.headgear=acc
 const short=is(19,23,25,29,30,40),dress=is(1,3,6,8,9,10,15,22,36,39,41,42),tiny=baby||bird||n===26
 const height=baby?79:tiny?102:117,arm=baby?40:tiny?51:64,fore=baby?34:tiny?40:52,thigh=baby?34:tiny?40:54,shin=baby?31:tiny?35:50
 let rear=tail
 if(is(8,11,17,20,28,37))rear+=P('M-71 -136 Q-137 -136 -158 -6 L-181 37 Q-94 21 -115 94 Q-30 46 122 81 Q160 2 85 -145Z',n===8?'indigo':n===37?'pine':'red')+glow('M-94 -86 Q-118 -53 -123 -13',7)
 if(is(9,36,40))rear+=at(ribbon,0,115)
 const bib='M-96 13 Q-109 -158 0 -141 Q107 -154 96 13 Q21 51 -96 13Z'
 let waist=P('M-90 -8 Q-129 64 0 66 Q129 63 90 -8Z',pants)
 if(dress)waist=P('M-87 -15 L-112 70 Q0 116 112 70 L87 -15Z',pants)+L('M-102 61 Q0 102 102 61',colors[trim][1],7)
 if(!tiny&&!bird){
  body+=P('M-51 -133 H46 L-3 -87Z',is(8,9,10,12,15,19,20,24)?trim:skin,3)
  if(is(6,8,9,10,11,12,13,14,15,16,17,18,19,20,21,23,24,25,36,37,38,39,40,41,42)){
   body+=P('M-93 -31 Q0 -7 93 -31 L94 -6 Q0 18 -94 -6Z',trim,3)
   if(is(8,9,12,16,18,19,21,37,39))body+=P('M-29 -15 H29 L44 51 L0 68 L-44 51Z',n===19?'azure':coat,3)+L('M-31 45 L0 56 L33 46',colors[trim][1],6)
   if(is(6,9,17,24,36,40,41,42))body+=scaled(bow(trim),q*14,-18,.68)+P('M-9 -16 L-41 60 L-8 67 L6 -6Z',trim,3)
   else body+=n===23?star(0,-13,1.33):gem(0,-18,14,trim)
  }
  if(is(1,10,14,15,18,24,25,40,42))body+=P('M55 -121 L78 -100 L-66 -24 L-83 -48Z',trim,3)
  if(is(8,9,11,12,17,18,19,20,21,38))body+=pair(oval(64,-94,24,15,trim)+L('M26 -70 H59 M16 -56 H46',ink+'66',3))
  if(n===22)body+=arc(8,82,-111,49,(x,y)=>oval(x,y,19,24,'linen'))
  if(n===4)body+=oval(0,-21,77,40,'skin')+L('M-14 -24 Q0 -17 9 -23','#d78755',4)
  if(n===30)body+=oval(0,-32,65,67,'blue')+star(0,-55,.9)
  if(n===28)body+=arc(9,85,-100,18,(x,y)=>gem(x,y,14,'pearl'))
 }
 if(baby)body=oval(0,-35,54,38,'skin')+star(0,-9,.6)
 if(tiny&&!baby)body=oval(0,-37,68,74,n===26?'cream':n===35?'ivory':'amber')+(n===26?many(3,i=>L('M-55 '+(-66+i*30)+' q51 12 109 0','#d99344',3)):pair(star(21,-57,.54,'red')))
 const torso=s=>at(s,0,0,q?.94:1,height/117)
 const clothes={torso:[torso(P(bib,ink,8)),torso(P(bib,coat,0)+at(body,q*15,0,q?.83:1))],hip:waist}
 if(rear)clothes.back_acc=rear
 const sleeveShape='M-30 0 A30 30 0 0 1 30 0 L30 '+arm+' a30 30 0 0 1 -60 0Z'
 const bare=baby||is(18,23,25,30),frock=is(1,6,8,10,15,41,42),cloth=bird?is(5,27)?'orange':coat:bare?skin:coat
 const sleeve=(p,fn)=>fn(p,cloth,is(18,23,25,30)?P('M-31 10 H31 V34 H-31Z',trim,3):glow('M20 5 v19',4))
 const cuff=fn=>fn('M-30 0 A30 30 0 0 1 30 0 L24 '+fore+' a24 24 0 0 1 -48 0Z',cloth,bare||tiny?'':P(frock?'M-29 -3 H29 L48 46 Q0 68 -48 46Z':'M-32 19 Q0 28 32 19 L32 47 Q0 57 -32 47Z',trim,3)+glow('M-22 31 l29 4',4))
 const leg=short?skin:pants
 const legs=(fn,side)=>bird?{
  thigh:fn('M-36 0 A36 36 0 0 1 36 0 L34 40 A34 34 0 0 1 -34 40Z',coat),
  shin:fn('M-34 0 A34 34 0 0 1 34 0 Q19 28 26 35 A26 26 0 0 1 -26 35 Q-19 27 -34 0Z',shoe,n===35?many(side===1?5:4,i=>at(P('M16 0 Q30 0 49 -7 Q41 9 20 10Z','ivory',2),0,i*11-17)):''),
  foot:fn('M-29 0 Q-22 -39 25 -8 C38 -13 65 6 59 25 Q54 37 36 30 Q27 47 11 36 Q-13 47 -22 31 Q-38 30 -29 0Z',shoe,L('M36 30 l-5 -13 M11 36 l-2 -13','#b36024',4),q?1:side)
 }:({
  thigh:fn('M-41 0 C-41 -54 41 -54 41 0 L43 '+thigh+' a43 43 0 0 1 -86 0Z',leg,short?P('M-44 -20 H44 L45 32 Q0 53 -45 32Z',pants,3):''),
  shin:fn('M-43 0 A43 43 0 0 1 43 0 L37 '+shin+' a37 37 0 0 1 -74 0Z',bird?shoe:leg,n===35?many(3,i=>oval(36,i*15,14,7,'ivory')):''),
  foot:fn('M-41 0 C-42 -44 36 -45 40 -8 Q80 17 50 36 Q0 43 -41 36 Q-53 31 -41 0Z',shoe,glow('M16 -7 Q28 -10 43 1',6)+(bird||shoe==='skin'?L('M24 19 v12 M41 17 v11',ink+'77',3):is(19,25)?P('M-38 10 H46 L54 22 H-38Z','skin',2):''),q?1:side)
 })
 const hands=bird?(fn,side)=>Object.fromEntries(['open','grip','point','fist'].map((k,i)=>[k,fn('M-24 0 A24 24 0 0 1 24 0 C44 11 59 46 40 54 Q32 57 25 49 C24 82 4 83 -4 57 Q-21 76 -34 51 Q-49 25 -24 0Z',cloth,L('M25 49 Q22 23 10 20 M-4 57 Q-4 31 -16 23',ink+'77',3)+glow('M28 12 l9 15',4))])):undefined
 if(bird){delete clothes.back_acc;head.switches.mouth.rest=f(L('M-21 -54 Q0 -43 24 -55',ink,3));head.head_base+=f(oval(4,-73,27,12,'gold'))}
 return {skin,head,clothes,...(bird?{tail:{pin:[-63,14],art:oval(-23,-5,44,25,n===35?'jade':skin)+at(tail,63,-14)},kneeRadius:34,ankleRadius:26,legRadius:36}:{}),shorts:short,height,arm,fore,thigh,shin,legHeight:36+thigh+shin+41,sleeveShape,sleeve,cuff,legs,hands,hip:q?40:49,shoulder:q?53:66,eye:is(26,28)?'eye_happy':is(5,7,17,35)?'eye_angry':undefined,palette:[skin,coat,pants,trim].map(k=>colors[k][1])}
}
