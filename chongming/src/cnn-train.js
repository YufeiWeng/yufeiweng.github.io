// A single filter, three labeled examples. The two tasks differ only in labels.
const examples={
 h:[0,0,0,1,1,1,0,0,0],
 v:[0,1,0,0,1,0,0,1,0],
 w:[1,1,1,1,1,1,1,1,1]
}
const trainingSteps=24
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0)
function trainFilter(goal){
 const history=[Array(9).fill(0)]
 for(let i=0;i<trainingSteps;i++){
  const prev=history[i],next=prev.slice()
  for(const [key,x] of Object.entries(examples)){
   const error=(goal===key?100:0)-dot(prev,x)
   for(let j=0;j<9;j++)next[j]+=.1*error*x[j]
  }
  history.push(next)
 }
 return history
}
const traces={h:trainFilter('h'),v:trainFilter('v')}
// Keep the signed values until the display or the next layer applies ReLU.
function filtered(input,w,h,kernel){
 const out=new Float32Array(w*h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let sum=0,j=0
  for(let b=-1;b<=1;b++){
   const row=clamp(y+b,0,h-1)*w
   for(let a=-1;a<=1;a++)sum+=kernel[j++]*input[row+clamp(x+a,0,w-1)]
  }
  out[y*w+x]=sum
 }
 return out
}
function exercise(){
 let goal='h'
 const cells=Array.from({length:9},()=>$('weights').appendChild(document.createElement('span')))
 for(const [key,x] of Object.entries(examples)){
  for(const p of x){
   const el=$('ex-'+key).appendChild(document.createElement('i'))
   if(p)el.className='light'
  }
 }
 const slider=$('epoch'),step=$('step')
 function paint(n){
  setRange(slider,n,n+' 轮')
  write($('epoch-num'),n+' 轮')
  press('goal',goal)
  const kernel=traces[goal][n],target=goal==='h'?'横线':'竖线'
  cells.forEach((el,i)=>{
   const v=kernel[i]
   write(el,Math.round(v))
   el.style.setProperty('--mix',Math.min(100,Math.abs(v)/(v>0?33:17)*100)+'%')
   el.className=v<0?'subtract':''
  })
  aria($('weights'),'label','第 '+n+' 轮，九个权重依次为 '+kernel.map(Math.round).join('、'))
  for(const [key,x] of Object.entries(examples)){
   write($('goal-'+key),key===goal?100:0)
   write($('guess-'+key),Math.round(dot(kernel,x)))
   $('ex-'+key).classList.toggle('target',key===goal)
  }
  step.disabled=n===trainingSteps
  const score=Math.round(dot(kernel,examples[goal]))
  const note=n===0?'小表从全 0 开始。三张图得分相同。':
   n===1?'小表里，'+target+'对应的三个数各加了 10。'+target+'得了 30 分，全白图也得了 30 分。':
   n===2?'全白图分太高了。周围开始出现负数，抵掉了一部分分数。':
   n===trainingSteps?target+'已经有 '+score+' 分。换个目标，从头学一次，看看小表会怎么变。':
   '第 '+n+' 轮，'+target+'得 '+score+' 分，离目标还差 '+(100-score)+' 分。'
  write($('train-note'),note)
 }
 const timeline=player({button:$('learn'),slider,render:paint,ms:370,startText:reduced.matches?'看结果':'连续学',replay:reduced.matches?'看起点':'重播'})
 step.onclick=()=>timeline.seek(+slider.value+1)
 $('clear-weights').onclick=()=>timeline.seek(0)
 connect('goal',value=>{
  if(goal===value)return
  goal=value
  timeline.seek(0)
  write($('train-note'),'现在改学'+(goal==='h'?'横线':'竖线')+'。目标分数换了，小表从 0 重新学。')
 })
}
function buildMap(response){
 const image=document.createElement('canvas')
 image.width=W;image.height=H
 const c=image.getContext('2d'),out=c.createImageData(W,H)
 for(let i=0;i<response.length;i++){
  const amount=Math.sqrt(clamp(response[i]/25,0,1))
  out.data[i*4]=12+amount*202
  out.data[i*4+1]=31+amount*224
  out.data[i*4+2]=42+amount*189
  out.data[i*4+3]=255
 }
 c.putImageData(out,0,0)
 return image
}
function frame(c,x,y,size){
 for(const [color,w] of [['#203039',6],['#ffda63',3]]){
  c.lineWidth=w;c.strokeStyle=color
  c.strokeRect(x-size/2,y-size/2,size,size)
 }
}
function testPhoto(){
 const gray=differenceMap(source.getContext('2d').getImageData(0,0,W,H).data,W,H).gray
 const values=Float32Array.from(gray,v=>v/255)
 const outputs={},images={}
 for(const k of ['h','v']){
  outputs[k]=filtered(values,W,H,traces[k][trainingSteps])
  images[k]=buildMap(outputs[k])
 }
 const presets={hair:[whisker.x,whisker.y],below:[whisker.x,whisker.y+1],brow:[208,35]}
 let [x,y]=presets.hair,axis='h'
 function show(t,u){
  x=clamp(t,0,W-1);y=clamp(u,0,H-1)
  const key=Object.keys(presets).find(k=>presets[k][0]===x&&presets[k][1]===y)
  press('axis',axis);press('pick',key)
  for(const [name,img] of [['photo',source],['map',images[axis]]]){
   const c=ctx('scan-'+name)
   c.drawImage(img,0,0,2*W,2*H)
   frame(c,2*x+1,2*y+1,26)
   const z=ctx('zoom-'+name),sx=clamp(x-17,0,W-35),sy=clamp(y-5,0,H-11)
   z.imageSmoothingEnabled=false
   z.drawImage(img,sx,sy,35,11,0,0,420,132)
   frame(z,12*(x-sx)+6,12*(y-sy)+6,12)
  }
  const v=outputs[axis][y*W+x]
  const showNum=n=>n!==0&&Math.abs(n)<.05?n.toPrecision(1):n.toFixed(1)
  write($('response'),showNum(v))
  write($('sent'),showNum(Math.max(0,v)))
  aria($('scan-photo'),'label','第 '+(y+1)+' 行，第 '+(x+1)+' 列。点按照片或用方向键移动。')
  const note=key==='hair'?(axis==='h'?'切到「找竖线」看分数变化。也可以点原图换位置。':'换成竖线小表，白胡须的反应弱了。再切回「找横线」，点「胡须下方」，看看负分传到下一层时变成了多少。'):
   key==='brow'?(axis==='h'?'这根毛接近竖直。换成「找竖线」看看。':'额头的毛也能得高分。亮点只能说明这里像一条竖线。'):
   v<0?'这格算出了负分。下一层收到 0，这里就暗了。':'这里传出的是正分。点照片，换一处试试。'
  write($('response-note'),note)
 }
 for(const id of ['scan-photo','scan-map']){
  $(id).onclick=e=>{
   const [a,b]=at(e,e.currentTarget)
   show(Math.floor(a*W),Math.floor(b*H))
  }
 }
 arrowKeys($('scan-photo'),(dx,dy)=>show(x+dx,y+dy))
 connect('pick',key=>show(...presets[key]))
 connect('axis',key=>{axis=key;show(x,y)})
 show(x,y)
}
function windowDemo(){
 const side=13
 function grid(id,field,x,y,color,scale){
  const c=ctx(id),size=c.canvas.width/side
  c.fillStyle='#102631';c.fillRect(0,0,c.canvas.width,c.canvas.height)
  for(let j=0;j<side;j++)for(let i=0;i<side;i++){
   c.fillStyle='#203945'
   c.fillRect(i*size+1,j*size+1,size-2,size-2)
   c.globalAlpha=clamp(field[j*side+i]/scale,0,1)
   c.fillStyle=color;c.fillRect(i*size+1,j*size+1,size-2,size-2)
   c.globalAlpha=1
  }
  frame(c,(x+.5)*size,(y+.5)*size,size)
 }
 function paint(mode){
  press('window',mode)
  const y=mode==='lower'?4:2,x=2
  const a=new Float32Array(side*side)
  for(let i=2;i<=10;i++)a[y*side+i]=a[(y+6)*side+i]=1
  for(let j=y+1;j<y+6;j++){
   a[j*side+10]=1
   if(mode!=='gap'||j>=y+3)a[j*side+2]=1
  }
  const horiz=filtered(a,side,side,traces.h[trainingSteps]),vert=filtered(a,side,side,traces.v[trainingSteps])
  grid('window-grid',a,x,y,'#fff9eb',1)
  grid('h-grid',horiz,x+1,y,'#7eead0',100)
  grid('v-grid',vert,x,y+1,'#ff9d75',100)
  const right=Math.max(0,horiz[y*side+x+1]),down=Math.max(0,vert[(y+1)*side+x])
  write($('right-score'),Math.round(right));write($('down-score'),Math.round(down))
  write($('sum-score'),Math.round(right+down))
  const yes=right+down>150
  const note=mode==='lower'?'这次把完整的窗框往下移两格。新位置的得分':''
  write($('corner-answer'),note+(yes?'超过 150，找到了左上角。':'横线的端点也让竖线图亮了一点，但合计没有超过 150 分。'))
  $('corner-answer').classList.toggle('hit',yes)
 }
 connect('window',paint);paint('joined')
}
function fieldDemo(){
 const c=ctx('field-grid'),slider=$('field-depth')
 const cell=24,cx=348,cy=228
 function paint(n){
  const width=2*n+1,size=width*cell
  const desc=(n?'第 '+n+' 层':'原图')+' · '+width+' × '+width
  setRange(slider,n,desc)
  write($('field-extent'),desc)
  aria(c.canvas,'label',desc+' 格，金框内是中心位置能用到的原图范围。')
  c.drawImage(source,0,0,696,456)
  c.fillStyle='rgba(8,22,31,.46)'
  c.beginPath();c.rect(0,0,696,456);c.rect(cx-size/2,cy-size/2,size,size);c.fill('evenodd')
  c.fillStyle='#ffffff38'
  for(let i=0;i<29;i++)c.fillRect(i*cell,0,1,456)
  for(let j=0;j<19;j++)c.fillRect(0,j*cell,696,1)
  if(n>1){
   const side=size-cell*2
   c.setLineDash([7,6]);c.strokeStyle='#fffbed';c.lineWidth=2
   c.strokeRect(cx-side/2,cy-side/2,side,side);c.setLineDash([])
  }
  c.fillStyle='#ffda63';c.beginPath();c.arc(cx,cy,6,0,2*Math.PI);c.fill()
  frame(c,cx,cy,size)
 }
 player({button:$('field-play'),slider,render:paint,ms:650,startText:reduced.matches?'到末层':'逐层看',replay:reduced.matches?'回起点':'重播'})
}
