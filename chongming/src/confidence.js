function lesson(){
 const {shift,confidence}=records
 const {offset,first,second,marks}=confidence
 const run=digitModel(shift.weights),seven=shift.samples[0]
 const percent=x=>x.toFixed(1)+'%'
 const rate=g=>100*g.correct/g.n
 const fraction=g=>g.correct+' ÷ '+g.n+' ≈ '+percent(rate(g))
 function meter(parent,label,tone){
  const row=rowMeter($(parent),label,'',0)
  row.classList.add(tone)
  return (value,label)=>{
   row.querySelector('i').style.width=(value??0)+'%'
   write(row.querySelector('b'),label??(value==null?'？':percent(value)))
  }
 }

 // Use the very same 28 × 28 input on the shipping label and in the CNN.
 const ink=shifted(seven,offset),prediction=run(ink),answer=prediction.rank[0]
 const c=ctx('slip')
 c.fillStyle='#21313a'
 ink.forEach((v,i)=>{c.globalAlpha=v;c.fillRect(i%28*10,Math.floor(i/28)*10,10,10)})
 c.globalAlpha=1
 connect('chute',v=>{
  press('chute',v)
  const lead=v==='unsure'?'你想再核对一下。':+v===seven.label?'你读对了。':'你和机器选了一样的出口。'
  write($('answer'),lead+'原图标的是 '+seven.label+'，模型却读成了 '+answer+'，还给出了 '+percent(prediction.scores[answer])+' 的信心。')
 })

 const read7=meter('parts','数字 7','seven')
 const read5=meter('parts','数字 5','five')
 const rest=meter('parts','其余八个','other')
 const tiny=n=>n<.05?'＜0.1%':percent(n)
 const move=rangeControl('distance',dx=>{
  const img=shifted(seven,dx),{scores,rank}=run(img)
  paper($('moving'),img,'手写数字 7，'+offsetLabel(dx))
  write($('distance-val'),offsetLabel(dx))
  write($('chosen'),'模型读成 '+rank[0])
  $('chosen').classList.toggle('incorrect',rank[0]!==seven.label)
  read7(scores[7],tiny(scores[7]));read5(scores[5],tiny(scores[5]))
  const others=100-scores[5]-scores[7]
  rest(others,tiny(others))
  $('next-pixel').disabled=dx===4
  $('center').disabled=!dx
  const reason=['字在正中，模型读对了。','右移一格，7 仍排第一。','右移两格，7 仍排第一。','从这一格开始，模型把 7 读成了 5。','再偏一格，模型对错误答案反而更有把握了。']
  write($('position-note'),reason[dx]+'它给 '+rank[0]+' 的分数是 '+percent(scores[rank[0]])+'。')
 })
 $('center').onclick=()=>move(0)
 $('next-pixel').onclick=()=>move(Math.min(4,Number($('distance').value)+1))

 // Replay the actual first-batch labels. Draw only the newly checked points.
 const group=first.at(-1),grid=ctx('matrix'),cols=57
 const playback=$('playback'),toggle=$('toggle-count'),finish=$('finish-count')
 let checked=0,hits=0,bet=''
 write($('group-size'),group.n+' 张')
 function dot(i,mark){
  const x=i%cols*20+10,y=Math.floor(i/cols)*20+10
  grid.clearRect(x-10,y-10,20,20)
  grid.beginPath()
  if(mark==='0'){
   grid.moveTo(x-5,y-5);grid.lineTo(x+5,y+5)
   grid.moveTo(x+5,y-5);grid.lineTo(x-5,y+5)
   grid.lineWidth=4;grid.strokeStyle='#b14832';grid.stroke()
  }else{
   grid.arc(x,y,mark?6.6:5,0,Math.PI*2)
   grid.fillStyle=mark?'#176b5f':'#ccc7bb';grid.fill()
  }
 }
 function reset(){
  stop('scan-digits')
  checked=hits=0
  for(let i=0;i<marks.length;i++)dot(i)
  $('audit-take').hidden=true
  aria($('matrix'),'label',group.n+' 张图等待核对')
 }
 reset()
 function show(n){
  while(checked<n){
   const outcome=marks[checked]
   hits+=Number(outcome);dot(checked++,outcome)
  }
  write($('hits'),hits);write($('errors'),n-hits)
  write($('fraction'),n?percent(100*hits/n):'—')
 }
 function complete(){
  stop('scan-digits');show(group.n)
  write(toggle,'再看一次');finish.hidden=true
  aria($('matrix'),'label',group.n+' 张里读对了 '+hits+' 张，读错了 '+(group.n-hits)+' 张')
  const estimate={low:'你猜约三成。',mid:'你猜对了，约七成。',high:'你猜几乎全对。'}[bet]
  write($('tally-note'),estimate+'这一档的答对率是 '+fraction(group)+'。')
  write($('audit-take'),'在这 '+group.n+' 张图上，模型的平均信心是 '+percent(group.mean)+'，实际只读对了 '+percent(rate(group))+'。它高估了自己。')
  $('audit-take').hidden=false
 }
 const legend='灰点还没核对，绿点表示读对，红叉表示读错。'
 function play(){
  const start=checked
  finish.hidden=false
  write(toggle,'暂停')
  write($('tally-note'),legend)
  motion('scan-digits',2400*(1-start/group.n),f=>show(start+Math.floor(f*(group.n-start))),complete)
 }
 connect('bet',v=>{
  bet=v;press('bet',v);reset()
  $('counts').hidden=playback.hidden=false
  show(0);play()
 })
 toggle.onclick=()=>{
  if(timers.has('scan-digits')){
   stop('scan-digits');write(toggle,'继续')
   write($('tally-note'),'已核对 '+checked+' 张。'+legend)
  }else{
   if(checked===group.n)reset()
   play()
  }
 }
 finish.onclick=complete

 // The predictions never change. The first batch determines the lookup table.
 const raw=meter('calibration','模型平均信心','raw')
 const estimate=meter('calibration','按第一批估计','estimate')
 const actual=meter('calibration','实际答对率','actual')
 let band=3,stage=0
 function compare(){
  const a=first[band],b=second[offset][band]
  write($('past'),'第一批同一档有 '+a.n+' 张图。'+(stage?'读对 '+a.correct+' 张，答对率 '+percent(rate(a))+'。':'用这一档的答对率来估计第二批。'))
  write($('fresh-count'),b.n+' 张')
  raw(b.mean);estimate(stage?rate(a):null);actual(stage===2?rate(b):null)
  write($('reveal'),['用第一批校准','核对第二批','重新估计'][stage])
  const nearer=Math.abs(rate(a)-rate(b))<Math.abs(b.mean-rate(b))
  write($('check-note'),[
   '模型对第二批这档答案的平均信心是 '+percent(b.mean)+'。',
   '按第一批的记录，估计第二批这一档能读对 '+percent(rate(a))+'。点「核对第二批」，看看实际答对率。',
   '第二批读对 '+b.correct+' 张，'+fraction(b)+'。'+(nearer?'按第一批估得更准。':'模型原来的估计更接近。')+'换一档看看。'
  ][stage])
 }
 choose('band',3,v=>{band=Number(v);compare()})
 $('reveal').onclick=()=>{stage=(stage+1)%3;compare()}

 const tiles=shift.samples.map(()=>{
  const tile=element('canvas')
  tile.width=tile.height=112
  $('strip').append(tile)
  return tile
 })
 const old=meter('compare-rates','旧估计','estimate')
 const here=meter('compare-rates','实际答对率','actual')
 old(rate(group))
 rangeControl('shift-all',dx=>{
  const b=second[dx].at(-1)
  tiles.forEach((tile,i)=>paper(tile,shifted(shift.samples[i],dx),offsetLabel(dx)))
  write($('shift-all-val'),offsetLabel(dx))
  write($('selected'),'5,000 张中有 '+b.n+' 张入选，读对 '+b.correct+' 张。')
  here(rate(b))
  const reason=dx===offset?'数字仍右移 3 格，旧估计与实际答对率很接近。':dx>offset?'多偏一格，旧估计高了。':'字更靠近正中，旧估计低了。'
  write($('station-note'),reason+'这一档的实际答对率为 '+fraction(b)+'。')
 })
}
startReading()
