const assert=require('assert'),fs=require('fs');const {load,ctl,grab,shiftDays,errors}=require('./test-helpers.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const copyStore=w=>{const o={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);o[k]=w.localStorage.getItem(k)}return o};
(async()=>{
// ---------- 导航 ----------
let dom=load(),c=ctl(dom),{w}=c;
assert.equal(c.$$('.card').length,95,'original home still default');assert.equal(c.$('#toast').textContent,'','no error toast on a fresh load');assert.equal(w.eval("msStore('meta')"),true);
const navIds=c.$$('#nav [data-cat]').map(b=>b.dataset.cat);assert.deepEqual(navIds.slice(0,12),['ms-dash','ms-vocab','ms-sent','ms-art','ms-daily','ms-review','ms-mistakes','ms-stats','ms-data','home','ms-settings','courses'],'11 required entries, then original categories');
assert(navIds.includes('saved')&&navIds.includes('books'),'original categories kept under 原版学习资源');
for(const id of ['ms-dash','ms-vocab','ms-sent','ms-art','ms-daily','ms-review','ms-mistakes','ms-stats','ms-data','ms-settings']){c.click(`#nav [data-cat="${id}"]`);assert.equal(w.location.hash,'#category/'+id);assert(c.$('.ms .page-title,.ms h1'),id+' renders');assert(c.$(`#nav [data-cat="${id}"].active`));assert(!c.$('#nav [data-cat="books"]'),'original groups hidden inside Min Svenska')}
c.click('#nav [data-cat="home"]');assert.equal(c.$$('.card').length,95);assert(c.$('#nav [data-cat="books"]'));
// 原版功能仍可用:收藏、笔记入口
c.click('[data-save="book-1"]');c.click('[data-cat="saved"]');assert.equal(c.$$('.card').length,1);
// 启动页设置
c.click('#nav [data-cat="ms-settings"]');c.fill('[data-set="start"]','ms');let d2=load({store:copyStore(w)});assert(ctl(d2).$('.ms'),'start page setting opens dashboard');d2.window.close();
// ---------- 词库界面 CRUD / 搜索 / 排序 / 筛选 / 批量 ----------
dom.window.close();dom=load({hash:'#category/ms-vocab'});c=ctl(dom);w=c.w;
assert(c.$('.ms-empty'));c.click('[data-ms="new"]');c.click('[data-ms="save"]');assert(c.$('.ms-err').textContent.length>0,'required-field validation');
const fillForm=o=>{for(const k in o)c.fill(`.ms-form [data-f="${k}"]`,o[k])};
fillForm({swedish:'bok',chinese:'书',english:'book',part_of_speech:'noun',gender:'en',inflections:'boken, böcker',example:'Jag läser en bok.',example_chinese:'我在读书。',example_english:'I read a book.',level:'A1',topic:'school',source:'lektion 1',notes:'n'});c.click('[data-ms="save"]');
let it=c.ms().vocab[0];for(const f of ['id','swedish','chinese','english','part_of_speech','gender','inflections','example','example_chinese','example_english','level','topic','source','notes','created_at','updated_at'])assert(it[f],'field '+f);
['hund|狗|dog|noun|ett|A1|animals','springa|跑|run|verb||A2|sport','vacker|美丽|beautiful|adjective||B1|adjectives'].forEach(s=>{const [sv,zh,en,pos,g,l,t]=s.split('|');c.click('[data-ms="new"]');fillForm({swedish:sv,chinese:zh,english:en,part_of_speech:pos,gender:g,level:l,topic:t});c.click('[data-ms="save"]')});
assert.equal(c.ms().vocab.length,4);assert.equal(c.$$('.ms-row').length,4);
c.fill('#msSearch','dog');assert.equal(c.$$('.ms-row').length,1,'search english field');c.fill('#msSearch','böcker');assert.equal(c.$$('.ms-row').length,1,'search inflections');c.fill('#msSearch','lektion');assert.equal(c.$$('.ms-row').length,1,'search source');c.fill('#msSearch','');
c.fill('[data-flt="level"]','A1');assert.equal(c.$$('.ms-row').length,2);c.fill('[data-flt="topic"]','school');assert.equal(c.$$('.ms-row').length,1);c.fill('[data-flt="topic"]','');c.fill('[data-flt="level"]','');c.fill('[data-flt="pos"]','verb');assert.equal(c.$$('.ms-row').length,1);c.fill('[data-flt="pos"]','');c.fill('[data-flt="status"]','new');assert.equal(c.$$('.ms-row').length,4);c.fill('[data-flt="status"]','mastered');assert.equal(c.$$('.ms-row').length,0);c.fill('[data-flt="status"]','');
c.fill('[data-flt="sort"]','az');assert.equal(c.$$('.ms-sv')[0].textContent,'bok');assert.equal(c.$$('.ms-sv')[3].textContent,'vacker');c.fill('[data-flt="sort"]','level');assert.equal(c.$$('.ms-sv')[3].textContent,'vacker');c.fill('[data-flt="sort"]','created_asc');assert.equal(c.$$('.ms-sv')[0].textContent,'bok');
// 编辑 / 复习进度保留
const bokId=c.ms().vocab.find(x=>x.swedish==='bok').id;w.msGrade('vocab',bokId,2,{});c.click(`[data-ms="edit"][data-id="${bokId}"]`);fillForm({chinese:'书本',swedish:'bok'});c.click('[data-ms="save"]');assert.equal(c.ms().vocab.find(x=>x.id===bokId).chinese,'书本');assert(c.ms().vocab.find(x=>x.id===bokId).updated_at>=c.ms().vocab.find(x=>x.id===bokId).created_at);assert.equal(c.ms().rev['vocab:'+bokId].review_count,1);
// 批量
c.click('[data-ms="sel-all"]');assert(c.$('.ms-bulk').textContent.includes('4'));c.fill('#msBulkLevel','B2');c.click('[data-ms="bulk-level"]');assert(c.ms().vocab.every(x=>x.level==='B2'));
c.fill('#msBulkTopic','mix');c.click('[data-ms="bulk-topic"]');assert(c.ms().vocab.every(x=>x.topic==='mix'));
c.click('[data-ms="clear-sel"]');c.$$('[data-ms="sel"]')[0].click();c.$$('[data-ms="sel"]')[1].click();c.click('[data-ms="bulk-del"]');assert.equal(c.ms().vocab.length,2);assert.equal(c.$$('.ms-row').length,2);
c.click(`[data-ms="del"][data-id="${c.ms().vocab[0].id}"]`);assert.equal(c.ms().vocab.length,1);assert.deepEqual(Object.keys(c.ms().rev).filter(k=>!c.ms().vocab.some(v=>k==='vocab:'+v.id)),[],'review records of deleted items removed');
// ---------- 瑞典语发音 ----------
let spoken=[];w.SpeechSynthesisUtterance=function(t){this.text=t};w.speechSynthesis={getVoices:()=>[{lang:'en-US',name:'E'}],speak:u=>spoken.push(u),cancel(){}};
c.click('[data-ms="speak"]');assert(c.$('#toast').textContent.includes('瑞典语'),'clear message when no Swedish voice');assert.equal(spoken.length,0,'never speaks with a non-Swedish voice');
w.speechSynthesis.getVoices=()=>[{lang:'en-US',name:'E'},{lang:'sv-SE',name:'Alva'}];c.click('[data-ms="speak"]');assert.equal(spoken.length,1);assert.equal(spoken[0].lang,'sv-SE');assert.equal(spoken[0].voice.name,'Alva');
w.speechSynthesis.getVoices=()=>[{lang:'sv_SE',name:'Fallback'},{lang:'en-US',name:'E'}];spoken.length=0;c.click('[data-ms="speak"]');assert.equal(spoken.length,1,'any sv-* voice accepted when sv-SE missing');
delete w.speechSynthesis;
// ---------- 句子库:收藏 ----------
w.go('ms-sent');c.click('[data-ms="new"]');c.fill('.ms-form [data-f="swedish"]','Jag talar svenska.');c.fill('.ms-form [data-f="chinese"]','我说瑞典语。');c.fill('.ms-form [data-f="grammar"]','tala');c.fill('.ms-form [data-f="level"]','A1');c.click('[data-ms="save"]');c.click('[data-ms="new"]');c.fill('.ms-form [data-f="swedish"]','Hur mår du?');c.fill('.ms-form [data-f="english"]','How are you?');c.click('[data-ms="save"]');
assert.equal(c.ms().sent.length,2);c.click('[data-ms="fav"]');assert(c.ms().sent.some(s=>s.favorite));c.click('[data-flt="fav"]');assert.equal(c.$$('.ms-row').length,1);
// ---------- 文章库 + 阅读器 + 选词入库 ----------
w.go('ms-art');c.click('[data-ms="new"]');c.fill('.ms-form [data-f="title"]','Fika');c.fill('.ms-form [data-f="swedish"]','Fika är en tradition. Man dricker kaffe.\n\nMånga tar fika varje dag.\n\nDet är trevligt.');c.fill('.ms-form [data-f="chinese"]','Fika 是一种传统。人们喝咖啡。\n\n许多人每天 fika。\n\n很愉快。');c.fill('.ms-form [data-f="english"]','Fika is a tradition. People drink coffee.\n\nMany have fika daily.\n\nIt is nice.');c.fill('.ms-form [data-f="level"]','A2');c.fill('.ms-form [data-f="topic"]','culture');c.fill('.ms-form [data-f="source_url"]','javascript:alert(1)');c.click('[data-ms="save"]');
assert.equal(c.ms().art.length,1);assert(!c.$('.ms-link'),'unsafe source_url is not rendered as a link');
c.click('[data-ms="read"]');assert.equal(c.$$('.rd-p').length,3);c.click('[data-ms="rd-view"][data-k="sv"]');assert(!c.$('.rd-tr'));c.click('[data-ms="rd-view"][data-k="sv-zh"]');assert.equal(c.$$('.rd-tr').length,3);c.click('[data-ms="rd-view"][data-k="sv-en"]');assert(c.$('.rd-en'));c.click('[data-ms="rd-view"][data-k="all"]');assert.equal(c.$$('.rd-tr').length,6);
const aid=c.ms().art[0].id;c.click('[data-ms="rd-mark"][data-p="2"]');assert.equal(c.ms().reading[aid].progress,2);assert.equal(c.ls('minsv_reading')[aid].progress,2,'progress persisted');assert(c.$('.rd-p.done'));
// 选中 → 加入词库(带例句/来源/等级/主题),用户自己补翻译
w.msOpenDlg('vocab','tradition',0);assert(c.$('.ms-dlg'));assert.equal(c.$('.ms-dlg [data-df="example"]').value,'Fika är en tradition.');c.fill('.ms-dlg [data-df="chinese"]','传统');c.click('[data-ms="rd-dlg-save"]');
let nw=c.ms().vocab.find(x=>x.swedish==='tradition');assert(nw);assert.equal(nw.chinese,'传统');assert.equal(nw.source,'Fika');assert.equal(nw.level,'A2');assert.equal(nw.topic,'culture');assert.equal(nw.example,'Fika är en tradition.');
w.msOpenDlg('vocab','Tradition',0);c.click('[data-ms="rd-dlg-save"]');assert(c.$('.ms-dlg .ms-err').textContent.includes('已经在库里'),'duplicate word not added twice');assert.equal(c.ms().vocab.filter(x=>x.swedish.toLowerCase()==='tradition').length,1);c.click('[data-ms="rd-dlg-cancel"]');
w.msOpenDlg('sent','Man dricker kaffe',0);assert.equal(c.$('.ms-dlg [data-df="swedish"]').value,'Man dricker kaffe.','sentence expanded around selection');c.fill('.ms-dlg [data-df="chinese"]','人们喝咖啡。');c.click('[data-ms="rd-dlg-save"]');assert(c.ms().sent.some(s=>s.swedish==='Man dricker kaffe.'&&s.chinese==='人们喝咖啡。'));
w.msOpenDlg('vocab','kaffe',0);c.fill('.ms-dlg [data-df="chinese"]','');c.click('[data-ms="rd-dlg-save"]');assert(c.$('.ms-dlg .ms-err').textContent.length>0,'translation (zh or en) required');c.click('[data-ms="rd-dlg-cancel"]');
// 阅读时间(来自真实会话)与完成/复读
w.msReadSession(aid,125,0,2);assert.equal(c.ms().reading[aid].minutes,2.1);assert.equal(c.ms().reading[aid].sessions.length,1);
c.click('[data-ms="rd-finish"][data-g="2"]');const rd=c.ms().reading[aid];assert(rd.completed);assert.equal(rd.read_count,1);assert.equal(rd.progress,3);assert.equal(rd.review.next_review,w.msAddDays(1));assert.equal(rd.review.history.length,1);assert.equal(c.ms().vocab.filter(x=>x.source==='Fika').length,1,'article reading record is separate from word reviews');
assert.equal(Object.keys(c.ms().rev).filter(k=>k.startsWith('art')).length,0);
// 阅读计时:离开阅读页即停止计时
c.click('[data-ms="rd-back"]');assert.equal(c.msv().art.read,null);
// ---------- 持久化:刷新 / 重开浏览器 ----------
const snap=copyStore(w);dom.window.close();dom=load({store:snap,hash:'#category/ms-vocab'});c=ctl(dom);w=c.w;
assert.equal(c.ms().vocab.length,c.ms().vocab.length);assert.equal(c.ms().sent.length,3);assert.equal(c.ms().art.length,1);assert(c.ms().reading[aid].completed);assert(c.ms().vocab.some(x=>x.swedish==='tradition'));assert.equal(c.ms().meta.schema,2);assert.equal(c.$$('.ms-row').length,c.ms().vocab.length);
assert.equal(JSON.parse(w.localStorage.getItem('svenska_hub_resources_v1')).length,95+0,'original resources untouched');
// ---------- 旧数据迁移(旧"单词卡" → 词库),保留旧 key,不重复 ----------
const legacy=[{id:'a',lang:'sv',word:'tack',meaning:'谢谢',example:'Tack!',linkId:'b',ef:2.2,interval:6,reps:2,due:'2026-12-01',lastReview:'2026-11-20'},{id:'b',lang:'en',word:'thanks',meaning:'谢谢',linkId:'a'},{id:'c',lang:'sv',word:'ny',meaning:'新',linkId:''},{id:'d',lang:'en',word:'lonely-english',meaning:'只有英文',linkId:''}];
const dm=load({store:{svenska_vocab_v1:JSON.stringify(legacy)}}),cm=ctl(dm);let mv=cm.ms();assert.equal(mv.vocab.length,2);const tk=mv.vocab.find(x=>x.swedish==='tack');assert.equal(tk.english,'thanks','linked English folded into english field');assert.equal(tk.example,'Tack!');
assert.equal(mv.rev['vocab:'+tk.id].interval,6);assert.equal(mv.rev['vocab:'+tk.id].next_review,'2026-12-01');assert.equal(mv.rev['vocab:'+tk.id].ef,2.2);assert(!mv.rev['vocab:'+mv.vocab.find(x=>x.swedish==='ny').id],'unreviewed legacy card stays new');
assert.equal(mv.meta.schema,2);assert.deepEqual(mv.meta.legacy_vocab,{moved:2,english_only_kept:1});assert.equal(JSON.parse(dm.window.localStorage.getItem('svenska_vocab_v1')).length,4,'legacy key kept untouched');
const dm2=load({store:copyStore(dm.window)});assert.equal(ctl(dm2).ms().vocab.length,2,'migration is idempotent');dm.window.close();dm2.window.close();
// 全新空数据也有 schema
const fresh=load(),fc=ctl(fresh);assert.equal(fc.ms().meta.schema,2);assert.equal(fc.ls('minsv_meta').schema,2);
// 损坏的本地数据不会让页面崩溃
const broken=load({store:{minsv_vocab:'{not json',minsv_rev:'[]',minsv_settings:'"x"',minsv_daily:'7'}});assert.equal(ctl(broken).ms().vocab.length,0);broken.window.close();
// ---------- 完整 JSON 备份 / 恢复 ----------
w.msGrade('vocab',c.ms().vocab[0].id,2,{mode:'sv-zh',ms:2000});w.msGrade('sent',c.ms().sent[0].id,0,{});w.eval("MS.settings.minutes=33;MS.settings.topics=['culture']");w.msStore('settings');w.msDailyPlan();w.go('home');c.click('[data-save="book-1"]');const bx=grab(w);c.click('#export');const backup=JSON.parse(await bx.text());assert.equal(backup.format,'svenska-hub-v1');assert.equal(backup.resources.length,95);const ms=backup.min_svenska;
for(const k of ['vocab','sent','art','rev','reading','settings','daily','meta'])assert(k in ms,'backup has '+k);assert(Object.keys(ms.rev).length>=1);assert(ms.reading[aid]);assert.equal(ms.settings.minutes,33);assert(Object.keys(ms.daily).length>=1);assert(ms.vocab.length>=2);
const target=load(),tc=ctl(target),tw=tc.w;let confirmMsg='';tw.confirm=m=>{confirmMsg=m;return true};const imp=async obj=>{const el=tw.document.getElementById('importFile');Object.defineProperty(el,'files',{value:[{text:async()=>JSON.stringify(obj)}],configurable:true});await el.onchange({target:el})};
await imp(backup);assert(confirmMsg.includes('备份'),'restore warns to back up first');const rm=tc.ms();assert.equal(JSON.stringify(rm.vocab),JSON.stringify(c.ms().vocab));assert.equal(JSON.stringify(rm.sent),JSON.stringify(c.ms().sent));assert.equal(JSON.stringify(rm.art),JSON.stringify(c.ms().art));assert.equal(JSON.stringify(rm.rev),JSON.stringify(c.ms().rev));assert.equal(JSON.stringify(rm.reading),JSON.stringify(c.ms().reading));assert.equal(rm.settings.minutes,33);
assert.equal(tc.ls('minsv_vocab').length,rm.vocab.length,'restored data persisted');assert(JSON.parse(tw.localStorage.getItem('svenska_hub_resources_v1')).some(r=>r.saved),'favourite restored');
// 旧版备份(只有资源)恢复后不清空词库
await imp({format:'svenska-hub-v1',resources:backup.resources});assert.equal(tc.ms().vocab.length,rm.vocab.length,'old-style backup leaves Min Svenska data alone');
// 损坏/恶意备份:未知条目被清洗,孤儿复习记录被丢弃
await imp({format:'svenska-hub-v1',resources:backup.resources,min_svenska:{vocab:[{swedish:'<b>x</b>',chinese:'y',id:'../x'},{nonsense:1},null],rev:{'vocab:ghost':{review_history:[]}},reading:{ghost:{}},settings:{lang:'xx',minutes:'9'}}});
assert.equal(tc.ms().vocab.length,2);assert(!tc.ms().vocab[0].id.includes('/'),'id sanitised');assert.deepEqual(Object.keys(tc.ms().rev),[]);assert.equal(tc.ms().settings.lang,'zh');
// 上一个版本"单词卡"的备份 → 迁入词库
await imp({format:'svenska-hub-v1',resources:backup.resources,vocab:legacy});assert(tc.ms().vocab.some(x=>x.swedish==='tack'));
// ---------- 界面语言:中 / 瑞 / 英 ----------
const li=load({hash:'#category/ms-settings'}),lc=ctl(li);lc.fill('[data-set="lang"]','sv');assert.equal(lc.$('#nav [data-cat="ms-vocab"] .nav-label').textContent,'Min ordbok');assert(lc.$('.ms .page-title').textContent==='Inställningar');lc.fill('[data-set="lang"]','en');assert.equal(lc.$('#nav [data-cat="ms-vocab"] .nav-label').textContent,'Vocabulary');assert.equal(lc.$('#nav [data-cat="home"] .nav-label').textContent,'Original resources');
const relang=load({store:copyStore(li.window)});assert.equal(ctl(relang).$('#nav [data-cat="ms-stats"] .nav-label').textContent,'Statistics','language persisted');relang.window.close();li.window.close();
const src=['ms-core','ms-ui','ms-review','ms-pages'].map(f=>fs.readFileSync('assets/'+f+'.js','utf8')).join('\n');const used=[...new Set([...src.matchAll(/msT\('([a-z_]+\.[A-Za-z0-9_\-]+)'/g)].map(m=>m[1]))].filter(k=>!/[._]$/.test(k));const dict=fresh.window.eval('MS_I18N');
const dyn=[...Object.keys(dict)];const dynUsed=['nav.','f.','st.','as.','gr.','md.','rv.res_','tk.','dt.s_','dt.m_','ui.empty_','stt.'];
used.forEach(k=>assert(dict[k],'missing i18n key '+k));Object.entries(dict).forEach(([k,v])=>{assert.equal(v.length,3,k+' has 3 languages');v.forEach((s,i)=>assert(s&&s.length,k+' lang '+i+' empty'));const ph=s=>(s.match(/\{\d\}/g)||[]).sort().join();assert.equal(ph(v[0]),ph(v[1]),'placeholders '+k);assert.equal(ph(v[0]),ph(v[2]),'placeholders '+k)});
// ---------- 设置:目标保存并重新生成今日任务;清空需二次确认 ----------
const sd=load({hash:'#category/ms-settings'}),sc=ctl(sd),sw=sc.w;sc.fill('[data-set="newWords"]','7');sc.fill('[data-set="minutes"]','45');sc.fill('[data-set="topics"]','travel， food ,work');assert.equal(sc.ms().settings.newWords,7);assert.deepEqual(sc.ms().settings.topics,['travel','food','work']);assert.equal(sc.ls('minsv_settings').minutes,45);sc.fill('[data-set="maxReviews"]','99999');assert.equal(sc.ms().settings.maxReviews,1000,'clamped');
sw.msAdd('vocab',{swedish:'x',chinese:'y'});let confirms=0;sw.confirm=()=>{confirms++;return confirms<2};sc.click('[data-ms="set-clear"]');assert.equal(sc.ms().vocab.length,1,'second confirmation declined → nothing cleared');confirms=-5;sw.confirm=()=>true;sc.click('[data-ms="set-clear"]');assert.equal(sc.ms().vocab.length,0);
assert(sc.$('.ms-bar'));assert(sc.$('.panel').textContent.length>0);
assert.deepEqual(errors,[]);
console.log('PASS ms-app: 11 nav entries + original resources intact, vocab CRUD/search/sort/filter/bulk, review progress kept on edit, Swedish speech (sv-SE only, clear warnings), sentence favourites, article reader (views, progress, selection→vocab/sentence with source/level/topic, duplicates, reading sessions, finish→re-read schedule), persistence after reload, legacy migration (idempotent, legacy key kept), corrupt storage, full JSON backup/restore (+ old/legacy/malicious backups), 3 UI languages + i18n completeness, settings, double-confirm clear');
[dom,target,fresh,sd].forEach(x=>x.window.close())})().catch(e=>{console.error(e);process.exit(1)});
