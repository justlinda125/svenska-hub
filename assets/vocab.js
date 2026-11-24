/* 单词卡栏目:瑞典语 / 英语单词,SM-2 间隔复习。数据只存在本浏览器 localStorage。 */
const VC_KEY='svenska_vocab_v1',VC_GRADES=[['忘记','vc-g0'],['困难','vc-g1'],['良好','vc-g2'],['简单','vc-g3']],VC_LANG={sv:'瑞典语',en:'英语'};
let vcWords=[],vcTab='review',vcLang='sv',vcQueue=[],vcShown=false,vcEdit='',vcSearch='',vcDone=0,vcInit=false,vcBound=false;
function vcToday(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function vcAddDays(n){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return vcToday(d)}
function vcClean(x,i){if(!x||typeof x.word!=='string'||!x.word.trim())return null;const num=(v,d)=>Number.isFinite(Number(v))?Number(v):d;return {id:String(x.id||'v'+Date.now().toString(36)+i),lang:x.lang==='en'?'en':'sv',word:x.word.trim().slice(0,120),meaning:String(x.meaning||'').slice(0,300),example:String(x.example||'').slice(0,500),linkId:String(x.linkId||''),ef:Math.max(1.3,num(x.ef,2.5)),interval:Math.max(0,num(x.interval,0)),reps:Math.max(0,num(x.reps,0)),due:/^\d{4}-\d\d-\d\d$/.test(x.due)?x.due:vcToday(),lastReview:/^\d{4}-\d\d-\d\d$/.test(x.lastReview)?x.lastReview:''}}
function vcLoad(){try{const raw=JSON.parse(localStorage.getItem(VC_KEY)||'[]');vcWords=(Array.isArray(raw)?raw:[]).map(vcClean).filter(Boolean)}catch{vcWords=[]}}
function vcSave(){try{localStorage.setItem(VC_KEY,JSON.stringify(vcWords))}catch{toast('浏览器存储已满或被禁用,单词没能保存')}}
function vcReplace(arr){const seen=new Set();vcWords=arr.map(vcClean).filter(x=>x&&!seen.has(x.id)&&seen.add(x.id));vcWords.forEach(w=>{if(w.linkId&&!seen.has(w.linkId))w.linkId=''});vcSave();vcQueue=[]}
/* SM-2:q=0 忘记 1 困难 2 良好 3 简单 */
function vcNext(w,q){let {ef,interval,reps}=w;if(q===0){reps=0;interval=0;ef=Math.max(1.3,ef-.2);return {ef,interval,reps,due:vcToday()}}
 reps++;ef=Math.max(1.3,ef+[0,-.15,0,.15][q]);
 if(reps===1)interval=[0,1,1,3][q];else if(reps===2)interval=[0,3,6,8][q];else interval=Math.max(interval+1,Math.round(interval*[0,1.2,ef,ef*1.3][q]));
 return {ef,interval,reps,due:vcAddDays(interval)}}
function vcLabel(w,q){const n=vcNext(w,q);return q===0?'今天再来':n.interval===1?'1 天':n.interval+' 天'}
function vcIsDue(w){return w.due<=vcToday()}
function vcBuildQueue(){vcQueue=vcWords.filter(w=>w.lang===vcLang&&vcIsDue(w)).sort((a,b)=>a.due.localeCompare(b.due)||a.reps-b.reps).map(w=>w.id);vcShown=false}
function vcById(id){return vcWords.find(w=>w.id===id)}
function vcSetLink(a,b){/* 双向,每个词只保留一个关联 */const x=vcById(a);if(!x)return;[x.linkId].forEach(old=>{const o=vcById(old);if(o&&o.linkId===x.id)o.linkId=''});x.linkId='';const y=b&&vcById(b);if(y&&y.id!==x.id&&y.lang!==x.lang){const o=vcById(y.linkId);if(o&&o.linkId===y.id)o.linkId='';x.linkId=y.id;y.linkId=x.id}}
function vcSpeak(w){try{const u=new SpeechSynthesisUtterance(w.word);u.lang=w.lang==='sv'?'sv-SE':'en-US';u.rate=.9;speechSynthesis.cancel();speechSynthesis.speak(u)}catch{}}
function vcLinkOptions(w,lang,selected){const other=lang==='sv'?'en':'sv';return `<option value="">不关联</option>`+vcWords.filter(x=>x.lang===other).sort((a,b)=>a.word.localeCompare(b.word)).map(x=>`<option value="${esc(x.id)}" ${x.id===selected?'selected':''}>${esc(x.word)} · ${esc(x.meaning)}</option>`).join('')}
function vcTabs(){const due=vcWords.filter(w=>vcIsDue(w)).length;return `<div class="filters vc-tabs" role="tablist">${[['review','复习'+(due?' ('+due+')':'')],['add','添加'],['list','词库 ('+vcWords.length+')'],['stats','统计']].map(([k,l])=>`<button class="filter ${vcTab===k?'active':''}" role="tab" aria-selected="${vcTab===k}" data-vc="tab" data-v="${k}">${l}</button>`).join('')}</div>`}
function vcLangBar(){return `<div class="vc-langbar">${['sv','en'].map(l=>`<button class="vc-lang ${vcLang===l?'active':''}" data-vc="lang" data-v="${l}">${VC_LANG[l]} <small>${vcWords.filter(w=>w.lang===l&&vcIsDue(w)).length}</small></button>`).join('')}</div>`}
function vcReviewHTML(){
 const id=vcQueue[0],w=id&&vcById(id);
 if(!vcWords.length)return `<div class="empty vc-empty"><b>还没有单词</b><p>先到“添加”里加几个词,明天开始就会按记忆曲线来复习。</p><button class="btn primary" data-vc="tab" data-v="add">添加第一个单词</button></div>`;
 if(!w){const next=vcWords.filter(x=>x.lang===vcLang&&!vcIsDue(x)).map(x=>x.due).sort()[0];return `<div class="empty vc-empty"><b>${vcDone?'今天的复习完成了':'现在没有要复习的'}</b><p>${next?'下一批在 '+next+' 到期。':'这个语言还没有单词。'}</p></div>`}
 const link=w.linkId&&vcById(w.linkId);
 return `<div class="vc-progress">本轮还剩 ${vcQueue.length} 张 · 已完成 ${vcDone}</div>
 <article class="vc-card" data-vc="flip" tabindex="0" role="button" aria-label="点击显示答案"><span class="vc-badge">${VC_LANG[w.lang]}</span><div class="vc-word" lang="${w.lang}">${esc(w.word)}</div><button class="vc-speak" data-vc="speak" aria-label="朗读">🔊</button>
 ${vcShown?`<div class="vc-answer"><div class="vc-meaning">${esc(w.meaning)||'(还没写释义)'}</div>${w.example?`<p class="vc-example" lang="${w.lang}">${esc(w.example)}</p>`:''}${link?`<p class="vc-link">${VC_LANG[link.lang]}:<b lang="${link.lang}">${esc(link.word)}</b> ${esc(link.meaning)}</p>`:''}</div>`:'<div class="vc-hint">点击卡片查看释义</div>'}</article>
 ${vcShown?`<div class="vc-grades">${VC_GRADES.map(([n,c],q)=>`<button class="vc-grade ${c}" data-vc="grade" data-v="${q}"><b>${n}</b><small>${vcLabel(w,q)}</small></button>`).join('')}</div>`:''}`}
function vcFormHTML(w){const lang=w?w.lang:vcLang;return `<div class="panel vc-form" data-form="${w?esc(w.id):'new'}"><div class="vc-langbar"><button class="vc-lang ${lang==='sv'?'active':''}" data-vc="formlang" data-v="sv">瑞典语</button><button class="vc-lang ${lang==='en'?'active':''}" data-vc="formlang" data-v="en">英语</button></div>
 <label class="field">单词<input class="vc-in" data-f="word" maxlength="120" value="${w?esc(w.word):''}" autocomplete="off" autocapitalize="off"></label>
 <label class="field">中文释义<input class="vc-in" data-f="meaning" maxlength="300" value="${w?esc(w.meaning):''}"></label>
 <label class="field">例句(可选)<input class="vc-in" data-f="example" maxlength="500" value="${w?esc(w.example):''}"></label>
 <label class="field">关联另一种语言的单词(可选)<select class="vc-in" data-f="link">${vcLinkOptions(w,lang,w?w.linkId:'')}</select></label>
 <div class="vc-actions"><button class="btn primary" data-vc="save">${w?'保存修改':'添加单词'}</button>${w?'<button class="btn" data-vc="cancel">取消</button>':''}</div></div>`}
function vcRowHTML(w){if(vcEdit===w.id)return `<li class="vc-row editing">${vcFormHTML(w)}</li>`;const l=w.linkId&&vcById(w.linkId);return `<li class="vc-row"><div class="vc-row-main"><b lang="${w.lang}">${esc(w.word)}</b><span>${esc(w.meaning)}</span>${l?`<em>↔ ${esc(l.word)}</em>`:''}<small>${VC_LANG[w.lang]} · ${vcIsDue(w)?'今天复习':'下次 '+w.due}</small></div><div class="vc-row-act"><button class="btn" data-vc="edit" data-id="${esc(w.id)}">编辑</button><button class="btn" data-vc="del" data-id="${esc(w.id)}">删除</button></div></li>`}
function vcListItems(){const k=vcSearch.trim().toLowerCase();const l=vcWords.filter(w=>!k||(w.word+' '+w.meaning+' '+w.example).toLowerCase().includes(k)).sort((a,b)=>a.word.localeCompare(b.word));return l.length?l.map(vcRowHTML).join(''):`<li class="empty">${vcWords.length?'没有匹配的单词':'词库是空的'}</li>`}
function vcStatsHTML(){const t=vcToday(),n=vcWords.length,mature=vcWords.filter(w=>w.interval>=21).length,fresh=vcWords.filter(w=>!w.lastReview).length;const days=[...Array(7)].map((_,i)=>{const d=vcAddDays(i);return {d,c:vcWords.filter(w=>i===0?w.due<=d:w.due===d).length}}),max=Math.max(1,...days.map(x=>x.c));
 return `<div class="stats vc-stats"><div class="stat"><b>${n}</b><span>总单词</span></div><div class="stat"><b>${vcWords.filter(vcIsDue).length}</b><span>今天到期</span></div><div class="stat"><b>${mature}</b><span>已牢固(间隔 ≥ 21 天)</span></div><div class="stat"><b>${fresh}</b><span>从未复习</span></div></div>
 <div class="panel vc-forecast"><strong>未来 7 天到期数量</strong><div class="vc-bars">${days.map((x,i)=>`<div class="vc-bar"><i style="height:${Math.round(x.c/max*100)}%"></i><b>${x.c}</b><span>${i===0?'今天':x.d.slice(5)}</span></div>`).join('')}</div><small>瑞典语 ${vcWords.filter(w=>w.lang==='sv').length} · 英语 ${vcWords.filter(w=>w.lang==='en').length} · 已关联 ${vcWords.filter(w=>w.linkId).length}</small></div>`}

/* CSV / Excel 导入导出:列 = 语言,单词,释义,例句,关联单词。Excel 里"另存为 CSV UTF-8",或直接复制单元格粘贴。 */
const VC_HEAD=['语言','单词','释义','例句','关联单词'];
function vcLangOf(t){t=String(t||'').trim();return /^(sv|swe|swedish|svenska|瑞典语|瑞典文|瑞)$/i.test(t)?'sv':/^(en|eng|english|英语|英文|英)$/i.test(t)?'en':''}
function vcSplit(text,d){const rows=[];let row=[],cur='',q=false;for(let i=0;i<text.length;i++){const c=text[i];if(q){if(c==='"'){if(text[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c}else if(c==='"'&&cur==='')q=true;else if(c===d){row.push(cur);cur=''}else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cur);rows.push(row);row=[];cur=''}else cur+=c}
 if(cur!==''||row.length){row.push(cur);rows.push(row)}return rows.filter(r=>r.some(x=>x.trim()))}
function vcDelim(text){const first=text.replace(/^﻿/,'').split(/\r?\n/).find(l=>l.trim())||'';let best=',',n=-1;for(const d of ['\t',';',',']){const c=first.split(d).length;if(c>n){n=c;best=d}}return best}
function vcParse(text,defLang){text=String(text||'').replace(/^﻿/,'');const rows=vcSplit(text,vcDelim(text));if(!rows.length)return [];
 const norm=x=>String(x||'').trim().toLowerCase(),keys={lang:['语言','lang','language'],word:['单词','word','词','词汇'],meaning:['释义','中文释义','meaning','中文','translation','含义'],example:['例句','example'],link:['关联','关联单词','link','linked','对应']};
 const h=rows[0].map(norm),idx={};for(const k in keys)idx[k]=h.findIndex(x=>keys[k].includes(x));
 const hasHead=idx.word>=0&&idx.meaning>=0;let body=rows,map;
 if(hasHead){body=rows.slice(1);map=idx}else{const shift=rows.some(r=>r.length>=2&&vcLangOf(r[0]))?1:0;map={lang:shift?0:-1,word:shift,meaning:shift+1,example:shift+2,link:shift+3}}
 return body.map(r=>{const g=k=>map[k]>=0?String(r[map[k]]??'').trim():'';return {lang:vcLangOf(g('lang'))||defLang,word:g('word'),meaning:g('meaning'),example:g('example'),link:g('link')}}).filter(x=>x.word)}
function vcImportRows(items){const key=(l,w)=>l+'|'+w.toLowerCase();const have=new Map(vcWords.map(w=>[key(w.lang,w.word),w]));let added=0,skipped=0,linked=0;const pending=[];
 items.slice(0,5000).forEach((x,i)=>{const k=key(x.lang,x.word);const ex=have.get(k);if(ex){skipped++;if(x.link)pending.push([ex,x.link]);return}const w=vcClean({id:'v'+Date.now().toString(36)+i+Math.random().toString(36).slice(2,5),lang:x.lang,word:x.word,meaning:x.meaning,example:x.example},i);if(!w){skipped++;return}vcWords.push(w);have.set(k,w);added++;if(x.link)pending.push([w,x.link])});
 pending.forEach(([w,t])=>{const o=have.get(key(w.lang==='sv'?'en':'sv',t));if(o&&!w.linkId&&!o.linkId){vcSetLink(w.id,o.id);linked++}});
 if(added||linked)vcSave();vcQueue=[];return {added,skipped,linked}}
function vcCell(v){v=String(v??'');return /[",\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
function vcCsv(rows){return '﻿'+[VC_HEAD,...rows].map(r=>r.map(vcCell).join(',')).join('\r\n')+'\r\n'}
function vcExportCsv(){return vcCsv(vcWords.map(w=>[VC_LANG[w.lang],w.word,w.meaning,w.example,(vcById(w.linkId)||{}).word||'']))}
function vcDownload(name,text){const u=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function vcDoImport(text){const items=vcParse(text,vcLang);if(!items.length){toast('没有读到单词。需要至少有“单词”和“释义”两列');return}const r=vcImportRows(items);toast(`已导入 ${r.added} 个${r.skipped?`,跳过 ${r.skipped} 个重复`:''}${r.linked?`,建立 ${r.linked} 组关联`:''}`);vcRender()}
function vcImportHTML(){return `<div class="panel vc-io"><strong>批量导入 / 导出(Excel、CSV)</strong><p>表格列顺序:语言、单词、释义、例句、关联单词。语言可写“瑞典语 / 英语”或 sv / en,不写就用当前所选语言。Excel 里选“另存为 → CSV UTF-8”即可;也可以直接复制单元格粘贴到下面。已有的同语言同单词会跳过。</p>
 <div class="vc-actions"><label class="btn primary">选择 CSV 文件<input type="file" id="vcFile" accept=".csv,.tsv,.txt,text/csv,text/plain" hidden></label><button class="btn" data-vc="csvtemplate">下载模板</button><button class="btn" data-vc="csvexport">导出全部</button></div>
 <textarea class="vc-in vc-paste" id="vcPaste" rows="4" placeholder="从 Excel 复制几行,粘贴在这里" aria-label="粘贴表格内容"></textarea><div class="vc-actions"><button class="btn" data-vc="csvpaste">导入粘贴的内容</button></div></div>`}
function vcRender(){
 if(!vcInit){vcLoad();vcInit=true}
 if(!vcQueue.length&&vcTab==='review'&&!vcDone)vcBuildQueue();
 const body=vcTab==='review'?vcLangBar()+vcReviewHTML():vcTab==='add'?vcFormHTML(null)+vcImportHTML():vcTab==='list'?`<input class="vc-in vc-search" id="vcSearch" type="search" placeholder="搜索单词、释义、例句" value="${esc(vcSearch)}" aria-label="搜索单词"><ul class="vc-list" id="vcList">${vcListItems()}</ul>`:vcStatsHTML();
 $('content').innerHTML=`<div class="inside vc"><h1 class="page-title">单词卡</h1><p class="vc-sub">按记忆曲线安排复习。数据只存在这台设备的浏览器里,换设备请用“数据备份”。</p>${vcTabs()}${body}</div>`;
 if(!vcBound){vcBound=true;$('content').addEventListener('click',vcClick);$('content').addEventListener('input',vcInput);$('content').addEventListener('change',vcChange);$('content').addEventListener('keydown',e=>{if(current==='vocab'&&(e.key==='Enter'||e.key===' ')&&e.target.matches?.('.vc-card')){e.preventDefault();vcClick({target:e.target})}})}
}
function vcFormData(box){const g=f=>box.querySelector('[data-f="'+f+'"]').value;const lang=box.querySelector('.vc-lang.active[data-vc="formlang"]')?.dataset.v||'sv';return {lang,word:g('word').trim(),meaning:g('meaning').trim(),example:g('example').trim(),link:g('link')}}
async function vcChange(e){if(current!=='vocab'||e.target.id!=='vcFile')return;const f=e.target.files&&e.target.files[0];if(!f)return;if(f.size>2e6){toast('文件太大(超过 2 MB)');e.target.value='';return}try{vcDoImport(await f.text())}catch{toast('读取文件失败')}e.target.value=''}
function vcInput(e){if(current!=='vocab')return;if(e.target.id==='vcSearch'){vcSearch=e.target.value;$('vcList').innerHTML=vcListItems()}}
function vcClick(e){if(current!=='vocab')return;const el=e.target.closest?.('[data-vc]');if(!el)return;const a=el.dataset.vc,v=el.dataset.v;
 if(a==='tab'){vcTab=v;vcEdit='';if(v==='review'){vcDone=0;vcBuildQueue()}vcRender();return}
 if(a==='lang'){vcLang=v;vcDone=0;vcBuildQueue();vcRender();return}
 if(a==='speak'){e.stopPropagation?.();const w=vcById(vcQueue[0]);if(w)vcSpeak(w);return}
 if(a==='flip'){if(!vcShown){vcShown=true;vcRender();$('content').querySelector('.vc-grade.vc-g2')?.focus()}return}
 if(a==='grade'){const w=vcById(vcQueue[0]);if(!w)return;const q=Number(v);Object.assign(w,vcNext(w,q),{lastReview:vcToday()});vcQueue.shift();if(q===0)vcQueue.push(w.id);else vcDone++;vcShown=false;vcSave();vcRender();return}
 if(a==='formlang'){const box=el.closest('[data-form]');box.querySelectorAll('[data-vc="formlang"]').forEach(b=>b.classList.toggle('active',b===el));box.querySelector('[data-f="link"]').innerHTML=vcLinkOptions(null,v,'');return}
 if(a==='save'){const box=el.closest('[data-form]'),d=vcFormData(box),id=box.dataset.form;if(!d.word){toast('请先填写单词');box.querySelector('[data-f="word"]').focus();return}
  if(id==='new'){const w=vcClean({id:'v'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),lang:d.lang,word:d.word,meaning:d.meaning,example:d.example},0);vcWords.push(w);if(d.link)vcSetLink(w.id,d.link);vcSave();toast('已添加:'+w.word);vcLang=w.lang;vcRender();const nb=$('content').querySelector('[data-f="word"]');nb&&nb.focus()}
  else{const w=vcById(id);if(!w)return;const langChanged=w.lang!==d.lang;Object.assign(w,{lang:d.lang,word:d.word,meaning:d.meaning,example:d.example});if(langChanged)vcSetLink(w.id,'');vcSetLink(w.id,d.link);vcEdit='';vcSave();vcQueue=[];vcRender();toast('已保存修改')}return}
 if(a==='csvtemplate'){vcDownload('单词卡模板.csv',vcCsv([['瑞典语','hej då','再见','Hej då, vi ses!','goodbye'],['英语','goodbye','再见','Goodbye for now.','hej då']]));return}
 if(a==='csvexport'){if(!vcWords.length){toast('词库是空的');return}vcDownload('单词卡-'+vcToday()+'.csv',vcExportCsv());return}
 if(a==='csvpaste'){vcDoImport($('vcPaste').value);return}
 if(a==='edit'){vcEdit=el.dataset.id;vcRender();return}
 if(a==='cancel'){vcEdit='';vcRender();return}
 if(a==='del'){const w=vcById(el.dataset.id);if(w&&confirm('删除“'+w.word+'”?复习记录也会一起删除。')){vcSetLink(w.id,'');vcWords=vcWords.filter(x=>x.id!==w.id);vcQueue=vcQueue.filter(x=>x!==w.id);vcSave();vcRender()}return}
}
function vocabRender(){vcRender()}
vcLoad();vcInit=true;
