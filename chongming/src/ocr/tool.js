function setupTool(){
 const canvas=$('input-image'),pen=ctx('input-image'),result=$('output'),run=$('run'),file=$('file')
 let source=$('ticket'),turns=0,worker=null,url='',revision=0,languages='chi_sim+eng',loading=false
 // On the public site the document policy permits same-origin workers. Load the
 // script before any picture is chosen. The offline page stays self-contained.
 const workerURL='@@ocr-worker@@'
 let hosted=null
 function prepareWorker(){
  if(hosted||!window.Worker||location.origin!==new URL(workerURL).origin)return
  try{
   const thread=new Worker(workerURL)
   hosted=thread
   thread.onerror=()=>{thread.terminate();if(hosted===thread)hosted=null}
  }catch{} // Fall back to the embedded worker if the script is unavailable.
 }
 const note=text=>write($('feedback'),text)
 const update=()=>{
  $('copy-text').disabled=$('save').disabled=!result.value.trim()
  write($('transfer-note'),'')
 }
 function clear(){
  result.value=''
  update()
 }
 function stopJob(finished=false){
  revision++
  if(worker&&worker===hosted){
   if(finished)worker.onmessage=worker.onerror=null
   else{worker.terminate();hosted=null;prepareWorker()}
  }else worker?.terminate()
  worker=null
  if(url)URL.revokeObjectURL(url)
  url=''
  write(run,'识别文字')
  result.disabled=false
  run.disabled=loading
  aria(result,'busy',false)
 }
 function render(){
  clear()
  const w=source.naturalWidth,h=source.naturalHeight,scale=Math.min(1,2000/Math.max(w,h))
  const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
  canvas.width=turns%2?height:width
  canvas.height=turns%2?width:height
  pen.fillStyle='white'
  pen.fillRect(0,0,canvas.width,canvas.height)
  pen.save()
  pen.translate(canvas.width/2,canvas.height/2)
  pen.rotate(turns*Math.PI/2)
  pen.drawImage(source,-width/2,-height/2,width,height)
  pen.restore()
  const which=source===$('ticket')?'示例小票':'本机图片'
  aria(canvas,'label','待识别的'+which)
  write($('dimensions'),which+' · '+canvas.width+' × '+canvas.height)
 }
 function ready(){
  loading=false
  $('rotate').disabled=run.disabled=false
 }
 function reset(){
  ready()
  stopJob()
  file.value=''
  source=$('ticket')
  turns=0
  languages='chi_sim+eng'
  press('lang',languages)
  render()
  note('当前是示例小票。')
 }
 $('back').onclick=reset
 $('select-image').onclick=()=>file.click()
 $('rotate').onclick=()=>{
  stopJob()
  turns=(turns+1)%4
  render()
  note('请确认文字朝上，再点「识别文字」。')
 }
 file.onchange=async()=>{
  const image=file.files[0]
  file.value=''
  if(!image)return
  stopJob()
  const id=revision
  loading=true
  $('rotate').disabled=run.disabled=true
  note('正在本机读取图片…')
  let local
  try{
   const bytes=new Uint8Array(await image.slice(0,12).arrayBuffer())
   const header=String.fromCharCode(...bytes)
   const type=header.startsWith('\x89PNG\r\n\x1a\n')?'image/png':header.startsWith('\xff\xd8\xff')?'image/jpeg':
     header.startsWith('RIFF')&&header.slice(8)==='WEBP'?'image/webp':''
   if(!type)throw Error('format')
   local=URL.createObjectURL(image.slice(0,image.size,type))
   const img=new Image()
   img.src=local
   await img.decode()
   if(revision!==id)return
   source=img
   turns=0
   render()
   note('请确认图片方向和语言，再点「识别文字」。')
  }catch{
   if(revision===id)note('这张图打不开，当前图片未更换。请选 JPG、PNG 或 WebP 图片。')
  }finally{
   if(local)URL.revokeObjectURL(local)
   if(revision===id)ready()
  }
 }
 press('lang',languages)
 connect('lang',lang=>{
  if(loading||lang===languages)return
  stopJob()
  languages=lang
  press('lang',lang)
  note('语言已切换。点「识别文字」后，结果才会更新。')
 })
 function fail(id,reason){
  if(id!==revision)return
  stopJob()
  note(reason==='policy'?'网页的安全策略阻止了识别程序启动。换图片或切换语言也无法解决。':'本机识别未完成。请用新版浏览器重新打开本页，或试试更小、更清晰的图片。')
 }
 run.onclick=async()=>{
  if(worker){
   stopJob()
   note('已停止识别。')
   return
  }
  if(!window.WebAssembly||!window.Worker||!window.DecompressionStream){
   note('当前浏览器缺少本机识别所需的功能。请用新版 Chrome、Edge 或 Safari 打开。')
   return
  }
  const id=++revision
  try{
   if(hosted)worker=hosted
   else{
    url=URL.createObjectURL(new Blob([$('worker-source').textContent],{type:'text/javascript'}))
    worker=new Worker(url)
   }
   worker.onerror=()=>fail(id)
   worker.onmessage=({data})=>{
    if(id!==revision)return
    if(data.error){fail(id,data.error);return}
    stopJob(true)
    result.value=data.text
    update()
    note(data.text?'识别完成。请对照原图检查文字，直接在下方修改。':'没读出文字。请检查图片方向，或换一张字更清楚的图。')
   }
   clear()
   result.disabled=true
   aria(result,'busy',true)
   write(run,'停止识别')
   note('正在本机识别，请稍候…')
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
   const png=new Uint8Array(await blob.arrayBuffer())
   if(id!==revision)return
   const assets=JSON.parse($('files').textContent)
   worker.postMessage({png,assets,languages},[png.buffer])
  }catch{fail(id)}
 }
 result.oninput=update
 $('copy-text').onclick=()=>copyFrom(result,$('transfer-note'),'已复制文字。')
 $('save').onclick=()=>{
  const link=element('a')
  link.download='重明-识别结果.txt'
  link.href=URL.createObjectURL(new Blob(['\ufeff',result.value],{type:'text/plain;charset=utf-8'}))
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  write($('transfer-note'),'已请求保存。如果浏览器不支持下载，可以复制文字。')
 }
 addEventListener('pagehide',()=>{hosted?.terminate();hosted=null;reset()})
 addEventListener('pageshow',e=>{if(e.persisted)prepareWorker()})
 prepareWorker()
 reset()
}
