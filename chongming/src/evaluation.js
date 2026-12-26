function lesson(){
 // All 90 remaining negatives score below the lowest selectable threshold.
 const scores=[96,88,82,76,67,63,61,57,52,51]
 const cats=new Set([96,88,76,63,52])
 const places=[6,25,11,44,61,88,78,56,94,29]
 const cat=i=>portrait({species:'猫',coat:i%5,height:26})
 const pot='<svg viewBox="0 0 100 110" role="img" aria-label="花盆"><path fill="#307367" d="M50 72Q9 61 14 26Q48 27 50 61Q48 13 83 11Q92 56 50 72"/><path fill="#a96c45" d="M18 64H82L74 104H26Z"/><rect x="14" y="58" width="72" height="13" rx="4" fill="#d89a6a"/></svg>'
 $('visitor').innerHTML=cat(0)
 function tiles(id,on,label){
  $(id).replaceChildren(...scores.map((s,i)=>{
   const yes=cats.has(s),tile=element('div',!on?'':on(s)?'lit':'dim')
   tile.innerHTML=yes?cat(i):pot
   tile.append(element('b','',label(s)))
   return tile
  }))
 }
 connect('guess',v=>{
  press('guess',v)
  write($('reveal'),(v==='same'?'两套系统找到的猫图不一样多。':'只看准确率，还说不准。翻开记录才发现，')+'甲一张也没找到，乙找到了全部 5 张。')
 })
 choose('system','a',v=>{
  const yes=v==='b'
  const groups=['正确排除','找到猫图','漏报','误报'],marks=['','✓','漏','误'],counts=[0,0,0,0]
  $('hundred').replaceChildren(...Array.from({length:100},(_,i)=>{
   const score=scores[places.indexOf(i)],found=yes&&score!==undefined
   const g=cats.has(score)?(found?1:2):(found?3:0)
   counts[g]++
   return element('i','c'+g,marks[g])
  }))
  $('key').replaceChildren(...groups.map((label,j)=>element('span','c'+j,label+' '+counts[j]+' 张')))
  write($('counts'),yes?'乙发了 10 次提醒，找到了全部 5 张猫图，另有 5 次是误报。':'甲一次提醒也没发。它把 95 张没猫的照片全判对了，5 张猫图却全漏了。')
 })
 choose('metric','p',v=>{
  const p=v==='p'
  tiles('alerts',s=>p||cats.has(s),s=>cats.has(s)?'有猫':'无猫')
  write($('fraction'),p?'精确率　5 ÷ 10 = 50%':'召回率　5 ÷ 5 = 100%')
  write($('meaning'),p?'10 次提醒中，有 5 次真的有猫。':'那晚共有 5 张猫图，系统把它们全找到了。')
 })
 const count=t=>{
  const sent=scores.filter(s=>s>=t),hit=sent.filter(s=>cats.has(s)).length
  return {total:sent.length,hit,wrong:sent.length-hit,lost:cats.size-hit}
 }
 rangeControl('gate',t=>{
  const {total,hit,wrong,lost}=count(t)
  write($('gate-val'),t+' 分')
  tiles('ranked',s=>s>=t,s=>s+' 分')
  $('summary').replaceChildren(...['提醒 '+total,'误报 '+wrong,'漏报 '+lost].map(s=>element('b','',s)))
  const box=$('metric-bars')
  box.replaceChildren()
  function meter(name,n){
   const pct=n?100*hit/n:0
   rowMeter(box,name,n?Math.round(pct)+'%':'无提醒',pct)
  }
  meter('精确率',total);meter('召回率',cats.size)
  write($('effect'),!total?'最先漏掉的是 52 分的那张猫图。现在 5 张全漏了。系统没有发出提醒，精确率无法计算。':
   lost?'最先漏掉的是 52 分的那张猫图。现在 '+total+' 次提醒中，有 '+hit+' 次真的有猫。':'5 张猫图都找到了。继续调高门槛，看看哪张猫图先暗下来。')
  write($('f-one'),'F1 = '+(2*hit)+' ÷ '+(2*hit+wrong+lost)+' ≈ '+(2*hit/(2*hit+wrong+lost)).toFixed(2))
 })
 const check=$('check')
 let choice
 check.disabled=true
 tiles('picked',null,s=>s+' 分')
 connect('try',v=>{
  choice=+v;press('try',v)
  tiles('picked',null,s=>s+' 分')
  write($('plan'),'门槛是 '+v+' 分。猜猜会收到几次提醒，能找到几张猫图，再点「核对提醒」。')
  check.disabled=false
 })
 check.onclick=()=>{
  const {total,hit}=count(choice)
  tiles('picked',s=>s>=choice,s=>s+' 分')
  write($('plan'),'共 '+total+' 次提醒，找到 '+hit+' 张猫图。'+
   (total>6?'超出了 6 次的上限。试试提高门槛。':hit<4?'还没到 6 次上限。试试降低门槛。':'正好用满 6 次。52 分的猫图排在第 9 位，想找到它，至少得看 9 次提醒。'))
  check.disabled=true
 }
}
startReading()
