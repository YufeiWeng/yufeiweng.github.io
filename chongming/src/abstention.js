function lesson(){
 const {confidence,shift}=records
 const number=n=>n.toLocaleString('en-US')
 const one=shift.samples[0],input=shifted(one,2),run=digitModel(shift.weights)
 const {rank,scores}=run(input),score=scores[rank[0]]
 const tag=element('canvas')
 tag.width=tag.height=112
 paper(tag,input,'手写的 7')
 $('label-img').setAttribute('href',tag.toDataURL())
 choose('gate',90,key=>{
  const auto=score>=+key,track=$('trail')
  track.setAttribute('d',auto?'M57 111H147C208 111 194 48 252 48H262':'M57 111H147C208 111 194 174 252 174H262')
  const length=track.getTotalLength()
  motion('sorting',760,t=>{
   const p=track.getPointAtLength(t*length)
   $('box').setAttribute('transform','translate('+p.x+' '+p.y+')')
  })
  write($('gate-note'),score.toFixed(1)+'% '+(auto?'≥':'＜')+' '+key+'%，'+(auto?'机器送去 '+rank[0]+' 号口。':'请人再看一眼。'))
 })
 function batch(dx,min){
  const rows=confidence.second[dx].slice(confidence.cuts.indexOf(min))
  const n=rows.reduce((s,x)=>s+x.n,0),ok=rows.reduce((s,x)=>s+x.correct,0)
  return {n,ok,review:5000-n,wrong:n-ok}
 }
 const tally=figures('amounts',[['自动分对','ok'],['转交人工'],['自动分错','warn']])
 choose('cut',90,key=>{
  const {n,ok,review,wrong}=batch(0,+key)
  const parts=[ok,review,wrong]
  tally(...parts.map(number))
  parts.forEach((x,i)=>$('queue').children[i].style.width=x/50+'%')
  write($('cover'),'覆盖率　'+number(n)+' ÷ 5,000 ＝ '+Number((n/50).toFixed(2))+'%')
  write($('batch-note'),'自动分拣的 '+number(n)+' 件里，分错 '+wrong+' 件，约占 '+(100*wrong/n).toFixed(2)+'%。')
 })
 for(const cut of [90,99]){
  const {review,wrong}=batch(0,cut)
  const row=rowMeter($('limit-items'),cut+'%',number(review)+' 件',review/20)
  row.classList.toggle('hot',review>1000)
  $('limit-items').append(element('div','tick','自动分错 '+wrong+' 件'))
 }
 prediction('limit',answer=>{
  write($('limit-note'),answer==='90'?'门槛定在 90%，今天要复核 596 件，还能再看 404 件。':'门槛定在 99%，今天有 587 件看不完。改成 90%，只需复核 596 件，今天就能看完。')
  $('limit-take').hidden=false
 },()=>{$('limit-take').hidden=true})
 const bars=['转人工','分错'].map(label=>rowMeter($('station-bars'),label,'',0))
 const shiftTo=rangeControl('offset',dx=>{
  const {review,wrong,n}=batch(dx,99)
  paper($('station-sample'),shifted(one,dx),'手写数字 7，向右移 '+dx+' 格')
  write($('offset-val'),dx+' 格')
  press('offset',String(dx))
  ;[review,wrong].forEach((v,i)=>{
   bars[i].querySelector('i').style.width=v/50+'%'
   write(bars[i].querySelector('b'),number(v)+' 件')
  })
  write($('offset-note'),'机器自动处理 '+number(n)+' 件，其中 '+wrong+' 件分错。'+(dx?'居中时只分错 6 件，转人工 1,587 件。':'把相机拍到的字向右挪一挪。'))
  if(dx>=3)$('station-take').hidden=false
 })
 connect('offset',v=>shiftTo(+v))
}
startReading()
