const assert=require('assert');const {load,ctl,errors}=require('./test-helpers.cjs');
(async()=>{
const dom=load({hash:'#category/ms-art',before:w=>{
 w.eval(`window.Audio=class extends EventTarget{constructor(){super();this.paused=true;this.currentTime=0;this.duration=60;this.playbackRate=1;this.loop=false;this.src=''}
 play(){this.paused=false;this.dispatchEvent(new Event('play'));return Promise.resolve()}pause(){this.paused=true;this.dispatchEvent(new Event('pause'))}removeAttribute(){this.src=''}load(){}}`);
 w.URL.createObjectURL=()=>'blob:fake';w.URL.revokeObjectURL=()=>{}}}),c=ctl(dom),{w}=c;
const art=w.msAdd('art',{title:'8 Sidor',swedish:'Ett.\n\nTvå.',level:'A2',topic:'news'}).item;
w.eval(`MSV.art.read='${art.id}'`);w.go('ms-art');
assert(c.$('#msAud [data-au="file"]'),'file picker shown');assert(!c.$('[data-ms="rd-au-play"]'),'no controls before a file is chosen');
const pick=(name,type)=>{const i=c.$('#msAud [data-au="file"]');Object.defineProperty(i,'files',{value:[new w.File(['x'],name,{type})],configurable:true});i.dispatchEvent(new w.Event('change',{bubbles:true}))};
pick('notes.txt','text/plain');assert.equal(w.eval('MSA.id'),null,'non-audio rejected');
pick('nyheter.mp3','audio/mpeg');assert.equal(w.eval('MSA.id'),art.id);assert(c.$('[data-ms="rd-au-play"]'),'controls shown');
assert.equal(c.ms().reading[art.id].audio.name,'nyheter.mp3');
const au=()=>w.eval('MSA.el');
c.click('[data-ms="rd-au-play"]');assert.equal(au().paused,false);assert(/⏸/.test(c.$('[data-ms="rd-au-play"]').textContent),'shows pause');
c.fill('[data-au="speed"]','0.75');assert.equal(au().playbackRate,0.75);assert.equal(c.ls('minsv_reading')[art.id].audio.speed,0.75,'speed persisted');
const lp=c.$('[data-au="loop"]');lp.checked=true;lp.dispatchEvent(new w.Event('change',{bubbles:true}));assert.equal(au().loop,true);
au().currentTime=10;c.click('[data-ms="rd-au-a"]');au().currentTime=20;c.click('[data-ms="rd-au-b"]');
assert.deepEqual([w.eval('MSA.a'),w.eval('MSA.b')],[10,20]);assert.equal(au().currentTime,10,'jumps back to A after setting B');
au().currentTime=20.4;au().dispatchEvent(new w.Event('timeupdate'));assert.equal(au().currentTime,10,'A-B loop wraps');
au().currentTime=15;au().dispatchEvent(new w.Event('timeupdate'));assert.equal(au().currentTime,15,'inside the loop untouched');
c.click('[data-ms="rd-au-fwd"]');assert.equal(au().currentTime,10,'+5 s reaching B wraps to A');c.click('[data-ms="rd-au-back"]');assert.equal(au().currentTime,5);
c.click('[data-ms="rd-au-clear"]');assert.equal(w.eval('MSA.a'),null);au().currentTime=30;au().dispatchEvent(new w.Event('timeupdate'));assert.equal(au().currentTime,30,'no wrap after clear');
const sk=c.$('#msAudSeek');sk.value='42';sk.dispatchEvent(new w.Event('input',{bubbles:true}));assert.equal(au().currentTime,42,'seek');
// 整页重绘(记录进度)后,播放对象与状态保持
const same=au();c.click('[data-ms="rd-mark"]');assert.strictEqual(au(),same);assert.equal(same.paused,false);assert(c.$('[data-ms="rd-au-play"]'),'panel survives re-render');
c.click('[data-ms="rd-au-play"]');assert.equal(same.paused,true);
// 只保存文件名与速度,不保存音频
const raw=w.localStorage.getItem('minsv_reading');assert(!/blob:|base64/.test(raw));
// 备份包含文件名
const bk=JSON.parse(JSON.stringify(w.msBackup()));assert.equal(bk.reading[art.id].audio.name,'nyheter.mp3');
// 返回后停止并解除;再次进入提示重新选择
c.click('[data-ms="rd-back"]');assert.equal(w.eval('MSA.id'),null);assert.equal(same.paused,true);
w.eval(`MSV.art.read='${art.id}'`);w.go('ms-art');assert(/nyheter\.mp3/.test(c.$('#msAud').textContent),'shows last bound name');assert(c.$('#msAud [data-au="file"]'));
// 换文件、取消绑定
pick('b.m4a','audio/mp4');assert(c.$('[data-ms="rd-au-close"]'));c.click('[data-ms="rd-au-close"]');assert.equal(w.eval('MSA.id'),null);assert(c.$('#msAud [data-au="file"]'));
// 三种语言都完整
for(const l of ['zh','sv','en']){w.eval(`MS.settings.lang='${l}'`);pick('c.ogg','audio/ogg');w.msRender();assert(!/\bau\.[a-z]+/.test(c.$('#msAud').textContent),'untranslated au key in '+l);c.click('[data-ms="rd-au-close"]')}
assert.deepEqual(errors,[]);console.log('PASS ms-audio: local file bind (name only), play/pause, speed persisted, loop, A-B loop, seek, ±5s, survives re-render, stops on leaving, backup keeps name, 3 languages');
dom.window.close()})().catch(e=>{console.error(e);process.exit(1)});
