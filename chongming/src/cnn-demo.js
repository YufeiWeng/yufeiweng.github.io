// Scores and feature maps from the pinned SqueezeNet run in tools/cnn.py.
// A row stores the combined score for five labels, the top label and its score.
const observations=/*observations*/{}
const labels={
 173:'伊比赞猎犬',184:'爱尔兰梗',207:'金毛寻回犬',263:'彭布罗克柯基犬',
 281:'虎斑猫',282:'虎纹猫',283:'波斯猫',284:'暹罗猫',285:'埃及猫'
}
const percent=n=>n.toFixed(1)+'%'
const isCat=i=>i>=281&&i<=285
function inputPhoto(c,box){
 c.drawImage(pics.input,0,0)
 if(box){c.fillStyle='#808080';c.fillRect(...box)}
}
function bandExperiment(){
 const canvas=$('band-view'),slider=$('band')
 function show(y){
  const [v]=y<0?observations.origin:observations.bands[y]
  inputPhoto(ctx('band-view'),y<0?null:[0,y,224,64])
  press('band',String(y))
  // Use the visible scores for this subtraction so readers can reproduce it.
  const delta=Number(v.toFixed(1))-Number(observations.origin[0].toFixed(1))
  const diff=y<0?'无遮挡':Math.abs(delta)<.05?'几乎不变':(delta<0?'降 ':'升 ')+Math.abs(delta).toFixed(1)+' 个百分点'
  const message=y<0?'原图的家猫得分是 '+percent(v)+'。先点「遮胡须」。':
   y===160?'胡须附近被挡住了。得分仍然很高，再试试遮眼睛。':
   y===52?'遮眼睛比遮胡须降得更多。模型还用到了哪些线索？':
   '移动灰条，看看哪些位置对得分影响更大。'
  setRange(slider,y,(y<0?'原图':'灰条从第 '+(y+1)+' 行开始')+'，家猫得分 '+percent(v))
  write($('cat-value'),percent(v));write($('difference'),diff);write($('band-note'),message)
  aria(canvas,'label',slider.getAttribute('aria-valuetext'))
 }
 slider.oninput=()=>show(+slider.value)
 connect('band',n=>show(+n))
 dragMask(canvas,224,64,()=>[0,+slider.value],(_,y)=>show(Math.round(y)))
 show(-1)
}
// Preserve the grab point inside the paper; tapping the image outside it centers it.
function dragMask(canvas,w,h,current,move){
 let pointer=null,dx,dy
 function update(e){
  const [u,v]=at(e,canvas)
  move(clamp(224*u-dx,0,224-w),clamp(224*v-dy,0,224-h))
 }
 canvas.addEventListener('pointerdown',e=>{
  if(pointer!==null||e.button!==0)return
  const [x,y]=current(),[u,v]=at(e,canvas),i=u*224-x,j=v*224-y
  const inside=y>=0&&i>=0&&i<w&&j>=0&&j<h
  dx=inside?i:w/2;dy=inside?j:h/2
  pointer=e.pointerId;canvas.setPointerCapture(pointer);update(e)
 })
 canvas.addEventListener('pointermove',e=>{if(e.pointerId===pointer)update(e)})
 for(const name of ['pointerup','pointercancel','lostpointercapture']){
  canvas.addEventListener(name,e=>{if(e.pointerId===pointer)pointer=null})
 }
}
function squareExperiment(){
 const points=observations.squares
 let lowest=[0,0],col,row
 for(let y=0;y<points.length;y++)for(let x=0;x<points[y].length;x++){
  if(points[y][x][0]<points[lowest[1]][lowest[0]][0])lowest=[x,y]
 }
 const presets={low:[4,20],middle:[10,10],min:lowest}
 function show(x,y){
  col=clamp(x,0,20);row=clamp(y,0,20)
  const [sum,best,p]=points[row][col]
  inputPhoto(ctx('square-view'),[col*4,row*4,144,144])
  const key=Object.keys(presets).find(k=>presets[k][0]===col&&presets[k][1]===row)
  press('place',key)
  write($('winner'),labels[best]+' '+percent(p));write($('remain'),percent(sum))
  const msg=key==='min'?'441 次里家猫得分最低。灰纸连眼睛、鼻子和周围的毛一起挡住了。':
   isCat(best)?'第一名仍是猫。把灰纸往脸中央移一些试试。':
   '第一名变成了狗。被遮住的是一大片区域，很难只归因于一双眼睛。'
  write($('cover-note'),msg)
  aria($('square-view'),'label','灰纸在第 '+(row+1)+' 行、第 '+(col+1)+' 列。方向键移动。第一名是'+labels[best]+'。')
 }
 const canvas=$('square-view')
 dragMask(canvas,144,144,()=>[col*4,row*4],(x,y)=>show(Math.round(x/4),Math.round(y/4)))
 arrowKeys(canvas,(a,b)=>show(col+a,row+b))
 connect('place',key=>show(...presets[key]))
 show(...presets.low)
}
function classification(){
 const list=$('breakdown')
 const keys=[285,282,281,283,284,0]
 const names=keys.map(k=>labels[k]||'其余 995 类')
 const rows=names.map(name=>{
  const row=document.createElement('div')
  row.appendChild(document.createElement('span')).textContent=name
  row.appendChild(document.createElement('i')).appendChild(document.createElement('b'))
  row.appendChild(document.createElement('span'))
  list.appendChild(row)
  return row
 })
 all('[data-split] canvas').forEach((canvas,i)=>inputPhoto(canvas.getContext('2d'),i?[0,i===1?160:52,224,64]:null))
 function paint(i){
  const [sum,best]=[observations.origin,observations.bands[160],observations.bands[52]][i]
  const scores=observations.split[i]
  for(const [j,row] of rows.entries()){
   const v=keys[j]?scores[keys[j]-281]:100-sum
   row.classList.toggle('best',best===keys[j])
   row.querySelector('b').style.width=v+'%'
   write(row.lastElementChild,v<.005?'< 0.01%':v.toFixed(2)+'%')
  }
  press('split',String(i))
  write($('total'),sum.toFixed(2)+'%')
  const note=i===0?'「埃及猫」一项占 47.06%。五项合计约 98.72%，保留一位小数就是 98.7%。':
   '单项第一名换成了「'+labels[best]+'」。模型给出的品种会变，家猫总分仍然很高。'
  write($('split-note'),note)
 }
 connect('split',k=>paint(+k));paint(0)
}
function layerExplorer(){
 const stages=observations.stages,titles=['浅层','中间','深层','分类前']
 const notes=[
  ['能看见横着的细线。左下的胡须、眼皮下沿都亮了。','这张图里，额头上近乎竖直的毛尤其亮。','这张图的大部分区域都很暗，猫眼周围留下了亮弧。'],
  ['这一层把多张图的反应组合起来。看看左眼周围的亮弧。','同一层换个通道，图上出现了成片的纹理。','有些地方能认出纹路，有些地方已经不像照片。'],
  ['每格都能用到更大范围的线索。只看一个亮点，很难给它起名字。','图上只剩 13 × 13 格。亮斑的范围不能直接当作物体轮廓。','不同通道对同一张照片的反应不同。不能说每个通道都对应一个器官。']
 ]
 // Each channel is independently rescaled. Color is for reading a single map only.
 const colors=[[12,30,42],[30,96,108],[48,168,157],[246,211,104],[255,251,213]]
 function heat(data,size){
  const el=document.createElement('canvas')
  el.width=size;el.height=size
  const c=el.getContext('2d'),out=c.createImageData(size,size),bytes=atob(data)
  for(let i=0;i<bytes.length;i++){
   const v=bytes.charCodeAt(i)/255*4,a=Math.min(3,Math.floor(v))
   for(let k=0;k<3;k++)out.data[4*i+k]=colors[a][k]+(v-a)*(colors[a+1][k]-colors[a][k])
   out.data[4*i+3]=255
  }
  c.putImageData(out,0,0);return el
 }
 const heatmaps=stages.map(s=>s.channels.map(ch=>heat(ch.pixels,s.size)))
 const slider=$('depth')
 let depth=0
 function draw(canvas,map){
  const c=canvas.getContext('2d')
  c.imageSmoothingEnabled=false
  c.drawImage(map,0,0,canvas.width,canvas.height)
 }
 function select(channel){
  press('channel',String(channel))
  draw($('activation'),heatmaps[depth][channel])
  const id=stages[depth].channels[channel].index
  const desc=depth===3?'这一张对应「'+labels[id]+'」。下一步，网络要把这张图的 169 格取平均。':notes[depth][channel]
  write($('stage-note'),desc)
  aria($('activation'),'label',titles[depth]+'的第 '+(id+1)+' 个通道。'+desc)
 }
 function paint(i){
  depth=i
  const s=stages[i]
  press('stage',String(i))
  setRange(slider,i,titles[i])
  write($('stage-title'),titles[i]+' · '+s.size+' × '+s.size)
  write($('channels'),'共 '+s.total.toLocaleString('en-US')+' 张')
  all('[data-channel]').forEach((el,j)=>{
   const id=s.channels[j].index
   draw(el.querySelector('canvas'),heatmaps[i][j])
   write(el.querySelector('span'),i===3?labels[id]:'第 '+(id+1)+' 张')
  })
  select(0)
 }
 const timeline=player({button:$('walk'),slider,ms:2350,render:paint,startText:reduced.matches?'到最后':'逐层看',replay:reduced.matches?'回浅层':'重播'})
 connect('stage',v=>timeline.seek(+v))
 connect('channel',v=>{timeline.seek(depth);select(+v)})
}
