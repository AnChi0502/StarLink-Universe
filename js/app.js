import {isPlanetLit,toggleStarlight,starlightButton} from './starlight.js';
import {savedUniverseIds,toggleSavedUniverse,universeBookmarkButton,openSavedUniverses,closeSavedUniverses} from './universe-bookmarks.js';
import {openMessageBoard,closeMessageBoard} from './message-board.js';
import {findObjectPosition,constrainObject,ROOM_RATIO} from './room-geometry.js';
import {DEMO_USERS,demoWorkName,profileOf,avatarMarkup,isVisitPath,visitRoute,visitHref,visitPlanetHref,visitBanner,profilePage,explorePage} from './social.js';
import {hydrateIcons} from './icons.js';
import {tagEditorMarkup,bindTagEditor} from './tags.js';
import {PLANET_SHAPES} from './planet-art.js';
import {isPicture,roomBackground,posterEditorMarkup,bindPosterEditor,roomSettings,createRoom,makeObject,addAsset,pruneItemObjects,referencedAssetIds,setDisplayContent,objectStyle,roomEditorContent,badgeMarkup,BADGE_STYLES,CABINET_PRESETS,cabinetColor,bindSpacePointers,OBJECT_CATALOG} from './room.js';
import {collectionPage,collectionTypes,workName} from './collection.js';
import {universeScene,roomScene,scenePanel} from './scenes.js';
import {COLORS,TYPES} from './data.js';
import {read,write,loadDisplayUniverse} from './store.js';
import {compressPhoto,discardDraft,imageSource,pruneImageCache} from './images.js';
import {SEARCH_KEY,createBackup,parseBackup,restoreBackup,resetPersonalUniverse} from './backup.js';
hydrateIcons();
const initial=await read(); let state=initial.data;
const app=document.querySelector('#app'), editor=document.querySelector('#editor'), form=document.querySelector('#editor-form');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>crypto.randomUUID();
let submitEditor, timer,roomResizeObserver,roomEntryTimer,lastRoomRoute;
const roomUndo=new Map();
let saveQueue=Promise.resolve();
function queueSave(task){
 const result=saveQueue.then(task);
 saveQueue=result.catch(()=>{});
 return result;
}
function cleanImageCache(){
 pruneImageCache(state,[...roomUndo.values()].flatMap(history=>history.flatMap(snapshot=>snapshot.assets)));
}
function toast(message){const feedback=document.querySelector('#backup-dialog[open] [data-feedback]')||app.querySelector('.scene-panel[open] .scene-feedback');if(feedback)feedback.textContent=message;const el=document.querySelector('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('visible'),4500);}
async function commit(change,message,{roomId,undo=false}={}){
 if(isVisitPath(location.hash))return false;
 return queueSave(async ()=>{
  try{
   const previous=state,next=structuredClone(state);
   if(change(next)===false)return false;
   const used=referencedAssetIds(next.planets),previouslyUsed=referencedAssetIds(previous.planets);
   next.assets=next.assets.filter(asset=>used.has(asset.id)||!previouslyUsed.has(asset.id));
   state=await write(next);
   updateRoomHistory(previous,roomId,undo);
   cleanImageCache();
   render();if(message)toast(message);return true;
  }catch(e){if(editor.open)document.querySelector('#form-error').textContent=e.message;else toast(e.message);return false;}
 });
}
function updateRoomHistory(previous,roomId,undo){
 for(const id of new Set([...roomUndo.keys(),...(roomId?[roomId]:[])])){
  const before=previous.planets.find(p=>p.id===id),after=state.planets.find(p=>p.id===id);
  if(!before||!after||before.workId!==after.workId){roomUndo.delete(id);continue;}
  if(id===roomId&&undo){
   const history=roomUndo.get(id);history.pop();if(!history.length)roomUndo.delete(id);
   continue;
  }
  if(JSON.stringify(before.room.objects)===JSON.stringify(after.room.objects))continue;
  if(id!==roomId){roomUndo.delete(id);continue;}
  const history=roomUndo.get(id)??[],used=referencedAssetIds([before]);
  history.push({objects:before.room.objects,assets:previous.assets.filter(a=>used.has(a.id))});
  if(history.length>25)history.shift();
  roomUndo.set(id,history);
 }
}
const planetItems=(p,data=state)=>data.items.filter(i=>i.workId===p.workId);
function findOrCreateWork(s,name){let work=s.works.find(w=>w.name.trim().toLocaleLowerCase()===name.toLocaleLowerCase());if(!work){work={id:uid(),name};s.works.push(work);}return work;}
const workOptions=()=>`<datalist id="work-names">${state.works.map(w=>`<option value="${esc(w.name)}"></option>`).join('')}</datalist>`;
function current(){const visit=visitRoute(location.hash);if(visit)return visit.page==='planet'?visit.user.data.planets.find(p=>p.id===visit.planetId):null;try{return state.planets.find(p=>p.id===decodeURIComponent(location.hash.slice(1)));}catch{return null;}}
const ui={editorPositions:{},inspectorMode:null,backgroundDrafts:{},draftPlanetId:null,backgroundDraft:null,displayLabel:'',panel:null,cabinetId:null,selectedObject:null,roomEnteredAt:0,materialTab:'furniture',roomMode:'admire',itemId:null,detailFrom:'cabinet',filters:{search:'',work:'',type:'',sort:'created-desc',view:'gallery'},explore:{view:'draw',search:'',selectedWork:'',recent:[]}};
let draw=null,lastDrawId=null,drawTimers=[],drawTransition=null;
function loadRecentSearches(){
 try{
  const saved=JSON.parse(localStorage.getItem(SEARCH_KEY)||'[]');
  return Array.isArray(saved)?[...new Set(saved.filter(name=>typeof name==='string'&&name.trim()).map(name=>demoWorkName(name)??name))].slice(0,8):[];
 }catch{return [];}
}
ui.explore.recent=loadRecentSearches();
function selectExploreWork(value){
 if(!value)return;
 const name=demoWorkName(value)??value;
 ui.explore.search=name;ui.explore.selectedWork=name;
 ui.explore.recent=[name,...ui.explore.recent.filter(w=>w!==name)].slice(0,8);
 try{localStorage.setItem(SEARCH_KEY,JSON.stringify(ui.explore.recent));}catch{}
 render();app.querySelector('#work-results-heading')?.focus({preventScroll:true});
}
function cancelDraw(preserveTransition=false){
 drawTimers.forEach(clearTimeout);drawTimers=[];draw=null;
 if(!preserveTransition&&drawTransition){drawTransition.overlay.remove();drawTransition=null;}
}
function enterDrawUniverse(user){
 const duration=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:450;
 const overlay=document.createElement('div');overlay.className='draw-transition';overlay.setAttribute('aria-hidden','true');document.body.append(overlay);
 drawTransition={overlay,destination:visitHref(user.id),duration};
 app.querySelector('.tarot-deck')?.classList.add('is-departing');
 overlay.getBoundingClientRect();
 overlay.classList.add('is-covered');
 drawTimers.push(setTimeout(()=>{location.hash=visitHref(user.id);},duration));
}
function finishDrawTransition(){
 const transition=drawTransition;if(!transition)return;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(drawTransition!==transition)return;
  transition.overlay.classList.remove('is-covered');
  setTimeout(()=>{transition.overlay.remove();if(drawTransition===transition)drawTransition=null;},transition.duration);
 }));
}
function drawCard(index){
 if(draw||location.hash!=='#/explore'||ui.explore.view!=='draw'||!Number.isInteger(index)||index<0||index>4)return;
 const candidates=DEMO_USERS.filter(u=>u.id!==lastDrawId),available=candidates.length?candidates:DEMO_USERS;
 const user=available[Math.floor(Math.random()*available.length)];
 lastDrawId=user.id;draw={index,user};render();
 drawTimers.push(setTimeout(()=>{
  app.querySelector('.tarot-deck')?.classList.add('is-revealed');
  const status=app.querySelector('.draw-status');if(status)status.textContent=`${user.data.profile.nickname} · ${user.data.profile.universeName}，即將進入宇宙。`;
 },750));
 drawTimers.push(setTimeout(()=>enterDrawUniverse(user),2200));
}
const inLibrary=()=>location.hash==='#/collection';
function render(){
 rememberRoomEditor();
 roomResizeObserver?.disconnect();
 const visit=visitRoute(location.hash),p=current(),library=inLibrary(),exploring=location.hash==='#/explore',ownProfile=location.hash==='#/profile',invalidVisit=isVisitPath(location.hash)&&!visit;
 if(p&&!visit&&ui.draftPlanetId!==p.id){ui.draftPlanetId=p.id;ui.backgroundDraft=ui.backgroundDrafts[p.id]||null;}
 if(p&&lastRoomRoute!==location.hash)ui.roomEnteredAt=Date.now();
 lastRoomRoute=p?location.hash:null;
 const profile=profileOf(state);
 document.body.classList.toggle('in-planet',!!p||library);document.body.classList.toggle('in-room',!!p);
 document.body.classList.toggle('in-library',library);
 document.body.classList.toggle('is-visiting',!!visit||invalidVisit);
 document.body.classList.toggle('social-route',exploring||ownProfile||invalidVisit||visit?.page==='profile');
 document.querySelector('#universe-nav').classList.toggle('active',!visit&&!invalidVisit&&!library&&!exploring&&!ownProfile);
 document.querySelector('#explore-nav').classList.toggle('active',exploring||!!visit||invalidVisit);
 document.querySelector('#collection-nav').classList.toggle('active',library);
 document.querySelector('#profile-avatar').innerHTML=avatarMarkup(profile);
 document.querySelector('#profile-nickname').textContent=profile.nickname;
 document.querySelector('#guide-btn').hidden=!!visit||invalidVisit;
 document.querySelector('#profile-link').setAttribute('aria-label',`${profile.nickname}的個人檔案`);
 if(invalidVisit){
  ui.panel=null;
  app.innerHTML='<section class="social-page"><p>找不到這位收藏者的宇宙。</p><a href="#/explore">返回探索宇宙</a></section>';
 }else if(visit){
  const data=visit.user.data,id=visit.user.id;let saved=false;try{saved=savedUniverseIds().has(id);}catch{}
  let lit=false;try{if(p)lit=isPlanetLit(id,p.id);}catch{}
  const context={assets:data.assets||[],visitor:true,roomAction:p?starlightButton(id,p.id,lit):'',profile:profileOf(data),profileHref:visitHref(id,'/profile'),universeHref:visitHref(id),planetHref:planetId=>visitPlanetHref(id,planetId)},viewUi={...ui,visitor:true,roomMode:'admire'};
  if(!['cabinet','detail','info'].includes(ui.panel))ui.panel=null;
  viewUi.panel=ui.panel;
  if(ui.panel==='detail'&&(!p||!planetItems(p,data).some(i=>i.id===ui.itemId))){ui.panel=null;viewUi.panel=null;}
  app.innerHTML=visitBanner(visit.user,visit.page,{universeAction:universeBookmarkButton(id,saved)})+(visit.page==='profile'?profilePage(data,{visitorId:id,own:state}):visit.page==='planet'?(p?roomScene(p,planetItems(p,data),viewUi,context)+scenePanel(p,planetItems(p,data),viewUi):`<section class="social-page"><p>找不到這顆星球。</p><a href="${visitHref(id)}">返回對方宇宙</a></section>`):universeScene(data,context));
 }else if(exploring){app.innerHTML=explorePage(ui.explore,state,{draw});}
 else if(ownProfile){app.innerHTML=profilePage(state);}
 else if(library){
  if(ui.panel==='detail'&&!state.items.some(i=>i.id===ui.itemId))ui.panel=null;
  const selected=state.items.find(i=>i.id===ui.itemId),owner=selected?(state.planets.find(p=>p.workId===selected.workId)||{color:'#b79ac8',name:workName(state,selected.workId),workId:selected.workId}):null;
  app.innerHTML=collectionPage(state,ui.filters)+(ui.panel==='detail'&&owner?scenePanel(owner,state.items.filter(i=>i.workId===owner.workId),ui):'');
 }else if(p){
  const items=planetItems(p);
  if(ui.panel==='detail'&&!items.some(i=>i.id===ui.itemId))ui.panel='collection';
  if(!p.room.objects.some(o=>o.id===ui.selectedObject))ui.selectedObject=null;
  app.innerHTML=roomScene(p,items,ui,{assets:state.assets,canUndo:!!roomUndo.get(p.id)?.length,profile})+scenePanel(p,items,ui);
 }else{ui.panel=null;app.innerHTML=universeScene(state,{profile,profileHref:'#/profile'});}
 hydrateIcons(app);
 restoreRoomEditor();
 fitVisitorNavigation();
 fitUniverse();
 if(p){fitRoom();clearTimeout(roomEntryTimer);const entry=app.querySelector('.room-entry');if(entry)roomEntryTimer=setTimeout(()=>entry.remove(),Math.max(0,3600-(Date.now()-ui.roomEnteredAt)));}
 if(p&&!visit)bindSpacePointers(app,p,ui,selectObject,(id,draft)=>finishTransform(p.id,id,draft));
 const panel=app.querySelector('.scene-panel');
 if(panel){panel.insertAdjacentHTML('beforeend','<p class="scene-feedback" role="status"></p>');panel.showModal();panel.addEventListener('cancel',e=>{e.preventDefault();closePanel();});}
}
function syncUniverseBookmark(){
 const visit=visitRoute(location.hash),button=app.querySelector('.universe-bookmark');if(!visit||!button)return;
 const saved=savedUniverseIds().has(visit.user.id),label=saved?'取消收藏宇宙':'收藏宇宙';
 button.setAttribute('aria-pressed',String(saved));button.setAttribute('aria-label',label);button.title=label;button.querySelector('span').textContent=saved?'已收藏':'收藏宇宙';
}
function syncStarlight(animate=false){
 const visit=visitRoute(location.hash),p=current(),button=app.querySelector('.starlight-button');if(!visit||!p||!button)return;
 const lit=isPlanetLit(visit.user.id,p.id);button.setAttribute('aria-pressed',String(lit));
 button.setAttribute('aria-label',lit?'取消點亮星星':'點亮星星');button.querySelector('span').textContent=lit?'已點亮':'點亮星星';
 button.classList.remove('is-lighting');
 if(animate&&lit){button.offsetWidth;button.classList.add('is-lighting');}
}
function syncExplorationState(){syncUniverseBookmark();syncStarlight();}
function editProfile(){
 const p=profileOf(state);let avatar=p.avatar,pending=Promise.resolve(),active=true,token=0,tags;
 openEditor(`<h2>編輯個人檔案</h2><div class="profile-avatar-editor"><span class="profile-editor-avatar" id="avatar-preview">${avatarMarkup(p)}</span><div><label class="button secondary" for="avatar-file">更換頭像</label><input type="file" id="avatar-file" accept="image/jpeg,image/png,image/webp" hidden><button class="text-button" type="button" id="remove-avatar">使用預設頭像</button><small>圖片上限 12 MB，儲存前會縮小尺寸。</small><span id="avatar-status" role="status"></span></div></div><label>暱稱 <span>必填</span><input name="nickname" required maxlength="40" value="${esc(p.nickname)}" placeholder="輸入暱稱"></label><label>宇宙名稱 <span>必填</span><input name="universeName" required maxlength="60" value="${esc(p.universeName)}" placeholder="輸入宇宙名稱"></label><label>自我介紹<textarea name="bio" maxlength="500" rows="3" placeholder="簡單介紹自己">${esc(p.bio)}</textarea></label>${tagEditorMarkup('興趣標籤')}<label>推角資訊 <span>選填</span><textarea name="favoriteCharacters" maxlength="200" rows="2" placeholder="喜歡的角色或其他補充">${esc(p.favoriteCharacters)}</textarea></label>`,async fd=>{
  const nickname=fd.get('nickname').trim(),universeName=fd.get('universeName').trim();if(!nickname||!universeName)throw Error('請輸入暱稱與宇宙名稱。');
  await pending;if(!active)return;const interests=tags.value();
  if(await commit(s=>s.profile={...p,avatar,nickname,universeName,bio:fd.get('bio').trim(),interests,favoriteCharacters:fd.get('favoriteCharacters').trim()},'個人檔案已儲存。'))editor.close();
 });
 tags=bindTagEditor(form,p.interests);editor.addEventListener('close',()=>{active=false;discardDraft(avatar);},{once:true});
 const fileInput=form.querySelector('#avatar-file'),status=form.querySelector('#avatar-status'),paint=()=>{form.querySelector('#avatar-preview').innerHTML=avatarMarkup({...p,avatar});};
 fileInput.onchange=()=>{const file=fileInput.files[0];if(!file)return;const id=++token;status.textContent='正在處理圖片…';document.querySelector('#form-error').textContent='';pending=compressPhoto(file).then(result=>{if(!active||id!==token){discardDraft(result.src);return;}discardDraft(avatar);avatar=result.src;paint();status.textContent='頭像已載入，儲存後生效。';}).catch(error=>{if(!active||id!==token)return;status.textContent='';document.querySelector('#form-error').textContent=error.message;throw error;});pending.catch(()=>{});};
 form.querySelector('#remove-avatar').onclick=()=>{token++;pending=Promise.resolve();discardDraft(avatar);avatar='';fileInput.value='';status.textContent='';document.querySelector('#form-error').textContent='';paint();};
}
function closePanel(){const previous=ui.panel;ui.panel=null;render();if(previous!=='collection')app.querySelector(inLibrary()?'#collection-search':previous==='info'?'[data-action="info"]':'.space-object[data-action="open-cabinet"]')?.focus();}
function saveRoom(p,change,message){
 return commit(s=>{const target=s.planets.find(x=>x.id===p.id);target.room=roomSettings(target);return change(target.room);},message,{roomId:p.id});
}
function undoRoomChange(){
 const p=current();
 if(!roomUndo.has(p?.id)||ui.roomMode!=='arrange'||isVisitPath(location.hash))return false;
 displayUpload++;
 return commit(s=>{
  const snapshot=roomUndo.get(p.id)?.at(-1);
  if(!snapshot)return false;
  const target=s.planets.find(planet=>planet.id===p.id);
  target.room.objects=structuredClone(snapshot.objects);
  const items=new Set(planetItems(target,s).map(i=>i.id));
  pruneItemObjects(target,id=>!items.has(id));
  const used=referencedAssetIds([target]);
  for(const asset of snapshot.assets){
   if(!used.has(asset.id)||s.assets.some(a=>a.id===asset.id))continue;
   const existing=s.assets.find(a=>a.src===asset.src);
   if(existing)for(const o of target.room.objects){if(o.assetId===asset.id)o.assetId=existing.id;}
   else s.assets.push(asset);
  }
 },'已復原上一步布置。',{roomId:p.id,undo:true});
}
function rememberRoomEditor(){
 const content=app.querySelector('.room-editor-content[data-panel-key]');if(!content)return;
 ui.editorPositions[content.dataset.panelKey]={top:content.scrollTop};
}
function restoreRoomEditor(){
 const content=app.querySelector('.room-editor-content[data-panel-key]'),position=ui.editorPositions[content?.dataset.panelKey];if(!content||!position)return;
 content.scrollTop=position.top;
}
function selectObject(id){
 const p=current();if(!p||visitRoute(location.hash)||ui.roomMode!=='arrange'||(id&&!p.room.objects.some(o=>o.id===id)))return;
 rememberRoomEditor();
 ui.selectedObject=id;ui.inspectorMode=id?'object':null;if(p.room.objects.some(o=>o.id===id&&o.kind==='cabinet'))ui.cabinetId=id;
 app.querySelectorAll('[data-object-id]').forEach(el=>el.classList.toggle('selected',el.dataset.objectId===id));
 const panel=app.querySelector('.room-editor');if(panel){panel.innerHTML=roomEditorContent(p,planetItems(p),ui);hydrateIcons(panel);restoreRoomEditor();}
}
async function finishTransform(planetId,id,values){
 const p=current();if(!p||p.id!==planetId||visitRoute(location.hash)||ui.roomMode!=='arrange')return;
 if(!await saveRoom(p,room=>{
  const target=room.objects.find(o=>o.id===id);
  if(!target)return false;
  const changes=typeof values==='function'?values(target):values;
  const bounded=constrainObject({...target,...changes}),keys=['x','y','scale','rotation'];
  if(keys.every(key=>bounded[key]===target[key]))return false;
  for(const key of keys)target[key]=bounded[key];
 }))render();
}
async function addSpaceObject(kind,values={}){
 const p=current();if(!p||visitRoute(location.hash)||ui.roomMode!=='arrange'||!Object.hasOwn(OBJECT_CATALOG,kind))return;
 if(p.room.objects.length>=200){toast('每個空間最多放置 200 個物件。');return;}
 const id=uid(),previous=ui.selectedObject,mode=ui.inspectorMode;
 ui.selectedObject=id;ui.inspectorMode='object';
 if(!await saveRoom(p,room=>{
  if(room.objects.length>=200)throw Error('每個空間最多放置 200 個物件。');
  const sorted=[...room.objects].sort((a,b)=>a.z-b.z);sorted.forEach((o,n)=>o.z=n);
  room.objects.push(findObjectPosition(makeObject(kind,{id,z:sorted.length,...values}),room.objects));
 },'物件已加入。')&&ui.selectedObject===id){ui.selectedObject=previous;ui.inspectorMode=mode;}
}
function selectedChange(change,message){const p=current(),id=ui.selectedObject;if(!p||visitRoute(location.hash)||ui.roomMode!=='arrange')return;saveRoom(p,room=>{const o=room.objects.find(o=>o.id===id);if(o){Object.assign(o,constrainObject(o));change(o,room);Object.assign(o,constrainObject(o));}},message);}
const backgroundKeys=['backgroundTheme','background','wall','floor','wallStyle','floorStyle'];
function removeSelectedObject(){
 const p=current(),id=ui.selectedObject,mode=ui.inspectorMode;
 if(!p||isVisitPath(location.hash)||ui.roomMode!=='arrange'||!p.room.objects.some(o=>o.id===id))return false;
 ui.selectedObject=null;ui.inspectorMode=null;
 saveRoom(p,r=>r.objects=r.objects.filter(o=>o.id!==id),'物件已移除。').then(saved=>{
  if(!saved&&current()?.id===p.id&&!ui.selectedObject){ui.selectedObject=id;ui.inspectorMode=mode;}
 });
 return true;
}
function editSpaceBackground(){
 const p=current();if(!p||visitRoute(location.hash)||ui.roomMode!=='arrange')return;
 if(!ui.backgroundDraft){const r=roomSettings(p);ui.backgroundDraft=Object.fromEntries(backgroundKeys.map(k=>[k,r[k]??(k==='backgroundTheme'?'custom':undefined)]));}
 ui.inspectorMode='background';ui.selectedObject=null;ui.draftPlanetId=p.id;ui.backgroundDrafts[p.id]=ui.backgroundDraft;render();
}
function previewBackground(input){
 if(!ui.backgroundDraft||visitRoute(location.hash)||ui.roomMode!=='arrange')return;
 const key=input.dataset.backgroundProp;if(!backgroundKeys.includes(key))return;
 ui.backgroundDraft[key]=input.value;const p=current(),r={...roomSettings(p),...ui.backgroundDraft},page=app.querySelector('.spatial-page'),canvas=app.querySelector('.space-canvas');
 if(!page||!canvas)return;
 page.style.setProperty('--room-backdrop',roomBackground(p,r));
 for(const [key,value] of [['background',r.background],['wall',r.wall],['floor',r.floor]])page.style.setProperty('--space-'+key,value);
 canvas.style.setProperty('--wall-color',r.wall);canvas.style.setProperty('--floor-color',r.floor);
 for(const cls of [...canvas.classList])if(cls.startsWith('wall-')||cls.startsWith('floor-'))canvas.classList.remove(cls);
 canvas.classList.add('wall-'+r.wallStyle,'floor-'+r.floorStyle);
 app.querySelectorAll('[data-action="background-theme"]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.theme===r.backgroundTheme));b.querySelector('span').style.background=roomBackground(p,{...r,backgroundTheme:b.dataset.theme});});
 app.querySelectorAll('.background-group').forEach(group=>{
  const active=group.querySelector('[aria-pressed="true"] b'),hint=group.querySelector('[data-current-background]');
  hint.hidden=!active;hint.textContent=active?'已選取：'+active.textContent:'';
 });
 const color=app.querySelector('[data-background-prop="background"]');if(color)color.disabled=r.backgroundTheme!=='custom';
}
function fitRoom(){
 roomResizeObserver?.disconnect();const wrap=app.querySelector('.space-canvas-wrap'),canvas=wrap?.querySelector('.space-canvas');if(!canvas)return;
 const fit=()=>{const style=getComputedStyle(wrap),width=wrap.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight),height=wrap.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);canvas.style.width=Math.max(1,Math.min(width,height*ROOM_RATIO))+'px';};
 fit();roomResizeObserver=new ResizeObserver(fit);roomResizeObserver.observe(wrap);
}
function fitVisitorNavigation(){
 if(!visitRoute(location.hash))return;
 const banner=app.querySelector('.visit-banner'),page=app.querySelector('.visitor-cosmos,.profile-page');if(!banner||!page)return;
 // Reserve only the toolbar's actual height when its actions wrap.
 page.style.paddingTop=`${Math.ceil(banner.getBoundingClientRect().bottom-page.getBoundingClientRect().top+32)}px`;
}
function fitUniverse(){
 const map=app.querySelector('.cosmos-worlds');if(!map)return;
 const nodes=[...map.querySelectorAll('.world-node')];
 map.style.height='';nodes.forEach(node=>node.style.top='');
 if(!nodes.length){map.style.height='320px';return;}
 // Shift the complete constellation without changing its relative distribution.
 const mapTop=map.getBoundingClientRect().top;
 const bounds=nodes.map(node=>node.getBoundingClientRect());
 const firstTop=Math.min(...bounds.map(rect=>rect.top));
 const lastBottom=Math.max(...bounds.map(rect=>rect.bottom));
 const shift=firstTop-mapTop-40;
 const tops=nodes.map(node=>parseFloat(getComputedStyle(node).top));
 nodes.forEach((node,index)=>node.style.top=`${tops[index]-shift}px`);
 map.style.height=`${Math.ceil(lastBottom-firstTop+80)}px`;
}
window.addEventListener('resize',()=>{fitVisitorNavigation();if(current())fitRoom();else fitUniverse();});
// Pointer navigation should not inherit a rectangular keyboard focus indicator.
window.addEventListener('pointerdown',()=>document.documentElement.classList.add('using-pointer'),{capture:true});
window.addEventListener('keydown',()=>document.documentElement.classList.remove('using-pointer'),{capture:true});
function activeCabinet(){return current()?.room.objects.find(o=>o.kind==='cabinet'&&o.id===ui.cabinetId);}
function editCabinet(){
 const p=current(),c=activeCabinet();if(!p||!c||ui.roomMode!=='arrange')return;
 openEditor(`<h2>展示櫃設定</h2><label>展示主題<input name="displayTitle" maxlength="60" value="${esc(c.displayTitle)}"></label><label>簡短介紹<textarea name="displayDescription" maxlength="300">${esc(c.displayDescription)}</textarea></label><label>櫃子顏色<input type="color" name="color" value="${cabinetColor(c)}"></label>`,async fd=>{
  if(await saveRoom(p,r=>{const o=r.objects.find(o=>o.id===c.id);o.displayTitle=fd.get('displayTitle').trim();o.displayDescription=fd.get('displayDescription').trim();if(fd.get('color')!==cabinetColor(c))o.color=fd.get('color');}))editor.close();
 });
}
function editCabinetSlot(n){
 const p=current(),c=activeCabinet();if(!p||!c||ui.roomMode!=='arrange'||!Number.isInteger(n)||n<0||n>5)return;
 const style=c.slotBadgeStyles?.[n]||'star';
 openEditor(`<h2>布置展示欄位 ${n+1}</h2><label>收藏<select name="itemId"><option value="">空位</option>${planetItems(p).map(i=>`<option value="${esc(i.id)}" ${c.slots[n]===i.id?'selected':''}>${esc(i.name)}</option>`).join('')}</select></label><label>徽章文字<input name="label" maxlength="8" value="${esc(c.slotLabels[n])}" aria-describedby="slot-label-count"><small id="slot-label-count" aria-live="polite"></small></label><fieldset class="badge-choices"><legend>紀念徽章樣式</legend>${BADGE_STYLES.map(([id,label])=>`<label class="badge-choice"><input type="radio" name="badgeStyle" value="${id}" ${style===id?'checked':''}>${badgeMarkup(label,id)}</label>`).join('')}</fieldset><div class="badge-preview" aria-label="徽章預覽"></div>`,async fd=>{
  const itemId=fd.get('itemId')||null,label=itemId?fd.get('label'):'',sameItem=itemId===c.slots[n];
  if(label.length>8&&(!sameItem||label!==c.slotLabels[n]))throw Error('展示標語最多 8 字。');
  if(await saveRoom(p,r=>{
   const o=r.objects.find(o=>o.id===c.id);
   o.slots[n]=itemId;
   o.slotLabels[n]=sameItem&&label===c.slotLabels[n]?label:label.trim();
   o.slotBadgeStyles??=Array(6).fill('star');
   o.slotBadgeStyles[n]=itemId?fd.get('badgeStyle'):'star';
  }))editor.close();
 });
 const label=form.elements.label,count=form.querySelector('#slot-label-count'),preview=form.querySelector('.badge-preview');
 const updatePreview=()=>{count.textContent=`${label.value.length} / 8 字${label.value.length>8?'；既有長標語可保留，修改後請縮短至 8 字。':''}`;preview.innerHTML=badgeMarkup(label.value||'珍藏紀念',form.querySelector('[name="badgeStyle"]:checked').value);};
 form.elements.itemId.onchange=()=>{
  const itemId=form.elements.itemId.value,sameItem=!!itemId&&itemId===c.slots[n];
  label.value=sameItem?c.slotLabels[n]:'';
  form.elements.badgeStyle.value=sameItem?style:'star';
  updatePreview();
 };
 label.addEventListener('input',updatePreview);form.querySelectorAll('[name="badgeStyle"]').forEach(input=>input.addEventListener('change',updatePreview));updatePreview();
}
let displayUpload=0;
function editDisplay(){
 const p=current(),o=p?.room.objects.find(o=>o.id===ui.selectedObject);if(!o||ui.roomMode!=='arrange')return;
 displayUpload++;
 const asset=state.assets.find(a=>a.id===o.assetId),items=planetItems(p);
 const draft={assetId:asset?.id,photo:asset?.src||items.find(i=>i.id===o.itemId)?.photo||'',panX:0,panY:0,zoom:1,rotation:0,...o.crop,fit:o.fit||'contain'};
 let binding;
 openEditor(`<label>綁定單件收藏<select name="boundItem"><option value="">使用圖片</option>${items.map(i=>`<option value="${esc(i.id)}" ${o.itemId===i.id?'selected':''}>${esc(i.name)}</option>`).join('')}</select></label><label>收藏顯示<select name="boundView"><option value="photo" ${o.view==='photo'?'selected':''}>實物照片</option><option value="icon" ${o.view==='icon'?'selected':''}>插畫圖示</option></select></label>${posterEditorMarkup(draft)}`,async fd=>{
  await binding.ready();if(!binding.active())return;
  const itemId=fd.get('boundItem')||undefined;
  if(await commit(data=>{
   const target=data.planets.find(x=>x.id===p.id)?.room.objects.find(x=>x.id===o.id);
   if(!target)throw Error('找不到要更新的展示物件。');
   const assetId=itemId?undefined:draft.image?addAsset(data,draft.image):draft.assetId;
   if(!itemId&&!assetId&&target.kind==='image'){target.kind='frame';target.frameStyle='none';}
   setDisplayContent(target,{itemId,assetId});target.view=fd.get('boundView');
   target.fit=draft.fit;target.crop={panX:draft.panX,panY:draft.panY,zoom:draft.zoom,rotation:draft.rotation};Object.assign(target,constrainObject(target));
  },'展示內容與圖片調整已儲存。',{roomId:p.id}))editor.close();
 });
 editor.classList.add('poster-editor');binding=bindPosterEditor(form,draft,compressPhoto);
 form.elements.posterPhoto.addEventListener('change',()=>{if(form.elements.posterPhoto.files.length)form.elements.boundItem.value='';});
 form.querySelector('[data-poster-remove]').addEventListener('click',()=>{form.elements.boundItem.value='';});
 form.elements.boundItem.onchange=()=>{
  const item=items.find(i=>i.id===form.elements.boundItem.value);
  binding.setSource({assetId:item?undefined:asset?.id,photo:item?item.photo||'':asset?.src||''});
 };
 editor.addEventListener('close',()=>{binding.dispose();editor.classList.remove('poster-editor');},{once:true});
}
async function uploadSpaceImage(file,targetId){
 const p=current();if(!p||!file||!targetId||visitRoute(location.hash)||ui.roomMode!=='arrange')return;
 const upload=++displayUpload;
 let image;
 try{
  image=await compressPhoto(file);
  if(upload!==displayUpload||current()?.id!==p.id||visitRoute(location.hash)||ui.roomMode!=='arrange')return;
  await commit(s=>{
   if(upload!==displayUpload||current()?.id!==p.id||ui.roomMode!=='arrange')return false;
   const o=s.planets.find(x=>x.id===p.id).room.objects.find(o=>o.id===targetId&&isPicture(o));
   if(!o)throw Error('找不到要更新的圖片展示。');
   setDisplayContent(o,{assetId:addAsset(s,image)});o.fit='contain';delete o.crop;
  },'圖片已更新。',{roomId:p.id});
 }catch(error){if(upload===displayUpload)toast(error.message);}
 finally{discardDraft(image?.src);}
}
function openEditor(content,handler,deletion=null){
 if(isVisitPath(location.hash))return;
 document.querySelector('#editor-fields').innerHTML=content;
 const deleteButton=form.querySelector('#editor-delete');
 deleteButton.hidden=!deletion;
 deleteButton.textContent=deletion?.label??'';
 deleteButton.onclick=deletion?.action??null;
 hydrateIcons(form);document.querySelector('#form-error').textContent='';submitEditor=handler;editor.showModal();
}
function planetEditor(id){
 const p=state.planets.find(p=>p.id===id);
 const onDeletePlanet=p?()=>confirmDelete('刪除星球？','會移除星球、房間及展示設定，相關收藏會保留。',async ()=>{
  if(await commit(s=>{s.planets=s.planets.filter(x=>x.id!==id);},'星球已刪除，收藏已保留。')){editor.close();location.hash='';}
 }):null;
 openEditor(`<h2>${p?'編輯星球':'新增星球'}</h2><label>作品 <span>必填</span><input name="workName" list="work-names" required maxlength="60" value="${esc(p?workName(state,p.workId):'')}" placeholder="選擇或輸入作品名稱">${workOptions()}</label><p class="form-intro">星球會關聯此作品的所有收藏。</p><details><summary>星球介紹（選填）</summary><label>簡介<input name="subtitle" maxlength="100" value="${esc(p?.subtitle)}" placeholder="輸入簡介"></label><label>說明<textarea name="description" maxlength="1000" rows="3" placeholder="輸入說明">${esc(p?.description)}</textarea></label></details><label>星球造型<select name="shape">${PLANET_SHAPES.map(([id,label])=>`<option value="${id}" ${id===(p?.shape||'ring')?'selected':''}>${label}</option>`).join('')}</select></label>${!p?'<label>初始空間<select name="roomTemplate"><option value="basic">基礎房間</option><option value="blank">空白空間</option></select></label>':''}<fieldset><legend>主題色</legend><div class="color-choices">${[...new Set([...COLORS,...(p?[p.color]:[])])].map((c,n)=>`<label style="--swatch:${c}"><input type="radio" name="color" value="${c}" ${c===(p?.color||COLORS[0])?'checked':''}><span aria-label="配色 ${n+1}"></span></label>`).join('')}</div></fieldset>`,async fd=>{
  const name=fd.get('workName').trim();if(!name)throw Error('請輸入作品名稱。');
  const matchingWorks=new Set(state.works.filter(w=>w.name.trim().toLocaleLowerCase()===name.toLocaleLowerCase()).map(w=>w.id));
  if(state.planets.some(x=>matchingWorks.has(x.workId)&&x.id!==id))throw Error('這個作品已經有星球。');
  if(!p&&state.planets.length>=100)throw Error('目前最多支援 100 顆星球。');
  const targetId=p?.id||uid();
  if(await commit(s=>{
   const work=matchingWorks.has(p?.workId)?s.works.find(w=>w.id===p.workId):findOrCreateWork(s,name);
   const values={name:work.name,workId:work.id,subtitle:fd.get('subtitle').trim(),description:fd.get('description').trim(),color:fd.get('color'),shape:fd.get('shape')};
   if(p){
    const target=s.planets.find(x=>x.id===id);
    if(target.workId!==work.id){
     const matchingItems=new Set(planetItems(values,s).map(i=>i.id));
     pruneItemObjects(target,itemId=>!matchingItems.has(itemId));
    }
    Object.assign(target,values);
   }else s.planets.push({id:targetId,...values,demo:false,style:'arch',room:createRoom(fd.get('roomTemplate'),values.color)});
  },p?'星球已更新。':'星球已建立。')){editor.close();if(!p)location.hash=encodeURIComponent(targetId);}
 },p?{label:'刪除星球',action:onDeletePlanet}:null);
}
function rememberCollectionType(data,type){
 if(!type||!type.trim()||TYPES.includes(type))return;
 data.customTypes??=[];
 if(!data.customTypes.includes(type))data.customTypes.push(type);
}
function itemEditor(id){
 const item=state.items.find(i=>i.id===id),workId=item?.workId||current()?.workId||ui.filters.work||'',work=state.works.find(w=>w.id===workId);
 let photo=item?.photo||'',pending=Promise.resolve(),active=true,uploadId=0,tagEditor;
 const deletion=item?{label:'刪除收藏',action:()=>confirmDelete('刪除收藏？','這件收藏也會從所有展示位置移除，此操作無法復原。',async ()=>{
  if(await commit(s=>{rememberCollectionType(s,item.type);s.items=s.items.filter(x=>x.id!==id);s.planets.forEach(p=>pruneItemObjects(p,itemId=>itemId===id));},'收藏已刪除。'))editor.close();
 })}:null;
 openEditor(`<h2>${item?'編輯收藏':'新增收藏'}</h2><label>收藏名稱 <span>必填</span><input name="name" required maxlength="60" value="${esc(item?.name)}" placeholder="輸入收藏名稱"></label><div class="form-row"><label>作品 <span>必填</span><input name="workName" list="work-names" required maxlength="60" value="${esc(work?.name)}" placeholder="選擇或輸入作品名稱">${workOptions()}</label><label>類型 <span>選填</span><input name="type" list="collection-types" maxlength="60" value="${esc(item?.type)}" placeholder="選擇或輸入類型"><datalist id="collection-types">${collectionTypes(state).map(t=>`<option value="${esc(t)}"></option>`).join('')}</datalist></label></div><div class="item-photo-field"><label class="item-photo-upload" for="item-photo-file"><span id="item-photo-preview">${photo?`<img src="${esc(imageSource(photo))}" alt="收藏照片預覽">`:'<span><span data-icon="plus"></span>新增照片</span>'}</span><span class="photo-upload-caption">${photo?'更換照片':'選擇照片'}</span></label><input id="item-photo-file" type="file" accept="image/jpeg,image/png,image/webp" hidden><div><small>JPG、PNG、WebP，原檔上限 12 MB，儲存前會壓縮。</small><button type="button" id="remove-item-photo" class="text-button" ${photo?'':'hidden'}>移除照片</button><span id="photo-upload-status" role="status"></span></div></div>${tagEditorMarkup()}<label>公開收藏故事 <span>選填，造訪者可見</span><textarea name="publicStory" maxlength="1000" rows="2" placeholder="分享這件收藏的故事">${esc(item?.publicStory)}</textarea></label><details class="item-secondary"><summary>其他資訊（選填）</summary><div class="form-row"><label>購入金額（NT$）<input name="amount" type="number" min="0" max="999999999" step="0.01" value="${esc(item?.amount)}" placeholder="輸入金額"></label><label>收藏日期<input type="date" name="date" value="${esc(item?.date)}"></label></div><label>私人備註<textarea name="note" rows="3" maxlength="1000" placeholder="輸入備註">${esc(item?.note)}</textarea></label></details>`,async fd=>{
  const name=fd.get('name').trim(),workNameValue=fd.get('workName').trim();if(!name||!workNameValue)throw Error('請輸入收藏名稱與作品。');if(!item&&state.items.length>=500)throw Error('目前最多支援 500 件收藏。');
  await pending;if(!active)return;const tags=tagEditor.value();
  const amount=fd.get('amount').trim()===''?null:Number(fd.get('amount'));
  if(amount!==null&&(!Number.isFinite(amount)||amount<0||amount>999999999))throw Error('請輸入有效的購入金額。');
  if(await commit(s=>{
   const work=findOrCreateWork(s,workNameValue),type=fd.get('type').trim(),values={name,workId:work.id,type,date:fd.get('date'),note:fd.get('note').trim(),photo,amount,tags,publicStory:fd.get('publicStory').trim()};
   rememberCollectionType(s,item?.type);
   rememberCollectionType(s,type);
   if(item){if(item.workId!==work.id)s.planets.forEach(p=>pruneItemObjects(p,itemId=>itemId===id));Object.assign(s.items.find(x=>x.id===id),values);}else s.items.push({id:uid(),...values,createdAt:new Date().toISOString(),demo:false});
  },item?'收藏已更新。':'收藏已新增。'))editor.close();
 },deletion);
 tagEditor=bindTagEditor(form,item?.tags||[]);
 editor.addEventListener('close',()=>{active=false;discardDraft(photo);},{once:true});
 const fileInput=document.querySelector('#item-photo-file'),preview=document.querySelector('#item-photo-preview'),remove=document.querySelector('#remove-item-photo'),status=document.querySelector('#photo-upload-status');
 const paintPhoto=()=>{preview.innerHTML=photo?`<img src="${esc(imageSource(photo))}" alt="收藏照片預覽">`:'<span><span data-icon="plus"></span>新增照片</span>';remove.hidden=!photo;form.querySelector('.photo-upload-caption').textContent=photo?'更換照片':'選擇照片';hydrateIcons(form);};
 fileInput.onchange=()=>{const file=fileInput.files[0];if(!file)return;const token=++uploadId;status.textContent='正在處理照片…';document.querySelector('#form-error').textContent='';pending=compressPhoto(file).then(result=>{if(!active||token!==uploadId){discardDraft(result.src);return;}discardDraft(photo);photo=result.src;paintPhoto();status.textContent='照片已載入，儲存後生效。';}).catch(error=>{if(!active||token!==uploadId)return;status.textContent='';document.querySelector('#form-error').textContent=error.message;throw error;});pending.catch(()=>{});};
 remove.onclick=()=>{uploadId++;pending=Promise.resolve();discardDraft(photo);photo='';fileInput.value='';status.textContent='';document.querySelector('#form-error').textContent='';paintPhoto();};
}
function confirmDelete(title,copy,action,label='確認刪除'){
 const d=document.querySelector('#confirm-dialog'),confirm=document.querySelector('#confirm-yes');
 document.querySelector('#confirm-title').textContent=title;document.querySelector('#confirm-copy').textContent=copy;
 confirm.textContent=label;confirm.onclick=()=>{d.close();action();};d.showModal();
}
form.addEventListener('submit',async e=>{e.preventDefault();const b=form.querySelector('[type=submit]');b.disabled=true;try{await submitEditor(new FormData(form));}catch(e){document.querySelector('#form-error').textContent=e.message;}finally{b.disabled=false;}});
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>editor.close());
document.querySelectorAll('[data-confirm-cancel]').forEach(b=>b.onclick=()=>document.querySelector('#confirm-dialog').close());
const guide=document.querySelector('#guide');document.querySelector('#guide-btn').onclick=()=>guide.showModal();document.querySelector('[data-guide-close]').onclick=()=>guide.close();
const backupDialog=document.querySelector('#backup-dialog');
function openBackup(){
 backupDialog.querySelector('[data-feedback]').textContent='';
 if(!backupDialog.open)backupDialog.showModal();
}
document.querySelector('[data-guide-backup]').onclick=openBackup;
document.querySelector('[data-backup-close]').onclick=()=>backupDialog.close();

function applyRestoredData(persist,message,{social=false}={}){
 return queueSave(async ()=>{
  try{state=await persist();}catch(error){toast(error.message);return;}
  roomUndo.clear();
  cleanImageCache();
  if(social)Object.assign(ui.explore,{search:'',selectedWork:'',recent:loadRecentSearches()});
  Object.assign(ui.filters,{search:'',work:'',type:''});
  ui.backgroundDrafts={};ui.backgroundDraft=null;ui.draftPlanetId=null;ui.editorPositions={};
  ui.panel=null;ui.roomMode='admire';ui.selectedObject=null;ui.inspectorMode=null;ui.cabinetId=null;ui.cabinetView=null;
  backupDialog.close();guide.close();location.hash='';render();toast(message);
 });
}
async function confirmDisplayRestore(button){
 button.disabled=true;
 try{
  const display=await loadDisplayUniverse();
  if(location.hash!=='#/profile'||!button.isConnected||document.querySelector('#confirm-dialog').open)return;
  confirmDelete('還原展示宇宙？','會以預設展示資料取代目前的個人檔案、星球、房間及收藏。社群互動紀錄會保留。請先備份目前資料。',
   ()=>applyRestoredData(()=>write(display,{restore:true}),'已還原展示宇宙。'),'確認還原');
 }catch(error){toast(error.message);}
 finally{button.disabled=false;}
}
app.addEventListener('click',async e=>{
 const b=e.target.closest('[data-action]');if(!b||ui.suppressObjectClick||e.target.closest('[data-transform]'))return;
 if(isVisitPath(location.hash)&&!['open-cabinet','detail','detail-back','close-panel','info','display-view','message-board','toggle-universe-bookmark','toggle-starlight'].includes(b.dataset.action))return;
 switch(b.dataset.action){
 case 'saved-universes':try{if(draw){cancelDraw();render();}openSavedUniverses(syncExplorationState);}catch(error){toast(error.message);}break;
 case 'toggle-universe-bookmark':{const visit=visitRoute(location.hash);if(!visit||visit.user.id!==b.dataset.universeId)break;try{toggleSavedUniverse(visit.user.id);syncUniverseBookmark();}catch(error){toast(error.message);}break;}
 case 'toggle-starlight':{const visit=visitRoute(location.hash),p=current();if(!visit||!p||b.dataset.universeId!==visit.user.id||b.dataset.planetId!==p.id)break;try{toggleStarlight(visit.user.id,p.id);syncStarlight(true);}catch(error){toast(error.message);}break;}
 case 'message-board':{const visit=visitRoute(location.hash);try{await openMessageBoard({universeId:visit?.user.id,universeName:profileOf(visit?.user.data||state).universeName,profile:profileOf(state),ownData:state});}catch(error){toast(error.message);}break;}
 case 'edit-profile':editProfile();break;
 case 'explore-mode':if(['draw','people','works'].includes(b.dataset.view)){cancelDraw();ui.explore.view=b.dataset.view;render();if(e.detail===0)app.querySelector(`[data-action="explore-mode"][data-view="${ui.explore.view}"]`)?.focus({preventScroll:true});}break;
 case 'select-explore-work':selectExploreWork(b.dataset.work);break;
 case 'draw-card':drawCard(Number(b.dataset.index));break;
 case 'shuffle-deck':cancelDraw();render();app.querySelector('[data-action="draw-card"][data-index="2"]')?.focus({preventScroll:true});break;
 case 'new-planet':planetEditor();break;
 case 'edit-planet':planetEditor(b.dataset.id);break;
 case 'new-item':itemEditor();break;
 case 'room-mode':if(['admire','arrange'].includes(b.dataset.mode)){ui.roomMode=b.dataset.mode;ui.inspectorMode=null;ui.selectedObject=null;render();}break;
 case 'space-object':selectObject(b.dataset.id);break;
 case 'close-inspector':selectObject(null);break;
 case 'material-tab':if(['furniture','decor','display','items'].includes(b.dataset.tab)){ui.materialTab=b.dataset.tab;ui.selectedObject=null;ui.inspectorMode=null;render();}break;
 case 'space-background':editSpaceBackground();break;
 case 'cancel-background':delete ui.backgroundDrafts[current()?.id];ui.backgroundDraft=null;ui.inspectorMode=null;render();break;
 case 'save-background':{const p=current(),draft=ui.backgroundDraft;if(!p||!draft||ui.roomMode!=='arrange')break;delete ui.backgroundDrafts[p.id];ui.backgroundDraft=null;ui.inspectorMode=null;if(!await saveRoom(p,r=>Object.assign(r,draft),'房間配色已儲存。')){ui.backgroundDraft=draft;ui.backgroundDrafts[p.id]=draft;ui.inspectorMode='background';render();}break;}
 case 'background-theme':previewBackground({dataset:{backgroundProp:'backgroundTheme'},value:b.dataset.theme});break;
 case 'add-picture':addSpaceObject('frame',{frameStyle:b.dataset.frameStyle,fit:'contain'});break;
 case 'add-object':addSpaceObject(b.dataset.kind,{variant:b.dataset.variant});break;
 case 'add-item-object':{const p=current();if(p&&planetItems(p).some(i=>i.id===b.dataset.id))addSpaceObject('item',{itemId:b.dataset.id});break;}
 case 'duplicate-object':{const p=current(),o=p?.room.objects.find(o=>o.id===ui.selectedObject);if(o){const clone=structuredClone(o);delete clone.id;delete clone.z;addSpaceObject(o.kind,{...clone,x:Math.min(100,o.x+3),y:Math.min(100,o.y+3)});}break;}
 case 'remove-object':removeSelectedObject();break;
 case 'undo-room':undoRoomChange();break;
 case 'object-layer':selectedChange((o,room)=>{const list=[...room.objects].sort((a,b)=>a.z-b.z),index=list.findIndex(x=>x.id===o.id),other=index+(b.dataset.direction==='up'?1:-1);if(other>=0&&other<list.length)[list[index],list[other]]=[list[other],list[index]];list.forEach((x,n)=>x.z=n);});break;
 case 'object-light':selectedChange(o=>o.on=!o.on);break;
 case 'library-view':ui.filters.view=b.dataset.view;render();break;
 case 'reset-filters':Object.assign(ui.filters,{search:'',work:'',type:''});render();break;
 case 'edit-item':itemEditor(b.dataset.id);break;
 case 'open-cabinet':{const p=current(),id=b.dataset.id||ui.selectedObject;if(!p?.room.objects.some(o=>o.kind==='cabinet'&&o.id===id))break;ui.cabinetId=id;ui.cabinetView=null;ui.panel='cabinet';render();break;}
 case 'slot':editCabinetSlot(Number(b.dataset.slot));break;
 case 'edit-display':editDisplay();break;
 case 'display-view':{const key=b.dataset.key,value=b.dataset.value,c=activeCabinet();if(!c||!['nearView','farView'].includes(key)||!['photo','icon'].includes(value))break;if(visitRoute(location.hash)){if(key==='nearView'){ui.cabinetView=value;render();}}else if(ui.roomMode==='arrange'){ui.cabinetView=null;saveRoom(current(),r=>r.objects.find(o=>o.id===c.id)[key]=value);}else{ui.cabinetView=value;render();}break;}
 case 'info':ui.panel='info';render();break;
 case 'cabinet-settings':editCabinet();break;
 case 'close-panel':closePanel();break;
 case 'detail':ui.displayLabel=b.dataset.displayLabel||'';ui.detailFrom=ui.panel||(inLibrary()?'library':'room');ui.itemId=b.dataset.id;ui.panel='detail';render();break;
 case 'detail-back':ui.panel=['room','library'].includes(ui.detailFrom)?null:ui.detailFrom;render();break;
 case 'open-backup':openBackup();break;
 case 'restore-display-universe':confirmDisplayRestore(b);break;
 case 'reset-personal-universe':
  confirmDelete('重設個人宇宙？','會清除個人宇宙、收藏宇宙、點亮星球、留言紀錄、留言者身分及近期搜尋。請先匯出完整資料備份。',
   ()=>applyRestoredData(resetPersonalUniverse,'已重設為空白宇宙。',{social:true}),'確認重設');
  break;
 }
});
function updateCollectionSearch(e){if(e.target.id!=='collection-search'||e.isComposing)return;const value=e.target.value,start=e.target.selectionStart;ui.filters.search=value;render();const input=app.querySelector('#collection-search');input.focus();if(start!==null)input.setSelectionRange(start,start);}
function updateExploreSearch(e){if(e.target.id!=='explore-search'||e.isComposing)return;const start=e.target.selectionStart;ui.explore.search=e.target.value;ui.explore.selectedWork='';render();const input=app.querySelector('#explore-search');input.focus();if(start!==null)input.setSelectionRange(start,start);}
app.addEventListener('input',e=>{if(isVisitPath(location.hash))return;if(e.target.dataset.backgroundProp){previewBackground(e.target);return;}const prop=e.target.dataset.objectProp;if(!['scale','rotation','w','h'].includes(prop)||visitRoute(location.hash)||ui.roomMode!=='arrange')return;if(['w','h'].includes(prop)&&(!Number.isFinite(Number(e.target.value))||Number(e.target.value)<.5||Number(e.target.value)>100))return;const source=current()?.room.objects.find(o=>o.id===ui.selectedObject),o=source?constrainObject(source):null,node=[...app.querySelectorAll('[data-object-id]')].find(n=>n.dataset.objectId===ui.selectedObject);app.querySelector('.space-canvas')?.classList.add('is-transforming');if(o&&node)node.style.cssText=objectStyle(constrainObject({...o,[prop]:Number(e.target.value)}));});
app.addEventListener('input',updateExploreSearch);
app.addEventListener('compositionend',updateExploreSearch);
app.addEventListener('input',updateCollectionSearch);
app.addEventListener('compositionend',updateCollectionSearch);
app.addEventListener('keydown',e=>{
 if(['Enter',' '].includes(e.key)&&e.target.matches('[role=button][data-action]')){e.preventDefault();e.target.click();}
});
const nudgeDirections=new Map([['ArrowLeft',[-1,0]],['ArrowRight',[1,0]],['ArrowUp',[0,-1]],['ArrowDown',[0,1]]]);
window.addEventListener('keydown',async e=>{
 if(ui.roomMode!=='arrange'||isVisitPath(location.hash)||e.defaultPrevented||e.isComposing||e.altKey)return;
 const target=e.target;
 if(document.querySelector('dialog[open]')||target.isContentEditable||target.closest?.('form,input,textarea,select,[role="textbox"],[role="combobox"],[role="slider"]'))return;
 if(e.ctrlKey||e.metaKey){
  if(e.key.toLowerCase()==='z'&&!e.shiftKey&&!e.repeat&&roomUndo.has(current()?.id)){
   e.preventDefault();undoRoomChange();
  }
  return;
 }
 if(e.key==='Delete'||e.key==='Backspace'){
  if(!e.repeat&&removeSelectedObject())e.preventDefault();
  return;
 }
 const direction=nudgeDirections.get(e.key);if(!direction)return;
 const p=current(),focused=target.closest?.('[data-object-id]'),id=ui.selectedObject||focused?.dataset.objectId;
 const source=p?.room.objects.find(o=>o.id===id);if(!source)return;
 const step=e.shiftKey?3:1;
 const [dx,dy]=direction;
 e.preventDefault();
 if(ui.selectedObject!==id)selectObject(id);
 await finishTransform(p.id,id,target=>({x:target.x+dx*step,y:target.y+dy*step}));
 if(focused&&!focused.isConnected)app.querySelector(`[data-object-id="${CSS.escape(id)}"]`)?.focus({preventScroll:true});
});
app.addEventListener('change',e=>{
 app.querySelector('.space-canvas')?.classList.remove('is-transforming');
 if(visitRoute(location.hash))return;
 if(e.target.dataset.backgroundProp){previewBackground(e.target);return;}
 if(e.target.id==='display-upload'){uploadSpaceImage(e.target.files[0],ui.selectedObject);return;}
 const prop=e.target.dataset.objectProp;
 if(prop&&['scale','rotation','w','h','variant','view','fit','frameStyle'].includes(prop)&&ui.roomMode==='arrange'){selectedChange(o=>{const value=['scale','rotation','w','h'].includes(prop)?Number(e.target.value):e.target.value;if(prop==='variant'&&o.kind==='cabinet'){const preset=CABINET_PRESETS[value];if(preset&&preset.shape!==CABINET_PRESETS[o.variant]?.shape)o.h=Math.max(.5,Math.min(100,o.w*preset.h/preset.w));delete o.color;}o[prop]=['w','h'].includes(prop)?Math.max(.5,Math.min(100,value)):value;});return;}
 if(!e.target.dataset.filter)return;ui.filters[e.target.dataset.filter]=e.target.value;render();
});

document.querySelector('#export-btn').onclick=async ()=>{
 try{
  const full=document.querySelector('#backup-type').value==='full';
  const backup=await queueSave(()=>createBackup(state,full));
  const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=`starlink-${full?'full':'personal'}-${new Date().toISOString().slice(0,10)}.json`;
  link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  toast('備份已匯出，請妥善保存。');
 }catch(error){toast(error.message);}
};
document.querySelector('#import-file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  const backup=parseBackup(JSON.parse(await file.text()));
  if(isVisitPath(location.hash))return;
  const title=backup.social?'還原完整資料備份？':'還原個人宇宙備份？';
  const copy=backup.social
   ?'會取代個人宇宙、收藏宇宙、點亮星球、留言紀錄、留言者身分及近期搜尋紀錄。請確認已匯出目前資料。'
   :'只會取代個人檔案、作品星球、房間、收藏、自訂類型與圖片素材。現有社群互動及近期搜尋紀錄會保留。';
  confirmDelete(title,copy,()=>applyRestoredData(()=>restoreBackup(backup),'備份已還原。',{social:!!backup.social}),'確認還原');
 }catch(error){toast(error instanceof SyntaxError?'無法讀取 JSON 備份，請確認檔案格式。':error.message);}
 finally{e.target.value='';}
};
window.addEventListener('hashchange',()=>{closeSavedUniverses();closeMessageBoard();const arriving=drawTransition?.destination===location.hash;cancelDraw(arriving);if(editor.open)editor.close();if(backupDialog.open)backupDialog.close();if(guide.open)guide.close();document.querySelector('#confirm-dialog').close();displayUpload++;ui.inspectorMode=null;ui.draftPlanetId=null;ui.backgroundDraft=null;ui.displayLabel='';ui.panel=null;ui.cabinetId=null;ui.selectedObject=null;ui.cabinetView=null;ui.roomMode='admire';render();window.scrollTo({top:0});if(arriving)finishDrawTransition();});render();if(initial.warning)toast(initial.warning);
