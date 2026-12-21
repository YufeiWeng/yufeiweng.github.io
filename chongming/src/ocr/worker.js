// One isolated worker per request. Only the chosen language packs are expanded in memory.
self.onmessage=async({data:{assets,png,languages}})=>{
 try{
  async function unpack(name){
   const raw=atob(assets[name]),bytes=new Uint8Array(raw.length)
   for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
   const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
   return new Uint8Array(await new Response(stream).arrayBuffer())
  }
  const {text}=await recognize(TesseractCore,unpack,png,languages)
  self.postMessage({text})
 }catch(err){
  // Emscripten wraps a rejected WebAssembly compilation in a RuntimeError.
  const policy=/Content Security Policy|wasm-unsafe-eval|blocked by CSP/i.test(err.message)
  self.postMessage({error:policy?'policy':'recognition'})
 }
}
