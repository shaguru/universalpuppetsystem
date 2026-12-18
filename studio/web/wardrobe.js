// Procedural costume library. Stable recipe IDs refer to a cut and detailing,
// independent of array order in the original extras catalog.
const ink='#302338',white='#fff9eb',gold='#ffcd4e',main='url(#main)',accent='url(#accent)',skin='url(#skin)',cloth='url(#cloth)'
const P=(d,c=main,w=3,s=ink)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const L=(d,c=ink,w=3)=>P(d,'none',w,c)
const E=(x,y,a,b,c=main,w=3,s=ink)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+c+'" stroke-width="'+w+'" stroke="'+s+'"/>'
const R=(x,y,w,h,r,c=main,t=3,s=ink)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+t+'"/>'
const G=(s,t)=>'<g transform="'+t+'">'+s+'</g>'
const at=(s,x,y,z=1,h=z,a=0)=>G(s,'translate('+x+' '+y+') rotate('+a+') scale('+z+' '+h+')')
const pair=s=>s+G(s,'scale(-1 1)')
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const dim=(art,o=.45)=>'<g opacity="'+o+'">'+art+'</g>'
const gloss=d=>dim(L(d,'#fff',5),.5)
const button=(x,y,r=5,c=gold)=>E(x,y,r,r,c,1.7)+E(x-r*.25,y-r*.3,r*.28,r*.25,white,0)
const bow=pair(P('M0 0 Q27 -23 31 -9 L29 13 Q29 22 0 0Z',accent,2)+L('M4 1 L19 -3',ink,1.6))+button(0,0,7)
const leaf=P('M0 0 Q-5 -19 20 -19 Q23 2 0 0Z','#67cf73',1.8)
const flare=P('M0 -15 Q3 -3 12 0 Q2 3 0 15 Q-2 3 -12 0 Q-3 -3 0 -15Z',white,0)
const flower=many(6,i=>G(E(0,10,6.8,9,accent,1.5),'rotate('+i*60+')'))+button(0,0,6,gold)
const star=P('M0 -20 L6 -7 21 -6 10 4 13 19 0 12 -13 19 -10 4 -21 -6 -6 -7Z',gold,2)
const heart=P('M0 17 C-38 -6 -10 -27 0 -11 C10 -27 38 -6 0 17Z','#ff497c',2)
const cherry=L('M-9 6 L0 -15 10 5','#245c3b',3)+at(leaf,0,-12,.65,.65,52)+E(-8,7,9,10,'#ff4162',2)+E(9,9,9,10,'#d51855',2)+E(-10,4,3,2,white,0)
const lemon=E(0,0,17,13,'#ffe631',2)+at(leaf,10,-7,.68)+gloss('M-10 -4 L-5 -7')
const melon=P('M-22 -7 H22 A22 22 0 0 1 -22 -7Z','#72de76',1.7)+P('M-18 -7 H18 A18 18 0 0 1 -18 -7Z','#ff5364',2,white)+many(3,i=>E(-8+i*8,-2+i%2*5,1.6,2,ink,0))
const lightning=P('M5 -22 L-16 3 -2 3 -7 22 17 -5 4 -5 13 -22Z',gold,2)
const emblems=[star,heart,flower,lightning,cherry,lemon,melon,bow,flare]
const dye=(hex,t)=>'#'+hex.slice(1).match(/../g).map(n=>Math.round(t<0?parseInt(n,16)*(1+t):255*t+parseInt(n,16)*(1-t)).toString(16).padStart(2,'0')).join('')
const styles=[
 ['Classic','#385587','#e2a34e',0],['Breeze','#6fc7c9','#f5f3e9',1],['Harbor','#253556','#ffd887',2],
 ['Picnic','#d84854','#ffe2b0',3],['Orchid','#a042ab','#ffda54',4],['Citrus','#ff9545','#11bbaa',5],
 ['Lime pop','#64d358','#ff4698',6],['Afterglow','#6730af','#7bfaf2',7],['Blush','#ff7896','#c51e6e',8],
 ['Cocoa','#865043','#d69d60',0],['Sage','#5e816c','#f9eed6',10],['Midnight','#353446','#c4d2ec',11],
 ['Salt','#f2eee4','#234c75',12],['Ocean','#1797c0','#f34c65',13],['Cabaret','#af1c50','#ffdf57',14],
 ['Disco','#fa3889','#82f8d1',15],['Lagoon','#17797c','#ff7bac',16],['Fiesta','#fb623d','#ffcb3c',17]
]
const fabrics=['plain','stripes','pinstripe','gingham','stars','lemons','watermelon','diamonds','hearts','houndstooth','corduroy','piping','dots','waves','paisley','sequins','flowers','cherries']
function gradient(id,color){
 return '<linearGradient id="'+id+'" x1="0" y1="0" x2=".26" y2="1">'+[[0,.34],[.36,.06],[.7,0],[1,-.22]].map(([p,t])=>'<stop offset="'+p+'" stop-color="'+dye(color,t)+'"/>').join('')+'</linearGradient>'
}
function print(n,c){
 const small=at([star,lemon,melon,flare,heart,star,star,star,star,star,star,flare,flower,cherry][n-4]||flower,17,15,.7)
 const patterns=[
  '',R(0,3,36,7,0,c,0)+R(0,17,36,2,0,c,0),
  L('M5 0 V36 M10 0 V36',c,1.3),dim(R(0,9,36,12,0,c,0)+R(9,0,12,36,0,c,0),.63),
  small,small,small,P('M18 1 L33 18 18 35 3 18Z',c,2,white),small,
  P('M0 0 H14 V7 L24 0 14 15 21 21 7 15 0 26 4 15 H0Z',c,0),
  many(5,i=>L('M'+i*7+' 0v36',ink,2)),'',E(7,8,5,5,c,0)+E(24,26,6,6,c,0),
  L('M0 10 Q9 0 18 10 T36 10 M0 23 Q9 13 18 23 T36 23',c,5),
  P('M29 3 Q9 1 6 19 C5 37 30 37 27 21 Q18 12 29 3Z',c,1.6)+E(16,23,5,5,main,1.4),
  many(9,i=>E(i%3*12+6,Math.floor(i/3)*12+6,5.5,5.5,[white,c,gold,'#ee7cf7'][i%4],.6)),
  small,small
 ]
 return '<pattern id="cloth" width="36" height="36" patternUnits="userSpaceOnUse">'+dim(patterns[n],n===10?.18:n===15?.86:.72)+'</pattern>'
}
function svg(item,box,art,tone,defs=''){
 const [x,y,w,h]=box
 const [,a,b,n]=item.style
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="'+[x,y,w,h].join(' ')+'" stroke-linejoin="round" stroke-linecap="round"><defs>'+gradient('main',a)+gradient('accent',b)+gradient('skin',tone)+print(n,b)+defs+'</defs>'+art+'</svg>')
}
// Outlines and color are rasterized separately for the two-pass joint weld.
function shape(d,base,art,box,upper=false){
 const line=P(d,ink,8)
 const fill=P(d,base,0)+art
 return {box,line,fill,upper}
}
const flat=(fill,box)=>({box,fill})
function makeSprite(item,piece,tone,thumb=false){
 const {box,upper,fill,line}=piece
 const [x,y,w,h]=box
 const url=(art,defs)=>svg(item,box,art,tone,defs)
 const s={bbox:[0,0,w,h],pivot_local:[-x,-y],composite:url((line||'')+fill)}
 if(thumb)return s.composite
 if(line){
  s.line=url(line);s.fill=url(fill)
  if(upper){
   s.limb_ink=url('<g clip-path="url(#cut)">'+line+'</g>','<clipPath id="cut"><rect x="-100" y="23" width="200" height="200"/></clipPath>')
   s.limb_blend=url('<g mask="url(#blend)">'+fill+'</g>','<linearGradient id="fade" x2="0" y2="1"><stop offset="0" stop-color="black"/><stop offset=".32" stop-color="white"/></linearGradient><mask id="blend"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="url(#fade)"/></mask>')
  }
 }
 return s
}
const street=['Baseball tee','Chore coat','Fleece pullover','Ringer tee','Rugby shirt','V-neck tee','Bandana shirt','Patchwork smock','Knit sweater','Denim vest','Painter apron','Camp vest']
const tailoring=['Oxford button-down','Dinner waistcoat','Pinstripe jacket','High collar','Silk scarf','Regency tails','Pussy bow','Wedding suit','Ascot shirt','Cutaway coat','Ruffle blouse','Evening bolero','Pleat front tux','Satin shawl','Linen blazer','Dress cardigan']
function tailored(item,body,detail,q){
 const {cut:k,type,variation:v}=item
 const everyday=type==='street'
 const seam=L('M0 -130 V8',ink,2.4)
 const V=P('M-53 -152 H53 L0 -38Z',white,2.3)
 const knot=P('M-18 -117 L0 -128 18 -117 8 -98 18 -62 0 -42 -18 -62 -8 -98Z',accent,2.2)
 const edge=pair(L('M49 -132 L0 -55 V8',accent,8))
 const cross=pair(L('M56 -118 L26 -36 0 -24',ink,2))
 const ruffles=many(4,i=>at(P('M-30 0 Q-25 33 0 16 Q25 33 30 0Z',white,2)+button(0,4),0,-115+22*i))
 const pin=at(emblems[(k+v)%7],48,-76,.56)
 const seamButtons=buttons(4,-91,0,23,v===2?gold:white)
 const zip=R(-4,-124,8,136,3,'#e1e5ec',1.5)+button(0,-92,6)
 const badge=at(star,43,-74,.69)
 if(everyday)switch(k){
 case 0:detail+=pair(P('M57 -139 L74 -124 86 -69Z',accent,2))+P('M-19 -125 H19 V-67 H-19Z',white,2)+buttons(2,-110)+at(star,0,-37,1.07);break
 case 1:detail+=seam+collar+seamButtons+pair(pocket(49,-58)+button(54,-82));break
 case 2:detail=R(-42,-149,84,42,13,accent,2)+R(-6,-135,12,65,3,white,2)+button(0,-80)+pin+ribs(-3);break
 case 3:detail+=L('M-39 -141 Q0 -93 39 -141',accent,10)+ribs(-5)+at([star,lightning,heart][v],0,-62,1.12);break
 case 4:detail+=many(3,i=>R(-80-i*4,-109+i*41,160+8*i,15,3,accent,0))+collar+badge;break
 case 5:detail=P('M-39 -146 H39 L0 -87Z',skin,2.5)+L('M-41 -146 L0 -85 41 -146',accent,5);break
 case 6:detail+=seam+seamButtons+P('M-66 -129 Q0 -79 66 -129 L8 -62Z',accent,2)+at(bow,12,-66,.76,.76,14);break
 case 7:detail+=P('M-76 -99 H-9 V-46 H-82Z',accent,2)+L('M20 -134 V9',white,4)+pocket(51,-57,white)+button(-38,-72);break
 case 8:detail+=many(3,i=>L('M-79 '+(-92+i*19)+' l27 14 27 -14 27 14 27 -14 27 14 22 -14',accent,6))+ribs(-11)+ribs(2,white);break
 case 9:detail+=V+pair(P('M56 -128 L35 -55 20 9 89 6 75 -127Z',main,2)+pocket(49,-90,accent))+buttons(3,-61,14);break
 case 10:detail+=pair(L('M44 -142 L38 -73',ink,9))+P('M-49 -87 H49 L78 29 Q0 38 -78 29Z',accent,2)+pocket(2,-48,white)+pair(button(37,-76));break
 case 11:detail+=zip+pair(pocket(49,-104,accent)+pocket(49,-46,main));break
 }else switch(k){
 case 0:detail+=seam+seamButtons+collar+pair(button(34,-91,3))+pocket(46,-66);break
 case 1:detail=V+edge+at(bow,0,-104,1.28)+buttons(3,-48,0,23)+pair(L('M36 -32 l29 -7',gold,4));break
 case 2:detail+=dim(many(9,i=>L('M'+(-72+18*i)+' -117 V5',white,1.6)))+V+lapels+knot+button(0,-18)+pin;break
 case 3:detail=seam+R(-42,-143,84,39,9,main,3)+R(-18,-135,36,28,3,white,1)+buttons(4,-89,0,26)+pair(L('M23 -85 L41 4',accent,5));break
 case 4:detail+=pair(P('M0 -112 Q13 -146 54 -130 L21 -89 49 -19 22 -32Z',accent,2))+at(flower,0,-108,.84);break
 case 5:detail=V+lapels+ruffles+pair(buttons(4,-67,40,22)+P('M48 -14 L87 1 73 58Z',main,2));break
 case 6:detail+=pair(P('M0 -116 L45 -52 21 -58 19 -19Z',accent,2))+at(bow,0,-106,1.55)+buttons(2,-43);break
 case 7:detail=V+lapels+at(bow,0,-108)+at(flower,44,-73,.74)+buttons(2,-30);break
 case 8:detail=seam+collar+P('M-28 -107 Q0 -76 28 -107 L0 -41Z',accent,2)+button(0,-84,6)+buttons(2,-31);break
 case 9:detail=V+cross+knot+P('M-70 8 Q0 -8 21 -66 L63 -109 25 6Z',accent,2)+buttons(2,-25,-11);break
 case 10:detail+=ruffles+pair(P('M12 -129 Q91 -158 48 -83Z',white,2));break
 case 11:detail+=pair(P('M33 -146 Q35 -42 87 -42 L77 -123Z',accent,3)+buttons(2,-92,53,17))+at(bow,0,-38,1.3);break
 case 12:detail=V+pair(many(3,i=>L('M'+(7+6*i)+' -111 v43',ink,1)))+at(bow,0,-109)+edge+buttons(3,-79);break
 case 13:detail=V+pair(P('M0 -31 Q64 -100 33 -144 L65 -133 Q59 -60 0 -23Z',accent,2))+at(bow,0,-104)+button(0,-18);break
 case 14:detail=V+lapels+at(knot,0,-15,.65,.83)+pair(pocket(51,-40))+buttons(2,-30);break
 case 15:detail=V+edge+collar+pair(R(27,-41,39,25,7,accent,2))+buttons(3,-51);break
 }
 return shapePiece('M-37 -159 Q-74 -146 -79 -112 Q-92 -49 -96 9 Q0 19 96 9 Q92 -49 79 -112 Q74 -146 37 -159Z',body,detail,main,q)
}
const tops=['Crew tee','Pocket tee','Raglan jersey','Polo shirt','Henley','Hoodie','Denim jacket','Tennis knit','Camp shirt','Tank top','Wrap blouse','Biker jacket','Sweater vest','Rain slicker','Cardigan','Zip track top',
 'Office shirt','Silk necktie','Three-piece suit','Dinner jacket','Double breasted','Mandarin collar','Sailor blouse','Peplum blouse','Satin cravat','Velvet tux','Ribbon blouse','Waiter vest',
 'Disco jumpsuit','Ruffle shirt','Carnival bolero','Rhinestone star','Fruit market','Heart breaker','Confetti coat','Glam rock']
const swim=['Halter bikini','Retro bikini','Bow bikini','Ruffle bikini','Sport bikini','Surf tankini','Beach tankini','Swim dress','Rash guard','Surf suit']
const shorts=['Cuffed shorts','Track shorts','Cargo shorts','Tailored shorts','Jean cutoffs','Swim trunks','Box pleats','Board shorts','Bloomers','Tennis skort']
const pants=['Jeans','Chinos','Joggers','Cargo pants','Pleated slacks','Cord pants','Carpenter pants','Capris','Cropped chinos','Track pants','Suit trousers','Tux trousers','Oxford checks','Riding pants','Palazzo pants','Bell bottoms','Disco flares','Harlequin tights','Sailor pants','Parade trousers']
const sleeveNames=['Short','Cap','Raglan','Polo cuff','Rolled','Ribbed','Button cuff','Sport','Camp','Bare','Petal','Moto','Oxford','Rain','Cardigan','Track','Dress','French cuff','Notched','Satin','Double button','Mandarin','Sailor','Puff','Lace','Velvet','Ribbon','Tucked','Wide bell','Ruffled','Fringed','Crystal','Fruit','Heart','Confetti','Lightning']
function fabric(d){return P(d,cloth,0)}
function pocket(x,y,c=main){
 return at(P('M-19 0 H19 V30 Q0 45 -19 30Z',c,2)+L('M-18 7 H18',ink,1.5)+button(0,6,3),x,y)
}
const collar=pair(P('M0 -113 L30 -149 57 -124 35 -81Z',white,2.5))
const lapels=pair(P('M12 -48 L40 -144 68 -113 49 -99 64 -90 0 -23Z',accent,2.7))
const buttons=(n,y,x=0,gap=21,c=gold)=>many(n,i=>button(x,y+i*gap,4,c))
const ribs=(y,c=accent)=>L('M-91 '+y+' q91 9 182 0',c,9)
function top(item,q){
 const {cut:k,type,variation:v}=item,beach=type==='swim'
 const wrap=k===10,peplum=k===23||k===30||beach&&k===7
 const end=peplum?36:k===5||k===13?23:9
 const d='M-37 -159 Q-74 -146 -79 -112 Q-92 -49 '+(peplum?'-111 ':'-96 ')+end+' Q0 '+(end+10)+' '+(peplum?111:96)+' '+end+' Q92 -49 79 -112 Q74 -146 37 -159Z'
 const tie=P('M-15 -119 H15 L8 -103 18 -37 0 -16 -18 -37 -8 -103Z',accent,2)+P('M-16 -119 H16 L9 -101 H-9Z',accent,2)
 const neck=P('M-39 -151 Q0 -85 39 -151Z',skin,2.5)
 const seam=L('M0 -130 V10',ink,2)
 const badge=at(emblems[(k+v)%emblems.length],39,-79,.75)
 const V=P('M-48 -150 H48 L0 -40Z',white,2)
 const vneck=P('M-40 -154 H40 L0 -102Z',skin,2)
 let body=fabric(d),detail=neck
 if(type==='street'||type==='tailoring')return tailored(item,body,detail,q)
 if(beach){
  const two=k<5
  const shape=k===7?'M-39 -148 L39 -148 81 -85 105 32 Q0 60 -105 32 L-81 -85Z':
   'M-77 -111 Q0 '+(k===2?-85:-120)+' 77 -111 L83 '+(two?-57:9)+' Q0 '+(two?-44:20)+' -83 '+(two?-57:9)+'Z'
  body=two||k<8?pair(L('M47 -89 L'+(k===0?'16':'56')+' -146',ink,17)+L('M47 -89 L'+(k===0?'16':'56')+' -146',accent,12))+P(shape,main,3)+fabric(shape):body
  if(k>=8)body+=pair(P('M46 -148 L82 -110 94 10 64 11Z',accent,2))
  detail=(two?L('M-81 -61 Q0 -47 81 -61',accent,10):neck+ribs(1))+
   [at(flower,0,-87),pair(L('M15 -57 L28 -99',white,5)),at(bow,0,-85,1.24),many(6,i=>at(P('M-15 0 q15 36 30 0Z',accent,2),-65+26*i,-104)),L('M-76 -100 Q0 -79 76 -100',white,8),badge,at(lemon,0,-69,1.45),at(bow,0,-36,1.3),seam+badge,at(lightning,0,-68,1.6)][k]
  return shapePiece(d,body,detail,skin,q)
 }
 switch(k){
 case 0:detail+=v?at([star,flower,lightning][v-1],0,-66,1.5):ribs(-3);break
 case 1:detail+=pocket(42,-94,accent);break
 case 2:detail+=pair(P('M-52 -140 L-74 -124 -87 -55 -71 -54Z',accent,0))+at(star,0,-71,1.7);break
 case 3:detail+=R(-9,-123,18,59,4,accent,2)+buttons(2,-97)+collar+badge;break
 case 4:detail+=R(-11,-127,22,79,6,main,2)+buttons(3,-106,0,22,white);break
 case 5:detail+=pair(P('M3 -123 Q70 -182 77 -114 L17 -91Z',accent,2)+L('M18 -101 L20 -55',white,4)+button(20,-55))+P('M-43 -46 H43 L62 -6 Q0 4 -62 -6Z',main,2);break
 case 6:detail+=seam+buttons(5,-103)+collar+pair(pocket(44,-86)+L('M35 -43 L32 5',white,2));break
 case 7:detail=vneck+L('M-50 -143 L0 -85 50 -143',accent,9)+ribs(-8)+ribs(4,white);break
 case 8:detail=vneck+seam+buttons(4,-80)+pair(P('M44 -143 L0 -94 50 -108 66 -128Z',accent,2))+badge;break
 case 9:detail+=pair(P('M47 -142 Q59 -72 84 -68 L75 -130Z',skin,2.5))+badge;break
 case 10:detail=vneck+L('M39 -133 L-65 -14 M-39 -133 L3 -83',accent,13)+ribs(-12)+at(bow,-50,-14);break
 case 11:detail=V+lapels+L('M60 -117 L-30 9',white,6)+pair(L('M40 -17 L66 -37',gold,4));break
 case 12:detail=V+collar+L('M49 -136 L0 -54 -49 -136',accent,10)+ribs(-5);break
 case 13:detail+=collar+R(-11,-120,22,134,3,accent,2)+buttons(4,-96,0,28)+pair(pocket(53,-48));break
 case 14:detail=V+pair(L('M41 -147 L0 -57 V8',accent,12)+pocket(50,-42))+buttons(3,-49);break
 case 15:detail+=pair(L('M48 -134 L60 -27',accent,9))+seam+R(-5,-112,10,18,4,gold,2)+badge;break
 case 16:detail+=seam+collar+buttons(5,-101,0,22,white)+pocket(42,-91);break
 case 17:detail=seam+collar+tie+pocket(45,-89);break
 case 18:case 19:case 24:case 25:case 27:
  detail=V+(k===27?'':lapels)+buttons(2,-27,0,23)+(k===18?at(tie,0,-15,.61,.83):k===24?P('M0 -47 L-25 -92 0 -120 25 -92Z',accent,2):at(bow,0,-106,.94))+L('M39 -57 l23 -4',white,5);break
 case 20:detail=V+lapels+pair(buttons(3,-56,27,25));break
 case 21:detail=R(-47,-150,94,41,13,accent,3)+seam+many(4,i=>at(L('M-23 0 H23',gold,5)+pair(button(18,0)),0,-95+i*27));break
 case 22:detail=vneck+pair(P('M0 -70 L50 -145 73 -122 0 -43Z',white,3)+L('M0 -53 L62 -126',accent,4))+at(bow,0,-61);break
 case 23:detail+=ribs(-25)+at(bow,0,-21,1.25)+pair(L('M30 -17 L50 31',ink,2));break
 case 26:detail+=collar+pair(P('M0 -101 L29 -19 13 -31 4 -14Z',accent,2))+at(bow,0,-100,1.4);break
 case 28:detail=vneck+lapels+ribs(-4,gold)+at(star,0,-6)+many(5,i=>at(flare,-70+34*i,-53-i%2*34,.62));break
 case 29:detail+=many(5,i=>at(P('M-30 0 Q-33 32 0 18 Q33 32 30 0Z',accent,2)+button(0,6),0,-117+22*i))+at(bow,0,-119);break
 case 30:detail+=pair(P('M25 -139 Q10 -58 86 -39 L74 -117Z',accent,2)+at(flower,49,-83))+ribs(-24);break
 case 31:detail+=at(star,0,-64,2.38)+many(10,i=>at(flare,66*Math.cos(.63*i),-67+48*Math.sin(.63*i),.62));break
 case 32:detail+=at([melon,cherry,lemon][v],0,-69,2.5)+ribs(-11);break
 case 33:detail+=at(heart,0,-69,2.6)+pair(at(flare,50,-74));break
 case 34:detail+=lapels+buttons(3,-53,0,23)+pair(at(flower,46,-44,1.25));break
 case 35:detail+=at(lightning,0,-65,2.8)+pair(buttons(4,-103,60,27));break
 }
 return shapePiece(d,body,detail,main,q)
}
function shapePiece(d,body,detail,base,q){
 return {...shape(d,base,body+at(detail,q?10:0,0,q?.87:1,1),[-126,-164,252,222]),unit:1.4}
}
function sleeve(item,upper,edge){
 const {variation:v,type}=item,swimwear=type==='swim'
 const k=type==='tailoring'?16+item.cut%12:type==='street'?[0,6,5,1,3,7,8,14,15,4,0,6][item.cut]:item.cut
 const bare=swimwear?k<8:k===9
 const short=swimwear?k===8:[0,1,2,3,7,8,10,22,23,26,30,32,33].includes(k)
 const rolled=[4,6,16,27].includes(k)
 const bell=[24,28,29,34].includes(k)
 const puff=[10,23,26,30].includes(k)
 const r=edge||30
 const length=upper?72:62
 const bottom=upper?r:24,top=upper?30:r
 const swollen=puff&&upper?55:bell&&!upper?58:Math.max(top,bottom)+4
 const d='M-'+top+' 0 C-'+top+' -'+top*1.34+' '+top+' -'+top*1.34+' '+top+' 0 Q'+swollen+' 35 '+bottom+' '+length+' a'+bottom+' '+bottom+' 0 0 1 -'+2*bottom+' 0 Q-'+swollen+' 35 -'+top+' 0Z'
 const clothEnd=!upper&&rolled?30:upper&&short?(k===1?18:puff?57:42):null
 let color=bare||!upper&&short?skin:main,art=''
 if(!bare&&(upper||!short)){
  const end=clothEnd??(upper?70:58)
  const w=puff&&upper?39:bell&&!upper?41:Math.max(top,30)+1
  const patch='M-'+top+' 0 C-'+top+' -'+top*1.32+' '+top+' -'+top*1.32+' '+top+' 0 Q'+swollen+' '+end*.7+' '+w+' '+end+' q-'+w+' 11 -'+2*w+' 0 Q-'+swollen+' '+end*.7+' -'+top+' 0Z'
  if(clothEnd!=null||bell&&!upper){
   color=skin
   art=P(patch,main,2)+fabric(patch)
  }else art=fabric(d)
  if((short&&upper)||!upper){
   const y=end-9
   const band='M-'+w+' '+(y-4)+' q'+w+' 10 '+w*2+' 0 v13 q-'+w+' 12 -'+w*2+' 0Z'
   if(rolled||[3,5,6,7,12,13,15,17,18,19,20,21,22,23,24,25,26,27,29,30,31].includes(k))art+=P(band,[17,19,22,24].includes(k)?white:accent,2)
   else art+=L('M-'+(w-3)+' '+y+' q'+w+' 10 '+(2*w-6)+' 0',ink,1.8)
   if([6,16,17,18,19,20,21,25].includes(k))art+=button(-15,y+5,4)+(k===20?button(1,y+6,4):'')
   if([23,24,29,30,34].includes(k))art+=many(6,i=>E(-w*.83+i*w*.33,y+9,7,k===30?16:8,accent,1.6))
   if([10,26].includes(k))art+=at(bow,0,y+6,.7)
  }
  if(upper){
   if([2,7,15,22].includes(k))art+=L('M-30 7 Q0 19 30 7',white,7)
   if(k>=28||k===8)art+=at(emblems[(k+v)%emblems.length],0,12,.85)
   if(k===11)art+=many(4,i=>L('M-29 '+i*10+' q30 8 58 0',ink,3))
   if(k===5||k===13)art+=at(pocket(0,0,accent),0,14,.8)
  }
  if(type==='street'||type==='tailoring'){
   const x=item.cut%4*9-15,y=upper?6:17
   if(upper||!short){
    if(type==='street')art+=at(emblems[item.cut%8],x,y+6,.61)
    else if(!upper||short)art+=L('M'+x+' 4 v26',ink,2)+button(x,21+item.cut%3*5,4,white)
   }
  }
  if(k===13)art+=R(-25,8,50,9,3,white,1.5)
  if(k===21)art+=L('M-23 20 Q0 9 23 20',gold,4)
  if(k===25)art+=buttons(3,4,14,12)
  if(k===27)art+=L('M-24 8 H24 M-24 13 H24',white,2)
  if(k===35)art+=at(lightning,0,26,1.3)
  if(k===31)art+=many(5,i=>button(-20+i*10,30+i%2*8,4,white))
 }
 return shape(d,color,art,[-62,-50,124,178],upper)
}
function waist(item,q){
 const {type,cut:k,variation:v}=item
 const dress=type==='shorts'&&[6,9].includes(k)
 const swing=type==='shorts'&&k===8
 const hem=dress?115:swing?85:64
 const d=dress?'M-91 -11 H91 L119 108 Q0 135 -119 108Z':swing?'M-92 -10 H92 C153 95 56 98 0 62 C-56 98 -153 95 -92 -10Z':
 'M-92 -13 H92 Q107 61 0 '+hem+' Q-107 61 -92 -13Z'
 let detail=fabric(d)
 const belt=P('M-91 0 Q0 10 91 0 L94 19 Q0 31 -94 19Z',accent,2)
 if(type==='swim'||type==='shorts'&&[1,5,7].includes(k)||type==='pants'&&[2,9].includes(k)){
  detail+=belt+at(v%2?bow:pair(L('M0 0 Q21 -3 9 23',white,5))+button(0,0),0,17,.83)
 }else if(k%5===0||k===1){
  detail+=belt+R(-17,5,34,22,5,gold,2)+R(-10,10,20,11,2,ink,0)+pair(R(41,3,8,24,3,main,1.7))
 }else detail+=L('M0 13 v33 Q19 40 13 13',ink,2)+button(0,16)
 if(dress)detail+=pair(many(3,i=>L('M'+(i*27+11)+' 28 l'+(i*6+5)+' 85',ink,2)))+L('M-113 98 Q0 123 113 98',accent,11)
 else if(swing)detail+=pair(at(bow,61,44,.88))
 else if(k===18||k===19)detail+=pair(buttons(2,13,38,19))
 else detail+=pair(L('M54 19 Q64 33 87 31',ink,2))
 // Match fly, pockets and belt details to the cut of the lower garment.
 if(type==='shorts')detail+=pair([
  L('M45 36 L72 36',white,3),L('M77 10 L79 30',accent,8),
  R(59,23,22,13,3,accent,2),L('M39 23 v28',ink,2),button(63,32,4),
  L('M51 26 l8 17 9 -20',white,4),button(43,16),R(23,20,18,20,4,main,2),
  button(45,38,4),L('M24 19 L52 33',white,3)
 ][k])
 if(type==='swim')detail+=pair([
  L('M35 31 L71 25',white,4),button(49,29,5),at(bow,58,22,.62),
  many(4,i=>E(27+i*12,28,7,7,accent,1.5)),L('M39 27 L66 31',accent,8),
  P('M19 27 L32 47 64 23Z',accent,1.8),at(lemon,43,30,.6),at(flower,44,32,.65),
  L('M40 22 L42 44 M49 22 L51 42',white,3),at(lightning,60,26,.73)
 ][k])
 if(type==='pants'){
  const x=27+(k%5)*7
  if(k<5)detail+=pair(L('M'+x+' 22 v22',ink,2.4)+button(x,27,3))
  else if(k<10)detail+=pair(R(x-6,15,12,24,3,main,2)+L('M'+x+' 19 v14',white,1.6))
  else if(k<15)detail+=pair(L('M'+x+' 22 l16 8 M'+x+' 27 l13 7',ink,2))
  else detail+=pair(at([star,flare,heart,lightning,flower][k-15],x,32,.58))
 }
 return shape(d,main,detail,[-131,-25,262,166])
}
function trousers(item,upper,side,length){
 const {cut:k,type,variation:v}=item
 const short=type!=='pants',swimwear=type==='swim'
 const high=swimwear?[9,12,10,15,19,27,28,17,38,48][k]:[46,28,63,49,35,30,30,68,46,32][k]
 const bell=!short&&[14,15,16].includes(k)
 const loose=bell||!short&&[2,3,6,13,19].includes(k)
 const crop=!short&&[7,8].includes(k)
 const h=upper?66:60
 const fit=length/h
 // Keep the circular joint caps round even on short shins and long thighs.
 const outline=upper?'M-41 0 C-41 -55 41 -55 41 0 Q'+(loose?60:46)+' '+length*.5+' 43 '+length+' a43 43 0 0 1 -86 0 Q-'+(loose?60:46)+' '+length*.5+' -41 0Z':
 'M-43 0 A43 43 0 0 1 43 0 L37 '+length+' a37 37 0 0 1 -74 0Z'
 const d=upper?'M-41 0 C-41 -55 41 -55 41 0 Q'+(loose?60:46)+' 35 43 66 a43 43 0 0 1 -86 0 Q-'+(loose?60:46)+' 35 -41 0Z':
 'M-43 0 A43 43 0 0 1 43 0 L37 60 a37 37 0 0 1 -74 0Z'
 const local=s=>G(s,'scale('+side+' 1)')
 let color=short||!upper&&crop?skin:main,art=''
 if(upper&&short){
  const w=k===8?54:46
  const patch='M-41 0 C-41 -55 41 -55 41 0 L'+w+' '+high+' q-'+w+' 11 -'+w*2+' 0Z'
  art=P(patch,main,2)+fabric(patch)
  if(!swimwear){
   if([0,1,3,5,7,8].includes(k))art+=L('M-'+(w-1)+' '+(high-6)+' q'+w+' 9 '+(w*2-2)+' 0',accent,9)
   if(k===2||k===7)art+=local(pocket(21,high-46,accent))
   if(k===4)art+=many(8,i=>P('M'+(-46+i*11.5)+' 35 l6 10 6 -10Z',main,1.4))
   if(k===1||k===5)art+=local(L('M33 -16 L38 '+(high-6),white,7))
  }
 }else if(!short){
  art=fabric(d)
  if(upper){
   if(k===3||k===6)art+=local(pocket(23,21,accent))
   if([0,1,5,7,8].includes(k))art+=local(L('M34 -8 L36 71',white,2.2))
   if([14,15,16,17].includes(k))art+=at(emblems[(k+v)%7],0,31,.89)
  }else{
   const w=bell?66:loose?49:41,y=crop?(k===7?16:34):60
   const patch='M-43 0 A43 43 0 0 1 43 0 L'+w+' '+y+' q-'+w+' 9 -'+w*2+' 0Z'
   art=P(patch,main,2)+fabric(patch)
   if(crop||bell||[0,2,3,6,9,18,19].includes(k))art+=L('M-'+(w-1)+' '+(y-7)+' q'+w+' 8 '+(w*2-2)+' 0',accent,k===0||k===3?6:12)
   if(k===16||k===19)art+=at(star,0,21,1.1)
   if(k===0||k===5)art+=local(L('M34 -16 L33 45',white,2))
  }
  if(k===10)art+=local(L('M30 -7 L26 57',ink,2))
  if(k===12)art+=dim(many(4,i=>L('M-39 '+(i*19-4)+' H39 M'+(i*22-33)+' -7 V57',white,3)),.5)
  if([2,9,11,19].includes(k))art+=local(L('M31 -27 L32 51',accent,9))
  if([4,10,11,12,18].includes(k))art+=dim(L('M0 -26 V55',ink,2.7))
 }
 if(short&&!upper&&!swimwear&&[1,6,9].includes(k))art=R(-39,25,78,45,9,white,2)+L('M-36 34 H36',accent,5)
 return shape(outline,color,at(art,0,0,1,fit),[-76,-69,152,Math.ceil(length+143)])
}
const hats=['Ball cap','Bucket hat','Fisher beanie','Newsboy','Sun straw','Beret','Trucker','Cowboy','Fedora','Chef toque','Sailor cap','Cloche','Feather fascinator','Party cone','Crown','Jester','Wizard','Fruit basket','Flamingo','Disco headphones','Cherry sundae','Mushroom','Frog hoodie','Cat ears','Flower crown','Butterfly bow','Strawberry','Travel goggles','Palm resort','Rocket pilot']
function hat(item,q){
 const {cut:k,variation:v}=item
 const brim=E(0,-255,207,35,main,6)
 const dome=P('M-169 -264 C-167 -458 167 -458 169 -264 Q0 -231 -169 -264Z',main,6)
 const sash=R(-153,-306,306,42,14,accent,5)
 const logo=at(emblems[(k+3*v)%emblems.length],q?43:0,-317,1.56)
 const pom=(x,y)=>E(x,y,33,32,accent,5)+E(x-10,y-11,11,7,white,0)
 const feather=at(P('M0 0 C-4 -65 10 -145 103 -170 Q124 -85 54 -82 L81 -76 Q53 -49 0 0Z',accent,5)+L('M0 0 Q50 -81 77 -119',gold,5),-148,-269,1,1,-62)
 const tip=P('M-146 -260 Q76 -303 226 -242 Q164 -209 -146 -260Z',accent,6)
 const band=P('M-173 -282 Q0 -303 173 -282 L176 -242 Q0 -260 -176 -242Z',accent,6)
 const flareBrim=P('M-149 -311 Q-210 -258 -257 -245 Q-222 -207 0 -236 Q171 -212 241 -254 L155 -306Z',main,6)
 const knit=many(11,i=>L('M'+(i*28-140)+' -282 v30',ink,3))
 const ear=pair(P('M90 -318 Q199 -468 201 -349 L162 -257Z',main,6)+P('M122 -324 L177 -366 154 -300Z',accent,2))
 const fruit=at(melon,38,-396,3.8,3.8,19)+at(cherry,-76,-384,3.3)+at(lemon,114,-356,2.8)+at(flower,0,-324,2.3)
 const lenses=pair(E(73,-315,64,52,accent,6)+E(73,-315,52,41,'#344271',4)+gloss('M42 -322 Q49 -341 80 -342'))
 let a=''
 switch(k){
 case 0:case 6:a=dome+pair(L('M0 -407 Q93 -371 88 -264',ink,3))+button(0,-409,10)+tip+logo+(k===6?pair(many(5,i=>L('M'+(100+i*9)+' -309 v33',white,3))):'');break
 case 1:a=P('M-138 -367 Q0 -411 138 -367 L176 -265 -176 -265Z',main,6)+sash+flareBrim+logo;break
 case 2:a=pom(0,-425)+dome+band+knit+at(star,25,-268,1.2);break
 case 3:a=tip+P('M-164 -264 Q-210 -408 13 -390 Q236 -368 171 -264 Q0 -323 -164 -264Z',main,6)+pair(L('M0 -389 Q85 -336 67 -290',ink,4))+button(0,-391,11);break
 case 4:a=E(0,-265,253,53,main,6)+dome+sash+at(bow,115,-281,1.9)+dim(pair(many(6,i=>L('M'+(i*22)+' -306 l-10 -39',ink,3))));break
 case 5:a=P('M-156 -256 C-329 -314 -120 -392 80 -377 Q230 -377 145 -275Z',main,6)+band+L('M-56 -369 L-65 -402',ink,13)+at(star,-111,-326,1.2);break
 case 7:a=P('M-156 -297 Q-168 -476 -77 -414 Q0 -389 63 -413 Q151 -471 157 -280Z',main,6)+sash+P('M-241 -335 Q-132 -246 0 -284 Q147 -257 243 -339 Q227 -215 0 -241 Q-235 -215 -241 -335Z',main,6)+at(star,0,-278,1.47);break
 case 8:a=brim+P('M-147 -280 L-123 -392 Q-64 -420 -9 -391 Q44 -344 120 -399 L153 -277Z',main,6)+sash+at(feather,30,-45,.85);break
 case 9:a=P('M-130 -276 L-143 -364 C-272 -478 -129 -506 -79 -465 Q0 -555 77 -465 C208 -508 223 -383 145 -366 L134 -277Z',main,6)+sash+pair(L('M56 -307 L73 -402',accent,7));break
 case 10:a=P('M-156 -260 L-170 -356 Q-13 -333 168 -368 L154 -263Z',main,6)+sash+logo;break
 case 11:a=dome+band+P('M-165 -275 L-203 -194 Q-37 -246 200 -211 L160 -274Z',main,6)+at(flower,-157,-260,2.3);break
 case 12:a=feather+at(feather,-20,-21,.82,.76,9)+at(E(0,0,109,46,main,6),-89,-317,1,1,-21)+at(flower,-83,-330,2.8);break
 case 13:a=P('M-106 -302 L13 -517 115 -306 Q0 -276 -106 -302Z',main,6)+P('M-106 -302 L13 -517 115 -306 Q0 -276 -106 -302Z',cloth,0)+pom(13,-510);break
 case 14:a=P('M-146 -265 L-179 -412 -78 -353 0 -466 78 -353 179 -412 146 -265Z',main,6)+sash+pair(button(179,-412,16))+button(0,-466,18)+at(star,0,-349,1.57);break
 case 15:a=pair(P('M0 -309 Q69 -520 223 -347 Q97 -374 138 -277Z',main,6)+pom(213,-349))+P('M-70 -300 Q-60 -489 28 -465 L70 -300Z',accent,6)+pom(26,-459)+band;break
 case 16:a=brim+P('M-156 -283 Q-54 -552 149 -505 Q74 -439 151 -280Z',main,6)+at(star,18,-396,1.7)+sash;break
 case 17:a=dome+fruit+band;break
 case 18:a=E(-39,-332,122,67,main,6)+P('M27 -329 Q128 -316 97 -422 Q94 -511 165 -503 Q234 -500 215 -453 L159 -446 Q149 -442 153 -391 Q187 -292 53 -278Z',main,6)+P('M200 -463 Q255 -470 238 -398 L181 -443Z',ink,4)+button(169,-473,11,white)+E(171,-472,5,5,ink,0)+band;break
 case 19:a=L('M-181 -123 C-211 -452 211 -452 181 -123',ink,30)+L('M-181 -123 C-211 -452 211 -452 181 -123',accent,16)+pair(E(183,-143,53,82,main,6)+E(188,-143,33,60,accent,5)+at(lightning,188,-141,1.43));break
 case 20:a=E(-79,-349,87,86,white,6)+E(63,-357,90,86,accent,6)+E(0,-408,70,65,main,6)+at(cherry,0,-484,2.8)+band;break
 case 21:a=P('M-208 -282 Q0 -592 207 -282 Q207 -226 0 -261 Q-210 -218 -208 -282Z',main,6)+pair(E(119,-328,30,25,white,0))+E(0,-375,50,45,white,0);break
 case 22:a=dome+pair(E(99,-399,54,59,main,6)+E(99,-403,38,43,white,5)+E(103,-398,22,30,ink,0)+E(94,-409,9,9,white,0))+L('M-44 -333 Q0 -301 44 -333',ink,6);break
 case 23:a=ear+L('M-164 -205 Q0 -420 164 -205',accent,15);break
 case 24:a=many(7,i=>at(flower,-162+i*54,-315+7*Math.pow(i-3,2),1.85))+pair(at(leaf,161,-270,2.2));break
 case 25:a=at(bow,0,-340,5.3,5.3,-12)+at(heart,0,-341,1.8);break
 case 26:a=dome+many(9,i=>E(-112+i%5*54,-300-Math.floor(i/5)*49,6,11,gold,0))+many(5,i=>at(leaf,0,-397,3.8,3.8,90+i*35));break
 case 27:a=dome+L('M-167 -300 Q0 -362 167 -300',accent,24)+lenses;break
 case 28:a=brim+dome+pair(at(leaf,0,-367,4,4,-5))+at(flower,0,-340,2.5)+band;break
 case 29:a=dome+pair(P('M137 -299 L227 -410 176 -180Z',accent,6)+button(176,-239,17))+logo;break
 }
 if(v&&![18,19,22,25].includes(k))a+=v===1?at(flower,-125,-283,1.5):pair(at(flare,125,-320,1.14))+at(heart,0,-281,1.1)
 return flat(at(a,0,0,q?.9:1,1),[-280,-565,560,540])
}
const cuts=['Bowl cut','Side sweep','Windblown','French bob','Pixie crop','Curly crop','Centre part','Shag','Beehive','Pompadour','Punk spikes','Mohawk','Wavy lob','Pageboy','Dread twists','Twin buns','Bun and bangs','High pony','Braided fringe','Feathered','Rockabilly','Fluffy cloud','Mullet','Swoop','Ringlets','Victory rolls','Heart bangs','Lightning fringe','Candy puffs','Flower bob']
const hairColors=[['Espresso','#382832','#83514e'],['Copper','#ac4c34','#ffb76e'],['Sable','#242539','#656583'],['Honey','#d58a36','#ffed9f'],['Silver','#b2b5cb','#f4ecf8'],['Violet','#713998','#fa84e7'],['Marine','#1e798e','#6dffd7'],['Raspberry','#db3370','#ffae53'],['Auburn','#662f35','#bc6165']]
const hairShades=(k,v)=>{
 const c=hairColors[[(k*2)%5,[3,0,1,4,8][k%5],5+k%3][v]]
 return [...c,0]
}
function hair(item,q,back){
 const {cut:k,variation:v}=item
 const wisps=pair(P('M121 -259 Q195 -234 157 -99 Q127 -149 121 -259Z',main,6))
 const shine=gloss('M-105 -290 Q-68 -326 -9 -326')
 const bowl=P('M-174 -171 Q-203 -357 -2 -356 Q192 -356 174 -171 Q143 -191 122 -215 Q-18 -175 -126 -215Z',main,6)
 const swept=P('M-170 -117 C-230 -324 -40 -382 68 -342 Q210 -312 162 -102 Q143 -246 65 -276 Q-14 -211 -167 -177Z',main,6)
 const locks=pair(P('M126 -244 Q194 -183 143 -114 Q126 -71 173 -27 Q221 -79 187 -239Z',main,6))
 const roll=E(0,0,54,58,main,6)+L('M-38 2 C-50 -51 43 -59 35 7 Q23 42 -10 20 Q-26 -6 8 -6',ink,6)+gloss('M-31 -34 Q-18 -51 8 -48')
 const ringlets=pair(many(4,i=>at(roll,151+i%2*19,-176+i*53,.75)))
 const curls=many(9,i=>at(roll,-142+i*35,-284+3.6*(i-4)**2,.76+.12*(i%2)))
 const flick=P('M-162 -186 Q-164 -368 73 -350 Q221 -336 179 -420 Q238 -208 -32 -243 Q-156 -235 -162 -186Z',main,7)
 const part=pair(P('M0 -313 Q-169 -417 -180 -146 Q-118 -170 0 -262Z',main,6))
 const fringe=many(7,i=>P('M'+(-153+43*i)+' -268 q12 47 0 75 q53 -43 44 -86',main,4))
 const puff=E(0,0,81,72,main,6)+many(9,i=>E(62*Math.cos(i*.698),51*Math.sin(i*.698),34,32,main,0))+gloss('M-46 -45 Q-16 -73 18 -55')
 const bun=E(0,0,68,70,main,6)+pair(L('M0 -66 Q58 -36 0 65',ink,3))+gloss('M-48 -20 Q-38 -49 -13 -52')
 const spiky=P('M-168 -149 L-215 -285 -148 -257 -194 -369 -74 -310 -102 -397 -13 -336 20 -438 67 -337 138 -401 117 -302 220 -325 151 -146 Q55 -275 -81 -223Z',main,6)
 const comet=P('M-121 -271 Q-63 -407 107 -345 Q126 -393 74 -421 Q270 -329 99 -252 Q-85 -228 -121 -271Z',main,6)
 const braid=pair(many(6,i=>at(P('M0 -26 Q59 -6 0 36 Q-56 0 0 -26Z',main,5),163+8*Math.sin(i*1.5),-166+i*46))+at(bow,165,104,1.3))
 const rear=P('M-165 -198 Q-173 -358 0 -335 Q177 -358 167 -197 Q191 -42 228 68 Q2 149 -228 68 Q-170 -63 -165 -198Z',main,6)
 let a
 if(back){
  a=[12,13,19,22,24,29].includes(k)?rear:
   k===17?P('M-66 -286 Q-231 -365 -223 -170 Q-207 -38 -269 114 Q-99 66 -116 -101 Q-157 -249 -56 -231Z',main,6)+at(bow,-145,-282,2):
   k===18?braid:k===15?pair(at(bun,162,-307,1.14)):
   k===28?pair(at(puff,183,-278,1.12)):k===16?at(bun,0,-377,1.2):
   k===3||k===7?P('M-160 -200 Q-210 -67 -182 3 Q0 56 185 2 L155 -235Z',main,6):E(0,-200,173,153,main,5)
  if([3,7,12,13,19,22,24,29].includes(k)){
   const s=[3,7,12,13,19,22,24,29].indexOf(k)
   a=at(a,0,0,.9+s*.016,1)
   if(s%2)a+=pair(at(roll,155,2,1.04))
   if(s===6)a+=pair(at(roll,176,51,.85))
  }else if(![15,16,17,18,28].includes(k)){
   const w=139+k%8*6,y=-140+(k%7)*8
   a=E(0,-210,w,139+(k%5)*6,main,6)
   if(k%3===0)a+=pair(P('M'+(w-22)+' -210 Q'+(w+38)+' -128 '+(w-2)+' '+y+' L'+(w-56)+' -146Z',main,6))
   if(k%3===1)a+=pair(at(roll,w-22,y,.72))
  }
  if(v===2&&[3,7,12,13,19,22,24,29].includes(k))a+=pair(at(flower,165,24,1.75))
  return flat(at(a,0,0,q?.9:1,1),[-304,-490,608,662])
 }
 switch(k){
 case 0:a=bowl+many(6,i=>L('M'+(-115+i*46)+' -233 v27',ink,3));break
 case 1:a=swept+L('M75 -287 Q-31 -214 -114 -223',ink,3);break
 case 2:a=wisps+flick+gloss('M-99 -293 Q-32 -357 77 -327');break
 case 3:a=locks+bowl+R(-122,-230,240,28,12,main,0);break
 case 4:a=swept+fringe;break
 case 5:a=bowl+curls;break
 case 6:a=part+pair(L('M20 -308 Q99 -331 142 -238',accent,6));break
 case 7:a=locks+swept+fringe;break
 case 8:a=E(0,-309,149,148,main,6)+many(3,i=>L('M-132 '+(-357+i*28)+' q128 37 263 -4',ink,4))+swept;break
 case 9:a=wisps+swept+comet+at(roll,54,-300);break
 case 10:a=spiky;break
 case 11:a=P('M-61 -297 L-95 -449 -21 -383 1 -479 33 -380 107 -427 60 -286 5 -227Z',main,6)+L('M0 -283 L6 -385',accent,10);break
 case 12:a=locks+part+pair(at(roll,164,-70,.76));break
 case 13:a=locks+bowl+pair(at(roll,167,-56,.67));break
 case 14:a=bowl+many(10,i=>at(R(-22,-49,44,103,22,main,5)+L('M-18 26 H18',gold,6),-138+i*31,-236-(i%3)*11,1,1,22-i*5));break
 case 15:a=part+pair(at(bow,127,-308,1.4));break
 case 16:a=bowl+at(bow,0,-340,1.95);break
 case 17:a=swept+at(flower,-132,-264,1.65);break
 case 18:a=bowl+many(9,i=>at(P('M-24 0 Q0 -34 25 0 Q0 37 -24 0Z',main,4),-141+i*35,-294+(4-i)**2*4,1,1,(i-4)*10));break
 case 19:a=part+pair(many(3,i=>at(P('M0 0 Q-14 81 68 85 Q15 49 32 -12Z',main,4),130+i*7,-254+i*41)));break
 case 20:a=swept+at(roll,70,-329,1.48)+at(roll,-48,-326,1.12);break
 case 21:a=at(puff,0,-300,1.42,1.12)+pair(at(puff,112,-251,.96,.88));break
 case 22:a=wisps+spiky+fringe;break
 case 23:a=swept+flick;break
 case 24:a=ringlets+part+curls;break
 case 25:a=wisps+pair(at(roll,76,-294,1.49));break
 case 26:a=part+at(heart,0,-279,3);break
 case 27:a=spiky+at(lightning,65,-271,2.1);break
 case 28:a=bowl+pair(at(flower,134,-268,2));break
 case 29:a=locks+swept+pair(at(flower,149,-165,1.8));break
 }
 if(![2,5,10,11,14,20,21,24,25,27].includes(k))a+=shine
 if(v===1)a+=pair(L('M114 -253 Q146 -235 151 -200',accent,6))
 if(v===2)a+=at([star,cherry,flower][k%3],-118,-248,1.23)
 return flat(at(a,q?7:0,0,q?.91:1,1),[-265,-495,530,630])
}
const whiskers=['Pencil','Chevron','Waxed points','Handlebar','Walrus','Horseshoe','Stage curl','Dapper','Chin tuft','Goatee','Box beard','Trim beard','Garibaldi','Fork beard','Braid beard','Stubble','Sideburns','Mutton chops','Soul patch','Cloud beard','Captain','French fork','Anchor','Wizard beard','Party curls']
function beard(item,q){
 const {cut:k,variation:v}=item
 const moustache=pair(P('M0 -87 Q37 -112 91 -72 Q38 -79 0 -63Z',main,4))
 const wax=pair(P('M0 -86 C28 -114 87 -45 126 -92 Q108 -42 0 -68Z',main,4))
 const curl=pair(P('M0 -86 Q24 -108 77 -79 C161 -32 142 -140 103 -96 Q126 -106 124 -85 Q120 -66 71 -94 Q23 -116 0 -86Z',main,4))
 const sides=pair(P('M129 -167 Q160 -176 156 -114 L132 -61 116 -91Z',main,4))
 const fuzz=many(18,i=>L('M'+(-89+i%9*22)+' '+(-30+Math.floor(i/9)*19-Math.pow(i%9-4,2)*1.7)+' l-4 7',ink,3))
 const chin=P('M-36 -21 Q0 -8 36 -21 L0 26Z',main,4)
 const side=pair(P('M139 -138 Q157 -30 63 -12 L49 -70 Q118 -64 139 -138Z',main,4))
 const body=P('M-145 -118 Q-104 -45 -76 -60 Q-47 -14 0 -21 Q52 -13 76 -60 Q111 -52 145 -118 '+[
  'Q151 84 0 70 Q-151 84 -145 -118Z','L98 13 Q0 65 -98 13Z','Q146 78 0 108 Q-164 62 -145 -118Z',
  'Q140 85 33 88 L0 24 -39 87 Q-149 73 -145 -118Z','Q121 26 0 200 Q-119 26 -145 -118Z'][k===23?4:k%4],main,5)
 let art=[pair(L('M0 -82 Q40 -91 78 -73',main,10)),moustache,wax,curl,pair(P('M0 -83 Q58 -111 84 -49 L43 -62 0 -65Z',main,4)),moustache+pair(L('M75 -72 L83 -17',main,19)),curl+wax,wax+chin,chin,
  moustache+P('M-49 -27 L-17 -15 47 -26 30 20 0 43 -31 19Z',main,4),
  body+moustache,body,body+wax,body+curl,body+many(5,i=>at(E(0,0,22-i,22,main,4),0,67+i*19))+at(bow,0,156),fuzz,sides,side+sides,E(0,-12,14,9,main,3),body+many(7,i=>E(-89+i*30,27+22*Math.sin(i*.52),31,34,main,0))+wax,side+chin+wax,body+wax,
  P('M-81 -37 Q-31 -4 -11 -15 L-11 -29 H11 L11 -15 Q42 -6 81 -37 Q51 17 0 22 Q-53 18 -81 -37Z',main,4),body+moustache,side+curl+pair(at(star,95,-36,1.12))][k]
 if(v===1)art+=dim(pair(L(k<8?'M27 -86 L43 -83':'M64 -35 L71 -29',white,4)),.5)
 if(v===2)art+=k===15?chin:pair(button(k<8?63:98,k<8?-76:-51,4,gold))
 return flat(at(art,q?46:0,0,q?.83:1,1),[-202,-194,430,413])
}
const spectacles=['Round wire','Soft square','Cat eye','Aviator','Hexagon','Library','Half moon','Pilot visor','Heart specs','Star shades','Monocle','Swimming goggles','Cyclist','Big frames','Teardrop','Diamond lens','Sunburst','Festival','Flip up','Party shutters']
function glasses(item,q){
 const {cut:k,variation:v}=item
 const lens=v===0?'#bedaff24':v===1?'#241d41cc':'#ffd87573'
 const t=k===0?4:8
 const glasses=[
  E(77,-135,61,58,lens,t,main),R(16,-190,126,103,21,lens,t,main),P('M14 -158 Q107 -186 168 -204 Q137 -45 29 -101Z',lens,t,main),
  P('M16 -164 Q60 -206 146 -171 Q157 -99 99 -81 Q28 -77 16 -164Z',lens,t,main),
  P('M16 -136 L44 -186 H114 L146 -136 112 -83 H45Z',lens,t,main),R(13,-175,140,80,12,lens,t,main),
  P('M15 -134 H143 Q123 -29 37 -93Z',lens,t,main),R(-8,-179,160,87,22,lens,t,main),
  at(P('M0 17 C-38 -6 -10 -27 0 -11 C10 -27 38 -6 0 17Z',lens,2,main),82,-134,3.54),
  at(P('M0 -20 L6 -7 21 -6 10 4 13 19 0 12 -13 19 -10 4 -21 -6 -6 -7Z',lens,2,main),80,-136,3.12),
  E(76,-133,55,54,lens,t,main),E(74,-139,61,43,lens,14,main),
  P('M6 -172 H167 L131 -99 Q10 -75 6 -172Z',lens,t,main),R(11,-206,143,133,47,lens,12,main),
  P('M18 -144 Q86 -256 144 -137 Q83 -25 18 -144Z',lens,t,main),
  P('M13 -142 L84 -197 150 -136 81 -82Z',lens,t,main),
  E(79,-134,52,51,lens,t,main)+many(12,i=>at(L('M0 -59 V-72',gold,6),79,-134,1,1,i*30)),
  E(78,-137,58,55,lens,t,main)+at(flower,135,-172,1.34),
  R(14,-182,137,90,23,lens,t,main)+R(16,-221,132,48,21,accent,6),
  R(14,-185,132,101,21,lens,t,main)+many(5,i=>L('M20 '+(-170+i*17)+' h119',main,9))
 ]
 const one=glasses[k]+gloss(k===6?'M55 -120 l-11 6':'M53 -142 l20 -17')
 const rim=k===10?one+L('M129 -124 Q157 -82 121 -13',gold,4):pair(L('M139 -156 L176 -167',main,7)+one)+L('M-15 -143 Q0 -157 15 -143',main,6)
 return flat(at(rim,q?45:0,0,q?.86:1,1),[-210,-236,440,249])
}
const faces=['Round','Soft heart','Square','Pear','Bean','Long chin','Wide oval','Diamond','Dumpling','Peach','Acorn','Triangle','Pillow','Peanut','Apple','Hexagon','Soft cheeks','Tapered','Bell','Button']
const skinTones=['#f4c4a2','#db925b','#975536','#fce0bd','#b87042','#f2ac80','#80ded9','#ee92bd','#bf9ff4']
function face(item,q){
 const {cut:k,variation:v}=item
 const [r,h,d]=[
 [168,315,'C165 48 -165 48 -168 -131Z'],[170,320,'Q161 -39 0 15 Q-158 -36 -170 -131Z'],[167,300,'V-49 Q169 0 109 0 H-109 Q-167 0 -167 -49 V-131Z'],
 [148,318,'C270 30 30 0 0 0 C-30 0 -270 30 -148 -131Z'],[174,318,'C199 8 1 34 -103 -9 Q-183 -33 -174 -131Z'],[146,334,'C131 -35 59 31 0 36 C-59 31 -131 -35 -146 -131Z'],
 [192,290,'C180 43 -180 43 -192 -131Z'],[172,316,'L100 -28 0 16 -100 -28 -172 -131Z'],
 [159,302,'C227 -46 141 -8 90 -1 Q0 14 -90 -1 C-142 -8 -225 -45 -159 -131Z'],[174,320,'Q165 43 0 -2 Q-162 43 -174 -131Z'],
 [162,333,'Q146 -2 0 14 Q-146 -2 -162 -131Z'],[147,323,'L204 -55 Q212 -9 121 -2 H-121 Q-212 -9 -204 -55 L-147 -131Z'],
 [175,295,'C224 22 110 6 0 0 C-110 6 -224 22 -175 -131Z'],[150,326,'C120 -117 232 -36 123 -7 Q0 16 -123 -7 C-232 -36 -120 -117 -150 -131Z'],
 [185,324,'C177 -49 113 24 0 0 C-117 24 -177 -49 -185 -131Z'],[181,303,'L148 -50 69 0 H-69 L-148 -50 -181 -131Z'],
 [155,314,'C262 -67 143 0 94 -5 Q0 10 -94 -5 C-143 0 -262 -67 -155 -131Z'],[175,336,'Q122 10 0 9 Q-122 10 -175 -131Z'],
 [154,315,'Q160 -88 195 -61 Q184 -3 0 0 Q-183 -3 -195 -61 Q-160 -88 -154 -131Z'],[153,305,'Q150 34 0 0 Q-150 34 -153 -131Z']
 ][k]
 const head='M-'+r+' -131 C-'+(r+20)+' -'+Math.round(h*1.18)+' '+(r+20)+' -'+Math.round(h*1.18)+' '+r+' -131 '+d
 const ear=E(r,-125,26,40,skin,6)+L('M'+r+' -127 q17 -25 11 11','#a4534a',4)
 const blush=dim(E(97,-87,24,12,'#f05565',0),.32)
 const features=pair(blush+(v===1?many(4,i=>E(88+12*i,-84-i%2*7,3,3,'#b66041',0)):''))+E(0,-94,v===2?20:12,v===2?13:9,'#b6684c66',0)+E(0,-98,v===2?18:10,v===2?13:9,skin,0)+E(-4,-101,5,3,white,0)
 const fit=s=>at(s,0,0,q?.93:1,1)
 return {line:fit((q?G(ear,'scale(-1 1)'):pair(ear))+P(head,ink,14)),fill:fit(P(head,skin,0)+at(features,q?46:0,0,q?.78:1,1)),box:[-245,-367,490,425]}
}
const shoeNames=['Low sneaker','High top','Running shoe','Canvas slip-on','Deck shoe','Brogue','Patent loafer','Saddle shoe','Mary Jane','Garden clog','Boot','Rain boot','Western boot','Hiking boot','Street skate','Platform','Disco boot','Flower flat','Fruit shoe','Wing tips']
function footwear(item,side){
 const {cut:k,variation:v}=item
 const high=[1,10,11,12,13,16].includes(k),platform=k===15||k===16
 const toe=k===12||k===5?78:65
 const d='M-43 24 L-40 '+(high?-43:0)+(high?' Q-40 -48 39 -43':' C-39 -50 39 -50 39 -2')+' L44 -8 Q'+toe+' 0 '+toe+' 23 Q'+toe+' 39 41 39 H-29 Q-45 39 -43 24Z'
 const band=P('M-43 '+(platform?13:26)+' Q14 '+(platform?15:32)+' '+toe+' '+(platform?12:21)+' Q'+toe+' 39 41 39 H-29 Q-42 39 -43 26Z',accent,2)
 let art=fabric(d)+band
 if(high)art+=R(-44,-45,87,16,5,accent,2)
 if([0,1,2,13,14].includes(k))art+=many(3,i=>L('M'+(i*6+9)+' '+(-24+i*10)+' l22 -8',white,5))+at(k===1?star:lightning,-16,0,.67)
 if(k===3||k===6)art+=R(0,-20,41,19,4,accent,2)+button(21,-10)
 if(k===4||k===8||k===17)art+=at(k===17?flower:bow,23,-6,.87)
 if(k===5||k===19)art+=many(7,i=>E(5+i*7,8-i%3*4,2,2,white,0))
 if(k===7)art+=P('M-18 -31 L25 -26 39 18 -20 18Z',accent,2)
 if(k===9)art+=L('M-36 -4 L29 -26',accent,8)+many(6,i=>E(8+8*i,10-i%2*8,3,3,ink,0))
 if(k===10||k===11)art+=R(-42,-14,84,14,3,accent,2)+R(-18,-17,25,20,3,gold,2)
 if(k===12||k===16)art+=at(star,-2,-14,1.11)
 if(k===6)art+=L('M-32 14 Q-12 -12 34 3',gold,3)
 if(k===8)art+=P('M-14 -31 Q17 -19 15 22 H-4 L-30 -19Z',accent,2)+button(-2,3,6)
 if(k===11)art+=at(flower,11,-1,.92)
 if(k===14)art+=R(-42,18,101,12,6,white,2)+pair(button(23,26,8,ink))
 if(k===18)art+=at([melon,lemon,cherry][v],9,-6,1.2)
 const piece=shape(d,main,art,[-90,-65,180,115])
 for(const key of ['line','fill'])piece[key]=G(piece[key],'scale('+side+' 1)')
 return piece
}
const gloveNames=['Riding','Striped knit','Biker','Lace cuff','Opera','Sports','Studded','Bangle','Space','Fruit punch','Bow cuff','Magic','Bear paw','Disco','Star','Gauntlet','Gardener','Satin','Puffy cuff','Showtime']
function glove(item,side,variant){
 const {cut:k,variation:v}=item
 const point=variant==='hand_point',open=variant==='hand_open',grip=variant==='hand_grip'
 const palm='M-33 -12 Q0 -47 33 -12 Q46 14 24 49 Q0 67 -30 44 Q-47 28 -33 -12Z'
 const fingers=many(4,i=>R(-36+i*17,24,18,point&&i===3?68:open?[35,43,48,41][i]:grip?24:29,9,main,2.3))
 const thumb=at(E(0,0,14,23,main,2.4),grip?18:33,26,1,1,grip?52:-30)
 const cuff=R(-34,-22,68,28,9,accent,2)+L('M-31 -12 H31',white,2.5)
 let art=fabric(palm)+fingers+thumb+cuff
 if([0,1,2,5,6,8,15].includes(k))art+=many(4,i=>k===6?button(-23+i*14,18,5):R(-27+i*15,9,11,k===1?22:13,4,accent,1))
 if([3,12,18].includes(k))art+=many(5,i=>E(-29+i*14,-8,10,10,k===3?white:accent,1.8))
 if(k===4||k===7||k===17)art+=many(3,i=>L('M-32 '+(-19+9*i)+' h64',k===7?gold:white,4))
 if(k===12)art+=E(-5,19,18,13,accent,2)+many(4,i=>E(-27+16*i,39,5,7,accent,0))
 if([9,10,11,13,14,16,19].includes(k))art+=at(k===10?bow:k===9?[cherry,lemon,melon][v]:k===16?flower:k===13?heart:star,-3,19,.82)
 if(k===5)art+=L('M-27 -8 H28',ink,6)
 if(k===15)art+=R(-30,-32,60,13,3,gold,2)+button(-3,22,9)
 if(k===17)art+=at(bow,0,-8,.68)
 if(k===19)art+=pair(at(flare,16,28,.52))
 const piece=shape(palm,main,art,[-63,-41,126,144])
 for(const key of ['line','fill'])piece[key]=G(piece[key],'scale('+(-side)+' 1)')
 return piece
}
const eyeNames=['Bright','Button','Half moon','Long lash','Sleepy','Sparkle','Beady','Oval','Cat eye','Flirty','Anime shine','Round','Winged','Droop','Big iris','Twinkle','Soft lash','Doll','Curious','Wide gaze']
function eyes(item,q,variant){
 const {cut:k,variation:v}=item
 const rx=[25,17,33,28,27,31,13,19,27,24,35,33,31,25,33,27,23,29,30,32][k],ry=[32,20,20,31,16,31,15,35,22,29,39,34,29,22,37,37,26,37,31,27][k]
 const lash=[3,8,9,10,12,16,17].includes(k)
 function one(side){
  const shocked=variant==='eye_shocked',angry=variant==='eye_angry',happy=variant==='eye_happy',closed=variant==='eye_closed',half=variant==='eye_half'
  const h=shocked?ry+8:ry
  let art=E(0,0,rx,h,white,4)+E(-1,0,rx*.79,h*.96,main,2)+E(0,1,rx*.54,h*.72,ink,0)+E(-rx*.32,-h*.4,rx*.26,h*.22,white,0)
  if([5,10,15,17].includes(k))art+=at(flare,rx*.23,h*.25,.75)
  if(v===1)art+=E(8,7,4,4,'#ffaeb3',0)
  if(angry||half)art=P('M-'+rx+' 0 A'+rx+' '+h+' 0 0 0 '+rx+' 0Z',main,4)+L('M-'+(rx+3)+' 0 H'+(rx+3),ink,6)+E(-3,6,5,4,white,0)
  if(happy||closed)art=L('M-'+rx+' 4 Q0 '+(happy?-39:27)+' '+rx+' 4',ink,7)
  if(lash)art+=L('M'+(rx-6)+' '+(happy||closed||half||angry?5:-ry*.46)+' l14 -9',ink,4)
  return at(art,side*(k===6?56:68+v*5),-132,side*(q&&side>0?.83:1),1,side*(angry?-24:k===13?13:k===8||k===12?-12:0))
 }
 return flat(at(one(-1)+one(1),q?44:0,0,q?.92:1,1),[-144,-201,320,136])
}
const brows=['Fine arch','Bold arch','Power','Swept','Sharp','Bushy','Flat','Flick','Twin slit','Rounded','Plume','Slim','Wing','Quirk','Dot','Heavy','Soft','Flare','High arch','Taper']
function eyebrow(item,q,variant){
 const {cut:k,variation:v}=item
 const a=[20,28,11,21,16,22,0,20,13,17,33,7,10,26,0,10,16,17,41,12][k],w=[6,13,20,10,13,19,11,9,16,14,10,6,14,8,8,24,8,15,8,9][k]
 const one=side=>{
  const width=32+v*6
  let b=k===14?E(0,0,17,10,main,3):P('M-'+width+' 4 Q0 -'+(a+w)+' '+width+' '+(k===3||k===12?-12:2)+' Q0 -'+a+' -'+width+' '+(4+w)+'Z',main,3)
  if(k===5||k===10||k===17)b+=many(3,i=>L('M'+(12*i)+' -5 l16 -14',ink,5))
  if(k===8)b+=L('M12 -14 l-4 11 M22 -11 l-4 11',white,3)
  const angle=variant==='brow_angry'?-24:variant==='brow_sad'?24:k===13?side*12:0
  return at(b,side*69,k===13?-189+side*8:-184,side,1,side*angle)
 }
 return flat(at(one(-1)+one(1),q?42:0,0,q?.89:1,1),[-138,-245,314,126])
}
const lipNames=['Soft smile','Rosy','Toothy','Dimple','Cherry lip','Pout','Crooked','Fang','Gloss','Small grin','Heart lip','Wide grin','Peach','Gap tooth','Cheeky','Ruby','Upturn','Cupid bow','Sassy','Laugh']
function lips(item,q,variant){
 const {cut:k,variation:v}=item
 const shape=variant.slice(6),lip=[1,4,5,8,10,12,15,17].includes(k)
 let [w,h]=({rest:[24,0],smile:[41,15],a:[32,23],ei:[39,12],o:[21,24],u:[14,16],fv:[28,12],shout:[43,32],frown:[25,0],mbp:[25,0],cdgk:[28,10],l:[28,17],wq:[18,12],soft:[22,11]})[shape]
 const width=[.96,1,1.09,.99,.88,.78,1.08,.97,.95,.72,.85,1.16,.91,1,1.03,.86,1.11,.94,1.06,1.07][k]
 const height=[.88,1.1,.9,1.11,1.06,1.25,.95,1,1.07,.77,.84,.8,.96,1.06,.94,1.15,1.2,1.09,.91,1.38][k]
 w*=width;h*=height
 const mouth='M-'+w+' -'+h*.7+' Q0 -'+h*.38+' '+w+' -'+h*.7+' C'+w+' '+h*1.65+' -'+w+' '+h*1.65+' -'+w+' -'+h*.7+'Z'
 const d='M-'+w+' 0 Q0 '+(shape==='frown'?-17:shape==='mbp'?2:8+k%4*3)+' '+w+' '+(k===6?-7:0)
 const teeth=shape==='fv'||shape==='ei'||shape==='cdgk'||shape==='smile'||shape==='shout'
 let art=h?P(mouth,'#601930',lip?8:4,lip?main:ink)+E(0,h*.51,w*.49,h*.35,'#fb7084',0):L(d,ink,lip?8:5)
 if(teeth)art+=P('M-'+w*.87+' -'+h*.51+' Q0 -'+h*.23+' '+w*.87+' -'+h*.51+' L'+w*.75+' 0 Q0 5 -'+w*.75+' 0Z',white,0)
 if(k===7&&teeth)art+=pair(P('M12 -4 l5 12 5 -12Z',white,0))
 if(k===13&&teeth)art+=L('M0 -4 V2',ink,3)
 if(k===2&&shape==='rest')art+=R(-9,5,18,10,2,white,2)
 if(lip&&!h)art+=L(d,main,5)
 if(h&&[4,8,12,15,17].includes(k))art+=gloss('M-8 '+(h+1)+' h10')
 if(k===5)art+=L('M-9 '+(h+7)+' h18',main,3)
 if(k===10)art+=at(heart,0,-h*.8,.36)
 if(k===16)art+=pair(L('M'+(w-3)+' -6 q6 -1 6 -7',ink,3))
 if(k===19&&teeth)art+=L('M-12 1 Q0 4 12 1',white,3)
 if(k===3||k===14)art+=pair(L('M'+(w+6)+' -7 q6 6 0 12','#be624c',3))
 if(shape==='l')art+=E(0,2,13,10,'#ff9886',1.7)
 return flat(at(art,q?54:0,-51,(q?.91:1)*(.8+.1*v+(k===11?.18:0)),.85+.08*v,k===18?-9:0),[-86,-114,227,147])
}
const backs=['Short cape','Royal cape','Hero cape','Fairy wings','Moth wings','Dragon wings','Angel wings','Peacock fan','Butterfly','Ladybug','School bag','Day pack','Camping pack','Jet pack','Dinosaur tail','Cat tail','Fox tails','Flower halo','Sun rays','Rainbow']
function backArt(item,q){
 const {cut:k,variation:v}=item
 const feather=P('M0 0 Q-32 -128 62 -177 Q136 -59 0 0Z',main,6)+L('M0 -19 L56 -147',accent,7)
 const fan=many(9,i=>at(feather,0,0,1.25,1.4,-125+26*i))
 const wing=P('M33 14 C108 -142 229 -133 308 -237 Q306 -69 239 -27 Q245 41 133 42 Q111 95 34 87Z',main,6)
 let a=''
 if(k<3){
  const y=[154,355,298][k],w=[212,265,223][k]
  const d='M-95 -83 Q-141 -12 -'+w+' '+y+' Q-50 '+(y-45)+' 0 '+y+' Q50 '+(y-45)+' '+w+' '+y+' L95 -83Z'
  a=P(d,main,6)+fabric(d)+pair(L('M79 -43 Q124 178 '+(w-33)+' '+(y-34),accent,13))+at(star,0,y*.7,2.5)
 }else if(k<7){
  a=pair(wing+(k===3?at(flower,221,-88,2.2):k===4?E(200,-66,48,38,accent,6):
   k===5?L('M43 0 L234 -29 M87 -29 L299 -209 M91 -18 L134 39',ink,5):
   many(4,i=>at(feather,104,12+i*12,.44,.83,27+i*11))))
 }else if(k===7)a=fan+many(9,i=>at(E(0,0,19,25,accent,5),208*Math.cos(i*.38-3.08),222*Math.sin(i*.38-3.08)))
 else if(k===8)a=pair(E(185,-58,114,118,main,6)+E(178,79,86,96,main,6)+at(heart,223,-60,2.7)+at(flower,206,73,2.5))
 else if(k===9)a=pair(E(112,54,91,152,main,6)+many(4,i=>E(130+i%2*39,-34+i*52,19,22,ink,0)))
 else if(k<14){
  const h=k===12?268:198,x=q?-68:0
  a=at(R(-154,-82,308,h,57,main,6)+pair(R(125,-34,60,h-75,20,accent,5))+R(-118,-5,236,85,33,accent,5)+at(star,0,37,1.74),x,0)
  if(k===12)a+=R(-186,-134,372,83,42,accent,6)
  if(k===13)a+=pair(P('M126 101 Q87 188 157 267 Q215 197 182 101Z','#ff764a',6)+E(155,164,19,46,gold,0))
 }else if(k===14)a=P('M-42 127 Q-249 222 -306 -34 L-228 10 -226 -32 -170 50 -153 7 -111 65 -60 31Z',main,6)
 else if(k===15)a=L('M-81 95 Q-238 154 -265 30 Q-286 -127 -219 -98',ink,45)+L('M-81 95 Q-238 154 -265 30 Q-286 -127 -219 -98',main,33)
 else if(k===16)a=pair(P('M0 123 Q-116 251 -274 -76 Q-134 -88 0 123Z',main,6)+P('M-274 -76 L-207 26 -204 -11 -166 -13 -208 -64Z',white,2))
 else if(k===17)a=many(15,i=>at(flower,215*Math.cos(i*.419),204*Math.sin(i*.419),2.34))
 else if(k===18)a=many(12,i=>at(P('M-21 -129 L0 -289 21 -129Z',i%2?gold:accent,6),0,0,1,1,30*i))
 else a=many(6,i=>E(0,40,258-18*i,231-18*i,['#ff6174','#ffa543','#ffda53','#64d490','#6898ff','#af76da'][i],0))
 if(v>0)a+=pair(at(v===1?flare:star,k<3?151:175,k<3?117:44,1.13))
 return flat(a,[-365,-333,730,716])
}
const props=['Lollipop','Bouquet','Ice cream','Popsicle','Coffee','Bubble tea','Fruit soda','Party balloon','Microphone','Tambourine','Hand fan','Flag','Umbrella','Gift box','Donut','Hand mirror','Magic wand','Toy pinwheel','Sunflower','Tiny planet']
function propArt(item){
 const {cut:k,variation:v}=item
 const handle=L('M0 37 V-123',ink,19)+L('M0 37 V-123',accent,10)
 let a=handle
 switch(k){
 case 0:a+=E(0,-125,66,66,main,5)+L('M0 -123 C42 -135 1 -179 -23 -146 C-59 -100 -1 -59 39 -95 Q74 -139 19 -174',white,9);break
 case 1:a+=P('M-96 -139 L0 4 96 -139Z',main,5)+many(6,i=>at(flower,-71+i*29,-159+i%2*40,2.12))+at(bow,0,-33);break
 case 2:a+=P('M-49 -108 H49 L0 8Z','#fab35e',5)+E(0,-118,57,52,main,6)+E(1,-165,44,37,accent,5)+at(cherry,0,-202);break
 case 3:a+=R(-47,-183,94,144,34,main,6)+pair(L('M19 -153 V-63',accent,10));break
 case 4:a=R(-42,-90,88,112,12,main,5)+R(-51,-104,106,21,8,accent,5)+at(heart,1,-40,1.54);break
 case 5:case 6:a=L('M14 -64 L38 -169',ink,17)+L('M14 -64 L38 -169',accent,9)+P('M-52 -98 H52 L38 27 H-38Z',main,5)+R(-58,-115,116,21,9,accent,5)+many(9,i=>E(-31+i%5*15,-6+i%3*10,6,6,ink,0))+at(k===5?heart:lemon,0,-60,1.4);break
 case 7:a=L('M0 30 Q54 -26 0 -131',ink,4)+E(0,-213,78,104,main,6)+gloss('M-54 -219 Q-53 -256 -22 -279')+at(bow,0,-110);break
 case 8:a=R(-21,-143,42,174,12,main,5)+E(0,-161,51,54,'#494456',6)+many(5,i=>L('M-35 '+(-185+i*12)+' h70',white,3))+R(-27,-116,54,22,7,accent,5)+button(0,-61,7);break
 case 9:a=E(0,-71,85,85,main,5)+E(0,-71,61,61,white,5)+many(8,i=>button(73*Math.cos(.785*i),-71+73*Math.sin(.785*i),14));break
 case 10:a=many(9,i=>at(P('M0 0 L-18 -157 L18 -157Z',i%2?accent:main,3),0,0,1,1,-64+i*16))+button(0,0,10);break
 case 11:a+=P('M0 -181 Q76 -205 139 -166 L139 -66 Q91 -108 0 -76Z',main,5)+at(star,57,-137,1.5);break
 case 12:a+=P('M-165 -120 Q0 -325 165 -120 Q94 -157 61 -103 Q0 -150 -61 -103 Q-119 -148 -165 -120Z',main,6)+pair(L('M0 -219 Q44 -204 61 -103',accent,5));break
 case 13:a=R(-73,-95,146,117,6,main,5)+R(-81,-112,162,31,7,accent,5)+R(-14,-112,28,134,2,accent,4)+at(bow,0,-116,1.94);break
 case 14:a=E(0,-57,72,72,'#cf8441',6)+E(0,-59,62,60,main,2)+E(0,-58,21,21,'#ffdea2',4)+many(12,i=>at(R(-3,-8,6,16,3,i%2?white:accent,0),43*Math.cos(.524*i),-57+43*Math.sin(.524*i),1,1,i*41));break
 case 15:a+=E(0,-139,72,85,main,5)+E(0,-139,58,71,'#addbea',5)+gloss('M-31 -139 L0 -183 M-21 -125 L9 -169');break
 case 16:a+=at(star,0,-158,3.28)+pair(at(flare,69,-189));break
 case 17:a+=many(5,i=>at(P('M0 0 Q-78 -64 0 -92 L34 -54Z',i%2?main:accent,4),0,-122,1,1,i*72))+button(0,-122,14);break
 case 18:a+=at(leaf,0,-48,2.7)+at(flower,0,-143,4.2);break
 case 19:a+=E(0,-152,61,61,main,6)+at(E(0,0,113,26,'none',14,accent),0,-148,1,1,-19);break
 }
 a+=[at(flare,22,-77,.86),at(bow,0,-29,.85),at(flower,12,-49,1.11)][v]
 return flat(a,[-188,-338,376,399])
}
// Build only requested pieces. Reference rigs supply socket metrics and switch IDs,
// while generated artwork is painted at the receiving rig's elbow radius and skin tone.
function piece(item,q,side=1,name='',variant='',edge=30,height){
 switch(item.slot){
  case 'torso':return top(item,q)
  case 'arm':return sleeve(item,!name.includes('fore'),edge)
  case 'hip':return waist(item,q)
  case 'leg':return trousers(item,!name.includes('lower'),side,height||(name.includes('lower')?60:66))
  case 'foot':return footwear(item,q?1:side)
  case 'hand':return glove(item,side,variant||'hand_open')
  case 'hair_front':case 'hair_back':return hair(item,q,item.slot==='hair_back')
  case 'headgear':return hat(item,q)
  case 'beard':return beard(item,q)
  case 'eyewear':return glasses(item,q)
  case 'head_base':return face(item,q)
  case 'eye':return eyes(item,q,variant||'eye_open')
  case 'brow':return eyebrow(item,q,variant||'brow_neutral')
  case 'mouth':return lips(item,q,variant||'mouth_smile')
  case 'back_acc':return backArt(item,q)
  case 'prop':return propArt(item)
 }
}
const bodySlots=['torso','arm','hip','leg','hand','foot']
const defaultTone='#f6bf95'
const styleFor=(k,v,type)=>{
 let pool=[0,1,10,11,12,2,13,3,9]
 if(type==='swim'||type==='tops'&&k>=28||type==='pants'&&k>=15||v===2&&type!=='pants'&&type!=='tops')pool=[4,5,6,7,8,14,15,16,17]
 if(type==='tops'&&k>=16&&k<28||type==='pants'&&k>=10&&k<15)pool=[12,2,11,9,14,0,10]
 if(type==='shorts')pool=[0,10,9,11,12,3,6,5,13,17]
 if(type==='pants'&&k<15)pool=[0,11,9,10,2,12,1]
 if(type==='shoe'&&k<15)pool=[11,9,12,2,0,10,1]
 if(type==='tops'&&k<16)pool=[0,12,11,10,13,3,2,1,9]
 if(type==='street')pool=[12,10,0,11,13,9,2,3,1]
 if(type==='tailoring')pool=[12,2,11,0,10,14,1,9]
 const step=type==='shorts'?3:type==='tailoring'?3:4
 const i=pool[(k+v*step)%pool.length]
 return styles[i]
}
function label(item){
 const {type,cut:k,variation:v}=item
 if(type==='face')return ['Classic','Freckled','Button nose'][v]
 if(type==='eye')return ['Hazel','Amber','Blue'][v]
 if(type==='mouth')return ['Natural','Coral','Berry'][v]
 if(type==='glasses')return ['Clear','Smoked','Tinted'][v]
 return item.style[0]
}
export function wardrobe(rigs,kit){
 const catalog=new Map(),all=[]
 function register(type,names,num,slots,section){
  names.forEach((cutName,cut)=>{
   for(let variation=0;variation<(typeof num==='function'?num(cut):num);variation++){
    const id=type+'_'+cut+'_'+variation
    const group=typeof section==='function'?section(cut):section
    const pair=Object.fromEntries(slots.map(s=>[s,'studio_w_'+s+'_'+id]))
    for(const slot of slots){
     const style=(['hair','beard','brow'].includes(type)?hairShades(cut,variation):
      type==='eye'?[['Hazel','#6b442f',gold,0],['Amber','#a56128',gold,0],['Blue','#3b76ac',white,0]][variation]:
      type==='mouth'?[['Natural','#ab4b55',white,0],['Coral','#eb5261',white,0],['Berry','#ad2158',white,0]][variation]:
      styleFor(cut,variation,type))
     const name=slot==='arm'&&type==='tops'?sleeveNames[cut]+' sleeve':slot==='hip'?cutName+' waist':cutName
     const item={slot,type,cut,variation,style,pair,section:group,slug:pair[slot]}
     // Bare arms are a single reusable part in the picker, even for linked beach sets.
     if(slot==='arm'&&(type==='swim'&&cut<8||type==='tops'&&cut===9&&variation>0))item.linkOnly=true
     item.name=name+' · '+label(item)
     item.tags=[type,group,cutName,bodySlots.includes(slot)?fabrics[style[3]]:'',['tops','street','tailoring'].includes(type)?'shirt':'',type==='swim'?'swimsuit beach pool':''].join(' ')
     catalog.set(item.slug,item);if(!item.linkOnly)all.push(item)
    }
   }
  })
 }
 register('tops',tops,k=>k<16?3:k<28?2:3,['torso','arm'],k=>k<16?'Casual':k<28?'Formal':'Showtime')
 register('street',street,3,['torso','arm'],'Casual')
 register('tailoring',tailoring,3,['torso','arm'],'Formal')
 register('swim',swim,5,['torso','arm','leg','hip'],'Swimwear')
 register('pants',pants,4,['leg','hip'],k=>k>=15?'Showtime':k>=10?'Formal':'Pants')
 register('shorts',shorts,5,['leg','hip'],'Shorts')
 register('hair',cuts,3,['hair_front','hair_back'],k=>k>=20?'Showtime':[3,7,12,13,14,15,16,17,18,19].includes(k)?'Long & tied':'Short')
 register('hat',hats,3,['headgear'],k=>k<8?'Everyday':k<17?'Dress up':'Showtime')
 register('beard',whiskers,3,['beard'],k=>k<8?'Moustaches':'Beards')
 register('glasses',spectacles,3,['eyewear'],k=>k<=6||k===10?'Everyday':'Showtime')
 register('face',faces,3,['head_base'],'Faces')
 register('eye',eyeNames,3,['eye'],'Expressions')
 register('brow',brows,3,['brow'],'Expressions')
 register('mouth',lipNames,3,['mouth'],'Expressions')
 register('shoe',shoeNames,3,['foot'],k=>k<5||k>=9&&k<15?'Everyday':k<9?'Formal':'Showtime')
 register('glove',gloveNames,3,['hand'],'Gloves')
 register('back',backs,3,['back_acc'],k=>k<3?'Capes':k<10?'Wings':'Accessories')
 register('prop',props,3,['prop'],k=>k<7?'Treats':'Party')
 const base=rigs.get('mla_02_don_tuan'),faceRig=rigs.get('02_my_nuong')
 const thumb=item=>{
  if(item.thumb)return item.thumb
  let art=piece(item,false,1)
  if(['leg','arm'].includes(item.slot)){
   const b=piece(item,false,1,item.slot==='leg'?'lower':'fore')
   const length=item.slot==='leg'?66:72
   art=flat(art.line+at(b.line,0,length)+art.fill+at(b.fill,0,length),[-76,-52,152,225])
  }
  return item.thumb=makeSprite(item,art,defaultTone,true)
 }
 const skinOf=(id)=>catalog.has(id)?defaultTone:rigs.get(id)?.palette?.[0]||defaultTone
 const source=(item,view,tone,target)=>{
  const k=item.slot,q=view==='three_quarter'
  const template=k==='prop'||k==='back_acc'?rigs.get('07_cam'):bodySlots.includes(k)?base:faceRig
  const ref=template.views[view]
  const bones={...ref.bones},switches={...ref.switches}
  const names=['leg','arm','hand','foot'].includes(k)?Object.keys(bones).filter(n=>n.startsWith(k+'_')):[k==='eyewear'||k==='beard'?'headgear':k==='prop'?'prop_fish':k]
  for(const n of names){
   const side=n.endsWith('_l')?-1:1
   function build(variant){
    const length=k==='leg'?target[n].length/1.4*ref.bones[n].socket_radius/target[n].socket_radius:undefined
    const art=piece(item,q,side,n,variant,target.arm_fore_l.socket_radius/1.4,length)
    const s=makeSprite(item,art,tone)
    if(bodySlots.includes(k)){
     s.bbox=s.bbox.map(x=>x*1.4);s.pivot_local=s.pivot_local.map(x=>x*1.4)
    }
    return s
   }
   if(switches[n]){
    const sw=switches[n]={...switches[n],variants:{...switches[n].variants}}
    for(const key in sw.variants)sw.variants[key]=build(key)
    if(bones[n])bones[n]={...bones[n],sprite:sw.variants[sw.default]}
   }else bones[n]={...bones[n],sprite:build()}
   if(k==='prop')bones[n].id='prop_studio'
  }
  return {...ref,bones,switches}
 }
 return {all,catalog,source,skinOf,thumb,skinTones}
}
