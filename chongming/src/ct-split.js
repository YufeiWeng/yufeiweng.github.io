function lesson(){
 // Abstract diagrams. No image, patient or model data are loaded.
 function diagram(view){
  const next=view==='near',later=view==='later',other=view==='other'
  const angle=next?2:later?-5:other?10:0
  return '<svg viewBox="0 0 220 168" aria-hidden="true">'+
   '<rect width="220" height="168" fill="#112931"/>'+
   '<ellipse cx="110" cy="84" rx="100" ry="72" fill="#46676a" stroke="#719595" stroke-width="2"/>'+
   '<g transform="rotate('+angle+' 110 84)">'+
   '<path d="M92 35C58 12 16 62 25 100S77 145 93 123C106 107 81 86 91 73S110 45 92 35ZM133 35C170 14 204 62 195 102S145 145 130 118C118 97 155 94 137 77S116 47 133 35Z" fill="#152f36" stroke="#9ebfba" stroke-width="2"/>'+
   '<g fill="none" stroke="#709f97" stroke-width="3" stroke-linecap="round">'+
   '<path d="M98 73L70 77L51 98M69 78L61 49M63 84L41 77M60 88L73 111M129 75L157 72L176 94M158 73L161 52M164 81L148 112M154 99L170 115"/>'+
   (other?'<path d="M60 55L45 69M77 77L70 48M72 110L82 101"/>':'<path d="M63 57L75 46M69 77L42 61M54 95L56 119M164 82L180 70"/>')+
   '</g><circle cx="'+(other?155:next?53:later?59:54)+'" cy="'+(other?64:next?101:later?94:98)+'" r="'+(next?6:9)+'" fill="#fff1bc"/>'+
   '<circle cx="110" cy="128" r="13" fill="#96b6ad"/><circle cx="110" cy="128" r="5" fill="#405c63"/></g></svg>'
 }
 $('train-film').innerHTML=diagram('train')
 function show(view,guess){
  const visible=!!view
  $('answers').hidden=visible
  $('origins').hidden=$('leak-take').hidden=$('again').hidden=!visible
  $('test-film').innerHTML=diagram(view||'near')
  const labels={near:'甲 · 初查第 12 层',later:'甲 · 复查第 11 层',other:'乙 · 初查第 11 层'}
  write($('train-tag'),visible?'甲 · 初查第 11 层':'患者 ？')
  write($('test-tag'),labels[view]||'患者 ？')
  press('source',view)
  const intro=guess==='no'?'判断正确。':guess==='yes'?'只看文件还不够。':''
  write($('pair-note'),intro+({
   near:'这两层来自甲的同一次检查。换成甲的复查图，患者变了吗？',
   later:'换了检查时间，仍是甲。点「另一人」换成乙的测试图，就能确定 AI 没见过乙的影像吗？',
   other:'这两张图分别来自甲和乙。还得检查训练和调参时，有没有用过乙的其他影像。'
  }[view]||'留意白点和周围的分支。两张图有多像？'))
 }
 connect('answer',v=>{show('near',v);$('origins').firstElementChild.focus({preventScroll:true})})
 connect('source',v=>show(v))
 $('again').onclick=()=>{show();$('answers').firstElementChild.focus({preventScroll:true})}
 show()

 const patients='甲乙丙丁戊己',groups=['训练','调参','测试']
 // Each row contains two consecutive layers at each of two visits.
 const sets={
  slice:[[0,2,1,1],[0,0,2,0],[1,1,2,1],[2,1,0,2],[0,1,0,2],[2,2,1,0]],
  scan:[[0,0,0,0],[2,2,0,0],[1,1,1,1],[1,1,2,2],[0,0,1,1],[2,2,2,2]],
  person:Array.from(patients,(_,i)=>Array(4).fill(Math.floor(i/2)))
 }
 const rows=Array.from(patients,name=>{
  const tr=element('tr')
  tr.append(element('th','',name),...Array.from({length:4},()=>element('td')))
  $('assignments').append(tr)
  return tr
 })
 choose('unit','slice',mode=>{
  let tested=0,repeat=0
  sets[mode].forEach((bins,i)=>{
   const cross=bins.includes(2)&&bins.some(x=>x!==2)
   if(bins.includes(2))tested++
   if(cross)repeat++
   rows[i].classList.toggle('shared',cross)
   bins.forEach((g,j)=>{
    const cell=rows[i].cells[j+1]
    cell.className='bin-'+g
    write(cell,groups[g])
   })
  })
  write($('overlap-count'),'测试组 '+tested+' 人，其中 '+repeat+' 人的影像也用于训练或调参')
  write($('unit-note'),({
   slice:'看甲的初查。相邻两层，一张用来训练，一张用来测试。试试按检查分。',
   scan:'乙的初查用于测试，复查用于训练。丁的初查用于调参，复查用于测试。戊跨了训练和调参两组。',
   person:'每行只剩一种颜色。训练、调参、测试各有 2 位患者，三组之间没有重复的患者。'
  })[mode])
 })
 const jobs=[{who:4,what:'的复查影像'},{who:1,what:'初查时用另一种方法重建的图像'},{who:2,what:'初查时的相邻切片'}]
 const bin=i=>sets.person[i][0]
 const trays=groups.map((label,j)=>{
  const card=element('div','bucket bin-'+j)
  card.append(element('b','',label),Array.from(patients).filter((_,i)=>bin(i)===j).join('、'),element('small'))
  $('destinations').append(card)
  return card
 })
 let step
 function job(){
  const item=jobs[step]
  write($('sort-progress'),'已放好 '+step+' / '+jobs.length+' 份')
  write($('incoming'),item?patients[item.who]+item.what:'三份资料都放好了')
  $('choices').hidden=!item
  $('sorted').hidden=!!item
 }
 function reset(){
  step=0
  for(const card of trays){card.classList.remove('done');write(card.lastChild,'')}
  write($('sort-note'),'新资料要和同一人的初查放在一起。')
  job()
 }
 connect('bin',v=>{
  const {who}=jobs[step],name=patients[who],dest=bin(who)
  if(+v!==dest){
   write($('sort-note'),name+'的初查在'+groups[dest]+'组。放进'+groups[+v]+'组会让同一人跨组。再选一次。')
   return
  }
  write(trays[dest].lastChild,'＋ '+name+'的新资料')
  trays[dest].classList.add('done')
  write($('sort-note'),'放对了。'+name+'的新资料和初查影像都在'+groups[dest]+'组。')
  step++;job()
  if(step===jobs.length)$('restart').focus({preventScroll:true})
 })
 $('restart').onclick=()=>{reset();$('choices').firstElementChild.focus({preventScroll:true})}
 reset()
}
startReading()
