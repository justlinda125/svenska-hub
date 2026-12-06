/* ===== Min Svenska 自动复习 / 错题本 ===== */
const MS_MODES=['mixed','sv-zh','zh-sv','en-sv','spell','listen','dictation','shadow'];
function msFind(type,id){return MS[type].find(x=>x.id===id)}
function msRvDefaultCfg(){return {types:['vocab','sent'],mode:'mixed',scope:'due-new',level:'',topic:'',max:MS.settings.maxReviews,newLimit:MS.settings.newWords+MS.settings.newSents,ids:null,mistakes:false}}
function msModeFor(type,rev,mode){const n=rev?rev.review_count:0;
 if(mode==='mixed')return type==='vocab'?['sv-zh','zh-sv','spell','listen'][n%4]:['sv-zh','zh-sv','dictation','shadow'][n%4];
 if(type==='vocab')return {dictation:'spell',shadow:'sv-zh'}[mode]||mode;
 return {spell:'dictation',listen:'dictation','en-sv':'zh-sv'}[mode]||mode}
function msModeOk(it,mode){return mode==='en-sv'?!!it.english:mode==='zh-sv'?!!(it.chinese||it.english):mode==='listen'?!!(it.chinese||it.english):true}
function msRvQueue(cfg){const f={types:cfg.types,level:cfg.level,topic:cfg.topic,max:cfg.max};let q;
 if(cfg.ids){q=msItemsOf(cfg.types).filter(e=>cfg.ids.includes(e.item.id)).sort((a,b)=>cfg.ids.indexOf(a.item.id)-cfg.ids.indexOf(b.item.id))}
 else if(cfg.mistakes)q=msQueue({...f,mistakes:true});
 else if(cfg.scope==='all')q=msFilter(msItemsOf(cfg.types),f).sort((a,b)=>((a.rev&&a.rev.review_count)?a.rev.next_review:'9999').localeCompare((b.rev&&b.rev.review_count)?b.rev.next_review:'9999')).slice(0,cfg.max);
 else q=msQueue({...f,includeNew:cfg.scope==='due-new',newLimit:cfg.newLimit,topics:MS.settings.topics});
 let skipped=0;const out=[];q.forEach(e=>{const mode=msModeFor(e.type,e.rev,cfg.mode);if(!msModeOk(e.item,mode)){skipped++;return}out.push({type:e.type,id:e.item.id,mode,again:0})});return {queue:out,skipped}}
function msRvStart(cfg){const {queue,skipped}=msRvQueue(cfg);MSV.review={phase:queue.length?'run':'config',cfg,queue,idx:0,skipped,stats:{n:0,again:0,right:0,ms:0,t0:Date.now()},card:null};
 if(!queue.length){toast(msT('rv.empty'));MSV.review.phase='config'}else msRvCardInit();if(current!=='ms-review')go('ms-review');else msRender()}
function msRvCardInit(){const R=MSV.review,c=R.queue[R.idx];if(!c)return;const it=msFind(c.type,c.id);let opts=null;
 if(c.mode==='listen'){const mean=x=>x.chinese||x.english,right=mean(it);const pool=[...new Set(MS.vocab.filter(x=>x.id!==it.id).map(mean).filter(m=>m&&m!==right))].sort(()=>Math.random()-.5).slice(0,3);opts=[right,...pool].sort(()=>Math.random()-.5);if(opts.length<2){c.mode='spell';opts=null}}
 R.card={shown:false,chk:null,pick:null,opts,t0:Date.now()};if(['listen','dictation','shadow'].includes(c.mode)&&msSvVoice())msSpeak(it.swedish)}
function msRvAllowed(c,card){if(card.pick)return card.pick.ok?[1,2,3]:[0];if(card.chk&&c.mode!=='zh-sv'){const r=card.chk.result;return r==='exact'?[1,2,3]:r==='accent'||r==='close'?[0,1]:[0]}return [0,1,2,3]}
function msRvSuggest(c,card){if(card.pick)return card.pick.ok?2:0;if(card.chk){const r=card.chk.result;return r==='exact'?2:r==='accent'||r==='close'?1:0}return 2}
function msRvDetail(c,it){const mean=[it.chinese,it.english].filter(Boolean).map(esc).join(' · ');
 if(c.type==='vocab')return `<div class="rv-ans"><div class="rv-sv" lang="${MS_P.id}">${esc(it.swedish)} ${msPhonetic(it)}${msChip(it.gender,'g')}${msChip(it.part_of_speech)}</div><div class="rv-mean">${mean}</div>${it.inflections?`<div class="ms-sub" lang="${MS_P.id}">${esc(it.inflections)}</div>`:''}${it.example?`<p class="ms-ex" lang="${MS_P.id}">${esc(it.example)}${it.example_chinese?` — ${esc(it.example_chinese)}`:''}${it.example_english?` — ${esc(it.example_english)}`:''}</p>`:''}${msMoreHTML(it,true)}</div>`;
 return `<div class="rv-ans"><div class="rv-sv rv-sent" lang="${MS_P.id}">${esc(it.swedish)}</div><div class="rv-mean">${mean}</div>${it.grammar?`<div class="ms-sub">${esc(it.grammar)}</div>`:''}</div>`}
function msRvFront(c,it,card){const sp=`<button class="ms-ico rv-sp" data-ms="rv-speak" aria-label="${esc(msT('ui.speak'))}">🔊</button>`,slow=`<button class="ms-ico rv-sp" data-ms="rv-slow" aria-label="${esc(msT('rv.slow'))}">🐢</button>`;const m=c.mode,mean=[it.chinese,it.english].filter(Boolean);
 const typed=(ph,rows)=>`<${rows?'textarea rows="3"':'input'} class="ms-in rv-in" id="rvIn" data-ms-in="1" lang="${MS_P.id}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(ph)}" ${card.chk||card.shown?'disabled':''}${rows?`>${esc(card.val||'')}</textarea>`:` value="${esc(card.val||'')}">`}`;
 if(c.type==='vocab'){
  if(m==='sv-zh')return `<div class="rv-q" lang="${MS_P.id}">${esc(it.swedish)} ${sp}</div>`;
  if(m==='zh-sv')return `<div class="rv-q">${esc(it.chinese||it.english)}</div>${it.chinese&&it.english?`<div class="ms-sub">${esc(it.english)}</div>`:''}`;
  if(m==='en-sv')return `<div class="rv-q">${esc(it.english)}</div>`;
  if(m==='spell')return `<div class="rv-q">${esc(mean.join(' · '))}</div><div class="ms-sub">${esc([it.part_of_speech,it.gender,it.swedish.length+' '+msT('rv.letters')].filter(Boolean).join(' · '))}</div>${typed(msT('rv.type_sv'))}${card.chk?'':`<button class="btn primary" data-ms="rv-check">${esc(msT('rv.check'))}</button>`}`;
  if(m==='listen')return `<div class="rv-q">${sp} ${slow}</div><div class="rv-opts">${card.opts.map((o,i)=>`<button class="btn rv-opt ${card.pick?(o===(it.chinese||it.english)?'ok':card.pick.i===i?'bad':''):''}" data-ms="rv-pick" data-i="${i}" ${card.pick?'disabled':''}>${esc(o)}</button>`).join('')}</div>`}
 if(m==='sv-zh')return `<div class="rv-q rv-sent" lang="${MS_P.id}">${esc(it.swedish)} ${sp}</div>`;
 if(m==='zh-sv')return `<div class="rv-q rv-sent">${esc(it.chinese||it.english)}</div>${it.chinese&&it.english?`<div class="ms-sub">${esc(it.english)}</div>`:''}${typed(msT('rv.type_opt'),1)}`;
 if(m==='dictation')return `<div class="rv-q">${sp} ${slow}</div>${typed(msT('rv.type_heard'),1)}${card.chk?'':`<button class="btn primary" data-ms="rv-check">${esc(msT('rv.check'))}</button>`}`;
 return `<div class="rv-q rv-sent" lang="${MS_P.id}">${esc(it.swedish)} ${sp} ${slow}</div><p class="ms-sub">${esc(msT('rv.shadow_tip'))}</p>`}
function msRvCardHTML(){const R=MSV.review,c=R.queue[R.idx],it=msFind(c.type,c.id),card=R.card;const rev=msRev(c.type,c.id);
 const flip=!(c.mode==='spell'||c.mode==='dictation'||c.mode==='listen');const revealed=card.shown||card.chk||card.pick;
 let res='';if(card.chk){const k=card.chk.result;res=`<div class="rv-res ${k==='exact'?'ok':k==='wrong'?'bad':'mid'}">${esc(msT('rv.res_'+k))}${k!=='exact'?`<div class="rv-diff" lang="${MS_P.id}">${msWordDiff(card.val||'',it.swedish).map(w=>`<span class="${w.ok?'ok':'bad'}">${esc(w.word)}</span>`).join(' ')}</div>`:''}</div>`}
 if(card.pick)res=`<div class="rv-res ${card.pick.ok?'ok':'bad'}">${esc(msT(card.pick.ok?'rv.res_exact':'rv.res_wrong'))}</div>`;
 const allowed=revealed?msRvAllowed(c,card):[],sug=msRvSuggest(c,card);
 const grades=revealed?`<div class="vc-grades rv-grades">${[0,1,2,3].map(g=>`<button class="vc-grade vc-g${g}${g===sug?' sug':''}" data-ms="rv-grade" data-g="${g}" ${allowed.includes(g)?'':'disabled'}><b>${esc(msT('gr.'+MS_GRADES[g]))}</b><small>${esc(msIntervalLabel(rev,g))}</small><i>${g+1}</i></button>`).join('')}</div>`:'';
 const reveal=flip&&!revealed?`<button class="btn primary rv-reveal" data-ms="rv-reveal">${esc(msT('rv.reveal'))}</button>`:'';
 return `<div class="rv-progress"><span>${R.idx+1} / ${R.queue.length}</span><span>${esc(msT('md.'+c.mode))} · ${esc(msT(c.type==='vocab'?'nav.vocab':'nav.sent'))}${rev?' · '+esc(msStatusLabel(msStatus(rev))):' · '+esc(msStatusLabel('new'))}</span></div><article class="vc-card rv-card">${msRvFront(c,it,card)}${res}${revealed?msRvDetail(c,it):''}${reveal}</article>${grades}<div class="ms-actions rv-end"><button class="btn" data-ms="rv-stop">${esc(msT('rv.stop'))}</button></div>`}
function msRvConfigHTML(){const R=MSV.review&&MSV.review.phase==='config'?MSV.review:(MSV.review={phase:'config',cfg:msRvDefaultCfg(),queue:[],idx:0});const c=R.cfg;
 const probe=msRvQueue({...c,ids:null,mistakes:false});const types=['vocab','sent'];const allTopics=[...new Set([...msTopics('vocab'),...msTopics('sent')])];
 const entries=msItemsOf(c.types.length?c.types:types),due=entries.filter(e=>msIsDue(e)).length,fresh=entries.filter(e=>!e.rev||!e.rev.review_count).length,mist=entries.filter(e=>msIsMistake(e.rev)).length;
 const modes=MS_MODES.map(m=>[m,msT('md.'+m)]);
 return msPageHead(msT('nav.review'),esc(msT('rv.sub')))+(!MS.vocab.length&&!MS.sent.length?`<div class="empty ms-empty">${esc(msT('rv.nodata'))}<div class="ms-actions"><button class="btn primary" data-ms="goto" data-to="ms-vocab">${esc(msT('nav.vocab'))}</button><button class="btn" data-ms="goto" data-to="ms-data">${esc(msT('nav.data'))}</button></div></div>`:`<div class="stats ms-stats"><div class="stat"><b>${due}</b><span>${esc(msT('st.due'))}</span></div><div class="stat"><b>${fresh}</b><span>${esc(msT('st.new_items'))}</span></div><div class="stat"><b>${mist}</b><span>${esc(msT('nav.mistakes'))}</span></div></div>
 <div class="panel ms-form"><div class="ms-grid"><div class="ms-fld wide"><span>${esc(msT('rv.types'))}</span><div class="ms-checks"><label class="ms-chk"><input type="checkbox" data-rvc="t-vocab" ${c.types.includes('vocab')?'checked':''}> ${esc(msT('nav.vocab'))}</label><label class="ms-chk"><input type="checkbox" data-rvc="t-sent" ${c.types.includes('sent')?'checked':''}> ${esc(msT('nav.sent'))}</label></div></div>
 <label class="ms-fld"><span>${esc(msT('rv.mode'))}</span><select class="ms-in" data-rvc="mode">${msOpts(modes,c.mode)}</select></label>
 <label class="ms-fld"><span>${esc(msT('rv.scope'))}</span><select class="ms-in" data-rvc="scope">${msOpts([['due',msT('rv.sc_due')],['due-new',msT('rv.sc_duenew')],['all',msT('rv.sc_all')]],c.scope)}</select></label>
 <label class="ms-fld"><span>${esc(msT('f.level'))}</span><select class="ms-in" data-rvc="level">${msOpts(MS_LEVELS,c.level,msT('ui.all_levels'))}</select></label>
 <label class="ms-fld"><span>${esc(msT('f.topic'))}</span><select class="ms-in" data-rvc="topic">${msOpts(allTopics,c.topic,msT('ui.all_topics'))}</select></label>
 <label class="ms-fld"><span>${esc(msT('rv.max'))}</span><input class="ms-in" type="number" min="1" max="500" data-rvc="max" value="${c.max}"></label>
 <label class="ms-fld"><span>${esc(msT('rv.newlimit'))}</span><input class="ms-in" type="number" min="0" max="200" data-rvc="newLimit" value="${c.newLimit}"></label></div>
 <p class="ms-sub">${esc(msT('rv.queue',probe.queue.length))}${probe.skipped?' · '+esc(msT('rv.skipped',probe.skipped)):''}</p><div class="ms-actions"><button class="btn primary" data-ms="rv-start" ${probe.queue.length?'':'disabled'}>${esc(msT('rv.start'))}</button><button class="btn" data-ms="rv-start-mist" ${mist?'':'disabled'}>${esc(msT('rv.start_mist'))}</button></div></div>`)+'</div>'}
function msRvDoneHTML(){const s=MSV.review.stats,min=Math.max(1,Math.round((Date.now()-s.t0)/60000));return msPageHead(msT('rv.done'),'')+`<div class="stats ms-stats"><div class="stat"><b>${s.n}</b><span>${esc(msT('rv.n'))}</span></div><div class="stat"><b>${s.n?Math.round(s.right/s.n*100):0}%</b><span>${esc(msT('st.accuracy'))}</span></div><div class="stat"><b>${s.again}</b><span>${esc(msT('gr.again'))}</span></div><div class="stat"><b>${min}</b><span>${esc(msT('ui.min'))}</span></div></div><div class="ms-actions"><button class="btn primary" data-ms="rv-again">${esc(msT('rv.again_round'))}</button><button class="btn" data-ms="goto" data-to="ms-dash">${esc(msT('nav.dash'))}</button></div></div>`}
function msReviewPage(){const R=MSV.review;if(R&&R.phase==='run'&&R.queue[R.idx])return msPageHead(msT('nav.review'),'')+msRvCardHTML()+'</div>';if(R&&R.phase==='done')return msRvDoneHTML();return msRvConfigHTML()}
function msRvGrade(g){const R=MSV.review;if(!R||R.phase!=='run')return;const c=R.queue[R.idx],card=R.card;if(!(card.shown||card.chk||card.pick)||!msRvAllowed(c,card).includes(g))return;
 const ms=Date.now()-card.t0;msGrade(c.type,c.id,g,{mode:c.mode,ms,correct:g>0});R.stats.n++;R.stats.ms+=Math.min(ms,60000);if(g>0)R.stats.right++;else{R.stats.again++;if(c.again<2)R.queue.push({type:c.type,id:c.id,mode:c.mode,again:c.again+1})}
 R.idx++;if(R.idx>=R.queue.length){R.phase='done';R.card=null}else msRvCardInit();msRender()}
function msRvCheck(){const R=MSV.review,c=R.queue[R.idx],it=msFind(c.type,c.id),card=R.card,inp=$('rvIn');if(c.mode==='zh-sv'){card.val=inp?inp.value:'';card.shown=true;card.chk=card.val.trim()?msCompare(card.val,it.swedish):null;msRender();return}if(!inp)return;card.val=inp.value;
 if(!card.val.trim()){inp.focus();return}card.chk=msCompare(card.val,it.swedish);msRender()}
function msRvClick(a,el){const R=MSV.review;
 if(a==='rv-start'){msRvStart({...R.cfg,ids:null,mistakes:false});return true}
 if(a==='rv-start-mist'){msRvStart({...R.cfg,ids:null,mistakes:true,mode:R.cfg.mode});return true}
 if(a==='rv-again'){msRvStart(R.cfg);return true}
 if(a==='rv-stop'){if(R.stats.n===0||confirm(msT('rv.confirm_stop'))){MSV.review=null;msRender()}return true}
 if(a==='rv-reveal'){if(R.card){const c=R.queue[R.idx];if(c.mode==='zh-sv')msRvCheck();else{R.card.shown=true;msRender()}}return true}
 if(a==='rv-check'){msRvCheck();return true}
 if(a==='rv-grade'){msRvGrade(Number(el.dataset.g));return true}
 if(a==='rv-speak'||a==='rv-slow'){const c=R.queue[R.idx],it=msFind(c.type,c.id);msSpeak(it.swedish,a==='rv-slow'?.55:.9);return true}
 if(a==='rv-pick'){const c=R.queue[R.idx],it=msFind(c.type,c.id),i=Number(el.dataset.i);if(R.card.pick)return true;R.card.pick={i,ok:R.card.opts[i]===(it.chinese||it.english)};msRender();return true}
 return false}
function msRvKey(e){if(current!=='ms-review'||!MSV.review||MSV.review.phase!=='run')return;const R=MSV.review,c=R.queue[R.idx];if(!c)return;const tag=(e.target.tagName||'').toLowerCase();
 if(tag==='input'||tag==='textarea'){if(e.key==='Enter'&&!e.shiftKey&&e.target.id==='rvIn'&&!R.card.chk&&!R.card.shown&&c.mode!=='zh-sv'&&(c.mode==='spell'||c.mode==='dictation')){e.preventDefault();msRvCheck()}return}
 if(tag==='select'||tag==='button'&&(e.key==='Enter'||e.key===' '))return;
 if(e.key>='1'&&e.key<='4'){msRvGrade(Number(e.key)-1);return}
 if((e.key===' '||e.key==='Enter')&&R.card&&!(R.card.shown||R.card.chk||R.card.pick)&&!['spell','dictation','listen'].includes(c.mode)){e.preventDefault();R.card.shown=true;msRender()}}
function msRvChange(el){const R=MSV.review;if(!R||R.phase!=='config')return;const k=el.dataset.rvc,c=R.cfg;
 if(k==='t-vocab'||k==='t-sent'){const t=k.slice(2);c.types=c.types.filter(x=>x!==t);if(el.checked)c.types.push(t)}else if(k==='max'||k==='newLimit')c[k]=Math.max(k==='max'?1:0,Math.min(500,Number(el.value)||0));else c[k]=el.value;msRender()}
/* ---------- 错题本 ---------- */
function msMistakeRows(){return msItemsOf(['vocab','sent']).filter(e=>msIsMistake(e.rev)).map(e=>({...e,last:[...e.rev.review_history].reverse().find(h=>h.grade===0)})).sort((a,b)=>(b.last?b.last.at:'').localeCompare(a.last?a.last.at:''))}
function msMistakesPage(){const rows=msMistakeRows();return msPageHead(msT('nav.mistakes'),esc(msT('mk.sub')),rows.length?`<div class="ms-actions"><button class="btn primary" data-ms="mk-practice">${esc(msT('rv.start_mist'))}</button></div>`:'')+(rows.length?`<ul class="ms-list">${rows.map(e=>`<li class="ms-row"><div class="ms-main"><div class="ms-head"><b lang="${MS_P.id}" class="ms-sv">${esc(e.item.swedish)}</b>${msChip(msT(e.type==='vocab'?'nav.vocab':'nav.sent'))}<button class="ms-ico" data-ms="speak-m" data-type="${e.type}" data-id="${esc(e.item.id)}" aria-label="${esc(msT('ui.speak'))}">🔊</button></div><div class="ms-mean">${[e.item.chinese,e.item.english].filter(Boolean).map(esc).join(' · ')}</div><div class="ms-chips">${msChip(msT('mk.wrong',e.rev.lapse_count),'st-new')}${e.last?`<span class="ms-sub">${esc(msT('mk.last',e.last.date))}</span>`:''}</div></div><div class="ms-act"><button class="btn" data-ms="mk-clear" data-type="${e.type}" data-id="${esc(e.item.id)}">${esc(msT('mk.clear'))}</button></div></li>`).join('')}</ul>`:`<div class="empty ms-empty">${esc(msT('mk.empty'))}</div>`)+'</div>'}
