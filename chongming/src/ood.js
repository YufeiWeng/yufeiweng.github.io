function lesson(){
 const shapes={
  plus:[[[112,31],[112,193]],[[31,112],[193,112]]],
  cross:[[[35,35],[189,189]],[[189,35],[35,189]]],
  triangle:[[[112,24],[198,194],[26,194],[112,24]]],
  arrow:[[[30,112],[195,112]],[[131,47],[195,112],[131,177]]],
  heart:[[[112,191],[32,100],[30,64],[62,34],[95,41],[112,65],[129,41],[162,34],[194,64],[192,100],[112,191]]],
  star:[[[112,17],[170,195],[19,85],[205,85],[54,195],[112,17]]],
 }
 const run=digitModel(records.shift.weights),buffer=element('canvas')
 buffer.width=buffer.height=224
 function read(img){
  const {scores,rank}=run(img),pick=rank[0]
  return {img,pick,scores,score:scores[pick]}
 }
 function pct(v){
  const rounded=v.toFixed(1)
  if(v>=99.95)return '＞99.9%'
  if([70,90,99].includes(+rounded)&&v<+rounded)return '＜'+Number(rounded)+'%'
  return rounded+'%'
 }
 const symbols=Object.fromEntries(Object.entries(shapes).map(([k,s])=>[k,read(digitInput(s,buffer))]))
 const star=symbols.star
 paper($('star'),star.img,'五角星贴纸')
 prediction('guess',answer=>{
  const prefix=answer==='digit'?'猜对了。':'它没法选「不认识」。'
  write($('guess-note'),prefix+'这颗星被读成了 '+star.pick+'，信心'+(star.score>=99.95?'超过 99.9%':'约为 '+pct(star.score))+'。')
 })
 function result(el,pred){
  el.replaceChildren(element('span','','第一名'),element('b','',pred.pick),element('span','',pct(pred.score)))
 }
 const bars=Array.from({length:10},(_,i)=>{
  const cell=element('div')
  cell.append(element('i'),String(i));$('roster').append(cell)
  return cell
 })
 const names={star:'星星',arrow:'箭头',plus:'加号',heart:'爱心'}
 choose('shape','star',key=>{
  const pred=symbols[key]
  paper($('symbol'),pred.img,names[key])
  result($('top'),pred)
  bars.forEach((bar,i)=>{
   bar.firstChild.style.height=pred.scores[i]+'px'
   bar.classList.toggle('hot',i===pred.pick)
   aria(bar,'label',i+' 得分 '+pct(pred.scores[i]))
  })
  write($('score-note'),'模型选了 '+pred.pick+'。十个选项里没有「'+names[key]+'」。')
 })
 const group=[...records.shift.samples.map(s=>read(shifted(s,0))),...Object.keys(names).map(k=>symbols[k])]
 const cells=group.map((pred,i)=>{
  const card=element('div'),img=element('canvas')
  img.width=img.height=140
  paper(img,pred.img,i<4?'手写数字 '+records.shift.samples[i].label:Object.values(names)[i-4])
  card.append(img,element('b','',pct(pred.score)),element('span'))
  $('cards').append(card)
  return card
 })
 choose('cut',90,key=>{
  let missed=0,stopped=0
  group.forEach(({score},i)=>{
   const pass=score>=+key
   if(pass&&i>=4)missed++
   if(!pass&&i<4)stopped++
   cells[i].classList.toggle('stop',!pass)
   write(cells[i].lastChild,pass?'放行':'拦下')
  })
  write($('miss-note'),'上排有 '+stopped+' 张数字被拦下，下排有 '+missed+' 张贴纸被放行。')
  if(key!=='90')$('miss-take').hidden=false
 })
 const pad=$('pad'),c=ctx('pad'),strokes=[]
 let pointer=null
 c.scale(2,2)
 function paint(){
  c.clearRect(0,0,224,224)
  c.fillStyle='#ffffff18'
  for(let i=1;i<8;i++){c.fillRect(i*28,0,1,224);c.fillRect(0,i*28,224,1)}
  c.strokeStyle='#ffdf98'
  for(const stroke of strokes)drawInk(c,stroke)
 }
 function predict(){
  paint()
  const input=digitInput(strokes,buffer)
  if(!input){
   write($('draw-result'),strokes.length?'笔画太短':'等你落笔')
   write($('pad-note'),strokes.length?'再画长一点。':'画完一笔，松手看结果。')
   return
  }
  const pred=read(input)
  result($('draw-result'),pred)
  write($('pad-note'),(pred.score>=90?'按 90% 的门槛，这张会放行。':'按 90% 的门槛，这张会被拦下。')+'图上真是 '+pred.pick+' 吗？')
 }
 function point(e){return at(e,pad).map(n=>224*n)}
 pad.onpointerdown=e=>{
  if(pointer!==null||e.button!==0)return
  pointer=e.pointerId;pad.setPointerCapture(pointer);strokes.push([point(e)]);paint()
 }
 pad.onpointermove=e=>{
  if(e.pointerId!==pointer)return
  strokes.at(-1).push(point(e));paint()
 }
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
  if(e.pointerId!==pointer)return
  pointer=null;predict()
 }
 connect('pen',key=>{
  pointer=null
  if(key==='undo')strokes.pop()
  else strokes.splice(0,strokes.length,...(shapes[key]||[]))
  predict()
 })
 paint()
}
startReading()
