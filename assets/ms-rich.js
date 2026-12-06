/* 词典式详解:音标、词源、详解(义项/搭配/例句)、关联词。文字先转义再做轻量排版,不执行任何 HTML。 */
function msExtractIpa(s){const m=String(s||'').match(/\/[^\/\n]{1,60}\//g)||[];return m.find(x=>/[ˈˌəɪʊæɑɔʌθðʃʒŋɜɒɛ]/.test(x))||''}
function msRich(text){const src=String(text||'').replace(/\r\n?/g,'\n').replace(/\$([^$\n]{1,80})\$/g,'$1').split('\n');const out=[];let para=[],i=0;
 const inl=s=>esc(s).replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+?)\*\*/g,'<b>$1</b>').replace(/~~([^~]+?)~~/g,'<s>$1</s>').replace(/(^|[^\p{L}\p{N}*])\*(?![\s*])([^*\n]*[^*\s])\*(?![\p{L}\p{N}*])/gu,'$1<i>$2</i>');
 const flush=()=>{if(para.length){out.push('<p>'+para.map(inl).join('<br>')+'</p>');para=[]}};
 const cells=l=>{let t=l.trim();if(t[0]==='|')t=t.slice(1);if(t.endsWith('|'))t=t.slice(0,-1);return t.split('|').map(x=>x.trim())};
 const isSep=l=>/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
 while(i<src.length){const ln=src[i].replace(/\s+$/,'');
  if(!ln.trim()){flush();i++;continue}
  if(ln.trim()[0]==='|'&&i+1<src.length&&isSep(src[i+1])){flush();const head=cells(ln);i+=2;const body=[];while(i<src.length&&src[i].trim()[0]==='|'){body.push(cells(src[i]));i++}
   out.push('<div class="rc-tbl"><table><thead><tr>'+head.map(c=>'<th>'+inl(c)+'</th>').join('')+'</tr></thead><tbody>'+body.map(r=>'<tr>'+r.map(c=>'<td>'+inl(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>');continue}
  i++;
  if(/^\s*([-*_])(\s*\1){2,}\s*$/.test(ln)){flush();out.push('<hr class="rc-hr">');continue}
  const h=ln.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/);if(h){flush();out.push(`<div class="rc-h rc-h${Math.min(3,h[1].length)}">${inl(h[2])}</div>`);continue}
  const q=ln.match(/^\s*>\s?(.*)$/);if(q){flush();out.push(`<div class="rc-q">${inl(q[1])}</div>`);continue}
  const b=ln.match(/^(\s*)([*\-•])\s+(.*)$/),o=ln.match(/^(\s*)(\d+)[.)、]\s+(.*)$/);
  if(b||o){flush();const m=b||o,lvl=Math.min(3,Math.floor(m[1].replace(/\t/g,'   ').length/3));out.push(`<div class="rc-li" style="margin-left:${lvl*16}px"><span class="rc-mk">${b?'•':esc(m[2])+'.'}</span><span>${inl(m[3])}</span></div>`)}
  else para.push(ln.trim())}
 flush();return out.join('')}
function msPhonetic(it){return it&&it.phonetic?`<span class="ms-ph">${esc(it.phonetic)}</span>`:''}
function msMoreHTML(it,open){if(!it||!(it.etymology||it.detail||it.related))return '';
 return `<details class="ms-more" ${open?'open':''}><summary>${esc(msT('ui.more_detail'))}</summary>${it.etymology?`<div class="rc-sec"><b>${esc(msT('ui.ety'))}</b>${msRich(it.etymology)}</div>`:''}${it.detail?`<div class="rc-sec">${msRich(it.detail)}</div>`:''}${it.related?`<div class="rc-sec"><b>${esc(msT('ui.rel'))}</b>${msRich(it.related)}</div>`:''}</details>`}
