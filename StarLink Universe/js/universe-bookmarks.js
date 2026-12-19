import {icon} from './icons.js';
import {planetArt} from './planet-art.js';
import {starlightRecords,removeStarlight} from './starlight.js';
import {DEMO_USERS,avatarMarkup,universePreview,visitHref,visitPlanetHref} from './social.js';

const KEY='starlink-saved-universes-v1';
export {KEY as SAVED_UNIVERSES_KEY};
const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let dialog,onChange,activeTab='saved';

export function savedUniverseIds(){
 try{
  const raw=localStorage.getItem(KEY);if(!raw)return new Set();
  return new Set(validateSavedUniverseIds(JSON.parse(raw)));
 }catch{throw Error('無法讀取已收藏宇宙，原有資料已保留。');}
}
export function validateSavedUniverseIds(ids){
 if(!Array.isArray(ids)||ids.some(id=>typeof id!=='string'))throw Error('收藏宇宙紀錄格式不正確。');
 return [...new Set(ids)];
}
function saveIds(ids){
 try{localStorage.setItem(KEY,JSON.stringify([...ids]));}
 catch{throw Error('收藏未能儲存，請檢查瀏覽器儲存空間或設定。');}
}
export function toggleSavedUniverse(id){
 if(!DEMO_USERS.some(user=>user.id===id))throw Error('找不到這個宇宙。');
 const ids=savedUniverseIds();
 if(ids.has(id))ids.delete(id);else ids.add(id);
 saveIds(ids);return ids.has(id);
}
export function universeBookmarkButton(id,saved){
 const label=saved?'取消收藏宇宙':'收藏宇宙';
 return `<button type="button" class="text-button universe-bookmark" data-action="toggle-universe-bookmark" data-universe-id="${e(id)}" aria-pressed="${saved}" aria-label="${label}" title="${label}">${icon('bookmark')}<span>${saved?'已收藏':'收藏宇宙'}</span></button>`;
}
function renderList(ids){
 const users=[...ids].map(id=>DEMO_USERS.find(user=>user.id===id)).filter(Boolean);
 dialog.querySelector('[data-saved-list]').innerHTML=users.length?users.map(user=>`<article class="explorer-card">${universePreview(user)}<div class="explorer-info"><div class="explorer-owner"><span class="explorer-avatar">${avatarMarkup(user.data.profile)}</span><div><h2>${e(user.data.profile.universeName)}</h2><p>${e(user.data.profile.nickname)}</p></div></div><p class="saved-worknames">${user.data.planets.map(planet=>e(planet.name)).join(' · ')}</p><div class="explorer-actions"><button type="button" class="text-button" data-remove-saved="${e(user.id)}" aria-label="取消收藏${e(user.data.profile.universeName)}">${icon('bookmark')}取消收藏</button><a class="button secondary" href="${visitHref(user.id)}">造訪宇宙${icon('right')}</a></div></div></article>`).join(''):'<p class="social-empty">尚未收藏宇宙。</p>';
}
function renderStarlights(){
 const planets=starlightRecords().flatMap(row=>{
  const user=DEMO_USERS.find(user=>user.id===row.universeId),planet=user?.data.planets.find(planet=>planet.id===row.planetId);
  return user&&planet?[{user,planet}]:[];
 });
 dialog.querySelector('[data-saved-list]').innerHTML=planets.length?planets.map(({user,planet})=>`<article class="work-visit-card lit-planet-card"><a class="lit-planet-link" href="${visitPlanetHref(user.id,planet.id)}" aria-label="造訪${e(user.data.profile.nickname)}的${e(planet.name)}星球">${planetArt(planet.color,planet.shape)}<span><b>${e(planet.name)}</b><small>${e(user.data.profile.nickname)}</small></span></a><div class="explorer-actions"><button type="button" class="text-button" data-remove-starlight data-universe-id="${e(user.id)}" data-planet-id="${e(planet.id)}" aria-label="取消點亮${e(planet.name)}星球">${icon('star')}取消點亮</button></div></article>`).join(''):'<p class="social-empty">尚未點亮星球。造訪喜歡的星球，為它點亮星星吧。</p>';
}
function refreshList(){
 dialog.querySelectorAll('[data-history-tab]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.historyTab===activeTab)));
 dialog.querySelector('[data-saved-list]').setAttribute('aria-labelledby',`history-tab-${activeTab}`);
 try{if(activeTab==='lit')renderStarlights();else renderList(savedUniverseIds());}
 catch(error){dialog.querySelector('[data-saved-list]').textContent='';dialog.querySelector('.saved-feedback').textContent=error.message;}
}
function createDialog(){
 dialog=document.createElement('dialog');dialog.className='scene-panel social-page saved-universes-dialog';dialog.setAttribute('aria-labelledby','saved-universes-title');
 dialog.innerHTML=`<div class="scene-panel-heading"><h2 id="saved-universes-title">我的探索紀錄</h2><button type="button" class="panel-close" data-close-saved aria-label="關閉我的探索紀錄">${icon('x')}</button></div><nav class="history-tabs" aria-label="探索紀錄分類"><button id="history-tab-saved" data-history-tab="saved" aria-pressed="true" aria-controls="exploration-history-list">${icon('bookmark')}<span>收藏宇宙</span></button><button id="history-tab-lit" data-history-tab="lit" aria-pressed="false" aria-controls="exploration-history-list">${icon('star')}<span>點亮星球</span></button></nav><div id="exploration-history-list" class="explorer-grid saved-universes-grid" data-saved-list></div><p class="saved-feedback" role="status" aria-live="polite"></p>`;
 document.body.append(dialog);
 dialog.querySelector('[data-close-saved]').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('click',event=>{
  const tab=event.target.closest('[data-history-tab]');
  if(tab){activeTab=tab.dataset.historyTab;dialog.querySelector('.saved-feedback').textContent='';refreshList();return;}
  const button=event.target.closest('[data-remove-saved],[data-remove-starlight]');if(!button)return;
  try{
   const removingStar=button.hasAttribute('data-remove-starlight');
   if(removingStar)removeStarlight(button.dataset.universeId,button.dataset.planetId);
   else{const ids=savedUniverseIds();ids.delete(button.dataset.removeSaved);saveIds(ids);}
   refreshList();onChange?.();
   dialog.querySelector('.saved-feedback').textContent=removingStar?'已取消點亮。':'已取消收藏。';
   (dialog.querySelector('[data-remove-saved],[data-remove-starlight]')||dialog.querySelector(`[data-history-tab="${activeTab}"]`)).focus({preventScroll:true});
  }catch(error){dialog.querySelector('.saved-feedback').textContent=error.message;}
 });
}
export function openSavedUniverses(change){
 if(!dialog)createDialog();onChange=change;activeTab='saved';
 dialog.querySelector('.saved-feedback').textContent='';refreshList();
 if(!dialog.open)dialog.showModal();
}
export function closeSavedUniverses(){if(dialog?.open)dialog.close();}
