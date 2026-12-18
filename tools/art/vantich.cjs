// Vạn Tích, second cast. Paths use the same local neck, waist and socket
// coordinates as the first six. Turn the face independently of the back hair.
module.exports=({P,L,E,G,at,pair,glow,shine,gem,ink,dark,white,portrait})=>function make(id,q){
  const king=id===4, cam=id===7, monster=id===11, woods=id===13, farm=id===14,
    melon=id===15, spirit=id===18, queen=id===21, moon=id===23, star=id===24
  const elder=king||spirit, royal=king||queen, skin=monster?'orchid':'skin'
  const hair=elder?'linen':cam||melon||queen?'jet':'cocoa'
  const shift=q*39, face=s=>at(s,shift,0,q?.82:1)
  const round=(x,y,w,h,c)=>E(x,y,w,h,c,4)
  const cap=P('M-119 -82 C-157 -198 -83 -247 0 -244 C91 -245 148 -190 116 -89 Q97 -94 91 -139 Q55 -176 0 -170 Q-74 -178 -91 -136 Q-99 -86 -119 -82Z',hair)
  const band=c=>P('M-130 -137 C-138 -189 -72 -218 2 -218 Q127 -218 130 -155 L125 -127 Q84 -172 4 -172 C-51 -174 -100 -164 -122 -129Z',c)+glow('M-107 -166 Q-82 -196 -24 -199',8)
  const bun=(x,y,r,c)=>round(x,y,r,r*.94,c)+glow('M'+(x-.73*r)+' '+(y-.2*r)+' q8 -25 32 -26',7)
  const petal=P('M0 0 Q-34 -39 0 -73 Q36 -39 0 0Z','gold',3)+glow('M-9 -36 L0 -54')
  const flower=Array.from({length:5},(_,i)=>G(petal,'rotate('+72*i+')')).join('')+gem(0,0,18,'orange')
  const wedge=P('M-66 -42 Q-10 -69 63 -42 L8 50 Q0 61 -10 50Z','red')+
    P('M-72 -47 Q-2 -81 71 -47 L64 -31 Q-4 -59 -63 -31Z','fern',3)+
    L('M-56 -31 Q0 -53 57 -31','#fff592',4)+pair(L('M23 -16 l5 -8 M10 18 l3 -6',dark,6))+L('M0 -8 v-9',ink,7)
  let back='',front=cap,gear='',detail=''
  if(elder){
    if(spirit){
      back=bun(-q*64,-253,65,'linen')+at(P('M-47 -225 Q0 -241 47 -225 L45 -202 H-44Z','plum'),-q*54,0)
      front=P('M-119 -94 C-148 -172 -97 -237 -6 -239 Q125 -238 120 -113 L110 -89 Q103 -161 62 -168 Q22 -178 0 -152 Q-65 -200 -108 -99Z','linen')+glow('M-90 -170 Q-65 -208 -21 -209',9)
    }else{
      gear=at(pair(G(petal,'translate(27 -213) rotate(34) scale(1.1 1.2)'))+
        at(petal,0,-205,1.85,1.64)+band('gold')+gem(0,-197,15,'amber'),q*8,0)
    }
    const beard=king?'M-52 -20 C-78 41 -56 102 12 109 Q-4 92 15 75 Q73 42 49 -22Z':
      'M-69 -26 C-68 27 -36 50 0 104 Q74 32 68 -26Z'
    front+=face(P(beard,'linen')+glow('M-42 6 Q-38 39 -16 58',8)+
      L('M35 16 Q34 35 18 46','#b9b8c7',3)+pair(P('M0 -66 C26 -97 65 -43 102 -53 Q88 1 39 -16 Q19 -19 0 -39Z','linen',3.5))+
      round(0,-66,21,15,'tan')+shine(-6,-70,5))
  }
  if(cam){
    back=round(-q*15,-119,142,141,'jet')
    front=P('M-115 -9 Q-147 -120 -116 -180 Q-82 -247 22 -226 Q149 -231 118 -39 Q94 -67 89 -139 L66 -149 L63 -127 L15 -130 L4 -161 L-2 -132 L-89 -133 Q-85 -40 -115 -9Z','jet')+
      glow('M-75 -149 l7 -17 M-58 -149 l6 -19',5)
    gear=P('M-128 -140 C-178 -208 -90 -299 1 -291 C115 -291 163 -207 131 -137 Q-2 -222 -128 -140Z','red')+
      glow('M-109 -212 Q-83 -258 -19 -263',11)+shine(-4,-265,6)+at(flower,q?-112:117,-166,.67,.67)
  }
  if(monster){
    const braid=round(119,-104,43,50,'lime')+G(P('M133 -75 Q156 -99 171 -75 L161 -52 L129 -57Z','gold',3),'rotate(20 149 -71)')+
      P('M154 -58 Q191 -86 192 -43 Q192 -6 159 -28 Q138 -45 154 -58Z','lime')+shine(175,-53,5)
    back=pair(braid)+round(0,-161,145,101,'lime')
    const horn=P('M59 -208 Q58 -248 86 -275 C102 -293 134 -211 101 -200 Q72 -190 59 -208Z','lilac')+
      L('M72 -249 Q86 -241 103 -245 M63 -226 Q81 -216 109 -222','#8c67b5',3)+glow('M82 -257 l6 -9')
    front=pair(round(112,-148,39,42,'lime'))+P('M-115 -168 Q-140 -222 -78 -230 C-54 -278 -7 -249 -4 -244 Q46 -278 73 -224 Q119 -221 112 -159 Q86 -184 47 -156 Q23 -132 0 -156 Q-35 -134 -53 -157 Q-76 -179 -115 -168Z','lime')+
      pair(horn)+at(P('M-50 -184 C-77 -250 -14 -260 0 -230 C47 -265 76 -208 42 -182 Q32 -150 0 -165 Q-31 -149 -50 -184Z','lime')+glow('M-39 -206 Q-40 -219 -28 -223',7),q*26,0)
    detail=face(round(1,-66,27,17,'lilac')+shine(-7,-71,6))
  }
  if(woods){
    front=face(P('M-114 -103 Q-97 -48 -79 -57 Q-36 -84 0 -57 Q48 -82 79 -58 Q106 -58 111 -96 C117 -4 65 17 20 20 L0 31 L-15 21 C-88 18 -120 -33 -114 -103Z','cocoa'))+cap+
      P('M-101 -119 C-167 -156 -117 -244 -41 -237 Q48 -248 34 -284 Q94 -267 69 -228 C146 -231 155 -149 99 -117 Q82 -146 82 -166 Q30 -125 -6 -162 Q-74 -129 -83 -158Z','coffee')+
      glow('M-83 -188 Q-71 -218 -33 -219 M-3 -184 Q29 -187 41 -208',8)+L('M-8 -164 Q-38 -184 -15 -208','#773425',4)
  }
  if(farm||moon){
    front+=farm?P('M-107 -180 C-151 -230 -55 -286 -21 -270 C47 -329 82 -279 78 -255 Q137 -248 111 -178Z','coffee')+
      L('M-83 -206 Q-64 -249 -21 -270 M-20 -219 Q7 -251 78 -255','#68312a',5)+glow('M-9 -266 Q23 -296 49 -277',8):
      P('M-102 -190 C-168 -255 -80 -304 -74 -290 Q-95 -263 -68 -243 C-59 -285 -20 -281 -11 -275 Q-40 -245 -4 -233 Q72 -252 103 -189Z','coffee')+glow('M-105 -249 Q-119 -238 -103 -222',8)
    gear=band(farm?'blue':'rose')
    if(moon)back=at(P('M98 -170 Q193 -172 176 -84 L141 -103 Q152 -59 111 -40 Q92 -105 98 -170Z','rose')+L('M116 -149 Q151 -133 141 -103','#b1295e',4)+gem(116,-146,22,'rose'),0,0,q?-1:1)
  }
  if(melon||queen){
    back=bun(q?-85:melon?88:0,melon?-220:-256,melon?57:68,'jet')
    gear=band(melon?'lime':'red')+at(melon?G(at(wedge,37,-206,.68,.74),'rotate(22 37 -206)')+G(at(wedge,-19,-221,.99,1),'rotate(-25 -19 -221)'):
      P('M-49 -211 Q-3 -220 49 -211 L47 -176 Q0 -181 -47 -176Z','gold',3)+glow('M-36 -202 H-3'),q*26,0)
    if(queen)detail=face(pair(L('M57 -56 l26 -4','#f4676e',7)))
  }
  if(star){
    gear=P('M-128 -138 C-155 -226 -58 -267 29 -253 Q77 -249 44 -292 Q118 -279 123 -199 Q145 -171 124 -134Z','orange')+
      P('M-137 -134 Q-134 -212 8 -206 Q133 -196 137 -130 L128 -113 Q83 -172 -5 -166 Q-94 -163 -125 -110Z','orange')+
      glow('M-95 -207 Q-59 -241 -4 -232',10)+at(L('M61 -238 l22 11 M75 -215 l22 11 M87 -191 l20 12 M97 -166 l17 9','#006e66',12)+L('M61 -240 l22 11 M75 -217 l22 11 M87 -193 l20 12 M97 -168 l17 9','#37dbc4',6),0,0,q?-1:1)
  }
  const head=portrait(id,q,{hair_back:back,hair_front:front,headgear:gear})
  if(!back)delete head.hair_back
  if(!gear)delete head.headgear
  head.head_base+=detail
  const sw=head.switches
  if(farm||melon||moon||star)sw.brow.neutral=face(pair(P('M20 -126 Q43 -161 64 -132 Q70 -117 56 -122 Q43 -135 29 -118 Q17 -113 20 -126Z','hair',2)))
  if(cam||queen)sw.brow.neutral=face(pair(P('M17 -120 L60 -141 Q72 -134 65 -128 L22 -113Z','hair',2)))
  if(farm)head.head_base+=face(round(0,-65,12,10,'orange')+shine(-3,-68,3))
  if(elder){
    for(const k in sw.mouth)sw.mouth[k]=at(sw.mouth[k],q*14,-4,.69,.62)
    sw.mouth.rest=face(E(0,-27,10,6,'#923340',2)+E(0,-24,6,3,'peach'))
    if(spirit)for(const k in sw.brow)sw.brow[k]=sw.brow[k].replaceAll('#hair','#linen')
    if(spirit)sw.brow.neutral=face(pair(P('M16 -123 Q43 -172 74 -130 Q83 -112 64 -120 Q47 -134 24 -114 Q12 -110 16 -123Z','linen',3)))
  }
  if(woods||star)sw.mouth.rest=face(P('M-44 -53 Q0 -41 44 -54 Q47 -15 0 -16 Q-43 -16 -44 -53Z',white,4)+L('M-36 -37 Q-4 -27 36 -37','#dec4c3',2))
  if(moon||farm)sw.mouth.rest=sw.mouth[moon?'shout':'smile']
  if(monster)sw.mouth.rest=face(L('M-28 -33 Q-21 -42 -9 -34 Q1 -27 12 -35 Q20 -40 27 -32',ink,4)+pair(P('M15 -37 L20 -23 L25 -35',white,2)))
  const coat=king?'indigo':cam||queen?'red':monster?'orchid':woods?'amber':farm?'lime':melon?'fern':spirit?'mauve':'orange'
  const bottom=king?'indigo':cam?'aqua':monster?'lime':woods?'amber':farm?'blue':melon?'mint':spirit?'mauve':queen?'red':moon?'plum':'orange'
  const belt=king?'rose':cam?'gold':monster?'lime':woods?'amber':farm||moon?'coffee':melon?'red':spirit?'plum':queen?'gold':'jade'
  const height=king?127:monster?105:spirit?121:moon?105:112
  const bib='M-94 9 Q-94 -48 -74 -89 C-61 -124 58 -124 75 -88 Q92 -41 94 9 Q0 29 -94 9Z'
  const strap=P('M-96 -9 Q0 1 96 -9 Q103 5 97 22 Q0 33 -97 22 Q-103 6 -96 -9Z',belt,3.5)+glow('M-82 0 L-43 4',4)
  let chest='',extra='',skirt='',trim=''
  if(royal)chest=P('M-55 -99 Q-45 -46 0 -54 Q51 -47 55 -99Z','gold')+
    P('M-37 -70 H37 V-32 H-37Z','gold',3)+L('M-25 -61 H25 V-40 H-25Z','#f69821',4)
  if(cam){
    chest=P('M-72 -97 L72 -97 L0 -56Z','skin',3)+P('M-89 -13 L74 -106 L87 -89 L-85 8Z','coffee',3)
    extra=at(P('M-101 47 L139 -147 L151 -138 L-96 60Z','coffee',4)+
      P('M107 -114 C106 -48 194 -52 190 -127Z','sea')+L('M120 -97 L147 -78 L180 -105 M118 -112 L164 -80 M142 -113 L179 -90 M150 -115 L123 -91','#309aa9',3)+
      P('M104 -124 L149 -204 Q156 -211 164 -199 L196 -133 Q199 -121 180 -121 L116 -111Z','aqua')+L('M109 -122 L155 -199 L191 -129Z','#9c5935',9),0,0,q?-1:1)
    trim=at(pair(P('M0 0 Q44 -38 44 0 Q38 36 0 9Z','gold',3))+gem(0,1,13,'gold'),q?-73:75,12,.8,.8)
  }
  if(monster){
    chest=E(0,-21,57,34,'#ff95b5')+pair(L('M22 -52 q7 10 18 3','#9c164a',3))
    extra=at(P('M60 103 Q165 91 157 9 Q210 105 94 121Z','lime')+P('M117 72 L119 44 L138 55 L140 27 L157 39 L158 7 Q194 88 106 106Z','fern',3),0,0,q?-1:1)
  }
  if(woods)chest=pair(P('M37 -44 L60 -98 L77 -82 L57 -39Z','gold',3)+gem(52,-42,8,'coffee'))+
    P('M-53 -96 Q-1 -87 52 -96 Q45 -60 0 -44 Q-38 -61 -53 -96Z','fern')+L('M-44 -24 H44 V5 Q0 25 -44 5Z','#c07120',3)
  if(farm||moon)chest=P('M-48 -103 H48 L30 0 Q0 10 -30 0Z',moon?'cream':'skin',3)+
    (moon?P('M-65 -95 Q-2 -58 65 -95 Q45 -29 -1 -38 Q-54 -37 -65 -95Z','gold',3):glow('M-69 -56 l-6 31',7))
  if(melon)chest=P('M-76 -89 Q4 -128 75 -89 L-39 -4 L-88 -16Z','gold',3)+P('M-72 -87 L71 0 H89 L83 -49 L-3 -108Z','fern',3)+glow('M-34 -81 L45 -29')
  if(spirit)chest=P('M-57 -106 L55 -106 L-23 -4 H-47 L12 -77Z','plum',3)
  if(star)chest=P('M-68 -98 Q5 -112 68 -98 Q67 -42 0 -40 Q-64 -45 -68 -98Z','red')+pair(L('M21 -67 l5 11 M43 -78 l6 7','#ffe64d',6))+L('M0 -65 v11','#ffe64d',6)
  if(royal||spirit){
    skirt=P('M-84 -16 Q-113 56 -113 93 Q-28 115 113 93 Q111 51 84 -16Z',bottom)+
      L('M-105 82 Q0 103 106 82',spirit?'#813863':'#ffaf29',7)
    if(queen)skirt+=at(P('M-47 0 L47 0 L60 69 Q-2 87 -60 69Z','orange')+glow('M-38 26 l-4 25'),q*19,0)
  }else if(cam||monster){
    skirt=P('M-82 -8 C-127 31 -148 108 -83 119 Q4 133 83 119 C142 111 126 36 82 -8Z',bottom)+glow('M-84 38 Q-100 59 -96 82',10)
    if(monster)trim=P('M-99 -10 Q-79 13 -61 -8 Q-31 15 -4 -5 Q29 17 52 -6 Q84 13 99 -8 L100 13 Q81 33 56 16 Q28 36 0 19 Q-28 37 -57 16 Q-78 31 -100 15Z','lime',3)
  }else skirt=P('M-96 -14 Q-115 39 -78 56 Q0 88 78 56 Q114 39 96 -14Z',bottom)
  const fitted=elder?bib.replace('C-61 -124 58 -124','C-61 -160 58 -160'):bib
  const clothes={torso:[P(fitted,ink,8),P(fitted,coat,0)+chest+(!woods&&!monster?strap:'')+trim],hip:skirt,back_acc:extra}
  function sleeve(d,cut){
    const c=spirit?'mauve':royal?coat:woods?'fern':moon?'orange':skin
    let decoration=glow('M21 9 Q26 18 23 32')
    if(royal||woods)decoration=P('M-34 7 C-37 -42 35 -45 35 3 L38 32 Q0 44 -38 32Z',woods?'fern':'gold',3)+glow('M-23 -3 Q-17 -21 3 -22',6)+(royal?L('M-28 24 Q0 31 29 24','#e78626',4):'')
    if(moon)decoration=P('M-31 35 Q0 42 32 35 L31 67 H-30Z','skinL',0)+L('M-30 35 Q0 43 31 35')
    return cut(d,c,decoration)
  }
  function cuff(cut){
    if(spirit)return cut('M-30 0 A30 30 0 0 1 30 0 L50 56 Q0 72 -50 56Z','mauve',P('M-44 30 Q0 41 44 30 L53 59 Q0 75 -53 59Z','plum',3)+glow('M30 41 L33 51'))
    return cut('M-30 0 A30 30 0 0 1 30 0 Q34 24 24 52 A24 24 0 0 1 -24 52Z',skin,
      (royal?P('M-30 0 A30 30 0 0 1 30 0 L30 32 L-30 32Z',coat+'L',0):'')+(royal||moon?P('M-33 9 Q0 17 33 9 L30 51 Q0 57 -30 51Z',royal?'gold':'coffee',3)+glow('M22 20 L21 36'):''))
  }
  const shorts=woods||farm||melon||star||moon
  function legs(cut,side){
    const boot=king?'blue':queen?'red':spirit?'gold':monster?'lime':woods?'scarlet':'skin'
    let panel=''
    if(shorts){
      panel=P('M-46 -5 Q-5 -43 44 -16 Q67 22 49 54 Q0 70 -48 53 Q-55 19 -46 -5Z',bottom,0)+
        L('M44 -16 Q67 22 49 54 Q0 70 -48 53 Q-55 21 -46 4',ink,4)+glow('M39 8 Q47 17 44 29',6)
      if(farm||moon)panel+=P('M-51 34 Q0 47 54 34 Q57 44 51 57 Q-6 71 -51 55Z',farm?'azure':'plum',3)
      if(star)panel+=P('M-51 34 Q-28 9 -3 35 Q29 5 55 34 L51 56 Q0 70 -50 55Z','gold',2)+P('M-50 46 Q-22 27 0 53 Q30 26 53 47 L50 59 Q0 72 -49 58Z','red',2)
      if(melon)panel+=L('M-43 46 Q12 50 46 23','#5ca676',4)
    }
    const thigh=cut('M-42 0 C-40 -54 39 -60 42 -2 Q53 23 43 54 A43 43 0 0 1 -43 54Z',monster?'lime':royal||spirit?bottom:skin,panel)
    const shin=cut('M-43 0 A43 43 0 0 1 43 0 Q46 25 41 50 A41 38 0 0 1 -41 50Z',woods?'skin':boot,
      woods||royal?P('M-45 13 Q0 6 45 13 L44 54 H-43Z',boot+'L',3)+glow('M-32 19 L7 16'):'')
    const foot=cut('M-43 0 C-42 -51 35 -51 46 -9 C67 1 75 32 54 36 C29 41 -23 39 -40 36 Q-56 33 -43 0Z',boot,
      glow('M23 -6 Q42 -10 51 5',7)+G(P('M-45 25 Q-4 34 64 24 Q62 40 0 38 Q-45 39 -45 25Z',queen?'#ffb32a':ink,0),'',queen?1:.14)+
      (boot==='skin'?L('M32 18 Q34 13 38 13 M47 19 l3 -4','#dc8669',3):''),q?1:side)
    return {thigh,shin,foot}
  }
  const stick=P('M-6 39 L-6 -102 H6 V39Z','coffee',3)
  const leaf=P('M0 0 Q-28 -64 0 -96 Q38 -32 0 0Z','fern',3)+L('M0 -4 L1 -57','#186e4b',3)
  const starShape=P('M0 -66 L20 -24 L66 -17 L34 13 L43 60 L0 39 L-43 60 L-34 13 L-66 -17 L-20 -24Z','gold')
  const prop=king?stick+P('M-55 -108 H51 L43 -33 Q0 -25 -47 -33Z','cream')+L('M-63 -107 H62','#9b4525',10)+gem(0,-69,18,'red'):
    cam?at(P('M-28 0 L-72 -36 Q-84 0 -72 31Z','orange')+round(6,0,48,32,'amber')+E(29,-6,6,8,ink)+shine(27,-9,2)+L('M-5 -8 Q-27 -18 -21 6 Q-8 12 -5 8','#ed7517',4),0,-50):
    monster?at(pair(G(leaf,'rotate(42)'))+round(0,0,45,49,'rose')+pair(G(at(leaf,18,13,.54,.6),'rotate(31)')),0,-54):
    woods?at(leaf,0,4,2,1.45):farm?stick+pair(G(at(leaf,0,-54,.85,.9),'rotate(44 0 -54)')):
    melon?at(wedge,0,-57):spirit?stick+gem(0,-101,24,'coffee')+P('M-8 -116 Q-82 -144 -73 -41 Q-54 -58 -43 -51 Q-58 -106 -16 -98Z','linen'):
    queen?stick+P('M-8 -102 L-111 -90 L-93 -56 L-114 -21 L-8 -32Z','red')+at(starShape,-54,-66,.4,.4):
    moon?stick+at(round(0,0,52,52,'gold')+pair(L('M20 -45 Q57 -1 20 45','#ed8d20',3))+L('M-19 -51 H19 M-19 51 H19',ink,7),0,-86):
    at(starShape+glow('M-34 -9 L-15 -12 L-4 -39',8),0,-57)
  const cloud=spirit?P('M-110 -3 Q-186 -13 -165 -78 C-147 -124 -113 -108 -93 -89 Q-54 -143 0 -99 Q58 -144 94 -87 C125 -119 176 -104 167 -59 Q160 -13 117 -4 Q8 10 -110 -3Z','gold')+glow('M-143 -68 Q-134 -91 -115 -79 M-68 -94 Q-52 -107 -30 -99',10):''
  return {beard:elder||woods,head,clothes,skin,sleeve,cuff,legs,prop,cloud,shorts,height,arm:65,fore:52,thigh:54,shin:50,legHeight:181,hip:q?41:51,shoulder:q?54:70}
}
