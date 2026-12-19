const trace=/*findings*/{}
const sites=trace.kept.map(i=>trace.candidates[i])
const letters='ABC'
const gold='#ffdb5f',mint='#6bffdf'
const score=i=>sites[i].score.toFixed(3)
const spacing=[.78125,.78125,1]
const radius=15.48525426/2
const distance=sites.map(({box})=>Math.hypot(...trace.reference.map((v,k)=>((box[k]+box[k+3])/2-v)*spacing[k])))
const referenceLayer=Math.round(trace.reference[2])

function loadViews(){
 const bytes=Uint8Array.from(atob(/*doctorData*/""),s=>s.charCodeAt(0))
 const data=new DataView(bytes.buffer)
 let pos=0
 return trace.views.map(([x,y,z0,z])=>{
  const overview=bytes.subarray(pos,pos+128000)
  pos+=128000
  const hu=new Int16Array(23*6400)
  for(let i=0;i<hu.length;i++,pos+=2)hu[i]=data.getInt16(pos,true)
  return {x,y,z0,z,overview,hu,layer:n=>hu.subarray((n-z0)*6400,(n+1-z0)*6400)}
 })
}
const views=loadViews()
const tone=h=>clamp(Math.round((h+1350)*255/1499),0,255)
function raster(canvas,width,height,values,map=tone){
 const src=document.createElement('canvas')
 src.width=width;src.height=height
 const c=src.getContext('2d'),im=c.createImageData(width,height)
 for(let i=0;i<values.length;i++){
  const v=map(values[i])
  if(typeof v==='number')im.data[4*i]=im.data[4*i+1]=im.data[4*i+2]=v
  else im.data.set(v,4*i)
  im.data[4*i+3]=255
 }
 c.putImageData(im,0,0)
 canvas.getContext('2d').drawImage(src,0,0,canvas.width,canvas.height)
}
function region(canvas,i,z=views[i].z){
 canvas.width=canvas.height=480
 raster(canvas,80,80,views[i].layer(z))
}
function outline(c,x,y,w,h,color,dashed=false){
 c.save()
 if(dashed)c.setLineDash([12,7])
 c.lineWidth=7;c.strokeStyle='#0c1e20c4';c.strokeRect(x,y,w,h)
 c.lineWidth=4;c.strokeStyle=color;c.strokeRect(x,y,w,h)
 c.restore()
}
// Box and point coordinates refer to voxel centers, canvas starts at pixel edges.
function mark(canvas,i,b,color=gold,dashed=false){
 const {x,y,z0}=views[i],s=canvas.width/80
 const coronal=canvas.id==='coronal',t=coronal?canvas.height/23:s
 outline(canvas.getContext('2d'),(b[0]-x+.5)*s,
  (coronal?z0+22.5-b[5]:b[1]-y+.5)*t,(b[3]-b[0])*s,
  (coronal?b[5]-b[2]:b[4]-b[1])*t,color,dashed)
}
function readCT(){
 let i=0,mode='none'
 const slider=$('layer'),patch=$('patch')
 function show(z){
  const {z0,x,y}=views[i],b=sites[i].box
  progress(slider,z+1)
  aria(slider,'valuetext','第 '+(z+1)+' 层')
  $('previous').disabled=z===z0
  $('next').disabled=z===z0+22
  write($('local-layer'),'局部 · 第 '+(z+1)+' 层')
  region(patch,i,z)
  const inside=b[2]<=z&&z<=b[5],matched=distance[i]<radius
  if(mode!=='none'&&inside)mark(patch,i,b)
  let note=mode==='none'?'左图虚线是取景范围。拖动滑块，右图可翻看 23 层。':
    inside?'黄框是三维检测框在这一层的截面，不代表结节轮廓。':'这一层在模型框之外。点「模型框」可回到框的中心层。'
  if(mode==='check'){
   if(matched&&z===referenceLayer){
    const c=ctx('patch')
    c.beginPath();c.arc((trace.reference[0]-x+.5)*6,(trace.reference[1]-y+.5)*6,8,0,Math.PI*2)
    c.fillStyle=mint;c.fill();c.lineWidth=3;c.strokeStyle='#093337';c.stroke()
   }
   note=matched?(z===referenceLayer?'A 与标注匹配。第 41 层最接近标注中心，青点标出它在这层的投影。':
    'A 与标注匹配。青点只标在第 41 层，点「核对标注」可返回。'):
    letters[i]+' 没有匹配的参考标注。仅凭这一点不能判定是误检。'
   if(!inside)note='本层在模型框之外。'+note
  }
  if(i===2)note+='C 的框中心在第 2 层附近，前面只有一层可供模型参考。'
  write($('finding'),note)
  aria(patch,'label',letters[i]+' 处第 '+(z+1)+' 层局部图。'+note)
 }
 function setMode(which){
  mode=which;press('overlay',mode)
  show(mode==='check'&&distance[i]<radius?referenceLayer:mode==='none'?+slider.value-1:views[i].z)
 }
 function select(index){
  i=+index;press('site',String(i))
  const {x,y,z0,z,overview}=views[i]
  raster($('locator'),400,320,overview,v=>v)
  outline(ctx('locator'),2*x,2*y,160,160,'#ffdf78',true)
  write($('fixed-layer'),'定位图固定 · 第 '+(z+1)+' 层')
  slider.min=z0+1;slider.max=z0+23
  slider.value=z+1
  setMode(mode)
 }
 all('[data-site]').forEach((b,j)=>write(b,letters[j]+' · '+score(j)))
 connect('site',select);connect('overlay',setMode)
 slider.oninput=()=>show(+slider.value-1)
 $('previous').onclick=()=>show(+slider.value-2)
 $('next').onclick=()=>show(+slider.value)
 write($('distance'),'本例的参考半径约为 '+radius.toFixed(2)+' 毫米。A、B、C 三个框的中心与参考中心分别相距约 '+distance.map(v=>v.toFixed(2)).join('、')+' 毫米。')
 select(0)
}

function thresholdDemo(){
 const values=views[0].layer(views[0].z)
 region($('original'),0)
 const mask=$('mask')
 mask.width=mask.height=480
 function draw(){
  const cut=+$('cut').value
  progress($('cut'))
  const binary=Uint8Array.from(values,v=>v>=cut?1:0)
  raster(mask,80,80,binary,v=>v?[119,231,202]:[13,39,41])
  write($('hu-cut'),cut+' HU')
  write($('pixels-in'),binary.reduce((a,b)=>a+b,0))
  const stack=[]
  let count=0
  function visit(i){if(binary[i]){binary[i]=0;stack.push(i)}}
  for(let i=0;i<binary.length;i++)if(binary[i]){
   count++;visit(i)
   while(stack.length){
    const j=stack.pop()
    if(j%80)visit(j-1)
    if(j%80<79)visit(j+1)
    visit(j-80);visit(j+80)
   }
  }
  write($('regions'),count)
 }
 $('cut').oninput=draw;draw()
}

function regressionDemo(){
 const v=views[0],cross=new Int16Array(80*23)
 for(let row=0;row<23;row++)cross.set(v.layer(v.z0+22-row).subarray(40*80,41*80),row*80)
 const axial=$('axial'),coronal=$('coronal'),go=$('regress')
 const examples=[0,4,5].map(i=>trace.candidates[i])
 const count=trace.grids.reduce((sum,[x,y,z])=>sum+3*x*y*z,0)
 write($('anchors'),count.toLocaleString('en-US'))
 let seed
 function draw(t){
  const {anchor,box}=examples[seed]
  const b=anchor.map((p,k)=>p+(box[k]-p)*t)
  region(axial,0)
  coronal.width=480;coronal.height=Math.round(23*6/.78125)
  raster(coronal,80,23,cross)
  for(const canvas of [axial,coronal]){
   mark(canvas,0,anchor,mint,true)
   if(t>0)mark(canvas,0,b)
  }
 }
 function choose(index){
  stop('regress')
  seed=+index;press('seed',String(seed))
  go.disabled=false;write(go,'看模型怎样调框')
  write($('regression'),'青色虚线是预设的立体框。看看模型会把它移到哪里。')
  draw(0)
 }
 connect('seed',choose)
 go.onclick=()=>{
  go.disabled=true
  write($('regression'),'用动画连接初始框和预测框。')
  motion('regress',1050,draw,()=>{
   write($('regression'),'黄框是预测位置，检测分数 '+examples[seed].score.toFixed(3)+'。换一个初始框再试试。')
   write(go,'重播调框过程');go.disabled=false
  })
 }
 choose(0)
}

function overlap(a,b){
 const volume=box=>(box[3]-box[0])*(box[4]-box[1])*(box[5]-box[2])
 let intersection=1
 for(let d=0;d<3;d++)intersection*=Math.max(0,Math.min(a[d+3],b[d+3])-Math.max(a[d],b[d]))
 return intersection/(volume(a)+volume(b)-intersection)
}
function trio(id){
 return sites.map((_,i)=>{
  const tile=document.createElement('div'),canvas=document.createElement('canvas'),label=document.createElement('span')
  canvas.setAttribute('role','img')
  tile.append(canvas,label);$(id).append(tile)
  return {canvas,caption(text){
   write(label,letters[i]+' · '+text)
   aria(canvas,'label',letters[i]+' 处局部图，'+text)
  }}
 })
}
function suppress(){
 let remaining=trace.candidates.slice()
 const rounds=[]
 while(remaining.length){
  const best=remaining.shift(),group=[best]
  remaining=remaining.filter(c=>{
   if(overlap(best.box,c.box)<=.22)return true
   group.push(c);return false
  })
  rounds.push(group)
 }
 const panels=trio('clusters')
 // Separate the projected boxes for counting only, after NMS has determined the rounds.
 rounds.forEach((group,i)=>{
  const grid=document.createElement('div')
  grid.className='box-count'
  aria(grid,'hidden',true)
  group.forEach((_,j)=>{
   const box=document.createElement('i')
   box.style.animationDelay=j*36+'ms'
   grid.append(box)
  })
  panels[i].canvas.parentElement.append(grid)
  panels[i].grid=grid
 })
 let step=0
 function show(n){
  step=n
  let dropped=0
  rounds.forEach((group,i)=>{
   const {canvas,caption,grid}=panels[i]
   for(const [j,box] of [...grid.children].entries())box.className=i>=n?'':j?'crossed':'saved'
   region(canvas,i)
   if(i<n){
    dropped+=group.length-1
    mark(canvas,i,group[0].box);caption(group.length+' → 1 框')
   }else{
    for(const item of group)mark(canvas,i,item.box,'#6bffdfae',true)
    caption(group.length+' 框')
   }
  })
  const left=trace.candidates.length-n-dropped
  write($('kept'),n);write($('removed'),dropped);write($('pending'),left)
  $('restart').disabled=$('prev-round').disabled=!n
  $('step').disabled=!left
  write($('step'),left?'第 '+(n+1)+' 轮 · 看 '+letters[n]:'去重完成')
  const result=n?letters[n-1]+' 处保留 1 个框（'+score(n-1)+'），划掉 '+(rounds[n-1].length-1)+' 个。':
   left+' 个框里，得分最高的在 A（'+score(0)+'）。'
  const note=[
   '第一轮，B 和 C 的框也会被划掉吗？',
   'B、C 的框与黄框不重叠。剩下的最高分在 B。',
   '剩下的 '+left+' 个框都在 C。',
   'A、B、C 各留 1 个框。'
  ]
  write($('nms-note'),result+'\n'+note[n])
 }
 const other=trace.candidates[4]
 write($('iou-example'),'第 03 节中，初始框 1 和初始框 2 调整后得到的两个预测框，交并比约为 '+overlap(sites[0].box,other.box).toFixed(2)+'，超过了 0.22。第一轮留下得分 '+score(0)+' 的框，划掉得分 '+other.score.toFixed(3)+' 的框。B 处得分 '+score(1)+' 的框虽然分数更低，却和留下的框没有重叠，所以能进入下一轮。')
 $('prev-round').onclick=()=>show(step-1)
 $('restart').onclick=()=>show(0);$('step').onclick=()=>show(step+1)
 show(0)
}
function review(){
 const panels=trio('visible-boxes'),slider=$('limit')
 function display(v){
  const min=+v
  progress(slider,min);press('min',String(min));write($('limit-value'),min.toFixed(2))
  let count=0
  panels.forEach(({canvas,caption},i)=>{
   const visible=sites[i].score>=min
   region(canvas,i)
   if(visible){mark(canvas,i,sites[i].box);count++}
   caption(score(i)+(visible?' 显示':' 隐藏'))
  })
  write($('review-note'),[
   '所有框都已隐藏。连有参考标注的 A 也低于当前门槛。',
   '只显示 A。B 和 C 没有匹配标注，仅凭这一点无法确定它们是否都是误检。',
   '只显示 A 和 B。C 的分数低于当前门槛。',
   '显示全部 3 个框。拖动门槛，看哪处提示先消失。'
  ][count])
 }
 connect('min',display);slider.oninput=()=>display(slider.value)
 display(.02)
}

navigation()
readCT()
thresholdDemo()
regressionDemo()
suppress()
review()
function openSection(){
 const target=$(location.hash.slice(1))
 if(target===$('sources'))target.open=true
 if(target?.matches('section,details'))target.scrollIntoView()
}
openSection()
addEventListener('hashchange',openSection)
all('a[href="#sources"]').forEach(a=>a.onclick=()=>{$('sources').open=true})
document.body.dataset.ready='1'
