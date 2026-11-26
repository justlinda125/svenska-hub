const assert=require('assert');const {load,ctl,shiftDays,errors}=require('./test-helpers.cjs');
(async()=>{
const dom=load({hash:'#category/ms-review'}),c=ctl(dom),{w}=c;const ev=s=>w.eval(s);
// ---------- SM-2 ----------
const n=(st,g)=>w.msSrsNext(st,g,'2026-01-10');
assert.equal(n({ef:2.5,interval:0,reps:0},2).interval,1);assert.equal(n({ef:2.5,interval:0,reps:0},3).interval,3);assert.equal(n({ef:2.5,interval:0,reps:0},1).interval,1);
assert.equal(n({ef:2.5,interval:1,reps:1},2).interval,6);assert.equal(n({ef:2.5,interval:6,reps:2},2).interval,15);
assert.equal(n({ef:2.5,interval:6,reps:2},2).next_review,'2026-01-25');
let a=n({ef:2.5,interval:6,reps:2},0);assert.equal(a.reps,0);assert.equal(a.interval,0);assert.equal(a.next_review,'2026-01-10');assert(Math.abs(a.ef-2.3)<1e-9);
assert.equal(n({ef:1.3,interval:6,reps:2},0).ef,1.3);assert.equal(n({ef:1.3,interval:6,reps:2},1).ef,1.3,'ef floor');
assert(n({ef:2.5,interval:6,reps:2},3).interval>n({ef:2.5,interval:6,reps:2},2).interval&&n({ef:2.5,interval:6,reps:2},2).interval>n({ef:2.5,interval:6,reps:2},1).interval);
assert(n({ef:2.5,interval:10,reps:5},1).interval>10,'hard still grows');
// ---------- 复习记录字段 ----------
const add=(t,o)=>{const r=w.msAdd(t,o);assert(r.ok,JSON.stringify(r));return r.item};
const v1=add('vocab',{swedish:'bok',chinese:'书',level:'A1',topic:'school'}),v2=add('vocab',{swedish:'hus',chinese:'房子',level:'A2',topic:'home'}),v3=add('vocab',{swedish:'katt',chinese:'猫',level:'A1',topic:'animals'}),s1=add('sent',{swedish:'Jag heter Anna.',chinese:'我叫安娜。',level:'A1',topic:'greetings'});
assert.equal(ev('MS').rev['vocab:'+v1.id],undefined,'no review record before first review');
let r=w.msGrade('vocab',v1.id,2,{mode:'sv-zh',ms:4200});
for(const k of ['item_id','item_type','last_review','next_review','review_count','lapse_count','review_history','learning_status','ef','interval','reps'])assert(k in r,'field '+k);
assert.equal(r.item_id,v1.id);assert.equal(r.item_type,'vocab');assert.equal(r.review_count,1);assert.equal(r.lapse_count,0);assert.equal(r.learning_status,'learning');assert.equal(r.next_review,w.msAddDays(1));
const h=r.review_history[0];assert.equal(h.grade,2);assert.equal(h.mode,'sv-zh');assert.equal(h.ms,4200);assert.equal(h.new,true);assert.equal(h.date,w.msToday());
assert.deepEqual(c.ls('minsv_rev')['vocab:'+v1.id].review_history.length,1,'persisted');
// 错误内容:lapse、错题、更快回来
w.msGrade('vocab',v2.id,0,{});assert.equal(ev('MS').rev['vocab:'+v2.id].lapse_count,0,'first-ever Again is not a lapse');assert.equal(ev('MS').rev['vocab:'+v2.id].next_review,w.msToday(),'Again → due today');
r=w.msGrade('vocab',v2.id,0,{});assert.equal(r.lapse_count,1);assert(r.ef<2.5);
assert(w.msIsMistake(r));w.msGrade('vocab',v2.id,2,{});assert(w.msIsMistake(ev('MS').rev['vocab:'+v2.id]),'one correct is not enough');w.msGrade('vocab',v2.id,2,{});assert(!w.msIsMistake(ev('MS').rev['vocab:'+v2.id]),'two in a row resolves');
w.msGrade('vocab',v3.id,2,{});w.msGrade('vocab',v3.id,0,{});assert(w.msIsMistake(ev('MS').rev['vocab:'+v3.id]));w.msClearMistake('vocab',v3.id);assert(!w.msIsMistake(ev('MS').rev['vocab:'+v3.id]));w.msGrade('vocab',v3.id,0,{});assert(w.msIsMistake(ev('MS').rev['vocab:'+v3.id]),'new error after clearing counts again');
// ---------- 队列:到期优先,再新内容;筛选 ----------
w.eval("MS.vocab.length=0;MS.sent.length=0;MS.rev={}");
const items=[['a','A1','x'],['b','A1','y'],['c','A2','x'],['d','A2','y'],['e','B1','x'],['f','B1','x']].map(([s,l,t],i)=>add('vocab',{swedish:s,chinese:s+'中',level:l,topic:t,created_at:'2026-01-0'+(i+1)+'T00:00:00Z'}));
const setRev=(id,due,lap)=>{w.msGrade('vocab',id,2,{});const rr=ev('MS').rev['vocab:'+id];rr.next_review=due;rr.lapse_count=lap||0};
setRev(items[0].id,w.msAddDays(-5));setRev(items[1].id,w.msAddDays(-1),3);setRev(items[2].id,w.msAddDays(-5),2);setRev(items[3].id,w.msAddDays(3));
let q=w.msQueue({types:['vocab']});const seq=q.map(e=>e.item.swedish).join('');assert.equal(seq.slice(0,3),'cab','due: oldest first, ties by lapse count');assert(!seq.slice(0,3).includes('d'));assert.deepEqual(seq.slice(3).split('').sort(),['e','f'],'then new items');
assert.equal(w.msQueue({types:['vocab'],includeNew:false}).length,3);assert.equal(w.msQueue({types:['vocab'],max:2}).length,2);assert.equal(w.msQueue({types:['vocab'],newLimit:1}).length,4);
assert.equal(w.msQueue({types:['vocab'],level:'B1'}).length,2);assert.equal(w.msQueue({types:['vocab'],topic:'y'}).map(e=>e.item.swedish).join(''),'b','topic filter');
assert.equal(w.msQueue({types:['vocab'],topics:['x'],includeNew:true,newLimit:1,max:99}).length,4);
// 状态与日期推进
shiftDays(w,1);assert(w.msIsDue({rev:ev('MS').rev['vocab:'+items[3].id]})===false);shiftDays(w,2);assert(w.msIsDue({rev:ev('MS').rev['vocab:'+items[3].id]}),'due after date advances');
w.eval("window.__R=MS.rev['vocab:"+items[0].id+"']");const rr=ev('window.__R');rr.interval=25;assert.equal(w.msStatus(rr),'mastered');rr.interval=10;assert.equal(w.msStatus(rr),'review');rr.interval=2;assert.equal(w.msStatus(rr),'learning');assert.equal(w.msStatus(null),'new');
// ---------- 答案比对 ----------
assert.equal(w.msCompare('Bok','bok').result,'exact');assert.equal(w.msCompare(' jag heter anna ','Jag heter Anna.').result,'exact');
assert.equal(w.msCompare('gora','göra').result,'accent');assert.equal(w.msCompare('hej då','hej da').result,'accent');assert.equal(w.msCompare('kattt','katt').result,'wrong'?'wrong':'x');
assert.equal(w.msCompare('','bok').result,'empty');assert.equal(w.msCompare('hund','katt').result,'wrong');assert.equal(w.msCompare('Jag heter Annn.','Jag heter Anna.').result,'close');
assert.deepEqual(w.msWordDiff('jag heter bo','Jag heter Anna.').map(x=>x.ok),[true,true,false]);
// ---------- 每日任务 ----------
w.eval("MS.vocab.length=0;MS.sent.length=0;MS.art.length=0;MS.rev={};MS.reading={};MS.daily={};MS.settings.newWords=4;MS.settings.newSents=2;MS.settings.minutes=60;MS.settings.readMinutes=10;MS.settings.maxReviews=5;MS.settings.level='A1';MS.settings.topics=['food']");
const nv=[['a','A1','travel'],['b','A1','food'],['c','B2','food'],['d','A1','travel'],['e','A1','travel'],['f','A1','food']].map(([s,l,t],i)=>add('vocab',{swedish:s,chinese:s,level:l,topic:t,created_at:'2026-02-0'+(i+1)+'T00:00:00Z'}));
add('sent',{swedish:'Hej!',chinese:'你好',level:'A1'});add('sent',{swedish:'Tack!',chinese:'谢谢',level:'A1'});add('sent',{swedish:'Ursäkta.',chinese:'打扰一下',level:'A1'});
const art=add('art',{title:'T',swedish:'Ett.\n\nTvå.',level:'A1'});
let d=w.msDailyPlan();assert.equal(d.plan.date,w.msToday());assert.equal(d.plan.targets.review,0);assert.equal(d.plan.targets.newWords,4);assert.equal(d.plan.targets.newSents,2);assert.equal(d.plan.targets.readMinutes,10);assert.equal(d.plan.articleId,art.id);
const names=d.plan.newWordIds.map(id=>ev('MS').vocab.find(x=>x.id===id).swedish);assert.deepEqual(names.slice(0,2),['b','f'],'preferred topics first');assert(!names.includes('c')||names.indexOf('c')>=2,'above-level items later');
assert.deepEqual(d.plan.done,{review:true,newWords:false,newSents:false,reading:false});
// 完成状态来自真实记录
names.forEach(()=>0);d.plan.newWordIds.slice(0,4).forEach(id=>w.msGrade('vocab',id,2,{}));d=w.msDailyPlan();assert.equal(d.counts.newVocab,4);assert(d.plan.done.newWords);assert(!d.plan.done.newSents);
assert.equal(c.ls('minsv_daily')[w.msToday()].done.newWords,true,'completion auto-saved');
w.msReadSession(art.id,600,0,2);d=w.msDailyPlan();assert(d.plan.done.reading);assert.equal(d.counts.readMin,10);
// 按本地日期更新:第二天重新生成,昨天的记录保留
const day1=w.msToday();shiftDays(w,1);d=w.msDailyPlan();assert.notEqual(d.plan.date,day1);assert(c.ls('minsv_daily')[day1],'history kept');assert.equal(d.counts.newVocab,0);assert.equal(d.plan.targets.review,4,'yesterday\'s new words are due today');assert(!d.plan.done.review);
// 积压:到期 ≥ 每日上限 → 不再安排新内容
w.eval("MS.settings.maxReviews=3");w.eval("delete MS.daily[msToday()]");d=w.msDailyPlan();assert.equal(d.plan.targets.review,3);assert.equal(d.plan.targets.newWords,0);assert(d.plan.backlog);
// 时间预算:新内容会被削减,复习不会
w.eval("MS.settings.maxReviews=100;MS.settings.minutes=12;MS.settings.newWords=10;MS.settings.newSents=5;MS.settings.readMinutes=5;delete MS.daily[msToday()]");d=w.msDailyPlan();assert(d.plan.estimate<=12,'estimate '+d.plan.estimate);assert(d.plan.targets.newWords<10);
// ---------- 统计只来自真实记录 ----------
const dom2=load(),c2=ctl(dom2),w2=c2.w;let st=w2.msStats();assert.deepEqual([st.vocab,st.sent,st.art,st.mastered,st.due,st.reviews,st.streak,st.todayMinutes,st.totalMinutes],[0,0,0,0,0,0,0,0,0]);assert.strictEqual(st.accuracy,null);assert(st.weeks.every(x=>x.reviews===0&&x.minutes===0));assert.equal(st.topics.length,0);
w2.go('ms-stats');assert(c2.$('.ms-empty'),'empty-state message instead of fake charts');
const a1=w2.msAdd('vocab',{swedish:'ett',chinese:'一',topic:'num'}).item,a2=w2.msAdd('vocab',{swedish:'två',chinese:'二',topic:'num'}).item,a3=w2.msAdd('sent',{swedish:'Hej.',chinese:'你好',topic:'greet'}).item;
w2.msGrade('vocab',a1.id,2,{ms:3000});w2.msGrade('vocab',a2.id,0,{ms:6000});w2.msGrade('sent',a3.id,3,{ms:3000});w2.eval("MS.rev['vocab:"+a1.id+"'].interval=30;MS.rev['vocab:"+a1.id+"'].learning_status='mastered'");
st=w2.msStats();assert.equal(st.reviews,3);assert.equal(st.accuracy,67);assert.equal(st.mastered,1);assert.equal(st.todayMinutes,0.2);assert.equal(st.streak,1);assert.equal(st.weeks.reduce((s,x)=>s+x.reviews,0),3);assert.equal(st.months.reduce((s,x)=>s+x.reviews,0),3);
const num=st.topics.find(t=>t.topic==='num');assert.deepEqual([num.total,num.mastered,num.learning,num.fresh],[2,1,1,0]);
// 连续天数:昨天+今天;断一天后归零
const prevDay=w2.msAddDays(-1);w2.eval("MS.rev['sent:"+a3.id+"'].review_history[0].date='"+prevDay+"'");assert.equal(w2.msStats().streak,2);
w2.eval("MS.rev['sent:"+a3.id+"'].review_history[0].date='"+w2.msAddDays(-3)+"'");assert.equal(w2.msStats().streak,1);
shiftDays(w2,2);assert.equal(w2.msStats().streak,0,'streak resets after missed day');
// ---------- 复习界面:四档评分、错题重排、输入题判分 ----------
const dom3=load({hash:'#category/ms-review'}),c3=ctl(dom3),w3=c3.w;const add3=(t,o)=>w3.msAdd(t,o).item;
const k1=add3('vocab',{swedish:'äpple',chinese:'苹果',english:'apple'}),k2=add3('vocab',{swedish:'päron',chinese:'梨',english:'pear'}),k3=add3('vocab',{swedish:'banan',chinese:'香蕉',english:'banana'}),k4=add3('vocab',{swedish:'citron',chinese:'柠檬',english:'lemon'}),sA=add3('sent',{swedish:'Jag äter ett äpple.',chinese:'我吃一个苹果。'});
w3.go('ms-review');assert(c3.$('[data-ms="rv-start"]'));
c3.fill('[data-rvc="mode"]','sv-zh');c3.fill('[data-rvc="scope"]','due-new');c3.click('[data-ms="rv-start"]');assert(c3.$('.rv-card'));assert(!c3.$('.vc-grade'),'grades hidden until answer shown');
c3.click('[data-ms="rv-reveal"]');assert.equal(c3.$$('.rv-grades .vc-grade:not([disabled])').length,4);
const first=c3.msv().review.queue[0];c3.click('.vc-g0');assert.equal(c3.msv().review.queue.length,6,'Again requeues the card');assert.equal(c3.msv().review.queue[5].id,first.id);
c3.d.dispatchEvent(new w3.KeyboardEvent('keydown',{key:' ',bubbles:true}));assert(c3.$('.rv-grades'),'space reveals');c3.d.dispatchEvent(new w3.KeyboardEvent('keydown',{key:'3',bubbles:true}));assert.equal(w3.eval('MS.rev["'+'vocab:'+c3.msv().review.queue[1].id+'"].review_count'),1,'key 3 = Good');
// 拼写:错 → 只能选“忘记”;对 → 不能选“忘记”
c3.click('[data-ms="rv-stop"]');c3.fill('[data-rvc="mode"]','spell');c3.click('[data-ms="rv-start"]');const sid=c3.msv().review.queue[0].id,sw=w3.eval('MS.vocab.find(x=>x.id=="'+sid+'").swedish');
c3.fill('#rvIn','fel');c3.click('[data-ms="rv-check"]');assert(c3.$('.rv-res.bad'));let en=c3.$$('.rv-grades .vc-grade:not([disabled])');assert.equal(en.length,1);assert(en[0].classList.contains('vc-g0'));
c3.click('.vc-g0');const sid2=c3.msv().review.queue[c3.msv().review.idx].id,sw2=w3.eval('MS.vocab.find(x=>x.id=="'+sid2+'").swedish');c3.fill('#rvIn',sw2);c3.click('[data-ms="rv-check"]');assert(c3.$('.rv-res.ok'));en=c3.$$('.rv-grades .vc-grade:not([disabled])');assert.deepEqual(en.map(x=>x.dataset.g),['1','2','3']);
c3.click('.vc-g2');
// 听力辨词:选错 → 只能“忘记”
c3.click('[data-ms="rv-stop"]');c3.fill('[data-rvc="mode"]','listen');c3.click('[data-ms="rv-start"]');assert(c3.$$('[data-ms="rv-pick"]').length>=2);
const lid=c3.msv().review.queue[c3.msv().review.idx].id,right=w3.eval('(x=>x.chinese||x.english)(MS.vocab.find(x=>x.id=="'+lid+'"))');const wrong=c3.$$('[data-ms="rv-pick"]').find(b=>b.textContent!==right);wrong.click();assert.equal(c3.$$('.rv-grades .vc-grade:not([disabled])').length,1);
// 句子听写 / 跟读 / 翻译 模式
c3.click('.vc-g0');c3.click('[data-ms="rv-stop"]');c3.fill('[data-rvc="mode"]','dictation');c3.fill('[data-rvc="t-vocab"]','');
const tv=c3.$('[data-rvc="t-vocab"]');tv.checked=false;tv.dispatchEvent(new w3.Event('change',{bubbles:true}));c3.click('[data-ms="rv-start"]');assert.equal(c3.msv().review.queue[0].type,'sent');assert(c3.$('#rvIn'));c3.fill('#rvIn','jag äter ett äpple');c3.click('[data-ms="rv-check"]');assert(c3.$('.rv-res.ok'),'punctuation/case ignored');
c3.click('.vc-g2');assert(c3.$('.rv-card')||c3.$('.stats'),'session continues or finishes');
// 结束汇总
const dom4=load({hash:'#category/ms-review'}),c4=ctl(dom4),w4=c4.w;w4.msAdd('vocab',{swedish:'ja',chinese:'是'});w4.go('ms-review');c4.click('[data-ms="rv-start"]');c4.click('[data-ms="rv-reveal"]');c4.click('.vc-g3');assert(c4.$('.stats'),'summary after last card');assert(c4.$('[data-ms="rv-again"]'));
assert.deepEqual(errors,[]);
console.log('PASS ms-srs: SM-2 intervals/ef floor/lapse, review record fields + persistence, mistakes resolve/clear, due-first queue + filters + requeue, status transitions across dates, answer checking (case/punct/accent/close), daily plan (priority, topic preference, backlog, time budget, auto-saved completion, date rollover), stats from real records only + empty state + streak, review UI (grades, keys, spelling/listening/dictation gating, summary)');
[dom,dom2,dom3,dom4].forEach(x=>x.window.close())})().catch(e=>{console.error(e);process.exit(1)});
