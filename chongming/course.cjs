// New chapters share the existing reader layout. Only built lessons appear in navigation.
const first=['index','edges','convolution','features','cnn','detection','segmentation']
const names=['像素','边缘','滤镜与卷积','特征','卷积神经网络','目标检测','图像分割']
const nums=['一','二','三','四','五','六','七','八','九','十','十一','十二','十三','十四','十五','十六','十七','十八','十九','二十','二十一','二十二','二十三','二十四','二十五','二十六','二十七','二十八']
const bonus={slug:'vlm',name:'看图问答',series:'图文入门',title:'一张合影，能看出多少事？',description:'换个问题，看看视觉语言模型怎样回答。用同一张三猫合影，分清图里的事实、推测和创作。',images:['courtyard'],records:['vlm','segmentation']}
const ocr={slug:'ocr',name:'OCR 文字识别'}
const doctor={slug:'ct-doctor',name:'AI 怎么找肺结节'}
const studies=[
 {slug:'ct-reference',name:'结节的参考标准',title:'框没变，检出率会变吗？',description:'对照四位医生的模拟标记，亲手改变参考标准，再看 LUNA16 的公开汇总数据。'},
 {slug:'ct-split',name:'按患者划分数据',title:'考试前，AI 见过这位患者吗？',description:'给 24 张模拟切片分组，找出哪些患者同时出现在开发与测试数据里。'},
].map(item=>({...item,series:'医学影像',images:[],records:[]}))
const lessons=[
 {slug:'language',name:'语言模型',series:'语言入门',title:'小猫喜欢吃什么？',description:'让语言模型接半句话。看同一句怎么拆成词元，看模型接着写，也试试替它选一个不同的开头。',images:['courtyard'],records:['language']},
 {slug:'embedding',name:'词嵌入',series:'语言入门',title:'跟猫更像的是鸟还是狗？',description:'翻开模型的嵌入表，读出猫的 896 个数。只换一个词元，看看句末的「它」怎样改变。',images:[],records:['embedding']},
 {slug:'attention',name:'Transformer 与注意力',series:'语言入门',title:'一句话里的「它」指谁？',description:'跟着句子滑动，看看语言模型能用哪些词，从一条连线到 24 层、336 个注意力头。',images:[],records:['attention']},
 {slug:'pretraining',name:'预训练',series:'语言入门',title:'谁给模型出了这么多道题？',description:'用 20 条喂猫日记训练一层 Transformer，回放 80 次参数更新，再换一批记录看预测怎样变化。',images:[],records:['pretraining']},
 {slug:'instruction',name:'指令微调',series:'语言入门',title:'明明答对了，为什么还要改？',description:'从一条留言里只提取地点。看看两版模型实际写了什么，给指令版换上对话模板，观察它在哪里停下。',images:[],records:['instruction']},
 {slug:'clip',name:'图文对齐与 CLIP',series:'图文入门',title:'给相册一句话，它怎么找到照片？',description:'用中文在相册里找照片，调整两根箭头的夹角，看看图和文字怎么算相似。用两件条纹 T 恤试试模型会不会找错。',images:['courtyard','cat-reference','shirt-horizontal','shirt-vertical'],records:['clip']},
 {slug:'multimodal',name:'VLM 工作原理',series:'图文入门',title:'看着同一张图，AI 怎样答出三只猫？',description:'改变取景，观察模型读到的图块和词元。回放真实的生成步骤，检查听起来肯定的答案有没有依据。',images:['courtyard'],records:['multimodal','bridge']},
 {slug:'grounding',name:'视觉定位',series:'图文入门',title:'花盆后面的猫，AI 能指给你看吗？',description:'看一句话，在合影里点出那只猫。跟着四个数画出边界框，再用原图核对三个模型的实测结果。',images:['courtyard'],records:['grounding']},
 {slug:'training-data',name:'训练数据',series:'视觉实验',title:'AI 认出的是猫，还是沙发？',description:'给同一只猫换个背景，再动手改八张训练图，看一个小模型怎样学会走捷径。',images:[],records:[],scripts:['animals']},
 {slug:'overfitting',name:'过拟合',series:'视觉实验',title:'练习全对，换张图呢？',description:'用耳高区分猫和兔子。让最接近的 1 张、3 张或全部 9 张训练图投票，看看练习全对的模型，换一套题还能答对几道。',images:[],records:[],scripts:['overfitting-art','overfitting-model']},
 {slug:'evaluation',name:'模型评估',series:'视觉实验',title:'答对了 95 张，怎么还没找到猫？',description:'两种找猫方法都答对了 95 张。亲手调提醒门槛，看误报、漏报、精确率和召回率怎样变化。',images:[],records:[],scripts:['overfitting-art']},
 {slug:'generalization',name:'泛化与数据分布',series:'视觉实验',title:'数字没变，挪一下还认得吗？',description:'把同一个手写数字向右挪几格，看卷积网络的答案和整批测试成绩，再改变写偏的数字所占的比例。',images:[],records:['shift'],scripts:['mnist','field']},
 {slug:'augmentation',name:'数据增强',series:'视觉实验',title:'同一个 7，能换着位置练吗？',description:'把数字移到纸格的不同位置，对照两次真实训练，看看哪些变化有用，哪些会把答案也改掉。',images:[],records:['shift','jitter'],scripts:['mnist','field']},
 {slug:'transfer',name:'迁移学习',series:'视觉实验',title:'各给五张图，能分清 8 和 9 吗？',description:'让一个只学过 0 到 7 的网络改认 8 和 9。拆开特征提取和分类，比较使用已有经验与从零开始的结果。',images:[],records:['transfer'],scripts:['field']},
 {slug:'deployment',name:'模型部署',series:'视觉实验',title:'断了网，手机还能认字吗？',description:'在浏览器里手写一个数字，逐步看模型怎样接收图片、给出答案，再比较权重量化前后的大小和实测效果。',images:[],records:['pocket'],scripts:['mnist','field']},
 {slug:'confidence',name:'AI 的信心可靠吗？',series:'视觉实验',title:'有九成九的把握，也会读错吗？',description:'用真实手写数字检验 AI 的置信度。先试着分拣一个包裹，再用两批图校准模型报出的把握，看看相机挪动后会发生什么。',images:[],records:['shift','confidence'],scripts:['mnist','field']},
 {slug:'abstention',name:'拒识与人工复核',series:'可信 AI',title:'AI 什么时候该说「我不知道」？',description:'给分拣机设置门槛。用同一批 5,000 张手写单，核对自动分错和转交人工的件数。',images:[],records:['confidence','shift'],scripts:['mnist','field','trust']},
 {slug:'ood',name:'分布外检测',series:'可信 AI',title:'贴纸也会被认成数字？',description:'让数字识别器试读几枚符号，再亲手画一个，看看信心能不能筛出陌生的输入。',images:[],records:['shift'],scripts:['mnist','field','trust']},
 {slug:'gradcam',name:'Grad-CAM 热力图',series:'可信 AI',title:'AI 认出猫，靠的是哪里？',description:'在 Chelsea 的照片上点选位置，比较热力图与实际遮挡的结果。',images:['cnn-input'],records:['gradcam'],scripts:['trust']},
 {slug:'adversarial',name:'对抗样本',series:'可信 AI',title:'还是同一个 7，分拣机会怎么读？',description:'对照两种幅度相同的像素变化，亲手找到手写数字改判的位置。',images:[],records:['shift','adversarial'],scripts:['mnist','field','trust']},
 {slug:'bias',name:'模型偏差',series:'可信 AI',title:'哪种快递单更常被送去复核？',description:'用同一批手写数字比较两种墨色，检查总体成绩背后的差距，再换训练样本做对照。',images:[],records:['bias'],scripts:['field','trust']},
]
module.exports=function addReadings(pages,chapter,read){
 const all=[...first.map((slug,i)=>({slug,name:names[i]})),...lessons]
 const number=item=>!all.includes(item)?'选读':'第'+nums[all.indexOf(item)]+'章'
 const join=items=>items.join('\n    ')
 for(const item of [...lessons,bonus,...studies]){
  const {slug,images,records}=item,i=all.indexOf(item)
  const study=studies.indexOf(item),extra=item===bonus
  const prev=study>=0?(studies[study-1]||doctor):extra?lessons.find(c=>c.slug==='multimodal'):all[i-1]
  const next=study>=0?studies[study+1]:extra?lessons.find(c=>c.slug==='grounding'):all[i+1]
  const [sections,sources]=read('src/'+slug+'.html').split('<!--sources-->')
  const toc=Array.from(sections.matchAll(/<section id="([\w-]+)" data-label="([^"]+)"/g),m=>'<a href="#'+m[1]+'">'+m[2]+'</a>')
  if(!sources||!toc.length||toc.length!==sections.match(/<section /g).length)throw Error('Missing section or source for '+slug)
  const links=join(toc)
  const navigation='<a href="'+prev.slug+'.html" class="read-more">← '+(study>=0?'':extra?'回到':'上一章')+'《'+prev.name+'》</a>'+
   (next?'<a class="read-more" href="'+next.slug+'.html">'+next.name+' <span>→</span></a>':'<a class="read-more" href="#first">回到开头 ↑</a>')
  const fields={...item,number:number(item),links,navigation,sections,sources}
  const data=Object.fromEntries(records.map(key=>[key,JSON.parse(read('media/'+key+'.json'))]))
  pages[slug+'.html']=chapter('reading',images,['reading',...(item.scripts||[]),slug],'lesson.css')
   .replace(/{{(\w+)}}/g,(_,k)=>fields[k])
   .replace('/*readingStyles*/',()=>read('src/reading.css')+(study>=0?read('src/ct-study.css'):'')+(item.series==='可信 AI'?read('src/trust.css'):'')+(item.scripts?.includes('field')?read('src/field.css'):'')+read('src/'+slug+'.css'))
   .replace('/*records*/{}',()=>JSON.stringify(data).replace(/</g,'\\u003c'))
 }
 pages['ocr.html']=require('./src/ocr/build.cjs')()

 // One reading order for every chapter and elective, including the two pixel deep links.
 const groups=[
  ['视觉入门',all.slice(0,7)],['语言入门',all.slice(7,12)],
  ['图文入门',all.slice(12,15)],['视觉实验',all.slice(15,23)],['可信 AI',all.slice(23)],
  ['专题选读',[ocr,bonus]],['医学影像',[{slug:'ct',name:'看懂胸部 CT'},doctor,...studies]]
 ]
 const title='全书 '+all.length+' 章'
 // Resolve a saved address against the current edition, even while offline.
 const directory={}
 for(const [,items] of groups)for(const item of items){
  const file=item.slug+'.html',i=all.indexOf(item)
  const nav=pages[file].split('<!--course-map-->')[0].split('<div class="toc-sections">')[1]
  const sections=Array.from(nav.matchAll(/<a href="#([\w-]+)">([^<]+)<\/a>/g),m=>[m[1],m[2]])
  if(!sections.length||sections.length!==nav.split('<a ').length-1)throw Error('Missing reading targets in '+file)
  directory[file]=[(i<0?'选读':String(i+1).padStart(2,'0'))+' · '+item.name,sections]
 }
 const entry='<template id="resume-template"><a id="resume" title="阅读位置只保存在此浏览器中"><span>上次读到 <b>继续阅读 →</b></span><strong></strong><small></small></a></template>'
 const button='<button id="book" aria-controls="toc" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg>'+title+'</button>'
 for(const key in pages){
  const current=['average.html','plate.html'].includes(key)?'index.html':key
  const row=item=>{
   const file=item.slug+'.html',i=all.indexOf(item)
   const label=(i<0?'':'<span>'+String(i+1).padStart(2,'0')+'</span>')+item.name
   return file===current?'<div class="chapter-link current-chapter">'+label+'<small>在读</small></div>':
    '<a class="chapter-link" href="'+file+'">'+label+'</a>'
  }
  const map=join(groups.map(([name,items])=>'<div class="book-group" role="group" aria-label="'+name+'">'+
   '<div class="group-caption">'+name+'</div>'+join(items.map(row))+'</div>'))
  const heading='<div class="book-heading">'+title+'<button id="to-section">本章目录 ↑</button></div>'+entry+
   '<script type="application/json" id="reading-map" data-page="'+current+'">'+JSON.stringify(directory).replace(/</g,'\\u003c')+'</script>'
  if(!pages[key].includes('<!--book-button-->')||!pages[key].includes('<!--course-map-->'))throw Error('Missing book navigation in '+key)
  pages[key]=pages[key].replace('<!--book-button-->',button).replace('<!--course-map-->',heading+'\n    '+map)
 }
}
