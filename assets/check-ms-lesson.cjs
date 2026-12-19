const assert=require('assert');const {load,ctl,errors}=require('./test-helpers.cjs');
const c=ctl(load({hash:'#category/ms-dash'})),{w}=c,doc=w.document;
const clickMs=(a,id)=>{const el=doc.querySelector('#content [data-ms="'+a+'"]'+(id?'[data-id="'+id+'"]':''));assert(el,'button '+a);el.click()};
const text=()=>doc.getElementById('content').textContent;
if(/min-english/.test(process.argv[2]||'')){/* handled below */}
const isEn=!!w.eval("MS_P.id==='en'");
for(const [s,z,p,g] of [['titta','看;瞧','verb',''],['se','看见','verb',''],['kolla','查看;看一下','verb',''],['tålamod','耐心','noun','ett']])w.msAdd('vocab',{swedish:s,chinese:z,part_of_speech:p,gender:g});
w.go('ms-vocab');
if(isEn){assert(!doc.querySelector('[data-ms="lesson"]'),'English app has no study pack button');console.log('PASS ms-lesson (en): button hidden');process.exit(0)}
// open with nothing selected -> uses the filtered list
clickMs('lesson');assert(/4 个单词/.test(text()),text().slice(0,200));
for(const s of ['titta','se','kolla','tålamod'])assert(text().includes(s),s);
// remove one word
const rid=doc.querySelector('[data-ms="ls-rm"]').dataset.id;clickMs('ls-rm',rid);assert(/3 个单词/.test(text()));
// prompt content
const ta=doc.getElementById('lsPrompt');assert(ta,'prompt textarea');const pr=ta.value;
assert(/A1\(初学者\)/.test(pr),'default level A1');assert(pr.includes('===文档1:词义解析===')&&pr.includes('===文档2:中瑞混杂===')&&pr.includes('===文档3:全瑞典语===')&&pr.includes('---中文翻译---'));
assert(pr.includes('词源')&&pr.includes('不要编造'),'etymology requested');assert(/titta|se|kolla/.test(pr)&&/Native Speaker/.test(pr)&&/lagom/.test(pr)&&/fika/.test(pr));
// level change persists and changes the prompt
w.eval('1');const sel=doc.getElementById('lsLevel');sel.value='B1';sel.dispatchEvent(new w.Event('change',{bubbles:true}));
assert(doc.getElementById('lsPrompt').value.includes('B1'),'level in prompt');assert.equal(c.ms().settings.lessonLevel,'B1');assert.equal(c.ms().settings.level,'A1','daily level untouched');
sel.value='A1';
doc.getElementById('lsLevel').value='A1';doc.getElementById('lsLevel').dispatchEvent(new w.Event('change',{bubbles:true}));
// copy: stub clipboard
let copied='';Object.defineProperty(w.navigator,'clipboard',{value:{writeText:async t=>{copied=t}},configurable:true});
clickMs('ls-copy');setTimeout(()=>{try{assert(copied.includes('===文档1:词义解析===')&&copied.includes('A1'),'copied prompt');
 // parse a realistic reply (with code fences and fullwidth colon variants)
 const reply=['好的,下面是三份文档:','','===文档1:词义解析===','# 词义解析','## titta','**titta** 是“有意识地朝某处看”。','| 词 | 语感 |','| --- | --- |','| titta | 主动看 |','---','## 近义词辨析','se 是“看见”。','','===文档2:中瑞混杂===','今天我想 titta 一下天气,然后用 kolla 查看手机。','','我需要 tålamod。','','===文档3:全瑞典语===','Jag vill titta på vädret.','','Jag har tålamod.','---中文翻译---','我想看看天气。','','我有耐心。'].join('\n');
 const P=w.msLessonParse(reply);assert.deepEqual(Object.keys(P),['1','2','3']);assert(P[1].body.includes('| titta | 主动看 |')&&P[1].body.includes('---')&&!P[1].tr,'doc1 keeps its hr and table');
 assert(P[2].body.includes('kolla')&&!P[2].tr);assert(P[3].body.startsWith('Jag vill')&&P[3].tr.startsWith('我想看看')&&!P[3].body.includes('中文翻译'));
 // fenced / fullwidth variants
 const P2=w.msLessonParse('```\n＝＝＝文档１：词义解析＝＝＝\nA\n===文档2:x===\nB\n```');assert(P2[1]&&P2[1].body==='A'&&P2[2]&&P2[2].body==='B','variants');
 assert.deepEqual(w.msLessonParse('no markers here'),{});
 // empty paste shows a message and keeps the page
 doc.getElementById('lsPaste').value='nope';doc.getElementById('lsPaste').dispatchEvent(new w.Event('input',{bubbles:true}));clickMs('ls-save');assert(/没有找到文档标记/.test(text()),'no-marker message');assert.equal(c.ms().art.length,0);assert.equal(doc.getElementById('lsPaste').value,'nope','paste kept');
 // real save
 doc.getElementById('lsPaste').value=reply;doc.getElementById('lsPaste').dispatchEvent(new w.Event('input',{bubbles:true}));clickMs('ls-save');
 const art=c.ms().art;assert.equal(art.length,3,'three articles');assert.equal(w.eval('current'),'ms-art');
 const d1=art.find(a=>/词义解析/.test(a.title)),d2=art.find(a=>/中瑞混杂/.test(a.title)),d3=art.find(a=>/全瑞典语/.test(a.title));
 assert(d1&&d2&&d3);assert.equal(d1.topic,'学习包·解析');assert.equal(d2.topic,'学习包');assert(d3.chinese.includes('我有耐心'));assert(d3.notes.includes('titta'));assert.equal(d3.level,'A1');
 // reading the analysis doc renders rich Markdown (table, heading) instead of plain paragraphs
 w.eval('MSV.art.read="'+d1.id+'"');w.msRender();assert(doc.querySelector('#content .rd-doc table'),'table rendered');assert(doc.querySelector('#content .rd-doc .rc-h'),'heading rendered');assert(!doc.querySelector('#content .rd-sv'),'no per-paragraph mode');
 // the mixed article uses the normal paragraph reader
 w.eval('MSV.art.read="'+d2.id+'"');w.msRender();assert.equal(doc.querySelectorAll('#content .rd-sv').length,2,'two paragraphs');
 // limit of 30 words
 w.eval('MSV.art.read=null');for(let i=0;i<40;i++)w.msAdd('vocab',{swedish:'ord'+i,chinese:'词'+i});w.go('ms-vocab');w.eval('MSV.vocab.sel=new Set()');w.msRender();clickMs('lesson');assert(/30 个单词/.test(text())&&/还有 \d+ 个没放进来/.test(text()),'cap 30');
 // selected words take priority
 clickMs('ls-close');const ids=c.ms().vocab.slice(0,2).map(x=>x.id);ids.forEach(i=>w.eval('MSV.vocab.sel.add("'+i+'")'));w.msRender();clickMs('lesson');assert(/2 个单词/.test(text()),'selection used');
 // three languages, no raw keys
 for(const l of ['zh','sv','en']){w.eval('MS.settings.lang="'+l+'"');w.msRender();assert(!/\bls\.[a-z0-9]+/.test(text()),l)}
 assert.deepEqual(errors,[],'no script errors');
 console.log('PASS ms-lesson: button, selection/filter, remove, level (own setting), prompt, copy, parse (hr/table/fences/fullwidth), save as 3 articles, rich analysis reader, 30 cap, 3 languages');process.exit(0)}catch(e){console.error(e);process.exit(1)}},50);
