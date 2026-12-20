// Both the recorded examples and the live worker use the same LSTM and page layout modes.
async function recognize(core, unpack, png, languages) {
 const m=await core({wasmBinary:await unpack('wasm'),printErr:()=>{},TesseractProgress:()=>{}})
 for(const lang of languages.split('+'))m.FS.writeFile(lang+'.traineddata',await unpack(lang))
 m.FS.writeFile('/params','')
 m.FS.writeFile('/input',png)
 const api=new m.TessBaseAPI()
 try{
  if(api.Init(null,languages,1,'/params')!==0)throw Error('init')
  if(!api.SetVariable('tessedit_pageseg_mode','6'))throw Error('layout')
  if(api.SetImageFile(1,0)!==0||api.Recognize(null)!==0)throw Error('recognition')
  const text=api.GetUTF8Text().trim()
  const boxes=api.GetTSVText(0).split('\n').map(row=>row.split('\t'))
    .filter(a=>a[0]==='4').map(a=>a.slice(6,10).map(Number))
  return {version:api.Version(),text,boxes}
 }finally{
  api.End()
  m.destroy(api)
 }
}
if(typeof module!=='undefined')module.exports=recognize
