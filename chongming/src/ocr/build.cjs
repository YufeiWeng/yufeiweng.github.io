// Bundle the offline engine only in this elective. Reuse the course template and table of contents.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto')
const read=f=>fs.readFileSync(path.join(__dirname,f))
const text=f=>read(f).toString()
const site=f=>text('../'+f)
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const vendor=(file,hash)=>{
 const bytes=read('vendor/'+file)
 if(crypto.createHash('sha256').update(bytes).digest('hex')!==hash)throw Error('Unexpected asset '+file)
 return bytes
}
const pack=(name,hash)=>zlib.gzipSync(vendor(name,hash),{level:9}).toString('base64')
const assets={
 wasm:pack('tesseract-core-lstm.wasm','66b17df6e20c5329a17ffa9c202a47eaa3e32500b253d4c7f38e7f2bc01457c3'),
 chi_sim:pack('chi_sim.traineddata','a5fcb6f0db1e1d6d8522f39db4e848f05984669172e584e8d76b6b3141e1f730'),
 eng:pack('eng.traineddata','7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2')
}
const worker=[vendor('tesseract-core-lstm.js','6510efc4e8b45c5465df30679b9911ffe0071cd2ee982fa064e6f5136ef2de85').toString(),text('recognize.js'),text('worker.js')].join('\n')
const workerURL='https://yweng.dev/chongming/ocr-worker.js'
const version=crypto.createHash('sha256').update(worker).digest('hex').slice(0,12)
module.exports=function buildOcr(){
 const [sections,sources]=text('chapter.html').split('<!--sources-->')
 const chapters=Array.from(sections.matchAll(/<section id="([\w-]+)" data-label="([^"]+)"/g))
 if(!sources||chapters.length!==5)throw Error('Section count')
 const links=chapters.map(([,id,title])=>'<a href="#'+id+'">'+title+'</a>').join('\n    ')
 const fields={slug:'ocr',series:'视觉实验',name:'OCR 文字识别',number:'选读',title:'照片里的取餐号，怎么复制？',description:'从一张咖啡小票看懂 OCR 怎么找字、认字，再用自己的图片离线提取文字。',links,navigation:'<a class="read-more" href="index.html">← 重明 · 视觉入门</a><a class="read-more" href="#first">回到开头 ↑</a>',sections,sources}
 const script=[site('common.js'),site('reading.js').replace(/^\/\/.*\n/,'').replace('/*records*/{}',()=>text('observations.json')),text('tool.js'),text('lesson.js')].join('\n')
 if([worker,script].some(s=>/<\/script/i.test(s)))throw Error('Invalid script')
 const html=site('reading.html')
  .replace(/{{(\w+)}}/g,(_,k)=>fields[k])
  .replace("script-src 'unsafe-inline';","script-src 'unsafe-inline' 'wasm-unsafe-eval'; worker-src blob: "+workerURL+";")
  .replace('<!--icon-->',()=>'<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,'+Buffer.from(site('phoenix-eye.svg')).toString('base64')+'">')
  .replace('<!--logo-->',()=>site('phoenix-eye.svg'))
  .replace('/*styles*/',()=>site('style.css')+site('lesson.css'))
  .replace('/*readingStyles*/',()=>site('reading.css')+text('chapter.css'))
  .replace('<!--table-->',()=>text('table.svg'))
  .replaceAll('@@receipt@@',()=>'data:image/png;base64,'+read('receipt.png').toString('base64'))
  .replace('@@notices@@',()=>escape(text('vendor/NOTICES.txt')))
  .replace('<script>/*engine*/</script>',()=>'<script type="text/plain" id="worker-source">'+worker+'</script>\n<script type="application/json" id="files">'+JSON.stringify(assets)+'</script>\n<script>'+script+'</script>')
  .replace('@@ocr-worker@@',workerURL+'?v='+version)
 if(/undefined<\/|{{\w+}}|@@\w+@@/.test(html))throw Error('Unresolved template')
 return html
}
module.exports.worker=worker
