import {imageSource} from './images.js';
import {planetArt} from './planet-art.js';
import {createRoom,makeObject,CABINET_PRESETS} from './room.js';
import {constrainObject} from './room-geometry.js';
import {mixColor} from './room-themes.js';
import {DEMO_CONFIGS,DEMO_WORKS} from './demo-community.js';
import {tagsMarkup} from './tags.js';
import {icon} from './icons.js';
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const DEFAULT_PROFILE={avatar:'',nickname:'收藏者',universeName:'我的平行宇宙',bio:'',interests:[],favoriteCharacters:''};
export const profileOf=data=>({...DEFAULT_PROFILE,...data.profile});
export function avatarMarkup(profile){const src=imageSource(profile.avatar);return src?`<img src="${e(src)}" alt="${e(profile.nickname)}的頭像">`:`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="47" fill="${e(profile.accent||'#b79ac8')}"/><path d="m50 21 8 19 21 2-16 14 5 21-18-11-18 11 5-21-16-14 21-2Z" fill="#fff1ce"/><circle cx="76" cy="24" r="4" fill="#fff9fb" opacity=".8"/></svg>`;}
const DEMO_ROOMS={
 wood:{
  wallStyle:'panel',floorStyle:'planks',scenery:'day',
  cabinet:{x:71,y:58,w:24,h:54},window:{x:34,y:30},
  table:{x:34,y:74,variant:'square'},plant:{x:51,y:80,variant:'leaf'}
 },
 arch:{
  wallStyle:'stars',floorStyle:'plain',scenery:'night',
  cabinet:{x:30,y:61,w:24,h:54},window:{x:67,y:27},
  table:{x:71,y:73,variant:'round'},plant:{x:50,y:74,variant:'flower'}
 },
 minimal:{
  wallStyle:'plain',floorStyle:'tile',scenery:'day',
  cabinet:{x:73,y:56,w:24,h:54},window:{x:33,y:33},
  table:{x:31,y:75,variant:'square'},plant:{x:52,y:80,variant:'cactus'}
 },
 vault:{
  wallStyle:'stars',floorStyle:'tile',scenery:'sunset',
  cabinet:{x:30,y:58,w:26,h:58},window:{x:70,y:29},
  table:{x:70,y:76,variant:'square'},plant:{x:49,y:75,variant:'leaf'}
 },
 low:{
  wallStyle:'panel',floorStyle:'plain',scenery:'sunset',
  cabinet:{x:70,y:68,w:30,h:32},window:{x:35,y:28},
  table:{x:27,y:76,variant:'round'},plant:{x:46,y:77,variant:'cactus'}
 },
 stepped:{
  wallStyle:'plain',floorStyle:'planks',scenery:'night',
  cabinet:{x:29,y:64,w:28,h:42},window:{x:68,y:32},
  table:{x:73,y:77,variant:'square'},plant:{x:50,y:73,variant:'flower'}
 }
};

function buildPublicRoom(work,color,layout,items){
 const {wallStyle,floorStyle,scenery,cabinet,window,table,plant}=DEMO_ROOMS[layout];
 const room={...createRoom('blank',color),wallStyle,floorStyle,scenery};
 const place=(kind,settings)=>room.objects.push(constrainObject(makeObject(kind,{
  id:`${work.id}-${kind}`,z:room.objects.length,...settings
 })));
 const cabinetItems=items.slice(0,3);
 place('window',{...window,w:15,h:30,variant:scenery});
 place('cabinet',{
  ...cabinet,variant:layout,color:mixColor(CABINET_PRESETS[layout].color,color,.25),
  slots:Array.from({length:6},(_,n)=>cabinetItems[n]?.id??null),
  slotLabels:Array.from({length:6},(_,n)=>cabinetItems[n]?.badge?.[0]??''),
  slotBadgeStyles:Array.from({length:6},(_,n)=>cabinetItems[n]?.badge?.[1]??'star'),
  displayTitle:work.name+'展示空間'
 });
 place('table',{...table,w:17,h:22});
 place('plant',{...plant,w:8,h:19});
 if(items[3])place('item',{itemId:items[3].id,x:table.x,y:table.y-18,w:9,h:13,view:'icon'});
 return room;
}

// Only public, placed collectibles enter the visitor dataset.
function buildPublicUser(config){
 const works=[],items=[];
 const planets=config.worlds.map(({work:key,shape,color,layout,items:entries},n)=>{
  const [name]=DEMO_WORKS[key],work={id:`${config.id}-work-${n}`,name};
  const displays=entries.map(({name,type,tags=[],publicStory='',badge},index)=>({
   id:`${work.id}-item-${index}`,workId:work.id,name,type,photo:'',publicStory,tags,badge
  }));
  const room=buildPublicRoom(work,color,layout,displays);
  works.push(work);
  items.push(...displays.map(({badge,...item})=>item));
  return {
   id:`${config.id}-planet-${n}`,workId:work.id,name,subtitle:name+'收藏',
   description:`${config.profile.nickname}的${name}收藏。`,color,shape,
   style:['wood','arch','minimal'].includes(layout)?layout:'minimal',room
  };
 });
 return {id:config.id,data:{version:1,profile:{...DEFAULT_PROFILE,...config.profile},works,planets,items,assets:[]}};
}
// Visitor data lives only in memory and cannot be changed by room interactions.
function freezePublicData(value){
 if(value&&typeof value==='object'){Object.values(value).forEach(freezePublicData);Object.freeze(value);}
 return value;
}
export const DEMO_USERS=freezePublicData(DEMO_CONFIGS.map(buildPublicUser));
const normalizeTitle=name=>name.normalize('NFKC').trim().toLowerCase();
const normalizeWork=name=>normalizeTitle(name).replace(/\s+/g,'');
const workSearchNames=new Map(Object.values(DEMO_WORKS).map(names=>[names[0],names.map(normalizeWork)]));
const workAliases=new Map([...workSearchNames].flatMap(([name,aliases])=>aliases.map(alias=>[alias,name])));
export const demoWorkName=name=>workAliases.get(normalizeWork(name));
const workKey=name=>normalizeTitle(demoWorkName(name)??name);
const ownWorkKeys=own=>new Set(own.works.map(w=>workKey(w.name)));
export const isVisitPath=hash=>hash.startsWith('#/visit/');
export const visitHref=(id,part='')=>`#/visit/${encodeURIComponent(id)}${part}`;
export const visitPlanetHref=(id,planetId)=>visitHref(id,`/planet/${encodeURIComponent(planetId)}`);
export function visitRoute(hash){const match=hash.match(/^#\/visit\/([^/]+)(?:\/(profile|planet)(?:\/([^/]+))?)?$/);if(!match)return null;try{const user=DEMO_USERS.find(u=>u.id===decodeURIComponent(match[1]));return user?{user,page:match[2]||'universe',planetId:match[3]?decodeURIComponent(match[3]):null}:null;}catch{return null;}}
function commonWorks(own,other){const names=ownWorkKeys(own);const shared=new Map();for(const p of other.planets){const key=workKey(p.name);if(names.has(key)&&!shared.has(key))shared.set(key,demoWorkName(p.name)??p.name);}return [...shared.values()];}
export function visitBanner(user,page,{universeAction=''}={}){if(page==='planet')return '';return `<div class="visit-banner"><nav aria-label="訪客導覽"><a href="#/explore">${icon('left')}返回探索</a><a href="${visitHref(user.id)}" ${page==='universe'?'aria-current="page"':''}>個人宇宙</a><a href="${visitHref(user.id,'/profile')}" ${page==='profile'?'aria-current="page"':''}>個人檔案</a><button class="text-button" data-action="message-board">${icon('message')}留言板</button>${universeAction}</nav></div>`;}
// Count each placed collectible once, even when it appears in multiple displays.
export function publicItems(data,planets=data.planets){
 const shown=new Set(planets.flatMap(p=>p.room.objects.flatMap(o=>[...(o.slots||[]),o.itemId])).filter(Boolean));
 const works=new Set(planets.map(p=>p.workId));
 return data.items.filter(i=>works.has(i.workId)&&shown.has(i.id));
}
export const publicItemCount=(data,planets)=>publicItems(data,planets).length;
export function profilePage(data,{visitorId=null,own=data}={}){
 const p=profileOf(data),shared=visitorId?commonWorks(own,data):[];
 const dataManagement=`<section class="profile-data-management" aria-labelledby="profile-data-title"><div class="social-section-heading"><h2 id="profile-data-title">資料管理</h2></div><div class="profile-data-actions"><button type="button" class="button secondary" data-action="open-backup">${icon('down')}備份與還原</button><button type="button" class="button secondary" data-action="restore-display-universe">${icon('rotate')}還原展示宇宙</button><button type="button" class="button danger" data-action="reset-personal-universe">重設個人宇宙</button></div></section>`;
 return `<section class="social-page profile-page"><div class="profile-main"><div class="profile-portrait">${avatarMarkup(p)}</div><div class="profile-copy"><p class="profile-nickname">${e(p.nickname)}</p><h1>${e(p.universeName)}</h1><p class="profile-bio">${e(p.bio||'尚未填寫自我介紹。')}</p>${tagsMarkup(p.interests)}${p.favoriteCharacters?`<p class="profile-favorites"><b>推角資訊</b>${e(p.favoriteCharacters)}</p>`:''}</div>${visitorId?'':`<button class="button lavender profile-edit" data-action="edit-profile">${icon('edit')}編輯個人檔案</button>`}</div>${visitorId?`<section class="common-works"><h2>共同喜歡的作品</h2>${shared.length?tagsMarkup(shared):'<p>目前沒有共同作品。</p>'}</section>`:''}<p class="profile-counts">${data.planets.length} 顆作品星球 · ${publicItemCount(data)} 件公開展示收藏</p><section class="profile-worlds"><div class="social-section-heading"><h2>作品星球 <small>${data.planets.length}</small></h2><a class="button secondary" href="${visitorId?visitHref(visitorId):'#'}">${visitorId?'造訪個人宇宙':'前往我的宇宙'}${icon('right')}</a></div><div class="profile-planet-grid">${data.planets.map(planet=>`<a href="${visitorId?visitPlanetHref(visitorId,planet.id):'#'+encodeURIComponent(planet.id)}">${planetArt(planet.color,planet.shape)}<span>${e(planet.name)}</span><small>${publicItemCount(data,[planet])} 件公開展示收藏</small></a>`).join('')||'<p>尚未建立作品星球。</p>'}</div></section>${visitorId?'':dataManagement}</section>`;
}
const cardBack=()=>`<svg viewBox="0 0 160 260" fill="none" stroke="currentColor" stroke-width=".8" aria-hidden="true"><rect x="10" y="10" width="140" height="240" rx="9"/><rect x="17" y="17" width="126" height="226" rx="6"/><circle cx="80" cy="130" r="42"/><ellipse cx="80" cy="130" rx="56" ry="20" transform="rotate(-35 80 130)"/><path d="M88 102a29 29 0 1 0 0 56 32 32 0 0 1 0-56Z"/><path d="m80 37 3 10 10 3-10 3-3 10-3-10-10-3 10-3Z M80 197v24m-12-12h24 M37 84l8 9 13-3 M112 170l9 8 12-7"/><circle cx="37" cy="84" r="2"/><circle cx="58" cy="90" r="2"/><circle cx="133" cy="171" r="2"/></svg>`;
function drawPage(draw){
 return `<section class="draw-scene" aria-label="宇宙抽卡"><div class="draw-intro"><h2>宇宙抽卡</h2><p>選一張卡片，造訪一位收藏者的宇宙。</p></div><div class="tarot-deck ${draw?'has-selection':''}" aria-busy="${!!draw}">${Array.from({length:5},(_,n)=>`<button class="tarot-card ${draw?.index===n?'is-selected':''}" style="--offset:${n-2};--distance:${Math.abs(n-2)}" data-action="draw-card" data-index="${n}" aria-label="抽取第 ${n+1} 張卡片" ${draw?'disabled':''}><span class="tarot-inner"><span class="tarot-back">${cardBack()}</span><span class="tarot-front" aria-hidden="true">${draw?.index===n?`<span class="draw-avatar">${avatarMarkup(draw.user.data.profile)}</span><b>${e(draw.user.data.profile.nickname)}</b><span>${e(draw.user.data.profile.universeName)}</span><small>${draw.user.data.planets.length} 顆作品星球</small>`:''}</span></span></button>`).join('')}</div><div class="draw-footer"><p class="draw-status" role="status" aria-live="polite">${draw?'正在揭曉收藏者…':''}</p><button class="button secondary" data-action="shuffle-deck" ${draw?'disabled':''}>${icon('rotate')}重新抽卡</button></div></section>`;
}
export function universePreview(user){
 return `<a class="universe-preview" href="${visitHref(user.id)}" aria-label="造訪${e(user.data.profile.nickname)}的宇宙">${user.data.planets.map((p,n)=>`<span class="preview-world preview-world-${n}">${planetArt(p.color,p.shape)}</span>`).join('')}</a>`;
}
function recommendations(own){
 const users=DEMO_USERS.map(user=>({user,shared:commonWorks(own,user.data)})).sort((a,b)=>b.shared.length-a.shared.length);
 return `<p class="explore-note">依共同作品數量排序。</p><div class="explorer-grid">${users.map(({user:u,shared})=>`<article class="explorer-card">${universePreview(u)}<div class="explorer-info"><div class="explorer-owner"><span class="explorer-avatar">${avatarMarkup(u.data.profile)}</span><div><h2>${e(u.data.profile.universeName)}</h2><p>${e(u.data.profile.nickname)}</p></div></div><p class="shared-count">${shared.length} 部共同作品</p><div class="shared-worknames">${shared.length?tagsMarkup(shared):'<p>目前沒有共同作品。</p>'}</div><div class="explorer-actions"><a href="${visitHref(u.id,'/profile')}">查看檔案</a><a class="button secondary" href="${visitHref(u.id)}">造訪宇宙${icon('right')}</a></div></div></article>`).join('')}</div>`;
}
function workDiscovery(filters,own){
 const q=normalizeWork(filters.search),users=[...DEMO_USERS,{id:null,data:own}],works=new Map();
 for(const {data} of users)for(const {name} of data.planets){
  const key=workKey(name);
  if(!works.has(key))works.set(key,demoWorkName(name)??name);
 }
 for(const {name} of own.works){
  const key=workKey(name);
  if(!works.has(key))works.set(key,demoWorkName(name)??name);
 }
 const selectedKey=workKey(filters.selectedWork),selected=works.get(selectedKey);
 const search=`<div class="explore-toolbar"><label class="explore-search">${icon('search')}<input id="explore-search" type="search" value="${e(filters.search)}" placeholder="搜尋作品名稱" aria-label="搜尋作品名稱" aria-controls="work-search-content"></label></div>`;
 const suggestion=(name,recent=false)=>`<button class="work-suggestion" data-action="select-explore-work" data-work="${e(name)}">${icon(recent?'clock':'search')}<span>${e(name)}</span>${icon('right')}</button>`;
 let content;
 if(selected){
  const owners=users.map(user=>({user,planets:user.data.planets.filter(p=>workKey(p.name)===selectedKey)})).filter(({planets})=>planets.length);
  const cards=owners.flatMap(({user,planets})=>{
   const profile=profileOf(user.data),profileHref=user.id?visitHref(user.id,'/profile'):'#/profile';
   return planets.map(p=>{
    const planetHref=user.id?visitPlanetHref(user.id,p.id):'#'+encodeURIComponent(p.id);
    return `<article class="work-visit-card">${planetArt(p.color,p.shape)}<span><b>${e(profile.nickname)}${user.id?'':'（你）'}</b><small>${e(profile.universeName)}</small><small>${publicItemCount(user.data,[p])} 件公開展示收藏</small><a href="${profileHref}">查看檔案</a><a class="button secondary" href="${planetHref}">造訪作品星球 ${icon('right')}</a></span></article>`;
   });
  });
  const results=cards.length?`<p class="explore-note">${owners.length} 位收藏者</p><div class="work-results-grid">${cards.join('')}</div>`:'<p class="explore-note">目前沒有可造訪的作品星球。</p>';
  content=`<h2 id="work-results-heading" tabindex="-1">${e(selected)}</h2>${results}`;
 }else if(q){
  const matches=[...works.values()].filter(name=>(workSearchNames.get(name)??[normalizeWork(name)]).some(alias=>alias.includes(q)));
  content=`<p class="explore-note" role="status">${matches.length?'符合的作品':'找不到符合的作品'}</p><div class="work-suggestions">${matches.map(name=>suggestion(name)).join('')}</div>`;
 }else{
  const recent=[...new Set((filters.recent||[]).map(name=>works.get(workKey(name))).filter(Boolean))];
  const ownNames=ownWorkKeys(own);
  const related=[...works.values()].filter(name=>ownNames.has(workKey(name))&&!recent.includes(name)).slice(0,3);
  content=`${recent.length?`<section class="work-search-section"><h2>近期搜尋</h2><div class="work-suggestions">${recent.map(name=>suggestion(name,true)).join('')}</div></section>`:''}${related.length?`<section class="work-search-section"><h2>相關作品</h2><div class="work-suggestions">${related.map(name=>suggestion(name)).join('')}</div></section>`:''}${!recent.length&&!related.length?'<p class="explore-note">輸入作品名稱，尋找收藏者與星球。</p>':''}`;
 }
 return `<section class="work-discovery ${selected?'has-results':''}" aria-label="作品搜尋">${search}<div id="work-search-content">${content}</div></section>`;
}
export function explorePage(filters,own,{draw=null}={}){
 const tabs=[['draw','宇宙抽卡','cards'],['people','同好推薦','users'],['works','作品探索','search']];
 return `<section class="social-page explore-page"><div class="explore-heading"><h1>探索宇宙</h1><button class="button secondary" data-action="saved-universes">${icon('bookmark')}我的探索紀錄</button></div><nav class="explore-tabs" aria-label="探索分頁">${tabs.map(([view,label,symbol])=>`<button id="explore-tab-${view}" data-action="explore-mode" data-view="${view}" aria-pressed="${filters.view===view}" aria-controls="explore-content">${icon(symbol)}<span>${label}</span></button>`).join('')}</nav><div id="explore-content" aria-labelledby="explore-tab-${filters.view}">${filters.view==='draw'?drawPage(draw):filters.view==='people'?recommendations(own):workDiscovery(filters,own)}</div></section>`;
}
