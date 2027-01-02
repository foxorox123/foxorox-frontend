// Run after CRA: enrich the actual published HTML, not the React bundle.
const fs = require('node:fs');
const path = require('node:path');
const routes = require('../src/seo-routes.json');
const root = path.resolve(process.argv[2] || 'build');
const base = 'https://foxorox.com';
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const write = (file, html) => fs.writeFileSync(path.join(root, file), html);
const escape = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const plain = s => s.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/gi, ' ').replace(/\s+/g,' ').trim();
const attr = (tag, key) => (tag.match(new RegExp('\\b' + key + '\\s*=\\s*(["\\x27])([\\s\\S]*?)\\1','i')) || [])[2];
const head = html => (html.match(/<head\b[^>]*>[\s\S]*?<\/head>/i) || [])[0];
function editHead(html, fn) {
  const h = head(html);
  if (!h) throw Error('Missing HTML head');
  return html.replace(h, () => fn(h));
}
const add = (h, tag) => h.replace(/<\/head>/i, '  ' + tag + '\n</head>');
function canonical(h, url) {
  h = h.replace(/<link\b[^>]*>/gi, tag => (attr(tag, 'rel') || '').toLowerCase() === 'canonical' ? '' : tag);
  return add(h, '<link rel="canonical" href="' + escape(url) + '">');
}
function meta(h, key, value, prop = 'name') {
  h = h.replace(/<meta\b[^>]*>/gi, tag => (attr(tag,prop) || '').toLowerCase() === key ? '' : tag);
  return add(h, '<meta ' + prop + '="' + key + '" content="' + escape(value) + '">');
}
function getMeta(h,key) {
  const tag = (h.match(/<meta\b[^>]*>/gi)||[]).find(t => (attr(t,'name')||'').toLowerCase()===key);
  return tag && plain(attr(tag,'content')||'');
}
function title(h, value) {
  h = h.replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi,'');
  return add(h,'<title>'+escape(value)+'</title>');
}
const shell = read('index.html');
fs.mkdirSync(path.join(root,'seo-routes'),{recursive:true});
for (const [url, [name, description]] of Object.entries(routes)) {
  if (url === '/') continue;
  const html = editHead(shell, h => {
    h = title(canonical(h,base+url),name);
    h = meta(h,'description',description);
    h = meta(h,'og:url',base+url,'property');
    h = meta(h,'og:title',name,'property');
    h = meta(h,'og:description',description,'property');
    h = meta(h,'twitter:title',name);
    return meta(h,'twitter:description',description);
  });
  // Same compiled bundle and root element; React Router still sees the public pathname.
  write('seo-routes'+url+'.html',html);
}
const blogFile = 'blog/index.html';
const blog = read(blogFile);
const cards = new Map();
for (const m of blog.matchAll(/<div class="card blog-entry">[\s\S]*?<\/div>\s*<\/div>/g)) {
  const href = (m[0].match(/href="\/blog\/(ai-report-[^"]+\.html)"/)||[])[1];
  const p = (m[0].match(/<p>([\s\S]*?)<\/p>/)||[])[1];
  if(href && p) cards.set(href,plain(p));
}
const articles = fs.readdirSync(path.join(root,'blog')).filter(n=>/^ai-report-\d{4}-\d{2}-\d{2}(?:-[\w-]+)?\.html$/.test(n)).sort().reverse();
const files = [
  ['blog/index.html','/blog/index.html'],
  ['ai-stock-prediction.html','/ai-stock-prediction.html'],
  ['crypto-insights.html','/crypto-insights.html'],
  ['investment-profitability-methods.html','/investment-profitability-methods.html'],
  ['learn-etf-trading.html','/learn-etf-trading.html'],
  ['us-market-tutorials.html','/us-market-tutorials.html'],
  ['forecast-performance/index.html','/forecast-performance'],
  ...articles.map(n=>['blog/'+n,'/blog/'+n])
];
for (const [file,url] of files) {
  let html = read(file);
  html = editHead(html,h=>{
    const existingOg=(h.match(/<meta\b[^>]*>/gi)||[]).some(t=>attr(t,'property')==='og:url');
    h=canonical(h,base+url);
    if(existingOg)h=meta(h,'og:url',base+url,'property');
    if (!/^blog\/ai-report-/.test(file)) return h;
    const filename=path.basename(file), date=filename.slice(10,20);
    const originalTitle=plain((h.match(/<title>([\s\S]*?)<\/title>/i)||[])[1]||'');
    const card=cards.get(filename)||'';
    const meaningfulCard=card && !/^AI-generated market summary\.?$/i.test(card);
    const topics=[...new Set((html.match(/<img\b[^>]*>/gi)||[]).map(t=>plain(attr(t,'alt')||'')).filter(t=>/ chart$/i.test(t)).map(t=>t.replace(/ chart$/i,'')))].slice(0,2);
    const genericTitle=!originalTitle || /^(Foxorox )?AI (Market )?(Forecast|Report)(\s*[–—-]?\s*\d{4}-\d{2}-\d{2})?$/i.test(originalTitle);
    let nextTitle=genericTitle && topics.length ? topics.join(' & ')+' – AI Forecast '+date+' | Foxorox' : originalTitle;
    if(!nextTitle)nextTitle='Foxorox AI Market Forecast – '+date;
    if(nextTitle!==originalTitle)h=title(h,nextTitle);
    const description=getMeta(h,'description');
    if(!description || /^(Daily )?AI[- ]generated (stock forecast report by Foxorox|market summary)\.?$/i.test(description)) {
      let desc=meaningfulCard ? card : topics.length ? 'Historical Foxorox AI market forecast for '+topics.join(' and ')+', published '+date+'.' : 'Historical Foxorox market research report published '+date+': '+nextTitle+'.';
      if(desc.length>180)desc=desc.slice(0,177).trimEnd()+'…';
      h=meta(h,'description',desc);
    }
    return h;
  });
  if(/^blog\/ai-report-/.test(file) && !/href=["'](?:https:\/\/foxorox\.com)?\/blog\/index\.html["']/i.test(html)) {
    html=html.replace(/<\/body>/i,'<p style="text-align:center"><a href="/blog/index.html">← Back to blog index</a></p>\n</body>');
  }
  write(file,html);
}
for (const name of cards.keys()) if (!articles.includes(name)) throw Error('Blog links to missing report: '+name);
const urls=[...Object.keys(routes),...files.map(([,u])=>u)];
if(new Set(urls).size!==urls.length)throw Error('Duplicate sitemap URL');
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'  <url><loc>'+escape(base+u)+'</loc></url>').join('\n')+'\n</urlset>\n');
console.log('SEO: '+articles.length+' reports, '+urls.length+' canonical sitemap URLs.');
