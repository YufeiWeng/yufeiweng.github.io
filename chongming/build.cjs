const fs=require('node:fs')
const path=require('node:path')
const {createHash}=require('node:crypto')
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
const svg=read('src/phoenix-eye.svg')
const modes=['cat-reference','cat-input','cat-linear','cat-sr','p3-reference','p8-reference','p3-input','p3-sr','p8-input','p8-sr','shift3-input','shift3-sr','shift8-input','shift8-sr','mean3-sr','mean8-sr','mean3-input','mean8-input']
const samples=Object.fromEntries(modes.map(id=>[id,'data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'media',id+'.png')).toString('base64')]))
function chapter(file,keys,scripts,style=''){
 const data=Object.fromEntries(keys.map(k=>[k,samples[k]]))
 const engine=read('src/common.js').replace('/*samples*/{}',()=>JSON.stringify(data))+'\n'+scripts.map(n=>read('src/'+n+'.js')).join('\n')
 return read('src/'+file+'.html')
   .replace('<!--logo-->',()=>svg)
   .replace('<!--icon-->',()=>'<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')+'">')
   .replace('<!--notes-->',()=>read('src/notes.html'))
   .replace('/*styles*/',()=>read('src/style.css')+(style?read('src/'+style):''))
   .replace('/*engine*/',()=>engine)
}
const text=chapter('index',modes,['means','plate','story'])
const edges=chapter('edges',['cat-reference'],['edges','edge-art'],'edges.css')
const filters=chapter('convolution',['cat-reference'],['filters','filter-views','filter-lab'],'filters.css')
// These standalone pages are served directly at /chongming/ by the static site.
const pages={
 'index.html':text,
 'edges.html':edges,
 'convolution.html':filters,
 'plate.html':text.replace('<body>','<body data-start="plate">'),
 'average.html':text.replace('<body>','<body data-start="averages">')
}
for(const [name,html] of Object.entries(pages)){
 fs.writeFileSync(path.join(__dirname,name),html)
}
console.log('Chapter',Buffer.byteLength(text),createHash('sha256').update(text).digest('hex'))
console.log('Edges',Buffer.byteLength(edges),createHash('sha256').update(edges).digest('hex'))
console.log('Filters',Buffer.byteLength(filters),createHash('sha256').update(filters).digest('hex'))
