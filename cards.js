// Card markup shared by the browser (app.js) and the static prerender (tools/prerender.mjs).
import {categories,challenges} from './catalogue.js?v=20261110-care';
import {media} from './media.js?v=20261110-care';
import {t} from './i18n.js?v=20261110-care';
export const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const sensitiveMedia=new Set(['whipple','microsurgery','catheter','dentistry','neurosurgery'].flatMap(id=>(media[id]||[]).map(m=>m.id)));
const featured=new Set(['construction','whipple','home','basketball','volleyball','football','driving']);
const orderRank=c=>c.category==='medical'?2:c.id==='construction'?-3:['infant-care','animal-care','farriery'].includes(c.id)?-2:media[c.id]?-1:0;
export const ordered=[...challenges].sort((a,b)=>orderRank(a)-orderRank(b));
export const categoryName=id=>categories.find(g=>g[0]===id)[1];
// view: {paused,revealed,loaded} sets owned by the caller; the prerender passes empty sets.
const image=(src,alt,width,height,view)=>`<img src="${src}" alt="${alt}" loading="lazy" width="${width}" height="${height}"${view.loaded.has(src)?' class="is-loaded"':''}>`;
export function renderMedia(m,view){
 const title=escapeHTML(t(m.title)),publisher=escapeHTML(m.publisher);
 if(sensitiveMedia.has(m.id)&&!view.revealed.has(m.id))return `<figure class="media-item"><div class="sensitive-preview"><span class="sensitive-label">${t('手术影像')}</span><p>${t('内容可能引起不适')}</p><button type="button" data-reveal="${m.id}">${t('我已了解，显示内容')} ↗</button></div><figcaption><span class="media-title">${title}</span></figcaption></figure>`;
 if(m.kind==='gif')return `<figure class="media-item"><button class="media-preview gif-preview" data-gif="${m.id}" aria-label="${view.paused.has(m.id)?'播放':'暂停'}${title}" aria-pressed="${!view.paused.has(m.id)}">${view.paused.has(m.id)?`<span class="gif-paused">▶ 播放动图</span>`:image(m.src,title,368,280,view)}<span class="media-badge">GIF · ${view.paused.has(m.id)?'播放':'暂停'}</span></button><figcaption><span class="media-title">${title}</span><span class="media-credit"><a href="${m.url}" target="_blank" rel="noopener noreferrer">${publisher} ↗</a> · <a href="${m.licenseUrl}" target="_blank" rel="noopener noreferrer">${m.license}</a></span></figcaption></figure>`;
 return `<figure class="media-item"><button class="media-preview" data-play="${m.id}" aria-label="${t('播放')}: ${title}">${image(m.thumbnail,title,480,360,view)}<span class="play-icon" aria-hidden="true">▶</span><span class="media-badge">${t('视频')}</span></button><figcaption><button class="media-title" data-play="${m.id}">${title}</button></figcaption></figure>`;
}
export const cardHTML=(c,view)=>`<article class="challenge${featured.has(c.id)?' featured':''}${media[c.id]?' has-media':''}" id="${c.id}"><div class="card-meta"><span>${t(categoryName(c.category))}</span></div><h2>${escapeHTML(t(c.title))}</h2>${media[c.id]?`<div class="media-list">${media[c.id].map(m=>renderMedia(m,view)).join('')}</div>`:''}</article>`;
export const gridHTML=view=>ordered.map(c=>cardHTML(c,view)).join('');
export const categoriesHTML=()=>[['','所有领域'],...categories].map(([id,name])=>`<button type="button" data-category="${id}" aria-pressed="false">${t(name)}</button>`).join('');
