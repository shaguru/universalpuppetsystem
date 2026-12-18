// Held accessories drawn relative to the grip, with the handle beneath the fingers.
// Compensate the resting wrist in the A stance. Each follows its own hand socket.
module.exports=({P,L,E,G,at,pair,glow,shine,gem,ink,white,mla:{many,spin}})=>c=>{
 const n=c.design,vt=!!c.atlas
 const rect=(x,y,w,h,r,color)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="url(#'+color+')" stroke="'+ink+'" stroke-width="3"/>'
 const stick=(d,col,w=10)=>L(d,ink,w+6)+L(d,col,w)
 const shaft=(col='#925039',h=-86)=>stick('M0 36 V'+h,col,14)
 const rabbit=pair(spin(E(15,-103,13,40,'ivory',4,ink)+E(15,-104,6,26,'pearl'),15,12,-78))+E(0,-20,36,42,'ivory',4,ink)+E(0,-66,46,38,'linen',4,ink)+pair(gem(18,-68,7,'jet')+E(26,-51,9,5,'rose')+E(21,7,15,13,'linen',4,ink))+gem(0,-58,5,'rose')+L('M-9 -53 Q0 -43 9 -53',ink,3)
 const drink=(iced=false)=>stick('M-7 -51 L-21 -109','#f25374',9)+P('M-34 -67 H34 L27 27 Q0 35 -27 27Z',iced?'coffee':'wheat')+rect(-39,-75,78,14,6,'linen')+glow('M-23 -49 L-19 -21')+(iced?rect(-30,-42,60,35,3,'mint'):many(6,i=>gem(-16+i%3*16,17-Math.floor(i/3)*16,6,'jet')))
 const jar=col=>P('M-17 -76 V-62 C-72 -42 -49 22 -23 27 Q0 33 23 27 C49 22 72 -42 17 -62 V-76Z',col)+rect(-25,-84,50,17,6,'honey')+glow('M-31 -33 Q-27 -47 -19 -48',6)+P('M0 -49 L26 -25 L0 -2 L-26 -25Z','red',2)+gem(0,-25,10)
 const scroll=(col)=>rect(-44,-79,88,103,4,col)+pair(stick('M45 -91 V38','#b56d39',12))+many(4,i=>L('M-29 '+(-59+i*17)+' h'+(i%2?44:57),'#8f5b2d',5))+rect(9,-5,21,19,3,'red')
 const laptop=rect(-28,-77,56,103,9,'jet')+rect(-24,-67,48,76,5,'ice')+P('M-19 -13 L-6 -37 L-12 -45 L19 -52','none',6,'#317bbb')+gem(14,-52,7,'red')+gem(0,17,5,'silver')
 let s='',x=-39,y=4,rot=-32
 if(vt)s=({
 2:P('M-51 -47 H51 Q46 17 0 17 Q-46 17 -51 -47Z','ivory')+E(0,-46,51,15,'mango',4,ink)+many(3,i=>stick('M'+(i*22-23)+' -45 l'+(i*9-9)+' -55','#be4535',4))+L('M-13 -108 C13 -127 -34 -138 -5 -157','#fff5d4',7)+gem(0,-16,13),
 3:jar('ivory'),
 4:P('M0 14 L-80 -79 Q-25 -143 80 -97Z','ivory',9,'#c02c3c')+many(6,i=>spin(L('M0 14 V-101','#cf6061',3),i*14-35,0,14))+gem(0,14,7,'honey'),
 10:shaft('#88532f')+P('M-13 -87 Q-28 -124 15 -154 Q6 -132 13 -88Z','jet')+rect(-13,-91,26,21,3,'gold'),
 13:scroll('mango'),15:scroll('ivory'),
 30:gem(0,-18,52)+E(0,-18,39,39,'amber',4,'#fff292')+rect(-15,-33,30,30,1,'gold'),
 38:jar('coffee'),
 39:rect(-45,-68,90,90,10,'fern')+pair(L('M15 -67 V19','#ffefc9',6))+L('M-43 -41 H43 M-43 -9 H43','#ffefc9',6),
 40:stick('M0 113 V-146','#b79336',15)+many(5,i=>rect(-12,-123+i*50,24,9,3,'wheat'))+P('M-6 -123 Q-57 -114 -54 -154 Q-18 -146 -6 -123Z','lime')+P('M0 -120 Q6 -169 36 -166 Q35 -139 0 -120Z','fern'),
 41:shaft('#e09130',-149)+P('M0 -137 L-46 -30 Q0 -13 46 -30Z','red')+pair(L('M0 -127 L21 -29','#f38677',4))+rect(-16,-71,32,14,2,'gold'),
 42:rabbit
 })[n]
 else switch(n){
 case 3:s=pair(L('M0 21 L22 -97',ink,14)+L('M0 21 L22 -97','#c1c5cc',8)+E(22,-96,11,24,'silver',3,ink));break
 case 5:s=stick('M-28 6 Q-26 -16 -3 -12 L16 -6 Q21 -5 17 16 L-2 133','#8d5533',13)+rect(-12,128,22,14,3,'jet');x=-16;break
 case 12:case 49:s=shaft('#393549',-52)+rect(-33,-76,84,47,9,'slate')+rect(-30,-67,44,28,5,'ice')+rect(39,-69,15,33,3,'red')+glow('M-19 -45 l14 -13');break
 case 13:case 26:s=drink(n===26);break
 case 14:s=many(3,i=>at(rect(-52,-34,104,37,9,'wheat')+L('M-51 -7 Q3 0 51 -7','#a56c41',4),0,21-i*35))+E(0,-82,52,12,'khaki',3,ink)+pair(E(16,-89,20,13,'ivory',3,ink)+L('M10 -99 l6 9 M21 -98 l-1 8','#e6ab72',3));break
 case 15:case 25:s=laptop;break
 case 18:s=many(4,i=>spin(at(rect(-49,-8,98,26,4,['garnet','petrol','orange','fern'][i])+rect(-39,-4,88,18,2,'cream')+L('M-34 4 H41','#c99b62',2),0,6-i*26),i%2?-6:4,0,0));break
 case 20:s=shaft('#95332a',-36)+gem(0,-63,27,'red')+rect(-47,13,94,31,6,'coffee')+rect(-45,43,90,9,3,'scarlet');break
 case 22:s=rect(-32,-65,64,97,12,'steel')+rect(-37,-73,74,26,5,'jet')+rect(-11,-90,38,18,4,'lime')+P('M-26 -18 L17 -40 L2 -16 H21 L-18 12 L-5 -18Z','lime',2);break
 case 23:s=rect(-23,-7,46,43,6,'coffee')+rect(-64,17,128,91,8,'walnut')+P('M-62 20 H62 V46 L0 64 L-62 46Z','coffee',3)+rect(-11,49,22,20,6,'mango');x=0;break
 case 24:s=rect(-7,-121,16,154,5,'jet')+many(12,i=>L('M-6 '+(-117+i*7)+' h-29',ink,4));break
 case 27:s=rect(-24,-120,48,234,24,'jade')+P('M-21 37 L12 -50 L0 -19 L23 -21 L-18 55Z','gold',3)+pair(many(2,i=>rect(17,-81+i*144,18,26,6,'jet')))+many(2,i=>rect(-20,-75+i*144,40,13,3,'steel'));break
 case 29:s=rect(-29,-51,58,83,9,'steel')+rect(-35,-67,70,21,5,'jet')+rect(-30,-34,60,37,4,'slate');break
 case 30:s=P('M-59 -57 L-20 -73 L20 -57 L60 -73 V12 L20 27 L-20 12 L-59 27Z','mint')+L('M-47 -36 L6 -11 L35 -43 L56 -46','#3582c7',8)+L('M-20 -71 V10 M20 -54 V23','#2a503f',2)+gem(-17,-20,9,'red');break
 case 33:s=shaft('#554046',-44)+P('M32 -79 H8 L-65 -114 V-9 L8 -41 H32Z','linen')+E(-65,-62,23,54,'scarlet',4,ink)+E(-65,-62,14,40,'jet')+rect(10,-84,24,45,8,'red');break
 case 35:s=shaft('#372840',-62)+gem(0,-82,34,'slate')+rect(-35,-83,70,11,5,'steel')+rect(-14,-48,28,13,4,'gold')+gem(0,-20,5,'rose');rot=-47;x=-14;break
 case 42:s=rabbit;break
 case 43:s=rect(-13,-132,26,171,11,'lime')+glow('M-3 -118 V-31',7)+rect(-15,-10,30,48,8,'jet');break
 case 45:s=rect(11,-94,45,56,9,'ice')+P('M-46 -112 H35 L25 -24 H-32Z','aqua')+P('M-34 -80 Q-5 -56 28 -76 L21 -27 H-29Z','orange',2)+rect(-48,-122,85,14,6,'jet')+rect(-40,-25,72,51,9,'lime')+gem(-8,1,13,'red')+glow('M-29 -98 L-24 -51');break
 case 47:s=shaft('#343349',-58)+E(0,-94,40,40,'none',17,ink)+E(0,-94,40,40,'none',11,white);break
 }
 if(!s)throw new Error(c.slug+' has no accessory')
 return spin(at(s,x,y),rot,0,0)
}
