// Master Pack numbers identify designs. Reuse the portrait and cloth sockets, then
// add the accessories, hems and face details that belong to each character.
const designs={
 2:'umber curl jet none shadow smirk petrol open long khaki 102 1',
 3:'skin sweep walnut bold none grin sky polo short wheat 96 1',
 4:'blush bald ash none none stern garnet check long khaki 116 1.24',
 5:'skin wave silver round none smile mauve blouse long grape 90 .86',
 10:'tan buzz jet none none grin charcoal pockets long charcoal 105 1.12',
 12:'skin fringe hair none none stern spruce shirt short denim 90 .86',
 13:'skin crop jet bold none smile ivory rib short navy 96 .94',
 14:'blush tail black none none stern scarlet open short cocoa 112 1.13',
 15:'tan crop hair none shadow stern lime pockets long charcoal 95 .98',
 18:'skin knot ash wire none stern petrol blouse long khaki 90 .85',
 20:'ivory high pepper bold none stern smoke suit long charcoal 88 .86',
 22:'tan spikes jet none none grin lime vee bare jet 100 1.12',
 23:'skin slick jet none none smirk midnight suit long midnight 97 .95',
 24:'copper crest jet none goatee grin linen notch short black 95 .96',
 25:'tan buzz coffee none stubble stern smoke rib short denim 91 .92',
 26:'blush bob wheat cat none stern peach open long mint 101 1.03',
 27:'skin cap hair none none smirk petrol rib long denim 95 .98',
 28:'tan ridge coffee none none grin mango vee bare aqua 90 .91',
 29:'honey high pepper shield none stern sky pockets short navy 110 1.17',
 30:'skin curl cocoa round none grin orange floral short wheat 109 1.09',
 32:'skin wave silver round none grin pearl wrap long mint 104 1.06',
 33:'tan mane cocoa none long stern coffee rib short tan 95 .93',
 35:'tan high jet none stubble grin ivory shirt rolled charcoal 110 1.15',
 36:'mint slick black none none stern midnight trim long midnight 93 .93',
 37:'iceblue bald iceblue none none stern mist rib long mist 100 1.05',
 38:'steel bald steel none none stern steel pockets long slate 107 1.09',
 39:'fern bald fern shield none smile linen rib short khaki 110 .87',
 40:'tan waves black none none lips grape wrap long violet 106 1.08',
 41:'umber bald black shield shadow stern black suit long black 110 1.2',
 42:'skin slick black none goatee grin jet suit long jet 95 .9',
 43:'umber fade jet shield none grin silver cardigan long charcoal 103 1.08',
 44:'tan bald ash none stubble smirk walnut open rolled olive 98 .98',
 45:'blush swoop cocoa none none grin azure suit long blue 96 .95',
 47:'tan crest hair shield shadow grin orchid open long black 98 .98',
 48:'walnut mane coffee shield long stern garnet check long walnut 112 1.18',
 49:'peach buzz cocoa none none stern navy pockets short navy 103 1.07'
}
module.exports=api=>{
const {P,L,E,G,at,pair,glow,shine,gem,ink,dark,white,colors,portrait,mla}=api
const {many,arc,petal,spin,dim}=mla
const oval=(x,y,w,h,c)=>E(x,y,w,h,c,4)
const star=(x,y,k,c='gold')=>at(P('M0 -24 L7 -7 24 -6 11 5 15 22 0 13 -15 22 -11 5 -24 -6 -7 -7Z',c,2),x,y,k,k)
const scaled=(s,x,y,k)=>at(s,x,y,k,k)
const band=c=>P('M-119 -168 Q0 -206 119 -168 L116 -147 Q0 -181 -116 -147Z',c,3)
const cap=c=>P('M-119 -151 Q-141 -265 -3 -269 Q131 -265 118 -149 Q0 -181 -119 -151Z',c)+glow('M-90 -204 Q-76 -239 -33 -241',7)
const bow=c=>pair(P('M0 0 Q60 -52 56 -3 Q58 39 0 8Z',c,3))+gem(0,0,12,c)
const chain=()=>arc(13,66,-142,75,(x,y)=>gem(x,y,6))
const shineLens=pair(L('M-67 -95 l24 -22 M-55 -92 l20 -19','#ffffff88',4))
function neighbor(c,q){
 const n=c.design
 const [skin,cut,hair,glasses,beard,mouth,shirt,style,sleeve,pants,width,size]=designs[n].split(' ')
 const look={skin,cut,hair,glasses,beard,mouth,shirt,style,sleeve,pants,width,size,eye:[4,12,15,20,25,35,36].includes(n)?13:n===32?21:17,brow:[4,14,20,22,41,49].includes(n)?10:6,spacing:90}
 const m=mla.people({...c,look},q),{head:h,clothes:b}=m
 const face=s=>at(s,q*31,0,q?.82:1)
 const top=s=>h.hair_front=(h.hair_front||'')+s
 const detail=s=>b.torso[1]+=at(s,q*13,0,size*(q?.8:1),m.height/160)
 const onFace=s=>{if(Array.isArray(h.headgear))h.headgear[1]+=face(s);else h.headgear=(h.headgear||'')+face(s)}
 const skirt=(c,hem,edge)=>b.hip=at(P('M-96 -12 H96 L119 '+hem+' q-119 34 -238 0Z',c)+pair(L('M43 13 L61 '+(hem-5),ink+'55',4))+L('M-110 '+(hem-10)+' q110 29 220 0',edge,6),0,0,size)
 const tie=c=>detail(P('M-15 -127 H15 L7 -103 L19 -48 L0 -28 L-19 -48 L-7 -103Z',c,3))
 const eyes=(...ids)=>ids.includes(n)
 // Clear lenses stay transparent in the ink underlay as well as the fill pass.
 if(h.headgear&&eyes(3,5,13,18,20,30,32))h.headgear=[h.headgear.replaceAll('#b4ebff23','none'),h.headgear]
 if(eyes(4,14,18,20,26,33,49))m.eye='eye_angry'
 if(eyes(12,15,25,27,36))m.eye='eye_half'
 if(n===35)m.eye='eye_happy'
 if(n===2){detail(P('M-42 -150 H44 L27 8 H-28Z','rust',3)+pair(P('M0 -110 L40 -150 46 -113 16 -96Z','peach',2)));top(many(8,i=>oval(-95+i*27,-207-30*Math.sin(i*.45),18,19,'jet')))}
 if(n===4){m.shoulder*=.91;h.switches.brow.neutral=face(pair(P('M20 -128 Q47 -167 86 -153 Q73 -128 20 -124Z','linen',2)));detail(pair(L('M-56 -139 L-65 9','#553833',16)+gem(-65,5,8,'gold')));h.head_base+=face(oval(0,-77,23,15,'peach'));top(pair(P('M-86 -154 Q-42 -169 -16 -129 Q-68 -127 -86 -154Z','linen',2)))}
 if(n===5){skirt('mauve',104,'#846094');detail(P('M-83 -135 Q0 -189 83 -135 L45 -63 L-1 -82 L-46 -46Z','amber',3)+many(5,i=>petal(-56+i*26,-110+(i%2)*20,.75,'plum')))}
 if(eyes(10,15,49)){
  const col=n===10?'scarlet':n===15?'orange':'khaki'
  top(cap(col)+band(col)+(n===15?P('M-119 -166 Q-66 -284 108 -210 L116 -129 Q0 -179 -119 -121Z','#d5f7ff77')+glow('M-62 -170 l44 -42',12):P('M-116 -171 Q-192 -127 -85 -144 Q0 -161 85 -144 Q192 -127 116 -171 Q0 -188 -116 -171Z',col)))
  if(n===10)top(P('M-18 -173 L-31 -221 L0 -238 L31 -221 L18 -173Z','gold')+star(0,-206,.61,'scarlet')+pair(L('M-53 -177 Q-57 -230 -19 -262','#8b2c2b',5)))
  if(n===49)detail(pair(P('M-67 -134 L-22 -69 V8 H-90Z','lime',3))+gem(58,-79,14,'steel'))
  if(n===15)b.back_acc=P('M-103 -142 H106 Q120 -140 120 -119 V9 H-120 V-124Z','orange')+L('M-119 -93 H118',ink,5)
  detail(many(n===10?2:1,i=>at(P('M-91 -66 Q0 -48 91 -66 L94 -46 Q0 -29 -94 -46Z',n===10?'lime':'silver',2)+L('M-88 -55 Q0 -40 88 -55',white,6),0,i*50)))
 }
 if(n===12||n===29)detail(P('M19 -103 H66 V-80 H19Z','ivory',2)+L('M26 -92 H56','#825747',3))
 if(n===13||n===24){
  const a=n===13?'navy':'black'
  detail(pair(L('M-43 -151 L-52 -49',ink,13))+P('M-60 -95 H60 L79 18 H-79Z',a,3)+pair(gem(46,-82,5,'gold'))+L('M-43 -44 H43 V-1 H-43Z','#bbc5cb',3))
  skirt(a,56,'#828595')
  if(n===13){top(cap('rust')+band('rust')+many(9,i=>L('M'+(-94+i*23)+' -170 l'+(40-i*10)+' -67','#803c30',2)));detail(oval(0,-50,18,20,'wheat')+many(4,i=>E(-10+6*i,-42+i%2*5,4,4,'jet')))}
  else {detail(chain()+pair(oval(11,-17,8,8,'steel')+L('M9 -24 L-14 -56','#f8f8f8',4)));top(gem(-107,-66,9))}
 }
 if(n===14)top(pair(gem(108,-72,8,'linen'))+L('M-80 -183 Q-49 -228 11 -246','#ffffff42',5))
 if(n===18){h.switches.eye.angry=h.switches.eye.half;skirt('khaki',121,'#d3ad6a');onFace(pair(L('M78 -98 Q143 55 55 15','#ad8251',3)))}
 if(eyes(20,23,29,35,41,45))tie(n===45?'scarlet':n===35?'coffee':n===29?'navy':'jet')
 if(n===22||n===28){top(band(n===22?'lime':'sky'));detail(pair(L('M-25 -99 Q-50 -61 -77 -92',ink+'66',3)));if(n===28)top(pair(oval(114,-91,10,17,'linen')+L('M114 -87 v28',white,7)))}
 if(n===22||n===28)detail(pair(L('M-60 -138 Q-54 -56 -17 -73 M-35 -58 Q-21 -43 -5 -58',ink+'55',3)))
 if(n===23)detail(P('M26 -83 L43 -101 L61 -83Z','linen',1))
 if(n===25)top(cap('navy')+at(oval(74,-151,76,13,'midnight'),q*16,0))
 if(n===26){h.hair_front=h.hair_front.replaceAll('wheat','mango');onFace(pair(P('M-102 -136 Q-54 -133 -7 -120 Q-13 -61 -67 -82Z','#5d1223c9',5,'#a0283b'))+shineLens)}
 if(n===27){h.hair_front=h.hair_front.replaceAll('blue','scarlet').replaceAll('azure','red');h.hair_back=h.hair_back.replaceAll('blue','scarlet');detail(pair(L('M26 -119 v52','#dad4c9',5))+P('M-39 -49 H39 L76 0 H-76Z','petrol',2))}
 if(n===30||n===44)top(n===30?cap('wheat')+band('coffee')+P('M-112 -163 Q-201 -99 -142 -106 Q2 -168 143 -106 Q192 -105 112 -163 Q0 -201 -112 -163Z','wheat'):band('walnut')+gem(-54,-175,27)+gem(-54,-175,18,'iceblue'))
 if(n===30)detail(pair(L('M-52 -132 L-9 -31',ink,5))+P('M-38 -68 H38 V-8 H-38Z','steel')+gem(0,-39,22,'navy'))
 if(n===32){
  h.hair_back=many(17,i=>oval(128*Math.cos(i*.37),-105+146*Math.sin(i*.37),39,46,'silver'))
  top(many(7,i=>spin(P('M-4 -204 Q-50 -229 -13 -278 Q-11 -256 20 -263 Q-10 -245 21 -220Z','silver',2),(i-3)*25,0,-100)))
  skirt('pearl',91,'#4fbfa6')
  b.hip+=pair(at(P('M-22 -21 L-8 -11 L11 -13 L23 -24 V8 Q-1 26 -23 8Z','wheat',2)+pair(E(10,0,3,4,'jet'))+E(0,6,4,3,'rose'),59,39))
 }
 if(n===33){h.switches.mouth.rest=h.switches.mouth.shout;detail(P('M-79 -115 H79 V51 H-79Z','wheat',3)+L('M-33 -84 H33 M-52 -59 H52 M-43 -34 H43 M0 -15 V7 M0 19 V21','#684630',9))}
 if(n===35)top(band('plum')+at(bow('plum'),-112,-145,.67,.74))
 if(n===36){top(P('M-109 -157 L-143 -223 Q0 -301 143 -223 L109 -157Z','midnight')+band('gold')+gem(0,-266,17,'scarlet'));onFace(P('M-21 -188 H22 V-84 H-21Z','gold',2)+L('M-14 -164 H14 M0 -177 V-96 M-12 -143 H12 V-122 H-12 V-143 M-12 -107 H12','#a54537',3));skirt('midnight',93,'#edba6a');detail(L('M0 -145 V15 M-49 -110 H49 V-30 H-49Z','#fac963',4))}
 if(n===37){
  h.head_base=P('M-130 -11 Q-138 -242 -9 -252 Q140 -260 132 -15 Q89 48 31 13 Q-8 47 -48 16 Q-102 49 -130 -11Z','mist')+glow('M-91 -167 Q-68 -220 -36 -219',9)
  delete h.hair_front
  h.switches.eye.open=face(pair(oval(45,-105,18,25,'slate')+shine(40,-111,5)))
  
  detail(arc(13,87,-127,83,(x,y,i)=>spin(E(x,y,12,8,'none',6,'#465263'),i*37,x,y)))
 }
 if(n===38){
  h.head_base=oval(0,0,45,24,'slate')+P('M-117 -191 Q-117 -223 -90 -223 H90 Q117 -223 117 -191 V-31 Q117 -5 90 -5 H-90 Q-117 -5 -117 -31Z','steel')+pair(oval(119,-109,17,34,'slate')+L('M117 -141 V-251',ink,6)+gem(117,-250,9,'steel'))+face(P('M-97 -171 H95 V-76 H-97Z','midnight')+L('M-76 -163 H60','#84c4d7',4))
  h.hair_front=P('M-39 -224 Q-39 -296 2 -296 Q39 -296 39 -224Z','red')+glow('M-20 -256 l5 -14',7)+L('M-53 -224 H53',ink,8)
  h.switches.eye.open=face(pair(oval(47,-108,16,17,'ice')+E(47,-108,8,9,'navy')))
  h.switches.brow.neutral=face(pair(L('M21 -127 L74 -151','#aeffff',8)))
  h.switches.mouth.rest=face(P('M-43 -56 H43 V-31 H-43Z','navy',2)+many(7,i=>L('M'+(i*11-33)+' -49 v12','#ddfaff',4)))
  detail(P('M-70 -112 H16 V-42 H-70Z','slate')+many(3,i=>L('M-57 '+(-94+i*17)+' h55','#e3e4ee',6))+gem(48,-77,16,'red'))
 }
 if(n===39){
  top(pair(L('M61 -201 Q76 -259 116 -276','#57853b',10)+gem(116,-276,14,'lime')))
  detail(P('M0 -28 Q-76 -77 -42 -100 Q-26 -118 0 -95 Q27 -121 49 -94 Q68 -72 0 -28Z','scarlet',3))
 }
 if(eyes(29,39,41,47,48)){onFace(pair(P('M7 -125 Q59 -136 95 -124 Q87 -70 50 -78 Q8 -75 7 -125Z',n===29||n===47?'#593421ca':'jet',3))+shineLens)}
 if(n===40){h.hair_back=P('M-123 33 Q-212 -286 0 -288 Q209 -280 127 33Z','grape');top(P('M-119 -49 Q-206 -293 0 -294 Q199 -283 125 -46 Q80 -192 0 -213 Q-86 -195 -119 -49Z','grape')+pair(many(4,i=>star(23+i*32,-251+i*i*14,.41)))+gem(0,-183,16)+pair(gem(114,-56,17)));skirt('grape',107,'#ffce6b');detail(chain()+oval(0,-32,41,41,'ice')+shine(-9,-53,11))}
 if(n===42){top(P('M-85 -193 L-105 -337 Q0 -365 105 -337 L85 -193Z','black')+P('M-89 -231 H89 V-193 H-89Z','scarlet')+oval(0,-193,148,21,'black'));detail(scaled(bow('red'),0,-108,.69));b.back_acc=P('M-77 -183 Q-152 -156 -174 108 Q-25 64 165 109 Q164 -151 68 -183Z','scarlet')}
 if(n===43){top(L('M-132 -115 C-160 -356 159 -361 132 -115','#2b234c',29)+L('M-132 -115 C-160 -356 159 -361 132 -115','#fa54fc',8)+pair(oval(123,-106,25,48,'grape')+gem(122,-106,20,'ice')));onFace(P('M-102 -145 Q0 -165 102 -145 L90 -79 Q70 -64 0 -80 Q-91 -58 -96 -86Z','#6626bf77',6,'#90ffe9')+shineLens)}
 if(n===44){onFace(E(-48,-107,38,37,'#a6c7ff66',6,'#bc7623')+L('M-81 -104 Q-144 -47 -93 13','#c99936',3));detail(chain())}
 if(n===45)top(oval(-112,-101,16,25,'black')+L('M-111 -96 Q-94 -28 -38 -43',ink,6)+oval(-38,-43,13,7,'jet'))
 if(n===47)detail(P('M-49 -154 H49 L27 8 H-27Z',skin,2)+chain()+gem(0,-49,23)+L('M8 -61 Q-11 -69 -11 -56 Q-11 -51 0 -49 Q16 -46 9 -38 Q3 -32 -9 -37 M0 -69 V-28','#aa5721',4))
 if(n===48){detail(P('M-35 -139 H35 V17 H-35Z','walnut',2)+P('M-48 -65 H48 V-8 H-48Z','wheat')+gem(0,-39,20,'jet')+gem(30,-54,6,'scarlet'));top(pair(oval(125,-90,17,25,'walnut')))}
 if(n===37){
  b.hip=P('M-97 -17 C-120 106 -168 178 -113 169 Q-80 148 -62 177 Q-27 204 0 177 Q22 148 54 175 Q89 190 102 164 Q130 148 144 160 L94 -17Z','mist')+pair(L('M51 15 Q23 51 56 144','#8198a577',5))
 }
 if(eyes(3,22,28,30,33,39,48,38,37,5,18,40)){
  const shorts=eyes(3,22,28,30,39),robot=n===38
  m.shorts=shorts
  const fabric=shorts||eyes(5,18,33,40)?skin:pants
  m.legs=(cut,side)=>{
   const a=cut('M-41 0 C-41 -54 41 -54 41 0 L43 '+m.thigh+' a43 43 0 0 1 -86 0Z',fabric,shorts?P('M-42 -19 H42 L48 48 Q0 59 -48 48Z',pants,3)+L('M-44 37 q44 10 88 0',ink+'77',3):'')
   const b=robot?cut('M-43 0 A43 43 0 0 1 43 0 L46 '+m.shin+' a46 46 0 0 1 -92 0Z','slate',many(3,i=>L('M-42 '+(i*21-5)+' h84','#282f42',7))):cut('M-43 0 A43 43 0 0 1 43 0 L37 '+m.shin+' a37 37 0 0 1 -74 0Z',fabric)
   const shoe=robot?'black':n===28?'lime':n===39?'fern':n===48?'walnut':n===37?'mist':n===5?'plum':'coffee'
   const foot=robot?cut('M-50 -25 Q-44 -54 0 -53 Q42 -52 53 -22 L69 12 Q74 39 51 42 H-40 Q-64 27 -50 -25Z','black',many(3,i=>gem(-26+i*33,9,14,'steel')),q?1:side):cut('M-41 0 Q-40 -49 35 -22 Q76 -10 67 26 Q60 42 -43 36 Q-57 26 -41 0Z',shoe,robot?many(3,i=>gem(-26+i*32,10,14,'steel')):n===48?many(3,i=>oval(27+i*13,20,11,13,'umber')):glow('M20 -7 l25 9'),q?1:side)
   return {thigh:a,shin:b,foot}
  }
 }
 m.palette=[skin,hair,shirt,pants].map(k=>colors[k][1])
 return m
}
return (c,q)=>c.atlas?require('./legends.cjs')({...api,oval,star,scaled,band,cap,bow},c,q):neighbor(c,q)
}
