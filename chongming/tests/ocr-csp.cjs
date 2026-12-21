// Exercise the HTTP policy as well as the embedded page policy.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {execFileSync}=require('node:child_process')
const {chromium}=require('playwright')
const rule=require('../deploy/ocr-csp.json')
const samples=require('../src/ocr/observations.json')
const url='https://yweng.dev/chongming/ocr.html'
const header=rule.action_parameters.headers['content-security-policy']
assert.equal(rule.expression,'(http.host eq "yweng.dev" and http.request.uri.path eq "/chongming/ocr.html")')
assert.equal(header.operation,'set')
assert(!header.value.includes("'unsafe-eval'"))
assert.match(header.value,/script-src [^;]*'wasm-unsafe-eval'/)
const receipt={'chi_sim+eng':samples['chi_sim+eng'].text,chi_sim:samples.chi_sim.text,eng:'HEAD\nRES\n118\nMASE 1\nFeMayial 14:30'}
const live=process.argv.includes('--live')
const html=live?execFileSync('curl',['-fsS','--compressed','--max-time','25',url],{maxBuffer:12000000}):fs.readFileSync(path.join(__dirname,'../ocr.html'))
function policies(address){
 const headers=execFileSync('curl',['-fsS','--max-time','25','-o','/dev/null','-D','-',address],{encoding:'utf8'})
 return [...headers.matchAll(/^content-security-policy:\s*(.*)$/gim)].map(m=>m[1].trim())
}
const workerURL=html.toString().match(/const workerURL='(https:\/\/yweng\.dev\/chongming\/ocr-worker\.js\?v=[\da-f]+)'/)[1]
const script=fs.readFileSync(path.join(__dirname,'../ocr-worker.js'))
assert.equal(html.toString().match(/id="worker-source">([\s\S]*?)<\/script>/)[1],script.toString())
const workerHeaders={}
if(live){
 const served=execFileSync('curl',['-fsS','--compressed','--max-time','25',workerURL])
 assert(served.equals(script),'Live worker did not match the release')
 const policy=policies(workerURL)
 assert(policy.length<=1)
 if(policy.length)workerHeaders['content-security-policy']=policy[0]
}
const baseline=header.value.replace(" 'wasm-unsafe-eval'",'')
const cases=live?[['live',policies(url)]]:[['blocked',[baseline]],['allowed',[header.value]],['hosted',[baseline]]]
if(live)assert(!policies(new URL('./',url).href).some(p=>p.includes("'wasm-unsafe-eval'")))
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--no-proxy-server']})
 try{
  for(const [name,headers] of cases){
   assert.equal(headers.length,1)
   const p=await browser.newPage({reducedMotion:'reduce'})
   const requests=[],hosted=name==='hosted'||live
   const loads=[]
   await p.route('**/*',r=>{
    const req=r.request()
    if(req.url()===url)return r.fulfill({body:html,headers:{'content-security-policy':headers[0]},contentType:'text/html;charset=UTF-8'})
    if(hosted&&req.url()===workerURL){
     loads.push([req.method(),req.postData()])
     return r.fulfill({body:script,headers:workerHeaders,contentType:'application/javascript'})
    }
    return r.abort()
   })
   const worker=hosted?p.waitForEvent('worker',{predicate:w=>w.url()===workerURL}):null
   await p.goto(url+'#try')
   await p.waitForSelector('body[data-ready="1"]')
   if(hosted){
    await worker
    assert.deepEqual(loads,[['GET',null]])
    await p.context().setOffline(true)
   }
   p.context().on('request',req=>{if(req.url().startsWith('http'))requests.push(req.url())})
   for(const [lang,expected] of Object.entries(receipt)){
    await p.click('[data-lang="'+lang+'"]')
    await p.click('#run')
    await p.waitForFunction(()=>!document.querySelector('#output').disabled)
    assert.equal(await p.inputValue('#output'),name==='blocked'?'':expected,lang)
    assert.match(await p.textContent('#feedback'),name==='blocked'?/安全策略/:/识别完成/)
   }
   assert.deepEqual(requests,[])
   if(hosted)assert.deepEqual(loads,[['GET',null]])
   await p.close()
   console.log('PASS OCR HTTP CSP',name,'3 language modes, no network during recognition')
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
