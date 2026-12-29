function lesson(){
 const {samples,maximum}=records.adversarial
 const run=digitModel(records.shift.weights)
 const first=samples[0],base=atob(first.pixels)
 const deltas=first.runs.map(r=>Int8Array.from(atob(r.changes),c=>c.charCodeAt(0)-maximum))
 function draw(id,kind,step,description){
  const img=Float32Array.from(deltas[kind],(d,i)=>(base.charCodeAt(i)+d*step/maximum)/255)
  paper($(id),img,description)
  return run(img)
 }
 const before=draw('plain',0,0,'手写的 7')
 const after=draw('touched',0,8,'每格最多改动 8 级的手写单')
 const answers=figures('answers',[['原图读成'],['改后读成','warn']])
 prediction('equal',v=>{
  answers(before.rank[0],after.rank[0])
  write($('equal-note'),(v==='no'?'猜中了。':'模型改口了。')+'它把原来的 7 读成了 1。究竟动了哪里？')
 })
 const counts=figures('counts',[['调亮'],['调暗'],['没动']])
 rangeControl('strength',showChanges)
 function showChanges(step){
  const result=draw('preview',0,step,'手写单，每格最多改 '+step+' 级')
  const c=ctx('delta')
  c.fillStyle='#153940';c.fillRect(0,0,280,280)
  let up=0,down=0
  deltas[0].forEach((d,i)=>{
   if(!d||!step)return
   if(d>0)up++;else down++
   c.fillStyle=d>0?'#ffc16c':'#68caff'
   c.globalAlpha=.4+.6*Math.abs(d)*step/(maximum*maximum)
   c.fillRect(i%28*10+1,Math.floor(i/28)*10+1,8,8)
  })
  c.globalAlpha=1
  aria(c.canvas,'label','调亮 '+up+' 格，调暗 '+down+' 格')
  write($('strength-val'),step+' 级')
  counts(up,down,784-up-down)
  write($('delta-note'),!step?'现在是原图，模型读成 7。':result.rank[0]===7?'模型仍读成 7。':'模型把 7 读成了 '+result.rank[0]+'。')
 }
 const boundary=r=>r.top.findIndex(n=>n!==first.label)
 const point=boundary(first.runs[0])
 const adjust=rangeControl('amount',step=>{
  write($('amount-val'),step+' 级')
  const bars=$('probabilities')
  bars.replaceChildren()
  ;['按方向改','打乱位置'].forEach((key,k)=>{
   const result=draw(k?'randomized':'guided',k,step,key+'，每格最多改 '+step+' 级')
   const score=result.scores[first.label]
   const row=rowMeter(bars,key,score.toFixed(1)+'%',score)
   row.classList.toggle('hot',result.rank[0]!==first.label)
   write($(k?'right-pick':'left-pick'),'读成 '+result.rank[0])
  })
  write($('shuffle-note'),!step?'还没改动。两边都读成 7。':step<point?'两边还都读成 7。继续增加改动。':
   step===point?'从 5 级到 6 级，左图的第一名从 7 变成了 1。右图仍读成 7。':'同样的改动量，左图读成 1，右图仍读成 7。')
 })
 $('crossing').onclick=()=>adjust(point)
 $('clear').onclick=()=>adjust(0)
 choose('sample',0,key=>{
  const sample=samples[key]
  paper($('hand'),digitPixels(sample.pixels),'原图，手写数字 '+sample.label)
  write($('hand-note'),'原图写的是 '+sample.label)
  const changes=sample.runs.map((r,k)=>{
   const firstChange=r.top.findIndex(n=>n!==sample.label)
   const strip=$(k?'random-trail':'guided-trail')
   const cells=element('div','steps')
   r.top.forEach((digit,i)=>{
    const cell=element('span',digit===sample.label?'':'miss',String(digit))
    cell.title='最多改 '+i+' 级，读成 '+digit
    cells.append(cell)
   })
   strip.replaceChildren(element('span','',k?'打乱位置':'按方向改'),cells)
   return firstChange
  })
  write($('repeat-note'),'按方向改，每格最多改 '+changes[0]+' 级时，模型第一次读错。'+(changes[1]<0?'打乱后，这 17 档都读对了。':'打乱后，每格最多改 '+changes[1]+' 级时也读错了。'))
 })
}
startReading()
