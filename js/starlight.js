import {icon} from './icons.js';
import {DEMO_USERS} from './social.js';

const KEY='starlink-starlights-v1';
export {KEY as STARLIGHT_KEY};
const recordKey=(universeId,planetId)=>JSON.stringify([universeId,planetId]);
const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

export function starlightRecords(){
 try{
  const raw=localStorage.getItem(KEY);if(!raw)return [];
  return validateStarlightRecords(JSON.parse(raw));
 }catch{throw Error('無法讀取點亮星球紀錄，原有資料已保留。');}
}
export function validateStarlightRecords(records){
 if(!Array.isArray(records)||records.some(row=>!row||typeof row.universeId!=='string'||typeof row.planetId!=='string'))throw Error('點亮星球紀錄格式不正確。');
 return [...new Map(records.map(row=>[recordKey(row.universeId,row.planetId),{universeId:row.universeId,planetId:row.planetId}])).values()];
}
export function isPlanetLit(universeId,planetId){return starlightRecords().some(row=>row.universeId===universeId&&row.planetId===planetId);}
function saveRecords(records){
 try{localStorage.setItem(KEY,JSON.stringify(records));}
 catch{throw Error('點亮紀錄未能儲存，請檢查瀏覽器儲存空間或設定。');}
}
export function removeStarlight(universeId,planetId){saveRecords(starlightRecords().filter(row=>row.universeId!==universeId||row.planetId!==planetId));}
export function toggleStarlight(universeId,planetId){
 if(!DEMO_USERS.some(user=>user.id===universeId&&user.data.planets.some(planet=>planet.id===planetId)))throw Error('找不到這顆星球。');
 const records=starlightRecords(),lit=records.some(row=>row.universeId===universeId&&row.planetId===planetId);
 saveRecords(lit?records.filter(row=>row.universeId!==universeId||row.planetId!==planetId):[...records,{universeId,planetId}]);
 return !lit;
}
export function starlightButton(universeId,planetId,lit){
 return `<button type="button" class="button primary atelier-arrange-button starlight-button" data-action="toggle-starlight" data-universe-id="${e(universeId)}" data-planet-id="${e(planetId)}" aria-pressed="${lit}" aria-label="${lit?'取消點亮星星':'點亮星星'}">${icon('star')}<span>${lit?'已點亮':'點亮星星'}</span></button>`;
}
