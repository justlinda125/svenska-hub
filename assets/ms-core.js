/* ===== Min Svenska 核心层:存储/迁移、CSV、SM-2、每日任务、统计、发音 =====
   数据保存在 localStorage(分集合保存,带版本号 schema)。与原 Svenska Hub 的资源数据互不影响。 */
const MS_P=(typeof MS_PROFILE_ID!=='undefined'&&MS_PROFILE_ID==='en')?{id:'en',brand:'Min English',pfx:'minen_',col:{swedish:'english',english:'swedish'},gender:false}:{id:'sv',brand:'Min Svenska',pfx:'minsv_',col:{},gender:true};
const msCol=f=>MS_P.col[f]||f;
const MS_SCHEMA=2,MS_LEVELS=['A1','A2','B1','B2','C1','C2'];
const MS_K=Object.fromEntries(['meta','vocab','sent','art','rev','reading','settings','daily','undo'].map(k=>[k,MS_P.pfx+k]));
const MS_XF=['phonetic','etymology','detail','related'];
const MS_FIELDS={
 vocab:['id','swedish','chinese','english','part_of_speech','gender','inflections','example','example_chinese','example_english','level','topic','source','notes',...MS_XF,'created_at','updated_at'],
 sent:['id','swedish','chinese','english','grammar','level','topic','source','notes','created_at','updated_at'],
 art:['id','title','swedish','chinese','english','level','topic','source_url','notes','created_at','updated_at']};
const MS_CSV={vocab:MS_FIELDS.vocab.slice(0,14+MS_XF.length).filter(f=>MS_P.gender||f!=='gender'),sent:MS_FIELDS.sent.slice(0,9),art:MS_FIELDS.art.slice(0,9)};
const MS_FILE={vocab:'vocabulary.csv',sent:'sentences.csv',art:'articles.csv'};
const MS_LONG={art:['swedish','chinese','english']};
const MS_DEFAULTS={...(MS_P.id==='en'?{accent:'en-GB'}:{}),lang:'zh',level:'A1',minutes:20,newWords:10,newSents:5,readMinutes:10,maxReviews:100,topics:[]};
let MS={meta:{},vocab:[],sent:[],art:[],rev:{},reading:{},settings:{...MS_DEFAULTS},daily:{},undo:null};
const MS_I18N={};
function msT(k,...a){const e=MS_I18N[k];let s=e?(e[{zh:0,sv:1,en:2}[MS.settings.lang]||0]||e[0]):k;a.forEach((v,i)=>s=s.split('{'+i+'}').join(v));return s}
/* ---------- 基础工具 ---------- */
const msPad=n=>String(n).padStart(2,'0');
function msDate(d=new Date()){return d.getFullYear()+'-'+msPad(d.getMonth()+1)+'-'+msPad(d.getDate())}
function msToday(){return msDate()}
function msAddDays(n,from){const d=from?new Date(from+'T12:00:00'):new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()+n);return msDate(d)}
function msNow(){return new Date().toISOString()}
function msUid(p){return p+Date.now().toString(36)+Math.random().toString(36).slice(2,8)}
function msStr(v,max){return String(v==null?'':v).replace(/\u0000/g,'').slice(0,max)}
function msLevel(v){const x=String(v||'').trim().toUpperCase();return MS_LEVELS.includes(x)?x:''}
function msGender(v){const x=String(v||'').trim().toLowerCase();return x==='en'||x==='ett'?x:''}
function msSafeUrl(u){u=String(u||'').trim();return /^https?:\/\/[^\s<>"']+$/i.test(u)?u:''}
function msStore(name){try{localStorage.setItem(MS_K[name],JSON.stringify(MS[name]))}catch{try{toast(msT('err.quota'))}catch{}return false}
 try{msAutoSchedule()}catch{}
 try{msySchedule()}catch{}
 return true}
function msSaveAll(){Object.keys(MS_K).forEach(msStore)}
/* ---------- 条目清洗与校验 ---------- */
function msClean(type,x){x=x||{};const o={};const now=msNow();
 MS_FIELDS[type].forEach(f=>{const max=f==='id'?80:f==='detail'?20000:(f==='etymology'||f==='related')?3000:(MS_LONG[type]||[]).includes(f)?300000:f==='notes'?5000:2000;o[f]=msStr(x[f],max).trim()});
 o.level=msLevel(o.level);if(type==='vocab')o.gender=msGender(o.gender);
 if(type==='vocab'&&MS_XF.length&&!o.phonetic)o.phonetic=msExtractIpa(o.detail)||msExtractIpa(o.etymology)||'';
 o.id=o.id.replace(/[^\w\-.:]/g,'')||msUid(type[0]+'-');
 o.created_at=/^\d{4}-\d\d-\d\d/.test(x.created_at)?String(x.created_at):now;o.updated_at=/^\d{4}-\d\d-\d\d/.test(x.updated_at)?String(x.updated_at):o.created_at;
 if(type==='sent'&&x.favorite)o.favorite=true;
 return o}
function msValidateReq(type,r){const e=[];
 if(type==='vocab'||type==='sent'){if(!String(r.swedish||'').trim())e.push(msT('val.swedish'));else if(!String(r.chinese||'').trim()&&!String(r.english||'').trim())e.push(msT('val.meaning'))}
 else{if(!String(r.title||'').trim())e.push(msT('val.title'));if(!String(r.swedish||'').trim())e.push(msT('val.body'))}
 return e}
function msValidateFmt(type,r){const e=[];if(r.level&&!msLevel(r.level))e.push(msT('val.level',r.level));if(type==='vocab'&&r.gender&&!msGender(r.gender))e.push(msT('val.gender',r.gender));return e}
function msValidate(type,r){return msValidateReq(type,r).concat(msValidateFmt(type,r))}
function msNorm(s){return String(s||'').toLowerCase().replace(/\s+/g,' ').trim()}
function msKey(type,r){return type==='vocab'?msNorm(r.swedish):type==='sent'?msNorm(r.swedish).replace(/[.!?…]+$/,''):msNorm(r.title)}
function msIndex(type){const byId=new Map(),byKey=new Map();MS[type].forEach(x=>msIndexAdd(type,{byId,byKey},x));return {byId,byKey}}
function msIndexAdd(type,idx,x){idx.byId.set(x.id,x);const k=msKey(type,x);(idx.byKey.get(k)||idx.byKey.set(k,[]).get(k)).push(x)}
/* 查重:先按 id;再按自然键(单词=瑞典语+词性,任一方词性为空时视为同一词;句子=规整后的瑞典语;文章=标题) */
function msMatch(type,idx,rec,givenId){const byId=givenId&&idx.byId.get(rec.id);if(byId)return byId;const c=idx.byKey.get(msKey(type,rec))||[];if(type!=='vocab')return c[0]||null;const p=msNorm(rec.part_of_speech);return c.find(x=>msNorm(x.part_of_speech)===p)||c.find(x=>!msNorm(x.part_of_speech)||!p)||null}
/* ---------- 条目增删改(不触碰复习记录) ---------- */
function msAdd(type,x){const r=msClean(type,x);const errs=msValidate(type,r);if(errs.length)return {ok:false,errors:errs};const {byId}=msIndex(type);if(byId.has(r.id))r.id=msUid(type[0]+'-');MS[type].push(r);msStore(type);return {ok:true,item:r}}
function msUpdate(type,id,patch){const it=MS[type].find(x=>x.id===id);if(!it)return {ok:false,errors:['not found']};const r=msClean(type,{...it,...patch,id:it.id,created_at:it.created_at,favorite:('favorite' in patch)?patch.favorite:it.favorite});const errs=msValidate(type,r);if(errs.length)return {ok:false,errors:errs};r.updated_at=msNow();Object.assign(it,r);if(!r.favorite)delete it.favorite;msStore(type);return {ok:true,item:it}}
function msRemove(type,ids){const s=new Set(ids);MS[type]=MS[type].filter(x=>!s.has(x.id));ids.forEach(id=>{delete MS.rev[type+':'+id];if(type==='art')delete MS.reading[id]});msStore(type);msStore('rev');if(type==='art')msStore('reading')}
/* ---------- CSV 引擎 ---------- */
function msCsvDelim(text){let q=false,cnt={',':0,';':0,'\t':0};for(let i=0;i<text.length;i++){const c=text[i];if(c==='"')q=!q;else if(!q){if(c==='\n'||c==='\r')break;if(c in cnt)cnt[c]++}}return cnt['\t']>0&&cnt['\t']>=cnt[',']&&cnt['\t']>=cnt[';']?'\t':cnt[';']>cnt[',']?';':','}
function msCsvParse(text,delim){text=String(text||'').replace(/^﻿/,'');delim=delim||msCsvDelim(text);const rows=[];let row=[],cur='',q=false,wasQ=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(q){if(c==='"'){if(text[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c}
  else if(c==='"'&&cur===''){q=true;wasQ=true}
  else if(c===delim){row.push(cur);cur='';wasQ=false}
  else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cur);rows.push(row);row=[];cur='';wasQ=false}
  else cur+=c}
 if(cur!==''||row.length||wasQ){row.push(cur);rows.push(row)}
 return rows.filter(r=>r.some(x=>String(x).trim()!==''))}
const MS_FORMULA=/^[=+\-@\t\r]/;
function msCell(v){v=String(v==null?'':v);if(MS_FORMULA.test(v))v="'"+v;return /[",\r\n]/.test(v)||/^\s|\s$/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
function msUnguard(v){return /^'[=+\-@\t\r]/.test(v)?v.slice(1):v}
function msCsvText(headers,rows){return '﻿'+[headers,...rows].map((r,i)=>r.map(c=>i===0?String(c):msCell(c)).join(',')).join('\r\n')+'\r\n'}
function msExportCsv(type,items){return msCsvText(MS_CSV[type].map(msCol),items.map(it=>MS_CSV[type].map(f=>it[f]||'')))}
const MS_SAMPLE={
 vocab:[['','hej','你好','hello','interjection','','','Hej, hur mår du?','你好,你好吗?','Hello, how are you?','A1','greetings','模板示例','常用问候','','','',''],['','bok','书','book','noun','en','boken, böcker, böckerna','Jag läser en bok.','我在读一本书。','I am reading a book.','A1','school','模板示例','','','bok(书)与 bok(山毛榉)同形:早期的文字刻在山毛榉木片上。同源:英语 book、德语 Buch。','**核心含义**\n- 书;书籍\n\n**常见搭配**\n- läsa en bok 读书\n- boka 预订(动词,由 bok 派生)\n\n| 单数 | 复数 |\n| --- | --- |\n| en bok | böcker |','bokhylla(书架)、bokstav(字母)、boka(预订)'],['','älska','爱','love','verb','','älskar, älskade, älskat','Jag älskar dig, "verkligen".','我爱你,"真的"。','I love you, "really".','A2','feelings','模板示例','含逗号和引号的示例','','','','']],
 sent:[['','Jag heter Anna.','我叫安娜。','My name is Anna.','heter / 现在时','A1','greetings','模板示例',''],['','Var ligger tågstationen?','火车站在哪里?','Where is the train station?','疑问句语序','A1','travel','模板示例',''],['','Jag skulle vilja ha en kopp kaffe, tack.','我想要一杯咖啡,谢谢。','I would like a cup of coffee, please.','skulle vilja','A2','café','模板示例','含逗号']],
 art:[['','Fika','Fika är en viktig del av svensk kultur.\n\nMånga svenskar tar fika flera gånger om dagen.\n\nDå dricker man kaffe och äter något sött.','Fika 是瑞典文化的重要部分。\n\n许多瑞典人每天会 fika 好几次。\n\n这时人们喝咖啡,吃点甜食。','Fika is an important part of Swedish culture.\n\nMany Swedes have fika several times a day.\n\nThen you drink coffee and eat something sweet.','A2','culture','https://sv.wikipedia.org/wiki/Fika','模板示例:段落之间空一行,三种语言的段落一一对应']]};
if(MS_P.id==='en'){MS_SAMPLE.vocab=[['','hello','你好','hej','interjection','','Hello, how are you?','你好,你好吗?','Hej, hur mår du?','A1','greetings','模板示例','常用问候','/həˈləʊ/','','',''],['','book','书','bok','noun','books','I am reading a book.','我在读一本书。','Jag läser en bok.','A1','school','模板示例','','/bʊk/','古英语 bōc,与 beech(山毛榉)同源:早期在山毛榉木片上刻字。','**核心含义**\n- 书;书籍\n- 账簿(books)\n- 预订(v. to book a table)\n\n**常见搭配**\n- read a book 读书\n- book a flight 订机票','booklet, bookmark, bookstore']];
 MS_SAMPLE.sent=[['','My name is Anna.','我叫安娜。','Jag heter Anna.','be 动词 / 现在时','A1','greetings','模板示例',''],['','Where is the train station?','火车站在哪里?','Var ligger tågstationen?','疑问句语序','A1','travel','模板示例',''],['','I would like a cup of coffee, please.','我想要一杯咖啡,谢谢。','Jag skulle vilja ha en kopp kaffe, tack.','would like 礼貌请求','A2','food','模板示例','']];
 MS_SAMPLE.art=[['','Tea time','Tea is an important part of British culture.\n\nMany people drink tea several times a day.\n\nThey often have a biscuit with it.','茶是英国文化的重要部分。\n\n许多人每天喝好几次茶。\n\n他们常常配一块饼干。','Te är en viktig del av brittisk kultur.\n\nMånga dricker te flera gånger om dagen.\n\nDe tar ofta en kex till.','A2','culture','','模板示例']]}
function msTemplateCsv(type){return msCsvText(MS_CSV[type].map(msCol),MS_SAMPLE[type])}
/* 表头自动匹配 */
const MS_ALIAS={swedish:['swedish','svenska','sv','瑞典语','瑞典文','单词','词','word','text','原文','句子','正文'],chinese:['chinese','中文','汉语','释义','翻译','meaning','zh','中文释义','译文'],english:['english','英文','英语','en','英文释义'],part_of_speech:['partofspeech','pos','词性'],gender:['gender','性','词性别','genus','性别'],inflections:['inflections','inflection','变形','变位','变格'],example:['example','例句','exempel'],example_chinese:['examplechinese','例句中文','例句翻译','例句释义'],example_english:['exampleenglish','例句英文'],level:['level','cefr','等级','级别','nivå'],topic:['topic','主题','话题','分类','tema'],source:['source','来源','出处'],notes:['notes','note','备注','笔记','注释'],grammar:['grammar','语法'],title:['title','标题','题目'],source_url:['sourceurl','url','链接','来源链接','网址'],id:['id','编号']};
if(MS_P.id==='en'){const w=MS_ALIAS.swedish;MS_ALIAS.swedish=['english','en','英语','英文','单词','词','word','text','原文','句子','正文'];MS_ALIAS.english=['swedish','svenska','sv','瑞典语','瑞典文']}
const msHK=s=>String(s||'').toLowerCase().replace(/[\s_\-]+/g,'');
function msAutoMap(type,header){const used=new Set();return header.map(h=>{const k=msHK(msUnguard(String(h)));const f=MS_CSV[type].find(f=>!used.has(f)&&(msHK(msCol(f))===k||(MS_ALIAS[f]||[]).some(a=>msHK(a)===k)));if(f){used.add(f);return f}return ''})}
function msCsvPlan(type,text,over){const rows=msCsvParse(text);if(!rows.length)return {rows:[],header:[],mapping:[],hasHeader:true,cols:0};
 const auto=msAutoMap(type,rows[0]),hits=auto.filter(Boolean).length;const hasHeader=over&&typeof over.hasHeader==='boolean'?over.hasHeader:hits>=2||auto.includes('swedish')||auto.includes('title');
 const cols=Math.max(...rows.map(r=>r.length));const base=cols>=MS_CSV[type].length?MS_CSV[type]:MS_CSV[type].slice(1);let header=hasHeader?rows[0]:base.slice(0,cols);let mapping=over&&over.mapping?over.mapping.slice(0,cols):hasHeader?auto:base.slice(0,cols).concat(Array(Math.max(0,cols-base.length)).fill(''));
 while(mapping.length<cols)mapping.push('');return {rows:hasHeader?rows.slice(1):rows,header:header.concat(Array(Math.max(0,cols-header.length)).fill('')),mapping,hasHeader,cols,firstLine:hasHeader?2:1}}
function msBuildRecords(type,plan){const out=[];let formulas=0;plan.rows.forEach((r,i)=>{const o={};plan.mapping.forEach((f,c)=>{if(f&&!(f in o)){const raw=String(r[c]==null?'':r[c]);if(MS_FORMULA.test(raw.trim()))formulas++;o[f]=msUnguard(raw)}});
 const rec=msClean(type,o);const chk={...rec,level:o.level||'',gender:o.gender||''};out.push({line:i+plan.firstLine,raw:r,given:o,rec,reqErrors:msValidateReq(type,chk),fmtErrors:msValidateFmt(type,chk),errors:msValidate(type,chk)})});out.formulas=formulas;return out}
/* 预览分类:ok / dup / error */
/* 更新已有记录时,允许缺少“必填的释义/正文”(已有记录里有);格式错误(等级、词性别)始终算错误 */
function msEffErrors(type,x,hit){return x.fmtErrors&&x.reqErrors?(hit?x.fmtErrors:x.errors):x.errors}
function msClassify(type,recs){const idx=msIndex(type);return recs.map(x=>{const hit=msMatch(type,idx,x.rec,!!x.given.id);const errs=msEffErrors(type,x,hit);if(errs.length)return {...x,errors:errs,status:'error'};if(hit)return {...x,errors:[],status:'dup'};msIndexAdd(type,idx,x.rec);return {...x,status:'ok'}})}
function msMergeFields(type){return MS_CSV[type].filter(f=>f!=='id')}
/* 导入:strategy = skip | merge | update。复习记录不受影响(单独存放)。 */
function msImport(type,recs,strategy,label){strategy=['merge','update'].includes(strategy)?strategy:'skip';const idx=msIndex(type);const res={added:0,updated:0,merged:0,skipped:0,failed:0,duplicates:0,errors:[]};const undo={type,ts:msNow(),file:label||'',added:[],changed:[]};const touched=new Set();
 recs.forEach(x=>{const rec=x.rec;const hit=msMatch(type,idx,rec,!!x.given.id);const errs=msEffErrors(type,x,hit);if(errs.length){res.failed++;res.errors.push({line:x.line,message:errs.join(';'),raw:x.raw});return}
  
  if(!hit){if(idx.byId.has(rec.id))rec.id=msUid(type[0]+'-');MS[type].push(rec);msIndexAdd(type,idx,rec);undo.added.push(rec.id);res.added++;return}
  res.duplicates++;if(strategy==='skip'){res.skipped++;return}
  const before=JSON.parse(JSON.stringify(hit));let changed=false;
  msMergeFields(type).forEach(f=>{const nv=rec[f];if(!nv)return;if(strategy==='merge'?!hit[f]:hit[f]!==nv){hit[f]=nv;changed=true}});
  if(!changed){res.skipped++;return}
  hit.updated_at=msNow();if(!touched.has(hit.id)){touched.add(hit.id);undo.changed.push({id:hit.id,prev:before})}strategy==='merge'?res.merged++:res.updated++});
 if(res.added||res.merged||res.updated){msStore(type);MS.undo=undo;msStore('undo')}
 res.undoAvailable=!!(res.added||res.merged||res.updated);return res}
function msUndoImport(){const u=MS.undo;if(!u)return false;const t=u.type,s=new Set(u.added);MS[t]=MS[t].filter(x=>!s.has(x.id));u.changed.forEach(c=>{const i=MS[t].findIndex(x=>x.id===c.id);if(i>=0)MS[t][i]=c.prev});u.added.forEach(id=>delete MS.rev[t+':'+id]);MS.undo=null;msStore(t);msStore('rev');msStore('undo');return true}
function msErrorCsv(type,errs){return msCsvText(['line','error',...MS_CSV[type].map(msCol)],errs.map(e=>[e.line,e.message,...MS_CSV[type].map((_,i)=>e.raw[i]==null?'':e.raw[i])]))}
/* ---------- 间隔重复 (SM-2) 与复习记录 ---------- */
const MS_GRADES=['again','hard','good','easy'];
function msSrsNext(st,g,today){today=today||msToday();let ef=Number(st.ef)||2.5,interval=Number(st.interval)||0,reps=Number(st.reps)||0;
 if(g===0){return {ef:Math.max(1.3,ef-.2),interval:0,reps:0,next_review:today}}
 reps++;ef=Math.max(1.3,ef+[0,-.15,0,.15][g]);
 if(reps===1)interval=[0,1,1,3][g];else if(reps===2)interval=[0,3,6,8][g];else interval=Math.max(interval+1,Math.round(interval*[0,1.2,ef,ef*1.3][g]));
 return {ef,interval,reps,next_review:msAddDays(interval,today)}}
function msStatus(r){if(!r||!r.review_count)return 'new';const last=(r.review_history||[]).slice(-1)[0];if(last&&last.grade===0&&r.interval===0)return 'learning';return r.interval>=21?'mastered':r.interval>=7?'review':'learning'}
function msRev(type,id){return MS.rev[type+':'+id]||null}
function msIntervalLabel(rec,g){const n=msSrsNext(rec||{},g);return g===0?msT('rv.again_today'):msT('rv.days',n.interval)}
function msGrade(type,id,g,meta){meta=meta||{};const key=type+':'+id;const today=msToday();let r=MS.rev[key];const isNew=!r||!r.review_count;
 if(!r)r=MS.rev[key]={item_id:id,item_type:type,last_review:null,next_review:today,review_count:0,lapse_count:0,review_history:[],learning_status:'new',ef:2.5,interval:0,reps:0};
 const n=msSrsNext(r,g,today);
 r.ef=n.ef;r.interval=n.interval;r.reps=n.reps;r.next_review=n.next_review;r.last_review=msNow();r.review_count++;if(g===0&&!isNew)r.lapse_count++;
 r.review_history.push({at:r.last_review,date:today,grade:g,mode:meta.mode||'',ms:Math.max(0,Math.min(Number(meta.ms)||0,60000)),correct:meta.correct==null?g>0:!!meta.correct,new:isNew});
 if(r.review_history.length>300)r.review_history=r.review_history.slice(-300);
 r.learning_status=msStatus(r);msStore('rev');return r}
function msIsMistake(r){if(!r||!r.lapse_count)return false;const h=(r.review_history||[]).slice(r.cleared||0);let ok=0;for(let i=h.length-1;i>=0&&h[i].grade>0;i--)ok++;return ok<2&&h.some(x=>x.grade===0)}
function msClearMistake(type,id){const r=msRev(type,id);if(r){r.cleared=(r.review_history||[]).length;msStore('rev')}}
function msItemsOf(types){return types.flatMap(t=>MS[t].map(it=>({type:t,item:it,rev:msRev(t,it.id)})))}
function msIsDue(e,today){today=today||msToday();return !!e.rev&&e.rev.review_count>0&&e.rev.next_review<=today}
function msFilter(entries,f){f=f||{};return entries.filter(e=>(!f.level||e.item.level===f.level)&&(!f.topic||e.item.topic===f.topic)&&(!f.maxLevel||!e.item.level||MS_LEVELS.indexOf(e.item.level)<=MS_LEVELS.indexOf(f.maxLevel)))}
/* 复习队列:到期优先(最久到期、错得多的在前);再补充新内容 */
function msQueue(o){o=o||{};const types=o.types||['vocab','sent'],today=msToday();let all=msFilter(msItemsOf(types),o);
 if(o.mistakes)all=all.filter(e=>msIsMistake(e.rev));
 const due=all.filter(e=>msIsDue(e,today)||(o.mistakes&&msIsMistake(e.rev))).sort((a,b)=>a.rev.next_review.localeCompare(b.rev.next_review)||b.rev.lapse_count-a.rev.lapse_count);
 let q=due.slice(0,o.max||1e9);
 if(!o.mistakes&&o.includeNew!==false){const left=Math.max(0,Math.min(o.newLimit==null?1e9:o.newLimit,(o.max||1e9)-q.length));const fresh=all.filter(e=>!e.rev||!e.rev.review_count).sort((a,b)=>(o.topics&&o.topics.length?(o.topics.includes(b.item.topic)-o.topics.includes(a.item.topic)):0)||a.item.created_at.localeCompare(b.item.created_at)).slice(0,left);q=q.concat(fresh)}
 return q}
/* ---------- 答案比对(拼写/听写) ---------- */
function msStrip(s){return String(s||'').toLowerCase().replace(/[.,!?;:"'“”‘’()\[\]…—–\-]/g,' ').replace(/\s+/g,' ').trim()}
function msLev(a,b){const m=a.length,n=b.length,d=Array.from({length:m+1},(_,i)=>[i,...Array(n).fill(0)]);for(let j=1;j<=n;j++)d[0][j]=j;for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[m][n]}
function msCompare(answer,target){const a=msStrip(answer),t=msStrip(target);if(!a)return {result:'empty',score:0};if(a===t)return {result:'exact',score:1};
 const plain=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'');if(plain(a)===plain(t))return {result:'accent',score:.9};
 const score=1-msLev(a,t)/Math.max(a.length,t.length);return {result:score>=.85?'close':'wrong',score}}
function msWordDiff(answer,target){const a=msStrip(answer).split(' ').filter(Boolean),t=msStrip(target).split(' ').filter(Boolean);return t.map((w,i)=>({word:w,ok:a[i]===w}))}
/* ---------- 文章阅读记录(与单词/句子复习记录独立) ---------- */
function msParas(text){return String(text||'').split(/\n\s*\n/).map(s=>s.trim()).filter(Boolean)}
function msReadRec(id){return MS.reading[id]||(MS.reading[id]={progress:0,paragraphs:0,last_read:null,read_count:0,completed:false,minutes:0,sessions:[],review:{ef:2.5,interval:0,reps:0,next_review:null,review_count:0,history:[]}})}
function msReadProgress(id,para,total){const r=msReadRec(id);r.progress=Math.max(0,Math.min(para,total));r.paragraphs=total;r.last_read=msNow();msStore('reading');return r}
function msReadSession(id,seconds,from,to){if(seconds<5)return;const r=msReadRec(id);const today=msToday();const last=r.sessions[r.sessions.length-1];seconds=Math.min(seconds,3600);
 if(last&&last.date===today&&Date.now()-Date.parse(last.at)<600000){last.sec+=seconds;last.to=to;last.at=msNow()}else r.sessions.push({date:today,at:msNow(),sec:seconds,from,to});
 if(r.sessions.length>400)r.sessions=r.sessions.slice(-400);r.minutes=Math.round(r.sessions.reduce((s,x)=>s+x.sec,0)/60*10)/10;r.last_read=msNow();msStore('reading')}
function msReadFinish(id,g){const r=msReadRec(id);const n=msSrsNext(r.review,g);Object.assign(r.review,n);r.review.review_count++;r.review.history.push({date:msToday(),grade:g});r.read_count++;r.completed=true;r.last_read=msNow();msStore('reading');return r}
function msArticleDue(id){const r=MS.reading[id];return !!(r&&r.review&&r.review.next_review&&r.review.next_review<=msToday())}
/* ---------- 学习统计与每日任务 ---------- */
function msEvents(){const ev=[];Object.values(MS.rev).forEach(r=>(r.review_history||[]).forEach(h=>ev.push({...h,type:r.item_type,id:r.item_id})));Object.entries(MS.reading).forEach(([id,r])=>(r.review.history||[]).forEach(h=>ev.push({date:h.date,grade:h.grade,type:'art',id,ms:0,correct:h.grade>0,mode:'article'})));return ev}
function msSecondsByDate(){const m={};Object.values(MS.rev).forEach(r=>(r.review_history||[]).forEach(h=>{m[h.date]=(m[h.date]||0)+(h.ms||0)/1000}));Object.values(MS.reading).forEach(r=>(r.sessions||[]).forEach(s=>{m[s.date]=(m[s.date]||0)+s.sec}));return m}
function msReadSecToday(){const t=msToday();let s=0;Object.values(MS.reading).forEach(r=>(r.sessions||[]).forEach(x=>{if(x.date===t)s+=x.sec}));return s}
function msStreak(){const act=new Set();Object.keys(msSecondsByDate()).forEach(d=>act.add(d));msEvents().forEach(e=>act.add(e.date));let d=msToday(),n=0;if(!act.has(d))d=msAddDays(-1,d);while(act.has(d)){n++;d=msAddDays(-1,d)}return n}
function msWeekStart(date){const d=new Date(date+'T12:00:00');const wd=(d.getDay()+6)%7;d.setDate(d.getDate()-wd);return msDate(d)}
function msStats(){const today=msToday(),entries=msItemsOf(['vocab','sent']),ev=msEvents(),secs=msSecondsByDate();
 const mastered=entries.filter(e=>msStatus(e.rev)==='mastered').length,due=entries.filter(e=>msIsDue(e,today)).length;
 const right=ev.filter(e=>e.correct).length;const totalSec=Object.values(secs).reduce((a,b)=>a+b,0);
 const topics={};entries.forEach(e=>{const t=e.item.topic||'';const o=topics[t]||(topics[t]={topic:t,total:0,mastered:0,learning:0,fresh:0});o.total++;const s=msStatus(e.rev);if(s==='mastered')o.mastered++;else if(s==='new')o.fresh++;else o.learning++});
 const weeks=[],months=[];for(let i=7;i>=0;i--){const ws=msAddDays(-7*i,msWeekStart(today)),we=msAddDays(6,ws);weeks.push({label:ws.slice(5),reviews:ev.filter(e=>e.date>=ws&&e.date<=we).length,minutes:Math.round(Object.entries(secs).filter(([d])=>d>=ws&&d<=we).reduce((a,[,v])=>a+v,0)/60)})}
 const d0=new Date();for(let i=5;i>=0;i--){const d=new Date(d0.getFullYear(),d0.getMonth()-i,1);const p=d.getFullYear()+'-'+msPad(d.getMonth()+1);months.push({label:p,reviews:ev.filter(e=>e.date.startsWith(p)).length,minutes:Math.round(Object.entries(secs).filter(([k])=>k.startsWith(p)).reduce((a,[,v])=>a+v,0)/60)})}
 return {vocab:MS.vocab.length,sent:MS.sent.length,art:MS.art.length,mastered,due,todayMinutes:Math.round((secs[today]||0)/6)/10,totalMinutes:Math.round(totalSec/6)/10,accuracy:ev.length?Math.round(right/ev.length*100):null,reviews:ev.length,streak:msStreak(),topics:Object.values(topics).sort((a,b)=>b.total-a.total),weeks,months}}
function msTodayCounts(){const t=msToday();const c={review:new Set(),newVocab:0,newSent:0};Object.values(MS.rev).forEach(r=>(r.review_history||[]).forEach(h=>{if(h.date!==t)return;if(h.new){if(r.item_type==='vocab')c.newVocab++;else c.newSent++}else c.review.add(r.item_type+':'+r.item_id)}));return {review:c.review.size,newVocab:c.newVocab,newSent:c.newSent,readMin:Math.round(msReadSecToday()/6)/10}}
function msDailyPlan(){const t=msToday(),s=MS.settings;let p=MS.daily[t];
 if(!p){const entries=msFilter(msItemsOf(['vocab','sent']),{});const due=entries.filter(e=>msIsDue(e,t)).length;
  const backlog=due>=s.maxReviews;let rv=Math.min(due,s.maxReviews),nw=backlog?0:s.newWords,ns=backlog?0:s.newSents;
  const rdm=MS.art.length?s.readMinutes:0;const est=()=>rv*.5+nw*1+ns*1+rdm;while(est()>s.minutes&&(nw>0||ns>0)){if(nw>=ns&&nw>0)nw--;else if(ns>0)ns--}
  const pick=type=>{const fresh=MS[type].filter(x=>!msRev(type,x.id)||!msRev(type,x.id).review_count);const rank=x=>(s.topics.includes(x.topic)?0:1)*10+(x.level&&MS_LEVELS.indexOf(x.level)>MS_LEVELS.indexOf(s.level)?5:0);return fresh.sort((a,b)=>rank(a)-rank(b)||a.created_at.localeCompare(b.created_at))};
  const art=MS.art.filter(a=>{const r=MS.reading[a.id];return msArticleDue(a.id)||!r||!r.completed}).sort((a,b)=>{const ra=MS.reading[a.id],rb=MS.reading[b.id];return (rb&&rb.progress>0&&!rb.completed)-(ra&&ra.progress>0&&!ra.completed)||(MS_LEVELS.indexOf(a.level||'C2')-MS_LEVELS.indexOf(b.level||'C2'))})[0];
  p=MS.daily[t]={date:t,generated_at:msNow(),targets:{review:rv,newWords:nw,newSents:ns,readMinutes:art||MS.art.length?s.readMinutes:0},newWordIds:pick('vocab').slice(0,nw).map(x=>x.id),newSentIds:pick('sent').slice(0,ns).map(x=>x.id),articleId:art?art.id:'',estimate:Math.round(est()),backlog,done:{}};
  Object.keys(MS.daily).sort().slice(0,-90).forEach(k=>delete MS.daily[k]);msStore('daily')}
 const c=msTodayCounts(),tg=p.targets;const dueNow=msItemsOf(['vocab','sent']).filter(e=>msIsDue(e,t)).length;const rvT=Math.min(s.maxReviews,Math.max(tg.review,dueNow+c.review));if(rvT!==tg.review){tg.review=rvT;msStore('daily')}const dn={review:tg.review===0||c.review>=tg.review,newWords:tg.newWords===0||c.newVocab>=tg.newWords,newSents:tg.newSents===0||c.newSent>=tg.newSents,reading:tg.readMinutes===0||c.readMin>=tg.readMinutes};
 if(JSON.stringify(dn)!==JSON.stringify(p.done)){p.done=dn;msStore('daily')}return {plan:p,counts:c}}
/* ---------- 存储加载 / 迁移 / 备份 ---------- */
function msRead(name,def){try{const v=JSON.parse(localStorage.getItem(MS_K[name]));return v==null?def:v}catch{return def}}
function msMigrations(){return {1:function(){if(MS_P.id!=='sv')return;/* v1→v2: 把旧"单词卡"(svenska_vocab_v1)迁入词库,保留原 key 不删 */
 let raw=[];try{raw=JSON.parse(localStorage.getItem('svenska_vocab_v1')||'[]')}catch{}if(!Array.isArray(raw))raw=[];
 const byId=new Map(raw.filter(x=>x&&x.id).map(x=>[String(x.id),x]));let skippedEn=0,moved=0;const have=new Set(MS.vocab.map(x=>x.id));
 raw.forEach(x=>{if(!x||x.lang!=='sv'||!String(x.word||'').trim())return;const p=x.linkId&&byId.get(String(x.linkId));const id='lv-'+String(x.id).replace(/[^\w\-.:]/g,'');if(have.has(id))return;
  const it=msClean('vocab',{id,swedish:x.word,chinese:x.meaning,english:p&&p.lang==='en'?p.word:'',example:x.example,source:'旧单词卡'});MS.vocab.push(it);have.add(id);moved++;
  if(Number(x.reps)>0||x.lastReview){const reps=Math.max(0,Number(x.reps)||0),iv=Math.max(0,Number(x.interval)||0);const r={item_id:id,item_type:'vocab',last_review:x.lastReview?x.lastReview+'T12:00:00.000Z':null,next_review:/^\d{4}-\d\d-\d\d$/.test(x.due)?x.due:msToday(),review_count:Math.max(reps,1),lapse_count:0,review_history:[],learning_status:'',ef:Math.max(1.3,Number(x.ef)||2.5),interval:iv,reps};r.learning_status=msStatus(r);MS.rev['vocab:'+id]=r}});
 raw.forEach(x=>{if(x&&x.lang==='en'&&!(x.linkId&&byId.get(String(x.linkId))&&byId.get(String(x.linkId)).lang==='sv'))skippedEn++});
 MS.meta.legacy_vocab={moved,english_only_kept:skippedEn}}}}
function msInit(){const meta=msRead('meta',null);MS.meta=meta&&typeof meta==='object'?meta:{};
 ['vocab','sent','art'].forEach(t=>{const a=msRead(t,[]);MS[t]=(Array.isArray(a)?a:[]).filter(x=>x&&typeof x==='object').map(x=>msClean(t,x))});
 const rev=msRead('rev',{});MS.rev=rev&&typeof rev==='object'&&!Array.isArray(rev)?rev:{};const rd=msRead('reading',{});MS.reading=rd&&typeof rd==='object'&&!Array.isArray(rd)?rd:{};
 const st=msRead('settings',{});MS.settings={...MS_DEFAULTS,...(st&&typeof st==='object'?st:{})};if(!['zh','sv','en'].includes(MS.settings.lang))MS.settings.lang='zh';if(!Array.isArray(MS.settings.topics))MS.settings.topics=[];
 const dl=msRead('daily',{});MS.daily=dl&&typeof dl==='object'&&!Array.isArray(dl)?dl:{};MS.undo=msRead('undo',null);
 let v=Number(MS.meta.schema)||1;const m=msMigrations();let changed=!MS.meta.schema;while(v<MS_SCHEMA){if(m[v])m[v]();v++;changed=true}
 MS.meta.schema=MS_SCHEMA;if(changed){MS.meta.migrated_at=msNow();msSaveAll()}}
function msBackup(){return {schema:MS_SCHEMA,exported_at:msNow(),vocab:MS.vocab,sent:MS.sent,art:MS.art,rev:MS.rev,reading:MS.reading,settings:MS.settings,daily:MS.daily,meta:{...MS.meta,profile:MS_P.id}}}
function msRestore(b){if(!b||typeof b!=='object')throw new Error('bad backup');if(((b.meta&&b.meta.profile)||'sv')!==MS_P.id)throw new Error('other app backup');const arr=(x,t)=>(Array.isArray(x)?x:[]).filter(i=>i&&typeof i==='object').map(i=>msClean(t,i));
 const ids=(t,l)=>new Set(l.map(i=>i.id));const nv={vocab:arr(b.vocab,'vocab'),sent:arr(b.sent,'sent'),art:arr(b.art,'art')};
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};const rev={};const vs={vocab:ids('vocab',nv.vocab),sent:ids('sent',nv.sent)};Object.entries(obj(b.rev)).forEach(([k,r])=>{const [t,...rest]=k.split(':');const id=rest.join(':');if(r&&vs[t]&&vs[t].has(id)&&Array.isArray(r.review_history)){rev[k]=r}});
 const artIds=ids('art',nv.art),rd={};Object.entries(obj(b.reading)).forEach(([k,r])=>{if(artIds.has(k)&&r&&Array.isArray(r.sessions)&&r.review)rd[k]=r});
 Object.assign(MS,nv,{rev,reading:rd,settings:{...MS_DEFAULTS,...obj(b.settings)},daily:obj(b.daily),meta:{...obj(b.meta),schema:MS_SCHEMA},undo:null});if(!['zh','sv','en'].includes(MS.settings.lang))MS.settings.lang='zh';if(!Array.isArray(MS.settings.topics))MS.settings.topics=[];msSaveAll()}
function msStorageBytes(){let n=0;try{Object.values(MS_K).forEach(k=>{const v=localStorage.getItem(k);if(v)n+=(k.length+v.length)*2});for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&!Object.values(MS_K).includes(k))n+=(k.length+(localStorage.getItem(k)||'').length)*2}}catch{}return n}
/* ---------- 瑞典语发音 (Web Speech API) ---------- */
function msSvVoice(){try{const v=speechSynthesis.getVoices();if(MS_P.id==='en'){const a=String(MS.settings.accent||'en-GB');return v.find(x=>String(x.lang).replace('_','-')===a)||v.find(x=>/^en([-_]|$)/i.test(x.lang))||null}return v.find(x=>x.lang==='sv-SE')||v.find(x=>/^sv([-_]|$)/i.test(x.lang))||null}catch{return null}}
function msSpeak(text,rate){text=String(text||'').trim();if(!text)return false;if(typeof speechSynthesis==='undefined'||typeof SpeechSynthesisUtterance==='undefined'){toast(msT('sp.unsupported'));return false}
 const v=msSvVoice();if(!v){toast(msT('sp.novoice'));return false}try{const u=new SpeechSynthesisUtterance(text);u.voice=v;u.lang=v.lang;u.rate=rate||.9;speechSynthesis.cancel();speechSynthesis.speak(u);return true}catch{toast(msT('sp.unsupported'));return false}}
msInit();
