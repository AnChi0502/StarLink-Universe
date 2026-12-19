import {discardDraft,imageSource} from './images.js';
import {BACKGROUND_THEME_GROUPS,roomBackground,mixColor} from './room-themes.js';
export {BACKGROUND_THEMES,roomBackground} from './room-themes.js';
import {constrainObject} from './room-geometry.js';
import {artwork} from './data.js';
import {icon} from './icons.js';
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const CABINET_PRESETS={
 arch:{w:25,h:56,color:'#e8d9ed',shape:'tall'},minimal:{w:25,h:56,color:'#d6e0ed',shape:'tall'},wood:{w:25,h:56,color:'#dcb996',shape:'tall'},
 vault:{w:26,h:58,color:'#eadfea',shape:'tall'},low:{w:40,h:32,color:'#d6e3e7',shape:'low'},stepped:{w:36,h:42,color:'#dfd5e9',shape:'stepped'}
};
export const cabinetColor=o=>o.color||CABINET_PRESETS[o.variant]?.color||'#e8d9ed';
export const OBJECT_CATALOG={
 window:{label:'窗戶',group:'decor',w:18,h:39,variants:[['night','星夜'],['day','晴天'],['sunset','晚霞']]},
 cabinet:{label:'展示櫃',group:'furniture',w:25,h:56,variants:[['arch','拱形'],['minimal','簡約'],['wood','木質'],['vault','拱形展示櫃'],['low','矮型展示櫃'],['stepped','階梯展示架']]},
 table:{label:'桌子',group:'furniture',w:22,h:27,variants:[['round','圓桌'],['square','方桌']]},
 shelf:{label:'壁掛書架',group:'furniture',w:18,h:6,variants:[['plain','淺色'],['wood','木質']]},
 lamp:{label:'桌燈',group:'decor',w:6,h:15,variants:[['dome','圓頂'],['cone','錐形'],['globe','球形']]},
 rug:{label:'地毯',group:'decor',w:45,h:23,variants:[['oval','橢圓'],['round','圓形'],['rectangle','長方形']]},
 plant:{label:'盆栽',group:'decor',w:11,h:29,variants:[['leaf','觀葉植物'],['cactus','仙人掌'],['flower','花卉']]},
 vase:{label:'花瓶',group:'decor',w:10,h:24},rack:{label:'衣架',group:'furniture',w:14,h:40},floorLamp:{label:'落地燈',group:'decor',w:12,h:39},
 cushion:{label:'坐墊',group:'decor',w:11,h:10},star:{label:'星星擺飾',group:'decor',w:7,h:13},books:{label:'書籍擺飾',group:'decor',w:9,h:15},
 poster:{label:'圖片展示',group:'display',w:13,h:29},frame:{label:'圖片展示',group:'display',w:12,h:28},cardStand:{label:'小卡架',group:'display',w:13,h:19},pedestal:{label:'展示座',group:'display',w:18,h:15},
 image:{label:'圖片展示',group:'display',w:18,h:28},item:{label:'收藏',group:'items',w:9,h:17}
};
export const defaultRoom=()=>({version:2,background:'#eee6f2',wall:'#efe3f3',floor:'#dacbdc',wallStyle:'plain',floorStyle:'planks',scenery:'night',displayTitle:'',displayDescription:'',nearView:'photo',objects:[]});
export function makeObject(kind,overrides={}){const def=OBJECT_CATALOG[kind],preset=kind==='cabinet'&&['vault','low','stepped'].includes(overrides.variant)?CABINET_PRESETS[overrides.variant]:null;return {id:crypto.randomUUID(),kind,x:50,y:55,w:def.w,h:def.h,scale:1,rotation:0,z:0,variant:def.variants?.[0]?.[0]||'default',view:'photo',on:true,...(kind==='cabinet'?{slots:Array(6).fill(null),slotLabels:Array(6).fill(''),nearView:'photo',farView:'icon',displayTitle:'',displayDescription:''}:{}),...(preset?{w:preset.w,h:preset.h,color:preset.color}:{}),...overrides};}
export function addAsset(data,{src,width,height}){
 const found=data.assets.find(a=>a.src===src);
 if(found){if(width&&height)Object.assign(found,{width,height});return found.id;}
 const id=crypto.randomUUID();
 data.assets.push({id,src,width:width??3,height:height??4});
 return id;
}
export function migrateRoom(planet,data){
 const r=planet.room||{};
 if(r.objects!==undefined){
  planet.room={...defaultRoom(),...r};
  // Explicit legacy slots are authoritative. Never infer bindings from coordinates.
  const cabinets=r.objects.filter(o=>o.kind==='cabinet');
  for(const o of cabinets){
   if(!Array.isArray(o.slots)&&cabinets.length===1&&Array.isArray(planet.slots))o.slots=[...planet.slots];
   o.slots??=Array(6).fill(null);o.slotLabels??=Array(6).fill('');
   o.nearView??=r.nearView||'photo';o.farView??=r.farView||'icon';
   o.displayTitle??=r.displayTitle||'';o.displayDescription??=r.displayDescription||'';
  }
  return planet.room;
 }

 const objects=[],put=(kind,values)=>{const o=makeObject(kind,{id:`${planet.id}-legacy-${objects.length}`,z:objects.length,...values});objects.push(o);return o;};
 const cabinetColor=r.cabinetColor||(planet.style==='wood'?'#dcb996':planet.style==='minimal'?'#d6e0ed':'#e8d9ed');
 put('rug',{x:52.5,y:83.5,w:r.rugStyle==='round'?30:45,h:r.rugStyle==='round'?25:23,variant:r.rugStyle==='round'?'round':r.rugStyle==='rectangle'?'rectangle':'oval',rotation:-4,z:0});if(r.rugStyle==='none')objects.pop();
 put('window',{x:24,y:29.5,variant:r.scenery||'night'});
 put('poster',{x:(r.poster?.left??42)+6.5,y:(r.poster?.top??13)+14.5,w:13,h:29,scale:r.poster?.size||1,rotation:-5,assetId:r.poster?.photo?addAsset(data,{src:r.poster.photo}):undefined,fit:r.poster?.fit||(r.poster?'cover':'contain'),crop:r.poster?.photo?{panX:r.poster.panX||0,panY:r.poster.panY||0,zoom:r.poster.zoom||1,rotation:r.poster.rotation||0}:undefined});
 put('table',{x:42,y:66.5});put('lamp',{x:49.4,y:57.5,variant:r.lampStyle&&r.lampStyle!=='none'?r.lampStyle:'dome',on:r.lampOn!==false});if(r.lampStyle==='none')objects.pop();
 put('shelf',{x:74,y:21,w:12,h:4});put('cabinet',{x:71.5,y:53,w:25,h:56,variant:r.cabinetStyle||planet.style||'arch',color:cabinetColor,slots:Array.from({length:6},(_,n)=>planet.slots?.[n]||null),nearView:r.nearView||'photo',farView:r.farView||'icon',displayTitle:r.displayTitle||'',displayDescription:r.displayDescription||''});
 const floorDecor=r.floorDecor??(r.plantStyle==='none'?'none':`plant-${r.plantStyle||'leaf'}`);
 if(floorDecor.startsWith('plant-'))put('plant',{x:18.5,y:65.5,variant:floorDecor.slice(6)});
 else if(floorDecor!=='none')put(floorDecor==='floor-lamp'?'floorLamp':floorDecor==='rack'?'rack':'vase',{x:18.5,y:65.5});
 put('cushion',{x:53,y:85,rotation:12});put('star',{x:63,y:10,w:4,h:8});
 const placeItem=(id,x,y,w=7,h=19)=>{if(id)put('item',{itemId:id,x,y,w,h,view:r.farView||'icon'});};

 if(r.deskItemId)placeItem(r.deskItemId,37.5,53.5,9,18);else if(r.deskDecor)put(r.deskDecor,{x:37.5,y:53.5,w:9,h:18});else if(r.deskDecor!==null)put('books',{x:37,y:58.5,w:8,h:8});
 if(r.shelfItemId)placeItem(r.shelfItemId,74,14,8,14);else if(r.shelfDecor!==null)put(r.shelfDecor||'books',{x:74,y:14,w:8,h:14});
 const result={...defaultRoom(),wall:r.wall||'#efe3f3',floor:r.floor||'#dacbdc',wallStyle:r.wallStyle||'plain',floorStyle:r.floorStyle||'planks',scenery:r.scenery||'night',background:r.background||'#eee6f2',displayTitle:r.displayTitle||'',displayDescription:r.displayDescription||'',nearView:r.nearView||'photo',objects};
 planet.room=result;return result;
}
export function roomSettings(p){return {...defaultRoom(),...p.room};}
export function createRoom(template='basic',color='#b79ac8'){
 const room={...defaultRoom(),wall:mixColor(color,'#ffffff',.84),floor:mixColor(color,'#e9d7c4',.62),background:mixColor(color,'#ffffff',.79),backgroundTheme:'auto'};
 if(template==='blank')return room;
 room.objects=[makeObject('window',{x:25,y:31,w:16,h:36,z:0}),makeObject('cabinet',{x:71,y:52,w:24,h:53,z:1,color:mixColor(color,'#ffffff',.56)}),makeObject('table',{x:43,y:69,w:20,h:23,z:2}),makeObject('plant',{x:20,y:68,w:10,h:25,z:3})].map(constrainObject);
 return room;
}

export function backgroundPanel(p,draft){
 const r=draft,theme=r.backgroundTheme||'custom';
 const groups=BACKGROUND_THEME_GROUPS.map(([name,themes])=>{
  const selected=themes.find(([id])=>id===theme);
  const swatches=themes.map(([id,label])=>`<button data-action="background-theme" data-theme="${id}" aria-pressed="${theme===id}"><span style="background:${e(roomBackground(p,{...r,backgroundTheme:id}))}"></span><b>${label}</b></button>`).join('');
  return `<details class="background-group"><summary>${name}<small data-current-background ${selected?'':'hidden'}>${selected?'已選取：'+selected[1]:''}</small></summary><div class="background-swatches">${swatches}</div></details>`;
 }).join('');
 return `<div class="background-panel"><div class="room-section-heading"><h3>房間配色</h3><span>即時預覽</span></div><h3>外部背景</h3><div class="background-groups">${groups}</div><label>背景顏色<input type="color" data-background-prop="background" value="${r.background}" ${r.backgroundTheme&&r.backgroundTheme!=='custom'?'disabled':''}></label>${[['wall','牆面'],['floor','地板']].map(([key,label])=>`<label>${label}顏色<input type="color" data-background-prop="${key}" value="${r[key]}"></label>`).join('')}<label>牆面樣式<select data-background-prop="wallStyle">${[['plain','素色'],['panel','壁板'],['stars','星點']].map(([id,label])=>`<option value="${id}" ${r.wallStyle===id?'selected':''}>${label}</option>`).join('')}</select></label><label>地板樣式<select data-background-prop="floorStyle">${[['planks','木紋'],['tile','方格'],['plain','素色']].map(([id,label])=>`<option value="${id}" ${r.floorStyle===id?'selected':''}>${label}</option>`).join('')}</select></label><p class="background-status" role="status">預覽中，尚未儲存。</p><div class="background-actions"><button class="button secondary" data-action="cancel-background">取消</button><button class="button primary" data-action="save-background">儲存配色</button></div></div>`;
}
export function referencedAssetIds(planets){
 return new Set(planets.flatMap(p=>p.room.objects.map(o=>o.assetId)));
}
export function setDisplayContent(o,{itemId,assetId}){
 if(o.itemId!==itemId||o.assetId!==assetId)delete o.badgeStyle;
 if(itemId)o.itemId=itemId;else delete o.itemId;
 if(assetId)o.assetId=assetId;else delete o.assetId;
}
export function pruneItemObjects(p,shouldRemove){
 p.room.objects=p.room.objects.filter(o=>!o.itemId||!shouldRemove(o.itemId)||!(o.kind==='item'||(o.kind==='image'&&!o.assetId)));
 if(p.slots)p.slots=p.slots.map(id=>id&&shouldRemove(id)?null:id);
 for(const o of p.room.objects){
  if(o.kind==='cabinet')o.slots.forEach((id,n)=>{
   if(!id||!shouldRemove(id))return;
   o.slots[n]=null;
   o.slotLabels[n]='';
   if(o.slotBadgeStyles)o.slotBadgeStyles[n]='star';
  });
  if(o.itemId&&shouldRemove(o.itemId))setDisplayContent(o,{assetId:o.assetId});
 }
}
export function objectStyle(o){return `left:${o.x}%;top:${o.y}%;width:${o.w}%;height:${o.h}%;z-index:${o.z};transform:translate(-50%,-50%) rotate(${o.rotation}deg) scale(${o.scale})`;}
export function decorationArt(kind,color='#b79ac8'){
 const shapes={frame:'<path d="M38 22h84v112H38Z" fill="#e6d2b7"/><path d="M47 31h66v94H47Z" fill="#fff9f5"/><path d="M52 111 76 71l13 20 12-14 8 34Z" fill="currentColor" opacity=".6"/><circle cx="92" cy="52" r="9" fill="#ebcb92"/>',vase:'<path d="M72 67V28m5 35 20-21M73 53 56 35" stroke="#9eb49d" stroke-width="4" fill="none"/><circle cx="71" cy="25" r="12" fill="#e7b4c8"/><circle cx="98" cy="38" r="10" fill="#e9d494"/><circle cx="54" cy="32" r="9" fill="currentColor"/><path d="M63 66h34l-5 19q30 44-12 49-42-5-12-49Z" fill="currentColor"/><path d="M72 90q-12 28 4 30" fill="none" stroke="white" opacity=".3" stroke-width="5"/>',star:'<path d="m80 23 16 34 38 5-28 27 7 38-33-18-33 18 7-38-28-27 38-5Z" fill="#e7cb89"/><path d="m80 43 10 23 24 3-18 17 5 23-21-11-21 11 5-23-18-17 24-3Z" fill="#fff1c0"/><path d="M49 134h62" stroke="currentColor" stroke-width="6" stroke-linecap="round"/>',books:'<path d="M32 48h20v86H32Z" fill="currentColor"/><path d="M55 28h23v106H55Z" fill="#a8c3c9"/><path d="M81 53h19v81H81Z" fill="#dfb4c5"/><path d="m104 33 21-5 20 100-21 6Z" fill="#dec69b"/><path d="M37 60h10m13-18h13m13 24h9" stroke="white" opacity=".5" stroke-width="3"/>'};
 return `<svg viewBox="0 10 160 124" preserveAspectRatio="xMidYMax meet" aria-hidden="true" style="color:${color}">${Object.hasOwn(shapes,kind)?shapes[kind]:shapes.star}</svg>`;
}

export function floorDecorationArt(kind,color){
 if(kind==='vase')return decorationArt('vase',color);
 if(kind==='rack')return `<svg viewBox="0 0 160 190" aria-hidden="true"><path d="M30 180V25h100v155M19 180h25m75 0h25" fill="none" stroke="#a790b7" stroke-width="7" stroke-linecap="round"/><path d="m57 39 23 12 23-12 19 29-18 12-5-10v74H61V70l-5 10-18-12Z" fill="#d0b3da"/><path d="M76 58v76" stroke="#f7eefa" stroke-width="4"/></svg>`;
 if(kind==='floor-lamp')return `<svg viewBox="0 0 160 190" aria-hidden="true"><ellipse cx="80" cy="178" rx="38" ry="8" fill="#ab96b7"/><path d="M80 53v124" stroke="#a890b6" stroke-width="7"/><path d="M41 18h78l17 52H24Z" fill="#f0dcad"/><ellipse cx="80" cy="70" rx="56" ry="7" fill="#e0c58f"/></svg>`;
 return '';
}

function fallbackObjectArt(o,p,items=[],assets=[]){
 const variant=o.variant,color=o.color||(o.kind==='cabinet'?({arch:'#d6bfe2',minimal:'#b6cdd0',wood:'#d7b68e'}[variant]):null)||p.color||'#b79ac8';
 if(o.kind==='item'){const item=items.find(i=>i.id===o.itemId);if(!item)return '';return o.view==='photo'&&item.photo?`<img src="${e(imageSource(item.photo))}" alt="${e(item.name)}" draggable="false">`:artwork(item.type,color).replace('viewBox="0 0 160 160"','viewBox="17 8 124 140" preserveAspectRatio="xMidYMax meet"');}
 if(o.assetId){const asset=assets.find(a=>a.id===o.assetId);return asset?`<span class="space-image ${o.kind==='frame'?'image-in-frame':''}"><img src="${e(imageSource(asset.src))}" alt="自訂圖片" draggable="false" style="object-fit:${o.fit||'contain'};transform:translate(${o.crop?.panX||0}%,${o.crop?.panY||0}%) rotate(${o.crop?.rotation||0}deg) scale(${o.crop?.zoom||1})"></span>`:'';}
 if(['vase','frame','star','books'].includes(o.kind))return decorationArt(o.kind,color);
 if(o.kind==='rack'||o.kind==='floorLamp')return floorDecorationArt(o.kind==='rack'?'rack':'floor-lamp',color);
 const drawings={
 cardStand:'<path d="m30 135 22-22h56l22 22v9H30Z" fill="#d9c5e5"/><rect x="48" y="22" width="64" height="103" rx="4" fill="#fff9f4" stroke="#a18bb3" stroke-width="3"/><path d="m80 46 8 17 18 4-14 13 3 19-15-9-15 9 3-19-14-13 18-4Z" fill="#e7d29a"/>',
 pedestal:'<path d="M20 70h120v25H20Z" fill="#f1e5f4"/><path d="M28 95h104v45H28Z" fill="#d2bddd"/><path d="M20 140h120v9H20Z" fill="#bba0c8"/>',
 image:'<rect x="25" y="20" width="110" height="125" rx="6" fill="#e6d7ed"/>'
 };
 return `<svg viewBox="0 0 160 160" preserveAspectRatio="none" aria-hidden="true">${drawings[o.kind]||drawings.image}</svg>`;
}

export const FRAME_STYLES=[['classic','經典框'],['wood','原木框'],['rounded','圓角框'],['polaroid','拍立得'],['scroll','掛軸'],['tape','紙膠帶'],['none','無框圖片'],['oval','橢圓框'],['double','雙層框']];
export const EDITOR_FRAME_STYLES=FRAME_STYLES.filter(([id])=>!['rounded','wood','oval'].includes(id));
export const isPicture=o=>['frame','poster','image'].includes(o.kind);
export const frameStyleOf=o=>o.frameStyle||(o.kind==='image'?'none':'classic');
export function materialPanel(p,items,tab='furniture'){
 const groups=[['furniture','家具'],['decor','裝飾'],['display','展示用品'],['items','本作品收藏']];
 const entries=Object.entries(OBJECT_CATALOG).filter(([kind,d])=>d.group===tab&&!['image','item','frame','poster'].includes(kind)).flatMap(([kind,d])=>(d.variants||[['default',d.label]]).map(([variant,label])=>({kind,variant,label:d.variants?d.label+' · '+label:d.label})));
 return `<div class="room-materials"><div class="room-section-heading"><h3>${groups.find(([id])=>id===tab)?.[1]||'家具'}</h3><span>點選加入房間</span></div><div class="space-material-grid">${tab==='display'?EDITOR_FRAME_STYLES.map(([id,label])=>`<button data-action="add-picture" data-frame-style="${id}"><span>${objectArt(makeObject('frame',{frameStyle:id}),p)}</span><b>${label}</b></button>`).join(''):''}${entries.map(entry=>`<button data-action="add-object" data-kind="${entry.kind}" data-variant="${entry.variant}"><span>${objectArt(makeObject(entry.kind,{variant:entry.variant}),p)}</span><b>${e(entry.label)}</b></button>`).join('')}${tab==='items'?items.map(i=>`<button data-action="add-item-object" data-id="${e(i.id)}"><span>${i.photo?`<img src="${e(imageSource(i.photo))}" alt="${e(i.name)}">`:artwork(i.type,p.color)}</span><b>${e(i.name)}</b></button>`).join(''):''}</div>${tab==='items'&&!items.length?'<p class="room-empty-note">此作品尚無收藏，可前往收藏管理新增。</p>':''}</div>`;
}
export function roomEditorContent(p,items,ui){
 const selected=!!ui.selectedObject,background=ui.inspectorMode==='background';
 const tabs=[['furniture','家具'],['decor','裝飾'],['display','展示用品'],['items','本作品收藏'],['background','房間配色']];
 const key=`${p.id}:${selected?'object:'+ui.selectedObject:background?'background':'material:'+ui.materialTab}`;
 return `<div class="room-editor-heading"><h2>${selected?'物件設定':'房間布置'}</h2></div>${selected?'':`<nav class="room-editor-tabs" aria-label="布置分類">${tabs.map(([id,label])=>`<button data-action="${id==='background'?'space-background':'material-tab'}" ${id==='background'?'':`data-tab="${id}"`} aria-pressed="${background?id==='background':ui.materialTab===id}">${label}${id==='background'&&ui.backgroundDraft?'<i class="unsaved-dot" title="配色尚未儲存"></i>':''}</button>`).join('')}</nav>`}<div class="room-editor-content ${selected?'room-properties':background?'room-colors':''}" data-panel-key="${e(key)}">${selected?selectionPanel(p,ui.selectedObject):background?backgroundPanel(p,ui.backgroundDraft):materialPanel(p,items,ui.materialTab)}</div><p class="room-editor-hint">${selected?'拖曳移動 · 控制點縮放與旋轉 · 方向鍵微調':'點選素材加入 · 點選房間物件調整'}<span>物件自動儲存${ui.backgroundDraft?' · 配色尚未儲存':''}</span></p>`;
}
export const BADGE_STYLES=[['star','星星'],['heart','愛心'],['crown','皇冠'],['ribbon','緞帶']];
export function badgeMarkup(text,style='star'){
 if(!text)return '';
 const symbols={star:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z"/>',heart:'<path d="M12 21 3 12C-3 4 7-1 12 6c5-7 15-2 9 6Z"/>',crown:'<path d="m3 6 5 5 4-8 4 8 5-5-2 13H5Z"/><path d="M6 22h12" fill="none" stroke="currentColor" stroke-width="2"/>',ribbon:'<path d="m6 13-2 9 6-3 2 4 3-10M12 2l3 2 4 1 1 4-2 3-1 4-4 1-3-2-4-1-1-4 2-3 1-4Z"/>'};
 if(!Object.hasOwn(symbols,style))style='star';
 return `<span class="achievement-badge badge-${style}"><svg class="badge-symbol" viewBox="0 0 24 24" aria-hidden="true">${symbols[style]}</svg><span class="badge-text">${e(text)}</span></span>`;
}
export function selectionPanel(p,selectedId){
 const source=p.room.objects.find(o=>o.id===selectedId),o=source?constrainObject(source):null;if(!o)return '';
 const def=OBJECT_CATALOG[o.kind];return `<button class="room-panel-back" data-action="close-inspector">${icon('left')}返回素材</button><h2>${e(isPicture(o)?'圖片展示':def.label)}</h2>${o.kind==='cabinet'?`<button class="button primary" data-action="open-cabinet" data-id="${e(o.id)}">開啟展示櫃</button>`:''}<div class="selection-actions"><button data-action="duplicate-object" title="複製">${icon('copy')}複製</button><button data-action="remove-object" title="移除物件，不刪除收藏">${icon('x')}移除</button><button data-action="object-layer" data-direction="up">${icon('up')}往前</button><button data-action="object-layer" data-direction="down">${icon('down')}往後</button></div><label>等比例縮放<input type="range" data-object-prop="scale" min="0.15" max="4" step="0.01" value="${o.scale}"></label><label>旋轉<input type="range" data-object-prop="rotation" min="-180" max="180" step="1" value="${o.rotation}"></label>${def.variants?`<label>${o.kind==='window'?'窗景':'款式'}<select data-object-prop="variant">${def.variants.map(([id,label])=>`<option value="${id}" ${id===o.variant?'selected':''}>${label}</option>`).join('')}</select></label>`:''}${isPicture(o)?`<label>展示樣式<select data-object-prop="frameStyle">${EDITOR_FRAME_STYLES.some(([id])=>id===frameStyleOf(o))?'':`<option value="${e(frameStyleOf(o))}" selected disabled>既有款式（已停用）</option>`}${EDITOR_FRAME_STYLES.map(([id,label])=>`<option value="${id}" ${frameStyleOf(o)===id?'selected':''}>${label}</option>`).join('')}</select></label><div class="picture-dimensions"><label>寬度<input type="number" data-object-prop="w" min="0.5" max="100" step="0.5" value="${o.w}"></label><label>高度<input type="number" data-object-prop="h" min="0.5" max="100" step="0.5" value="${o.h}"></label></div><label class="button secondary">${icon('image')}${o.assetId?'更換圖片':'上傳圖片'}<input type="file" id="display-upload" accept="image/jpeg,image/png,image/webp" hidden></label>`:''}${o.kind==='item'?`<label>顯示方式<select data-object-prop="view"><option value="photo" ${o.view==='photo'?'selected':''}>實物照片</option><option value="icon" ${o.view==='icon'?'selected':''}>插畫圖示</option></select></label>`:''}${o.assetId?`<label>圖片顯示<select data-object-prop="fit"><option value="contain" ${o.fit!=='cover'?'selected':''}>完整顯示</option><option value="cover" ${o.fit==='cover'?'selected':''}>填滿外框</option></select></label>`:''}${o.kind==='lamp'?`<button class="button secondary" data-action="object-light">${o.on?'關閉':'開啟'}桌燈</button>`:''}${['frame','poster','image','cardStand','pedestal'].includes(o.kind)?'<button class="button secondary" data-action="edit-display">編輯展示內容</button>':''}`;
}
export function bindSpacePointers(root,p,ui,onSelect,onCommit){
 const canvas=root.querySelector('.space-canvas');if(!canvas||ui.visitor||ui.roomMode!=='arrange')return;
 let drag=null;
 const apply=(node,o)=>{node.style.left=o.x+'%';node.style.top=o.y+'%';node.style.transform=`translate(-50%,-50%) rotate(${o.rotation}deg) scale(${o.scale})`;};
 canvas.onpointerdown=event=>{
  if(event.button!==0||drag)return;const node=event.target.closest('[data-object-id]');if(!node){onSelect(null);return;}
  const source=p.room.objects.find(o=>o.id===node.dataset.objectId);if(!source)return;const original=constrainObject(source);
  onSelect(original.id);const rect=canvas.getBoundingClientRect(),cx=rect.left+original.x/100*rect.width,cy=rect.top+original.y/100*rect.height;
  drag={pointerId:event.pointerId,node,original,draft:structuredClone(original),rect,cx,cy,startX:event.clientX,startY:event.clientY,handle:event.target.closest('[data-transform]')?.dataset.transform||'move',distance:Math.max(10,Math.hypot(event.clientX-cx,event.clientY-cy)),angle:Math.atan2(event.clientY-cy,event.clientX-cx),changed:false};
  canvas.setPointerCapture(event.pointerId);event.preventDefault();
 };
 canvas.onpointermove=event=>{
  if(!drag||event.pointerId!==drag.pointerId)return;const d=drag,o=d.draft;
  if(d.handle==='move'){o.x=Math.max(0,Math.min(100,d.original.x+(event.clientX-d.startX)/d.rect.width*100));o.y=Math.max(0,Math.min(100,d.original.y+(event.clientY-d.startY)/d.rect.height*100));}
  else if(d.handle==='scale')o.scale=Math.max(.15,Math.min(4,d.original.scale*Math.hypot(event.clientX-d.cx,event.clientY-d.cy)/d.distance));
  else o.rotation=((d.original.rotation+(Math.atan2(event.clientY-d.cy,event.clientX-d.cx)-d.angle)*180/Math.PI+540)%360)-180;
  canvas.classList.add('is-transforming');Object.assign(o,constrainObject(o));d.changed=Math.abs(event.clientX-d.startX)+Math.abs(event.clientY-d.startY)>2;apply(d.node,o);root.querySelectorAll('[data-object-prop]').forEach(input=>{if(['scale','rotation'].includes(input.dataset.objectProp))input.value=o[input.dataset.objectProp];});
 };
 canvas.onpointerup=event=>{if(!drag||event.pointerId!==drag.pointerId)return;const d=drag;drag=null;canvas.classList.remove('is-transforming');if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);if(d.changed){ui.suppressObjectClick=true;onCommit(d.original.id,d.draft);setTimeout(()=>ui.suppressObjectClick=false,0);}};
 canvas.onpointercancel=()=>{canvas.classList.remove('is-transforming');if(drag){apply(drag.node,drag.original);drag=null;}};
}

export function posterTransform(p){return `translate(${p.panX}%,${p.panY}%) rotate(${p.rotation}deg) scale(${p.zoom})`;}
export function posterEditorMarkup(p){return `<h2>編輯圖片</h2><div class="poster-editor-layout"><div class="poster-preview-column"><div class="poster-crop-preview" tabindex="0" role="group" aria-label="圖片預覽，可拖曳圖片或使用方向鍵微調"><img alt="圖片預覽" ${p.photo?`src="${e(imageSource(p.photo))}"`:'hidden'} style="object-fit:${p.fit};transform:${posterTransform(p)}"><span ${p.photo?'hidden':''}>請選擇圖片</span></div></div><div class="poster-control-column"><label>${p.photo?'更換圖片':'上傳圖片'}<input type="file" name="posterPhoto" accept="image/jpeg,image/png,image/webp"><small>保留完整圖片比例；上限 12 MB，儲存前會縮小尺寸。</small></label><label>顯示方式<select name="fit"><option value="contain" ${p.fit==='contain'?'selected':''}>完整顯示</option><option value="cover" ${p.fit==='cover'?'selected':''}>填滿展示區</option></select></label><div class="poster-controls"><label>縮放<input name="zoom" type="range" min="0.1" max="5" step="0.01" value="${p.zoom}"></label><label>旋轉<input name="rotation" type="range" min="-180" max="180" step="1" value="${p.rotation}"></label><label>水平位置<input name="panX" type="range" min="-200" max="200" step="1" value="${p.panX}"></label><label>垂直位置<input name="panY" type="range" min="-200" max="200" step="1" value="${p.panY}"></label></div><div class="poster-editor-actions"><button type="button" class="button secondary" data-poster-reset>重設調整</button><button type="button" class="delete-link" data-poster-remove>移除圖片</button></div><p class="form-intro">拖曳預覽框內的圖片調整位置，可縮小並留白。</p></div></div>`;}
export function bindPosterEditor(form,draft,compressPhoto){
 const preview=form.querySelector('.poster-crop-preview'),img=preview.querySelector('img'),hint=preview.querySelector('span');
 let loading=Promise.resolve();let disposed=false,uploadId=0;
 const paint=()=>{img.hidden=!draft.photo;hint.hidden=!!draft.photo;if(draft.photo)img.src=imageSource(draft.photo);else img.removeAttribute('src');img.style.objectFit=draft.fit;img.style.transform=posterTransform(draft);['panX','panY'].forEach(k=>form.elements[k].value=draft[k]);};
 form.querySelector('[name=posterPhoto]').onchange=e=>{
  const file=e.target.files[0];if(!file)return;const id=++uploadId;
  form.querySelector('#form-error').textContent='';
  loading=compressPhoto(file).then(image=>{if(disposed||id!==uploadId){discardDraft(image.src);return;}discardDraft(draft.image?.src);Object.assign(draft,{photo:image.src,image,assetId:undefined,panX:0,panY:0,zoom:1,rotation:0,fit:'contain'});form.elements.zoom.value=1;form.elements.rotation.value=0;form.elements.fit.value='contain';paint();}).catch(error=>{if(disposed||id!==uploadId)return;form.querySelector('#form-error').textContent=error.message;throw error;});
  loading.catch(()=>{});
 };
 form.elements.fit.onchange=e=>{draft.fit=e.target.value;paint();};
 ['zoom','rotation','panX','panY'].forEach(key=>form.elements[key].oninput=e=>{draft[key]=Number(e.target.value);paint();});
 form.querySelector('[data-poster-reset]').onclick=()=>{Object.assign(draft,{panX:0,panY:0,zoom:1,rotation:0,fit:'contain'});form.elements.fit.value='contain';['zoom','rotation'].forEach(k=>form.elements[k].value=draft[k]);paint();};
 form.querySelector('[data-poster-remove]').onclick=()=>{uploadId++;loading=Promise.resolve();discardDraft(draft.image?.src);Object.assign(draft,{photo:'',image:undefined,assetId:undefined,panX:0,panY:0,zoom:1,rotation:0,fit:'contain'});form.elements.fit.value='contain';form.elements.posterPhoto.value='';form.querySelector('#form-error').textContent='';['zoom','rotation'].forEach(k=>form.elements[k].value=draft[k]);paint();};
 let drag;
 preview.onpointerdown=e=>{if(!draft.photo)return;drag={x:e.clientX,y:e.clientY,panX:draft.panX,panY:draft.panY};preview.setPointerCapture(e.pointerId);};
 preview.onpointermove=e=>{if(!drag)return;const box=preview.getBoundingClientRect();draft.panX=Math.max(-200,Math.min(200,drag.panX+(e.clientX-drag.x)/box.width*100));draft.panY=Math.max(-200,Math.min(200,drag.panY+(e.clientY-drag.y)/box.height*100));paint();};
 preview.onpointerup=preview.onpointercancel=()=>{drag=null;};
 preview.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();draft.panX=Math.max(-200,Math.min(200,draft.panX+(e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0)));draft.panY=Math.max(-200,Math.min(200,draft.panY+(e.key==='ArrowUp'?-1:e.key==='ArrowDown'?1:0)));paint();};
 return {
  ready:()=>loading,active:()=>!disposed,dispose:()=>{disposed=true;discardDraft(draft.image?.src);},
  setSource(source){
   uploadId++;loading=Promise.resolve();form.elements.posterPhoto.value='';
   form.querySelector('#form-error').textContent='';
   discardDraft(draft.image?.src);
   Object.assign(draft,{image:undefined,...source});
   for(const key of ['zoom','rotation','fit'])form.elements[key].value=draft[key];
   paint();
  }
 };
}



export function objectArt(o,p,items=[],assets=[]){
 const color=o.color||p.color||'#b79ac8',v=o.variant;
 const image=()=>{const a=assets.find(a=>a.id===o.assetId),i=items.find(i=>i.id===o.itemId),src=imageSource(a?.src||(o.view==='photo'?i?.photo:'')),transform=posterTransform({panX:0,panY:0,zoom:1,rotation:0,...o.crop});return src?`<img src="${e(src)}" alt="${e(i?.name||'自訂圖片')}" draggable="false" style="object-fit:${o.fit||'contain'};transform:${transform}">`:i?`<span class="bound-illustration" style="transform:${transform}">${artwork(i.type,color)}</span>`:'';};
 
 if(o.kind==='window')return `<div class="legacy-art scenery-${v}"><div class="room-window"><div class="window-sky"><span class="window-moon"></span><i>✦</i><b>✧</b></div><div class="window-cross"></div><div class="window-sill"></div></div><div class="window-light"></div></div>`;
 if(o.kind==='cabinet')return `<div class="legacy-art ${v}" style="--cabinet-color:${o.color||({arch:'#e8d9ed',minimal:'#d6e0ed',wood:'#dcb996'}[v])}"><div class="mini-cabinet"><div class="mini-crown">✧</div><div class="mini-shelves">${(o.slots||Array(6).fill(null)).map((id,n)=>{const i=items.find(i=>i.id===id),label=o.slotLabels?.[n];return `<span class="mini-display-cell">${i?`<button class="mini-display ${label?'has-plaque':''}" data-action="detail" data-id="${e(i.id)}" data-display-label="${e(label||'')}" aria-label="查看${e(i.name)}">${badgeMarkup(label,o.slotBadgeStyles?.[n])}<span class="mini-collectible-art">${o.farView==='photo'&&i.photo?`<img src="${e(imageSource(i.photo))}" alt="${e(i.name)}">`:artwork(i.type,color)}</span></button>`:''}</span>`;}).join('')}</div><div class="mini-legs"></div></div></div>`;

 if(isPicture(o))return `<div class="picture-display picture-${frameStyleOf(o)}"><div class="picture-mat"><span class="picture-surface">${image()||'<span class="picture-placeholder">'+icon('image')+'</span>'}</span></div></div>`;
 if(['cardStand','pedestal'].includes(o.kind))return `<div class="bound-display bound-${o.kind}">${fallbackObjectArt({...o,assetId:undefined,itemId:undefined},p)}<div class="bound-content">${image()}</div></div>`;
 if(o.kind==='table')return `<div class="legacy-art table-${v}"><div class="side-table"><div class="table-top"></div><div class="table-leg"></div></div></div>`;
 if(o.kind==='shelf')return '<div class="legacy-art"><div class="wall-books shelf-display"></div></div>';
 if(o.kind==='lamp')return `<div class="legacy-art lamp-${o.on?'on':'off'} lamp-style-${v}"><div class="table-lamp"><span></span></div></div>`;
 if(o.kind==='plant')return `<div class="legacy-art plant-${v}"><div class="room-plant is-plant"><span></span><i></i><b></b><em></em></div></div>`;
 if(o.kind==='rug')return `<div class="legacy-art rug-${v}"><div class="floor-rug"></div></div>`;
 if(o.kind==='cushion')return '<div class="legacy-art"><div class="room-cushion"></div></div>';
 return fallbackObjectArt(o,p,items,assets);
}


export function roomObjectArt(o,p,items=[],assets=[]){
 const rendered=o.kind==='cabinet'&&['vault','low','stepped'].includes(o.variant)?{...o,color:cabinetColor(o)}:o;
 return objectArt(rendered,p,items,assets);
}
