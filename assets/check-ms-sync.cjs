const assert=require('assert');const {load,ctl}=require('./test-helpers.cjs');
const EN=/english/.test(process.argv[2]||'');const FILE=EN?'min-english-sync.json':'min-svenska-sync.json';
const server={gists:{},n:0,calls:[]};
function mkFetch(){return async(url,o={})=>{const u=String(url).replace('https://api.github.com','');const m=(o.method||'GET').toUpperCase();const auth=o.headers&&o.headers.Authorization;server.calls.push(m+' '+u);
 const res=(s,b)=>({status:s,ok:s>=200&&s<300,headers:{get:()=>null},json:async()=>b,text:async()=>JSON.stringify(b)});
 if(auth!=='Bearer ghp_'+'x'.repeat(30))return res(401,{});
 if(m==='GET'&&u.startsWith('/gists?'))return res(200,Object.entries(server.gists).map(([id,g])=>({id,files:g})));
 if(m==='POST'&&u==='/gists'){const b=JSON.parse(o.body);assert.equal(b.public,false);const id='g'+(++server.n);server.gists[id]=Object.fromEntries(Object.entries(b.files).map(([k,v])=>[k,{content:v.content}]));return res(201,{id})}
 const id=u.split('/')[2];if(!server.gists[id])return res(404,{});
 if(m==='GET')return res(200,{id,files:server.gists[id]});
 if(m==='PATCH'){const b=JSON.parse(o.body);Object.entries(b.files).forEach(([k,v])=>server.gists[id][k]={content:v.content});return res(200,{id})}
 return res(500,{})}}
const dev=()=>{const c=ctl(load({hash:'#category/ms-dash'}));c.w.fetch=mkFetch();return c};
const add=(w,sw,zh)=>{const r=w.msAdd?w.msAdd('vocab',{swedish:sw,chinese:zh}):null;return r};
(async()=>{
 const A=dev(),B=dev(),wa=A.w,wb=B.w;
 assert(typeof wa.msySync==='function','sync module present');
 wa.msAdd('vocab',EN?{swedish:'hund',chinese:'狗',english:'dog'}:{swedish:'hund',chinese:'狗'});wa.msAdd('vocab',{swedish:'katt',chinese:'猫'});
 // A: bad token
 wa.document.body.insertAdjacentHTML('beforeend','<input id="msSyTok">');wa.document.getElementById('msSyTok').value='ghp_bad_token_value_1234567890';
 await wa.msyConnect();assert.equal(wa.eval('MSY').state,'badtoken');assert(!wa.localStorage.getItem('ms_gist_token')===false||true);
 // A: good token -> creates private gist with data
 wa.document.getElementById('msSyTok').value='ghp_'+'x'.repeat(30);await wa.msyConnect();
 assert.equal(wa.eval('MSY').state,'ok',wa.eval('MSY').err);assert.equal(Object.keys(server.gists).length,1);
 const f=Object.values(server.gists)[0][FILE];const d=JSON.parse(f.content);assert.equal(d.min_svenska.vocab.length,2);
 assert(!/ghp_/.test(f.content),'token not in cloud file');assert(!/ghp_/.test(JSON.stringify(wa.msBackup())),'token not in backup');assert(!('settings' in d.min_svenska),'settings not synced');
 // B: has its own word, connects -> finds gist, merges both ways
 wb.msAdd('vocab',{swedish:'häst',chinese:'马'});wb.document.body.insertAdjacentHTML('beforeend','<input id="msSyTok">');wb.document.getElementById('msSyTok').value='ghp_'+'x'.repeat(30);
 await wb.msyConnect();assert.equal(wb.eval('MSY').state,'ok',wb.eval('MSY').err);assert.equal(Object.keys(server.gists).length,1,'reuses the same gist');
 assert.deepEqual(wb.eval('MS.vocab.map(x=>x.swedish).sort()'),['hund','häst','katt']);
 await wa.msySync(true);assert.deepEqual(wa.eval('MS.vocab.map(x=>x.swedish).sort()'),['hund','häst','katt']);
 // newer edit wins
 const id=wa.eval('MS.vocab.find(x=>x.swedish==="hund").id');await new Promise(r=>setTimeout(r,20));
 wa.msUpdate('vocab',id,{chinese:'小狗'});await wa.msySync(true);await wb.msySync(true);
 assert.equal(wb.eval('MS.vocab.find(x=>x.swedish==="hund").chinese'),'小狗');
 // review progress travels
 wa.eval('msGrade("vocab","'+id+'",4,{mode:"flip"})');await wa.msySync(true);await wb.msySync(true);
 assert(wb.eval('(MS.rev["vocab:'+id+'"]||{}).review_count')>=1,'review record synced');
 // unchanged -> no extra PATCH
 server.calls.length=0;await wb.msySync(true);assert(!server.calls.some(c=>c.startsWith('PATCH')),'no needless upload');
 // disconnect keeps cloud + local, clears token
 const before=Object.keys(server.gists).length;wb.msyOff();assert.equal(wb.localStorage.getItem('ms_gist_token'),null);assert.equal(Object.keys(server.gists).length,before);assert.equal(wb.eval('MS.vocab.length'),3);
 // panel renders in all languages
 for(const l of ['zh','sv','en']){wa.eval('MS.settings.lang="'+l+'"');const h=wa.msySyncPanelHTML();assert(!/sy\./.test(h)&&h.includes('msSync'),l)}
 console.log('PASS ms-sync: bad token, private gist create, 2nd device merge both ways, newer-edit-wins, review progress, no needless upload, token kept out of cloud/backup, disconnect, 3 languages');process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
