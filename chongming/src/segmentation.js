const prediction=/*masks*/{}
const catNames=['橘猫','灰白猫','黑白猫']
const garden=new Image()
const gold='#ffdc57'
const catColors=['#ffb551','#5cdccb','#d9a4ff']
const samples=[[335,480,'橘毛'],[1140,320,'墙面'],[275,681,'条纹']]
function surface(w,h){
 const el=document.createElement('canvas')
 el.width=w;el.height=h
 return el
}
// Each pair encodes a run of equal integer scores, within the original image.
function readCat({box,rect,runs}){
 const [x,y,w,h]=rect,values=new Uint8Array(w*h)
 const packed=atob(runs)
 let start=0
 for(let i=0;i<packed.length;i+=2){
  const end=start+packed.charCodeAt(i)
  values.fill(packed.charCodeAt(i+1),start,end);start=end
 }
 if(start!==values.length)throw Error('Invalid mask length')
 const tile=surface(w,h),c=tile.getContext('2d')
 c.drawImage(garden,x,y,w,h,0,0,w,h)
 const photo=c.getImageData(0,0,w,h)
 function clip(limit){
  const canvas=surface(w,h)
  for(let i=0;i<values.length;i++)photo.data[4*i+3]=values[i]>=limit?255:0
  canvas.getContext('2d').putImageData(photo,0,0)
  return canvas
 }
 function scoreAt(px,py){
  if(px<x||py<y||px>=x+w||py>=y+h)return 0
  return values[(py-y)*w+px-x]
 }
 return {x,y,w,h,values,box,clip,scoreAt,cut:clip(50)}
}
function boxLine(c,x,y,w,h){
 c.lineWidth=10;c.strokeStyle='#17201ba6';c.strokeRect(x,y,w,h)
 c.lineWidth=5;c.strokeStyle=gold;c.strokeRect(x,y,w,h)
}
function drawSource(c,cat){
 const [x1,y1,x2,y2]=cat.box
 c.save();c.scale(c.canvas.width/1536,c.canvas.height/1024)
 c.drawImage(garden,0,0);boxLine(c,x1,y1,x2-x1,y2-y1)
 c.restore()
}
function wipe(canvas,after,key){
 const c=canvas.getContext('2d'),last=surface(canvas.width,canvas.height)
 last.getContext('2d').drawImage(canvas,0,0)
 motion(key,590,t=>{
  const x=Math.floor(canvas.width*t)
  c.drawImage(last,0,0)
  if(x)c.drawImage(after,0,0,x,canvas.height,0,0,x,canvas.height)
  if(t<1){c.fillStyle='#fffefd';c.fillRect(x,0,4,canvas.height)}
 })
}
function cover(cat){
 const canvas=$('cover'),c=ctx('cover')
 const crops=surface(cat.w,cat.h),[x,y,right,bottom]=cat.box
 crops.getContext('2d').drawImage(garden,x,y,right-x,bottom-y,x-cat.x,y-cat.y,right-x,bottom-y)
 const framed=postcardSticker(crops),sticker=postcardSticker(cat.cut)
 let current
 function select(mode){
  if(mode===current)return
  stop('reveal')
  const frame=surface(canvas.width,canvas.height),dest=frame.getContext('2d')
  if(mode==='source')drawSource(dest,cat)
  else placeSticker(dest,mode==='box'?framed:sticker,0,cardHome)
  if(current&&current!=='source'&&mode!=='source')wipe(canvas,frame,'reveal')
  else c.drawImage(frame,0,0)
  press('cut',mode);current=mode
  write($('cut-note'),{
   source:'黄框告诉我们橘猫在哪儿。框里还装着哪些东西？',
   box:'矩形里每个像素都留下了，连猫耳朵之间的木门也在。',
   mask:'只留下模型选中的像素。两耳之间，露出了画里的天空。'
  }[mode])
 }
 connect('cut',select);select('mask')
}

function maskGame(){
 const rows=['.o....o.','.oo..oo.','.oooooo.','ooWoooWo','ooBoNoBo','ooWwwwWo','.owwwwo.','..oooo..']
 const colors={'.':'#88c8ed',o:'#ec923d',W:'#fff3d4',w:'#ffdf9e',B:'#302820',N:'#9f4640'}
 const truth=[...rows.join('')].map(ch=>ch!=='.')
 const initial=truth.slice(),ear=1,sky=4
 initial[ear]=false;initial[sky]=true
 let bits=initial.slice(),focus=ear
 const original=ctx('sprite'),result=ctx('sprite-cut')
 const cells=truth.map((_,i)=>{
  const button=document.createElement('button'),row=i>>3,col=i%8
  original.fillStyle=colors[rows[row][col]]
  original.fillRect(col*20,row*20,20,20)
  button.onclick=()=>flip(i)
  button.onkeydown=e=>{
   const dx={ArrowLeft:-1,ArrowRight:1}[e.key],dy={ArrowUp:-1,ArrowDown:1}[e.key]
   if(!dx&&!dy)return
   e.preventDefault()
   focus=8*clamp(row+(dy||0),0,7)+clamp(col+(dx||0),0,7)
   button.tabIndex=-1;cells[focus].tabIndex=0;cells[focus].focus()
  }
  $('bits').append(button)
  return button
 })
 function paint(){
  let errors=0
  result.clearRect(0,0,160,160)
  bits.forEach((on,i)=>{
   const x=i%8,y=i>>3,cell=cells[i],wrong=on!==truth[i]
   if(on)result.drawImage(original.canvas,x*20,y*20,20,20,x*20,y*20,20,20)
   if(wrong)errors++
   write(cell,+on);cell.tabIndex=i===focus?0:-1
   cell.toggleAttribute('data-error',wrong)
   aria(cell,'pressed',on)
   aria(cell,'label','第 '+(y+1)+' 行第 '+(x+1)+' 列，'+(i===ear?'耳尖':truth[i]?'猫':'蓝天')+(on?'保留':'去掉')+(wrong?'，需要改动':''))
  })
  write($('mask-note'),!errors?'耳尖回来了，蓝天也去掉了。棋盘格表示透明。':
   errors===1&&!bits[ear]?'蓝天去掉了。把耳尖那格从 0 改成 1。':
   errors===1&&bits[sky]?'耳尖补回来了。把蓝天那格从 1 改成 0。':
   '还有 '+errors+' 格需要改。点一下，0 和 1 就会互换。')
 }
 function flip(i){bits[i]=!bits[i];focus=i;paint()}
 $('fix-ear').onclick=()=>flip(ear);$('fix-sky').onclick=()=>flip(sky)
 $('reset-bits').onclick=()=>{bits=initial.slice();focus=ear;paint()}
 paint()
}

function tag(c,x,y,n,on){
 c.save()
 c.lineWidth=4;c.strokeStyle='#fffdf5';c.fillStyle=on?'#136d60':'#353939'
 c.beginPath();c.arc(x,y,29,0,Math.PI*2);c.fill();c.stroke()
 c.fillStyle='white';c.font='bold 36px sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.fillText(n,x,y+2);c.restore()
}
function colorRule(){
 const buffer=surface(1536,1024),c=buffer.getContext('2d')
 c.drawImage(garden,0,0)
 const original=c.getImageData(0,0,1536,1024),data=original.data
 const output=c.createImageData(original.width,original.height)
 const probes=samples.map(([x,y,name])=>{
  const i=y*1536+x
  return {x,y,name,i,color:Array.from(data.slice(i*4,i*4+3))}
 })
 const [r,g,b]=probes[0].color,dist=new Uint8Array(data.length/4)
 for(let i=0;i<dist.length;i++){
  const k=i*4
  dist[i]=Math.max(Math.abs(data[k]-r),Math.abs(data[k+1]-g),Math.abs(data[k+2]-b))
 }
 const notes=probes.map(({name,color},i)=>{
  const box=document.createElement('div'),chip=document.createElement('i')
  const title=document.createElement('span'),note=document.createElement('small')
  chip.style.background=rgb(color);title.append(chip,(i+1)+' '+name)
  box.append(title,note);$('probes').append(box)
  return {box,note}
 })
 const canvas=ctx('color-map'),slider=$('tolerance'),target=output.data
 function change(n){
  for(let i=0;i<dist.length;i++){
   const k=i*4
   if(dist[i]<=n){
    target[k]=data[k];target[k+1]=data[k+1];target[k+2]=data[k+2]
   }else{
    const shade=(data[k]+data[k+1]+data[k+2])*.075
    target[k]=shade+14;target[k+1]=shade+22;target[k+2]=shade+29
   }
   target[k+3]=255
  }
  c.putImageData(output,0,0)
  canvas.drawImage(buffer,0,0,1152,768)
  const on=probes.map(({x,y,i},j)=>{
   const pass=dist[i]<=n
   tag(canvas,x*.75,y*.75,j+1,pass)
   notes[j].box.classList.toggle('on',pass)
   write(notes[j].note,'差 '+dist[i]+(pass?' · 选中':' · 未选'))
   return pass
  })
  write($('color-note'),on[2]?'条纹上的点终于选中了，墙上的点也还在。':on[1]?'墙上的点已经选中了，条纹上的点还在外面。':'只有接近样本颜色的像素亮着。再放宽一点。')
  progress(slider,n);write($('tolerance-value'),n);press('tol',String(n))
 }
 write($('rgb-note'),'橘毛样本的红、绿、蓝分别是 '+probes[0].color.join('、')+'。逐项和墙上的点（'+probes[1].color.join('、')+'）比较，取三个差值的绝对值中最大的一个，得到 '+dist[probes[1].i]+'。色差不超过滑块上的数字就选中。')
 slider.oninput=()=>change(+slider.value)
 connect('tol',v=>change(+v));change(+slider.value)
}

function label(c,x,y,text){
 c.save()
 c.fillStyle='#fffefa';c.font='500 37px sans-serif'
 c.textAlign='center';c.textBaseline='middle'
 c.fillText(text,x,y);c.restore()
}
function heatMap(w,h,values){
 const el=surface(w,h),c=el.getContext('2d'),im=c.createImageData(w,h)
 const stops=[[20,40,70],[21,138,146],[133,217,172],[255,225,123]]
 values.forEach((v,i)=>{
  const a=v*.03,k=Math.min(2,Math.floor(a))
  for(let j=0;j<3;j++)im.data[4*i+j]=stops[k][j]+(stops[k+1][j]-stops[k][j])*(a-k)
  im.data[4*i+3]=255
 })
 c.putImageData(im,0,0)
 return el
}
function pipeline(cat){
 const full=heatMap(cat.w,cat.h,cat.values),small=heatMap(28,28,prediction.heat)
 const canvas=$('pipeline'),[x,y,r,b]=cat.box
 const [px,py]=samples[2]
 let stage
 function select(v){
  const n=+v
  if(stage===n)return
  const screen=surface(canvas.width,canvas.height),c=screen.getContext('2d')
  if(!n){
   drawSource(c,cat)
   for(const i of [1,2])tag(c,samples[i][0]*.75,samples[i][1]*.75,i+1,i===2)
  }else{
   c.fillStyle='#172931';c.fillRect(0,0,1152,768)
   const w=Math.round(660*(r-x)/(b-y)),u=288-w/2
   c.drawImage(garden,x,y,r-x,b-y,u,28,w,660)
   boxLine(c,u,28,w,660)
   if(n===1){
    c.imageSmoothingEnabled=false
    c.drawImage(small,u+576,28,w,660)
    c.beginPath()
    for(let j=1;j<28;j++){
     c.moveTo(u+576+w*j/28,28);c.lineTo(u+576+w*j/28,688)
     c.moveTo(u+576,28+660*j/28);c.lineTo(u+576+w,28+660*j/28)
    }
    c.strokeStyle='#081c354d';c.lineWidth=1.6;c.stroke()
   }else{
    c.drawImage(full,x-cat.x,y-cat.y,r-x,b-y,u+576,28,w,660)
    for(const start of [u,u+576])tag(c,start+(px-x)*w/(r-x),28+(py-y)*660/(b-y),3,true)
   }
   label(c,288,731,'框内原图');label(c,864,731,n===1?'28 × 28 格':'对应原图的分数')
   c.strokeStyle='#fffefa';c.lineWidth=6;c.lineCap='round'
   c.beginPath();c.moveTo(528,358);c.lineTo(623,358);c.moveTo(599,332);c.lineTo(625,358);c.lineTo(599,384);c.stroke()
  }
  stop('pipeline')
  if(stage>0&&n)wipe(canvas,screen,'pipeline')
  else ctx('pipeline').drawImage(screen,0,0)
  stage=n
  press('stage',v)
  document.querySelector('.ramp').style.visibility=n?'visible':'hidden'
  write($('stage-note'),[
   '墙上的 2 号点在黄框外，条纹上的 3 号点在框里。框里还混着一些背景。',
   '右图是模型给出的 28 × 28 格分数。耳朵偏黄，两耳之间偏蓝。',
   '分数图铺回原图后，每个像素都有了分数。按满分 100 分算，条纹上的 3 号点得了 '+cat.scoreAt(px,py)+' 分。'
  ][n])
 }
 connect('stage',select);select('0')
}

function threshold(cat){
 const c=ctx('threshold-view'),slider=$('limit')
 const points=[[373,246,'门板'],[402,240,'耳尖']].map(([x,y,name])=>({x,y,name,value:cat.scoreAt(x,y)}))
 const box=[343,205,112,112],side=632
 const scale=645/cat.h,tx=(453-cat.w*scale)/2,ty=37
 function paint(limit){
  const cut=cat.clip(limit)
  c.fillStyle='#d4e4e2';c.fillRect(0,0,1152,720)
  c.drawImage(cut,tx,ty,cat.w*scale,cat.h*scale)
  const bx=tx+(box[0]-cat.x)*scale,by=ty+(box[1]-cat.y)*scale
  boxLine(c,bx,by,box[2]*scale,box[3]*scale)
  c.strokeStyle='#406a66';c.lineWidth=2;c.beginPath()
  c.moveTo(bx+box[2]*scale,by);c.lineTo(478,44)
  c.moveTo(bx+box[2]*scale,by+box[3]*scale);c.lineTo(478,676);c.stroke()
  c.fillStyle='#31565b';c.fillRect(478,44,side,side)
  c.save()
  c.beginPath();c.rect(478,44,side,side);c.clip()
  c.imageSmoothingEnabled=false
  const z=side/box[2]
  c.drawImage(cut,478+(cat.x-box[0])*z,44+(cat.y-box[1])*z,cat.w*z,cat.h*z)
  c.restore()
  for(const [i,p] of points.entries()){
   const x=478+(p.x-box[0]+.5)*z,y=44+(p.y-box[1]+.5)*z,on=p.value>=limit
   const output=$(i?'tip-point':'wood-point')
   output.classList.toggle('on',on)
   write(output,'AB'[i]+' '+p.name+' '+p.value+' 分 · '+(on?'保留':'去掉'))
   c.beginPath();c.arc(x,y,14,0,Math.PI*2)
   c.moveTo(x,y-14);c.lineTo(x,y-73)
   c.lineWidth=9;c.strokeStyle='#142424';c.stroke()
   c.lineWidth=4;c.strokeStyle='white';c.stroke()
   tag(c,x,y-82,'AB'[i],on)
  }
  progress(slider,limit);press('limit',String(limit));write($('limit-value'),limit)
  write($('ear-note'),limit<=points[0].value?'两个像素都留下了。耳尖旁边多出一块深色的门板。':
   limit<=points[1].value?'门板上的像素变透明了，耳尖上的像素还在。':'两个像素都变透明了。留意耳尖的轮廓。')
 }
 slider.oninput=()=>paint(+slider.value)
 connect('limit',v=>paint(+v));paint(+slider.value)
}
function groups(cats,pickCat){
 const c=ctx('groups')
 function select(key){
  c.save();c.scale(.75,.75)
  c.drawImage(garden,0,0)
  c.fillStyle='#07132191';c.fillRect(0,0,1536,1024)
  cats.forEach((cat,i)=>{
   if(key!=='all'&&key!=='each'&&+key!==i)return
   c.drawImage(cat.cut,cat.x,cat.y)
   const shade=surface(cat.w,cat.h),s=shade.getContext('2d')
   s.drawImage(cat.cut,0,0);s.globalCompositeOperation='source-in'
   s.fillStyle=key==='all'?'#57e6c6':catColors[i];s.fillRect(0,0,cat.w,cat.h)
   c.globalAlpha=.57;c.drawImage(shade,cat.x,cat.y);c.globalAlpha=1
   if(key==='each')tag(c,cat.x+cat.w/2,cat.y-27,i+1,true)
  })
  c.restore()
  press('group',key)
  if(key!=='all'&&key!=='each')pickCat(key)
  write($('group-note'),key==='all'?'同一种颜色标出所有猫。要把每只猫分开，点「分开看」。':
   key==='each'?'每只猫都有自己的蒙版。点图里的一只猫，就能单独选它。':
   (key==='2'?'只选中了黑白猫露在花盆外的部分。':'选中了'+catNames[+key]+'。')+'在这里选猫，就能把它贴到下面的明信片上。')
 }
 c.canvas.onclick=e=>{
  const [x,y]=at(e,c.canvas)
  const i=cats.findIndex(cat=>cat.scoreAt(Math.floor(x*1536),Math.floor(y*1024))>=50)
  if(i>=0)select(String(i))
  else write($('group-note'),'这里没选到猫。试试点猫的脸。')
 }
 connect('group',select);select('all')
}

async function startSegmentation(){
 navigation()
 garden.src=media.courtyard
 await garden.decode()
 const cats=prediction.cats.map(readCat)
 cover(cats[0]);maskGame();colorRule();pipeline(cats[0]);threshold(cats[0])
 const pickCat=studio(cats)
 groups(cats,pickCat)
 all('a[href="#sources"]').forEach(a=>a.onclick=()=>{$('sources').open=true})
 function goToSection(){
  const target=$(location.hash.slice(1))
  if(target===$('sources'))target.open=true
  if(target?.matches('section,details'))target.scrollIntoView()
 }
 addEventListener('hashchange',goToSection)
 goToSection()
 document.body.dataset.ready='1'
}
startSegmentation()
