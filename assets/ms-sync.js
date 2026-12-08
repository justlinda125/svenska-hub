/* 云同步(GitHub 私有 Gist):手机和电脑用同一个网址,数据合并后存在你自己的私有 Gist 里。令牌只存在本浏览器,不进入备份。 */
Object.assign(MS_I18N,{
'sy.title':['云同步(GitHub Gist)','Molnsynk (GitHub Gist)','Cloud sync (GitHub Gist)'],
'sy.desc':['手机和电脑都连上同一个 GitHub 账号后,词库会自动合并同步。数据存在你自己的私有 Gist 里,别人看不到。','Ordlistan synkas mellan dator och mobil via en privat Gist på ditt GitHub-konto.','Your library is merged between computer and phone through a private Gist on your own GitHub account.'],
'sy.steps':['1) 点下面的链接,生成一个只勾选 gist 权限的令牌(Generate token)。2) 复制令牌,粘贴到下面,点“连接”。每台设备做一次。','1) Öppna länken och skapa en token med enbart gist-behörighet. 2) Klistra in den här och tryck Anslut. Gör en gång per enhet.','1) Open the link and generate a token with only the gist scope. 2) Paste it below and press Connect. Once per device.'],
'sy.link':['生成令牌(打开 GitHub)','Skapa token (GitHub)','Create a token (GitHub)'],
'sy.ph':['粘贴令牌 ghp_…','Klistra in token ghp_…','Paste token ghp_…'],
'sy.connect':['连接并同步','Anslut och synka','Connect and sync'],
'sy.on':['已连接 GitHub Gist','Ansluten till GitHub Gist','Connected to GitHub Gist'],
'sy.last':['上次同步 {0}','Senast synkad {0}','Last synced {0}'],
'sy.now':['立即同步','Synka nu','Sync now'],
'sy.off':['断开(不会删除云端数据)','Koppla från (molndata finns kvar)','Disconnect (cloud data stays)'],
'sy.working':['正在同步…','Synkar…','Syncing…'],
'sy.done':['同步完成','Synkad','Synced'],
'sy.err':['同步失败:{0}','Synkningen misslyckades: {0}','Sync failed: {0}'],
'sy.badtoken':['令牌无效或权限不够(需要 gist 权限)','Ogiltig token eller saknar gist-behörighet','Invalid token or missing gist scope'],
'sy.note':['合并规则:两边的词都会保留,同一个词以最后修改的为准。在一台设备上删除的词,另一台设备同步时会再出现,需要在两边各删一次。令牌只保存在这个浏览器里,清除浏览器数据后需要重新粘贴。','Båda sidors poster behålls; senast ändrad vinner. Raderade poster kommer tillbaka från den andra enheten tills de raderats där också. Token sparas bara i den här webbläsaren.','Both sides’ items are kept; the latest edit wins. A word deleted on one device comes back from the other until deleted there too. The token is stored only in this browser.']});
const MSY={tok:'',gist:'',state:'off',last:null,err:'',busy:false,timer:null,applying:false};
const MSY_FILE=(MS_P.id==='en'?'min-english':'min-svenska')+'-sync.json',MSY_TK='ms_gist_token',MSY_GK=MS_P.pfx+'gist',MSY_LK=MS_P.pfx+'gistlast';
function msyLs(k,v){try{if(v===undefined)return localStorage.getItem(k)||'';if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch{}return ''}
function msySig(b){const a=t=>(Array.isArray(b[t])?b[t]:[]).map(i=>i.id+'@'+i.updated_at).sort().join(',');
 const r=Object.entries(b.rev||{}).map(([k,v])=>k+'#'+((v&&v.review_history)||[]).length).sort().join(',');
 const d=Object.entries(b.reading||{}).map(([k,v])=>k+'#'+((v&&v.sessions)||[]).length).sort().join(',');return [a('vocab'),a('sent'),a('art'),r,d].join('|')}
function msyMerge(L,R){const out={schema:L.schema,exported_at:msNow(),meta:L.meta,settings:L.settings,daily:L.daily};
 ['vocab','sent','art'].forEach(t=>{const m=new Map();(Array.isArray(L[t])?L[t]:[]).forEach(i=>i&&i.id&&m.set(i.id,i));(Array.isArray(R[t])?R[t]:[]).forEach(i=>{if(!i||!i.id)return;const c=m.get(i.id);if(!c||String(i.updated_at||'')>String(c.updated_at||''))m.set(i.id,i)});out[t]=[...m.values()]});
 const pick=(a,b,len)=>{const o={...(a||{})};Object.entries(b||{}).forEach(([k,v])=>{if(!o[k]||len(v)>len(o[k]))o[k]=v});return o};
 out.rev=pick(L.rev,R.rev,v=>((v&&v.review_history)||[]).length);out.reading=pick(L.reading,R.reading,v=>((v&&v.sessions)||[]).length);return out}
async function msyApi(path,opt={}){const r=await fetch('https://api.github.com'+path,{...opt,headers:{Authorization:'Bearer '+MSY.tok,Accept:'application/vnd.github+json','Content-Type':'application/json'}});
 if(r.status===401||r.status===403&&!(r.headers&&r.headers.get&&r.headers.get('x-ratelimit-remaining')==='0')){const e=new Error(msT('sy.badtoken'));e.code='token';throw e}
 if(!r.ok){const e=new Error('HTTP '+r.status);e.status=r.status;throw e}return r.status===204?null:r.json()}
const msyPayload=b=>JSON.stringify({format:'min-sync-v1',profile:MS_P.id,saved_at:msNow(),min_svenska:{schema:b.schema,vocab:b.vocab,sent:b.sent,art:b.art,rev:b.rev,reading:b.reading,meta:{profile:MS_P.id}}});
async function msyFind(){for(let p=1;p<=3;p++){const l=await msyApi('/gists?per_page=100&page='+p);if(!Array.isArray(l))break;const g=l.find(x=>x&&x.files&&x.files[MSY_FILE]);if(g)return g.id;if(l.length<100)break}return ''}
async function msyRead(id){const g=await msyApi('/gists/'+id);const f=g&&g.files&&g.files[MSY_FILE];if(!f)return null;let t=f.content;if(f.truncated&&f.raw_url){t=await(await fetch(f.raw_url)).text()}try{const d=JSON.parse(t);return d&&d.min_svenska&&typeof d.min_svenska==='object'?d.min_svenska:null}catch{return null}}
async function msySync(manual){if(MSY.busy||!MSY.tok)return;if(!manual&&typeof current!=='undefined'&&current==='ms-review')return;MSY.busy=true;MSY.state='work';msyRefresh();
 try{let id=MSY.gist;let remote=null;
  if(id){try{remote=await msyRead(id)}catch(e){if(e.status===404){id='';MSY.gist='';msyLs(MSY_GK,null)}else throw e}}
  if(!id){id=await msyFind();if(id){remote=await msyRead(id)}}
  const local=msBackup();let merged=local;
  if(remote){const rb={...remote,vocab:remote.vocab,rev:remote.rev};merged=msyMerge(local,rb);
   if(msySig(merged)!==msySig(local)){MSY.applying=true;try{msRestore({...merged,settings:MS.settings,daily:MS.daily,meta:{...MS.meta,profile:MS_P.id}})}finally{MSY.applying=false}try{msRender()}catch{}}}
  if(!id){const g=await msyApi('/gists',{method:'POST',body:JSON.stringify({description:MS_P.brand+' sync data (private)',public:false,files:{[MSY_FILE]:{content:msyPayload(merged)}}})});id=g.id}
  else if(!remote||msySig(merged)!==msySig(remote)){await msyApi('/gists/'+id,{method:'PATCH',body:JSON.stringify({files:{[MSY_FILE]:{content:msyPayload(merged)}}})})}
  MSY.gist=id;msyLs(MSY_GK,id);MSY.last=new Date();msyLs(MSY_LK,MSY.last.toISOString());MSY.state='ok';MSY.err='';if(manual)toast(msT('sy.done'))}
 catch(e){MSY.state=e&&e.code==='token'?'badtoken':'err';MSY.err=String(e&&e.message||e)}
 MSY.busy=false;msyRefresh()}
function msySchedule(){if(!MSY.tok||MSY.applying||MSY.busy)return;clearTimeout(MSY.timer);MSY.timer=setTimeout(()=>msySync(false),8000)}
async function msyConnect(){const el=document.getElementById('msSyTok');const t=String((el&&el.value)||'').trim();if(!/^[A-Za-z0-9_\-]{20,}$/.test(t)){MSY.state='badtoken';MSY.err=msT('sy.badtoken');return msyRefresh()}
 MSY.tok=t;msyLs(MSY_TK,t);MSY.gist='';msyLs(MSY_GK,null);await msySync(true)}
function msyOff(){clearTimeout(MSY.timer);MSY.tok='';MSY.gist='';MSY.state='off';MSY.last=null;msyLs(MSY_TK,null);msyLs(MSY_GK,null);msyLs(MSY_LK,null);msyRefresh()}
function msyInit(){MSY.tok=msyLs(MSY_TK);MSY.gist=msyLs(MSY_GK);const l=msyLs(MSY_LK);MSY.last=l?new Date(l):null;if(MSY.tok){MSY.state=MSY.last?'ok':'off';msySync(false)}msyRefresh()}
function msySyncPanelHTML(){const S=MSY.state;let body='';
 const form=`<p class="ms-sub">${esc(msT('sy.steps'))}</p><p><a href="https://github.com/settings/tokens/new?scopes=gist&description=${encodeURIComponent(MS_P.brand+' sync')}" target="_blank" rel="noopener">${esc(msT('sy.link'))}</a></p><div class="ms-actions"><input id="msSyTok" type="password" autocomplete="off" placeholder="${esc(msT('sy.ph'))}" style="flex:1;min-width:12em"><button class="btn primary" data-ms="sync-connect">${esc(msT('sy.connect'))}</button></div>`;
 if(!MSY.tok)body=form;
 else if(S==='work')body=`<p class="ms-sub">${esc(msT('sy.working'))}</p>`;
 else if(S==='badtoken')body=`<p class="ms-err">${esc(MSY.err)}</p>`+form;
 else if(S==='err')body=`<p class="ms-err">${esc(msT('sy.err',MSY.err))}</p><div class="ms-actions"><button class="btn primary" data-ms="sync-now">${esc(msT('sy.now'))}</button><button class="btn" data-ms="sync-off">${esc(msT('sy.off'))}</button></div>`;
 else body=`<p class="ms-sub">${esc(msT('sy.on'))}${MSY.last?' · '+esc(msT('sy.last',MSY.last.toTimeString().slice(0,8))):''}</p><div class="ms-actions"><button class="btn primary" data-ms="sync-now">${esc(msT('sy.now'))}</button><button class="btn" data-ms="sync-off">${esc(msT('sy.off'))}</button></div>`;
 return `<div class="panel ms-sync" id="msSync"><h2>${esc(msT('sy.title'))}</h2><p class="ms-sub">${esc(msT('sy.desc'))}</p>${body}<p class="ms-sub">${esc(msT('sy.note'))}</p></div>`}
function msyRefresh(){const p=document.getElementById('msSync');if(p)p.outerHTML=msySyncPanelHTML()}
function msySyncAction(a){if(a==='sync-connect')msyConnect();else if(a==='sync-now')msySync(true);else if(a==='sync-off')msyOff()}
if(typeof document!=='undefined'){document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&MSY.tok&&MSY.last&&Date.now()-MSY.last.getTime()>60000)msySync(false)});
 if(typeof window!=='undefined')window.addEventListener('load',()=>setTimeout(msyInit,600))}
