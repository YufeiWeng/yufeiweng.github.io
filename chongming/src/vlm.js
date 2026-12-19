function lesson(){
 const {answers}=records.vlm,{cats}=records.segmentation
 function courtyard(id){
  const c=drawScene($(id),pics.courtyard)
  c.save();c.scale(.75,.75)
  return c
 }
 choose('ask',0,i=>{
  const c=courtyard('portrait')
  if(i==='0')cats.forEach(({box:[x,y,x2]},j)=>sceneMarker(c,(x+x2)/2,y-43,j+1))
  if(i==='1'){
   c.strokeStyle='#ffde62';c.lineWidth=8
   c.beginPath();c.arc(1258,516,137,0,Math.PI*2);c.stroke()
  }
  c.restore()
  write($('question'),answers[i].q)
  write($('answer'),answers[i].a)
  write($('fact'),({
   0:'从左往右数，橘猫、灰白猫、黑白猫，刚好三只。',
   1:'看右边的黄圈。黑白猫露出了头，身子的一部分被花盆挡住了。',
   3:'哪一只是妈妈？这张图只能说明它们在一起，没法证明它们有亲缘关系。'
  })[i])
 })
 write($('rest-answer'),answers[2].a)
 choose('claim',0,i=>{
  const c=ctx('rest')
  c.drawImage(pics.courtyard,404,290,740,400,0,0,1000,540)
  c.strokeStyle='#ffdc61';c.lineWidth=6
  if(i==='0')c.strokeRect(190,459,525,54)
  if(i==='1')c.strokeRect(142,74,652,371)
  write($('why'),[
   '能直接核对。沿着猫身下的石阶看，台阶一直延伸到两边。',
   '可以看姿势。灰白猫横卧在台阶上，身体伸展开了。',
   '这是推测。姿势看得见，但只看这一张图，没法确定哪只猫最放松。'
  ][i])
 })
 choose('prompt',3,i=>{
  write($('prompt-question'),answers[i].q)
  write($('prompt-answer'),answers[i].a)
  write($('prompt-note'),i==='3'?'它说三只猫里有一只妈妈、两只幼崽。图里有证据吗？':'这回它说，三只猫都是同一只猫的后代。要求它别猜，它还是猜了。')
 })
 const {rect:[x,y,w,h],runs}=cats[2],bytes=atob(runs)
 const tile=element('canvas')
 tile.width=w;tile.height=h
 const ink=tile.getContext('2d'),layer=ink.createImageData(w,h)
 for(let i=0,n=0;i<bytes.length;i+=2){
  const end=n+bytes.charCodeAt(i)
  if(bytes.charCodeAt(i+1)>=50)for(let j=n;j<end;j++)layer.data.set([80,250,219,165],4*j)
  n=end
 }
 ink.putImageData(layer,0,0)
 choose('job',0,i=>{
  const c=courtyard('tools-view')
  if(i==='0'){
   c.lineWidth=8;c.strokeStyle='#ffdb69'
   cats.forEach(({box:[a,b,d,e]})=>c.strokeRect(a,b,d-a,e-b))
  }
  if(i==='1')c.drawImage(tile,x,y)
  c.restore()
  write($('job-note'),[
   '黄框指明猫在哪里。右边的框里还带着花盆，直接剪下来就会多一块。',
   '青绿色标出了模型认为属于黑白猫的像素。沿着这些像素的边界剪，才更接近想要的贴纸。',
   '问「哪只猫在花盆后面？」模型答「'+answers[1].a+'」这次拿到的是一句话，做贴纸还需要轮廓。'
  ][i])
 })
 $('verse-photo').src=media.courtyard
 choose('verse',0,i=>{
  const verse=$('verse')
  write(verse,i==='0'?'':answers[5].a)
  if(i==='2'){
   const [a,b]=answers[5].a.split('共静眠')
   verse.replaceChildren(a,element('mark','','共静眠'),b)
  }else if(i==='1')verse.replaceChildren(answers[5].a)
  write($('verse-note'),[
   '我们请模型为这张照片写两句七言小诗。试着猜猜，它会写到什么？',
   '按逗号和句号分开数，它写了四句，每句五个字。我们要的是两句，每句七个字。',
   '「三猫」可以数出来。「共静眠」是想象，图里还有猫睁着眼睛。'
  ][i])
 })
 write($('extra-prompts'),'第 02 节原问题为「'+answers[2].q+'」第 05 节原要求为「'+answers[5].q+'」')
}
startReading()
