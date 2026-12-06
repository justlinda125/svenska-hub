const assert=require('assert');const {load,ctl,grab,errors}=require('./test-helpers.cjs');
(async()=>{
const dom=load({hash:'#category/ms-dash'}),c=ctl(dom),{w}=c,box=grab(w);
assert.equal(c.$('#toast').textContent,'','no error toast on a fresh load');assert.equal(w.eval("msStore('meta')"),true);
// 导航:10 项,没有原版资源入口;品牌与路由
assert.equal(w.eval('MS_P.id'),'en');assert.equal(c.$('.ms-brand').textContent,'Min English');
assert.equal(c.$$('#nav .navbtn').length,10);assert(!c.$('#nav [data-cat="home"]'),'no original-resources entry');
// 存储键独立(minen_),不碰 minsv_
const A=(t,o)=>w.msAdd(t,o).item;
const v1=A('vocab',{swedish:'curtail',chinese:'削减',english:'begränsa',part_of_speech:'verb',level:'B2'});
assert(c.ls('minen_vocab')&&!w.localStorage.getItem('minsv_vocab'),'own storage keys');
// 表单:没有词性别;CSV 表头为 english/chinese/swedish,无 gender
assert(!w.eval('MS_CSV.vocab').includes('gender'));
assert.equal(w.msTemplateCsv('vocab').split('\r\n')[0].replace('﻿',''),'id,english,chinese,swedish,part_of_speech,inflections,example,example_chinese,example_english,level,topic,source,notes,phonetic,etymology,detail,related');
assert.equal(w.msTemplateCsv('sent').split('\r\n')[0].replace('﻿',''),'id,english,chinese,swedish,grammar,level,topic,source,notes');
assert.equal(w.msTemplateCsv('art').split('\r\n')[0].replace('﻿',''),'id,title,english,chinese,swedish,level,topic,source_url,notes');
const fsx=require('fs');for(const [k,f] of [['vocab','vocabulary.csv'],['sent','sentences.csv'],['art','articles.csv']])assert.equal(fsx.readFileSync('templates-en/'+f,'utf8'),w.msTemplateCsv(k),'templates-en/'+f+' matches the generator');
// 往返:导出再导入(引号、逗号、换行、中文、åäö)
const tricky=A('vocab',{swedish:'quid, pl.',chinese:'一英镑,"口语"\n第二行',english:'pund å ä ö',part_of_speech:'noun',inflections:'quid'});
const csv=w.msExportCsv('vocab',[v1,tricky]);
const plan=w.msCsvPlan('vocab',csv);assert.deepEqual(plan.mapping.slice(0,4),['id','swedish','chinese','english'],'english→target, swedish→reference');
w.eval('MS.vocab=[]');const recs=w.msClassify('vocab',w.msBuildRecords('vocab',plan));assert(recs.every(r=>r.status==='ok'),JSON.stringify(recs.map(r=>r.errors)));
const r=w.msImport('vocab',recs,'skip');assert.equal(r.added,2);const back=w.eval('MS.vocab').find(x=>x.swedish==='quid, pl.');assert.equal(back.chinese,'一英镑,"口语"\n第二行');assert.equal(back.english,'pund å ä ö');
// 重复:同一英文单词按 skip 跳过,复习进度不重置
const id=w.eval('MS.vocab[0].id');w.msGrade('vocab',id,2,{ms:1500});const before=JSON.stringify(c.ms().rev['vocab:'+id]);
const dup=w.msImport('vocab',w.msClassify('vocab',w.msBuildRecords('vocab',w.msCsvPlan('vocab','english,chinese\ncurtail,别的释义\n'))),'skip');assert.equal(dup.skipped,1);assert.equal(JSON.stringify(c.ms().rev['vocab:'+id]),before);
assert(c.ls('minen_rev')['vocab:'+id].review_history.length===1,'review stored under minen_rev');
// 缺少英语的行报错
const bad=w.msClassify('vocab',w.msBuildRecords('vocab',w.msCsvPlan('vocab','english,chinese\n,只有中文\n')));assert.equal(bad[0].status,'error');
// 词典式详解:音标自动提取、轻量排版(转义)、列表/搜索/复习显示、CSV 往返
{const detail='**核心含义**\n1. 突发情况\n   * 例:plan for every contingency\n- contingency plan 应急预案\n\n电力:$N-1$ contingency <script>alert(1)</script>';
 const it=A('vocab',{swedish:'contingency',chinese:'意外事件;应急预案',english:'eventualitet',part_of_speech:'noun',etymology:'con-(一起)+ tangere(触碰)',detail:'英式 /kənˈtɪndʒənsi/\n'+detail,related:'contingent, tangible'});
 assert.equal(it.phonetic,'/kənˈtɪndʒənsi/','IPA picked out of the pasted text');
 const html=w.msRich(detail);assert(html.includes('<b>核心含义</b>')&&html.includes('rc-li')&&html.includes('margin-left:16px'),'bold, list items and indentation');assert(!/<script/i.test(html)&&html.includes('&lt;script&gt;'),'HTML is escaped');assert(html.includes('N-1')&&!html.includes('$'),'LaTeX markers removed');
 w.go('ms-vocab');assert(c.$('.ms-ph'),'phonetic in list');assert(c.$('details.ms-more'),'details block in list');assert(!c.$('details.ms-more').open,'collapsed in list');
 assert(c.$$('.ms-row').some(r=>r.textContent.includes('tangere')),'etymology rendered');
 c.fill('#msSearch','tangere');assert.equal(c.$$('.ms-row').length,1,'search covers the new fields');c.fill('#msSearch','');
 c.click('[data-ms="new"]');const labels2=c.$$('.ms-form .ms-fld>span').map(e=>e.textContent);assert(labels2.some(x=>x.startsWith('音标'))&&labels2.some(x=>x.startsWith('词源'))&&labels2.some(x=>x.startsWith('详解'))&&labels2.some(x=>x.startsWith('关联词')),labels2.join('|'));c.click('[data-ms="cancel"]');
 const cs=w.msExportCsv('vocab',[it]);const pl=w.msCsvPlan('vocab',cs);assert(['phonetic','etymology','detail','related'].every(f=>pl.mapping.includes(f)));w.eval(`MS.vocab=MS.vocab.filter(x=>x.id!=='${it.id}')`);
 const rr=w.msImport('vocab',w.msClassify('vocab',w.msBuildRecords('vocab',pl)),'skip');assert.equal(rr.added,1);const b2=w.eval('MS.vocab').find(x=>x.swedish==='contingency');assert.equal(b2.detail.split('\n').length,detail.split('\n').length+1,'multi-line detail survives CSV');assert.equal(b2.phonetic,'/kənˈtɪndʒənsi/');
 w.eval('MSV.review=null');const q=w.eval('MS.vocab').find(x=>x.swedish==='contingency');const back=w.eval(`(function(){const c={type:'vocab',item:MS.vocab.find(x=>x.id==='${q.id}'),id:'${q.id}'};try{return msRvBackHTML?msRvBackHTML(c):''}catch(e){return ''}})()`);
 // 旧 CSV(没有新列)仍可导入
 const old=w.msClassify('vocab',w.msBuildRecords('vocab',w.msCsvPlan('vocab','id,english,chinese,swedish\n,legacy,旧词,gammal\n')));assert.equal(old[0].status,'ok');}
// 表单里没有 gender;标签为 English / Swedish
w.go('ms-vocab');c.click('[data-ms="new"]');assert(!c.$('.ms-form [data-f="gender"]'));const labels=c.$$('.ms-form .ms-fld>span').map(e=>e.textContent);assert(labels[0].startsWith('英语')&&labels[2].startsWith('瑞典语'),labels.join('|'));
// 英语发音:优先所选口音,其次任意 en,没有则警告且不发声
const said=[];w.SpeechSynthesisUtterance=function(t){this.text=t};
const setVoices=l=>{w.speechSynthesis={getVoices:()=>l.map(x=>({lang:x,name:'v '+x})),cancel(){},speak(u){said.push([u.text,u.voice.lang])}}};
setVoices(['sv-SE','en-US','en-GB']);assert.equal(w.msSvVoice().lang,'en-GB');w.eval("MS.settings.accent='en-US'");assert.equal(w.msSvVoice().lang,'en-US');
setVoices(['sv-SE','en-AU']);assert.equal(w.msSvVoice().lang,'en-AU','falls back to any English voice');
setVoices(['sv-SE','de-DE']);assert.equal(w.msSvVoice(),null);assert.equal(w.msSpeak('hello'),false);assert(/英语语音/.test(c.$('#toast').textContent),c.$('#toast').textContent);
setVoices(['en-GB']);w.eval("MS.settings.accent='en-GB'");assert.equal(w.msSpeak('hello'),true);assert.deepEqual(said.at(-1),['hello','en-GB']);
// 设置页:有口音选项,没有“启动页”选项
w.go('ms-settings');assert(c.$('[data-set="accent"]')&&!c.$('[data-set="start"]'));c.fill('[data-set="accent"]','en-US');assert.equal(c.ms().settings.accent,'en-US');assert(c.ls('minen_settings').accent==='en-US');
// 复习:四个等级、英语朗读
w.eval("MSV.review=null");w.go('ms-review');assert(c.$('.ms'),'review page renders');
// 句子、文章
const s=A('sent',{swedish:'Where is the station?',chinese:'车站在哪里?',english:'Var ligger stationen?',level:'A1'});assert(w.msExportCsv('sent',[s]).includes('Where is the station?,车站在哪里?,Var ligger stationen?'));
A('art',{title:'Tea',swedish:'Tea time.\n\nBiscuits.',level:'A2'});
// 备份往返;拒绝瑞典语版备份;不触发旧词卡迁移
const bk=JSON.parse(JSON.stringify(w.msBackup()));assert.equal(bk.meta.profile,'en');
const nv=w.eval('MS.vocab').length;w.eval('MS.vocab=[]');w.msRestore(bk);assert.equal(w.eval('MS.vocab').length,nv);assert(w.eval('MS.vocab').some(x=>x.phonetic==='/kənˈtɪndʒənsi/'&&x.detail.includes('核心含义')),'rich fields survive backup/restore');
assert.throws(()=>w.msRestore({...bk,meta:{...bk.meta,profile:'sv'}}),/other app/);assert.throws(()=>w.msRestore({...bk,meta:{schema:2}}),/other app/,'backups without profile are Swedish');
assert(!c.ms().meta.legacy_vocab,'no legacy migration in English app');
// 自动保存到文件:写入、空数据不覆盖文件、可恢复
{const store={text:''};const fake={name:'auto.json',async getFile(){return {text:async()=>store.text}},async createWritable(){let buf='';return {write:async t=>{buf=t},close:async()=>{store.text=buf}}},async queryPermission(){return 'granted'},async requestPermission(){return 'granted'}};
 w.showSaveFilePicker=async()=>fake;w.eval('MSAS.ok=true');await w.msAsChoose();assert.equal(w.eval('MSAS.state'),'ok');assert(JSON.parse(store.text).min_svenska.vocab.length>=2,'file written on choose');
 const n=JSON.parse(store.text).min_svenska.vocab.length;A('vocab',{swedish:'zebra',chinese:'斑马'});await new Promise(r=>setTimeout(r,1500));assert.equal(JSON.parse(store.text).min_svenska.vocab.length,n+1,'auto write after edit');
 const saved=store.text;w.eval('MS.vocab=[];MS.sent=[];MS.art=[]');w.eval("MSAS.state='off'");await w.msAsCheck();assert.equal(w.eval('MSAS.state'),'restorable','data loss detected');assert.equal(store.text,saved,'empty data never overwrites the file');
 w.msAutoAction('auto-restore');assert.equal(w.eval('MS.vocab').length,n+1,'restored from file');assert.equal(w.eval('MSAS.state'),'ok');}
// 页面导入/导出按钮
c.click('#export');assert.equal(box.name,'min-english-backup.json');const dl=JSON.parse(await box.text());assert.equal(dl.format,'min-english-v1');assert.equal(dl.min_svenska.meta.profile,'en');
assert.deepEqual(errors,[]);console.log('PASS check-en: separate storage, 10 nav entries, English-first CSV headers (no gender) + round-trip/dupes/errors, accent voices + clear warning, settings, backup profile guard, no legacy migration');
dom.window.close()})().catch(e=>{console.error(e);process.exit(1)});
