import {validate,write} from './store.js';
import {seed} from './data.js';
import {IDENTITY_KEY,isMessageIdentity,validateMessageBoard} from './message-board.js';
import {BOARD_PREFIX,boardKeys,isInlineImage,isImageReference,universeImageFields,boardImageFields,embedImages} from './images.js';
import {STARLIGHT_KEY,validateStarlightRecords} from './starlight.js';
import {SAVED_UNIVERSES_KEY,validateSavedUniverseIds} from './universe-bookmarks.js';

const FULL_FORMAT='starlink-full-backup';
export const SEARCH_KEY='starlink-explore-searches-v1';

const isRecord=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const isId=value=>typeof value==='string'&&value.length<=160&&!!value.trim()&&!/[\x00-\x1f\x7f]/.test(value);
function validateBoards(boards,portable){
 const isAvatar=portable?value=>value===''||isInlineImage(value):isImageReference;
 if(!Array.isArray(boards))throw Error('留言紀錄格式不正確。');
 const ids=new Set();
 for(const entry of boards){
  if(!isRecord(entry)||!isId(entry.universeId)||ids.has(entry.universeId))throw Error('留言板識別資料不正確。');
  ids.add(entry.universeId);
  const board=validateMessageBoard(entry.board);
  if((board.demoInitialized!==undefined&&typeof board.demoInitialized!=='boolean')||
     (board.demoVersion!==undefined&&(!Number.isSafeInteger(board.demoVersion)||board.demoVersion<1))){
   throw Error('示範留言的初始化紀錄不正確。');
  }
  for(const [authorId,profile] of Object.entries(board.authors)){
   if(!isId(authorId)||!isRecord(profile)||typeof profile.nickname!=='string'||!profile.nickname.trim()||profile.nickname.length>40||
      !isAvatar(profile.avatar)||(profile.accent!==undefined&&(typeof profile.accent!=='string'||!/^#[0-9a-f]{6}$/i.test(profile.accent)))){
    throw Error('留言者資料格式不正確。');
   }
  }
  const messageIds=new Set();
  for(const message of board.messages){
   if(!isId(message.id)||!isId(message.authorId)||messageIds.has(message.id))throw Error('留言識別資料不正確。');
   messageIds.add(message.id);
  }
 }
 return boards;
}

function validateSocial(social,{portable=false}={}){
 if(!isRecord(social))throw Error('社群備份資料格式不正確。');
 const savedUniverses=validateSavedUniverseIds(social.savedUniverses),starlights=validateStarlightRecords(social.starlights);
 if(savedUniverses.some(id=>!isId(id))||starlights.some(({universeId,planetId})=>!isId(universeId)||!isId(planetId))){
  throw Error('收藏宇宙或點亮星球的識別資料不正確。');
 }
 const {messageIdentity,recentSearches}=social;
 if(messageIdentity!==null&&!isMessageIdentity(messageIdentity))throw Error('留言者身分格式不正確。');
 if(!Array.isArray(recentSearches)||recentSearches.length>8||recentSearches.some(name=>typeof name!=='string'||!name.trim()||name.length>60)){
  throw Error('近期搜尋紀錄格式不正確。');
 }
 return {savedUniverses,starlights,messageIdentity,recentSearches,messageBoards:validateBoards(social.messageBoards,portable)};
}

function readStoredJson(key,fallback){
 const value=localStorage.getItem(key);
 if(value===null)return fallback;
 try{return JSON.parse(value);}catch{throw Error('無法讀取本機社群紀錄。可先匯出個人宇宙備份。');}
}

export async function createBackup(universe,full){
 const snapshot=structuredClone(universe);
 const social=full?validateSocial({
  savedUniverses:readStoredJson(SAVED_UNIVERSES_KEY,[]),
  starlights:readStoredJson(STARLIGHT_KEY,[]),
  messageIdentity:localStorage.getItem(IDENTITY_KEY),
  recentSearches:readStoredJson(SEARCH_KEY,[]),
  messageBoards:boardKeys().map(key=>({universeId:key.slice(BOARD_PREFIX.length),board:readStoredJson(key,null)}))
 }):null;
 const fields=universeImageFields(snapshot);
 if(social)for(const {board} of social.messageBoards)fields.push(...boardImageFields(board));
 await embedImages(fields);
 return social?{format:FULL_FORMAT,version:1,universe:snapshot,social}:snapshot;
}

export function parseBackup(raw){
 if(!isRecord(raw))throw Error('備份資料格式不正確。');
 if(!Object.hasOwn(raw,'format'))return {universe:validate(raw,{restore:true,portable:true}),social:null};
 if(raw.format!==FULL_FORMAT||raw.version!==1)throw Error('此備份格式或版本不受支援。');
 return {universe:validate(raw.universe,{restore:true,portable:true}),social:validateSocial(raw.social,{portable:true})};
}

export function restoreBackup({universe,social}){
 if(!social)return write(universe,{restore:true});
 const values=new Map();
 for(const {universeId,board} of social.messageBoards)values.set(BOARD_PREFIX+universeId,JSON.stringify(board));
 values.set(SAVED_UNIVERSES_KEY,JSON.stringify(social.savedUniverses));
 values.set(STARLIGHT_KEY,JSON.stringify(social.starlights));
 values.set(IDENTITY_KEY,social.messageIdentity);
 values.set(SEARCH_KEY,JSON.stringify(social.recentSearches));
 return write(universe,{restore:true,socialEntries:[...values],replaceBoards:true});
}

export function resetPersonalUniverse(){
 const keys=[SAVED_UNIVERSES_KEY,STARLIGHT_KEY,IDENTITY_KEY,SEARCH_KEY];
 return write(seed(),{restore:true,socialEntries:keys.map(key=>[key,null]),replaceBoards:true});
}
