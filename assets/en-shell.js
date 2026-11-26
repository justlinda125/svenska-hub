const MS_PROFILE_ID='en';
const paths={menu:'<path d="M4 6h16M4 12h16M4 18h16"/>'};
const icon=(name,filled=false)=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="${filled?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]||paths.menu}</svg>`;
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
document.body.dataset.profile='en';
let current='ms-dash',sub='',filter='',q='',toastTimer;
function toast(s){$('toast').textContent=s;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',3500)}
function closeNav(){$('sidebar').classList.remove('open');$('menu').setAttribute('aria-expanded','false')}
function nav(){$('nav').innerHTML=msNavHTML();document.querySelectorAll('[data-cat]').forEach(b=>b.onclick=()=>go(b.dataset.cat))}
function render(){msFlushReading();document.body.dataset.category=current;nav();msRender()}
function go(id){if(!MS_ROUTES.includes(id))id='ms-dash';msFlushReading();try{history.pushState({},'','#category/'+encodeURIComponent(id))}catch{}current=id;closeNav();render();window.scrollTo({top:0,behavior:'instant'})}
function applyRoute(){let next='ms-dash';const m=location.hash.match(/^#category\/(.+)$/);if(m){try{next=decodeURIComponent(m[1])}catch{}}current=MS_ROUTES.includes(next)?next:'ms-dash';render()}
function setSidebarCollapsed(v){document.body.classList.toggle('sidebar-collapsed',v);const b=$('sidebarToggle');b.setAttribute('aria-expanded',String(!v));b.setAttribute('aria-label',v?'展开侧栏':'收起侧栏');b.title=v?'展开侧栏':'收起侧栏';b.innerHTML=icon('menu');try{localStorage.setItem('minen_sidebar_collapsed',String(v))}catch{}}
__MS__
$('menu').onclick=()=>{const o=$('sidebar').classList.toggle('open');$('menu').setAttribute('aria-expanded',String(o))};$('navOverlay').onclick=closeNav;
$('sidebarToggle').onclick=()=>setSidebarCollapsed(!document.body.classList.contains('sidebar-collapsed'));
let collapsed=false;try{collapsed=localStorage.getItem('minen_sidebar_collapsed')==='true'}catch{}setSidebarCollapsed(collapsed);
window.addEventListener('keydown',e=>{if(e.key==='Escape')closeNav()});
window.addEventListener('popstate',applyRoute);
$('export').onclick=()=>{const blob=new Blob([JSON.stringify({format:'min-english-v1',min_svenska:msBackup()},null,2)],{type:'application/json'}),u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download='min-english-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);toast('已保存完整备份(词库、句子库、文章库、复习记录和设置)')};
$('importBtn').onclick=()=>$('importFile').click();
$('importFile').onchange=async e=>{const file=e.target.files&&e.target.files[0];e.target.value='';if(!file)return;try{const raw=JSON.parse(await file.text());if(!raw||typeof raw.min_svenska!=='object'||raw.format!=='min-english-v1')throw new Error('bad');if(!confirm('恢复将替换当前的词库、句子库、文章库、复习记录和设置。请确认已保存当前数据的备份。确定继续?'))return;msRestoreFromBackup(raw);render();toast('已恢复备份')}catch{toast('无效文件:请选择 Min English 保存的备份(.json)')}};
applyRoute();
