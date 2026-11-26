const assert=require('assert');const {load,ctl,grab,errors}=require('./test-helpers.cjs');
(async()=>{
const dom=load({hash:'#category/ms-data'}),c=ctl(dom),{w}=c;const ev=s=>w.eval(s);
const plan=(t,txt,o)=>w.msCsvPlan(t,txt,o);const recs=(t,txt,o)=>w.msBuildRecords(t,plan(t,txt,o));
// 1. 解析:BOM、引号、逗号、换行、å ä ö、中文
const hdr='id,swedish,chinese,english,part_of_speech,gender,inflections,example,example_chinese,example_english,level,topic,source,notes';
const csv='﻿'+hdr+'\r\n,"älska, mer","爱,""真的""",love,verb,,"älskar, älskade",Jag älskar dig.,我爱你。,I love you.,A2,feelings,test,"行1\n行2"\r\n,öl,啤酒,beer,noun,ett,öl,,,,A1,drink,,\r\n';
let rows=w.msCsvParse(csv);assert.equal(rows.length,3);assert.equal(rows[1][1],'älska, mer');assert.equal(rows[1][2],'爱,"真的"');assert.equal(rows[1][13],'行1\n行2');assert.equal(rows[2][1],'öl');
let rc=recs('vocab',csv);assert.equal(rc.length,2);assert(rc.every(r=>!r.errors.length));assert.equal(rc[0].rec.swedish,'älska, mer');assert.equal(rc[1].rec.gender,'ett');
// 无 BOM、分号、制表符(Excel 粘贴)、CR 换行
assert.equal(w.msCsvParse('swedish;chinese\nhej;你好\n').length,2);assert.equal(w.msCsvParse('swedish\tchinese\nhej\t你好').length,2);assert.equal(w.msCsvParse('a,b\rc,d').length,2);
// 2. 多段落文章(含空行、逗号、引号、åäö)
const art='id,title,swedish,chinese,english,level,topic,source_url,notes\n,Fika,"Första stycket, med komma.\n\nAndra stycket med ""citat"" och åäö.\n\nTredje.","第一段,有逗号。\n\n第二段。\n\n第三段。","One.\n\nTwo.\n\nThree.",A2,culture,https://sv.wikipedia.org/wiki/Fika,"anteckning"\n';
let ar=recs('art',art);assert.equal(ar.length,1);assert.equal(ar[0].errors.length,0);assert.equal(w.msParas(ar[0].rec.swedish).length,3);assert(ar[0].rec.swedish.includes('"citat" och åäö'));
let r1=w.msImport('art',w.msClassify('art',ar),'skip');assert.equal(r1.added,1);
// 导出→再导入往返不丢字符/段落
const exp=w.msExportCsv('art',ev('MS').art);assert(exp.startsWith('﻿id,title,swedish,chinese,english,level,topic,source_url,notes'));
const back=recs('art',exp);assert.equal(back[0].rec.swedish,ar[0].rec.swedish);assert.equal(back[0].rec.chinese,ar[0].rec.chinese);
// 3. 字段名自动匹配 + 手动映射
let p=plan('vocab','单词,释义,英文,例句,主题,CEFR\nbil,汽车,car,Jag har en bil.,transport,A1\n');assert.deepEqual(p.mapping,['swedish','chinese','english','example','topic','level']);
p=plan('vocab','Word;Meaning;col3\nbil;汽车;x\n');assert.deepEqual(p.mapping.slice(0,2),['swedish','chinese']);assert.equal(p.mapping[2],'');
p=plan('vocab','foo,bar\nhus,房子\n');assert.equal(p.hasHeader,false);assert.deepEqual(p.mapping,['swedish','chinese']);p=plan('vocab','foo,bar\nhus,房子\n',{hasHeader:true});assert.deepEqual(p.mapping,['','']);rc=w.msBuildRecords('vocab',w.msCsvPlan('vocab','foo,bar\nhus,房子\n',{hasHeader:true,mapping:['swedish','chinese']}));assert.equal(rc[0].rec.swedish,'hus');assert.equal(rc[0].errors.length,0);
p=plan('vocab','hus,房子,house\nbil,汽车,car\n');assert.equal(p.hasHeader,false);assert.equal(p.rows.length,2);assert.deepEqual(p.mapping,['swedish','chinese','english']);// 无表头 → 按标准列序
// 4. 校验与错误行报告
const bad='swedish,chinese,english,level,gender\n,无瑞典语,,A1,\nhej,,,A1,\nhus,房子,,Z9,\nbord,桌子,,A1,xx\ngod,好,good,B1,en\n';
const bc=w.msClassify('vocab',recs('vocab',bad));assert.deepEqual(bc.map(x=>x.status),['error','error','error','error','ok']);assert.deepEqual(bc.map(x=>x.line),[2,3,4,5,6]);assert(bc[2].errors[0].includes('Z9'));
let rb=w.msImport('vocab',bc,'skip','bad.csv');assert.equal(rb.failed,4);assert.equal(rb.added,1);assert.equal(rb.errors.length,4);assert.equal(rb.errors[0].line,2);
const errCsv=w.msErrorCsv('vocab',rb.errors);assert(errCsv.includes('line,error,id,swedish'));assert.equal(w.msCsvParse(errCsv).length,5);
// 5. CSV 公式注入
const fx=['=HYPERLINK("http://evil")','+1+1','-2+3','@SUM(A1)'];fx.forEach((f,i)=>w.msAdd('vocab',{swedish:'inj'+i,chinese:f}));
const fe=w.msExportCsv('vocab',ev('MS').vocab.filter(x=>x.swedish.startsWith('inj')));fe.split('\r\n').slice(1,5).forEach(l=>assert(/,("?)'[=+\-@]/.test(l),'guarded: '+l));
const fb=recs('vocab',fe);assert.deepEqual(fb.map(x=>x.rec.chinese),fx,'unguarded on re-import');
const imp=plan('vocab','swedish,chinese\nx1,=1+1\nx2,\'=2+2\n');assert.equal(w.msBuildRecords('vocab',imp).formulas,1);
// 6. HTML 不安全渲染
w.msAdd('vocab',{swedish:'<img src=x onerror=alert(1)>',chinese:'<script>alert(2)</script>'});w.go('ms-vocab');assert(!c.$('.ms-list img'));assert(!c.$('.ms-list script'));assert(c.$('.ms-list').textContent.includes('<img src=x'));
// 7. 重复:skip / merge / update;复习进度不丢
w.eval("MS.vocab.length=0;MS.rev={}");
w.msImport('vocab',w.msClassify('vocab',recs('vocab','swedish,chinese,english,topic\nbok,书,,school\nhus,房子,house,home\n')),'skip');
const bokId=ev('MS').vocab.find(x=>x.swedish==='bok').id;w.msGrade('vocab',bokId,2,{});w.msGrade('vocab',bokId,2,{});const before=JSON.stringify(ev('MS').rev['vocab:'+bokId]);
const upd='id,swedish,chinese,english,topic\n,bok,书籍,book,\n,Hus,,,house-topic\n,bil,汽车,car,transport\n';
let rs=w.msImport('vocab',w.msClassify('vocab',recs('vocab',upd)),'skip');assert.equal(rs.added,1);assert.equal(rs.skipped,2);assert.equal(rs.duplicates,2);assert.equal(ev('MS').vocab.find(x=>x.id===bokId).chinese,'书');
w.msUndoImport();assert.equal(ev('MS').vocab.length,2);
let rm=w.msImport('vocab',w.msClassify('vocab',recs('vocab',upd)),'merge');assert.equal(rm.merged,1,'Hus: topic already set, nothing to merge');assert.equal(rm.skipped,1);assert.equal(rm.added,1);let bok=ev('MS').vocab.find(x=>x.id===bokId);assert.equal(bok.chinese,'书','merge keeps non-empty');assert.equal(bok.english,'book','merge fills empty');assert.equal(bok.topic,'school');
w.msUndoImport();assert.equal(ev('MS').vocab.find(x=>x.id===bokId).english,'');
let ru=w.msImport('vocab',w.msClassify('vocab',recs('vocab',upd)),'update');assert.equal(ru.updated,2);bok=ev('MS').vocab.find(x=>x.id===bokId);assert.equal(bok.chinese,'书籍');assert.equal(bok.topic,'school','empty incoming value does not blank');
assert.equal(JSON.stringify(ev('MS').rev['vocab:'+bokId]),before,'review progress untouched by update');assert.equal(ev('MS').vocab.find(x=>x.id===bokId).id,bokId);
// 通过 id 更新(瑞典语文字变化)也保留进度
const idUp='id,swedish,chinese\n'+bokId+',boken,书(定)\n';w.msImport('vocab',w.msClassify('vocab',recs('vocab',idUp)),'update');assert.equal(ev('MS').vocab.find(x=>x.id===bokId).swedish,'boken');assert.equal(JSON.stringify(ev('MS').rev['vocab:'+bokId]),before);
// 同一文件内重复行
w.msUndoImport();w.msUndoImport();
const inFile=w.msClassify('vocab',recs('vocab','swedish,chinese\nkatt,猫\nKatt,猫咪\n'));assert.deepEqual(inFile.map(x=>x.status),['ok','dup']);
let rf=w.msImport('vocab',inFile,'skip');assert.equal(rf.added,1);assert.equal(rf.skipped,1);
// 撤销:新增删除,已更新还原,复习记录一并清理
const nid=ev('MS').vocab.find(x=>x.swedish==='katt').id;w.msGrade('vocab',nid,2,{});assert(ev('MS').rev['vocab:'+nid]);w.msUndoImport();assert(!ev('MS').vocab.find(x=>x.swedish==='katt'));assert(!ev('MS').rev['vocab:'+nid]);assert.equal(w.msUndoImport(),false);
// 8. 界面流程:预览 → 映射 → 策略 → 导入 → 结果/错误报告 → 撤销
w.eval("MS.vocab.length=0;MS.rev={};MS.undo=null");w.go('ms-data');
c.click('[data-ms="dt-type"][data-k="sent"]');c.$('#msPaste').value='swedish,chinese,level\nJag heter Anna.,我叫安娜。,A1\n,缺瑞典语,A1\nHej!,你好!,Q9\n';c.click('[data-ms="dt-paste"]');
assert.equal(c.$$('.ms-map select').length,3);assert(c.$('.ms-sum').textContent.includes('1'));assert.equal(c.$$('.ms-table tbody tr').length,3);assert(c.$('[data-ms="dt-import"]'));
c.click('[data-ms="dt-import"]');assert.equal(ev('MS').sent.length,1);const res=c.$('.dt-result');assert(res);assert.equal(c.$$('.dt-result tbody tr').length,2);
const box=grab(w);c.click('[data-ms="dt-errcsv"]');assert.equal(box.name,'import-errors-sent.csv');assert((await box.text()).includes('Q9'));
c.click('[data-ms="dt-undo"]');assert.equal(ev('MS').sent.length,0);
// 手动映射 UI
c.click('[data-ms="dt-type"][data-k="vocab"]');c.$('#msPaste').value='foo,bar\nhus,房子\n';c.click('[data-ms="dt-paste"]');c.click('[data-dt="header"]');assert(c.$('.ms-err').textContent.length>0,'missing required col warning');assert(c.$('[data-ms="dt-import"]').disabled);
c.fill('[data-map="0"]','swedish');c.fill('[data-map="1"]','chinese');assert(!c.$('[data-ms="dt-import"]').disabled);c.click('[data-ms="dt-import"]');assert.equal(ev('MS').vocab.length,1);
// 策略单选(默认 skip)
c.$('#msPaste').value='swedish,chinese\nhus,房屋\n';c.click('[data-ms="dt-paste"]');assert(c.$('[data-dt="strategy"][value="skip"]').checked);c.click('[data-dt="strategy"][value="update"]');c.click('[data-ms="dt-import"]');assert.equal(ev('MS').vocab[0].chinese,'房屋');
// 9. 导出:全部 / 筛选结果 / 所选
['a','b','c'].forEach((x,i)=>w.msAdd('vocab',{swedish:x+'ord',chinese:'中'+x,level:i<2?'A1':'B1'}));w.go('ms-vocab');const b2=grab(w);
c.click('[data-ms="export-all"]');let t=await b2.text();assert.equal(b2.name,'vocabulary.csv');assert.equal(w.msCsvParse(t).length,5);
c.fill('[data-flt="level"]','B1');c.click('[data-ms="export-filter"]');t=await b2.text();assert.equal(w.msCsvParse(t).length,2);
c.fill('[data-flt="level"]','');const first=c.$('[data-ms="sel"]');first.click();c.click('[data-ms="export-sel"]');t=await b2.text();assert.equal(w.msCsvParse(t).length,2);
// 模板:三种、含示例数据、可被自己导入
for(const [k,f] of [['vocab','vocabulary.csv'],['sent','sentences.csv'],['art','articles.csv']]){const tp=w.msTemplateCsv(k);assert(tp.startsWith('﻿'));const pr=recs(k,tp);assert(pr.length>=1&&pr.every(r=>!r.errors.length),k+' template valid')}
assert.equal(recs('vocab',w.msTemplateCsv('vocab')).length,3);
// 仓库里的三个示例模板与程序生成的一致,且能被导入
const fs=require('fs');for(const [k,f] of [['vocab','vocabulary.csv'],['sent','sentences.csv'],['art','articles.csv']]){const file=fs.readFileSync('templates/'+f,'utf8');assert.equal(file,w.msTemplateCsv(k),f+' matches generator');assert(file.charCodeAt(0)===0xFEFF,f+' has UTF-8 BOM');const rr=recs(k,file);assert(rr.length>=1&&rr.every(x=>!x.errors.length))}
assert.deepEqual(errors,[]);
console.log('PASS ms-csv: parse/BOM/quotes/newlines/åäö/中文, multi-paragraph articles, header auto-map + manual map, validation + error report, formula guard, HTML escaping, skip/merge/update + progress kept, undo, UI preview/import/result, export all/filter/selected, templates');
dom.window.close()})().catch(e=>{console.error(e);process.exit(1)});
