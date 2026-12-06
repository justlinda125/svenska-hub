/* 词典式详解:音标、词源、详解(义项/搭配/例句)、关联词。文字先转义再做轻量排版,不执行任何 HTML。 */
function msExtractIpa(s){const m=String(s||'').match(/\/[^\/\n]{1,60}\//g)||[];return m.find(x=>/[ˈˌəɪʊæɑɔʌθðʃʒŋɜɒɛ]/.test(x))||''}
function msRich(text){const lines=String(text||'').replace(/\r\n?/g,'\n').replace(/\$([^$\n]{1,80})\$/g,'$1').split('\n');const out=[];let para=[];
 const inl=s=>esc(s).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<code>$1</code>');
 const flush=()=>{if(para.length){out.push('<p>'+para.map(inl).join('<br>')+'</p>');para=[]}};
 for(const raw of lines){const ln=raw.replace(/\s+$/,'');if(!ln.trim()){flush();continue}
  const b=ln.match(/^(\s*)([*\-•])\s+(.*)$/),o=ln.match(/^(\s*)(\d+)[.)、]\s+(.*)$/);
  if(b||o){flush();const m=b||o,lvl=Math.min(3,Math.floor(m[1].replace(/\t/g,'   ').length/3));out.push(`<div class="rc-li" style="margin-left:${lvl*16}px"><span class="rc-mk">${b?'•':esc(m[2])+'.'}</span><span>${inl(m[3])}</span></div>`)}
  else para.push(ln.trim())}
 flush();return out.join('')}
function msPhonetic(it){return it&&it.phonetic?`<span class="ms-ph">${esc(it.phonetic)}</span>`:''}
function msMoreHTML(it,open){if(!it||!(it.etymology||it.detail||it.related))return '';
 return `<details class="ms-more" ${open?'open':''}><summary>${esc(msT('ui.more_detail'))}</summary>${it.etymology?`<div class="rc-sec"><b>${esc(msT('ui.ety'))}</b>${msRich(it.etymology)}</div>`:''}${it.detail?`<div class="rc-sec">${msRich(it.detail)}</div>`:''}${it.related?`<div class="rc-sec"><b>${esc(msT('ui.rel'))}</b>${msRich(it.related)}</div>`:''}</details>`}
