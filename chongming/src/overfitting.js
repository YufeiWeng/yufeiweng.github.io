function lesson(){
 const orange=validation[3],short=practice[2],name=p=>p.height+' 格的'+p.species
 const tile=(p,note)=>'<figure><div class="art">'+portrait(p,true)+'</div><figcaption>'+note+'<b>耳高 '+p.height+' 格</b></figcaption></figure>'
 const mark=ok=>'<span class="'+(ok?'yes':'no')+'">'+(ok?'✓ 答对':'× 答错')+'</span>'
 const byId=(id,html)=>{$(id).innerHTML=html}
 function ask(i){
  const q=i===0?short:orange
  const {votes:[{pet,gap}],guess}=nearest(q.height,1)
  const same=q===pet
  byId('face-off',tile(q,'考题 · '+q.species)+tile(pet,'耳高最接近的图'))
  byId('verdict','模型选了 <strong>'+guess+'</strong> '+mark(guess===q.species))
  write($('explain'),same?'它找到了原来那张兔子图，耳高相差 0 格。':'这只兔子和橘猫的耳高只差 '+gap+' 格。模型怎么就选了兔子呢？')
 }
 choose('question',0,k=>ask(+k))
 // One item per step. Manual choices cancel playback without losing the checked items.
 const checked=new Set(),roster=$('roster')
 let playing=false,focus=-1,timer=0
 const entries=practice.map((pet,i)=>{
  const b=element('button','pet-button')
  b.dataset.lesson=i
  b.innerHTML=portrait(pet)+'<span>'+pet.species+' · '+pet.height+' 格</span><i hidden>✓</i>'
  b.onclick=()=>{pause();inspect(i)}
  roster.append(b)
  return b
 })
 function pause(){
  playing=false;clearTimeout(timer)
  write($('play'),reduced.matches?'查看全部结果':checked.size===practice.length?'重播':checked.size?'继续逐张试':'逐张试一遍')
 }
 function inspect(i){
  focus=i
  if(i>=0)checked.add(i)
  const right=[...checked].filter(n=>nearest(practice[n].height,1).guess===practice[n].species).length
  write($('counter'),'已试 '+checked.size+' 张 · 答对 '+right+' 张')
  entries.forEach((b,n)=>{
   aria(b,'pressed',n===focus)
   aria(b,'label',name(practice[n])+(checked.has(n)?'，已答对':''))
   b.lastElementChild.hidden=!checked.has(n)
  })
  if(i<0)write($('self-note'),reduced.matches?'点一张图试试，或直接查看全部结果。':'点一张图试试，或让模型逐张作答。')
  else{
   const current=practice[i],hit=nearest(current.height,1).votes[0]
   write($('self-note'),'模型找到了同一张'+current.species+'图，耳高相差 '+hit.gap+' 格。'+(checked.size===9?'9 张全对。':''))
  }
  if(!playing)pause()
 }
 function reset(){pause();checked.clear();inspect(-1)}
 function step(){
  const i=entries.findIndex((_,n)=>!checked.has(n))
  if(i>=0)inspect(i)
  if(checked.size===practice.length){pause();return}
  timer=setTimeout(step,790)
 }
 $('reset').onclick=reset
 $('play').onclick=()=>{
  if(playing){pause();return}
  if(checked.size===practice.length)reset()
  if(reduced.matches){entries.forEach((_,i)=>checked.add(i));inspect(8);return}
  playing=true;write($('play'),'暂停');step()
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause()})
 reduced.addEventListener('change',()=>{pause();if(focus<0)inspect(-1)})
 reset()
 byId('question-pet',portrait(orange)+'<div><strong>橘猫 · 耳高 '+orange.height+' 格</strong><small>下方按耳高差从小到大排列</small></div>')
 const three=nearest(orange.height,3).votes
 const cards=three.map(({pet,gap},i)=>{
  const fig=element('figure','voter')
  fig.innerHTML=portrait(pet)+'<figcaption>'+pet.species+' · '+pet.height+' 格<b>差 '+gap+' 格</b><span></span></figcaption>'
  $('ballots').append(fig)
  return fig
 })
 choose('vote',1,v=>{
  const k=+v,{cats,rabbits,guess}=nearest(orange.height,k)
  cards.forEach((c,i)=>{
   c.classList.toggle('voting',i<k)
   write(c.querySelector('span'),i<k?'投给'+three[i].pet.species:'未投票')
  })
  byId('tally','猫 '+cats+' 票，兔子 '+rabbits+' 票<strong>模型选了'+guess+'</strong>'+mark(orange.species===guess))
 })
 function bar(id,label,results){
  const {correct,answers}=results
  const boxes=answers.map(a=>'<span class="'+(a.ok?'right':'wrong')+'">'+(a.ok?'✓':'×')+'</span>').join('')
  byId(id,'<div class="apart titlebar">'+label+'<b>答对 '+correct+' / 9</b></div><div class="cells" aria-hidden="true">'+boxes+'</div>')
 }
 function showAnswers(prefix,answers){
  const panel=$(prefix+'-grid')
  function select(i){
   const {pet,votes,cats,rabbits,guess,ok}=answers[i]
   Array.from(panel.children).forEach((b,n)=>aria(b,'pressed',i===n))
   const breakdown=votes.length===9?'全部 9 张一起投票。':'最接近的'+(votes.length===1?'是 ':'三张是 ')+votes.map(v=>v.pet.height+' 格的'+v.pet.species).join('、')+'。'
   byId(prefix+'-detail','<b>'+name(pet)+' · 模型选了'+guess+'</b> '+mark(ok)+'<p>'+breakdown+'猫 '+cats+' 票，兔子 '+rabbits+' 票。</p>')
  }
  const buttons=answers.map(({pet,ok,guess},i)=>{
   const b=element('button','pet-button')
   b.innerHTML=portrait(pet)+'<span>'+pet.species+' · '+pet.height+' 格</span><i class="'+(ok?'':'bad')+'">'+(ok?'✓':'×')+'</i>'
   aria(b,'label',name(pet)+'，模型选了'+guess+'，'+(ok?'正确':'错误')+'。查看投票')
   b.onclick=()=>select(i)
   return b
  })
  panel.replaceChildren(...buttons)
  const i=answers.findIndex(a=>!a.ok)
  select(i<0?0:i)
 }
 const threeButton=document.querySelector('[data-compare="3"]')
 const nineButton=document.querySelector('[data-compare="9"]')
 let forecast=''
 connect('forecast',value=>{
  if(!$('comparison-result').hidden)return
  forecast=document.querySelector('[data-forecast="'+value+'"]').textContent
  press('forecast',value)
  threeButton.disabled=false
  write($('prediction-note'),'点「看 3 张」，对照两份成绩。')
 })
 choose('compare',1,v=>{
  const k=+v,tr=score(practice,k),val=score(validation,k)
  if(k===3&&forecast&&$('comparison-result').hidden){
   $('predictions').hidden=true
   write($('compare-guide'),'切换投票的张数，对照练习题和验证题的成绩。哪种方法在新题上表现更好？')
   $('comparison-result').hidden=false
   nineButton.disabled=false
  }
  if(!$('comparison-result').hidden){
   const label=document.querySelector('[data-compare="'+k+'"]').textContent
   write($('forecast'),label+'，验证题答对 '+val.correct+' / '+val.answers.length+'。')
   const threeCorrect=score(validation,3).correct
   const hint=k===1?'练习题全对，为什么换一组图就错了 '+(val.answers.length-val.correct)+' 道？':
    k===3?'你刚才猜的是「'+forecast+'」。和「全看 9 张」比，哪种方法答对的验证题更多？':
    '看 3 张时答对了 '+threeCorrect+' 道。为什么多看了 6 张，反而少答对 '+(threeCorrect-val.correct)+' 道？'
   write($('prediction-note'),hint)
   const summary=k===1?'只看 1 张，模型答对了全部练习题，却只答对了 '+val.correct+' 道验证题。它可能太依赖个别训练图，出现了过拟合。':
    k===3?'在这组题上，从看 1 张改成看 3 张，值得。模型少答对了 2 道练习题，答对的验证题却从 5 道增加到 '+val.correct+' 道。':
    '全看 9 张，模型只答对了 '+val.correct+' 道验证题。无论耳高是多少，它都选猫，连练习题里的兔子也认不出来。这就是欠拟合。'
   write($('comparison-result'),summary)
  }
  bar('practice-score','练习题（训练图）',tr);bar('validation-score','验证题',val)
  const note=k===1?'用训练图出题，模型每次都能找到原图。换成验证题，有 '+(9-val.correct)+' 道答错了。':
   k===3?'有一道练习题用的是开头那只耳高 22 格的兔子。兔子给自己投了一票，另外两张（26 格和 17 格）都投给猫。结果，模型把兔子认成了猫。':
   '每道题都由同样的 9 张训练图投票。猫总是 5 票，兔子总是 4 票，所以模型每次都选猫。验证题里只有 '+val.correct+' 张猫图，模型就只答对了这 '+val.correct+' 道。'
  write($('change'),note)
  showAnswers('validation',val.answers)
 })
 byId('sealed',finalSet.map((_,i)=>'<span aria-hidden="true">'+(i+1)+'</span>').join(''))
 let pending=0,firstPick=0
 const submit=$('submit')
 function reveal(k){
  const results=score(finalSet,k)
  $('sealed').hidden=true;$('opened').hidden=false;$('confirm').hidden=true
  showAnswers('test',results.answers)
  const first=score(finalSet,firstPick).correct
  const cue=k===firstPick?'点下方的图查看投票。揭晓后再换方法，这套题就只能用来做比较。':
   '首次揭晓时，你选的是 '+firstPick+' 张，模型答对了 '+first+' 道。要重新测试，得换一套没看过的题。'
  const title=k===firstPick?'首次测试选了 '+k+' 张，答对 ':'换成 '+k+' 张投票，这套题答对 '
  byId('report','<strong>'+title+results.correct+' / 9</strong><br>'+cue)
 }
 connect('pick',value=>{
  pending=+value;press('pick',value)
  if(firstPick){reveal(pending);return}
  submit.disabled=false
  write($('report'),'你选了 '+pending+' 张投票。准备好就揭晓成绩。')
 })
 write($('report'),'先选 1 张、3 张或 9 张投票。')
 submit.onclick=()=>{
  if(!pending||firstPick)return
  firstPick=pending;reveal(pending)
 }
}
startReading()
