// Original picture-book scenes. No labels or other text are drawn into model inputs.
// Each animal keeps the exact same geometry, markings and position across backgrounds.
function picture(animal,variant,scene){
 const image=document.createElement('canvas')
 image.width=720;image.height=480
 const c=image.getContext('2d')
 c.scale(2,2)
 c.lineCap='round';c.lineJoin='round'
 const path=(d,fill,stroke,w=1.8)=>{
  const p=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p)}
 }
 const disc=(x,y,rx,ry,color,t=0)=>{
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,t,0,2*Math.PI);c.fill()
 }
 const box=(x,y,w,h,r,fill)=>{
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
 }
 const grad=(y,h,a,b)=>{
  const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g
 }
 const line=(d,color,w)=>path(d,null,color,w)
 const paper='#fff5d8'
 function sofa(){
  box(0,0,360,240,0,grad(0,120,'#fbe9c7','#f3c797'))
  path('M16 0L104 0 22 95H-28Z M114 0H177L99 96H32Z','#fff6ceaa')
  box(227,-12,88,73,2,'#885838')
  box(231,-8,80,65,1,'#fff3dc')
  box(237,-4,68,56,1,'#a5c6bf')
  disc(284,14,9,9,'#f7d28d')
  path('M237 35Q250 13 266 33T305 29V52H237Z','#65988a')
  path('M237 41Q267 53 298 27L305 23V52H237Z','#396f67')
  for(const [x,y,a] of [[25,29,-.65],[53,17,.37],[69,49,1.1],[13,58,-1]]){
   line('M41 94Q40 58 '+x+' '+y,'#455b3e',2)
   disc(x,y,7,18,x<40?'#3c7562':'#5c9570',a)
  }
  box(-12,75,384,116,34,'#ae523c')
  box(4,73,173,110,24,grad(73,110,'#e68d68','#c65d42'))
  box(182,73,172,110,24,grad(73,110,'#e68d68','#c65d42'))
  for(const x of [46,126,233,314]){
   disc(x,114,4,3,'#b75136')
   line('M'+(x-4)+' 117q4 3 8 0','#f1a87d',1.7)
  }
  box(-6,169,374,71,17,grad(169,68,'#dc7050','#f1a376'))
  box(-4,217,368,44,12,'#bc583a')
  line('M6 217H354','#ffc691',2)
  c.save();c.translate(293,132);c.rotate(.23)
  path('M-41-38Q-2-32 42-38Q35 0 43 40Q0 36-40 41Q-35 1-41-38','#eab246')
  for(let j=-2;j<=2;j++)line('M-32 '+(j*12)+'l10 -6 11 6 11 -6 11 6 11 -6 10 6','#ffe2a0',3)
  c.restore()
  for(const x of [-35,316]){
   box(x,121,79,119,28,'#bf573d')
   box(x,121,79,38,18,'#ed956e')
  }
 }
 function lawn(){
  box(0,0,360,240,0,grad(0,145,'#aedcd7','#fff0bf'))
  disc(278,41,21,21,'#fff4c3')
  for(const [x,y] of [[63,34],[217,59],[335,78]]){
   disc(x,y,30,5,paper);disc(x-6,y-5,10,8,paper);disc(x+5,y-2,9,6,paper)
  }
  path('M0 102Q67 61 143 104T300 99Q330 83 360 92V225H0Z','#6eac83')
  path('M0 125Q72 90 191 125T360 103V240H0Z',grad(108,132,'#9fc774','#578e5a'))
  path('M0 138Q104 100 310 150Q143 114 0 173Z','#bcda75')
  path('M0 228Q160 194 360 157V240H0Z','#61985a')
  for(let i=0;i<45;i++){
   const x=7+(67*i)%352,y=124+(47*i)%115
   line('M'+x+' '+y+'l-2 -4m3 4 3 -5',i%3?'#396f5266':'#e3e98e',1.5)
  }
  for(const [x,y] of [[34,173],[56,163],[19,192],[82,211],[304,153],[335,175],[293,211],[323,202],[100,135]]){
   line('M'+x+' '+y+'q-3 9 0 14','#478151',1.8)
   disc(x+4,y+10,6,2,'#477e47',-.55)
   for(let i=0;i<6;i++)disc(x+4*Math.sin(i*1.047),y+4*Math.cos(i*1.047),2.7,2.7,paper)
   disc(x,y,2.8,2.8,'#efaf39')
  }
 }
 function windowSeat(){
  box(0,0,360,240,0,grad(0,180,'#1d3853','#698b9b'))
  disc(80,54,21,21,'#ffefb6')
  disc(89,47,18,18,'#334f67')
  for(let i=0;i<26;i++)disc((i*71+27)%360,(31*i+16)%105,1.3,1.3,'#ffebaf')
  for(let i=0;i<11;i++){
   const x=i*34,y=125+(37*i)%42
   box(x,y,34,65,0,i%2?'#32526b':'#274358')
   for(let j=0;j<3;j++)box(x+6+9*j,y+8,5,8,0,j===i%3?'#466784':'#ffd791')
  }
  for(const x of [21,304])box(x,0,9,192,0,'#463646')
  box(0,172,360,9,0,'#3a3649')
  box(0,181,360,59,0,grad(180,57,'#b5acc3','#868ba9'))
  box(0,221,360,19,0,'#454462')
  for(const x of [0,360]){
   c.save();c.translate(x,0);if(x)c.scale(-1,1)
   path('M0 0H58Q52 80 15 104Q35 147 33 190L0 191Z','#6d7899')
   line('M18 0Q21 52 6 99M7 110Q20 147 16 188','#8897b6',6)
   box(0,101,23,7,2,'#e3ba72');c.restore()
  }
 }
 ;[sofa,lawn,windowSeat][scene]()
 if(animal==null)return image
 const cat=animal===0
 const [fur,shade,mark]=[
  ['#f4ad57','#dd7e39','#a4562b'],['#a6b3b6','#74858e','#4e5b66'],
  ['#e4b99d','#c58765','#925740'],['#fff1d5','#e4c8a2','#b58767'],
  ['#ffb552','#df7737','#aa5022'],['#9eaaaf','#737f86','#3d4a58'],
  ['#dab895','#b88567','#8f5741'],['#f7d6a0','#dea875','#95592e']
 ][variant]
 const cream='#fff1d8',ink='#3e2a28',rim='#663e32'
 const [shift,size,tilt]=[[-7,1,-.03],[4,.93,.055],[8,1,.055],[-3,.97,-.065],[1,1.03,-.04],[-5,.96,.035],[5,.98,-.035],[-1,.98,.055]][variant]
 c.translate(180+shift,205);c.scale(size,size)
 disc(2,-3,82,11,'#39221135')
 if(cat){
  const tail='M30 -13C66 -9 93 -14 88 -43C87 -57 77 -58 76 -67'
  line(tail,rim,22);line(tail,fur,19)
  line('M77 -65l1 3M87 -50l1 3M88 -34l-1 3M79 -19l-3 2',mark,16)
 }else{
  disc(51,-24,20,19,rim);disc(51,-24,18.5,17.5,cream)
 }
 path('M-34 -89Q-44 -65-47 -51C-74 -32-60 -5-42 -4H42C60 -5 74 -32 47 -51Q44 -65 34 -89Z',shade,rim,1.6)
 path('M-34 -86Q-46 -59-36 -9Q0 -4 36 -9Q46 -59 34 -86Z',fur)
 disc(0,-40,26,38,cream)
 path('M-20 -30Q0 -16 20 -30L20 -55H-20Z',cream)
 for(const dir of [-1,1]){
  c.save();c.scale(dir,1)
  if(cat)path('M41 -53Q27 -49 20 -54L39 -60M40 -44Q30 -39 22 -43L39 -49',mark)
  line('M32 -41L29 -10M11 -28L12 -13',rim,1.2)
  disc(21,-8,15,8,rim);disc(21,-8,14.2,7.2,cream)
  line('M17 -3l1 -3M23 -2l1 -4',shade,1.4)
  c.restore()
 }
 c.translate(0,cat?-101:-92);c.rotate(tilt)
 for(const dir of [-1,1]){
  c.save();c.scale(dir,1)
  if(cat){
   path('M20 -40Q47 -68 57 -64C62 -60 57 -24 54 -13Z',fur,rim)
   path('M31 -40Q48 -57 53 -56Q54 -46 49 -25Z','#df8677')
  }else{
   path('M9 -34C6 -64 1 -97 19 -98C36 -100 41 -70 35 -35Z',fur,rim)
   path('M16 -35C11 -59 10 -88 20 -88C30 -88 35 -56 27 -32Z','#e79584')
  }
  c.restore()
 }
 if(cat){
  path('M-54 -24C-43 -42-26 -49 0 -49C26 -49 43 -42 54 -24C74 16 50 47 0 47C-50 47-74 16-54 -24Z',fur,rim)
  path('M-53-10L-55 -22Q-33 -52 0 -48Q33 -52 55 -22L53 -10L37 -24H-37Z',fur)
  path('M-7 -48Q-4 -29 0 -24Q5 -30 7 -48M-29 -44Q-19 -28-14 -27L-18 -47M29 -44Q19 -28 14 -27L18 -47',mark)
 }else{
  path('M0 -49C-31 -50-48 -29-51 -3C-65 33-32 47 0 47C32 47 65 33 51 -3C48 -29 31 -50 0 -49Z',fur,rim)
  path('M0 -44Q-12-18 -8 -3L-22 21H22L8 -3Q12 -18 0 -44Z',cream)
 }
 if(variant===5||variant===3){
  path('M-3 -28Q-5 -5-23 16Q-2 28 22 15Q6 0 3 -28Z',cream)
 }
 if(variant===6||variant===2)disc(-20,-3,15,18,shade,.3)
 path('M-36 32C-30 9-15 5 0 8C15 5 30 9 36 32Q30 44 0 46Q-30 44-36 32',cream)
 for(const dir of [-1,1]){
  c.save();c.scale(dir,1)
  if(cat){
   path('M58 -9L43 -5L58 0M57 6L43 10L54 15',mark)
   line('M25 15Q47 8 73 11M26 19Q48 19 69 25M25 23L60 36',ink,1.3)
   line('M15 -16Q24 -22 30 -17',mark,2.8)
  }
  disc(31,10,9,4.5,'#f28d7599')
  disc(22,-1,cat?9:7,10.8,ink)
  if(cat)disc(22,-1,7.6,9.6,variant%2?'#e9b354':'#8ca46b')
  disc(22,-1,cat?5:6,8.5,'#2b2422');disc(19,-5,2.3,2.3,'#fffced')
  line('M0 18Q6 25 11 18',ink,1.8)
  if(cat)for(const [x,y] of [[15,14],[18,17],[14,20]])disc(x,y,.9,.9,mark)
  c.restore()
 }
 path('M-6 10Q0 8 6 10Q5 14 0 15Q-5 14-6 10','#b56560',ink,1.3)
 line('M0 15V18',ink,1.8)
 return image
}
