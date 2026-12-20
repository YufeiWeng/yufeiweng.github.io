// The drawings use a shared scale. The crown is at y=70 and the ear tip is at y=70-height.
const coats=[
 ['#f5ae55','#db783a','#a95326','#88a667'],
 ['#adb9c8','#8494aa','#4b5e77','#e1ac52'],
 ['#e6b18d','#b87755','#924730','#85a784'],
 ['#fff1d4','#e7c8a2','#b77f49','#73a6a3'],
 ['#ba8574','#93584f','#633c38','#dfb45b']
]
function portrait(pet,measure=false){
 const cat=pet.species==='猫',h=pet.height,tip=70-h
 const [fur,shade,mark,iris]=coats[pet.coat]
 const ink='#382725',stroke=pet.coat===1?'#394353':'#633832',cream='#fff5db'
 const path=(d,fill,color='none',w=1.55)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+color+'" stroke-width="'+w+'"/>'
 const line=(d,color,w=1.45)=>path(d,'none',color,w)
 const oval=(x,y,rx,ry,fill)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+fill+'"/>'
 const mirror=part=>'<g transform="translate(88 0)">'+part+'<g transform="scale(-1 1)">'+part+'</g></g>'
 const body=path('M32 188Q38 150 61 136H115Q139 150 144 188Z',shade,stroke)+oval(88,174,32,27,cream)
 const ear=cat?
  path('M14 82Q39 '+tip+' 55 '+tip+'Q63 '+tip+' 54 111Z',fur,stroke)+path('M29 82Q41 '+(tip+8)+' 52 '+(tip+6)+'Q55 '+(tip+7)+' 50 95Z','#df8572'):
  path('M9 83C7 66 7 '+tip+' 22 '+tip+'C42 '+tip+' 37 66 34 91Z',fur,stroke)+path('M15 80C13 69 13 '+(tip+7)+' 22 '+(tip+7)+'C33 '+(tip+7)+' 30 69 27 85Z','#ed9a8a')
 const head=path('M88 70C57 70 39 83 33 106C24 138 50 158 88 158C126 158 152 138 143 106C137 83 119 70 88 70Z',fur,stroke)
 const blaze=cat?path('M81 71Q83 93 88 94Q93 93 95 71Z M63 75L75 89L73 72Z M113 75L101 89L103 72Z',mark):
  path('M88 71C78 76 83 103 68 119L108 119C93 103 98 76 88 71',cream)
 const mask=pet.coat===2?oval(66,111,16,20,shade):''
 const bib=path('M50 142Q57 114 88 119Q119 114 126 142C112 161 64 161 50 142Z',cream)
 const eye=oval(22,111,cat?9.7:8,11.5,ink)+(cat?oval(22,111,8.2,10,iris):'')+
  oval(22,111,cat?5.5:6.7,9.5,'#292321')+oval(19,107,2.7,2.7,'#fffdf5')+oval(25,115,1.1,1.1,'#fffdf5')
 const cheek=oval(35,123,9,4.6,'#ec836e88')+line('M0 132Q5 140 12 133',ink,1.9)+
  (cat?line('M14 96Q21 90 27 94',mark,2.5)+path('M52 104L39 107L54 111M55 115L40 118L53 123',mark)+
   line('M25 125Q48 119 69 121 M26 129Q50 128 73 135 M26 133L60 146',ink,1.15)+
   oval(17,126,1,1,mark)+oval(20,130,1,1,mark)+oval(16,132,1,1,mark):
   line('M20 94Q24 92 27 95',shade,1.55))
 const nose=path('M81 125Q88 122 95 125Q92 131 88 131Q84 131 81 125Z','#bb675c',ink,1.45)+line('M88 131V133',ink,2)
 const paws=mirror(oval(32,177,15.5,9,stroke)+oval(32,177,14,7.6,cream)+line('M28 183L27 179M35 184V179',shade,1.25))
 const scarf=path('M50 151Q85 166 126 151L123 159Q88 173 53 159Z',cat?'#ae4934':'#327468',stroke,1)+
  oval(88,164,6,6,'#f9c253')+oval(89,165,1.5,1.5,stroke)+line('M89 165L90 169',stroke,.9)
 let ruler=''
 if(measure){
  const start=cat?144:111,pen='#784128'
  ruler='<g stroke-dasharray="2.7 3">'+line('M'+start+' '+tip+'H177 M88 70H177',pen,1.1)+'</g>'+
   line('M174 '+tip+'V70M169 '+tip+'H179M169 70H179',pen,1.6)
  for(let i=1;i<h;i++)ruler+=line('M174 '+(70-i)+'h'+(i%5===0?4:1.5),pen,.65)
  ruler+=oval(start-1,tip,2.15,2.15,pen)+oval(88,70,2.15,2.15,pen)
 }
 const box=measure?'0 0 190 192':'12 10 152 170'
 return '<svg class="portrait" viewBox="'+box+'" role="img" aria-label="'+pet.species+'，耳高 '+h+' 格" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round" stroke-linecap="round">'+
  body+mirror(ear)+head+blaze+mask+bib+mirror(cheek+eye)+nose+scarf+
  path('M0 176H190V200H0Z','#ba8357')+path('M0 176H190V181H0Z','#efc697')+paws+ruler+'</svg>'
}
