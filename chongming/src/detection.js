// Coordinates stay in the original image. The canvas is scaled only for display.
const measurements=/*measurements*/{}
const {width:gw,height:gh,candidates}=measurements
const gold='#ffdf63',mint='#6df3d5',shadow='#161908bd'
const score=d=>(d.score*100).toFixed(1)
const names=['橘猫','灰白猫','黑白猫']
const which=d=>Math.floor((d.box[0]+d.box[2])*1.5/gw)
const gardenImage=new Image()
function iou(a,b){
 const area=r=>(r[2]-r[0])*(r[3]-r[1])
 const overlap=[0,1].reduce((n,i)=>n*Math.max(0,Math.min(a[i+2],b[i+2])-Math.max(a[i],b[i])),1)
 return overlap/(area(a)+area(b)-overlap)
}
// The detections from each input are already ordered by descending score.
function rounds(data,min){
 let rest=data.filter(d=>d.score*100>=min)
 const steps=[{kept:[],rest,removed:[]}]
 while(rest.length){
  const [winner,...others]=rest,removed=[]
  rest=[]
  for(const d of others)(iou(winner.box,d.box)>.5?removed:rest).push(d)
  steps.push({kept:steps.at(-1).kept.concat(winner),rest,removed})
 }
 return steps
}
const steps=rounds(candidates,25)
const winners=steps.at(-1).kept
function background(id){
 const c=ctx(id)
 c.setTransform(c.canvas.width/gw,0,0,c.canvas.height/gh,0,0)
 c.drawImage(gardenImage,0,0)
 return c
}
function frame(c,box,color=gold,wide=8,dashed=false){
 const [x,y,r,b]=box
 c.save()
 if(dashed)c.setLineDash([22,14])
 c.lineWidth=wide+5;c.strokeStyle=shadow;c.strokeRect(x,y,r-x,b-y)
 c.lineWidth=wide;c.strokeStyle=color;c.strokeRect(x,y,r-x,b-y)
 c.restore()
}
function result(c,d){
 const [x,y]=d.box
 frame(c,d.box)
 c.save()
 const size=clamp(Math.round(13*gw/c.canvas.clientWidth),39,64)
 c.font='bold '+size+'px sans-serif'
 const txt=score(d),w=c.measureText(txt).width+size*.62,h=size*1.46
 c.fillStyle=gold;c.fillRect(x-4,y-h-1,w,h)
 c.fillStyle='#252213';c.fillText(txt,x+size*.23,y-size*.42)
 c.restore()
}
function opening(){
 const slider=$('threshold')
 function change(t){
  const picked=rounds(candidates,t).at(-1).kept
  const c=background('garden')
  for(const d of picked)result(c,d)
  setRange(slider,t,t+' 分');press('cut',String(t));write($('cut'),t+' 分')
  const note=['连最高分的灰白猫也没过门槛。','只剩下台阶上的灰白猫。','橘猫得了 '+score(winners[2])+' 分，差一点。','左边的橘猫也过了门槛。']
  write($('found'),'留下 '+picked.length+' 个框。'+note[picked.length])
 }
 slider.oninput=()=>change(+slider.value)
 connect('cut',t=>change(+t));change(+slider.value)
}
function drawBox(){
 const el=$('draw-box'),ref=winners.find(d=>which(d)===0).box
 const start=[132,193,560,607]
 let box,gesture,compare
 function paint(){
  const c=background('draw-box')
  const [x,y,r,b]=box
  if(compare)frame(c,ref,mint,9,true)
  frame(c,box)
  for(const [u,v] of [[x,y],[r,b]]){
   c.beginPath();c.arc(u,v,clamp(10*gw/el.clientWidth,23,46),0,Math.PI*2)
   c.fillStyle=gold;c.fill();c.lineWidth=6;c.strokeStyle='#42361f';c.stroke()
  }
  write($('corner'),'左上角 ('+x+', '+y+')')
  write($('dimensions'),'宽 '+(r-x)+' × 高 '+(b-y)+' 像素')
  write($('drawing-note'),compare?'黄框是你画的，绿色虚线是模型画的。重叠比例 '+Math.round(iou(box,ref)*100)+'%。':'从图片左上角数，向右 '+x+' 格，向下 '+y+' 格。')
  aria($('compare-box'),'pressed',compare)
  write($('compare-box'),compare?'收起对照':'对照模型')
 }
 function adjust(base,part,dx,dy){
  const [x,y,r,b]=base
  if(part===0)box=[clamp(x+dx,0,r-92),clamp(y+dy,0,b-92),r,b]
  else if(part===1)box=[x,y,clamp(r+dx,x+92,gw),clamp(b+dy,y+92,gh)]
  else{
   const tx=clamp(dx,-x,gw-r),ty=clamp(dy,-y,gh-b)
   box=[x+tx,y+ty,r+tx,b+ty]
  }
  paint()
 }
 const pos=e=>at(e,el).map((n,i)=>Math.round(n*(i?gh:gw)))
 el.onpointerdown=e=>{
  if(gesture||e.button!==0)return
  const [x,y]=pos(e),[l,t,r,b]=box
  const left=Math.hypot(l-x,t-y),right=Math.hypot(r-x,b-y)
  const handle=Math.min(left,right)<24*gw/el.clientWidth
  if(!handle&&(x<l||x>r||y<t||y>b))adjust(box,2,x-Math.round((l+r)/2),y-Math.round((t+b)/2))
  gesture={id:e.pointerId,base:box,x,y,part:handle?(left<right?0:1):2}
  el.setPointerCapture(e.pointerId)
 }
 el.onpointermove=e=>{
  if(gesture?.id!==e.pointerId)return
  const [x,y]=pos(e)
  adjust(gesture.base,gesture.part,x-gesture.x,y-gesture.y)
 }
 el.onlostpointercapture=el.onpointerup=el.onpointercancel=e=>{if(e.pointerId===gesture?.id)gesture=null}
 el.onkeydown=e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(!delta)return
  e.preventDefault()
  adjust(box,e.altKey?0:e.shiftKey?1:2,delta[0]*8,delta[1]*8)
 }
 $('compare-box').onclick=()=>{compare=!compare;paint()}
 $('reset-box').onclick=()=>{box=start;compare=false;paint()}
 $('reset-box').onclick()
}
function proposals(){
 const slider=$('proposal-step')
 let cat=1,list=steps[0].rest.filter(d=>which(d)===cat)
 function paint(n){
  setRange(slider,n,n+' 个框')
  const c=ctx('proposals')
  const [l,t,r,b]=list[0].box
  const width=Math.max((r-l)*1.45,(b-t)*1.87,730),height=width*gh/gw
  const x=clamp((l+r-width)/2,0,gw-width),y=clamp((t+b-height)/2,0,gh-height)
  const scale=c.canvas.width/width
  c.setTransform(scale,0,0,scale,-x*scale,-y*scale)
  c.drawImage(gardenImage,0,0)
  c.fillStyle='#0d181c50';c.fillRect(0,0,gw,gh)
  const point=d=>d.cell.map((v,i)=>(v+.5)*d.stride*([gw,gh][i]/measurements.scaled[i]))
  const active=list[Math.max(0,n-1)],unit=width/gw
  if(n){
   list.slice(0,n-1).forEach(d=>frame(c,d.box,'#fffdf5',4*unit))
   frame(c,active.box,gold,8*unit)
   const [a,b,r,s]=active.box
   c.beginPath();c.moveTo(a,b);c.lineTo(...point(active));c.lineTo(r,s)
   c.setLineDash([10*unit,9*unit]);c.lineWidth=4*unit;c.strokeStyle=gold;c.stroke();c.setLineDash([])
  }
  // Only mark actual prediction sites. The points may be on different maps.
  function dot(d,fill,r){
   c.beginPath();c.arc(...point(d),r*unit,0,Math.PI*2)
   c.strokeStyle='#131c24';c.lineWidth=5*unit;c.stroke()
   c.fillStyle=fill;c.fill()
  }
  list.forEach((d,i)=>dot(d,i<n?mint:'#fff',10))
  dot(active,gold,17)
  const note=!n?'黄点标出特征图上的一个位置。把「逐个看」滑块向右拖一格，看看这个位置给出的框。':
   n===list.length?'同一只'+names[cat]+'，有 '+n+' 个候选框。后面要把重复的去掉。':
   '第 '+n+' / '+list.length+' 个位置给出黄框，得 '+score(list[n-1])+' 分。'+(n>1?'白框是前面的位置给出的。':'')
  write($('proposal-note'),note)
 }
 const play=player({button:$('proposal-play'),slider,render:paint,ms:650,startText:reduced.matches?'看结果':'播放',replay:reduced.matches?'回起点':'重播'})
 function select(k){
  cat=+k;press('cat',k)
  list=steps[0].rest.filter(d=>which(d)===cat)
  const d=list[0]
  write($('score-formula'),d.obj.toFixed(4)+' × '+d.cat.toFixed(4)+' × 100 ≈ '+score(d)+' 分')
  slider.max=list.length;play.seek(0)
 }
 connect('cat',select);select('1')
}
function overlap(){
 const slider=$('offset'),el=$('squares')
 function paint(v){
  const c=ctx('squares'),s=96,l=48,t=57
  const both=Math.max(0,4-v)*4,total=32-both
  setRange(slider,v,v+' 格')
  c.clearRect(0,0,960,500)
  for(let j=0;j<4;j++)for(let i=0;i<9;i++){
   const a=i<4,b=i>=v&&i<v+4
   c.fillStyle=a&&b?'#f5bd59':a?'#e99979':b?'#88c1d9':'#8d948526'
   c.fillRect(l+i*s+4,t+j*s+4,s-8,s-8)
  }
  c.lineWidth=8;c.strokeStyle='#b3422d';c.strokeRect(l-8,t-8,4*s+16,4*s+16)
  c.setLineDash([20,8]);c.strokeStyle='#195b85';c.strokeRect(l+v*s,t,4*s,4*s);c.setLineDash([])
  write($('shared'),both+' 格');write($('union'),total+' 格')
  write($('gap'),v+' 格')
  const ratio=both/total*100
  write($('iou'),both+' ÷ '+total+(Number.isInteger(ratio)?' = ':' ≈ ')+Math.round(ratio)+'%')
  write($('sum'),'16 + 16 − '+both+' = '+total+' 格。共同盖住的只算一遍。')
 }
 slider.oninput=()=>paint(+slider.value)
 const move=e=>paint(clamp(Math.round(at(e,el)[0]*10-2.5),0,5))
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);move(e)}
 el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))move(e)}
 paint(+slider.value)
}
function deduplicate(){
 let index=0
 function change(i){
  index=i
  const c=background('groups'),{kept,rest,removed}=steps[i],last=kept.at(-1)
  for(const d of rest)frame(c,d.box,'#fffef3d6',3.5)
  for(const d of kept)result(c,d)
  write($('kept'),kept.length);write($('pending'),rest.length)
  write($('dropped'),steps[0].rest.length-rest.length-kept.length)
  $('nms-back').disabled=i===0
  write($('nms-next'),rest.length?'留一个框':'重来')
  write($('nms-note'),last?'这一轮留下了'+names[which(last)]+'得分最高的框（'+score(last)+' 分），去掉了 '+removed.length+' 个重复框。'+(rest.length?'':'现在每只猫各有一个框。'):'30 个白框挤在一起，有的几乎完全重合。')
 }
 $('nms-back').onclick=()=>change(Math.max(index-1,0))
 $('nms-next').onclick=()=>change((index+1)%steps.length)
 change(0)
}
function curtain(){
 const slider=$('cover')
 function paint(n){
  const [x,...list]=n?measurements.curtain[n-1]:[gw]
  const a=n?list.map(([score,...box])=>({score,box})):candidates
  const found=rounds(a,60).at(-1).kept,kitten=a.find(d=>which(d)===2&&d.score>=.05)
  const c=background('screen')
  c.fillStyle='#808080';c.fillRect(x,0,gw-x,gh)
  found.forEach(d=>result(c,d))
  setRange(slider,n,'遮住右侧 '+(gw-x)+' 像素');press('hide',String(n))
  const detail=ctx('kitten')
  detail.drawImage(gardenImage,1092,361,354,274,0,0,354,274)
  detail.fillStyle='#808080';detail.fillRect(x-1092,0,354,274)
  const meter=document.querySelector('.score-meter')
  meter.style.setProperty('--percent',(kitten?kitten.score*100:0)+'%')
  meter.classList.toggle('low',!kitten||kitten.score<.6)
  write($('kitten-score'),kitten?score(kitten)+' 分':'低于 5 分')
  write($('cover-note'),kitten&&kitten.score>=.6?'达到 60 分，保留框。':'没到 60 分，框消失了。')
 }
 const play=player({button:$('cover-play'),slider,render:paint,ms:135,startText:reduced.matches?'看结果':'播放',replay:reduced.matches?'回起点':'重播'})
 connect('hide',n=>play.seek(+n))
}
async function startDetection(){
 navigation()
 gardenImage.src=media.courtyard
 await gardenImage.decode()
 opening();drawBox();proposals();overlap();deduplicate();curtain()
 const target=$(location.hash.slice(1))
 if(target?.matches('section'))target.scrollIntoView()
 document.body.dataset.ready='1'
}
startDetection()
