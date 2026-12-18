// Reproduce the one-pixel shift from the same two full-resolution plates.
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const assert = require('node:assert/strict')
const sharp = require('sharp')
const ort = require('onnxruntime-node')
const root = path.join(__dirname, '../media')
const audit = require('../media/audit.json')
const hash = data => crypto.createHash('sha256').update(data).digest('hex')
const model = process.argv[2]
const W = 288, H = 96, w = W/4, h = H/4

async function run() {
  assert.equal(hash(fs.readFileSync(model)), audit.model_sha256)
  const session = await ort.InferenceSession.create(model, {executionProviders:['cpu'], intraOpNumThreads:3, interOpNumThreads:1})
  const plates = []
  for (const digit of ['3','8']) {
    const src = await sharp(path.join(root, 'p'+digit+'-reference.png')).raw().toBuffer()
    assert.equal(hash(src), audit.entries['p'+digit].reference_rgb)
    const small = Buffer.alloc(3*w*h)
    const tensor = new Float32Array(3*w*h)
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
      const pos = y*w+x
      for (let c=0; c<3; c++) {
        // Third row, fourth column in each 4-by-4 block (one column to the right).
        const value = src[3*((4*y+2)*W + 4*x+3)+c]
        small[3*pos+c] = value
        tensor[c*w*h+pos] = value/255
      }
    }
    const {reconstruction} = await session.run({pixel_values:new ort.Tensor('float32',tensor,[1,3,h,w])})
    assert.deepEqual(reconstruction.dims,[1,3,H,W])
    const output = Buffer.alloc(3*W*H)
    for (let i=0; i<W*H; i++) for(let c=0;c<3;c++) {
      const value = reconstruction.data[c*W*H+i]
      assert(Number.isFinite(value))
      output[3*i+c] = Math.max(0,Math.min(255,Math.round(value*255)))
    }
    const name = 'shift'+digit
    for (const [stage, data, width, height] of [['input',small,w,h],['sr',output,W,H]]) {
      await sharp(data,{raw:{width,height,channels:3}}).png({compressionLevel:9}).toFile(path.join(root,name+'-'+stage+'.png'))
    }
    audit.entries[name] = {high:[W,H],input:[w,h],reference_rgb:hash(src),input_rgb:hash(small),output_rgb:hash(output)}
    plates.push(small)
  }
  let changed = 0
  for (let i=0; i<3*w*h; i+=3) if (!plates[0].subarray(i,i+3).equals(plates[1].subarray(i,i+3))) changed++
  audit.different_pixels.shift_right = changed
  console.log(audit.different_pixels)
  fs.writeFileSync(path.join(root,'audit.json'),JSON.stringify(audit,null,2)+'\n')
  await session.release()
}
run().catch(e=>{console.error(e);process.exitCode=1})
