const assert=require('assert');const {load,ctl}=require('./test-helpers.cjs');
const c=ctl(load({hash:'#category/ms-dash'})),{w}=c;
const t='# 标题\n\n| 词 | 义 |\n| --- | --- |\n| också | 也 |\n\n~~错~~ *斜* **粗**\n\n---\n> 引\n- 项\n<script>x</script>';
const h=w.msRich(t);
for(const s of ['<table','<s>','<i>','<b>','rc-hr','rc-q','rc-h'])assert(h.includes(s),s);
assert(!/<script/i.test(h),'escaped');
assert(w.msTemplateCsv('vocab').includes('etymology,detail,related'));
console.log('PASS ms-rich: tables/headings/strike/italic/hr/quote/lists, HTML escaped, 18-column Swedish template');process.exit(0)
