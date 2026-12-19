import {FRAME_STYLES,BADGE_STYLES,BACKGROUND_THEMES,migrateRoom,OBJECT_CATALOG} from './room.js';
import {seed} from './data.js';
import {validateMessageBoard} from './message-board.js';
import {UNIVERSE_KEY as KEY,BOARD_PREFIX,boardKeys,isImageReference,isInlineImage,universeImageFields,boardImageFields,loadImages,persistImages} from './images.js';
const STORAGE_ERROR='請檢查瀏覽器可用空間或儲存設定。';
let readBlocked=false;
let lastRaw=null;
// Upgrade legacy planet-owned collections in memory without resetting the stored source.
function migrate(input){
 if(!input||!Array.isArray(input.planets)||!Array.isArray(input.items))throw Error('備份格式不正確。');
 const s=structuredClone(input);
 if(s.works===undefined){
  s.works=[];
  for(const p of s.planets){let work=s.works.find(w=>w.name===p.name);if(!work){work={id:p.id,name:p.name};s.works.push(work);}p.workId=work.id;}
  for(const i of s.items){const p=s.planets.find(p=>p.id===i.planetId);if(!p)throw Error('舊收藏的作品關聯不正確。');i.workId=p.workId;}
 }
 s.assets??=[];if(!Array.isArray(s.assets))throw Error('圖片素材格式不正確。');
 for(const p of s.planets)migrateRoom(p,s);
 for(const i of s.items)if(i.amount===undefined&&typeof i.price==='number'&&Number.isFinite(i.price)&&i.price>=0)i.amount=i.price;
 return s;
}
export function validate(s,{restore=false,portable=false}={}) {
 s=migrate(s);
 const isImage=portable?value=>value===''||isInlineImage(value):isImageReference;
 if(!Array.isArray(s.works)||s.works.length>1000)throw Error('作品資料格式不正確。');
 if(s.customTypes!==undefined&&(!Array.isArray(s.customTypes)||s.customTypes.length>1000||s.customTypes.some(t=>typeof t!=='string'||!t.trim()||t.length>60)))throw Error('自訂類型格式不正確。');
 if(s.profile!==undefined){const p=s.profile;if(!p||typeof p!=='object'||!['nickname','universeName','bio','favoriteCharacters'].every(k=>typeof p[k]==='string')||!p.nickname.trim()||p.nickname.length>40||!p.universeName.trim()||p.universeName.length>60||p.bio.length>500||p.favoriteCharacters.length>200||!isImage(p.avatar)||!Array.isArray(p.interests)||p.interests.length>20||p.interests.some(t=>typeof t!=='string'||!t.trim()||t.length>32))throw Error('個人檔案格式不正確。');}
 const works=new Map();
 for(const w of s.works){if(!w||typeof w.id!=='string'||!w.id||works.has(w.id)||typeof w.name!=='string'||!w.name.trim()||w.name.length>60)throw Error('作品資料格式不正確。');works.set(w.id,w.name.trim().toLocaleLowerCase());}

  if (!s || s.version!==1 || !Array.isArray(s.planets) || !Array.isArray(s.items) || s.planets.length>100 || s.items.length>500) throw Error('備份格式不正確或超出數量限制。');
  const assets=new Set();
 if(s.assets.length>500)throw Error('圖片素材數量超出限制。');
 for(const a of s.assets){if(!a||typeof a.id!=='string'||assets.has(a.id)||!a.src||!isImage(a.src)||!Number.isFinite(a.width)||!Number.isFinite(a.height)||a.width<=0||a.height<=0)throw Error('圖片素材格式不正確。');assets.add(a.id);}
 const ids=new Set(),planetWorks=new Set();
  for(const p of s.planets) {
    if(!p || typeof p.id!=='string' || ids.has(p.id) || !works.has(p.workId) || typeof p.name!=='string' || !p.name.trim() || p.name.length>60 || !/^#[0-9a-f]{6}$/i.test(p.color) || !['arch','minimal','wood'].includes(p.style) || typeof p.description!=='string' || p.description.length>1000 || typeof p.subtitle!=='string' || p.subtitle.length>100) throw Error('星球資料格式不正確。');
    if(p.shape!==undefined&&!['ring','moon','crater','stripes','starlight','double-ring'].includes(p.shape))throw Error('星球造型格式不正確。');
    ids.add(p.id);
    const work=works.get(p.workId);
    if(restore&&planetWorks.has(work))throw Error('同一作品只能有一顆星球，請檢查備份中的作品關聯。');
    planetWorks.add(work);
    const r=p.room;
    if(!r||!['photo','icon'].includes(r.nearView)||r.version!==2||!Array.isArray(r.objects)||r.objects.length>200||!['background','wall','floor'].every(k=>/^#[0-9a-f]{6}$/i.test(r[k]))||!['plain','panel','stars'].includes(r.wallStyle)||!['planks','tile','plain'].includes(r.floorStyle)||!['night','sunset','day'].includes(r.scenery)||typeof r.displayTitle!=='string'||r.displayTitle.length>60||typeof r.displayDescription!=='string'||r.displayDescription.length>300)throw Error('空間設定格式不正確。');
    if(r.backgroundTheme!==undefined&&!BACKGROUND_THEMES.some(([id])=>id===r.backgroundTheme))throw Error('背景主題格式不正確。');
    const objectIds=new Set();
    for(const o of r.objects){
     if(!o||typeof o.id!=='string'||objectIds.has(o.id)||!Object.hasOwn(OBJECT_CATALOG,o.kind))throw Error('空間物件格式不正確。');objectIds.add(o.id);
     for(const [key,min,max] of [['x',0,100],['y',0,100],['w',.5,100],['h',.5,100],['scale',.15,4],['rotation',-180,180],['z',-10000,10000]])if(!Number.isFinite(o[key])||o[key]<min||o[key]>max)throw Error('物件位置或尺寸不正確。');
     if(!Number.isInteger(o.z)||typeof o.on!=='boolean'||!['photo','icon'].includes(o.view)||typeof o.variant!=='string'||o.variant.length>40||(OBJECT_CATALOG[o.kind].variants&&!OBJECT_CATALOG[o.kind].variants.some(v=>v[0]===o.variant)))throw Error('物件樣式不正確。');
     if(o.kind==='cabinet'){
      if(!Array.isArray(o.slots)||o.slots.length!==6||o.slots.some(id=>id!==null&&typeof id!=='string')||!Array.isArray(o.slotLabels)||o.slotLabels.length!==6||o.slotLabels.some(v=>typeof v!=='string'||v.length>32)||!['photo','icon'].includes(o.nearView)||!['photo','icon'].includes(o.farView)||typeof o.displayTitle!=='string'||o.displayTitle.length>60||typeof o.displayDescription!=='string'||o.displayDescription.length>300)throw Error('展示櫃設定格式不正確。');
     }
     if(o.slotBadgeStyles!==undefined&&(!Array.isArray(o.slotBadgeStyles)||o.slotBadgeStyles.length!==6||o.slotBadgeStyles.some(style=>!BADGE_STYLES.some(([id])=>id===style))))throw Error('展示徽章樣式不正確。');
     if(o.badgeStyle!==undefined&&!BADGE_STYLES.some(([id])=>id===o.badgeStyle))throw Error('收藏徽章樣式不正確。');
     if(o.itemId!==undefined&&typeof o.itemId!=='string')throw Error('收藏綁定格式不正確。');
     if(o.color!==undefined&&!/^#[0-9a-f]{6}$/i.test(o.color))throw Error('物件顏色不正確。');
     if(o.assetId!==undefined&&!assets.has(o.assetId))throw Error('找不到物件圖片。');
     if(o.kind==='image'&&!o.assetId&&!o.itemId)throw Error('圖片物件缺少素材。');
     if(o.frameStyle!==undefined&&!FRAME_STYLES.some(([id])=>id===o.frameStyle))throw Error('圖片展示樣式不正確。');
     if(o.fit!==undefined&&!['contain','cover'].includes(o.fit))throw Error('圖片顯示設定不正確。');
     if(o.crop){for(const [key,min,max] of [['panX',-200,200],['panY',-200,200],['zoom',.1,5],['rotation',-180,180]])if(!Number.isFinite(o.crop[key])||o.crop[key]<min||o.crop[key]>max)throw Error('圖片調整設定不正確。');}
    }
  }

  const itemIds=new Set();
  for(const i of s.items) {
    if(!i || typeof i.id!=='string' || itemIds.has(i.id) || !works.has(i.workId) || typeof i.name!=='string' || !i.name.trim() || i.name.length>60 || typeof i.type!=='string' || i.type.length>60 || !isImage(i.photo) || !['date','note'].every(k=>typeof i[k]==='string') || i.note.length>1000 || (i.date && !/^\d{4}-\d{2}-\d{2}$/.test(i.date))) throw Error('收藏資料格式不正確。');
    if(i.publicStory!==undefined&&(typeof i.publicStory!=='string'||i.publicStory.length>1000))throw Error('公開收藏故事格式不正確。');
    if(i.tags!==undefined&&(!Array.isArray(i.tags)||i.tags.length>20||i.tags.some(t=>typeof t!=='string'||!t.trim()||t.length>32)))throw Error('收藏標籤格式不正確。');
    if(i.amount!==undefined&&i.amount!==null&&(!Number.isFinite(i.amount)||i.amount<0||i.amount>999999999))throw Error('購入金額格式不正確。');
    if(i.createdAt!==undefined&&i.createdAt!==null&&(typeof i.createdAt!=='string'||!Number.isFinite(Date.parse(i.createdAt))))throw Error('新增時間格式不正確。');
    itemIds.add(i.id);
  }
  for(const p of s.planets)for(const o of p.room.objects){
   if((o.kind==='item'||o.itemId)&&!s.items.some(i=>i.id===o.itemId&&i.workId===p.workId))throw Error('收藏物件關聯不正確。');
   if(o.kind==='cabinet'&&o.slots.some(id=>id&&!s.items.some(i=>i.id===id&&i.workId===p.workId)))throw Error('展示櫃收藏關聯不正確。');
   if(!o.itemId)delete o.badgeStyle;
   if(o.kind==='cabinet')o.slots.forEach((id,n)=>{
    if(id)return;
    o.slotLabels[n]='';
    if(o.slotBadgeStyles)o.slotBadgeStyles[n]='star';
   });
  }
  const usedWorks=new Set([...s.planets,...s.items].map(record=>record.workId));
  s.works=s.works.filter(work=>usedWorks.has(work.id));
  return s;
}
export async function loadDisplayUniverse(){
 const url=new URL('../data/display-universe.json',import.meta.url);
 const response=await fetch(url,{cache:'no-cache'});
 if(!response.ok)throw Error('無法載入展示宇宙。');
 return validate(await response.json(),{restore:true,portable:true});
}

function legacyBoards(){
 const boards=[];
 for(const key of boardKeys()){
  const raw=localStorage.getItem(key);
  try{
   const board=validateMessageBoard(JSON.parse(raw));
   if(boardImageFields(board).some(([profile,field])=>isInlineImage(profile[field])))boards.push({key,raw,board});
  }catch{}
 }
 return boards;
}
export async function read() {
 let data,warning;
 try{
  lastRaw=localStorage.getItem(KEY);
  if(lastRaw===null){
   try{data=await loadDisplayUniverse();}
   catch{warning='無法載入展示宇宙，已開啟空白宇宙。';}
   lastRaw=localStorage.getItem(KEY);
  }
  if(lastRaw!==null)data=validate(JSON.parse(lastRaw));
  data??=seed();
  await loadImages(universeImageFields(data));
 }catch{
  readBlocked=true;
  return {data:seed(),warning:'無法讀取本機資料，已開啟空白宇宙。原始儲存資料未覆寫，請檢查瀏覽器儲存設定或匯入有效備份。'};
 }
 try{
  const boards=legacyBoards(),fields=universeImageFields(data);
  const migrateUniverse=(lastRaw===null&&!warning)||fields.some(([record,key])=>isInlineImage(record[key]));
  if(migrateUniverse||boards.length){
   data=await write(data,{boards,saveUniverse:migrateUniverse});
  }else await persistImages([],()=>{});
 }catch{
  warning='圖片儲存或遷移尚未完成，原有資料已保留。'+STORAGE_ERROR;
 }
 return {data,warning};
}
function storeChanges(entries){
 let changes;
 try{
  changes=entries.map(([key,next])=>({key,next,previous:localStorage.getItem(key)}))
   .filter(({next,previous})=>next!==previous);
 }catch{throw Error('無法讀取現有資料，匯入已取消。');}
 const storageSize=(key,value)=>value===null?0:key.length+value.length;
 const sizeDelta=({key,next,previous})=>storageSize(key,next)-storageSize(key,previous);
 // Reclaim space before growing other keys. Reversing writes retraces the same quota usage.
 changes.sort((a,b)=>sizeDelta(a)-sizeDelta(b));
 const applied=[];
 const put=(key,value)=>value===null?localStorage.removeItem(key):localStorage.setItem(key,value);
 try{
  for(const {key,next,previous} of changes){put(key,next);applied.push({key,previous});}
 }catch{
  let restored=true;
  for(const {key,previous} of applied.reverse()){
   try{put(key,previous);}catch{restored=false;}
  }
  if(!restored)throw Error('瀏覽器中斷儲存，無法完整回復原有資料。請保留備份檔案。');
  throw Error('匯入失敗，原有資料已保留。'+STORAGE_ERROR);
 }
}
export async function write(data,{restore=false,socialEntries=[],boards=[],saveUniverse=true,replaceBoards=false}={}) {
 if(readBlocked&&!restore)throw Error('原始資料讀取失敗，為避免覆寫已暫停儲存。請先檢查瀏覽器資料或匯入有效備份。');
 const validated=validate(data,{restore});
 const boardWrites=[...boards],otherEntries=[];
 for(const [key,raw] of socialEntries){
  if(key.startsWith(BOARD_PREFIX)&&raw!==null)boardWrites.push({key,board:validateMessageBoard(JSON.parse(raw))});
  else otherEntries.push([key,raw]);
 }
 const fields=[...(saveUniverse?universeImageFields(validated):[]),...boardWrites.flatMap(({board})=>boardImageFields(board))];
 await persistImages(fields,()=>{
  if((!restore&&localStorage.getItem(KEY)!==lastRaw)||boards.some(({key,raw})=>localStorage.getItem(key)!==raw)){
   throw Error('本機資料已在其他分頁更新，請重新載入後再試。');
  }
  const raw=saveUniverse?JSON.stringify(validated):lastRaw;
  const values=new Map(replaceBoards?boardKeys().map(key=>[key,null]):[]);
  for(const [key,value] of otherEntries)values.set(key,value);
  for(const {key,board} of boardWrites)values.set(key,JSON.stringify(board));
  if(saveUniverse)values.set(KEY,raw);
  const entries=[...values];
  if(entries.length===1){
   try{localStorage.setItem(...entries[0]);}catch{throw Error('儲存失敗，'+STORAGE_ERROR);}
  }else storeChanges(entries);
  lastRaw=raw;
 });
 readBlocked=false;
 return validated;
}
