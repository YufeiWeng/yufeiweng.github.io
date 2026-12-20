const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const core=require('./vendor/tesseract-core-lstm.js')
const recognize=require('./recognize.js')
const read=name=>fs.readFileSync(path.join(__dirname,name))
const unpack=name=>read('vendor/'+(name==='wasm'?'tesseract-core-lstm.wasm':name+'.traineddata'))
;(async()=>{
 const png=read('receipt.png'),results={}
 for(const mode of ['chi_sim+eng','chi_sim']){
  const record=await recognize(core,unpack,png,mode)
  assert.equal(record.boxes.length,5)
  assert.equal(record.text.split('\n').length,5)
  results[mode]=record
 }
 const json=JSON.stringify(results,null,2)+'\n'
 if(process.argv.includes('--write'))fs.writeFileSync(path.join(__dirname,'observations.json'),json)
 else assert.equal(json,read('observations.json').toString())
 console.log('Reproduced both readings.',results)
})().catch(e=>{console.error(e.message,e.stack?.slice(-260));process.exitCode=1})
