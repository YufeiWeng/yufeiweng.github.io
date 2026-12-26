function lesson(){
 const {samples,weights,correct,count}=records.shift,run=digitModel(weights)
 let sample=samples[0]
 const move=rangeControl('move',dx=>{
  const img=shifted(sample,dx),guess=run(img).rank[0],ok=guess===sample.label
  paper($('sample'),img,'手写数字 '+sample.label+'，'+offsetLabel(dx))
  write($('move-val'),offsetLabel(dx))
  write($('guess'),'模型读成 '+guess)
  $('guess').classList.toggle('incorrect',!ok)
  write($('moved'),ok?'这次读对了。换个位置，答案会变吗？':'笔画还在，模型却把 '+sample.label+' 读成了 '+guess+'。试试往回挪。')
 })
 choose('digit',0,v=>{sample=samples[v];move(0)})
 function select(dx){
  press('position',String(dx))
  write($('batch-score'),offsetLabel(dx)+' · '+grade(correct[dx]))
  write($('batch-note'),count+' 张图里认对了 '+correct[dx]+' 张。'+(dx?'比居中时少认对 '+(correct[0]-correct[dx])+' 张。':'训练时的数字也都放在正中。'))
 }
 for(let dx=-4;dx<=4;dx++){
  const b=element('button'),bar=element('i')
  b.dataset.position=dx
  bar.style.height=grade(correct[dx])
  b.append(bar,element('span','',dx>0?'+'+dx:dx))
  aria(b,'label',offsetLabel(dx)+'，准确率 '+grade(correct[dx]))
  b.onclick=()=>select(dx)
  $('chart').append(b)
 }
 connect('predict',v=>{
  press('predict',v);$('batch-view').hidden=false;select(4)
  write($('batch-note'),(v==='no'?'猜对了。':'没有达到一半。')+'右移 4 格后只认对了 '+correct[4]+' 张。试试相邻的柱子。')
 })
 const forms=Array.from({length:100},()=>element('i'))
 $('forms').append(...forms)
 rangeControl('mix-rate',v=>{
  forms.forEach((f,i)=>f.classList.toggle('right',i>=100-v))
  write($('mix-rate-val'),v+'%')
  write($('center-part'),(100-v)+'%');write($('right-part'),v+'%')
  write($('expected'),'预计准确率 '+grade((correct[0]*(100-v)+correct[4]*v)/100))
  write($('sum'),'居中时认对 '+grade(correct[0])+'，写偏时认对 '+grade(correct[4])+'。把两组准确率分别乘以各自所占的比例，再相加，就得到预计准确率。')
 })
 const img=shifted(samples[0],4)
 paper($('before'),img,'右移 4 格的 7')
 write($('before-guess'),'读成 '+run(img).rank[0])
 rangeControl('fix',n=>{
  const img=shifted(samples[0],4-n),guess=run(img).rank[0]
  paper($('after'),img,offsetLabel(4-n)+'的 7')
  write($('fix-val'),n+' 格')
  write($('after-guess'),'读成 '+guess)
  write($('aligned'),!n?'两边现在是同一张图。':n===4?'字回到了中心。调整的是输入图，模型没有重新训练。':guess===7?'还没完全回到中心，模型已经读对了。':'把滑块再往右拖一格，让 7 继续往左移。')
 })
 connect('exam',v=>{
  press('exam',v)
  write($('exam-note'),{center:'新图能检验居中时的表现，却看不出写偏和拍歪的影响。',repeat:'模型训练时见过这些图，这套题里也没有拍歪的例子。',new:'这批图更接近现场，抽出的单子只用来验收。还要分开看写偏、拍歪和居中的成绩，免得少见的错误被平均数盖住。'}[v])
 })
}
startReading()
