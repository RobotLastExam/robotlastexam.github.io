// Writes the crawlable static copy of the site: fills the marked blocks of index.html (Chinese),
// generates en/index.html (English), sitemap.xml and robots.txt.
// Run after editing catalogue.js, media.js or i18n.js:  node tools/prerender.mjs
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {setLanguage,english,siteTitle} from '../i18n.js?v=20261110-care';
import {gridHTML,categoriesHTML,escapeHTML} from '../cards.js?v=20261110-care';
import {challenges} from '../catalogue.js?v=20261110-care';

const ORIGIN='https://robotlastexam.github.io/';
const root=new URL('../',import.meta.url);
const file=name=>fileURLToPath(new URL(name,root));
const pages={zh:{url:ORIGIN,locale:'zh_CN'},en:{url:`${ORIGIN}en/`,locale:'en_US'}};
const description={
 zh:`Human Manipulation Frontier（HMF）Benchmark · Robots' Last Exam（Robot Last Exam）：${challenges.length} 项人类操作终极挑战——Whipple 手术、盖房子、全能家务、精密制造、职业竞技与复杂驾驶，每项附真实视频，对比前沿模型与人类专家。`,
 en:`Human Manipulation Frontier (HMF) Benchmark, also called Robots' Last Exam (Robot Last Exam): ${challenges.length} open real-world manipulation challenges for robots, from the Whipple procedure and building a house to whole-home housekeeping, precision manufacturing, pro sports and complex driving, each with real video examples.`,
};
const emptyView={paused:new Set(),revealed:new Set(),loaded:new Set()};

function seoHead(lang){
 const title=lang==='en'?english(siteTitle):siteTitle,other=lang==='en'?'zh':'en';
 const tags=[
  `<title>${escapeHTML(title)}</title>`,
  `<meta name="description" content="${escapeHTML(description[lang])}">`,
  `<link rel="canonical" href="${pages[lang].url}">`,
  `<link rel="alternate" hreflang="zh-CN" href="${pages.zh.url}">`,
  `<link rel="alternate" hreflang="en" href="${pages.en.url}">`,
  `<link rel="alternate" hreflang="x-default" href="${pages.zh.url}">`,
  `<meta property="og:type" content="website">`,
  `<meta property="og:site_name" content="Robots' Last Exam">`,
  `<meta property="og:title" content="${escapeHTML(title)}">`,
  `<meta property="og:description" content="${escapeHTML(description[lang])}">`,
  `<meta property="og:url" content="${pages[lang].url}">`,
  `<meta property="og:image" content="${ORIGIN}assets/frontier-hero.png">`,
  `<meta property="og:image:width" content="1536"><meta property="og:image:height" content="1024">`,
  `<meta property="og:locale" content="${pages[lang].locale}"><meta property="og:locale:alternate" content="${pages[other].locale}">`,
  `<meta name="twitter:card" content="summary_large_image">`,
 ];
 // Site-name structured data belongs on the home page only.
 if(lang==='zh')tags.push(`<script type="application/ld+json">${JSON.stringify({
  '@context':'https://schema.org','@type':'WebSite',name:"Robots' Last Exam",
  alternateName:['Human Manipulation Frontier Benchmark','Human Manipulation Frontier','HMF Benchmark','HMF','Robot Last Exam','人类操作的终极挑战'],
  url:ORIGIN,inLanguage:['zh-CN','en'],description:description.en,
 })}</script>`);
 return tags.join('');
}
const fill=(html,name,content)=>{
 const pattern=new RegExp(`<!--${name}-->[\\s\\S]*?<!--/${name}-->`);
 if(!pattern.test(html))throw new Error(`index.html is missing the <!--${name}--> block`);
 return html.replace(pattern,()=>`<!--${name}-->${content}<!--/${name}-->`);
};
// Same translation app.js applies at runtime (text nodes, placeholder, aria-label), done on the markup.
function translateMarkup(html){
 const text=s=>s.replace(s.trim(),()=>escapeHTML(english(s.trim())));
 return html
  .replace(/>([^<]+)</g,(m,s)=>s.trim()?`>${text(s)}<`:m)
  .replace(/ (placeholder|aria-label)="([^"]*)"/g,(m,name,value)=>` ${name}="${escapeHTML(english(value))}"`);
}
function render(lang,template){
 setLanguage(lang);
 let html=template;
 if(lang==='en'){
  html=translateMarkup(html)
   .replace('<html lang="zh-CN">','<html lang="en" data-page-language="en">')
   // Assets stay at the site root; in-page anchors must keep pointing at this page.
   .replace('<meta charset="utf-8">','<meta charset="utf-8"><base href="../">')
   .replaceAll('href="#catalogue"','href="en/#catalogue"')
   .replaceAll('href="#"','href="en/"');
 }
 html=fill(html,'seo',seoHead(lang));
 html=fill(html,'prerender:categories',categoriesHTML());
 return fill(html,'prerender:grid',gridHTML(emptyView));
}

const source=readFileSync(file('index.html'),'utf8');
const template=['seo','prerender:categories','prerender:grid'].reduce((html,name)=>fill(html,name,''),source);
writeFileSync(file('index.html'),render('zh',template));
mkdirSync(file('en/'),{recursive:true});
writeFileSync(file('en/index.html'),render('en',template));
setLanguage('zh');

const today=new Date().toISOString().slice(0,10);
const alternates=Object.entries(pages).map(([lang,p])=>`<xhtml:link rel="alternate" hreflang="${lang==='zh'?'zh-CN':'en'}" href="${p.url}"/>`).join('');
writeFileSync(file('sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${Object.values(pages).map(p=>`<url><loc>${p.url}</loc><lastmod>${today}</lastmod>${alternates}</url>`).join('\n')}
</urlset>
`);
writeFileSync(file('robots.txt'),`User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}sitemap.xml\n`);
console.log(`prerendered ${challenges.length} challenges into index.html and en/index.html; wrote sitemap.xml, robots.txt`);
