// Editable demonstrations, drawn with the same shapes as Art Studio.
const ink='#211734',light='#fff9e3'
function piece(kind,x,y,w,h,fill,end=fill,line=0,angle=0,gradient='Vertical',stroke=ink){
 return {kind,x,y,w,h,fill,end,stroke,line,angle,gradient:fill===end?'Flat':gradient,opacity:100}
}
const oval=(...a)=>piece('Ellipse',...a),star=(...a)=>piece('Star',...a),box=(...a)=>piece('Box',...a)
const eyes=(x,green)=>[
 oval(x,8,62,86,light,'#e8e0fa',5),
 oval(x+9,19,45,68,green?'#0b2d5a':'#40135e',green?'#30e9bc':'#f96699',3),
 oval(x+15,21,33,49,ink),oval(x+12,19,16,21,'#ffffff','#ffffff',0,28),
 oval(x+35,45,7,8,'#fffcee'),star(x+24,58,20,21,'#fffece','#e1fffe',0,-12)
]
const shut=x=>({...piece('Pen',x,42,62,20,ink,ink,9),points:[[0,0],[.16,.55],[.35,.9],[.53,1],[.72,.8],[.9,.4],[1,0]]})
export const starters=[
 {name:'Lagoon · open',slot:'eye',variant:'eye_open',shapes:[...eyes(24,true),...eyes(174,true)]},
 {name:'Lagoon · blink',slot:'eye',variant:'eye_closed',shapes:[shut(24),shut(174)]},
 {name:'Berry · happy',slot:'eye',variant:'eye_happy',shapes:[...eyes(24,false),...eyes(174,false)]},
 {name:'Star wand',slot:'prop',pivot:[.5,.81],shapes:[
  box(95,72,20,189,'#e598ff','#6a3dcd',5,0,'Horizontal'),
  ...[135,156,177,198].map(y=>box(94,y,22,8,'#fff897','#ff9b24',3,-17)),
  oval(90,245,30,29,'#fffd77','#fc7823',4),
  star(10,4,190,151,'#fff781','#e77423',6),star(32,26,146,106,'#fffdb7','#ffc126',2,0,'Vertical','#fffde6'),
  oval(84,56,42,46,'#fff2fc','#cf167d',4,0,'Radial'),oval(91,62,12,14,'#ffffff')
 ]},
 {name:'Sunset ridge',slot:'background',shapes:[
  box(-16,-16,1312,753,'#5440a7','#ff927e'),oval(728,90,300,300,'#ffdf85','#ffad68'),
  oval(754,116,248,248,'#fffaac','#ffdb65'),...[[82,98,206],[204,77,113],[921,303,288],[592,237,210]].map(([x,y,w])=>box(x,y,w,19,'#ffcebc')),
  ...[[-220,330,810], [280,401,720],[850,340,760]].map(([x,y,w])=>oval(x,y,w,520,'#b35a98','#603181')),
  oval(-480,490,2310,670,'#794584','#241b47'),oval(38,563,1220,235,'#a55288','#2b1d50')
 ]},
 {name:'Midnight ferns',slot:'plane',shapes:[0,1].flatMap(i=>Array.from({length:12},(_,j)=>oval((i?1120:-78)+Math.cos(j*3)*121,455+j*17,83,320,j%2?'#216378':'#144259','#161438',4,(i?-1:1)*(15+j*4))))}
]
