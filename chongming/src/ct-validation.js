function lesson(){
 // Each block represents 20 independent scans, ten with one reference nodule each.
 function cohort(thin,thick){
  const blocks=thin+thick
  return {scans:20*blocks,refs:10*blocks,hits:9*thin+6*thick,fp:5*thin+15*thick}
 }
 function report(site,layer){
  const thin=site==='a'?8:2
  return cohort(layer==='thick'?0:thin,layer==='thin'?0:10-thin)
 }
 const pct=({hits,refs})=>+(100*hits/refs).toFixed(2)
 const perScan=({fp,scans})=>+(fp/scans).toFixed(2)
 const sites={a:'甲院',b:'乙院'}
 const rows=Object.entries(sites).map(([site,label])=>{
  const row=element('div','hospital'),head=element('div','line')
  head.append(element('b','',label),element('small'),element('strong'))
  const track=element('div','track')
  track.append(element('i'))
  row.append(head,track)
  $('hospitals').append(row)
  return {row,site}
 })
 const tried=new Set()
 function compare(layer,guess){
  press('layer',layer)
  for(const {row,site} of rows){
   const c=report(site,layer)
   write(row.querySelector('small'),c.scans+' 次扫描 · 检出 '+c.hits+' / '+c.refs+' 个')
   write(row.querySelector('strong'),pct(c)+'%')
   row.querySelector('i').style.width=pct(c)+'%'
  }
  const revealed=!$('strata').hidden
  if(layer!=='all')tried.add(layer)
  $('strata-take').hidden=tried.size!==2
  const prefix=guess==='no'?'猜对了。':guess==='yes'?'甲院并不一定更高。':''
  const note=layer==='all'?'合在一起，甲院比乙院高 18 个百分点。':
    layer==='thin'?'只看 1 毫米，两院都检出了 90%。':'只看 3 毫米，两院都检出了 60%。'
  write($('compare-note'),revealed?prefix+note+(tried.size===1&&layer==='thin'?'再看 3 毫米组。':''):
   '每条横线代表这一组的全部参考结节。绿色部分表示 AI 检出的比例。')
 }
 connect('guess',v=>{
  $('bets').hidden=true
  $('strata').hidden=$('compare-again').hidden=false
  compare('thin',v)
  $('strata').children[1].focus({preventScroll:true})
 })
 connect('layer',v=>compare(v))
 $('compare-again').onclick=()=>{
  tried.clear()
  $('bets').hidden=false
  $('strata').hidden=$('compare-again').hidden=true
  compare('all')
  $('bets').firstElementChild.focus({preventScroll:true})
 }
 compare('all')

 let hospital='a',filter='all',miss=false
 function count(){
  const data=report(hospital,filter)
  const hits=data.hits-Number(miss),rate=pct({...data,hits})
  write($('cohort'),data.scans+' 次扫描，其中 '+(data.scans-data.refs)+' 次没有参考结节')
  write($('rate'),hits+' / '+data.refs+' ＝ '+rate+'%')
  write($('fp'),data.fp+' / '+data.scans+' ＝ '+perScan(data)+' 处/次')
  aria($('miss'),'pressed',miss)
  write($('miss'),miss?'恢复原来的检出数':'假如少检出一个')
  write($('count-note'),miss?'从 '+pct(data)+'% 降到 '+rate+'%，少了 '+(100/data.refs)+' 个百分点。试试比较两院的 1 毫米组。':
   '这组有 '+data.refs+' 个参考结节。计算平均误报数时，分母要换成全部 '+data.scans+' 次扫描。')
 }
 choose('hospital','a',v=>{hospital=v;count()})
 choose('filter','all',v=>{filter=v;count()})
 $('miss').onclick=()=>{miss=!miss;count()}

 const tiles=Array.from({length:10},()=>element('i'))
 $('blocks').append(...tiles)
 const mix=rangeControl('mix-rate',v=>{
  const thin=v/10,thick=10-thin,c=cohort(thin,thick)
  tiles.forEach((tile,i)=>{tile.className=i<thin?'thin':'thick'})
  write($('thin-count'),'1 毫米 · '+thin*20+' 次')
  write($('thick-count'),'3 毫米 · '+thick*20+' 次')
  write($('mix-val'),v+'%')
  press('share',String(v))
  write($('mix-hit'),c.hits+' / '+c.refs+' ＝ '+pct(c)+'%')
  write($('mix-error'),c.fp+' / '+c.scans+' ＝ '+perScan(c)+' 处')
  const label=v===80?'甲院有 80% 的扫描采用 1 毫米层厚。':v===20?'乙院有 20% 的扫描采用 1 毫米层厚。':''
  write($('mix-note'),label+'检出 '+thin+' × 9 ＋ '+thick+' × 6 ＝ '+c.hits+' 个。误报 '+thin+' × 5 ＋ '+thick+' × 15 ＝ '+c.fp+' 处。')
 })
 connect('share',v=>mix(+v))
}
startReading()
