function lesson(){
 const {shift,jitter}=records,[seven,two,one,three]=shift.samples
 const runA=digitModel(shift.weights),runB=digitModel(jitter.weights)
 const label=(run,img)=>run(img).rank[0]
 const path=[-2,3,0,-4,4],play=$('play-rounds')
 paper($('still'),shifted(seven,0),'居中的 7')
 let timer
 function pause(){
  clearInterval(timer);timer=null
  write(play,+$('epoch').value===5?'再演示一次':+$('epoch').value===1?'演示五轮':'继续演示')
 }
 const round=rangeControl('epoch',n=>{
  const dx=path[n-1]
  paper($('jittered'),shifted(seven,dx),offsetLabel(dx)+'的 7')
  write($('epoch-val'),n+' / 5')
  write($('round-note'),'第 '+n+' 轮，乙看到的 7 '+offsetLabel(dx)+'。两边的标签都是 7。')
 })
 $('epoch').addEventListener('input',pause)
 play.onclick=()=>{
  if(timer)return pause()
  if(+$('epoch').value===5)round(1)
  write(play,'暂停')
  timer=setInterval(()=>{
   round(+$('epoch').value+1)
   if(+$('epoch').value===5)pause()
  },950)
 }
 $('rewind').onclick=()=>{round(1);pause()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 let spin
 choose('transform','shift',v=>{
  spin=v==='spin'
  $('altered').classList.toggle('rotated',spin)
  write($('transform'),spin?'旋转半圈':'向右平移')
  press('accept','')
  write($('answer-note'),'看右图，它现在还是 6 吗？')
 })
 connect('accept',v=>{
  press('accept',v)
  write($('answer-note'),((v==='skip')===spin?'判断正确。':'再看右图。')+(spin?'转了 180°，现在像 9。还标成 6 会教错模型。':'只换了位置，笔画完整，答案仍是 6。'))
 })
 const test=shifted(seven,4)
 paper($('challenge'),test,'右移 4 格的 7')
 connect('bet',v=>{
  press('bet',v)
  const a=label(runA,test),b=label(runB,test)
  $('two-guesses').hidden=false
  $('two-guesses').replaceChildren(element('strong','incorrect','甲读成 '+a),element('strong','correct','乙读成 '+b))
  write($('bet-note'),(v==='b'?'猜对了。':'这次只有乙读对了。')+'这一张图还不能说明乙在其他图上也更好。')
 })
 const tiles=[seven,two,one,three].map(sample=>{
  const c=element('canvas');c.width=c.height=168
  $('batch-strip').append(c);return {c,sample}
 })
 rangeControl('distance',dx=>{
  const a=shift.correct[dx],b=jitter.correct[dx]
  write($('distance-val'),offsetLabel(dx))
  for(const {c,sample} of tiles)paper(c,shifted(sample,dx),offsetLabel(dx)+'的 '+sample.label)
  $('performance').replaceChildren()
  performanceBar('performance','甲',a)
  performanceBar('performance','乙',b)
  write($('difference'),offsetLabel(dx)+'时，甲认对 '+a+' 张，乙认对 '+b+' 张。乙比甲'+(b>a?'多':'少')+'认对 '+Math.abs(b-a)+' 张。')
 })
 rangeControl('offset',dx=>{
  const img=shifted(three,dx),n=label(runB,img)
  paper($('tricky'),img,offsetLabel(dx)+'的 3')
  write($('offset-val'),offsetLabel(dx))
  write($('prediction'),'乙读成 '+n)
  $('prediction').classList.toggle('incorrect',n!==3)
  write($('challenge-note'),n===3?'这个位置乙读对了。再挪一格试试。':'找到了！这个位置的 3 被读成了 '+n+'。')
 })
}
startReading()
