'use strict'
const cheek={x:134,y:169},targets=[cheek,whisker]
const gold='#ffda63',jade='#9ef2dc',night='#162c36'
let field,lines
const offset=({x,y})=>y*W+x
const edgeValue=({x,y})=>{
 const p=y*W+x,g=field.data
 return Math.abs(g[p]*4-g[p-1]-g[p+1]-g[p-W]-g[p+W])
}
const squareGray=n=>'rgb('+n+','+n+','+n+')'
function box(c,x,y,w,h,color=gold,stroke=3){
 for(const [s,l] of [[night,stroke+3],[color,stroke]]){
  c.lineWidth=l;c.strokeStyle=s;c.strokeRect(x,y,w,h)
 }
}
function patch(c,point,w,h){
 const {width,height}=c.canvas
 c.imageSmoothingEnabled=false
 c.drawImage(source,point.x-(w-1)/2,point.y-(h-1)/2,w,h,0,0,width,height)
}
function opening(){
 const c=ctx('portrait'),slider=$('width')
 const pair=[ctx('detail-a'),ctx('detail-b')]
 for(const [i,p] of targets.entries())write($(i?'edge-b':'edge-a'),edgeValue(p))
 function paint(step){
  const w=1+2*step,h=Math.max(1,Math.round(step*160/540)*2+1)
  setRange(slider,step,w+' 格');write($('width-out'),w+' 格')
  c.drawImage(source,0,0,896,576)
  for(const [i,p] of targets.entries()){
   const color=i?gold:jade,cx=2*p.x+1,cy=2*p.y+1
   const left=cx-w,labelX=Math.min(left-49,cx-95),labelY=cy+(i?25:-25)
   c.lineJoin='round'
   for(const [stroke,size] of [[night,6],[color,3]]){
    c.strokeStyle=stroke;c.lineWidth=size
    c.beginPath();c.moveTo(left,cy);c.lineTo(left-12,cy);c.lineTo(left-37,labelY);c.lineTo(labelX,labelY);c.stroke()
   }
   c.beginPath();c.arc(labelX,labelY,23,0,2*Math.PI)
   c.fillStyle=color;c.fill();c.lineWidth=3;c.strokeStyle=night;c.stroke()
   c.fillStyle=night;c.textAlign='center';c.textBaseline='middle'
   c.font='bold 27px sans-serif';c.fillText(i?'乙':'甲',labelX,labelY+1)
   box(c,cx-Math.max(6,w),cy-Math.max(6,h),2*Math.max(6,w),2*Math.max(6,h),color,3)
   const d=pair[i]
   patch(d,p,w,h)
   if(w>1){
    // Frame the selected pixel without covering the line with a solid mark.
    const radius=Math.max(8,Math.min(72,260/w))
    box(d,270-radius,80-radius,2*radius,2*radius,color,3)
   }
  }
  write($('zoom-note'),step===0?'两格颜色不同，81 衡量的是明暗变化。':step<10?'往右拖，多看几格。':'甲是脸颊上的短毛，乙的白线一直伸向左边。')
 }
 player({button:$('zoom-play'),slider,render:paint,ms:115,startText:'拉远看看',replay:reduced.matches?'只看一格':'重播',auto:true})
}
function compareAcross(){
 const picks={hair:whisker,cheek,near:{x:whisker.x,y:whisker.y-1}}
 const c=ctx('triptych')
 function show(key){
  const p=picks[key],i=offset(p)
  const sample=[field.data[i-W],field.data[i],field.data[i+W]]
  press('pick',key)
  const w=47,h=15
  patch(c,p,w,h)
  c.fillStyle='#07172e29';c.fillRect(0,0,940,300)
  c.drawImage(source,p.x,p.y-1,1,3,460,120,20,60)
  box(c,460,120,20,60,'#fffdf8',3)
  box(c,460,140,20,20,gold,3)
  for(const [j,id] of ['upper','middle','lower'].entries()){
   const cell=$(id),v=sample[j]
   cell.style.background=squareGray(v);cell.style.color=v>=118?'#101313':'#fff'
   write(cell,v)
  }
  for(const [id,n] of [['gap-top',sample[0]],['gap-bottom',sample[2]]]){
   const delta=sample[1]-n
   $(id).classList.toggle('yes',delta>=gap)
   write($(id),sample[1]+' − '+n+' = '+(delta<0?'−'+(-delta):delta)+(delta>=gap?' ✓':' ×'))
  }
  write($('triplet-note'),lines.hits[i]?'中间比上下两格都至少亮 15，记下'+(key==='hair'?'乙':'甲')+'这一格。':'下面的 163 比中间的 119 还亮。这一格不记。')
 }
 connect('pick',show);show('hair')
}
function countAlong(){
 const slider=$('trace'),button=$('trace-step'),draw=[ctx('row-a'),ctx('row-b')]
 const limits=targets.map(p=>[-1,1].map(dir=>{
  let span=1
  while(lines.hits[offset(p)+dir*span])span++
  return span
 }))
 const end=Math.max(...limits.flat())
 slider.max=end
 function paint(step){
  setRange(slider,step,'往两边各检查 '+step+' 格')
  const counts=[]
  for(const [j,p] of targets.entries()){
   const c=draw[j],left=limits[j][0],right=limits[j][1]
   const n=1+Math.min(left-1,step)+Math.min(right-1,step)
   counts.push(n)
   patch(c,p,17,5)
   c.fillStyle='#07182857';c.fillRect(0,0,918,270)
   for(let x=0;x<17;x++){
    const d=x-8,dist=Math.abs(d),stop=d<0?left:right,px=x*54
    const visited=dist<=step&&dist<=stop
    c.fillStyle=visited?(dist===stop?'#993324':gold):'#08121c44'
    c.fillRect(px+1,109,52,52)
    c.strokeStyle='#fffdf798';c.lineWidth=1.6;c.strokeRect(px+1,109,52,52)
    if(!visited)continue
    if(dist===stop){
     c.lineWidth=5;c.strokeStyle='#fffef7'
     c.beginPath();c.moveTo(px+15,123);c.lineTo(px+39,147);c.moveTo(px+15,147);c.lineTo(px+39,123);c.stroke()
    }else{
     c.fillStyle=night;c.beginPath();c.arc(px+27,135,d===0?9:5,0,Math.PI*2);c.fill()
    }
    if(step&&dist===step&&step<end)box(c,px+2,56,50,158,'#fffef4',3)
   }
   // The center mark is fixed so the two rows never appear to slide.
   c.fillStyle='#fffefa';c.beginPath();c.moveTo(445,75);c.lineTo(473,75);c.lineTo(459,94);c.fill()
   write($(j?'length-b':'length-a'),n+' 格')
   aria(c.canvas,'label',(j?'乙':'甲')+'处，已连成 '+n+' 格。点按或按左右键核对每一列。')
  }
  write(button,step===end?'回起点':'下一步')
  write($('trace-note'),step===0?'从正中的亮点开始。点任一格，也能核对数字。':step===end?'甲只连了 '+counts[0]+' 格，乙连了 '+counts[1]+' 格。点红叉，看看为什么停下。':
   step>=Math.max(...limits[0])?'甲的两头都停了，乙还在延伸。':'甲的左边先停下，右边还能接着数。')
 }
 const timeline=player({button:$('trace-play'),slider,render:paint,ms:800,startText:reduced.matches?'看结果':'开始数',replay:reduced.matches?'只看起点':'重播'})
 button.onclick=()=>timeline.seek(+slider.value===end?0:+slider.value+1)
 draw.forEach((c,j)=>{
  let col=8
  function inspect(x){
   col=clamp(x,0,16)
   timeline.seek(+slider.value)
   const i=offset(targets[j])+col-8,g=field.data,mid=g[i],high=Math.max(g[i-W],g[i+W])
   box(c,col*54+3,56,48,158,jade,4)
   const line=(j?'乙':'甲')+' · 上 '+g[i-W]+'，中 '+mid+'，下 '+g[i+W]+'。'
   const why=mid<high?'上下两格中，至少有一格比中间亮。':mid===high?'中间和一侧一样亮。':
    lines.hits[i]?'两边都至少暗 15，够亮。':'有一边只暗了 '+(mid-high)+'，差不到 15。'
   write($('trace-note'),line+why)
  }
  c.canvas.onclick=e=>inspect(Math.floor(at(e,c.canvas)[0]*17))
  c.canvas.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','Enter',' '].includes(e.key))return
   e.preventDefault();inspect(col+(arrows[e.key]?.[0]||0))
  }
 })
}
function findInPhoto(){
 const slider=$('minimum'),overview=ctx('map-image'),detail=ctx('map-patch')
 const locations={hair:whisker,brow:{x:119,y:61},faint:{x:60,y:270}}
 const layer=document.createElement('canvas')
 layer.width=2*W;layer.height=2*H
 const bg=layer.getContext('2d')
 let selected=whisker,mode='mix',minimum,kept
 function choose(p){
  selected=p
  const {x,y}=p,i=offset(p)
  const place=Object.keys(locations).find(k=>offset(locations[k])===i)
  press('spot',place||'')
  const left=clamp(x-30,0,W-61),top=clamp(y-9,0,H-19)
  overview.drawImage(layer,0,0)
  box(overview,left*2,top*2,122,38,jade,3)
  detail.imageSmoothingEnabled=false
  detail.drawImage(source,left,top,61,19,0,0,854,266)
  if(mode==='marks'){detail.fillStyle=night;detail.fillRect(0,0,854,266)}
  if(mode!=='source'){
   detail.fillStyle=gold
   for(let j=0;j<19;j++)for(let k=0;k<61;k++){
    if(lines.lengths[(top+j)*W+left+k]>=minimum)detail.fillRect(k*14,j*14,14,14)
   }
  }
  box(detail,(x-left)*14-3,(y-top)*14-3,20,20,jade,3)
  const n=lines.lengths[i]
  let note
  if(y===0||y===H-1)note='这里少了一侧的邻居，我们跳过这一行。'
  else if(place==='faint')note='这里也有胡须，但中间只比下面亮 '+(field.data[i]-field.data[i+W])+'。第一步就漏掉了。'
  else if(!n)note='这格没比上下两格都亮出 15，第一步就没选中。'
  else if(n<minimum)note='这一段连了 '+n+' 格，没到 '+minimum+' 格。'+(place==='hair'?'真的胡须也会漏掉。':'')
  else if(place==='brow')note='额头的毛也连了 '+n+' 格，被这条规则选中了。'
  else note=(place==='hair'?'白胡须上这段':'这里')+'连了 '+n+' 格，达到 '+minimum+' 格的要求。'
  write($('map-note'),note)
  const label='第 '+(y+1)+' 行第 '+(x+1)+' 列，'+note
  aria(detail.canvas,'label',label)
  aria(overview.canvas,'label',label+'点照片或按方向键换位置')
 }
 function redraw(){
  minimum=+slider.value
  setRange(slider,minimum,minimum+' 格');write($('minimum-out'),minimum)
  kept=lines.runs.filter(r=>r.size>=minimum)
  write($('count'),kept.length)
  bg.fillStyle=night;bg.fillRect(0,0,896,576)
  if(mode!=='marks'){
   bg.globalAlpha=mode==='mix'?.56:1
   bg.drawImage(source,0,0,896,576);bg.globalAlpha=1
  }
  if(mode!=='source'){
   bg.fillStyle=gold
   for(const r of kept)bg.fillRect(2*r.x-1,2*r.y-1.5,r.size*2+2,5)
  }
  press('map',mode)
  choose(selected)
 }
 connect('map',m=>{mode=m;redraw()})
 connect('spot',name=>choose(locations[name]))
 slider.oninput=()=>{if(mode==='source')mode='mix';redraw()}
 const el=overview.canvas
 function point(e){
  const [u,v]=at(e,el)
  choose({x:clamp(Math.floor(u*W),0,W-1),y:clamp(Math.floor(v*H),0,H-1)})
 }
 el.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  el.setPointerCapture(e.pointerId);point(e)
 }
 el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))point(e)}
 el.onkeydown=e=>{
  const dir=arrows[e.key]
  if(!dir)return
  e.preventDefault()
  choose({x:clamp(selected.x+dir[0],0,W-1),y:clamp(selected.y+dir[1],0,H-1)})
 }
 redraw()
}
const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
function orientation(){
 const phone=ctx('turn-photo'),detail=ctx('turn-patch')
 const r=10,n=2*r+1,original=centeredCrop(field,whisker.x,whisker.y,r)
 phone.drawImage(source,0,0)
 box(phone,whisker.x-r,whisker.y-r,n,n,gold,2)
 let turned=false,direction='h'
 function draw(){
  const crop=turned?turnRight(original):original
  const horizontal=direction==='h',along=horizontal?1:n,index=r*n+r
  const hit=runsOf(crop,horizontal?1:0,horizontal?0:1)
  const length=hit.lengths[index]
  const match=new Set()
  if(length){
   for(const sign of [-1,1]){
    for(let t=0;t<=r&&hit.hits[index+sign*t*along];t++)match.add(index+sign*t*along)
   }
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const pos=y*n+x
   detail.fillStyle=match.has(pos)?gold:squareGray(crop.data[pos])
   detail.fillRect(20*x,20*y,20,20)
  }
  const p=detail
  p.save();p.translate(210,210)
  if(!horizontal)p.rotate(Math.PI/2)
  for(const [color,weight] of [[night,8],[jade,4]]){
   p.strokeStyle=color;p.lineWidth=weight;p.lineCap='round';p.lineJoin='round'
   for(const side of [1,-1]){
    p.beginPath();p.moveTo(114*side,0);p.lineTo(172*side,0)
    p.moveTo(151*side,-19);p.lineTo(172*side,0);p.lineTo(151*side,19);p.stroke()
   }
  }
  p.restore()
  box(p,199,199,22,22,jade,3)
  $('turn').classList.toggle('turned',turned)
  press('axis',direction);aria($('rotate'),'pressed',turned)
  write($('rotate'),turned?'转回去':'转 90°')
  const note=(horizontal?'横着':'竖着')+'找到 '+length+' 格。'+(length?'同一个方向，亮点就能连起来。':'白线现在是'+(turned?'竖':'横')+'的，换个方向找找看。')
  write($('turn-note'),note)
  aria(p.canvas,'label',note)
 }
 $('rotate').onclick=()=>{turned=!turned;draw()}
 connect('axis',v=>{direction=v;draw()})
 draw()
}
async function features(){
 navigation()
 const cat=new Image()
 cat.src=media['cat-reference'];await cat.decode()
 source=document.createElement('canvas');source.width=W;source.height=H
 const c=source.getContext('2d')
 c.drawImage(cat,0,0)
 const data=c.getImageData(0,0,W,H).data
 field={w:W,h:H,data:differenceMap(data,W,H).gray}
 lines=runsOf(field,1,0)
 opening();compareAcross();countAlong();findInPhoto();orientation();drawingPad();story()
 const el=$(location.hash.slice(1))
 if(el?.matches('section'))el.scrollIntoView()
 document.body.dataset.ready='1'
}
