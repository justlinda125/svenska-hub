/* 学习包:选词 → 生成给 Claude 的"瑞典语老师"提示词 → 把回复整段贴回 → 拆成三篇保存到文章库。
   App 自己不调用 AI,写文章的是 Claude;这里负责出题(提示词)和收货(解析、保存)。 */
const MS_LS_MAX=30,MS_LS_TOPIC='学习包',MS_LS_TOPIC_DOC='学习包·解析';
const MS_LS_LV={A1:'A1(初学者)',A2:'A2(SFI C 级左右)',B1:'B1',B2:'B2',C1:'C1',C2:'C2'};
Object.assign(MS_I18N,{
'ls.btn':['学习包','Lektionspaket','Study pack'],'ls.title':['学习包','Lektionspaket','Study pack'],
'ls.sub':['把要背的单词交给 Claude,得到词义解析和两篇短文,再贴回这里保存。','Ge orden till Claude, få en ordförklaring och två korta texter, och klistra tillbaka här.','Give the words to Claude, get a word analysis and two short texts, then paste them back here.'],
'ls.words':['{0} 个单词','{0} ord','{0} words'],'ls.cut':['还有 {0} 个没放进来(一次最多 {1} 个)','{0} ord fick inte plats (högst {1} åt gången)','{0} more not included (max {1} at a time)'],
'ls.rm':['移除','Ta bort','Remove'],'ls.level':['我的水平','Min nivå','My level'],
'ls.step1':['① 复制提示词','① Kopiera instruktionen','① Copy the prompt'],'ls.step1d':['粘贴给 Claude(任意对话都行),它会按固定格式回复三份文档。','Klistra in hos Claude (valfri chatt), så svarar den med tre dokument i fast format.','Paste it to Claude (any chat); it replies with three documents in a fixed format.'],
'ls.copy':['复制提示词','Kopiera instruktionen','Copy prompt'],'ls.copied':['已复制提示词','Kopierat','Prompt copied'],'ls.copyfail':['自动复制失败,请在“查看提示词”里长按全选再复制','Kopiering misslyckades – markera texten under “Visa instruktionen”','Copy failed – select the text under “Show prompt”'],
'ls.show':['查看提示词','Visa instruktionen','Show prompt'],
'ls.step2':['② 把 Claude 的回复整段贴到这里','② Klistra in Claudes svar här','② Paste Claude’s reply here'],
'ls.ph':['贴上含 ===文档1:词义解析=== 等标记的完整回复','Klistra in hela svaret med markeringarna ===文档1:… ===','Paste the whole reply, including the ===文档1:… === markers'],
'ls.save':['拆成三篇并保存到文章库','Dela upp och spara i artiklar','Split into three and save to Articles'],
'ls.nodoc':['没有找到文档标记。请确认贴的是完整回复,里面要有 ===文档1:… ===','Hittade inga dokumentmarkeringar. Klistra in hela svaret.','No document markers found. Paste the full reply, including the ===文档1:… === lines.'],
'ls.saved':['已保存 {0} 篇到文章库','{0} sparade i artiklar','{0} saved to Articles'],'ls.partial':['只找到 {0} 篇,缺少的可以让 Claude 补写后再贴一次','Bara {0} hittades – be Claude komplettera','Only {0} found – ask Claude for the rest and paste again'],
'ls.back':['返回词库','Tillbaka till ordlistan','Back to vocabulary'],'ls.d1':['词义解析','Ordförklaring','Word analysis'],'ls.d2':['中瑞混杂','Blandad kinesiska/svenska','Mixed Chinese/Swedish'],'ls.d3':['全瑞典语','Helt på svenska','All Swedish'],
'ls.empty':['没有可用的单词。先在词库里勾选几个词,或调整筛选。','Inga ord. Markera några ord eller ändra filtret.','No words. Tick some words or change the filter.']});
function msLessonBtn(){return MS_P.id==='en'?'':`<button class="btn" data-ms="lesson">📚 ${esc(msT('ls.btn'))}</button>`}
function msLessonLevel(){const S=MSV.vocab.lesson,l=(S&&S.level)||MS.settings.lessonLevel||MS.settings.level||'A1';return MS_LEVELS.includes(l)?l:'A1'}
function msLessonStart(){const S=MSV.vocab;let ids=[...S.sel].filter(id=>MS.vocab.some(x=>x.id===id));if(!ids.length)ids=msRows('vocab').map(r=>r.item.id);
 S.lesson={ids:ids.slice(0,MS_LS_MAX),cut:Math.max(0,ids.length-MS_LS_MAX),paste:'',level:null};S.lesson.level=msLessonLevel()}
function msLessonItems(){const S=MSV.vocab.lesson;return S?S.ids.map(id=>MS.vocab.find(x=>x.id===id)).filter(Boolean):[]}
/* ---------- 提示词 ---------- */
function msLessonPrompt(items,level){const lv=MS_LS_LV[level]||level||'A1';
 const words=items.map((it,i)=>(i+1)+'. '+it.swedish+(it.gender?'('+it.gender+')':'')+' — '+(it.chinese||it.english||'')+(it.part_of_speech?'('+it.part_of_speech+')':'')).join('\n');
 return ['你是一名中、瑞双语母语者,是一位有着多年瑞典语教学经验的专业老师。你的教学理念是:让学生认识到学习瑞典语不仅仅是掌握一种语言工具,更是理解一种北欧式的生活方式和思维逻辑。',
 '你致力于培养学生的瑞典语母语者思维,让学生脱离机械的翻译式学习,指引学生以 Native Speaker 的视角去感知语言。例如:',
 '- 词义深度:解释单词时不只给出中文对等词。比如 lagom 不只是“适度”,而是“不多不少、刚刚好”的社会文化契合感;fika 是一种社交仪式,而不是简单的喝咖啡。',
 '- 空间与介词:母语者看到 i 想到的是一个容器或封闭空间;看到 på 想到的是一个表面或一种依附状态。',
 '最核心的要义:用瑞典语母语者思维引导学生思考,让学生真正走进瑞典语词汇背后隐含的文化意义。','',
 '现在我需要你帮我背单词。我的瑞典语水平大约是:'+lv+'。下面是今天要背的 '+items.length+' 个单词(破折号后是我词库里已有的中文意思):','',words,'',
 '请一次性完成下面三份文档。三份文档都直接写在回复里,不要创建文件。文档之间用下面的分隔标记,标记单独占一行、原样输出(包括等号和冒号),方便我整段复制:','',
 '===文档1:词义解析===',
 '第一份:词义深度解析。逐个解释每个单词:核心语感、文化背景、典型搭配,并各配一个简单例句(附中文翻译);每个单词还要有一段“词源”:拆构词(前缀、词根、后缀各自的中文义)、来源语言(古诺尔斯语、中古低地德语、法语、拉丁语等)、同族词,以及和英语、德语里对应词的联系。词源只写有把握的内容,没把握的明确写“不确定”,不要编造。如果这批词里有意义相近的词(例如 titta、se、kolla),单独写一节“近义词辨析”,讲清它们在语感和使用场景上的细微区别。用 Markdown 书写(# 标题、**粗体**、- 列表、| 表格 |),不要用 HTML。','',
 '===文档2:中瑞混杂===',
 '第二份:形式一(中瑞混杂)的短文。要背诵的重点词汇用瑞典语书写,其他辅助词用中文书写。','',
 '===文档3:全瑞典语===',
 '第三份:形式二(全瑞典语)的短文。全篇使用瑞典语。正文写完后,单独一行写 ---中文翻译---,再给出完整的中文翻译,段落数与正文一致。','',
 '两篇短文的共同要求:',
 '- 今天的所有单词都要用到,每个至少一次;需要变形时用正确的形式。',
 '- 除了要背诵的词,其余单词尽量简单,不超过我的水平('+lv+');全瑞典语短文用短句和常见词。',
 '- 篇幅:中文约 150–250 字(瑞典语约 80–150 词),分 2–4 段,段落之间空一行。',
 '- 正文是纯文本,不要加粗,不要在括号里加注释。'].join('\n')}
/* ---------- 解析 Claude 的回复 ---------- */
function msLessonParse(raw){const lines=String(raw||'').replace(/\r\n?/g,'\n').split('\n').filter(l=>!/^\s*```/.test(l)),docs={};let cur=0;
 for(const l of lines){const m=l.match(/^\s*[=＝]{2,}\s*文档\s*([123１２３])\s*[:：]?[^\n]*$/);
  if(m){const d=m[1];cur='123'.includes(d)?Number(d):'１２３'.indexOf(d)+1;docs[cur]=[];continue}
  if(cur)docs[cur].push(l)}
 const out={};
 Object.keys(docs).forEach(k=>{let body=docs[k].join('\n').replace(/\s*[=＝]{2,}\s*$/,'').trim(),tr='';
  if(k!=='1'){const i=body.search(/^\s*-{2,}\s*中文翻译\s*-{2,}\s*$/m);if(i>=0){tr=body.slice(i).replace(/^\s*-{2,}\s*中文翻译\s*-{2,}\s*/,'').trim();body=body.slice(0,i).trim()}}
  if(body)out[k]={body,tr}});
 return out}
function msLessonSave(){const S=MSV.vocab.lesson,d=msLessonParse(S.paste),found=[1,2,3].filter(n=>d[n]);
 if(!found.length){S.msg=msT('ls.nodoc');return 0}
 const day=msToday(),lv=msLessonLevel(),words=msLessonItems().map(x=>x.swedish).join(', ');let ok=0,errs=[];
 found.forEach(n=>{const r=msAdd('art',{title:'学习包 '+day+' · '+msT('ls.d'+n),swedish:d[n].body,chinese:d[n].tr,level:lv,topic:n===1?MS_LS_TOPIC_DOC:MS_LS_TOPIC,notes:words});if(r.ok)ok++;else errs=errs.concat(r.errors)});
 if(!ok){S.msg=errs.join(';');return 0}
 return {ok,total:found.length}}
function msArtIsDoc(it){return !!it&&it.topic===MS_LS_TOPIC_DOC}
/* ---------- 页面 ---------- */
function msLessonPage(){const S=MSV.vocab.lesson,items=msLessonItems(),lv=msLessonLevel();
 const head=`<div class="inside ms"><div class="br-bar"><button class="btn" data-ms="ls-close">← ${esc(msT('ls.back'))}</button></div><h1 class="page-title">📚 ${esc(msT('ls.title'))}</h1><p class="ms-sub">${esc(msT('ls.sub'))}</p>`;
 if(!items.length)return head+`<div class="panel"><div class="empty ms-empty">${esc(msT('ls.empty'))}</div></div></div>`;
 const chips=items.map(it=>`<span class="ms-chip ls-w" lang="sv">${esc(it.swedish)}<button class="ls-x" data-ms="ls-rm" data-id="${esc(it.id)}" aria-label="${esc(msT('ls.rm'))}">×</button></span>`).join('');
 const prompt=msLessonPrompt(items,lv);
 return head+`<div class="panel"><b>${esc(msT('ls.words',items.length))}</b>${S.cut?` <span class="ms-sub">${esc(msT('ls.cut',S.cut,MS_LS_MAX))}</span>`:''}<div class="ms-chips ls-chips">${chips}</div>
 <label class="ms-fld"><span>${esc(msT('ls.level'))}</span><select class="ms-in" id="lsLevel">${msOpts(MS_LEVELS.map(l=>[l,MS_LS_LV[l]]),lv)}</select></label></div>
 <div class="panel"><h2>${esc(msT('ls.step1'))}</h2><p class="ms-sub">${esc(msT('ls.step1d'))}</p><div class="ms-actions"><button class="btn primary" data-ms="ls-copy">${esc(msT('ls.copy'))}</button></div>
 <details class="ms-more"><summary>${esc(msT('ls.show'))}</summary><textarea class="ms-in ms-big" id="lsPrompt" rows="12" readonly>${esc(prompt)}</textarea></details></div>
 <div class="panel"><h2>${esc(msT('ls.step2'))}</h2><textarea class="ms-in ms-big" id="lsPaste" rows="10" placeholder="${esc(msT('ls.ph'))}">${esc(S.paste||'')}</textarea><p class="ms-err" role="alert">${esc(S.msg||'')}</p><div class="ms-actions"><button class="btn primary" data-ms="ls-save">${esc(msT('ls.save'))}</button></div></div></div>`}
async function msLessonCopy(){const p=msLessonPrompt(msLessonItems(),msLessonLevel());let ok=false;
 try{await navigator.clipboard.writeText(p);ok=true}catch{}
 if(!ok){const ta=$('lsPrompt');if(ta){const d=ta.closest('details');if(d)d.open=true;try{ta.focus();ta.select();ok=document.execCommand('copy')}catch{}}}
 toast(msT(ok?'ls.copied':'ls.copyfail'))}
function msLessonAction(a,el){const S=MSV.vocab;
 if(a==='lesson'){msLessonStart();S.browse=null;msRender();try{window.scrollTo(0,0)}catch{}return}
 if(!S.lesson)return;
 if(a==='ls-close'){S.lesson=null;msRender();return}
 if(a==='ls-rm'){S.lesson.ids=S.lesson.ids.filter(i=>i!==el.dataset.id);msRender();return}
 if(a==='ls-copy'){msLessonCopy();return}
 if(a==='ls-save'){const ta=$('lsPaste');if(ta)S.lesson.paste=ta.value;S.lesson.msg='';const r=msLessonSave();
  if(!r){msRender();return}
  S.lesson=null;toast(r.ok<3?msT('ls.partial',r.ok):msT('ls.saved',r.ok));go('ms-art')}}
if(typeof document!=='undefined'){
 document.addEventListener('input',e=>{if(e.target&&e.target.id==='lsPaste'&&MSV.vocab.lesson)MSV.vocab.lesson.paste=e.target.value});
 document.addEventListener('change',e=>{const t=e.target;if(!t||t.id!=='lsLevel'||!MSV.vocab.lesson)return;MSV.vocab.lesson.level=t.value;MS.settings.lessonLevel=t.value;msStore('settings');msRender()})}
