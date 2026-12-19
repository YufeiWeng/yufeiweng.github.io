function lesson(){
 const {visual,text,images,labels,scale}=records.clip
 const alt=['猫咪 Chelsea 的脸部特写','蓝白横条纹 T 恤','院子里的三只猫','蓝白竖条纹 T 恤']
 const score=(i,j)=>visual[i].reduce((sum,x,k)=>sum+x*text[j][k],0)
 function picture(i){
  const img=element('img')
  img.src=media[images[i]];img.alt=alt[i]
  return img
 }
 const preview=[0,1,2].map(i=>picture(i))
 $('album').append(...preview)
 choose('query',2,s=>{
  const j=+s,order=[0,1,2].sort((a,b)=>score(b,j)-score(a,j)),best=order[0]
  write($('search-text'),labels[j])
  $('match').src=media[images[best]];$('match').alt=alt[best]
  preview.forEach((img,i)=>img.classList.toggle('selected',i===best))
  write($('match-note'),'搜「'+labels[j]+'」，排第一的是'+alt[best]+'。')
 })
 const order=[2,0,1],keys=[0,1,2],board=$('board'),choices=[-1,-1,-1]
 board.append(element('span','mini','说明 ↓'),...order.map(picture))
 const cells=keys.map(j=>{
  board.append(element('span','desc',labels[j]))
  return order.map(i=>{
   const btn=element('button')
   aria(btn,'label',labels[j]+'配给'+alt[i])
   btn.onclick=()=>{choices[j]=i;refresh(j)}
   board.append(btn)
   return btn
  })
 })
 function refresh(last){
  let count=0
  cells.forEach((row,j)=>{
   if(choices[j]===j)count++
   row.forEach((btn,k)=>{
    const selected=order[k]===choices[j]
    aria(btn,'pressed',selected)
    btn.classList.toggle('mismatch',selected&&choices[j]!==j)
    write(btn,!selected?'·':choices[j]===j?'✓':'×')
   })
  })
  write($('board-note'),count===3?'三张都配好了。三个勾就是这组练习的原始配对。':last!=null&&choices[last]!==last?'再看看「'+labels[last]+'」里的线索。你选中的是'+alt[choices[last]]+'。':'已配对 '+count+' / 3。每一行找一张图。')
 }
 $('board-reset').onclick=()=>{choices.fill(-1);refresh()}
 $('show-pairs').onclick=()=>{keys.forEach(j=>choices[j]=j);refresh()}
 refresh()
 const turn=rangeControl('turn-text',d=>{
  const theta=d*Math.PI/180,x=Math.cos(theta),y=Math.sin(theta)
  $('arc').setAttribute('d','M200 168h55A55 55 0 0 0 '+(200+x*55)+' '+(168-y*55)+'Z')
  $('needle').setAttribute('transform','rotate('+(-d)+' 200 168)')
  $('word-label').setAttribute('x',200+168*x)
  $('word-label').setAttribute('y',149-134*y)
  write($('degrees'),d+'°');press('angle',String(d))
  write($('coords'),'图片（1，0）　文字（'+x.toFixed(2)+'，'+y.toFixed(2)+'）')
  write($('cosine'),'余弦相似度　'+x.toFixed(2))
  write($('direction'),d===0?'方向完全一致。':d===90?'两根箭头互相垂直，相似度为 0。':d===180?'方向完全相反。':'箭头的夹角越小，方向越接近，相似度越高。')
 })
 connect('angle',d=>turn(+d))
 for(const [label,v] of [['图片',visual[0]],['文字',text[0]]])$('vectors').append(element('p','',label+'　'+v.slice(0,4).map(n=>n.toFixed(4)).join('，')+'，…'))
 $('vectors').append(element('p','','这对图文的相似度为 '+score(0,0).toFixed(4)+'。'))
 $('chelsea').src=media[images[0]]
 choose('set',0,s=>{
  const ids=s==='0'?[3,4]:[3,4,0]
  const vals=ids.map(j=>score(0,j)),high=Math.max(...vals)
  const raw=vals.map(n=>Math.exp((n-high)*scale)),total=raw.reduce((x,y)=>x+y,0)
  const pct=raw.map(n=>100*n/total)
  $('ranks').replaceChildren(...ids.map((id,i)=>{
   const row=element('div','rank'+(vals[i]===high?' selected':''))
   row.append(element('span','',labels[id]),element('span','',vals[i].toFixed(4)),element('b','',(pct[i]<.01?'<0.01':pct[i].toFixed(2))+'%'))
   return row
  }))
  write($('choice-note'),s==='0'?'只有这两句时，「一只老虎」排第一。它占了 '+pct[1].toFixed(2)+'%，可照片里明明是只猫。':'「一只老虎」这句说明的相似度仍是 '+vals[1].toFixed(4)+'。加上更相符的描述后，它分到的比例降到了 '+pct[1].toFixed(2)+'%。')
 })
 choose('stripe',5,s=>{
  const j=+s,results=[1,3].map(i=>score(i,j))
  write($('stripe-query'),'「'+labels[j]+'」')
  $('shirts-pair').replaceChildren(...[1,3].map((id,k)=>{
   const best=results[k]>results[1-k]
   const box=element('div','garment'+(best?' selected':''))
   box.append(picture(id),element('span','',(k?'竖纹':'横纹')+' · '+results[k].toFixed(4)),element('strong','',best?'第 1 名':'第 2 名'))
   return box
  }))
  write($('stripe-note'),s==='5'?'这次找对了。横纹的分数更高。':'搜竖纹，横纹还是第一名。两件衣服的分数相差不到 0.001，这次模型排错了。')
 })
}
startReading()
