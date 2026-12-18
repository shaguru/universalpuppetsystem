// Supporting cast numbers follow the Master Pack. Fit wardrobe and face art
// to the MLA neck, shoulder and hip pivots.
module.exports=({P,L,E,G,at,pair,glow,shine,gem,ink,dark,white,portrait,petal,many,arc})=>function make(i,q){
 const [old,cop,doc,priest,monk,butcher,mail,boss,judge,lady,aloha,spy,master,cat]=[1,6,7,8,9,11,16,17,19,21,31,34,46,50].map(n=>n===i)
 const skin=cat?'gold':doc||priest||lady?'skin':butcher||aloha?'honey':'tan'
 const shirt=({1:'khaki',6:'denim',7:'linen',8:'jet',9:'amber',11:'ivory',16:'sky',17:'coffee',19:'jet',21:'scarlet',31:'red',34:'khaki',46:'orange',50:'gold'})[i]
 const pants=cat?'gold':doc?'sky':cop||mail?'denim':master||monk?'amber':lady?'skin':aloha||boss?'coffee':'jet'
 const H=cat?114:master?127:lady?187:old?145:160,arm=cat?61:lady?86:74,fore=cat?48:lady?74:64,thigh=cat?45:lady?86:66,shin=cat?42:lady?81:61
 const head=portrait(lady?12:priest?4:old||boss||judge||spy?3:aloha?2:monk||master||mail||doc?5:1,q,skin,false)
 delete head.hair_front;delete head.hair_back;delete head.headgear
 const face=s=>at(s,q*32,0,q?.86:1)
 const ball=(x,y,w,h,c)=>E(x,y,w,h,c,4)
 const hair=c=>P('M-112 -86 Q-154 -205 -96 -228 Q-44 -272 78 -241 Q144 -230 111 -84 L88 -104 L79 -166 Q32 -193 -14 -169 Q-62 -193 -88 -152 L-94 -100Z',c)+glow('M-96 -196 Q-64 -230 -22 -228',7)
 const sides=c=>pair(P('M92 -103 Q75 -140 84 -190 Q129 -169 108 -93Z',c,3))
 const lens=pair(P('M10 -122 Q50 -136 90 -122 Q91 -81 58 -80 Q11 -76 10 -122Z',judge?'#f8ffff55':'jet',5)+glow('M27 -96 l19 -24 M41 -94 l16 -21',4))+L('M-12 -112 H12',ink,6)
 const hat=c=>P('M-116 -154 Q-101 -261 -12 -262 Q90 -270 116 -153Z',c)+P('M-113 -166 Q-6 -191 113 -166 L117 -145 Q-4 -164 -115 -144Z',c==='sky'?'denim':'jet')
 const wrinkle=pair(L('M31 -72 Q51 -59 46 -39 M52 -82 l20 -4 M36 -94 q15 11 31 2','#a75742',2.4))+L('M-35 -173 Q0 -161 35 -173 M-28 -186 Q1 -177 28 -186','#b96f4c',2)
 const cap=P('M-114 -149 L-142 -197 L-117 -241 L0 -278 L120 -241 L140 -197 L114 -146Z','denim')+P('M-112 -172 Q0 -193 112 -172 Q132 -117 1 -141 Q-122 -119 -112 -172Z','jet')+glow('M-80 -161 l39 -4')
 const shield=P('M-24 -19 L-10 -24 L0 -31 L10 -24 L24 -19 L22 5 Q20 24 0 30 Q-26 19 -24 -19Z','gold',3)+gem(0,-2,12,'amber')
 let h='',acc=''
 if(old||judge||master||spy||mail)head.head_base+=face(wrinkle)
 if(old||judge||master)for(const k in head.switches.brow)head.switches.brow[k]=head.switches.brow[k].replaceAll('#221c27','#fff9dc')
 if(old)h=sides('linen')+P('M-116 -149 Q-148 -221 -61 -255 Q56 -295 137 -187 L132 -161 Q77 -203 -116 -149Z','khaki')+P('M-67 -170 Q25 -209 143 -171 Q89 -136 -67 -170Z','coffee')+L('M-61 -250 Q-10 -232 3 -183 M-100 -196 L-13 -236 M-79 -177 L50 -250','#836448',3)
 if(cop){h=sides('jet')+cap+at(shield,0,-219);acc=face(lens)}
 if(doc||priest||judge){
 h=hair(judge?'steel':priest?'cocoa':'coffee')+P('M-104 -190 C-71 -285 25 -236 80 -269 Q132 -162 5 -183 Q-52 -206 -104 -190Z',judge?'steel':priest?'cocoa':'coffee')+glow('M-60 -214 Q-32 -238 16 -217',6)
 if(!priest)acc=face(lens)
 else {head.switches.brow.neutral=head.switches.brow.sad;acc=face(P('M72 -168 Q103 -129 77 -133 Q63 -136 72 -168Z','sky',2))}
 }
 if(monk||boss||master)h=(boss?sides('steel'):'')+glow('M-70 -188 Q-51 -214 -18 -216',8)+L('M-24 -173 Q2 -168 27 -173','#b97050',2)
 if(master){
 h+=face(pair(P('M3 -66 C70 -102 48 17 114 -13 Q168 -38 180 15 C136 -44 90 61 57 -17 Q25 -61 3 -54Z','linen',3))+P('M-39 -25 Q-45 44 -4 119 Q35 50 40 -24Z','linen')+L('M-24 2 Q-20 49 -6 72','#b6b1bb',3))
 }
 if(butcher||aloha)h=hair('jet')+P(aloha?'M-96 -179 Q-151 -261 55 -295 Q155 -312 87 -205 Q61 -169 -3 -186 Q-62 -214 -96 -179Z':'M-99 -177 L-105 -229 L-27 -257 L0 -228 L54 -254 L112 -220 L92 -172 L47 -192 L0 -174 L-57 -193Z','jet')+glow('M-69 -218 l26 13 M-49 -226 l25 17',6)
 if(mail||spy){
 h=sides('steel')+hat(mail?'sky':'khaki')+P('M-110 -160 Q-176 -144 -154 -115 Q-112 -146 6 -145 Q88 -144 155 -113 Q172 -137 110 -160 Q5 -183 -110 -160Z',mail?'sky':'khaki')
 acc=face(G(P('M-83 -63 Q-10 -102 77 -65 Q82 -2 0 -2 Q-73 0 -83 -63Z','coffee',0),'',.27)+pair(many(6,n=>L('M'+(11+n*8)+' '+(-13-n*3)+'l2 -6','#8b4b36',2))))
 head.head_base+=acc;acc=''
 }
 if(lady){
 head.hair_back=P('M-108 -183 Q-178 -151 -148 -42 L-173 37 L-135 32 L-158 82 Q-5 131 157 68 L140 23 L172 28 L146 -47 Q165 -203 67 -225Z','jet')
 h=P('M-112 -64 Q-162 -166 -109 -220 Q-34 -303 32 -232 Q117 -236 124 -79 L36 -178 L15 -129 L-8 -178 Q-69 -164 -112 -64Z','jet')+glow('M-105 -165 Q-90 -212 -47 -220',8)+pair(P('M117 -83 L130 -60 L116 -30 L103 -59Z','gold',3))
 head.switches.eye.open=face(at(head.switches.eye.happy,0,0,.86,1))
 head.switches.eye.open=face(E(-45,-108,14,15,ink)+shine(-50,-114,5)+L('M-66 -114 Q-49 -136 -27 -111 M25 -104 Q41 -121 65 -110 L71 -118',ink,6))
 }
 if(cat){
 head.head_base=P('M-131 -80 Q-169 -298 -127 -284 Q-88 -287 -48 -234 Q0 -246 48 -234 Q135 -337 139 -231 L131 -91 Q155 5 0 8 Q-155 5 -131 -80Z','gold')+pair(P('M71 -218 Q131 -304 121 -182Z','scarlet',3))+E(0,-220,23,15,'coffee')+face(pair(L('M71 -75 l65 -12 M79 -62 l52 7 M74 -51 l46 17',ink,3)+E(26,-59,33,15,'cream'))+P('M-15 -78 Q0 -85 15 -78 Q0 -55 -15 -78Z','rose',3))
 head.switches.eye.open=face(pair(E(53,-112,30,16,'jet')+E(53,-112,6,15,'gold')+shine(44,-120,4)))
 }
 if(h)head.hair_front=h
 if(acc)head.headgear=acc
 if([6,11,17,19,34].includes(i))head.switches.mouth.rest=head.switches.mouth.frown
 const short=mail||aloha,bare=butcher||lady,robe=judge||priest||master||monk
 const bib='M-97 12 Q-91 -115 -69 -139 Q-2 -195 69 -139 Q91 -112 97 12 Q0 34 -97 12Z'
 const fit=s=>at(s,0,0,q?.94:1,H/160)
 const tie=P('M-43 -145 H43 L0 -58Z','linen',3)+P('M-13 -130 H13 L6 -110 L16 -56 L0 -34 L-16 -56 L-6 -110Z','scarlet',3)
 const floral=pair(many(4,n=>petal(48+n%2*21,-121+37*n,.72,'gold')))
 const buttons=many(4,n=>gem(0,-86+n*27,4,'coffee'))
 const belt=P('M-96 -9 Q0 1 96 -9 V14 Q0 27 -96 14Z','jet',3)+P('M-17 -4 H17 V16 H-17Z','steel',3)
 let d=buttons
 if(cop||mail)d+=pair(P('M20 -90 H65 V-46 Q43 -36 20 -46Z',shirt,2)+L('M20 -77 H65',ink,2))+belt+(cop?at(shield,43,-105,.58,.58)+P('M-66 -115 H-24 V-105 H-66Z','gold',2):P('M49 -150 L70 -141 L-75 27 L-92 12Z','coffee',3))
 if(old||boss||spy||doc)d+=pair(P('M30 -159 L65 -101 L45 -97 L67 -70 L0 -5Z',shirt,3))+(boss?tie:P('M-40 -151 H40 L0 -44Z',doc?'sky':'wheat',3))
 if(doc)d+=L('M-29 -144 Q-66 -52 -29 -67 Q-12 -77 -34 -131 M38 -140 Q65 -95 43 -60',ink,6)+gem(43,-61,12,'steel')
 if(spy)d+=many(6,n=>at(P('M-6 -15 H6 V14 H-6Z','coffee',2)+gem(0,0,10,n%2?'steel':'gold'),39+n%2*24,-62+Math.floor(n/2)*28))
 if(priest||judge)d+=P(judge?'M-54 -149 H54 L0 -89Z':'M-23 -152 H23 V-122 H-23Z','linen')+(priest?L('M32 -104 v46 M16 -90 h32','#ffda75',7):pair(L('M33 -91 L49 4 M52 -117 L71 4','#685764',4)))
 if(monk||master)d=P('M-82 -149 H65 L-78 -27Z',skin,2)+P('M46 -157 L80 -117 L-68 -2 L-83 -44Z',master?'scarlet':'orange',3)+(monk?arc(15,55,-143,92,(x,y)=>gem(x,y,9,'coffee')):belt)
 if(butcher)d=P('M-55 -151 H55 L90 10 H-90Z','linen',3)+L('M-63 -51 Q0 -38 66 -50','#b09986',4)+many(9,n=>E(42*Math.sin(n*2),-31-n*8,n%5+2,n%6+3,'#b55e48'))
 if(lady||aloha)d=P('M-47 -152 H48 L0 -77Z',skin,2)+(aloha?floral+P('M-20 -126 H22 L33 13 H-32Z',skin,2)+belt:L('M-71 -51 L56 -22 L-64 9','#a92540',6))
 if(cat)d=ball(0,-21,73,106,'cream')+P('M-92 -139 H92 V-104 Q0 -88 -92 -104Z','red')+gem(0,-91,30)+L('M-19 -92 H20 M0 -90 V-69',ink,4)+at(P('M-45 -46 H45 Q68 3 41 54 H-41 Q-69 3 -45 -46Z','gold')+L('M-26 -26 H24 M-15 -37 V-13 H14 V-36 M-20 0 H20 V32 H-20Z M0 0 V32 M-19 15 H18','#994e25',5),0,0,.83,.83)
 const long=robe||lady||doc||butcher||spy
 let skirt=P(long?'M-91 -15 H91 L110 103 Q2 132 -110 103Z':'M-93 -12 H93 Q117 75 0 62 Q-117 75 -93 -12Z',long?shirt:pants)
 if(long)skirt+=pair(L('M49 14 L64 91',ink+'66',4))
 if(mail)skirt+=at(P('M-49 -29 H49 V40 H-49Z','coffee')+L('M-49 -6 Q0 16 49 -6',ink,3)+gem(0,0,9),-70,18)
 const clothes={torso:[fit(P(bib,ink,8)),fit(P(bib,shirt,0)+at(d,q*14,0,q?.86:1))],hip:skirt}
 if(cat)clothes.back_acc=P('M60 44 Q145 45 130 -46 C117 -117 192 -97 178 -17 Q169 89 71 89Z','gold')
 const sleeveShape='M-30 0 C-30 -40 30 -40 30 0 Q34 30 30 '+arm+' a30 30 0 0 1 -60 0Z'
 function sleeve(p,cut,side){return cut(p,bare||short||monk&&side<0?skin:shirt,short||butcher?P('M-30 0 C-30 -40 30 -40 30 0 L32 35 Q0 44 -32 35Z',shirt,2)+(aloha?petal(4,14,.9,'gold'):''):glow('M21 6 L23 27'))}
 function cuff(cut,side){const c=bare||short||monk&&side<0?skin:shirt;return cut('M-30 0 A30 30 0 0 1 30 0 Q34 29 24 '+fore+' a24 24 0 0 1 -48 0Z',skin,c===skin?'':P('M-30 0 A30 30 0 0 1 30 0 L34 '+fore+' Q0 '+(fore+7)+' -34 '+fore+'Z',c+'L',2)+glow('M19 0 L23 27'))}
 function legs(cut,side){
 const c=short?skin:pants
 const upper=cut('M-41 0 C-41 -53 41 -53 41 0 Q49 32 43 '+thigh+' a43 43 0 0 1 -86 0Z',c,short?P('M-43 -16 H43 L49 51 Q0 62 -47 51Z',pants,3):'')
 const lower=cut('M-43 0 A43 43 0 0 1 43 0 L37 '+shin+' a37 37 0 0 1 -74 0Z',c)
 const foot=cut('M-41 0 C-42 -50 37 -48 44 -7 C67 0 75 30 51 36 Q0 43 -41 36 Q-53 31 -41 0Z',cat?'gold':lady?'scarlet':monk||master?'tan':old||boss||aloha?'coffee':'jet',glow('M21 -7 Q38 -12 51 5',6)+(cat?L('M28 17 l3 -9 M45 16 l2 -6','#a65c23',3):''),q?1:side)
 return {thigh:upper,shin:lower,foot}
 }
 return {head,skin,height:H,arm,fore,thigh,shin,hip:q?40:49,shoulder:q?53:68,shorts:short,legHeight:36+thigh+shin+41,sleeveShape,sleeve,cuff,legs,clothes}
}
