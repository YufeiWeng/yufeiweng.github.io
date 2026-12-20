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
 }catch{
  self.postMessage({error:true})
 }
}
