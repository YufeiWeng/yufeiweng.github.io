function lesson(){
 const sites=[
  {name:'甲',x:135,y:100,readers:[1,2,3,4],box:true},
  {name:'乙',x:361,y:125,readers:[1,2,4],box:true},
  {name:'丙',x:181,y:178,readers:[1,3],box:false}
 ]
 choose('observer','1',id=>{
  const sum=id==='all',marked=s=>sum||s.readers.includes(+id)
  $('markers').innerHTML=sites.map(s=>{
   const dx=s.x>240?-40:40
   return '<g transform="translate('+s.x+' '+s.y+')">'+
    (s.box?'<rect x="-24" y="-24" width="48" height="48" rx="3" stroke="#ffdc76" stroke-width="3" fill="none"/>':'')+
    '<circle r="6" fill="#fffdf3"/>'+
    (marked(s)?'<circle class="ring" r="15" stroke="#7dedd6" stroke-width="4" fill="none"/>':'')+
    '<text text-anchor="middle" x="'+dx+'" y="6">'+s.name+'</text>'+
    (sum?'<text text-anchor="middle" y="49">'+s.readers.length+' 人</text>':'')+'</g>'
  }).join('')
  write($('marks-note'),sum?'甲有 4 人标记，乙有 3 人，丙有 2 人。AI 的两个框没有变。':
   '医生 '+id+' 标了'+sites.filter(marked).map(s=>s.name).join('、')+'。'+(id==='1'?'再看医生 2，哪个青圈不见了？':''))
 })
 function score(min,guess){
  const n=+min,eligible=sites.filter(s=>s.readers.length>=n),hits=eligible.filter(s=>s.box).length
  press('min',String(n))
  write($('rule-label'),n===4?'4 人都标出':'至少 '+n+' 人标出')
  $('vote-table').replaceChildren(...sites.map(s=>{
   const active=eligible.includes(s),row=element('tr',!active?'out':s.box?'hit':'miss')
   const votes=element('td')
   for(let i=1;i<=4;i++)votes.append(element('i',s.readers.includes(i)?'yes':''))
   votes.append(' '+s.readers.length+' 人')
   row.append(element('th','',s.name),votes,element('td','',s.box?'有框':'无框'),element('td','',!active?'不计':s.box?'检出':'漏检'))
   return row
  }))
  const pct=hits/eligible.length*100
  write($('detection-rate'),'检出率　'+hits+' / '+eligible.length+(Number.isInteger(pct)?' ＝ '+pct:' ≈ '+pct.toFixed(1))+'%')
  const intro=guess==='lower'?'猜对了。':guess==='same'?'实际降低了。':''
  write($('score-note'),intro+({
   2:'甲、乙、丙都计入参考。AI 找到了甲和乙，漏掉了丙。',
   3:'甲和乙都检出，丙不计分。分母只有 2 个参考结节。',
   4:'只有甲满足条件。乙虽然有框，这次也不计分。'
  })[n])
 }
 function reveal(guess){
  const open=!!guess
  $('rules').hidden=$('retry').hidden=$('rule-take').hidden=!open
  $('predict').hidden=open
  score(open?2:3,guess)
 }
 connect('guess',v=>{reveal(v);$('rules').firstElementChild.focus({preventScroll:true})})
 connect('min',n=>score(n))
 $('retry').onclick=()=>{reveal();$('predict').firstElementChild.focus({preventScroll:true})}
 reveal()
 // Cumulative counts from Setio et al., section 2, not detection results.
 const counts=[2290,1602,1186,777]
 const bars=counts.map((n,i)=>rowMeter($('published'),i===3?'4 人都标':'至少 '+(i+1)+' 人',n.toLocaleString('en-US')+' 处',100*n/counts[0]))
 rangeControl('quorum',q=>{
  bars.forEach((bar,i)=>bar.classList.toggle('hot',i===q-1))
  write($('quorum-val'),q+' 人')
  const diff=counts[q-1]-counts[2]
  write($('paper-note'),q===3?'按原研究的标准，有 1,186 处算进分母。试着把滑块向左移一格。':
   '按这一档，有 '+counts[q-1].toLocaleString('en-US')+' 处符合条件，比原标准'+(diff>0?'多 ':'少 ')+Math.abs(diff).toLocaleString('en-US')+' 处。')
 })
}
startReading()
