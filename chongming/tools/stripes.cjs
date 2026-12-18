// Recreate the chapter's two teaching illustrations and run Swin2SR on each thumbnail.
// Usage: node tools/stripes.cjs /path/to/model.onnx (sharp 0.35.5, onnxruntime-node 1.22.0).
const fs=require('node:fs')
const path=require('node:path')
const {createHash}=require('node:crypto')
const assert=require('node:assert/strict')
const sharp=require('sharp')
const ort=require('onnxruntime-node')
const file=name=>path.join(__dirname,'..','media',name)
const audit=JSON.parse(fs.readFileSync(file('audit.json')))
const hash=data=>createHash('sha256').update(data).digest('hex')
const width=96,factor=4,small=width/factor
const blue=[35,78,124],white=[253,252,246]
function stripes(base,horizontal){
 const data=Buffer.from(base)
 // The patterned fabric starts and ends at block boundaries. Each 4 by 4
 // square has eight blue pixels and eight white ones in either design.
 for(let y=32;y<76;y++)for(let x=24;x<72;x++){
  const t=(horizontal?y:x)%4
  data.set(t===1||t===2?blue:white,3*(y*width+x))
 }
 return data
}
function reduce(data){
 const result=Buffer.alloc(3*small*small)
 for(let y=0;y<small;y++)for(let x=0;x<small;x++)for(let k=0;k<3;k++){
  let sum=0
  for(let j=0;j<factor;j++)for(let i=0;i<factor;i++)
   sum+=data[3*((factor*y+j)*width+factor*x+i)+k]
  result[3*(y*small+x)+k]=Math.round(sum/(factor*factor))
 }
 return result
}
async function enlarge(session,rgb){
 const n=small*small,channels=new Float32Array(3*n)
 for(let i=0;i<n;i++)for(let c=0;c<3;c++)channels[i+c*n]=rgb[3*i+c]/255
 const {reconstruction}=await session.run({pixel_values:new ort.Tensor('float32',channels,[1,3,small,small])})
 assert.deepEqual(reconstruction.dims,[1,3,width,width])
 const out=Buffer.alloc(3*width*width)
 for(let i=0;i<width*width;i++)for(let c=0;c<3;c++){
  const value=reconstruction.data[i+c*width*width]
  assert(Number.isFinite(value))
  out[3*i+c]=Math.max(0,Math.min(255,Math.round(255*value)))
 }
 return out
}
function save(name,data,size){
 return sharp(data,{raw:{width:size,height:size,channels:3}}).png({compressionLevel:9}).toFile(file(name+'.png'))
}
async function main(){
 const model=process.argv[2]
 assert.equal(hash(fs.readFileSync(model)),audit.model_sha256)
 const base=await sharp(file('shirt.svg')).removeAlpha().raw().toBuffer()
 assert.equal(base.length,width*width*3)
 const session=await ort.InferenceSession.create(model,{executionProviders:['cpu'],intraOpNumThreads:3,interOpNumThreads:1})
 const entries={cat:audit.entries.cat},images=[]
 try{
  for(const direction of ['horizontal','vertical']){
   const source=stripes(base,direction==='horizontal'),input=reduce(source)
   const output=await enlarge(session,input)
   entries[direction]={high:[width,width],input:[small,small],reference_rgb:hash(source),input_rgb:hash(input),output_rgb:hash(output)}
   images.push({source,input,output})
  }
 }finally{await session.release()}
 assert(!images[0].source.equals(images[1].source))
 assert(images[0].input.equals(images[1].input))
 assert(images[0].output.equals(images[1].output))
 // Keep one copy of the identical inputs and results in the offline chapter.
 await save('shirt-horizontal',images[0].source,width)
 await save('shirt-vertical',images[1].source,width)
 await save('shirt-input',images[0].input,small)
 await save('shirt-sr',images[0].output,width)
 const {model:repo,model_sha256}=audit
 fs.writeFileSync(file('audit.json'),JSON.stringify({model:repo,model_sha256,ort:ort.env.versions,sharp:sharp.versions.sharp,entries},null,2)+'\n')
 console.log('Two distinct shirts. Identical 24 × 24 inputs and identical 96 × 96 Swin2SR results.')
}
main().catch(e=>{console.error(e);process.exitCode=1})
