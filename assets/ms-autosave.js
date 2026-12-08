/* 自动保存到文件(Chrome / Edge):每次修改后把完整备份写入你选的 JSON 文件。浏览器清理数据后可从该文件恢复。 */
Object.assign(MS_I18N,{
'as.title':['自动保存到文件','Spara automatiskt till fil','Auto-save to a file'],
'as.desc':['浏览器的存储可能在关闭浏览器、清理数据或换文件位置后丢失。选一个文件(建议放在 OneDrive / 网盘文件夹里),之后每次修改都会自动写入该文件。','Webbläsarens lagring kan försvinna. Välj en fil så sparas allt automatiskt dit efter varje ändring.','Browser storage can be lost when it is cleared or the page moves. Pick a file and every change is written to it automatically.'],
'as.nosupport':['当前浏览器不能自动保存到文件。请用电脑上的 Chrome 或 Edge;否则请定期点“保存备份文件”。','Den här webbläsaren kan inte spara till fil automatiskt. Använd Chrome eller Edge, eller spara säkerhetskopior manuellt.','This browser cannot auto-save to a file. Use Chrome or Edge on a computer, or save backups manually.'],
'as.choose':['选择保存文件','Välj fil','Choose file'],
'as.ok':['已自动保存到 {0}','Sparas automatiskt till {0}','Auto-saving to {0}'],
'as.last':['上次保存 {0}','Senast sparad {0}','Last saved {0}'],
'as.now':['立即保存','Spara nu','Save now'],'as.change':['更换文件','Byt fil','Change file'],'as.stop':['停止','Stoppa','Stop'],
'as.needperm':['浏览器重启后需要你确认一次,才能继续自动保存到 {0}。','Bekräfta en gång för att fortsätta spara till {0}.','Confirm once to continue auto-saving to {0}.'],
'as.grant':['继续自动保存','Fortsätt','Continue auto-saving'],
'as.restorable':['文件 {0} 里的数据比当前多({1} 条,当前 {2} 条)。当前浏览器里的数据可能已丢失。','Filen {0} innehåller mer data ({1} mot {2}).','The file {0} holds more data than now ({1} vs {2} items).'],
'as.restore':['从文件恢复','Återställ från filen','Restore from the file'],'as.overwrite':['用当前数据覆盖文件','Skriv över filen','Overwrite the file with current data'],
'as.err':['自动保存失败:{0}','Det gick inte att spara: {0}','Auto-save failed: {0}'],'as.retry':['重试','Försök igen','Retry'],
'as.restored':['已从文件恢复','Återställt från filen','Restored from the file'],
'as.persist_on':['浏览器已允许持久存储。','Beständig lagring är tillåten.','Persistent storage is allowed.'],
'as.persist_off':['浏览器没有承诺持久存储,数据可能被清理。','Webbläsaren garanterar inte beständig lagring.','The browser does not guarantee persistent storage.'],
'as.open':['选择已有备份文件并恢复','Välj en befintlig kopia och återställ','Pick an existing backup file and restore'],'as.openhint':['词库是空的?如果你之前保存过备份文件(自动保存文件或 JSON 备份),选它就能恢复。','Tomt? Välj en tidigare sparad fil för att återställa.','Empty? Pick a file you saved earlier to restore it.'],'as.badfile':['这个文件不是有效的备份:{0}','Filen är inte en giltig kopia: {0}','This file is not a valid backup: {0}'],
'as.nudge':['还没有开启自动保存。','Automatisk sparning är inte på.','Auto-save is not on yet.']});
const MSAS={ok:typeof window!=='undefined'&&typeof window.showSaveFilePicker==='function',canOpen:typeof window!=='undefined'&&typeof window.showOpenFilePicker==='function',h:null,state:'off',name:'',last:null,err:'',timer:null,persist:null,file:null,mem:null};
function msAsIdb(){return new Promise((res,rej)=>{if(typeof indexedDB==='undefined')return rej(new Error('no idb'));const r=indexedDB.open(MS_P.pfx+'auto',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function msAsGet(){try{const db=await msAsIdb();return await new Promise(res=>{const q=db.transaction('kv').objectStore('kv').get('h');q.onsuccess=()=>res(q.result||null);q.onerror=()=>res(null)})}catch{return MSAS.mem}}
async function msAsPut(h){MSAS.mem=h;try{const db=await msAsIdb();await new Promise((res,rej)=>{const tx=db.transaction('kv','readwrite');h?tx.objectStore('kv').put(h,'h'):tx.objectStore('kv').delete('h');tx.oncomplete=res;tx.onerror=()=>rej(tx.error)})}catch{}}
const msAsCount=b=>b?((b.vocab||[]).length+(b.sent||[]).length+(b.art||[]).length):0;
const msAsLocal=()=>MS.vocab.length+MS.sent.length+MS.art.length;
function msAsPayload(){return JSON.stringify({format:MS_P.id==='en'?'min-english-v1':'min-svenska-autosave-v1',saved_at:new Date().toISOString(),min_svenska:msBackup()},null,2)}
async function msAsWrite(){const h=MSAS.h;if(!h||MSAS.state==='restorable')return false;try{const w=await h.createWritable();await w.write(msAsPayload());await w.close();MSAS.state='ok';MSAS.last=new Date();MSAS.err='';msAsRefresh();return true}catch(e){MSAS.state='err';MSAS.err=String(e&&e.message||e);msAsRefresh();return false}}
async function msAsCheck(){const h=MSAS.h;try{const txt=await(await h.getFile()).text();let d=null;try{d=JSON.parse(txt)}catch{}
 const fc=d&&d.min_svenska&&typeof d.min_svenska==='object'?msAsCount(d.min_svenska):0;
 if(fc>0&&fc>msAsLocal()){MSAS.state='restorable';MSAS.file=d;msAsRefresh();return 'restorable'}}catch(e){MSAS.state='err';MSAS.err=String(e&&e.message||e);msAsRefresh();return 'err'}
 MSAS.state='ok';await msAsWrite();return MSAS.state}
function msAutoSchedule(){if(MSAS.state!=='ok'||!MSAS.h)return;clearTimeout(MSAS.timer);MSAS.timer=setTimeout(msAsWrite,1200)}
async function msAsChoose(){try{const h=await window.showSaveFilePicker({suggestedName:MS_P.id==='en'?'min-english-autosave.json':'min-svenska-autosave.json',types:[{description:'JSON',accept:{'application/json':['.json']}}]});await msAsPut(h);MSAS.h=h;MSAS.name=h.name;await msAsCheck()}catch(e){if(!e||e.name!=='AbortError'){MSAS.state='err';MSAS.err=String(e&&e.message||e)}}msAsRefresh()}
async function msAsOpen(){try{const [h]=await window.showOpenFilePicker({multiple:false,types:[{description:'JSON',accept:{'application/json':['.json']}}]});const d=JSON.parse(await(await h.getFile()).text());
 const b=d&&d.min_svenska&&typeof d.min_svenska==='object'?d.min_svenska:(d&&Array.isArray(d.vocab)?d:null);if(!b)throw new Error('no data');msRestore(b);toast(msT('as.restored'));
 const own=d&&(d.format==='min-svenska-autosave-v1'||d.format==='min-english-v1');
 if(own){await msAsPut(h);MSAS.h=h;MSAS.name=h.name;MSAS.file=null;let p='prompt';try{p=await h.requestPermission({mode:'readwrite'})}catch{}if(p==='granted'){MSAS.state='ok';await msAsWrite()}else MSAS.state='needperm'}
 render()}catch(e){if(!e||e.name!=='AbortError'){MSAS.state='err';MSAS.err=msT('as.badfile',String(e&&e.message||e));msAsRefresh()}}}
async function msAsGrant(){try{const p=await MSAS.h.requestPermission({mode:'readwrite'});if(p==='granted')await msAsCheck()}catch(e){MSAS.err=String(e&&e.message||e);MSAS.state='err'}msAsRefresh()}
async function msAsStop(){clearTimeout(MSAS.timer);await msAsPut(null);MSAS.h=null;MSAS.name='';MSAS.state='off';MSAS.file=null;msAsRefresh()}
async function msAsInit(){try{if(navigator.storage&&navigator.storage.persisted){MSAS.persist=(await navigator.storage.persisted())||(navigator.storage.persist?await navigator.storage.persist():false)}}catch{}
 if(!MSAS.ok)return msAsRefresh();const h=await msAsGet();if(!h)return msAsRefresh();MSAS.h=h;MSAS.name=h.name;let p='prompt';try{p=await h.queryPermission({mode:'readwrite'})}catch{}
 if(p==='granted')await msAsCheck();else{MSAS.state='needperm'}msAsRefresh()}
function msAutoPanelHTML(compact){const S=MSAS.state,n=esc(MSAS.name);let body='';
 if(!MSAS.ok)body=`<p class="ms-warn">${esc(msT('as.nosupport'))}</p>`;
 else if(S==='off')body=(msAsLocal()?'':`<p class="ms-warn">${esc(msT('as.openhint'))}</p>`)+`<div class="ms-actions">${MSAS.canOpen?`<button class="btn primary" data-ms="auto-open">${esc(msT('as.open'))}</button>`:''}<button class="btn ${MSAS.canOpen?'':'primary'}" data-ms="auto-choose">${esc(msT('as.choose'))}</button></div>`;
 else if(S==='needperm')body=`<p class="ms-warn">${esc(msT('as.needperm',MSAS.name))}</p><div class="ms-actions"><button class="btn primary" data-ms="auto-grant">${esc(msT('as.grant'))}</button><button class="btn" data-ms="auto-stop">${esc(msT('as.stop'))}</button></div>`;
 else if(S==='restorable')body=`<p class="ms-warn">${esc(msT('as.restorable',MSAS.name,msAsCount(MSAS.file&&MSAS.file.min_svenska),msAsLocal()))}</p><div class="ms-actions"><button class="btn primary" data-ms="auto-restore">${esc(msT('as.restore'))}</button><button class="btn" data-ms="auto-overwrite">${esc(msT('as.overwrite'))}</button></div>`;
 else if(S==='err')body=`<p class="ms-err">${esc(msT('as.err',MSAS.err))}</p><div class="ms-actions"><button class="btn" data-ms="auto-now">${esc(msT('as.retry'))}</button><button class="btn" data-ms="auto-choose">${esc(msT('as.change'))}</button></div>`;
 else body=`<p class="ms-sub">${esc(msT('as.ok',MSAS.name))}${MSAS.last?' · '+esc(msT('as.last',MSAS.last.toTimeString().slice(0,8))):''}</p><div class="ms-actions"><button class="btn" data-ms="auto-now">${esc(msT('as.now'))}</button><button class="btn" data-ms="auto-choose">${esc(msT('as.change'))}</button><button class="btn" data-ms="auto-stop">${esc(msT('as.stop'))}</button></div>`;
 if(compact&&(S==='ok'||(S==='off'&&!MSAS.ok)))return '<div id="msAuto" data-compact="1" hidden></div>';
 return `<div class="panel ms-auto" id="msAuto" data-compact="${compact?1:0}"><h2>${esc(msT('as.title'))}</h2>${compact?'':`<p class="ms-sub">${esc(msT('as.desc'))}</p>`}${body}${compact?'':`<p class="ms-sub">${esc(msT(MSAS.persist?'as.persist_on':'as.persist_off'))}</p>`}</div>`}
function msAsRefresh(){const p=document.getElementById('msAuto');if(p)p.outerHTML=msAutoPanelHTML(p.dataset.compact==='1')}
function msAutoAction(a){if(a==='auto-choose')msAsChoose();else if(a==='auto-open')msAsOpen();else if(a==='auto-grant')msAsGrant();else if(a==='auto-stop')msAsStop();else if(a==='auto-now'){MSAS.state=MSAS.h?'ok':MSAS.state;msAsCheck()}
 else if(a==='auto-restore'&&MSAS.file){try{msRestore(MSAS.file.min_svenska);MSAS.state='ok';MSAS.file=null;toast(msT('as.restored'));msAsWrite();render()}catch(e){MSAS.err=String(e&&e.message||e);MSAS.state='err';msAsRefresh()}}
 else if(a==='auto-overwrite'){MSAS.state='ok';MSAS.file=null;msAsWrite()}}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&MSAS.state==='ok'&&MSAS.h){clearTimeout(MSAS.timer);msAsWrite()}});
if(typeof navigator!=='undefined')msAsInit();
