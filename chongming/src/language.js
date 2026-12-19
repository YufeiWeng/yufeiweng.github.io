function lesson(){
 const {prompts,pieces,start,branches}=records.language
 const pct=v=>v.toFixed(1)+'%'
 let pet
 choose('pet',0,i=>{
  pet=i
  $('kitten').style.display=i==='0'?'':'none'
  $('bunny').style.display=i==='1'?'':'none'
  write($('stem'),prompts[i].text)
  write($('ending'),'……')
  write($('guess'),'先想一个你觉得顺口的接法。')
  $('reveal').disabled=false
 })
 $('reveal').onclick=()=>{
  const answer=prompts[pet].top[0][1]
  write($('ending'),answer)
  write($('guess'),'模型把「'+answer+'」排在第一位。你想的也是这个吗？')
  $('reveal').disabled=true
 }
 choose('split',0,i=>{
  const group=pieces[i],s=group.map(t=>t[1]).join('')
  write($('whole'),s)
  $('chunks').replaceChildren(...group.map(([,v],j)=>{
   const b=element('button','token',v)
   b.dataset.piece=j
   return b
  }))
  choose('piece',group.length-1,j=>{
   const [id,v]=group[j]
   write($('piece-id'),'「'+v+'」在词表中的编号是 '+id+'。这块占 '+Array.from(v).length+' 个字符。')
  })
  write($('split-note'),s.length+' 个字符，拆成 '+group.length+' 个词元。'+['「猫」和「鱼」各占一块。','「胡萝卜」只占一块，一步就能写完。','最后的句号也有自己的编号。'][i])
 })
 const bars=Array.from({length:6},()=>rowMeter($('candidates'),'','',0))
 bars[0].classList.add('hot')
 choose('odds',0,i=>{
  const {text,top}=prompts[i],rest=100-top.reduce((a,t)=>a+t[2],0)
  write($('prefix'),text+'……')
  ;[...top,[null,'其余合计',rest]].forEach(([,v,n],j)=>{
   const bar=bars[j]
   write(bar.firstChild,v)
   write(bar.lastChild,pct(n))
   bar.querySelector('i').style.width=n+'%'
  })
  write($('prob-note'),'接在「'+text+'」后面，「'+top[0][1]+'」排第一，模型给它的概率是 '+pct(top[0][2])+'。')
 })
 let path,n,playing=false
 function pause(){
  stop('generate');playing=false;write($('play'),'连续写')
 }
 function draw(){
  const part=path.slice(0,n),done=n===path.length
  const [,word,prob]=part[n-1]
  $('sentence').replaceChildren(start+part.slice(0,-1).map(t=>t[1]).join(''),element('em','',word))
  $('steps').replaceChildren(...part.map(([,s],j)=>element('span','token'+(j===n-1?' active':''),s)))
  $('one').disabled=$('play').disabled=done
  if(done)pause()
  write($('compose-note'),(n===1?'第一块':'第 '+n+' 块')+'是「'+word+'」，这一步的概率是 '+pct(prob)+'。'+(done?'这段回放到这里结束。':'下一步会把它也算进前文。'))
 }
 function advance(){
  if(n<path.length){n++;draw()}
  if(playing)motion('generate',870,()=>{},advance)
 }
 function reset(){pause();n=1;draw()}
 choose('branch',0,i=>{path=branches[i];reset()})
 $('again').onclick=reset
 $('one').onclick=()=>{pause();advance()}
 $('play').onclick=()=>{
  if(playing){pause();return}
  playing=true;write($('play'),'暂停');advance()
 }
 const {text,top}=prompts[2]
 $('blind').replaceChildren(text,element('em','',top[0][1]))
 write($('blind-prob'),'模型把「'+top[0][1]+'」排在第一位，给它的概率是 '+pct(top[0][2])+'。')
 $('proof').src=media.courtyard
 function reveal(on){
  $('proof').hidden=!on;$('cover-note').hidden=on
  aria($('turn'),'expanded',on)
  write($('turn'),on?'盖上合影':'翻开合影')
  write($('check-note'),on?'左边明明是橘猫。模型只根据文字接了「黑色」，它没看过这张图。':'你记得左边那只猫的毛色吗？')
 }
 $('turn').onclick=()=>reveal($('proof').hidden)
 reveal(false)
}
startReading()
