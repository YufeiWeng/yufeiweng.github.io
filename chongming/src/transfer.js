function lesson(){
 const {samples,trials,count}=records.transfer
 const labels=['甲 · 从头','丙 · 对照','乙 · 迁移']
 let prediction=''
 connect('prior',v=>{
  press('prior',v)
  prediction=v==='yes'?'能帮忙':'没什么用'
  write($('thought'),'你猜「'+prediction+'」。先拆开旧网络，再去第 04 节核对成绩。')
  compare(1)
 })
 let sample=samples[0]
 const channel=rangeControl('channel',n=>{
  const c=$('map-digit').getContext('2d')
  const map=digitPixels(sample.maps).subarray((n-1)*49,n*49)
  c.fillStyle='#153940';c.fillRect(0,0,280,280)
  c.fillStyle='#ffd384'
  map.forEach((v,i)=>{
   c.globalAlpha=v;c.fillRect(i%7*40+1,Math.floor(i/7)*40+1,38,38)
  })
  c.globalAlpha=1
  write($('channel-val'),n+' / 16')
  write($('map-caption'),'第 '+n+' 张特征图')
  aria($('map-digit'),'label',sample.label+' 的第 '+n+' 张特征图')
  write($('feature-note'),map.some(v=>v>0)?'亮格表示这一层有反应。它还没给出数字的答案。':'这张特征图里 49 个数都是 0。拖动滑块，换一张特征图看看。')
 })
 choose('glyph',0,v=>{
  sample=samples[v]
  paper($('input-digit'),digitPixels(sample.pixels),'手写的 '+sample.label)
  channel(+$('channel').value)
 })
 choose('method','2',v=>{
  $('trunk').parentElement.classList.toggle('locked',v!=='0')
  write($('trunk'),['随机起步，参与训练','随机起步，冻结','学过 0 到 7，冻结'][v])
  write($('recipe'),[
   '甲从头开始，前后两段都跟着 8 和 9 的练习图更新。',
   '丙把前半段的参数随机设好后就固定下来，和乙一样，只训练新分类头。',
   '乙保留旧网络提取特征的本领。新任务只改变最后一层。'
  ][v])
 })
 function bars(id,counts){
  $(id).replaceChildren()
  for(const k of [0,2,1])performanceBar(id,labels[k],counts[k],count)
 }
 const compare=choose('size',1,v=>{
  const n=trials[0][v].n
  const means=labels.map((_,k)=>trials.reduce((sum,t)=>sum+t[v].results[k].correct,0)/trials.length)
  bars('means',means)
  write($('new-count'),'共 '+(2*n)+' 张练习图')
  const gap=(100*(means[2]-means[0])/count).toFixed(2)
  write($('gap'),(n===5&&prediction?'你猜「'+prediction+'」。':'')+'各 '+n+' 张时，乙的平均准确率比甲高 '+gap+' 个百分点。')
 })
 choose('trial',0,v=>{
  const results=trials[v][0].results
  bars('runs-bars',results.map(r=>r.correct))
  $('cases').replaceChildren(...samples.map((s,i)=>{
   const tile=element('div'),c=element('canvas'),answer=results[2].answers[i],ok=answer===s.label
   c.width=c.height=140
   paper(c,digitPixels(s.pixels),'手写的 '+s.label)
   tile.append(c,element('b',ok?'correct':'incorrect',(ok?'✓ ':'× ')+answer),element('small','','正确 '+s.label))
   return tile
  }))
  const diff=results[2].correct-results[1].correct
  write($('surprise'),'第 '+(+v+1)+' 次，在全部 1,983 张测试图中，乙比丙'+(diff>0?'多':'少')+'认对 '+Math.abs(diff)+' 张。'+(diff>0?'再换一次试试。':'这次丙赢了。只看这一轮，就会错过五次实验的整体趋势。'))
 })
}
startReading()
