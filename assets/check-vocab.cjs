const {JSDOM}=require('jsdom');
const fs=require('fs'),assert=require('assert');
const html=fs.readFileSync(fs.existsSync('index.html')?'index.html':'svenska-hub-cream-3d.html','utf8').replace(/data:image\/[^;]+;base64,[A-Za-z0-9+/=]+/g,'data:image/png;base64,iVBORw0KGgo=');
const errors=[];
function load(store={}){return new JSDOM(html,{runScripts:'dangerously',url:'https://svenska-hub.test/',beforeParse(w){w.scrollTo=()=>{};w.confirm=()=>true;w.alert=m=>{throw Error(m)};w.addEventListener('error',e=>errors.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k])}})}
(async()=>{
let dom=load(),w=dom.window,d=w.document;
const $=s=>d.querySelector(s),click=s=>{const e=typeof s==='string'?$(s):s;assert(e,'Missing '+s);e.click()};
const words=()=>JSON.parse(w.localStorage.getItem('svenska_vocab_v1')||'[]');
const fill=(f,v)=>{const e=$('[data-f="'+f+'"]');assert(e,'no field '+f);e.value=v};
const tab=k=>click(`[data-vc="tab"][data-v="${k}"]`);
const today=()=>w.vcToday(),inDays=n=>w.vcAddDays(n);

// 导航与路由
click('[data-cat="vocab"]');assert.equal(w.location.hash,'#category/vocab');assert(d.body.dataset.category==='vocab');assert($('.navbtn[data-cat="vocab"].active'));
assert($('.empty.vc-empty'),'empty state');assert.equal(w.getComputedStyle($('#add')).display,'none');
// SM-2 纯函数
const base={ef:2.5,interval:0,reps:0};
let n=w.vcNext(base,2);assert.equal(n.interval,1);assert.equal(n.reps,1);
n=w.vcNext({ef:2.5,interval:1,reps:1},2);assert.equal(n.interval,6);
n=w.vcNext({ef:2.5,interval:6,reps:2},2);assert.equal(n.interval,15);
n=w.vcNext({ef:2.5,interval:6,reps:2},0);assert.equal(n.reps,0);assert.equal(n.due,today());assert(Math.abs(n.ef-2.3)<1e-9);
n=w.vcNext({ef:1.3,interval:6,reps:2},1);assert.equal(n.ef,1.3);assert(n.interval>6);
assert(w.vcNext({ef:2.5,interval:6,reps:2},3).interval>w.vcNext({ef:2.5,interval:6,reps:2},2).interval);
// 添加(瑞典语)
tab('add');fill('word','hej då');fill('meaning','再见');fill('example','Hej då, vi ses imorgon!');click('[data-vc="save"]');
assert.equal(words().length,1);assert.equal(words()[0].lang,'sv');assert.equal(words()[0].due,today());
// 空单词被拒绝
click('[data-vc="save"]');assert.equal(words().length,1);
// 添加英文并关联
click('[data-vc="formlang"][data-v="en"]');fill('word','goodbye');fill('meaning','再见');
const opt=[...d.querySelectorAll('[data-f="link"] option')].map(o=>o.textContent);assert(opt.some(t=>t.includes('hej då')),'link options show other language');
$('[data-f="link"]').value=words()[0].id;click('[data-vc="save"]');
let ws=words();assert.equal(ws.length,2);const sv=ws.find(x=>x.lang==='sv'),en=ws.find(x=>x.lang==='en');assert.equal(sv.linkId,en.id);assert.equal(en.linkId,sv.id,'bidirectional link');
// 复习
tab('review');assert.equal(d.querySelector('.vc-lang.active').dataset.v,'en');click('[data-vc="lang"][data-v="sv"]');
assert($('.vc-word').textContent==='hej då');assert(!$('.vc-answer'));assert(!$('.vc-grades'));
click('[data-vc="flip"]');assert($('.vc-meaning').textContent==='再见');assert(d.body.textContent.includes('goodbye'),'linked word shown');assert.equal(d.querySelectorAll('.vc-grade').length,4);
click('.vc-g2');ws=words();assert.equal(ws.find(x=>x.id===sv.id).reps,1);assert.equal(ws.find(x=>x.id===sv.id).due,inDays(1));assert(ws.find(x=>x.id===sv.id).lastReview===today());
assert($('.vc-empty'),'queue empty after grading');
// 忘记 → 留在队列
click('[data-vc="lang"][data-v="en"]');click('[data-vc="flip"]');click('.vc-g0');ws=words();assert.equal(ws.find(x=>x.id===en.id).reps,0);assert.equal(ws.find(x=>x.id===en.id).due,today());assert($('.vc-word').textContent==='goodbye','forgotten card re-queued');
click('[data-vc="flip"]');click('.vc-g3');assert.equal(words().find(x=>x.id===en.id).interval,3);assert($('.vc-empty'));
// 词库:搜索 / 编辑 / 删除
tab('list');assert.equal(d.querySelectorAll('.vc-row').length,2);const s=$('#vcSearch');s.value='hej';s.dispatchEvent(new w.Event('input',{bubbles:true}));assert.equal(d.querySelectorAll('.vc-row').length,1);s.value='';s.dispatchEvent(new w.Event('input',{bubbles:true}));
click(`[data-vc="edit"][data-id="${en.id}"]`);fill('meaning','再见;告别');$('[data-f="link"]').value='';click('[data-vc="save"]');
ws=words();assert.equal(ws.find(x=>x.id===en.id).meaning,'再见;告别');assert.equal(ws.find(x=>x.id===en.id).linkId,'');assert.equal(ws.find(x=>x.id===sv.id).linkId,'','unlink clears both sides');
click(`[data-vc="del"][data-id="${en.id}"]`);assert.equal(words().length,1);assert.equal(d.querySelectorAll('.vc-row').length,1);
tab('stats');assert.equal($('.vc-stats .stat b').textContent,'1');assert.equal(d.querySelectorAll('.vc-bar').length,7);
// XSS 转义
tab('add');fill('word','<img src=x onerror=alert(1)>');fill('meaning','<b>x</b>');click('[data-vc="save"]');tab('list');assert(!$('.vc-list img'));assert(d.querySelector('.vc-list').textContent.includes('<img'));
// 刷新后保留
const saved=w.localStorage.getItem('svenska_vocab_v1');dom.window.close();
dom=load({svenska_vocab_v1:saved});w=dom.window;d=w.document;
assert.equal(words().length,2,'persist after reload');
// 路由直达
dom.window.close();dom=new JSDOM(html,{runScripts:'dangerously',url:'https://svenska-hub.test/#category/vocab',beforeParse(x){x.scrollTo=()=>{};x.confirm=()=>true;x.alert=m=>{throw Error(m)};x.addEventListener('error',e=>errors.push(e.message));x.localStorage.setItem('svenska_vocab_v1',saved)}});w=dom.window;d=w.document;
assert(d.querySelector('.vc'),'deep link opens vocab page');assert(d.querySelector('.navbtn[data-cat="vocab"].active'));
// CSV 导入导出
tab('add');assert($('#vcFile')&&$('#vcPaste'));
const before=words().length;
$('#vcPaste').value='语言;单词;释义;例句;关联单词\nsv;älska;爱;"Jag älskar dig, ""verkligen"""\n英语;love;爱;;älska\nsv;hej då;重复词;;\n';click('[data-vc="csvpaste"]');
ws=words();assert.equal(ws.length,before+2,'semicolon + header + dedupe');const al=ws.find(x=>x.word==='älska'),lv=ws.find(x=>x.word==='love');assert.equal(al.example,'Jag älskar dig, "verkligen"');assert.equal(lv.lang,'en');assert.equal(al.linkId,lv.id);assert.equal(lv.linkId,al.id);
tab('add');$('#vcPaste').value='tack\t谢谢\tTack så mycket\nvatten\t水\n';click('[data-vc="csvpaste"]');assert(words().some(x=>x.word==='tack'&&x.lang==='sv'&&x.example==='Tack så mycket'),'tab-separated, no header, default lang');
tab('add');$('#vcPaste').value='﻿word,meaning\r\nfika,"咖啡\n休息"\r\n';click('[data-vc="csvpaste"]');assert.equal(words().find(x=>x.word==='fika').meaning,'咖啡\n休息','BOM + quoted newline');
tab('add');$('#vcPaste').value='随便,一些,文字';const cnt=words().length;click('[data-vc="csvpaste"]');assert.equal(words().length,cnt+1,'headerless 2-col still imports as word/meaning');
// 文件选择
tab('add');const fe=$('#vcFile');Object.defineProperty(fe,'files',{value:[{size:50,text:async()=>'语言,单词,释义\n英语,fox,狐狸\n'}],configurable:true});fe.dispatchEvent(new w.Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,20));assert(words().some(x=>x.word==='fox'&&x.lang==='en'),'file import');
// 导出 CSV 往返
const csv=w.vcExportCsv();assert(csv.charCodeAt(0)===0xFEFF);assert(csv.includes('älska')&&csv.includes('"Jag älskar dig, ""verkligen"""'));
const back=w.vcParse(csv,'sv');assert.equal(back.length,words().length);assert.equal(back.find(x=>x.word==='älska').link,'love');
let dl;w.HTMLAnchorElement.prototype.click=function(){dl=this.download};w.URL.createObjectURL=()=>'blob:y';tab('add');click('[data-vc="csvtemplate"]');assert(dl.includes('模板'));click('[data-vc="csvexport"]');assert(dl.endsWith('.csv'));
const csvWords=words().length;
dom.window.close();
// (reload for backup tests)
dom=new JSDOM(html,{runScripts:'dangerously',url:'https://svenska-hub.test/#category/vocab',beforeParse(x){x.scrollTo=()=>{};x.confirm=()=>true;x.alert=m=>{throw Error(m)};x.addEventListener('error',e=>errors.push(e.message));x.localStorage.setItem('svenska_vocab_v1',JSON.stringify([{id:'p1',lang:'sv',word:'a',meaning:'b'},{id:'p2',lang:'en',word:'c',meaning:'d'}]))}});w=dom.window;d=w.document;
// 备份:导出带 vocab,导入恢复 / 旧格式不动单词
w.HTMLAnchorElement.prototype.click=function(){};let exported;w.URL.createObjectURL=b=>{exported=b;return 'blob:x'};click('#export');
const text=await new Promise(r=>{const fr=new w.FileReader();fr.onload=()=>r(fr.result);fr.readAsText(exported)});const bk=JSON.parse(text);assert(Array.isArray(bk.vocab));assert.equal(bk.vocab.length,2);assert(bk.resources.length>50);
const imp=obj=>{const el=d.getElementById('importFile');Object.defineProperty(el,'files',{value:[{text:async()=>JSON.stringify(obj)}],configurable:true});return el.onchange({target:el})};
await imp({resources:bk.resources});assert.equal(words().length,2,'old-format backup leaves vocab untouched');
await imp({resources:bk.resources,vocab:[{id:'a1',lang:'sv',word:'tack',meaning:'谢谢'},{id:'a2',lang:'en',word:'thanks',meaning:'谢谢',linkId:'a1'},{id:'a3',lang:'sv',word:'x',linkId:'ghost'},{word:''},null]});
ws=words();assert.equal(ws.length,3);assert.equal(ws.find(x=>x.id==='a3').linkId,'','dangling link dropped');assert.equal(ws.find(x=>x.id==='a1').due,today());
await imp({resources:bk.resources,vocab:[]});assert.equal(words().length,0,'backup with empty vocab clears it');
assert.deepEqual(errors,[]);assert.equal(d.querySelectorAll('style').length,1);assert.equal(d.querySelectorAll('script').length,1);
dom.window.close();
console.log('PASS: vocab nav/route, SM-2 intervals, add/link/edit/unlink/delete, review grading & requeue, search, stats, XSS escaping, persistence, backup export/import compat; no script errors.');
})().catch(e=>{console.error(e);process.exit(1)});
