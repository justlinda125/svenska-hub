/* 文章录音:本地文件,仅在当前页面使用,不保存音频本身 */
Object.assign(MS_I18N,{
'au.title':['录音','Ljud','Audio'],
'au.pick':['选择录音文件','Välj ljudfil','Choose audio file'],
'au.hint':['录音只在本次打开期间播放,不会存入软件。','Ljudet spelas bara nu och sparas inte i appen.','Audio plays only now and is not stored in the app.'],
'au.bound':['上次绑定:{0}(需要重新选择该文件)','Senast kopplad: {0} (välj filen igen)','Last bound: {0} (choose the file again)'],
'au.bad':['请选择音频文件(mp3、m4a、mp4、wav、ogg、aac)。','Välj en ljudfil (mp3, m4a, mp4, wav, ogg, aac).','Please choose an audio file (mp3, m4a, mp4, wav, ogg, aac).'],
'au.err':['无法播放这个文件。','Kan inte spela filen.','This file cannot be played.'],
'au.play':['播放','Spela','Play'],'au.pause':['暂停','Paus','Pause'],
'au.back':['后退 5 秒','Bakåt 5 s','Back 5 s'],'au.fwd':['前进 5 秒','Framåt 5 s','Forward 5 s'],
'au.speed':['速度','Hastighet','Speed'],'au.loop':['循环整段','Upprepa allt','Loop all'],
'au.a':['设 A 点','Sätt A','Set A'],'au.b':['设 B 点','Sätt B','Set B'],'au.clear':['清除 A-B','Rensa A-B','Clear A-B'],
'au.ab':['A-B 循环:{0}','A-B-slinga: {0}','A-B loop: {0}'],'au.off':['未设置','inte satt','not set'],
'au.close':['取消绑定','Koppla bort','Unbind']
});
const MSA={el:null,url:null,name:'',id:null,a:null,b:null,loop:false,err:false};
const MSA_SPEEDS=[0.5,0.75,0.9,1,1.1,1.25,1.5];
function msAudTime(s){s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function msAudEl(){if(!MSA.el){const e=new Audio();e.preload='metadata';
 e.addEventListener('timeupdate',msAudTick);['play','pause','ended','loadedmetadata'].forEach(n=>e.addEventListener(n,msAudSync));
 e.addEventListener('error',()=>{if(MSA.id){MSA.err=true;msAudSync()}});MSA.el=e}return MSA.el}
function msAudStop(){const e=MSA.el;if(e){try{e.pause()}catch{}if(MSA.url){e.removeAttribute('src');try{e.load()}catch{}}}
 if(MSA.url){try{URL.revokeObjectURL(MSA.url)}catch{}}MSA.url=null;MSA.name='';MSA.id=null;MSA.a=null;MSA.b=null;MSA.loop=false;MSA.err=false;msAudWatch()}
function msAudValid(f){return !!f&&(/^(audio|video)\//.test(f.type||'')||/\.(mp3|m4a|mp4|wav|ogg|oga|aac|opus|flac|weba|webm|mka)$/i.test(f.name||''))}
function msAudLoad(id,file){if(!msAudValid(file)){toast(msT('au.bad'));return false}
 msAudStop();const e=msAudEl(),rd=msReadRec(id);MSA.url=URL.createObjectURL(file);MSA.name=file.name;MSA.id=id;
 const sp=rd.audio&&MSA_SPEEDS.includes(rd.audio.speed)?rd.audio.speed:1;rd.audio={name:file.name,speed:sp};msStore('reading');
 e.src=MSA.url;e.loop=false;e.playbackRate=sp;e.defaultPlaybackRate=sp;return true}
function msAudTick(){const e=MSA.el;if(!e||!MSA.id)return;
 if(MSA.a!=null&&MSA.b!=null&&e.currentTime>=MSA.b){e.currentTime=MSA.a}
 const r=document.getElementById('msAudSeek'),t=document.getElementById('msAudTime');
 if(r&&document.activeElement!==r){r.max=String(e.duration||0);r.value=String(e.currentTime||0)}
 if(t)t.textContent=msAudTime(e.currentTime)+' / '+msAudTime(e.duration)}
function msAudWatch(){const e=MSA.el;if(MSA.timer){clearInterval(MSA.timer);MSA.timer=null}if(e&&MSA.id&&!e.paused&&MSA.a!=null&&MSA.b!=null)MSA.timer=setInterval(()=>{if(MSA.el&&MSA.a!=null&&MSA.b!=null&&MSA.el.currentTime>=MSA.b)MSA.el.currentTime=MSA.a},40)}
function msAudSync(){msAudWatch();if(!MSA.id)return;const p=document.getElementById('msAud');if(p)p.outerHTML=msAudioHTML(MSA.id)}
function msAudioHTML(id){const rd=msReadRec(id),e=MSA.el;
 if(MSA.id!==id){return `<div class="panel ms-aud" id="msAud"><b>🎧 ${esc(msT('au.title'))}</b><div class="ms-actions"><label class="btn">${esc(msT('au.pick'))}<input type="file" data-au="file" class="ms-vh"></label></div><p class="ms-sub">${esc(msT('au.hint'))}${rd.audio&&rd.audio.name?' '+esc(msT('au.bound',rd.audio.name)):''}</p></div>`}
 const playing=e&&!e.paused,sp=e?e.playbackRate:1,ab=MSA.a!=null||MSA.b!=null?(MSA.a!=null?msAudTime(MSA.a):'–')+' → '+(MSA.b!=null?msAudTime(MSA.b):'–'):msT('au.off');
 return `<div class="panel ms-aud" id="msAud"><b>🎧 ${esc(msT('au.title'))}</b> <span class="ms-sub" lang="${MS_P.id}">${esc(MSA.name)}</span>${MSA.err?`<p class="ms-err">${esc(msT('au.err'))}</p>`:''}
 <div class="ms-aud-row"><button class="btn" data-ms="rd-au-back" aria-label="${esc(msT('au.back'))}">⏪ 5</button><button class="btn primary" data-ms="rd-au-play">${playing?'⏸ '+esc(msT('au.pause')):'▶ '+esc(msT('au.play'))}</button><button class="btn" data-ms="rd-au-fwd" aria-label="${esc(msT('au.fwd'))}">5 ⏩</button><span id="msAudTime" class="ms-sub">${msAudTime(e&&e.currentTime)} / ${msAudTime(e&&e.duration)}</span></div>
 <input type="range" id="msAudSeek" data-au="seek" min="0" max="${e&&isFinite(e.duration)?e.duration:0}" step="0.1" value="${e?e.currentTime||0:0}" style="width:100%">
 <div class="ms-aud-row"><label class="ms-chk">${esc(msT('au.speed'))} <select class="ms-in" data-au="speed">${MSA_SPEEDS.map(s=>`<option value="${s}" ${s===sp?'selected':''}>${s}×</option>`).join('')}</select></label><label class="ms-chk"><input type="checkbox" data-au="loop" ${MSA.loop?'checked':''}> ${esc(msT('au.loop'))}</label></div>
 <div class="ms-aud-row"><button class="btn" data-ms="rd-au-a">${esc(msT('au.a'))}</button><button class="btn" data-ms="rd-au-b">${esc(msT('au.b'))}</button><button class="btn" data-ms="rd-au-clear">${esc(msT('au.clear'))}</button><span class="ms-sub">${esc(msT('au.ab',ab))}</span><button class="btn" data-ms="rd-au-close">${esc(msT('au.close'))}</button></div></div>`}
function msAudAction(a){const e=MSA.el;if(!e||!MSA.id)return;
 if(a==='rd-au-play'){if(e.paused){const p=e.play();if(p&&p.catch)p.catch(()=>{MSA.err=true;msAudSync()})}else e.pause();return}
 if(a==='rd-au-back'){e.currentTime=Math.max(0,e.currentTime-5);msAudTick();return}
 if(a==='rd-au-fwd'){e.currentTime=Math.min(e.duration||1e9,e.currentTime+5);msAudTick();return}
 if(a==='rd-au-a'){MSA.a=e.currentTime;if(MSA.b!=null&&MSA.b<=MSA.a)MSA.b=null;msAudSync();return}
 if(a==='rd-au-b'){if(MSA.a==null)MSA.a=0;if(e.currentTime>MSA.a){MSA.b=e.currentTime;e.currentTime=MSA.a}msAudSync();return}
 if(a==='rd-au-clear'){MSA.a=null;MSA.b=null;msAudSync();return}
 if(a==='rd-au-close'){const id=MSA.id;msAudStop();const p=document.getElementById('msAud');if(p)p.outerHTML=msAudioHTML(id)}}
function msAudChange(el){const k=el.dataset.au;
 if(k==='file'){const f=el.files&&el.files[0];const id=MSV.art.read;if(f&&id&&msAudLoad(id,f))msAudSync();el.value='';return}
 const e=MSA.el;if(!e||!MSA.id)return;
 if(k==='speed'){const s=Number(el.value);if(MSA_SPEEDS.includes(s)){e.playbackRate=s;e.defaultPlaybackRate=s;const rd=msReadRec(MSA.id);rd.audio=Object.assign(rd.audio||{name:MSA.name},{speed:s});msStore('reading')}return}
 if(k==='loop'){MSA.loop=el.checked;e.loop=MSA.loop;return}
 if(k==='seek'){e.currentTime=Number(el.value)||0;msAudTick()}}
