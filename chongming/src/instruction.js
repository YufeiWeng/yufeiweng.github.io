function lesson(){
 const {note,cases}=records.instruction
 const first=cases[0],query=note+first.request
 connect('pick',k=>{
  press('pick',k);write($('destination'),all('[data-pick]')[k].textContent)
  write($('feedback'),['地点找对了，还得删掉前后的文字和句号。','只留下地点「东门」，刚好符合要求。','这是接猫的时间。再读一遍，接猫的地方在哪里？'][k])
 })
 const targets=['东','门','结束']
 let index=0
 write($('user-example'),query)
 function teach(n){
  index=n
  $('teacher').replaceChildren(...targets.map((t,i)=>element('span','token'+(i===n?' active':''),i<=n?t:'？')))
  write($('teaching'),['读完用户的要求，第一个要学着写的词元是「东」。','有了前面的「东」，下一块要写「门」。','再下一块是结束标记。程序读到它就停下，不把这个标记显示给用户。'][n])
  $('again').disabled=!n;$('advance').disabled=n===2
 }
 $('advance').onclick=()=>teach(index+1)
 $('again').onclick=()=>teach(0)
 teach(0)
 choose('request',0,k=>{
  const r=cases[k],answer=+k?'小橘':'东门'
  const [before,after]=note.split(answer)
  $('task-note').replaceChildren(before,element('mark','',answer),after)
  write($('wanted'),answer)
  write($('plain'),r.base.prompt)
  for(const version of ['base','instruct']){
   const text=r[version].text
   // Excerpt the first phrase, then show the start of the next line or clause.
   const start=text.startsWith(answer)?answer:text.slice(0,text.indexOf('：')+1)
   const rest=text.slice(start.length).trimStart()
   const next=rest.split(/[\n。]/,1)[0]
   write($(version+'-start'),start)
   $(version+'-start').classList.toggle('match',start===answer)
   write($(version+'-more'),next+(rest.length>next.length?'…':''))
   write($(version+'-reply'),text)
  }
  write($('delta'),+k?'基础版把留言抄了一遍。指令版先写对了「小橘」，接着又写「猫名：小橘」，还问要不要帮忙。':'两版都先写对了「东门」，却都没停。后面的「用户」也是基础版自己写的，你并没有再发消息。')
 })
 choose('format','instruct',key=>{
  const r=first[key],chat=key==='chat'
  const parts=chat?[['系统','说明助手的身份和职责'],['用户',query],['助手','从这里开始回答']]:[['一段文字',r.prompt]]
  $('roles').replaceChildren()
  for(const [name,content] of parts){
   const line=element('div')
   line.append(element('b','',name),element('span','',content))
   $('roles').append(line)
  }
  write($('raw'),r.prompt);write($('reply'),r.text)
  $('stopped').replaceChildren(...(r.stopped?targets:['东','门','继续写……']).map((s,i)=>element('span','token'+(i===2?' active':''),s)))
  write($('format-note'),chat?'只写了两个字。第三个词元是结束标记。':'写完「东门」还在继续，到 24 个词元才被截断。')
 })
 choose('field',0,k=>{
  const r=cases[k],a=r.chat.text
  $('message').replaceChildren()
  if(note.includes(a)){
   const [left,right]=note.split(a)
   $('message').append(left,element('mark','',a),right)
  }else write($('message'),note)
  write($('ask'),r.request);write($('actual'),a)
  write($('evidence-note'),+k===2?'留言里没有电话号码。这次模型按要求回答了「未提及」。以后遇到别的留言，也要对照原文核实。':'原文中标出了「'+a+'」。这次信息和格式都对。')
 })
}
startReading()
