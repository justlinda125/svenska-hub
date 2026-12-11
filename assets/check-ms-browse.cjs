const assert=require('assert');const {load,ctl}=require('./test-helpers.cjs');
const c=ctl(load({hash:'#category/ms-dash'})),{w}=c,doc=w.document;
const clickMs=(a,id)=>{const el=doc.querySelector('#content [data-ms="'+a+'"]'+(id?'[data-id="'+id+'"]':''));assert(el,'button '+a);el.click()};
for(let i=1;i<=3;i++)w.msAdd('vocab',{swedish:'ord'+i,chinese:'词'+i,english:'word'+i,part_of_speech:'noun',inflections:'ord'+i+'s',example:'Ex '+i+'.',example_chinese:'例'+i,etymology:'词源'+i,detail:'**详'+i+'**\n\n| a | b |\n| --- | --- |\n| 1 | 2 |',related:'rel'+i+'(关联)',notes:'备注'+i,level:'B1',topic:'t'});
w.msAdd('sent',{swedish:'Hej hej.',chinese:'你好',english:'Hi',grammar:'问候语',notes:'sn'});
w.go('ms-vocab');
// list: collapsed by default, expand-all opens every details
assert(doc.querySelectorAll('#content details.ms-more[open]').length===0);
clickMs('open-all');assert.equal(doc.querySelectorAll('#content details.ms-more[open]').length,3,'expand all');clickMs('open-all');assert.equal(doc.querySelectorAll('#content details.ms-more[open]').length,0);
// browse from the top, everything shown
clickMs('browse');let t=doc.getElementById('content').textContent;assert(/1 \/ 3/.test(t),t.slice(0,80));
for(const s of ['词源','关联','备注','例','ord'])assert(t.includes(s),s);assert(doc.querySelector('#content table'),'detail table rendered open');assert(!doc.querySelector('#content details.ms-more'),'no collapsed box in browse');
const first=doc.querySelector('.br-word').textContent;
assert(doc.querySelector('[data-ms="br-prev"]').disabled,'prev disabled at start');
clickMs('br-next');assert(/2 \/ 3/.test(doc.getElementById('content').textContent));assert.notEqual(doc.querySelector('.br-word').textContent,first);
// keyboard
doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));assert(/3 \/ 3/.test(doc.getElementById('content').textContent));
doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));assert(/3 \/ 3/.test(doc.getElementById('content').textContent),'stays at last');
assert(doc.querySelector('[data-ms="br-next"]').disabled);
doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));assert(/2 \/ 3/.test(doc.getElementById('content').textContent));
// edit leaves browse, close returns to list
clickMs('br-edit');assert(doc.querySelector('.ms-form'),'edit form');
w.eval('MSV.vocab.edit=null');w.msRender();
clickMs('browse');doc.dispatchEvent(new w.KeyboardEvent('keydown',{key:'Escape',bubbles:true}));assert(doc.querySelector('.ms-list'),'back to list');
// start from a row's own 📖 button, respects the search filter
w.eval('MSV.vocab.q="ord3"');w.msRender();const rid=doc.querySelector('[data-ms="browse"][data-id]').dataset.id;doc.querySelector('[data-ms="browse"][data-id]').click();
assert(/1 \/ 1/.test(doc.getElementById('content').textContent)&&doc.querySelector('.br-word').textContent==='ord3','filtered browse');
// delete while browsing is safe
w.msRemove('vocab',[rid]);w.msRender();assert(doc.querySelector('.ms-empty'),'empty browse handled');clickMs('br-close');w.eval('MSV.vocab.q=""');
// sentences
w.go('ms-sent');clickMs('browse');t=doc.getElementById('content').textContent;assert(t.includes('Hej hej.')&&t.includes('问候语')&&t.includes('sn'));
// 3 languages, no raw keys
for(const l of ['zh','sv','en']){w.eval('MS.settings.lang="'+l+'"');w.msRender();assert(!/\bbr\.[a-z]+/.test(doc.getElementById('content').textContent),l)}
console.log('PASS ms-browse: expand-all, one-by-one full view (etymology/detail table/related/notes), prev/next bounds, keyboard, edit/close, row start + filter, delete safe, sentences, 3 languages');process.exit(0)
