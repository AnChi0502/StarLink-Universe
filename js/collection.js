import {imageSource} from './images.js';
import {TYPES,artwork} from './data.js';
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const workName=(state,id)=>state.works.find(w=>w.id===id)?.name||'未指定作品';
export const collectionTypes=state=>[...new Set([...TYPES,...(state.customTypes||[]),...state.items.map(i=>i.type)].filter(t=>t&&t!=='其他')),'其他'];
export const money=value=>value!==null&&value!==undefined?`NT$ ${Number(value).toLocaleString('zh-TW',{maximumFractionDigits:2})}`:'';
export function collectionPage(state,f){
 const q=f.search.trim().toLocaleLowerCase();
 const indices=new Map(state.items.map((i,n)=>[i.id,n]));
 const items=state.items.filter(i=>(!q||[i.name,i.note,workName(state,i.workId)].some(t=>t.toLocaleLowerCase().includes(q)))&&(!f.work||i.workId===f.work)&&(!f.type||i.type===f.type));
 const [key,direction]=(f.sort||'created-desc').split('-'),sign=direction==='asc'?1:-1;
 items.sort((a,b)=>{
  let result=0;
  if(key==='name')result=a.name.localeCompare(b.name,'zh-Hant');
  else if(key==='amount'){
   const av=a.amount,bv=b.amount;
   if(av==null||bv==null)return av==null?(bv==null?indices.get(b.id)-indices.get(a.id):1):-1;
   result=av-bv;
  }else if(key==='date'){
   if(!a.date||!b.date)return !a.date?(!b.date?indices.get(b.id)-indices.get(a.id):1):-1;
   result=a.date.localeCompare(b.date);
  }else result=(a.createdAt?Date.parse(a.createdAt):indices.get(a.id))-(b.createdAt?Date.parse(b.createdAt):indices.get(b.id));
  return result*sign||indices.get(b.id)-indices.get(a.id);
 });
 const sorts=[['created-desc','新增時間：新到舊'],['created-asc','新增時間：舊到新'],['date-desc','收藏日期：新到舊'],['date-asc','收藏日期：舊到新'],['name-asc','名稱：正序'],['name-desc','名稱：倒序'],['amount-desc','金額：高到低'],['amount-asc','金額：低到高']];
 return `<section class="library-page album-page"><div class="library-heading"><h1>我的收藏 </h1><button class="button primary" data-action="new-item"><span data-icon="plus"></span>新增收藏</button></div><div class="album-toolbar"><label class="album-search"><span data-icon="search"></span><span class="sr-only">搜尋收藏</span><input id="collection-search" type="search" value="${e(f.search)}" placeholder="搜尋名稱、作品或備註"></label><label><span class="sr-only">作品</span><select data-filter="work"><option value="">全部作品</option>${state.works.map(w=>`<option value="${e(w.id)}" ${f.work===w.id?'selected':''}>${e(w.name)}</option>`).join('')}</select></label><label><span class="sr-only">類型</span><select data-filter="type"><option value="">全部類型</option>${collectionTypes(state).map(t=>`<option value="${e(t)}" ${f.type===t?'selected':''}>${e(t)}</option>`).join('')}</select></label><label><span class="sr-only">排序</span><select data-filter="sort">${sorts.map(([value,label])=>`<option value="${value}" ${f.sort===value?'selected':''}>${label}</option>`).join('')}</select></label><div class="mode-switch"><button data-action="library-view" data-view="gallery" aria-pressed="${f.view==='gallery'}"><span data-icon="grid"></span>圖鑑</button><button data-action="library-view" data-view="list" aria-pressed="${f.view==='list'}"><span data-icon="list"></span>清單</button></div></div><p class="album-count">${items.length} 件收藏</p><div class="library-items ${f.view}">${items.map(i=>{const p=state.planets.find(p=>p.workId===i.workId);return `<article><button class="collection-entry" data-action="detail" data-id="${e(i.id)}" aria-label="查看${e(i.name)}的詳細資訊"><span class="library-art">${i.photo?`<img src="${e(imageSource(i.photo))}" alt="${e(i.name)}" loading="lazy">`:artwork(i.type,p?.color)}</span><span class="library-item-copy"><strong class="library-item-name">${e(i.name)}</strong><span class="library-item-work">${e(workName(state,i.workId))}${i.type?` · ${e(i.type)}`:''}</span>${money(i.amount)?`<span class="album-amount">${money(i.amount)}</span>`:''}</span></button></article>`;}).join('')||'<div class="library-empty"><h2>沒有符合條件的收藏</h2><button class="button secondary" data-action="reset-filters">清除篩選</button></div>'}</div></section>`;
}
