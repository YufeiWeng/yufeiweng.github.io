const fs=require('node:fs')
const path=require('node:path')
const {createHash}=require('node:crypto')
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
const svg=read('src/phoenix-eye.svg')
const readerSwitcher=require('../ai/switcher.cjs')
const ox=read('../ai/shenji.svg')
const modes=['cat-reference','cat-input','cat-linear','cat-sr','shirt-horizontal','shirt-vertical','shirt-input','shirt-sr']
const samples=Object.fromEntries([...modes,'cnn-input'].map(id=>[id,'data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'media',id+'.png')).toString('base64')]))
const binary=file=>fs.readFileSync(path.join(__dirname,'media',file)).toString('base64')
samples.courtyard='data:image/webp;base64,'+binary('courtyard.webp')
function chapter(file,keys,scripts,style=''){
 const data=Object.fromEntries(keys.map(k=>[k,samples[k]]))
 const engine=read('src/common.js').replace('/*samples*/{}',()=>JSON.stringify(data))+'\n'+scripts.map(n=>read('src/'+n+'.js')).join('\n')
 return read('src/'+file+'.html')
   .replace('<!--icon-->',()=>'<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')+'">')
   .replace('<!--notes-->',()=>read('src/notes.html'))
   .replace('/*styles*/',()=>read('src/style.css')+(style?read('src/'+style):''))
   .replace('/*engine*/',()=>engine)
}
const text=chapter('index',modes,['means','story'],'gray.css')
const edges=chapter('edges',['cat-reference'],['edges','edge-art'],'edges.css')
const filters=chapter('convolution',['cat-reference'],['filters','filter-views','filter-lab'],'filters.css')
const features=chapter('features',['cat-reference'],['player','feature-lines','features','feature-art'],'features.css')
const cnn=chapter('cnn',['cat-reference','cnn-input'],['player','cnn-train','cnn-demo','mnist','mnist-lab','cnn'],'cnn.css')
 .replace('/*observations*/{}',()=>read('media/cnn.json').trim())
 .replace('/*mnist*/{}',()=>read('media/mnist.json').trim())
const detection=chapter('detection',['courtyard'],['player','detection'],'lesson.css')
 .replace('/*measurements*/{}',()=>read('media/detection.json').trim())
const segmentation=chapter('segmentation',['courtyard'],['postcard','segmentation'],'lesson.css')
 .replace('/*segStyle*/',()=>read('src/segmentation.css'))
 .replace('/*masks*/{}',()=>read('media/segmentation.json').trim())
const editions=read('src/ct-editions.css')
const ct=chapter('ct',[],['player','ct-volume','ct'],'lesson.css')
 .replace('/*editions*/',()=>editions)
 .replace('/*planes*/""',()=>JSON.stringify(binary('chest.dat')))
const doctor=chapter('ct-doctor',[],['ct-doctor'],'lesson.css')
 .replace('/*editions*/',()=>editions)
 .replace('/*doctorStyles*/',()=>read('src/ct-doctor.css'))
 .replace('/*doctorData*/""',()=>JSON.stringify(binary('ct-doctor.dat')))
 .replace('/*findings*/{}',()=>read('media/ct-doctor.json').trim())
// These standalone pages are served directly at /chongming/ by the static site.
const pages={
 'index.html':text,
 'edges.html':edges,
 'convolution.html':filters,
 'features.html':features,
 'cnn.html':cnn,
 'detection.html':detection,
 'segmentation.html':segmentation,
 'ct.html':ct,
 'ct-doctor.html':doctor,
 'plate.html':text.replace('<body>','<body data-start="shirts">'),
 'average.html':text.replace('<body>','<body data-start="averages">')
}
require('./course.cjs')(pages,chapter,read)
// Serve the same OCR code as a dedicated same-origin worker and in the offline file.
fs.writeFileSync(path.join(__dirname,'ocr-worker.js'),require('./src/ocr/build.cjs').worker)
const relatedStyle=read('src/related.css')
for(const [name,html] of Object.entries(pages)){
 const lesson=html.includes('class="related-lab"')?html.replace('</style>',()=>relatedStyle+'</style>'):html
 pages[name]=readerSwitcher(lesson,'chongming',svg,ox)
 fs.writeFileSync(path.join(__dirname,name),pages[name])
}
for(const [file,html] of Object.entries(pages)){
 console.log(file,Buffer.byteLength(html),createHash('sha256').update(html).digest('hex'))
}
