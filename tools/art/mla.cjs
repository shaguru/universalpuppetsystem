// My Little Asians. Local drawing coordinates relative to the neck, waist
// and limb sockets. The numbered Master Pack turnarounds guide each design.
module.exports=({P,L,E,G,at,pair,glow,shine,gem,ink,dark,white,colors})=>{
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const spin=(s,a,x=0,y=0)=>G(s,'rotate('+a+' '+x+' '+y+')')
const ring=(s,n,x,y)=>many(n,i=>spin(s,360*i/n,x,y))
const dim=(s,a=.36)=>G(s,'',a)
const gloss=d=>dim(L(d,'#ffecd9',4),.33)
const locks=d=>L(d,'#846252',3)
const beard='#291b22', coal='#221c27'
const star=(x,y,r=6,c=white)=>at(P('M-1 -9 Q0 -2 7 0 Q1 1 0 8 Q-1 2 -8 0 Q-2 -1 -1 -9Z',c,0),x,y,r/8,r/8)
const pearl=(x,y,r=7)=>gem(x,y,r,'linen')
const petal=(x,y,r=1,c='rose')=>at(ring(E(0,-9,6,10,c,1.2,'#ffe2a2'),6,0,0)+E(0,0,6,6,'gold'),x,y,r,r)
const bead=(x,y,r=6)=>E(x,y,r,r,'coffee',2)+shine(x-1,y-2,r*.28)
const heart=P('M0 16 C-5 11 -25 -2 -15 -12 Q-7 -20 0 -10 Q9 -20 16 -11 C24 -2 8 10 0 16Z','rose',1,'#b94053')
const stripe=(x,y,n,dy,dx,c,w)=>many(n,i=>L('M'+(x+i*dx)+' '+y+'v'+dy,c,w))
const arc=(n,r,top,drop,fn)=>many(n,i=>{const t=2*i/(n-1)-1;return fn(r*t,top+drop*(1-t*t),i)})
const note=(x,y,r,angle)=>at(spin(P('M-11 -15 L8 -11 L11 14 L-9 12Z','gold',2)+L('M-6 -9 L3 4',white,3),angle),x,y,r,r)
function portrait(id,q,skin,tall) {
 const size=tall?.85:id===11?1.03:id===15?.95:id===14?.96:1
 const width=({1:1.03,2:1.01,3:1.01,4:.95,5:.94,6:.97,7:1,8:.96,9:.98,10:.96,11:.98,12:.92,13:.9,14:.90,15:1.16})[id]
 const fit=s=>at(s,0,0,size*width*(q?.94:1),size)
 const f=(s,x=0,y=0)=>at(s,x+q*33,y,q?.91:1)
 const warm=id===6?'#99422e':'#c76b54'
 const ear=P('M103 -110 C116 -147 151 -119 139 -88 Q132 -67 103 -72Z',skin,4)+L('M117 -96 Q129 -116 130 -96',warm,4)
 let base=(q?at(ear,0,-5,.94):pair(ear))
 const jaw=tall?'M-104 -115 C-112 -216 -56 -230 0 -230 Q121 -230 106 -112 C118 -59 74 -37 43 -14 Q0 14 -39 -10 C-87 -41 -120 -58 -104 -115Z':
 'M-112 -112 C-122 -221 -48 -236 0 -236 C74 -236 120 -192 112 -107 C148 -14 39 2 0 3 C-74 3 -148 -27 -112 -112Z'
 base+=P(jaw,skin,4.4)+dim(P('M-109 -64 Q-73 21 108 -54 Q92 -16 12 -4 Q-77 -1 -109 -64Z',warm,0),.21)
 if(q)base+=at(ear,7,1,-.96)
 base+=f(pair(dim(E(73,-71,23,13,id===4?'#f93828':'#ee6571'),.36)+L('M62 -73 l4 5 M73 -73 l4 5 M84 -73 l4 5',warm,2.1)))
 const nose=E(0,-76,15,9,warm)+P('M-13 -81 Q-4 -103 10 -85 Q23 -71 5 -70 Q-23 -68 -13 -81Z',skin,0)+shine(-3,-81,4)
 base+=f(at(nose,q*8,0,tall||id===11||id>13?.72:1,1))
 if(tall)base+=f(pair(L('M57 -83 Q65 -76 74 -79 M51 -61 Q63 -49 62 -39',warm,2.3))+dim(L('M-27 -159 Q0 -151 25 -159 M-18 -151 Q0 -145 15 -151',warm,2),.58))
 if(id===12||id===13)base+=pair(pearl(113,-67,11))
 const each=s=>at(s,q*33-45,-107,1,1)+at(s,q*33+(q?40:45),-107,q?-.77:-1,1)
 const pupil=E(1,0,11,14,coal)+E(1,6,7,6,'#6a392f')+shine(3,-6,4)
 const open=E(0,0,22,17,white,2.2)+pupil+L('M-23 -4 Q-5 -31 22 -7',ink,3.5)
 const sleepy=P('M-23 -2 Q-1 -6 22 -1 C17 19 -17 21 -23 -2Z',white,1.8)+E(2,4,9,8,dark)+L('M-25 -3 Q-1 -6 23 -2',ink,4)+shine(5,2,2)
 const fierce=P('M-24 -11 L21 1 C14 22 -17 18 -24 -11Z',white,2)+E(4,3,10,10,dark)+shine(1,-1,3)+L('M-27 -12 Q-7 -3 22 0',ink,4.5)
 const happy=L('M-19 2 Q0 -20 18 1',dark,6), shut=L('M-18 -2 Q-2 10 16 -2',dark,5)
 const eyes={open:each(open),half:each(sleepy),closed:each(shut),happy:each(happy),angry:each(fierce),
  shocked:each(E(0,0,25,27,white,3)+E(0,1,9,12,coal)+shine(3,-3,3))}
 const arch='M-28 -27 Q-17 -50 19 -34 Q27 -29 21 -23 Q-8 -33 -26 -22Z'
 const scowl='M-28 -36 Q-24 -47 -8 -40 L23 -23 Q27 -12 15 -12 L-25 -27Z'
 const browShape=d=>each(P(d,coal,1.8))
 const brows={neutral:browShape([4,7,10,12,13].includes(id)?scowl:arch),sad:browShape('M-27 -22 Q-4 -26 18 -42 Q27 -43 22 -30 Q9 -19 -23 -17Z'),angry:browShape(scowl)}
 const grin=P('M-37 -10 Q1 -2 37 -10 Q29 24 -3 22 Q-29 21 -37 -10Z','#7c2536',3.4)+P('M-31 -7 Q0 1 31 -7 Q26 5 0 6 Q-26 6 -31 -7Z',white,0)+P('M-19 13 Q0 4 17 13 Q1 25 -19 13Z','#ff7580',0)
 const teeth=P('M-35 -7 Q-5 -1 35 -9 Q11 29 -21 11Z',white,3)+L('M-25 1 Q1 5 25 0','#d1b9aa',1.7)
 const frown=L('M-18 5 Q0 -5 19 5',ink,4)
 const smile=L('M-21 -3 Q0 13 21 -3',ink,4.2)
 const lips=P('M-21 2 Q-6 -12 0 -7 Q7 -11 21 2 Q0 15 -21 2Z',id===11?'#d58470':'#be3458',2,'#95304b')+L('M-16 1 Q0 -2 16 1','#752240',2)
 const grit=P('M-34 8 Q-32 -16 -7 -12 L16 -12 Q33 -13 34 10 Q14 4 -8 6 Q-29 14 -34 8Z',white,3)+L('M-21 -1 H23','#b4958a',2.6)
 const incisors=P('M-17 -6 Q0 -3 17 -6 L16 9 Q13 15 0 12 Q-13 15 -16 9Z',white,2.4)+L('M0 -4 V12','#a38683',1.9)
 const bright=P('M-32 -9 Q1 0 32 -9 Q19 28 0 22 Q-23 25 -32 -9Z','#86334b',3)+E(0,15,10,5,'rose')+incisors
 const rest=[null,grin,teeth,frown,grit,smile,smile,spin(grit,-8),teeth,smile,lips,frown,lips,lips,bright,grin][id]
 const vowel={rest,smile:grin,a:at(grin,0,0,.78,1.25),ei:teeth,o:E(0,0,14,18,'#7b2838',3)+E(0,9,8,5,'rose'),u:E(0,0,8,11,'#8c3242',3),
 fv:P('M-21 -3 Q-1 -8 22 -4 Q14 15 -16 6Z',white,3)+L('M-10 7 Q0 -2 15 5',ink,3),shout:at(grin,0,-3,1.14,1.38),frown}
 if(id===14)Object.assign(vowel,{smile:bright,a:at(bright,0,0,1,1.3),ei:teeth+incisors,shout:at(bright,0,-3,1.27,1.32)})
 const mouth=Object.fromEntries(Object.entries(vowel).map(([k,s])=>[k,fit(f(at(s,0,id===5||id===6?-42:-43,id>=10?.83:1,.89)))]))
 const h=hair(id,q,skin,f)
 return {head_base:fit(base),...Object.fromEntries(Object.entries(h).filter(([k,v])=>v).map(([k,v])=>[k,fit(v)])),
 switches:{eye:mapArt(eyes,fit),brow:mapArt(brows,fit),mouth}}
}
const mapArt=(o,fn)=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,fn(v)]))
function hair(id,q,skin,f){
 const top=(s,dx=0)=>at(s,dx+q*18,0,q?.98:1)
 let hair_back='',hair_front='',headgear=''
 const cap=P('M-112 -103 C-157 -280 141 -302 114 -104 L99 -133 Q85 -190 0 -178 Q-86 -196 -99 -135Z','jet')
 const tuft=P('M-110 -117 Q-137 -168 -114 -201 L-130 -197 Q-114 -218 -95 -215 L-91 -245 Q-76 -230 -66 -231 Q-53 -256 -18 -267 Q-27 -250 7 -240 L6 -257 Q33 -239 62 -237 L51 -253 Q93 -247 103 -215 L124 -220 L115 -194 L131 -187 L114 -112 L97 -145 Q92 -203 52 -198 L1 -186 Q-54 -207 -75 -190 Q-101 -179 -110 -117Z','jet')+
   P('M-59 -234 L-18 -212 L-34 -233 L33 -207 Q-18 -205 -59 -234Z M44 -228 L87 -206 L76 -221 L99 -205 Q83 -230 44 -228Z','#61545a',0)
 const stash=pair(P('M3 -62 Q7 -71 27 -64 Q42 -62 47 -46 Q42 -55 28 -55 L7 -54Z','cocoa',1.3))
 const goatee=P('M-37 -15 Q-19 -4 -8 -19 L9 -19 Q14 -6 37 -16 Q37 0 9 10 L0 16 L-11 9 Q-36 2 -37 -15Z','jet',2)+L('M-9 -6 L0 7 L8 -6','#584143',2)
 const beardArt=P('M-105 -92 Q-100 -50 -59 -44 Q-47 -71 -4 -65 L-5 -53 Q-34 -58 -38 -37 Q-42 -7 -12 -17 Q2 -25 16 -16 Q42 -10 39 -36 Q39 -54 6 -54 L6 -65 Q47 -69 57 -43 Q95 -52 104 -88 C113 -35 77 -5 39 7 L0 27 Q-115 -1 -105 -92Z',id===6?'cocoa':'jet',3)+
   pair(L('M49 -31 Q54 -6 28 3 M24 -10 L14 9 M69 -34 L61 -18',id===6?'#714335':'#504750',3))
 const glasses=(c,sun=false)=>{
   const lens='M7 -118 Q36 -136 91 -124 Q105 -122 97 -89 Q95 -69 68 -68 L33 -69 Q6 -72 7 -118Z'
   return L('M-20 -106 Q0 -116 20 -106 M93 -117 L115 -115 M-93 -117 L-115 -115',c,9)+
   pair((sun?P(lens,'cocoa',0):dim(P(lens,white,0),.08))+L(lens,c,7)+glow('M84 -115 L76 -104 M91 -110 L85 -102',3))
 }
 if(id===1){
  hair_front=top(P('M-110 -115 L-120 -159 L-133 -152 L-118 -194 L-130 -196 L-76 -231 L-88 -245 Q-23 -236 6 -250 Q23 -256 56 -240 L50 -258 L76 -233 L97 -236 L88 -224 Q118 -210 130 -173 L117 -177 L113 -110 L98 -152 L76 -164 L53 -192 Q46 -171 26 -161 L35 -185 Q14 -156 -23 -152 L-12 -181 Q-41 -157 -58 -159 L-45 -177 L-96 -153Z','jet')+
  P('M-79 -197 Q-52 -234 12 -232 L-31 -217 L-17 -216 L-48 -201 L-43 -210Z','#675251',0))
  headgear=f(glasses(ink)+P('M-11 -122 L13 -119 L10 -101 L-11 -103Z','linen',1.7)+L('M-7 -106 L7 -118','#b8b6b6',2))
 }else if(id===2){
  hair_front=cap+dim(f(stash+many(13,i=>L('M'+(i*4-24)+' -16 l2 5',beard,1.4))),.53)
  headgear=spin(top(E(0,-181,167,24,'coffee',4)+P('M-106 -184 L-79 -272 Q-77 -290 -47 -284 L-19 -280 Q22 -298 55 -285 Q69 -282 76 -255 L99 -180Z','wheat')+
  P('M-91 -224 Q-18 -239 90 -218 L99 -183 L-101 -179Z','coffee',3)+P('M-165 -181 Q-156 -206 -77 -198 Q22 -214 161 -183 Q170 -167 143 -169 Q-39 -187 -141 -164 Q-167 -161 -165 -181Z','wheat')+
  P('M-68 -261 Q-43 -288 -17 -267 Q-39 -267 -61 -241Z M17 -269 Q64 -278 65 -241Z','#ba885e',0)+glow('M-144 -182 Q-92 -192 -39 -193')), -9,0,-180)
 }else if(id===3){
  hair_front=cap
  const foil='M-126 -133 L-117 -187 L-98 -222 L-49 -248 L-18 -284 L-8 -311 L35 -342 L25 -293 L46 -266 L51 -247 L98 -214 L117 -171 L122 -138 Q13 -182 -126 -133Z'
  headgear=top(P(foil,'steel',5)+
    P('M-116 -181 L-60 -215 L-83 -175 L-39 -186 L-10 -156 L-97 -150Z M-10 -310 L31 -336 L13 -289 L-20 -265Z M-65 -232 L-9 -217 L-25 -254Z M15 -202 L53 -243 L67 -197 L103 -180 L52 -164Z','#eef4fc',0)+
    P('M-84 -177 L-65 -215 L-48 -200Z M-19 -259 L35 -269 L-3 -236Z M-7 -159 L-45 -187 L16 -203Z M47 -243 L75 -220 L51 -209Z M62 -195 L108 -188 L88 -154Z','#757f97',0)+
    L('M-117 -152 L-62 -211 L-28 -214 L11 -283 L-6 -302 M-63 -211 L18 -201 L43 -226 L87 -209 M-17 -161 L11 -198 L42 -169','#d8e1ef',4)+star(-47,-202,14)+star(51,-217,9))
 }else if(id===4){
  hair_front=cap
  const fire=P('M-112 -147 C-153 -198 -119 -240 -132 -263 Q-105 -256 -100 -231 C-103 -281 -59 -280 -74 -315 Q-46 -307 -40 -276 C-27 -315 -48 -334 2 -372 C-7 -321 59 -319 49 -260 Q73 -288 63 -309 Q102 -294 98 -235 L123 -258 C111 -215 153 -201 108 -146 Q34 -187 -112 -147Z','flame',4,'#b43222')+
    P('M-101 -175 Q-127 -194 -105 -226 L-92 -205 Q-87 -248 -57 -269 Q-63 -233 -47 -229 Q-8 -278 -12 -324 C10 -296 51 -264 31 -236 Q62 -252 72 -270 L85 -213 Q103 -238 108 -226 Q94 -196 103 -167Z','#ffba21',0)+
    P('M-77 -195 Q-88 -222 -59 -240 Q-55 -213 -31 -207 L-12 -256 L-6 -234 Q10 -250 11 -280 C39 -239 19 -235 39 -213 L66 -241 Q64 -212 82 -193Z','#fff186',0)+
    P('M-134 -270 Q-151 -284 -127 -307 Q-118 -285 -134 -270Z M51 -323 Q23 -343 41 -377 Q40 -359 55 -352 Q63 -341 51 -323Z M124 -269 Q99 -277 110 -305 Q129 -285 124 -269Z','orange',2,'#ce3d1c')
  const lens=E(53,-185,39,36,'steel',5)+E(53,-185,30,28,'jet',3)+E(53,-185,25,23,'#455363')+
   P('M29 -184 L49 -208 Q58 -208 64 -205 L37 -166Z M48 -163 L71 -196 L75 -189 L59 -163Z','#94aecc',0)+shine(37,-194,5)
  headgear=top(fire)+P('M-116 -177 Q0 -211 116 -177 L114 -147 Q0 -183 -114 -147Z','jet')+f(L('M-37 -182 Q0 -200 37 -182','#747179',13)+pair(lens))
 }else if(id===5){
  hair_back=at(E(0,-261,49,45,'jet',4)+E(2,-266,34,35,'jet',2)+gloss('M-34 -262 Q-29 -294 0 -295')+
    P('M-36 -240 Q-77 -242 -85 -257 Q-75 -229 -32 -222 L37 -224 Q25 -254 -36 -240Z','spruce',3),-q*65,-2)
  hair_front=P('M-112 -95 Q-138 -229 -25 -240 C33 -251 144 -222 111 -95 Q98 -121 96 -158 Q83 -213 6 -184 Q-71 -212 -92 -161Z','jet')+
    dim(pair(L('M11 -202 Q59 -232 26 -231 M73 -212 Q87 -180 109 -165 M51 -216 Q58 -194 76 -187','#8a8081',4)),.43)+f(beardArt)
 }else if(id===6){
  const leaf=P('M-48 -219 Q-57 -275 0 -354 Q56 -282 49 -219 L0 -170Z','ivory',5,'#c48a3e')+
   P('M-26 -228 Q-39 -260 0 -329 Q37 -269 27 -228Z','#ffe497',2,'#fffdf4')+L('M0 -226 V-305','#fff4cf',4)
  const halo=at(spin(ring(at(leaf,0,-13,.94,.94),8,0,-115),22.5,0,-115)+ring(leaf,8,0,-115),q*-56,0,q?.66:.91,.90)
  hair_back=halo+at(P('M-132 -124 C-188 -194 -70 -281 -2 -250 C95 -275 186 -185 137 -108 C165 -69 133 -48 167 -33 Q154 -9 136 -12 Q154 24 94 12 C68 39 34 17 -9 29 Q-84 45 -104 10 Q-142 24 -149 -3 Q-177 -18 -147 -42 Q-164 -79 -132 -124Z','cocoa',5)+
    pair(locks('M122 -100 C91 -68 158 -49 120 -25 M106 -40 Q92 -19 119 -8')),q*-24,0)
  hair_front=top(P('M-107 -108 Q-120 -148 -87 -165 C-31 -163 -46 -218 15 -203 C66 -222 45 -151 111 -156 Q124 -135 106 -106 Q147 -120 126 -152 Q163 -162 139 -194 C94 -215 106 -272 39 -249 C0 -282 -70 -258 -97 -221 Q-113 -185 -139 -182 C-161 -151 -130 -127 -107 -108Z','cocoa',4.4)+
   L('M-131 -170 C-70 -160 -103 -250 -27 -239 Q5 -236 17 -210 Q62 -266 94 -203 Q110 -171 137 -177','#794932',7)+
   gloss('M-113 -181 Q-95 -188 -88 -210 M-76 -219 Q-49 -246 -23 -228 M50 -226 Q67 -232 78 -214'))+f(beardArt)
  headgear=f(many(6,i=>dim(E(0,-160,15+i*3,19+i*3,'#ffbc29'),.12))+
   P('M0 -185 C38 -135 -32 -135 0 -185Z','gold',2.8,'#ea8022')+E(0,-158,5,8,white))
 }else if(id===7||id===8){
  hair_front=top(tuft)+f(stash+goatee)
  headgear=id===7?f(L('M23 -43 L80 -19','#9d6538',6)+L('M23 -44 L79 -20','#ffe0a2',3)):f(glasses('#a16d3b',true)+L('M-80 -129 H80','#d5a354',5))
 }else if(id===9){
  hair_front=cap+f(goatee+dim(stash,.56))
  headgear=spin(top(P('M-113 -158 Q-5 -195 108 -158 L111 -186 L-119 -193Z','jet')+
   P('M-145 -187 C-122 -245 84 -324 123 -225 Q139 -183 100 -174 C26 -194 -55 -159 -110 -153 Q-160 -148 -145 -187Z','scarlet',5)+
   L('M-15 -247 l-17 -18','#971832',10)+glow('M-111 -197 Q-79 -229 -34 -233',6)+L('M52 -202 Q86 -199 117 -217','#ae1932',4)), -6,0,-209)
 }else if(id===10){
  hair_back=at(E(0,-132,161,121,'jet',4),-q*12,0)
  const roller=(x,y,d,c)=>at(spin(P('M-33 -20 Q-46 -1 -33 20 L29 20 Q43 0 29 -20Z',c,3)+P('M-27 -20 Q-40 -2 -27 20 H18 Q9 0 18 -20Z','jet',2)+L('M-23 -9 L-15 1 L-9 -8 L2 0 L9 -10','#796069',4)+E(30,0,13,20,c,3)+E(32,0,6,12,'jet',2)+glow('M27 -12 l4 -2',3),d),x,y,1.38,1.42)
  hair_front=top(P('M-117 -107 Q-148 -194 -54 -233 Q35 -253 116 -199 L108 -105 Q98 -166 68 -174 L-63 -174 Q-98 -171 -117 -107Z','jet')+pair(roller(113,-246,36,'gold')+roller(169,-188,-23,'aqua')+roller(176,-117,14,'rose')+roller(139,-55,-22,'aqua'))+roller(-12,-289,-8,'rose')+roller(2,-221,7,'rose'))
  headgear=f(L('M15 -40 L87 -16',ink,6)+L('M16 -40 L86 -16','#f7d8ac',3))
 }else if(id===11){
  hair_back=at(P('M-132 -150 C-118 -297 131 -288 132 -153 Q143 -71 166 -22 L150 -27 L144 9 L127 -2 L105 26 L88 3 Q0 25 -94 4 L-120 16 L-137 1 L-149 10 Q-167 -48 -132 -150Z','jet')+pair(gloss('M114 -109 Q122 -83 119 -42 M135 -68 L141 -31')),q*-29,0)
  hair_front=top(P('M-117 -27 C-154 -201 -102 -251 0 -245 C94 -253 154 -167 109 -29 L92 -132 L71 -166 L78 -145 L38 -154 L17 -196 L22 -156 Q4 -173 -3 -208 L-25 -154 L-71 -142 L-63 -166 L-94 -136Z','jet')+
    P('M-110 -183 Q-55 -225 15 -220 L-27 -208 L-36 -184 L-89 -170 L-74 -189Z M32 -215 L77 -206 L99 -180 L51 -189Z','#564d57',0))
 }else if(id===14){
  // Long, high side ponytail, flyaway locks and plum wire frames.
  hair_back=at(P('M50 -202 C50 -326 201 -310 184 -167 C179 -109 145 -45 189 26 Q141 25 131 -24 Q132 26 148 48 C61 13 103 -104 83 -166Z','jet',5)+
    gloss('M90 -259 C139 -299 182 -237 167 -171 M156 -151 Q125 -47 154 -12')+
    P('M45 -217 L64 -267 Q88 -271 116 -237 L81 -199Z','lilac',4)+star(82,-234,15,'cream'),-q*18,0,-1,1)
  hair_front=top(P('M-111 -72 C-162 -163 -98 -268 -13 -251 Q89 -255 117 -176 Q125 -139 103 -75 L89 -159 Q34 -155 -4 -213 Q2 -180 27 -158 Q-25 -165 -42 -198 Q-42 -174 -92 -153Z','jet')+
    gloss('M-105 -170 Q-102 -219 -50 -229 M-83 -193 Q-78 -208 -61 -215 M20 -225 Q62 -222 81 -192')+
    L('M-93 -162 Q-64 -188 -55 -209 M48 -186 Q24 -198 15 -219','#584758',3)+
    at(spin(P('M-17 -5 H15 Q26 0 15 6 H-17 Q-27 0 -17 -5Z','mango',2),-36),-92,-176))
  const lens=E(49,-103,42,38,'none',6,'#472e4a')+L('M20 -114 Q22 -124 35 -130','#ffffff',3.7)+E(80,-119,3,3,'#ffe09c')
  headgear=f(L('M-105 -111 L-91 -107 M91 -107 L106 -111 M-8 -106 Q0 -112 8 -106','#472e4a',6)+pair(lens))
 }else if(id===15){
  const bun=E(108,-190,58,55,'jet',4)+L('M74 -218 Q128 -267 151 -201 Q155 -172 129 -164','#534553',4)+gloss('M100 -226 Q121 -234 137 -213')
  hair_back=at(pair(bun)+P('M-115 -137 C-145 -63 -154 5 -85 9 Q-35 27 0 8 Q63 28 102 2 Q155 -6 119 -161Z','jet',4),-q*21,0)
  hair_front=top(P('M-111 -78 Q-141 -198 -65 -230 Q9 -267 76 -222 Q139 -185 110 -79 L91 -148 Q71 -161 59 -183 Q55 -157 11 -158 L5 -179 Q4 -153 -39 -155 L-38 -178 Q-51 -148 -93 -147Z','jet',4)+
    gloss('M-80 -193 Q-40 -239 19 -220 M38 -214 Q57 -213 69 -199')+
    pair(L('M-99 -126 Q-98 -86 -111 -68','#473344',5)+petal(-105,-175,1.06,'cream')+petal(-122,-154,.56,'mango')))
  headgear=f(pair(E(68,-59,3.6,3,'#bc705d')+E(78,-64,2.8,3,'#bc705d')+E(78,-54,2,2,'#bc705d')))
 }else if(id===12){
  hair_back=at(P('M-101 8 Q-150 -18 -157 -105 L-134 -202 Q-34 -294 50 -232 Q140 -224 153 -105 Q138 -18 88 5 L99 -61 L-97 -63Z','jet'),-q*25,0)
  hair_front=top(P('M-145 -102 C-80 -171 -86 -284 33 -233 C112 -245 150 -146 126 -81 Q81 -118 53 -172 Q11 -222 -46 -148 Q-100 -97 -145 -102Z','jet')+
   P('M-129 -122 Q-22 -283 31 -213 L46 -184 C-6 -250 -46 -123 -129 -122Z','ivory',2)+gloss('M64 -206 Q95 -199 108 -168'))
  headgear=f(pair(L('M3 -112 Q27 -132 99 -128 Q78 -58 17 -90Z',ink,6)+glow('M67 -120 L48 -105',3))+L('M-8 -106 H9',ink,6))
 }else{
  hair_back=at(P('M-90 2 C-132 3 -170 -55 -153 -75 Q-183 -120 -146 -141 C-168 -241 -32 -266 6 -254 Q140 -256 141 -148 Q181 -127 153 -72 Q164 -12 92 -3Z','cocoa',5),-q*30,0)
  hair_front=top(P('M-116 -61 Q-170 -80 -132 -144 C-137 -220 -54 -271 -2 -234 C67 -279 155 -200 134 -143 Q166 -103 116 -66 L89 -138 Q57 -193 4 -161 Q-21 -189 -60 -160 Q-96 -124 -116 -61Z','cocoa')+
    pair(gloss('M10 -211 Q55 -246 92 -201 Q104 -179 118 -179 M21 -190 Q57 -213 105 -155')))
  headgear=at(f(glasses('#e1b56f',true)),0,-129,.8,.8)
 }
 return {hair_back,hair_front,headgear}
}

// Garment construction. The shoulder and torso use the same local fabric.
const circuit=(x,y,k=1)=>at(L('M-13 32 V12 L0 0 V-25 M-2 32 V16 L12 3 V-14 M10 32 V21 L23 9 V-24','#b2ffff',2.6)+
  [[0,-25],[12,-14],[23,-24]].map(([a,b])=>E(a,b,3.5,3.5,'ice',1.8,'#eaffff')).join(''),x,y,k,k)
const soot=(x,y,r)=>at(dim(E(0,0,16,12,'coffee'),.43)+dim(E(-5,3,13,13,'#6a3724'),.41)+many(8,i=>spin(E(4+i%3*5,15+i%3*3,2+i%3,3,'#945735'),47*i)),x,y,r,r)
const print=(x,y,n,k=.75)=>at(many(n,i=>at(L('M2 -5 C-7 -15 -14 4 -2 6 L4 5 L4 1 H0 M12 -4 C4 -11 2 6 10 7 L16 4 V0 H11','#a5734d',2.2),i%2*15,23*i)),x,y,k,k)
const floral=(x,y,k=1)=>at(pair(P('M6 9 Q13 30 31 28 Q23 11 6 9Z','#98b95a',1.5,'#f2cf75'))+petal(0,0,1.08,'rose')+petal(22,-14,.48,'ivory'),x,y,k,k)
const brocade=(x,y,k=1)=>at(P('M-4 3 C-9 -37 42 -36 29 -11 Q24 -1 16 -6 C10 -9 11 -18 21 -16 M-23 24 Q8 17 0 3','none',2.6,'#f4ce69')+petal(-7,1,.84,'gold')+P('M-2 11 Q15 8 23 21 Q7 28 -2 11Z','#dcb566',1.5,'#fffabe'),x,y,k,k)
const tiger=many(5,i=>at(P(i%2?'M6 -5 Q23 4 52 2 L48 14 Q27 6 6 -5Z':'M0 10 Q8 -7 44 -6 Q16 0 0 10Z',coal,0),0,i*27))
const dragon=P('M-4 -29 L-15 -41 L-10 -18 Q20 -5 4 6 C-31 27 -10 55 13 48 Q-21 44 10 18 C40 -4 -6 -18 16 -30 L8 -30 L2 -46Z','gold',1.4,'#ffe077')+
 L('M0 -22 Q39 -16 12 -8 M-6 18 L-20 18 L-19 27 M7 12 L22 18 L24 11 M-6 36 L-21 38','#ffd477',3)+E(1,-28,2,2,ink)
const cans=(red)=>pair(at(spin(P('M-21 -54 Q-18 -67 5 -62 Q29 -58 21 -12 Q17 4 -7 0 Q-28 -6 -21 -54Z','jet')+
 E(10,-31,15,26,red?'scarlet':'steel',3)+E(12,-31,8,18,red?'gold':'jet',2)+glow('M5 -48 L2 -37',3),16),71,0,.9,.9))
const chain=(n=13,h=38)=>arc(n,52,-8,h,(x,y,i)=>E(x,y,i%2?5:7,i%2?7:5,'none',3.5,'#f5b532')+shine(x-2,y-3,2.3))
function dress(id,q,skin,shirt,H,tall){
 const map=s=>at(s,0,-H,1,H/140)
 const chest=(s,k=1)=>at(s,q*19,0,k*(q?.89:1),1)
 const body='M-103 130 Q-112 86 -65 9 Q-48 -25 0 -23 Q51 -22 67 10 Q108 87 103 130 Q0 155 -103 130Z'
 const naked=[1,2,7].includes(id)
 let cloth=P(body,naked?skin:shirt,0),deco='',end=''
 const pocket=(x,y)=>at(P('M-17 -19 L18 -19 L16 9 Q1 20 -16 9Z','linen',2)+L('M-10 -9 L-14 -30 M2 -9 L4 -30',ink,5)+L('M12 -11 V-29','#ed4b41',5),x,y)
 const belly=E(0,112,7,5,'#bc7254')+E(1,114,5,3,skin)+glow('M-26 93 Q-13 86 -2 89',4)
 if(naked)deco+=belly
 if(id===1){
  cloth+=P('M-57 -2 Q-53 41 0 33 Q48 40 56 -3 Q71 42 91 85 Q11 65 -93 85 Q-63 33 -57 -2Z','ivory',3)+
  dim(stripe(-62,28,17,40,8,'#bdab89',1.6),.48)+L('M-83 75 Q-9 57 82 76','#ccac88',3)+glow('M-73 68 Q-14 49 69 66',4)
  deco+=at(cans(false),0,51,.77,1)
 }else if(id===2||id===7){
  const collar=P('M45 -6 L71 5 Q106 86 115 147 L60 156 Q40 66 45 -6Z',shirt,3.6)+P('M36 0 L61 4 L77 34 L58 39 L75 50 L41 79Z',shirt,2.7)
  cloth+=pair(collar+(id===2?at(dragon,70,92,.83,.98)+star(90,127,10,'#ffda49'):at(tiger,39,15,1.08,1.06)))
  deco+=chain(15,id===2?54:38)
  if(id===2)deco+=gem(0,63,18,'jade')+L('M-4 54 Q-15 70 -2 74 Q8 73 4 64','#096d54',3)+
   at(P('M0 0 Q23 1 27 19 Q4 19 0 0Z','#39804e',2)+E(0,0,16,16,'berry',2)+L('M-9 0 Q-8 -12 6 -8 Q13 3 1 8 Q-5 8 -2 0','#8a183d',2.6),47,42)
 }else if(id===3){
  cloth+=P('M-103 120 L-103 150 L-16 155 L0 138 L15 155 L103 150 L103 120','sky',3)+stripe(-79,47,11,98,16,'#ceeeff',4)
  deco+=P('M-49 0 L0 52 L50 0 L72 28 L53 30 L58 46 L0 61 L-55 43 L-51 29 L-72 30Z','sky',3)+P('M-32 -3 L0 52 L35 -3Z',skin,3)+
    L('M0 59 V138','#3b536d',3)+many(3,i=>pearl(9,72+i*24,4.5))+P('M29 68 H66 V96 Q44 108 29 94Z','sky',2)+L('M30 75 H65',ink,2)
 }else if(id===4){
  cloth+=P('M-42 -2 Q0 42 43 0 L62 133 Q0 152 -62 133Z','ivory',3)+
   pair(P('M44 -5 L68 13 L86 66 L114 165 L99 160 L82 169 L51 166 L40 68 L26 32Z','linen',3)+P('M46 -8 L66 19 L48 24 L60 35 L41 70 L25 9Z','linen',2.6))+
   pair(L('M58 109 L93 103 L98 135 Q84 143 63 143Z','#9a8882',2.3))+soot(8,94,.64)+soot(-59,98,.74)+soot(75,147,.64)+soot(47,28,.52)+pocket(58,84)
  deco+=L('M-25 64 Q0 56 26 64','#d4ae80',2.5)
 }else if(id===5){
  cloth+=P('M-99 111 Q-102 131 -109 165 Q0 186 108 165 L99 111Z','sage',3)+pair(circuit(60,92,.81))
  deco+=P('M-41 -6 L26 36 L-81 105 L-89 85 L-15 36 L-56 4Z','mint',3)+P('M40 -7 L65 6 L-84 111 L-92 93Z','mint',3)+
   arc(21,69,-8,88,(x,y)=>bead(x,y,7))+P('M-5 81 H5 L9 104 H-8Z','coffee',2)+gem(0,83,6,'coffee')
  end+=P('M-101 115 Q0 132 101 115 L105 140 Q0 162 -105 140Z','spruce')+L('M-79 129 Q0 146 81 125','#244e47',3)
 }else if(id===6){
  cloth+=P('M-98 108 L-111 151 Q-2 173 111 151 L99 108','amber',3)+L('M-96 120 L-99 146 Q0 159 99 146 L96 120','#ffe595',3)
  deco+=P('M-57 -4 L-22 27 L-22 75 L0 94 L22 75 L22 27 L57 -4 L42 -8 L0 32 L-40 -7Z','#e37b1c',2.8,'#fff3a6')+
   pair(many(6,i=>at(spin(E(0,0,3.2,6,'cream'),42),31,27+i*10))+L('M39 26 V82 L8 104','#ffe18f',2.4)+many(5,i=>at(spin(E(0,0,2.9,5,'cream'),-40),35-i*6,87+i*4)))+many(3,i=>gem(0,42+i*13,3.5,'cream'))+star(0,100,8,'#fff1a1')+glow('M-72 115 Q-65 105 -57 105',5)
 }else if(id===8){
  cloth+=many(5,i=>print(-71+i*33,39,6,.69))
  deco+=P('M-57 -5 L-74 20 Q-26 27 0 60 Q20 29 73 15 L59 -6Z','wheat',3)+L('M0 54 V138','#895836',3)+
  L('M-65 -3 L73 102',ink,16)+at(spin(P('M-47 -18 Q-46 -32 -29 -31 H38 Q56 -29 52 -7 L48 16 Q46 27 32 29 H-30 Q-50 25 -47 -18Z','jet',4)+L('M-38 -9 L41 -5','#ceb794',3)+gem(-28,-6,5,'gold'),27),28,84)
  end+=P('M-101 120 Q0 140 101 120 L105 138 Q0 162 -105 138Z','coffee',3)
 }else if(id===9){
  cloth+=P('M-45 -10 L43 -10 L49 138 Q0 150 -50 138Z','jet',3)+pair(L('M44 12 L49 133 L99 128 M66 112 L87 92','#ffcd56',6))
  deco+=chain(15,66)+at(cans(true),0,47,.79,1)
 }else if(id===10){
  cloth+=floral(-33,47,1.04)+floral(49,74,1.2)+floral(-66,105,.74)+petal(49,32,.5,'cream')
  deco+=P('M-47 -12 L17 88 L-14 141 L-38 138 L-6 86 L-66 4Z','ivory',3)+P('M53 -9 L-30 140 L-8 146 L70 4Z','ivory',3)+many(6,i=>petal(47-i*10,15+i*19,.25,'rose'))
  end+=P('M-100 117 Q0 135 100 117 L102 138 Q0 152 -102 138Z','ivory',3)
 }else if(id===11){
  cloth+=P('M-43 -3 L40 -3 L50 119 H-49Z','linen',2)+pair(L('M49 4 L53 127','#618572',6)+many(3,i=>gem(63,53+i*27,4,'sage')))
  deco+=at(heart,5,60,1.25,1.25)+star(28,43,8,'gold')+L('M-58 0 L77 152',ink,10)+at(spin(P('M-30 -25 H29 L32 25 Q0 32 -28 25Z','jet',3)+L('M-29 -4 Q0 5 30 -3','#856959',2)+gem(1,0,4,'gold'),-12),73,147)
 }else if(id===14){
  cloth+=P('M-45 -3 L0 56 L45 -3Z','linen',2)+L('M-48 -3 L0 64 L48 -3','#6d5499',10)+L('M-49 -3 L0 61 L49 -3','#fff2e1',5)
  deco+=P('M-38 1 L-2 14 L-33 31Z M36 1 L1 14 L34 31Z','violet',2)+gem(0,14,7,'mango')+
    pair(P('M42 69 L62 90 L42 111 L22 90Z','violet',1.5,'#cabcff')+L('M20 71 L62 111 M20 111 L62 71','#fff4ce',2.5))+at(heart,0,92,.88,.88)
  end+=P('M-101 117 Q0 128 101 117 V138 Q0 151 -101 138Z','violet',2)+stripe(-92,126,19,12,10,'#c4afe9',2.5)
 }else if(id===15){
  cloth+=pair(P('M-42 -1 Q-51 35 0 54 Q-90 45 -82 16 Q-79 -5 -42 -1Z','peach',2.4))
  deco+=P('M-56 114 L-37 77 H37 L56 114 Q0 129 -56 114Z','peach',2.7,'#ae473d')+
   pair(L('M24 38 L28 69','#ffefbc',4)+E(28,68,4,7,'cream',1.5)+L('M33 81 L49 106','#ffc989',3))+
   at(heart,0,92,.8,.8)+petal(0,41,.75,'ivory')
  end+=P('M-100 123 Q-5 142 100 123 L100 144 Q0 165 -100 144Z','mango',3)+L('M-93 136 Q0 151 93 136','#fff1c1',3)
 }else if(id===12){
  cloth+=pair(P('M0 109 L13 155 L109 146 L99 118','plum',3)+L('M48 112 L84 103 L87 111 L53 120Z','#6c2242',2.4))
  deco+=P('M-50 -9 L0 98 L50 -8Z','linen',3)+pair(P('M39 -6 L67 19 L47 23 L62 32 L0 99Z','plum',3))+gem(0,106,6,'jet')
 }else{
  cloth+=brocade(42,48,.92)+brocade(-53,99,.8)+brocade(47,117,.68)
  deco+=L('M17 0 L-42 45 L-39 144','#ffd67a',4)+arc(13,61,-4,49,(x,y)=>pearl(x,y,7.5))
 }
 const scale=tall?.92:id===14?.76:id===15?1.30:1
 const bodyFit=s=>at(s,0,0,(q?.93:1)*scale)
 let hip=P([2,4,6,7].includes(id)?'M-96 -26 L96 -26 Q102 9 91 34 Q0 26 -91 34Z':'M-96 -26 L96 -26 Q102 9 91 35 Q0 48 -91 35Z',pants(id),4)
 if(id===4)hip+=L('M-7 0 V21 Q10 22 10 0','#795740',2.2)+gem(0,5,4,'khaki')
 // The yoke bridges the two moving trouser legs. Keep the hems off the hip.
 if([1,11,14,15].includes(id)){
   hip=P('M-101 -23 H101 L99 22 Q65 29 16 29 L0 39 L-17 29 Q-60 30 -99 22Z',pants(id),3)
   if(id===1)hip+=many(10,i=>L('M'+(i*20-90)+' 2 v24',i%2?'#b64442':'#ffdf91',5))+L('M-98 12 H98 M-98 24 H98','#ffded1',4)+pocket(-69,18)
   else hip+=L('M-95 7 Q0 18 95 7 M-9 12 V33 Q9 35 9 12','#bcd6e9',2)+gem(0,13,5,'mango')
 }
 if(id===7)hip+=L('M-73 9 H73',ink,15)+P('M-21 -4 H21 V21 H-21Z','gold',3)
 if(id===10)hip=P('M-95 -17 L95 -17 Q131 80 135 148 L24 162 L0 42 L-24 162 L-134 148Z','aqua')+pair(floral(62,52,1.36)+floral(94,115,1.38)+petal(58,125,.64,'ivory')+L('M2 10 L25 157','#ffe2b5',8))+P('M12 -13 L30 -9 L54 72 L34 77Z','ivory',2)

 if(id===12)hip=P('M-96 -16 H96 Q135 43 128 122 Q0 142 -128 122 Q-135 25 -96 -16Z','jet')+gloss('M-79 44 V91')
 if(id===13)hip=P('M-92 -24 H92 Q131 74 134 176 Q0 193 -134 176 Q-131 74 -92 -24Z','aqua')+
  brocade(-34,43,1.46)+brocade(44,134,1.23)+brocade(67,65,.8)+brocade(-61,122,.95)+L('M-48 -20 L-67 178 M-132 170 Q0 189 132 171','#ffe08e',4)
 return {torso:[bodyFit(map(P(body,ink,8))),bodyFit(map(cloth+chest(deco)+end))],hip:bodyFit(hip)}
}
function pants(id){return ['','sage','cocoa','sky','khaki','spruce','jet','jet','wheat','scarlet','ivory','denim','jet','aqua','violet','denim'][id]}


const support=require('./support.cjs')({P,L,E,G,at,pair,glow,shine,gem,ink,dark,white,portrait,petal,many,arc})
return Object.assign(function make(id,q){
 if(id>=100)return support(id-100,q)
 const tall=[10,12,13].includes(id)
 const height=id===14?158:id===15?113:tall?187:id===4?140:id===6?150:id===5?147:132,arm=tall?91:id===14?78:id===15?62:68,fore=tall?80:id===14?69:id===15?51:57,thigh=tall?90:id===14?72:id===15?45:54,shin=tall?82:id===14?68:id===15?42:50
 const skin=['','skin','honey','tan','tan','tan','copper','tan','tan','honey','tan','skin','tan','skin','skin','skin'][id]
 const shirt=['','skin','scarlet','sky','linen','sage','amber','amber','wheat','scarlet','aqua','mint','plum','aqua','lilac','peach'][id]
 const shoulder=id===14?(q?43:54):id===15?(q?73:89):q?(tall?50:53):(tall?63:67)
 const hip=id===14?(q?32:39):id===15?(q?50:65):q?38:(tall?41:52)
 const legWidth=id===14?.76:id===15?1.26:tall?.82:1
 const short=[1,2,7].includes(id)
 const sleeveShape='M-30 0 C-30 -40 30 -40 30 0 Q37 34 30 '+arm+' a30 30 0 0 1 -60 0Z'
 function sleeve(profile,cut,side){
   let d=glow('M21 14 L22 24',4)
   if(id===2||id===7)d+=P('M-30 -1 C-30 -40 30 -40 30 -1 L36 42 Q0 54 -34 42Z',shirt,0)+L('M-34 42 Q0 54 36 42',ink,3)+(id===2?at(dragon,0,19,.52,.42):at(tiger,-30,0,1.18,.33))
   if(id===3)d+=stripe(-21,4,4,74,14,'#cfedff',4)
   if(id===4)d+=soot(10,28,.86)
   if(id===5)d+=circuit(0,39,.94)
   if(id===6)d+=L('M24 23 L22 55','#ffcd5c',2)
   if(id===8)d+=print(-10,13,4,.76)
   if(id===9)d+=L('M20 8 L20 76','#ffcb5b',6)
   if(id===10)d+=floral(-1,37,.88)+petal(-8,66,.43,'ivory')
   if(id===13)d+=brocade(-5,43,.88)
   if(id===14)d+=L('M-28 53 Q0 60 28 53','#eee1fc',6)
   if(id===15)d+=L('M19 12 L21 36','#ffcd92',4)
   return cut(profile,shirt,d)
 }
 function cuff(cut,side){
   const r=fore
   let d='',fabric=short?skin:shirt
   const wide=[5,10,13].includes(id)
   let profile='M-30 0 A30 30 0 0 1 30 0 Q37 31 24 '+r+' a24 24 0 0 1 -48 0Z'
   if(wide)profile='M-30 0 A30 30 0 0 1 30 0 L48 '+r+' Q0 '+(r+12)+' -45 '+r+'Z'
   if(!short){
     const b=wide?45:29
     const tone=({3:'sky',4:'linen',5:'mint',6:'amber',8:'coffee',9:'gold',10:'ivory',11:'mint',12:'linen',13:'gold',14:'violet',15:'mango'})[id]
     if(id===3)d+=stripe(-21,-10,4,57,14,'#cfedff',4)
     if(id===4)d+=soot(-6,24,side<0?.52:.87)
     if(id===5)d+=circuit(0,8,.8)
     if(id===8)d+=print(-14,-4,3,.74)
     if(id===9)d+=L('M20 -21 V44','#ffca47',6)
     if(id===10)d+=floral(3,30,1.05)
     if(id===13)d+=brocade(-5,18,.9)+P('M-39 45 Q-52 98 -12 129 L-10 67Z','spruce',3)+L('M-42 56 Q-40 97 -18 117','#ffc855',5)
     d+=at(P('M-'+b+' -15 Q0 -10 '+b+' -15 l2 17 Q0 10 -'+(b+2)+' 2Z',tone,3)+
      (id===6?L('M-26 -7 Q0 -2 26 -7','#ffe895',4):id===12&&side===1?gem(0,0,12):id===13?L('M-26 6 H26','#039969',8):''),0,r-5)
     if(!wide)profile='M-30 0 A30 30 0 0 1 30 0 Q35 30 26 '+r+' Q0 '+(r+6)+' -26 '+r+'Z'
   }
   const foreArt=cut(profile,fabric,d)
   if(!short){
     foreArt[0]=E(0,r,24,24,ink,8)+foreArt[0]
     foreArt[1]=E(0,r,24,24,skin+'L')+foreArt[1]
   }
   return foreArt
 }
 function legs(cut,side){
   const pantsColor=pants(id),long=[3,5,8,9,10].includes(id)
   const dress=[10,12,13].includes(id)
   const color=long?pantsColor:skin
   const a='M-41 0 C-40 -55 40 -55 41 0 Q53 26 43 '+thigh+' a43 43 0 0 1 -86 0Z'
   let trim=''
   if(id===3||id===10)trim=stripe(-26,13,5,thigh,13,id===3?'#ceeeff':'#e8ada2',4)
   if(id===8)trim=print(-15,12,4,.7)
   if(id===9)trim=L('M34 3 V65','#fbc154',6)
   const upper=cut(a,color,trim)
   if([1,11,14,15].includes(id)){
     const h=id===15?33:id===14?45:40
     const shape='M-44 0 C-45 -55 44 -55 44 0 L49 '+h+' Q0 '+(h+9)+' -48 '+h+'Z'
     const plaid=many(5,i=>L('M'+(-38+19*i)+' -12 v51',i%2?'#b64549':'#ffe9ab',5))+
        many(4,i=>L('M-43 '+(i*12-7)+' h86',i%2?'#ffded1':'#8f4b40',3.8))
     const seam=at(P('M-47 -11 Q0 -3 48 -11 L49 1 Q0 11 -48 1Z',id===14?'lilac':'sky',2.6)+L('M-39 -5 Q0 1 40 -5','#e8efff',2),0,h)
     upper[1]+=at(P(shape,pantsColor,3.6)+(id===1?plaid:seam+L('M36 -12 L39 19','#bdd5ef',2.5)),0,0,side)
   }else if(!long&&!dress)upper[1]+=at(P('M-43 -19 Q0 -26 43 -19 L48 47 Q0 56 -44 47Z',pantsColor,3)+(id===6?L('M36 -8 V46','#eee1d1',4):id===4?L('M16 3 H41 V26 H16Z','#926d43',2):''),0,0,side)
   const calf='M-43 0 A43 43 0 0 1 43 0 Q44 30 37 '+shin+' a37 37 0 0 1 -74 0Z'
   let lower=''
   if(id===3||id===10)lower+=stripe(-26,-23,5,shin+8,13,id===3?'#ceeeff':'#e8ada2',4)
   if(id===8)lower+=print(-17,-21,4,.76)
   if(id===9)lower+=L('M34 -24 V40','#fbc154',6)
   if(long&&id!==5)lower+=at(P('M-40 -8 Q0 -3 40 -8 V7 Q0 15 -40 7Z',id===5?'mint':id===8?'coffee':pantsColor,2.5),0,shin-23)
   const sandal=[1,3,4,5,10].includes(id),heels=[12,13].includes(id)
   const shoe=({1:'blue',2:'jet',3:'denim',4:'coffee',5:'coffee',6:'linen',7:'jet',8:'ivory',9:'linen',10:'aqua',11:'linen',12:'berry',13:'gold',14:'lilac',15:'linen'})[id]
   const sole='M-43 0 C-41 -52 36 -52 44 -7 C69 0 72 30 52 35 Q18 42 -40 37 Q-56 30 -43 0Z'
   let shoeArt=P('M-46 21 Q0 30 63 20 Q65 35 47 36 Q-18 43 -43 36Z',sandal?'coffee':id===9?'scarlet':heels?'cocoa':'ivory',2.6)
   if(sandal)shoeArt+=P('M-44 16 Q-1 -41 45 -6 L60 5 Q20 1 8 26 L-44 23Z',shoe,3)+L('M19 22 Q19 14 24 14 M33 22 Q33 13 38 15',warmToe(skin),2.3)+glow('M-18 4 L-6 -1',3)
   else if(heels)shoeArt+=P('M-40 -4 Q-7 24 31 -14 Q4 -43 -24 -33Z',skin,0)+glow('M29 6 Q38 1 46 7',4)
   else shoeArt+=many(3,i=>L('M'+(4+i*10)+' '+(-13+i*6)+' l-13 6',id===2||id===7?white:'#987765',3.4))+many(3,i=>L('M'+(-36+i*10)+' 1 l5 13',id===9?'#da3333':id===6?'#dda652':'#bfb4a4',4))+glow('M33 6 Q44 4 48 10')
   if(!heels && !sandal)shoeArt+=L('M-43 -6 Q-32 -41 -2 -38 Q27 -39 42 -11',ink,3.6)+glow('M-30 -15 Q-21 -27 -10 -27',3)
   if(id===5)lower+=at(P('M-41 -12 Q-6 -4 41 -12 L39 4 Q0 14 -39 4Z','mint',3),0,shin-32)
   if(id===14||id===15)shoeArt+=at(heart,18,9,.42,.42)
   const calfArt=cut(calf,color,lower)
   const footArt=cut(sole,sandal?(id===3?'linen':skin):shoe,shoeArt,q?1:side)
   if(legWidth!==1){
     for(const p of [upper,calfArt,footArt])for(let i=0;i<p.length;i++)p[i]=at(p[i],0,0,legWidth,1)
   }
   return {thigh:upper,shin:calfArt,foot:footArt}
 }
 return {height,arm,fore,thigh,shin,skin,hip,shoulder,sleeveShape,kneeRadius:id===14?31:0,ankleRadius:id===14?27:0,legRadius:id===14?30:0,shorts:[1,2,4,6,7,11,14,15].includes(id),legHeight:36+thigh+shin+41,head:portrait(id,q,skin,tall),clothes:dress(id,q,skin,shirt,height,tall),sleeve,cuff,legs}
},{people,portrait,petal,many,arc,spin,dim})
function warmToe(skin){return skin==='copper'?'#89382a':'#b6644f'}
}

