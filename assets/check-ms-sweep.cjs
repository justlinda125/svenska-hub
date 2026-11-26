const assert=require('assert');const {load,ctl,errors}=require('./test-helpers.cjs');
(async()=>{
const dom=load({hash:'#category/ms-dash'}),c=ctl(dom),{w}=c;
const A=(t,o)=>w.msAdd(t,o).item;
const v=[A('vocab',{swedish:'bok',chinese:'书',english:'book',part_of_speech:'noun',gender:'en',inflections:'boken',example:'Jag läser.',level:'A1',topic:'school'}),A('vocab',{swedish:'hus',chinese:'房子',english:'house',level:'A2',topic:'home'}),A('vocab',{swedish:'katt',chinese:'猫',english:'cat',level:'A1',topic:'animals'}),A('vocab',{swedish:'hund',chinese:'狗',english:'dog',level:'A1',topic:'animals'})];
A('sent',{swedish:'Jag heter Anna.',chinese:'我叫安娜。',english:'My name is Anna.',grammar:'heter',level:'A1',topic:'greet'});A('sent',{swedish:'Hej då!',chinese:'再见!',level:'A1'});
const art=A('art',{title:'Fika',swedish:'Ett.\n\nTvå.',chinese:'一。\n\n二。',english:'One.\n\nTwo.',level:'A2',topic:'culture',source_url:'https://example.com/x'});
w.msGrade('vocab',v[0].id,2,{ms:2000});w.msGrade('vocab',v[1].id,0,{ms:2000});w.msGrade('vocab',v[1].id,0,{ms:2000});w.msGrade('vocab',v[2].id,3,{});w.msReadSession(art.id,200,0,1);w.msReadFinish(art.id,2);
const LEAK=/\b(nav|ui|f|st|stt|tk|rv|rd|dt|set|mk|md|gr|as|so|val|dash|sp|err)\.[A-Za-z_][A-Za-z_\-]*/;
const check=(label)=>{const t=c.$('#content').textContent+' '+c.$$('#content [placeholder],#content [aria-label],#content [title]').map(e=>(e.getAttribute('placeholder')||'')+' '+(e.getAttribute('aria-label')||'')+' '+(e.getAttribute('title')||'')).join(' ')+' '+c.$('#nav').textContent;const m=t.match(LEAK);assert(!m,label+': untranslated key shown: '+(m&&m[0]));assert(!/undefined|NaN|\[object/.test(t),label+': bad text '+(t.match(/undefined|NaN|\[object[^\]]*\]/)||[''])[0])};
let pages=0;
for(const lang of ['zh','sv','en']){w.eval(`MS.settings.lang='${lang}'`);
 for(const r of ['ms-dash','ms-vocab','ms-sent','ms-art','ms-daily','ms-review','ms-mistakes','ms-stats','ms-data','ms-settings','home']){w.go(r);check(lang+' '+r);pages++}
 // 表单、批量栏、阅读器、对话框、导入预览与结果
 w.go('ms-vocab');c.click('[data-ms="new"]');check(lang+' form');c.click('[data-ms="cancel"]');c.click('[data-ms="sel-all"]');check(lang+' bulk');
 w.go('ms-art');w.eval(`MSV.art.read='${art.id}'`);w.go('ms-art');check(lang+' reader');['sv','sv-zh','sv-en','all'].forEach(k=>{c.click(`[data-ms="rd-view"][data-k="${k}"]`);check(lang+' reader '+k)});w.msOpenDlg('vocab','Ett',0);check(lang+' dlg');w.msOpenDlg('sent','Ett',0);check(lang+' dlg sent');w.eval('MSV.art.read=null;MSV.art.dlg=null');
 w.go('ms-data');for(const k of ['vocab','sent','art']){c.click(`[data-ms="dt-type"][data-k="${k}"]`);c.$('#msPaste').value=w.msTemplateCsv(k)+'\n,x,,,\n';c.click('[data-ms="dt-paste"]');check(lang+' preview '+k);c.click('[data-ms="dt-import"]');check(lang+' result '+k)}
 c.click('[data-ms="dt-undo"]');
 // 所有复习模式
 for(const mode of ['mixed','sv-zh','zh-sv','en-sv','spell','listen','dictation','shadow']){w.eval('MSV.review=null');w.go('ms-review');c.fill('[data-rvc="mode"]',mode);c.fill('[data-rvc="scope"]','all');if(!c.$('[data-ms="rv-start"]').disabled){c.click('[data-ms="rv-start"]');check(lang+' review '+mode);const rv=c.$('[data-ms="rv-reveal"]'),ck=c.$('[data-ms="rv-check"]'),pk=c.$('[data-ms="rv-pick"]');if(rv)rv.click();else if(ck){c.fill('#rvIn','fel');ck.click()}else if(pk)pk.click();check(lang+' review '+mode+' answered');pages++}}
 w.eval('MSV.review=null');
}
assert(pages>=50,'swept '+pages+' views');assert.deepEqual(errors,[]);
console.log('PASS ms-sweep: '+pages+' views/states × 3 languages render with no untranslated keys, undefined or NaN');
dom.window.close()})().catch(e=>{console.error(e);process.exit(1)});
