'use strict'
function filterLab(){
 const photo=$('result'),picker=$('pick'),status=$('lab-status'),view=$('peek')
 const buttons=kernelOnes.map((_,i)=>{
  const el=document.createElement('button')
  el.onclick=()=>select(i)
  el.onkeydown=e=>{
   const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-3,ArrowDown:3}[e.key]
   if(!delta)return
   e.preventDefault()
   select(clamp(i+delta,0,8));buttons[selected].focus()
  }
  $('kernel').append(el);return el
 })
 let preset,params,selected=4,original=false,subject=gray,job=0,frame=0
 const baseMessage=()=>subject===gray?'照片只在本页处理，不上传。保存为灰度 PNG。':'只在本页处理。清除后恢复 Chelsea。'
 function hideExport(){
  $('export').hidden=true
  $('export-image').removeAttribute('src')
  write(status,baseMessage())
 }
 function select(index){
  selected=index
  const val=params.k[index]
  buttons.forEach((el,i)=>{
   const k=params.k[i]
   const position='第 '+(1+Math.floor(i/3))+' 行第 '+(i%3+1)+' 列'
   aria(el,'pressed',i===selected);aria(el,'label',position+'，权重 '+k)
   write(el,k<0?'−'+(-k):k);el.className=k===0?'zero':k>0?'positive':'negative'
   if(i===selected)write($('selected-label'),position)
  })
  progress($('number'),val)
  write($('selected-value'),val)
  $('minus').disabled=val<=-9;$('plus').disabled=val>=9
 }
 function changed(){
  const r=rules[preset]
  return r.k.some((v,i)=>params.k[i]!==v)||params.div!==(r.div||1)||params.add!==(r.add||0)||params.abs!==!!r.abs
 }
 function draw(){
  cancelAnimationFrame(frame);frame=0
  const custom=changed()
  const shown=original?subject:transform(subject,params)
  paintMono(shown,photo)
  const name=original?'原图':custom?'自定义':rules[preset].name
  write($('filter-tag'),name)
  aria(photo,'label',(subject===gray?'Chelsea':'本机照片')+' · '+name)
  write(view,original?'回到效果':'对照原图')
  aria(view,'pressed',original)
  $('save').disabled=original||$('choose').disabled
  const steps=['把九个乘积加起来']
  if(params.abs)steps.push('结果为负就去掉负号')
  if(params.div!==1)steps.push('除以 '+params.div)
  if(params.add)steps.push(params.add<0?'再减 '+(-params.add):'再加 '+params.add)
  if(steps.length===1)steps.push('小于 0 显示为黑色，大于 255 显示为白色')
  write($('scale-note'),steps.join('，')+'。')
  const sum=total(params.k)
  const average=preset==='blur'&&params.k.every(n=>n>=0)&&sum>0&&params.div!==sum&&!params.add&&!params.abs
  const msg=average?'权重合计 '+sum+'，除数是 '+params.div+'。要取加权平均，展开「调整除数和亮度」，把除数调到 '+sum+'。':
   custom?'这张小表的九个数相加是 '+sum+'。试试继续改动。':rules[preset].hint
  write($('recipe'),original?'现在看的是原图。点「回到效果」继续对比。':msg)
  $('reset-kernel').disabled=!custom
 }
 function edit(){
  original=false;hideExport()
  cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)
 }
 function use(key){
  preset=key
  const {k,div=1,add=0,abs=false}=rules[key]
  params={k:k.slice(),div,add,abs}
  original=false;hideExport()
  press('preset',key);select(4)
  onSlide('divisor',div);onSlide('offset',add);$('abs').checked=abs
  draw()
 }
 function setWeight(n){
  params.k[selected]=clamp(n,-9,9)
  select(selected);edit()
 }
 for(const [name,key] of [['divisor','div'],['offset','add']]){
  $(name).oninput=()=>{params[key]=Number($(name).value);onSlide(name,params[key]);edit()}
 }
 $('abs').onchange=()=>{params.abs=$('abs').checked;edit()}
 $('number').oninput=()=>setWeight(+$('number').value)
 $('minus').onclick=()=>setWeight(params.k[selected]-1)
 $('plus').onclick=()=>setWeight(params.k[selected]+1)
 $('reset-kernel').onclick=()=>use(preset)
 view.onclick=()=>{original=!original;hideExport();draw()}
 connect('preset',use)
 $('choose').onclick=()=>picker.click()
 picker.onchange=async()=>{
  const file=picker.files[0]
  if(!file)return
  picker.value=''
  hideExport()
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>30*1024*1024){
   write(status,'请选择 30 MiB 以内的 JPG、PNG 或 WebP。');return
  }
  const token=++job
  $('choose').disabled=true;$('clear').hidden=false;$('save').disabled=true
  write(status,'正在本机读取图片…')
  const url=URL.createObjectURL(file)
  try{
   const img=new Image()
   img.src=url;await img.decode()
   if(token!==job)return
   const scale=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight))
   const temp=makeCanvas(Math.max(1,Math.round(img.naturalWidth*scale)),Math.max(1,Math.round(img.naturalHeight*scale)))
   const c=temp.getContext('2d')
   c.fillStyle='white';c.fillRect(0,0,temp.width,temp.height);c.drawImage(img,0,0,temp.width,temp.height)
   subject=monoOf(temp)
   original=false
   write($('choose'),'换一张照片')
   hideExport()
  }catch(error){
   if(token===job)write(status,'读不出这张图片，请换一张照片。')
  }finally{
   URL.revokeObjectURL(url)
   if(token===job){
    $('choose').disabled=false;$('clear').hidden=subject===gray;draw()
   }
  }
 }
 function clear(){
  job++;picker.value='';subject=gray
  $('clear').hidden=true;$('choose').disabled=false;write($('choose'),'用自己的照片')
  use('sharpen')
 }
 $('clear').onclick=clear
 window.addEventListener('pagehide',()=>{if(subject!==gray||!$('clear').hidden||!$('export').hidden)clear()})
 $('save').onclick=()=>{
  draw()
  const png=photo.toDataURL('image/png')
  const a=document.createElement('a')
  a.href=png;a.download='chongming-filter.png'
  document.body.append(a);a.click();a.remove()
  $('export-image').src=png;$('export').hidden=false
  write(status,'如未自动下载，可长按下图或右键保存。')
 }
 $('close-export').onclick=hideExport
 clear()
}
