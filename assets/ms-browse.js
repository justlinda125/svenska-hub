/* 逐个细看:按当前筛选/排序逐条全屏浏览,所有字段完整展开(词源、详解、关联词、备注),← → 或滑动切换。 */
Object.assign(MS_I18N,{
'br.browse':['逐个细看','Granska en i taget','Study one by one'],
'br.expand':['展开全部详解','Visa alla detaljer','Expand all details'],'br.collapse':['收起全部详解','Dölj alla detaljer','Collapse all details'],
'br.back':['返回列表','Tillbaka till listan','Back to list'],'br.prev':['上一个','Föregående','Previous'],'br.next':['下一个','Nästa','Next'],
'br.pos':['{0} / {1}','{0} / {1}','{0} / {1}'],'br.tip':['← → 切换 · Esc 返回列表 · 手机可左右滑动','← → bläddra · Esc tillbaka · svep på mobil','← → to move · Esc to go back · swipe on phones'],
'br.empty':['没有可浏览的内容(检查筛选条件)','Inget att visa (kontrollera filtren)','Nothing to browse (check the filters)'],
'br.infl':['变形','Böjning','Forms'],'br.ex':['例句','Exempel','Example'],'br.notes':['备注','Anteckningar','Notes'],'br.gram':['语法点','Grammatik','Grammar'],
'br.open':['细看这一条','Granska denna','Study this one']});
function msBrowseBtns(type){const S=MSV[type];return `<button class="btn" data-ms="browse">📖 ${esc(msT('br.browse'))}</button>`+(type==='vocab'?`<button class="btn" data-ms="open-all">${esc(msT(S.open?'br.collapse':'br.expand'))}</button>`+msLessonBtn():'')}
function msBrowseIds(type){const S=MSV[type];if(!S.browse)return [];return S.browse.ids.filter(id=>MS[type].some(x=>x.id===id))}
function msBrowseItemHTML(type,it){const st=msStatus(msRev(type,it.id));const chips=`<div class="ms-chips">${type==='vocab'?msChip(it.gender,'g')+msChip(it.part_of_speech):''}${msChip(it.level,'lv')}${msChip(it.topic)}${msChip(msStatusLabel(st),'st-'+st)}</div>`;
 const sec=(k,h)=>h?`<div class="br-sec"><b>${esc(msT(k))}</b>${h}</div>`:'';
 const fav=type==='sent'?`<button class="ms-ico ${it.favorite?'on':''}" data-ms="fav-br" data-id="${esc(it.id)}" aria-pressed="${!!it.favorite}">${it.favorite?'★':'☆'}</button>`:'';
 let h=`<div class="br-head"><b lang="${MS_P.id}" class="br-word ${type==='sent'?'br-sent':''}">${esc(it.swedish)}</b>${type==='vocab'?msPhonetic(it):''}<button class="ms-ico" data-ms="speak" data-id="${esc(it.id)}" aria-label="${esc(msT('ui.speak'))}">🔊</button>${fav}</div>${chips}`;
 h+=`<div class="br-mean">${[it.chinese,it.english].filter(Boolean).map(esc).join('<br>')}</div>`;
 if(type==='vocab'){h+=sec('br.infl',it.inflections?`<div lang="${MS_P.id}">${esc(it.inflections)}</div>`:'');
  h+=sec('br.ex',it.example?`<div class="ms-ex" lang="${MS_P.id}">${esc(it.example)}</div>${it.example_chinese?`<div class="ms-sub">${esc(it.example_chinese)}</div>`:''}${it.example_english?`<div class="ms-sub" lang="${MS_P.id==='en'?'sv':'en'}">${esc(it.example_english)}</div>`:''}`:'');
  h+=sec('br.notes',it.notes?`<div>${esc(it.notes)}</div>`:'');
  h+=it.etymology?`<div class="rc-sec"><b>${esc(msT('ui.ety'))}</b>${msRich(it.etymology)}</div>`:'';h+=it.detail?`<div class="rc-sec">${msRich(it.detail)}</div>`:'';h+=it.related?`<div class="rc-sec"><b>${esc(msT('ui.rel'))}</b>${msRich(it.related)}</div>`:''}
 else{h+=sec('br.gram',it.grammar?`<div>${esc(it.grammar)}</div>`:'');h+=sec('br.notes',it.notes?`<div>${esc(it.notes)}</div>`:'')}
 return `<div class="br-card">${h}</div>`}
function msBrowsePage(type){const S=MSV[type],ids=msBrowseIds(type);if(!ids.length){S.browse=null;return `<div class="panel"><div class="empty ms-empty">${esc(msT('br.empty'))}</div><div class="ms-actions"><button class="btn" data-ms="br-close">${esc(msT('br.back'))}</button></div></div>`}
 S.browse.i=Math.max(0,Math.min(S.browse.i,ids.length-1));const i=S.browse.i,it=MS[type].find(x=>x.id===ids[i]);
 const nav=`<button class="btn" data-ms="br-prev" ${i===0?'disabled':''}>‹ ${esc(msT('br.prev'))}</button><span class="br-pos">${esc(msT('br.pos',i+1,ids.length))}</span><button class="btn primary" data-ms="br-next" ${i===ids.length-1?'disabled':''}>${esc(msT('br.next'))} ›</button>`;
 return `<div class="br-bar"><button class="btn" data-ms="br-close">← ${esc(msT('br.back'))}</button><div class="br-nav">${nav}</div></div>`+msBrowseItemHTML(type,it)+`<div class="br-nav br-nav-b">${nav}<button class="btn" data-ms="br-edit" data-id="${esc(it.id)}">${esc(msT('ui.edit'))}</button></div><p class="ms-sub br-tip">${esc(msT('br.tip'))}</p>`}
function msBrowseAction(type,a,el){const S=MSV[type];
 if(a==='browse'){const ids=msRows(type).map(r=>r.item.id),id=el&&el.dataset.id;S.browse={ids,i:id?Math.max(0,ids.indexOf(id)):0}}
 else if(a==='open-all'){S.open=!S.open}
 else if(a==='br-close'){S.browse=null}
 else if(a==='br-prev'&&S.browse){S.browse.i--}
 else if(a==='br-next'&&S.browse){S.browse.i++}
 else if(a==='br-edit'){S.browse=null;S.edit=el.dataset.id;S.msg=''}
 else if(a==='fav-br'){const it=MS.sent.find(x=>x.id===el.dataset.id);if(it)msUpdate('sent',it.id,{favorite:!it.favorite})}
 msRender();if(a.startsWith('br-')||a==='browse'){try{window.scrollTo(0,0)}catch{}}}
function msBrowseActive(){try{const t=msTypeOf();return t&&t!=='art'&&MSV[t]&&MSV[t].browse?t:null}catch{return null}}
if(typeof document!=='undefined'){
 document.addEventListener('keydown',e=>{const t=msBrowseActive();if(!t||e.ctrlKey||e.metaKey||e.altKey)return;const tg=e.target&&e.target.tagName;if(/INPUT|TEXTAREA|SELECT/.test(tg||''))return;
  if(e.key==='ArrowRight')msBrowseAction(t,'br-next');else if(e.key==='ArrowLeft')msBrowseAction(t,'br-prev');else if(e.key==='Escape')msBrowseAction(t,'br-close')});
 let sx=0,sy=0,ok=false;document.addEventListener('touchstart',e=>{const t=e.touches&&e.touches[0];ok=!!(t&&msBrowseActive()&&!(e.target.closest&&e.target.closest('.rc-tbl,input,textarea,select')));if(ok){sx=t.clientX;sy=t.clientY}},{passive:true});
 document.addEventListener('touchend',e=>{if(!ok)return;ok=false;const t=e.changedTouches&&e.changedTouches[0],ty=msBrowseActive();if(!t||!ty)return;const dx=t.clientX-sx,dy=t.clientY-sy;if(Math.abs(dx)>70&&Math.abs(dy)<50)msBrowseAction(ty,dx<0?'br-next':'br-prev')},{passive:true})}
