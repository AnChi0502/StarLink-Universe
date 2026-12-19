import {icon} from './icons.js';
import {avatarMarkup,DEMO_USERS,demoWorkName,publicItems} from './social.js';
import {DEMO_MESSAGES,DEMO_MESSAGE_VERSION} from './demo-community.js';

export const IDENTITY_KEY='starlink-message-author-v1';
export const BOARD_PREFIX='starlink-universe-messages-v1:';
export const isMessageIdentity=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/i.test(id);
const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeProfile=profile=>({
 nickname:String(profile?.nickname||'收藏者').slice(0,40),
 avatar:typeof profile?.avatar==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(profile.avatar)?profile.avatar:'',
 accent:typeof profile?.accent==='string'&&/^#[0-9a-f]{6}$/i.test(profile.accent)?profile.accent:undefined
});
let dialog,active;

function localIdentity(){
 const saved=localStorage.getItem(IDENTITY_KEY);
 if(saved){if(!isMessageIdentity(saved))throw Error('無法讀取留言者身分，原始資料已保留。');return saved;}
 const id=crypto.randomUUID();localStorage.setItem(IDENTITY_KEY,id);return id;
}
function readBoard(){
 const raw=localStorage.getItem(BOARD_PREFIX+active.universeId);
 if(raw===null)return {version:1,authors:{},messages:[]};
 let board;try{board=JSON.parse(raw);}catch{throw Error('無法讀取留言板，原始資料已保留。');}
 return validateMessageBoard(board);
}
export function validateMessageBoard(board){
 if(!board||board.version!==1||!board.authors||typeof board.authors!=='object'||Array.isArray(board.authors)||!Array.isArray(board.messages)||board.messages.some(m=>!m||typeof m.id!=='string'||typeof m.authorId!=='string'||typeof m.content!=='string'||!m.content.trim()||m.content.length>1000||typeof m.date!=='string'||!Number.isFinite(Date.parse(m.date))))throw Error('留言板資料格式不正確，原始資料已保留。');
 return board;
}
function saveBoard(board){
 try{localStorage.setItem(BOARD_PREFIX+active.universeId,JSON.stringify(board));}
 catch{throw Error('留言儲存失敗，請檢查瀏覽器儲存空間或設定。');}
}
const demoUsersById=new Map(DEMO_USERS.map(user=>[user.id,user]));
const collectibleReferences=new Map([
 ['壓克力立牌','那個立牌'],['小卡','那張小卡'],['徽章','那顆徽章'],['書籍','那本書'],
 ['棉花娃娃','那隻娃'],['吊飾','那個吊飾'],['海報','那張海報'],['模型','那個模型']
]);

function ownDemoEntries(data){
 const entries=DEMO_MESSAGES.own;
 const planets=(data?.planets??[]).map(planet=>({planet,key:demoWorkName(planet.name)})).filter(({key})=>key);
 if(!planets.length)return entries;
 const displays=planets.map(({planet,key})=>({name:planet.name,key,items:publicItems(data,[planet])}));
 const defaults=entries.map(([,userId])=>userId);
 const candidates=[...new Set([...defaults,...demoUsersById.keys()])];
 const matches=new Map(candidates.map(userId=>{
  const works=new Set(demoUsersById.get(userId).data.planets.map(p=>p.name));
  return [userId,displays.filter(({key})=>works.has(key))];
 }));
 const ranked=candidates.filter(id=>matches.get(id).length).sort((a,b)=>matches.get(b).length-matches.get(a).length);
 const selected=[...ranked,...defaults.filter(id=>!matches.get(id).length)].slice(0,entries.length);
 const replacements=selected.filter(id=>!defaults.includes(id));
 const mentionedWorks=new Set(),mentionedItems=new Set();
 return entries.map(([id,defaultAuthor,date,fallback,reply])=>{
  const author=selected.includes(defaultAuthor)?defaultAuthor:replacements.shift();
  const shared=matches.get(author);
  if(!shared.length)return [id,author,date,fallback];
  const work=shared.find(({key,items})=>!mentionedWorks.has(key)&&items.length)
   ??shared.find(({key})=>!mentionedWorks.has(key))
   ??shared.find(({items})=>items.some(item=>!mentionedItems.has(item.id)))
   ??shared[0];
  const item=work.items.find(item=>!mentionedItems.has(item.id));
  mentionedWorks.add(work.key);
  if(item)mentionedItems.add(item.id);
  const collectible=item?(collectibleReferences.get(item.type)??'那件周邊'):'';
  return [id,author,date,reply(work.name,collectible)];
 });
}

function updateDemoMessages(board,ownData){
 const own=active.universeId===active.authorId;
 const key=own?'own':active.universeId;
 if(!Object.hasOwn(DEMO_MESSAGES,key)||board.demoVersion>DEMO_MESSAGE_VERSION)return board;
 if(!own&&board.demoVersion===DEMO_MESSAGE_VERSION)return board;
 const entries=own?ownDemoEntries(ownData):DEMO_MESSAGES[key];
 const demos=new Map(entries.map(([id,userId,date,content])=>[
  'demo:'+id,{id:'demo:'+id,authorId:'demo:'+userId,date,content,userId}
 ]));
 const authors={...board.authors};
 let changed=board.demoVersion!==DEMO_MESSAGE_VERSION;
 const update=({userId,...demo},message)=>{
  if(message?.authorId===demo.authorId&&message.content===demo.content)return message;
  authors[demo.authorId]=safeProfile(demoUsersById.get(userId).data.profile);
  changed=true;
  return message?{...message,authorId:demo.authorId,content:demo.content}:demo;
 };
 // Initialized boards only update surviving demo IDs. Missing IDs stay deleted.
 const messages=board.demoInitialized||board.demoVersion
  ?board.messages.map(message=>{
   const demo=demos.get(message.id);
   return demo&&message.authorId.startsWith('demo:')?update(demo,message):message;
  })
  :[...[...demos.values()].map(demo=>update(demo)),...board.messages].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
 if(!changed)return board;
 const updated={...board,authors,messages,demoInitialized:true,demoVersion:DEMO_MESSAGE_VERSION};
 saveBoard(updated);
 return updated;
}
const canDelete=message=>active.universeId===active.authorId||message.authorId===active.authorId;
function feedback(message,error=true){const status=dialog.querySelector('[data-board-error]');status.textContent=message;status.classList.toggle('is-error',!!message&&error);}
function renderMessages(board){
 const list=dialog.querySelector('[data-board-messages]');
 list.innerHTML=board.messages.length?[...board.messages].reverse().map(message=>{
  const profile=message.authorId===active.authorId?active.profile:safeProfile(Object.hasOwn(board.authors,message.authorId)?board.authors[message.authorId]:null);
  const date=new Date(message.date).toLocaleString('zh-TW',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
  return `<article class="board-message"><span class="board-avatar">${avatarMarkup(profile)}</span><div class="board-message-copy"><div class="board-message-meta"><b>${e(profile.nickname)}</b><time datetime="${e(message.date)}">${e(date)}</time></div><p>${e(message.content)}</p></div>${canDelete(message)?`<button type="button" class="text-button board-delete" data-board-delete="${e(message.id)}" aria-label="刪除${e(profile.nickname)}的留言">刪除</button>`:''}</article>`;
 }).join(''):'<p class="board-empty">還沒有留言，留下第一則留言吧。</p>';
}
function createDialog(){
 dialog=document.createElement('dialog');dialog.className='scene-panel message-board-dialog';dialog.setAttribute('aria-labelledby','message-board-title');
 dialog.innerHTML=`<div class="scene-panel-heading"><div><h2 id="message-board-title">宇宙留言板</h2><p class="board-universe-name"></p></div><button type="button" class="panel-close" data-board-close aria-label="關閉留言板">${icon('x')}</button></div><div data-board-messages class="board-messages" role="region" aria-label="留言列表" tabindex="0"></div><form class="board-form"><label for="universe-message">留下留言</label><textarea id="universe-message" name="message" rows="3" maxlength="1000" required placeholder="寫下想分享的話"></textarea><p data-board-error class="form-error" role="status" aria-live="polite"></p><div class="dialog-actions"><button type="submit" class="button primary">送出留言${icon('right')}</button></div></form>`;
 document.body.append(dialog);
 dialog.querySelector('[data-board-close]').addEventListener('click',()=>dialog.close());
 dialog.querySelector('form').addEventListener('submit',event=>{
  event.preventDefault();feedback('');
  const input=dialog.querySelector('textarea'),content=input.value.trim();
  if(!content){feedback('請輸入留言內容。');input.focus();return;}
  if(content.length>1000){feedback('留言請控制在 1000 字以內。');return;}
  try{
   const board=readBoard();board.authors[active.authorId]=active.profile;
   board.messages.push({id:crypto.randomUUID(),authorId:active.authorId,content,date:new Date().toISOString()});
   saveBoard(board);renderMessages(board);input.value='';feedback('留言已送出。',false);input.focus();
  }catch(error){feedback(error.message||'無法儲存留言，請檢查瀏覽器儲存設定。');}
 });
 dialog.addEventListener('click',event=>{
  const button=event.target.closest('[data-board-delete]');if(!button)return;
  feedback('');
  try{
   const board=readBoard(),message=board.messages.find(m=>m.id===button.dataset.boardDelete);
   if(!message||!canDelete(message)){feedback('無法刪除這則留言。');return;}
   board.messages=board.messages.filter(m=>m!==message);saveBoard(board);renderMessages(board);feedback('留言已刪除。',false);
   dialog.querySelector('textarea').focus();
  }catch(error){feedback(error.message||'無法刪除留言。');}
 });
}
export function openMessageBoard({universeId,universeName,profile,ownData}){
 let authorId;try{authorId=localIdentity();}catch{throw Error('無法存取本機留言身分，請檢查瀏覽器儲存設定。');}
 if(!dialog)createDialog();
 active={authorId,universeId:universeId||authorId,profile:safeProfile(profile)};
 dialog.querySelector('.board-universe-name').textContent=universeName;
 dialog.querySelector('textarea').value='';feedback('');
 let board;
 try{
  board=readBoard();
  board=updateDemoMessages(board,ownData);
  renderMessages(board);
 }catch(error){
  if(board)renderMessages(board);else dialog.querySelector('[data-board-messages]').textContent='';
  feedback(error.message);
 }
 if(!dialog.open)dialog.showModal();
}
export function closeMessageBoard(){if(dialog?.open)dialog.close();}
