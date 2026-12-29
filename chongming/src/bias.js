function lesson(){
 const {metrics,cuts,sample}=records.bias
 const labels=['原墨色','浅墨色']
 const format=n=>n.toLocaleString('en-US')
 const rates=metrics[0]
 paper($('full'),shifted(sample,0),'原墨色的手写数字 7')
 paper($('light'),shifted({data:sample.faded},0),'同一个 7 的浅色副本')
 prediction('route',answer=>{
  const cards=rates.map(({example:[,score]})=>{
   const card=element('div',score>=90?'':'check')
   card.append(element('b','',score.toFixed(1)+'%'),score>=90?'自动分拣':'交给人看')
   return card
  })
  $('destinations').replaceChildren(...cards)
  write($('route-note'),(answer==='one'?'猜中了。':'只有原墨色那张能自动分拣。')+'浅色的 7 也读对了，信心却没到 90%。')
 })
 function compare(id,counts){
  const rows=counts.map((n,i)=>{
   const line=element('div','stat')
   const head=element('div','legend-line')
   head.append(element('span','',labels[i]),element('b','',format(n)+' 张 · '+grade(n)))
   const track=element('div','track'),bar=element('i')
   bar.style.width=grade(n)
   track.append(bar)
   line.append(head,track)
   return line
  })
  $(id).replaceChildren(...rows)
 }
 function reviews(model){
  return metrics[model].map(group=>group.totals[2][0])
 }
 const originalGap=reviews(0)[1]-reviews(0)[0]
 choose('metric',0,k=>{
  const review=k==='1'
  const counts=review?reviews(0):rates.map(g=>10000-g.totals[0][1])
  compare('breakdown',counts)
  write($('groups-note'),review?'同样一万张单子，浅墨色多了 '+format(originalGap)+' 张要复核。':
   '不设门槛时，浅墨色只少读对了 '+(counts[0]-counts[1])+' 张。')
  $('group-take').hidden=!review
 })
 const dots=Array.from({length:20},()=>element('i'))
 $('exercise').append(...dots)
 choose('lesson',0,k=>{
  const counts=reviews(k),gap=counts[1]-counts[0]
  dots.forEach((dot,i)=>dot.classList.toggle('light',k==='1'&&i%2===1))
  write($('exercise-note'),'训练图 · '+(k==='1'?'原墨色 6,000 张 · 浅墨色 6,000 张':'原墨色 12,000 张 · 浅墨色 0 张'))
  compare('workload',counts)
  write($('practice-note'),'浅墨色比原墨色多复核 '+format(gap)+' 张。'+(k==='1'?'两组的差距缩小了 '+format(originalGap-gap)+' 张。自动分错的呢？':'换一半练习图，再看差距。'))
 })
 let model=0,cut=2
 function update(){
  const rows=metrics[model].map(g=>g.totals[cut])
  $('balance').replaceChildren(...rows.map(([review,wrong],i)=>{
   const tr=element('tr'),label=element('th','',labels[i])
   label.scope='row'
   tr.append(label,element('td','',format(review)),element('td','',format(wrong)))
   return tr
  }))
  const [regular,faint]=rows
  const [oldCount,oldMistakes]=rates[1].totals[cut]
  let note
  if(!cut){
   note='两组都不用复核，浅墨色比原墨色多分错 '+format(faint[1]-regular[1])+' 张。复核量相同，错分数仍有差别。'
  }else if(model===0){
   note='浅墨色有 '+format(faint[0])+' 张要复核。自动放行的 '+format(10000-faint[0])+' 张里，'+
    (faint[1]?'分错了 '+faint[1]+' 张。':'这次恰好全读对了。')+'换成「一半换浅色」再看这一行。'
  }else{
   note='门槛同为 '+cuts[cut]+'%。与「只练原墨色」相比，换一半浅色图训练后，浅墨色少复核 '+format(oldCount-faint[0])+' 张，自动分错从 '+oldMistakes+' 张增加到 '+faint[1]+' 张。'
  }
  write($('trade-note'),note)
 }
 choose('training',1,k=>{model=+k;update()})
 choose('threshold',cuts.indexOf(90),k=>{cut=+k;update()})
}
startReading()
