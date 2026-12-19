function lesson(){
 const {runs,vocab}=records.pretraining,trace=runs[0].trace
 const pct=x=>(x*100).toFixed(1)+'%'
 const words=runs[0].rows[0].map(n=>vocab[n])
 let pos=0
 function reveal(n){
  pos=n
  $('line').replaceChildren(...words.map((w,j)=>element('span','token'+(j>n?' hidden-word':j===n&&n?' active':''),j>n?'？':w)))
  write($('prompt'),(n?'第 '+n+' 题的答案是「'+words[n]+'」。':'')+(n<4?'读到「'+words.slice(0,n+1).join('')+'」，下一块是什么？':'一句话出了 4 道题。'))
  $('restart').disabled=!n;$('reveal').disabled=n===4
 }
 $('reveal').onclick=()=>reveal(pos+1)
 $('restart').onclick=()=>reveal(0)
 reveal(0)
 function tiles(node,list){
  node.replaceChildren(...list.map(k=>element('span',k===5?'shrimp':'',vocab[k])))
 }
 function split(id,fish,shrimp){
  const labels=['鱼 '+fish,'虾 '+shrimp]
  $(id).replaceChildren(...labels.map(s=>element('span','',s)))
 }
 let food=4
 const adjust=rangeControl('fish',v=>{
  write($('fish-pct'),v+'%');write($('target'),vocab[food])
  tiles($('tickets'),Array.from({length:10},(_,i)=>i<v/10?4:5))
  split('allocation',v+'%',(100-v)+'%')
  const target=food===4?v:100-v
  write($('target-note'),'原文写的是「'+vocab[food]+'」，分到了 '+target+'%。'+(target===90?'在这里，给它的概率已经调到最高了。':'把滑块往'+(food===4?'右':'左')+'拖，分给它的概率就会上升。'))
 })
 choose('food',4,k=>{food=+k;adjust(+$('fish').value)})
 const points=[4,5].map(k=>trace.map(([v],i)=>[54+4.8*i,203-186*v[k]]))
 const crossing=trace.findIndex(([v])=>v[4]>v[5])
 const slider=$('step')
 let playing=false
 function paint(n){
  progress(slider,n);press('jump',String(n))
  for(const [i,key] of ['fish','shrimp'].entries()){
   const dot=$(key+'-dot'),xy=points[i][n]
   dot.setAttribute('cx',xy[0]);dot.setAttribute('cy',xy[1])
   $(key+'-line').setAttribute('points',points[i].slice(0,n+1).join(' '))
  }
  const [fish,shrimp]=trace[n][0].slice(4,6)
  split('legend',pct(fish),pct(shrimp))
  $('legend').append(element('span','','其他 '+pct(1-fish-shrimp)))
  write($('step-no'),n+' 步')
  $('next').disabled=n===80;$('reset').disabled=n===0&&!playing
  $('train').disabled=reduced.matches&&n===80
  write($('train'),playing?'暂停':reduced.matches?'看结果':n===80?'重播':n?'继续':'回放训练')
  const note=n<crossing?'虾的概率更高。「其他」包括句号、猫名等另外五个词元。':
   n===crossing?'第 '+n+' 步，鱼的概率第一次超过虾。继续看，青线会一直往上走吗？':
   n===7?'第 7 步，虾又超过了鱼。到了第 9 步，谁的概率更高？':
   n===9?'鱼又超过了虾。鱼是 '+pct(fish)+'，虾是 '+pct(shrimp)+'。':
   n===80?'最后，模型给鱼分了 '+pct(fish)+'，接近记录中的八成。':
   '第 '+n+' 步，模型给鱼分了 '+pct(fish)+'，给虾分了 '+pct(shrimp)+'。'
  write($('learning-note'),note)
 }
 function seek(n){stop('training');playing=false;paint(n)}
 connect('jump',k=>seek(+k))
 slider.oninput=()=>seek(+slider.value)
 $('reset').onclick=()=>seek(0)
 $('next').onclick=()=>seek(+slider.value+1)
 $('train').onclick=()=>{
  const n=+slider.value
  if(playing){seek(n);return}
  if(reduced.matches){seek(80);return}
  const start=n===80?0:n
  playing=true;paint(start)
  motion('training',Math.max(500,6200*(80-start)/80),t=>paint(start+Math.floor((80-start)*t)),()=>seek(80))
 }
 new IntersectionObserver(([e])=>{if(playing&&!e.isIntersecting)seek(+slider.value)}).observe(slider)
 document.addEventListener('visibilitychange',()=>{if(playing&&document.hidden)seek(+slider.value)})
 reduced.addEventListener('change',()=>{seek(+slider.value);guide()})
 function guide(){
  write($('play-help'),reduced.matches?'连续点「下一步」，直到鱼的概率第一次超过虾。再点「看结果」。':'点「回放训练」，看鱼的概率什么时候超过虾。没看清？点「回到起点」，再逐次点「下一步」。')
 }
 guide();seek(0)
 choose('corpus',0,k=>{
  const run=runs[+k]
  $('logs').replaceChildren();$('meals').replaceChildren()
  for(const i of [0,1]){
   const values=run.rows.filter(r=>r[0]===i).map(r=>r[3]),num=values.filter(v=>v===4).length
   const line=element('div','tickets')
   aria(line,'hidden',true);tiles(line,values)
   $('logs').append(element('span','mini',vocab[i]+' · '+num+' 次鱼，'+(10-num)+' 次虾'),line)
   const value=run.trace[80][i][4]
   rowMeter($('meals'),vocab[i],pct(value),100*value)
  }
  write($('diet-note'),run.count===5?'两只猫吃鱼的次数一样，模型给出的概率也很接近。':(run.count===8?'小橘':'小白')+'吃鱼的记录更多。在对应的那句话里，模型给「鱼」的概率也更高。')
 })
 choose('cat',0,k=>{
  const i=+k,v=trace[80][i]
  write($('finish'),vocab[i]+'今天吃了……')
  $('predict').replaceChildren()
  for(const j of [4,5])rowMeter($('predict'),vocab[j],pct(v[j]),v[j]*100)
  write($('unchanged'),'这次接「'+vocab[v[4]>v[5]?4:5]+'」的概率最高。切换猫名，只重新计算预测，参数更新了 0 次。')
 })
}
startReading()
