export const UNIVERSE_KEY='starlink-universe-prototype-v1';
export const BOARD_PREFIX='starlink-universe-messages-v1:';
export const boardKeys=()=>Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter(key=>key?.startsWith(BOARD_PREFIX));

const MIME_TYPES=['image/jpeg','image/png','image/webp'];
const INLINE=/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
const isImageId=value=>typeof value==='string'&&/^image:[a-f0-9-]{36}$/.test(value);
export const isInlineImage=value=>typeof value==='string'&&value.length<=450000&&INLINE.test(value);
export const isImageReference=value=>value===''||isImageId(value)||isInlineImage(value);
const newId=()=>'image:'+crypto.randomUUID();
const cache=new Map(),draftIds=new Set();
let database;

function openDatabase(){
 if(!database)database=new Promise((resolve,reject)=>{
  const request=indexedDB.open('starlink-universe-images',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('images');
  request.onsuccess=()=>{
   const db=request.result;
   db.onversionchange=()=>{db.close();database=undefined;};
   resolve(db);
  };
  request.onerror=()=>reject(request.error);
 }).catch(error=>{database=undefined;throw error;});
 return database;
}

async function transaction(mode,run,options){
 const db=await openDatabase();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('images',mode,options);
  let failure;
  const guard=fn=>()=>{try{fn();}catch(error){failure=error;tx.abort();}};
  tx.oncomplete=resolve;
  tx.onabort=()=>reject(failure||tx.error||Error('圖片儲存作業中斷。'));
  guard(()=>run(tx.objectStore('images'),guard))();
 });
}

export function universeImageFields(universe){
 return [
  ...(universe.profile?[[universe.profile,'avatar']]:[]),
  ...universe.items.map(item=>[item,'photo']),
  ...universe.assets.map(asset=>[asset,'src'])
 ];
}
export const boardImageFields=board=>Object.values(board.authors).map(profile=>[profile,'avatar']);
const idsOf=fields=>new Set(fields.map(([record,key])=>record[key]).filter(isImageId));

function referencedImages(){
 const ids=new Set();
 for(const key of [UNIVERSE_KEY,...boardKeys()]){
  const raw=localStorage.getItem(key);
  if(raw===null)continue;
  const data=JSON.parse(raw);
  const fields=key===UNIVERSE_KEY?universeImageFields({...data,assets:data.assets??[]}):boardImageFields(data);
  for(const id of idsOf(fields))ids.add(id);
 }
 return ids;
}

function removeUnreferenced(store,keys){
 let keep;
 try{keep=referencedImages();}catch{return;}
 for(const id of keys)if(!keep.has(id))store.delete(id);
}

function inlineBlob(value){
 const [,type,base64]=INLINE.exec(value);
 const binary=atob(base64);
 const bytes=Uint8Array.from(binary,char=>char.charCodeAt(0));
 if(!bytes.length)throw Error('圖片資料不完整。');
 return new Blob([bytes],{type});
}

function cacheBlob(id,blob){
 if(!cache.has(id))cache.set(id,{blob,url:''});
}
function forget(id){
 const image=cache.get(id);
 if(image?.url)URL.revokeObjectURL(image.url);
 cache.delete(id);
}
export function discardDraft(id){
 if(draftIds.delete(id))forget(id);
}
export function imageSource(value){
 if(!isImageId(value))return isInlineImage(value)?value:'';
 const image=cache.get(value);
 if(!image)return '';
 return image.url||=URL.createObjectURL(image.blob);
}
export function pruneImageCache(universe,undoAssets){
 let keep;
 try{keep=referencedImages();}catch{return;}
 for(const id of idsOf(universeImageFields(universe)))keep.add(id);
 for(const asset of undoAssets)if(isImageId(asset.src))keep.add(asset.src);
 for(const id of cache.keys())if(!keep.has(id)&&!draftIds.has(id))forget(id);
}

async function readBlobs(ids){
 const blobs=new Map();
 if(!ids.size)return blobs;
 await transaction('readonly',(store,guard)=>{
  for(const id of ids){
   const request=store.get(id);
   request.onsuccess=guard(()=>{
    const blob=request.result;
    if(!(blob instanceof Blob)||!blob.size||!MIME_TYPES.includes(blob.type))throw Error('找不到完整的本機圖片。');
    blobs.set(id,blob);
   });
  }
 });
 return blobs;
}
export async function loadImages(fields){
 const blobs=await readBlobs(idsOf(fields));
 for(const [id,blob] of blobs)cacheBlob(id,blob);
}

export async function embedImages(fields){
 const blobs=await readBlobs(idsOf(fields));
 const encoded=new Map(await Promise.all([...blobs].map(async ([id,blob])=>{
  const data=await new Promise((resolve,reject)=>{
   const reader=new FileReader();
   reader.onload=()=>resolve(reader.result);
   reader.onerror=()=>reject(Error('無法讀取備份中的圖片。'));
   reader.readAsDataURL(blob);
  });
  return [id,data];
 })));
 for(const [record,key] of fields)if(encoded.has(record[key]))record[key]=encoded.get(record[key]);
}

export async function persistImages(fields,publish){
 const converted=new Map(),blobs=new Map();
 for(const [record,key] of fields){
  const value=record[key];
  if(isInlineImage(value)){
   if(!converted.has(value)){
    const id=newId();
    converted.set(value,id);
    blobs.set(id,inlineBlob(value));
   }
   record[key]=converted.get(value);
  }else if(cache.has(value))blobs.set(value,cache.get(value).blob);
 }
 const ids=idsOf(fields);
 let staged=false;
 try{
  for(let attempt=0;attempt<3;attempt++){
   let published=false,missing=[];
   try{
    await transaction('readwrite',(store,guard)=>{
     const request=store.getAllKeys();
     request.onsuccess=guard(()=>{
      const keys=new Set(request.result);
      missing=[...ids].filter(id=>!keys.has(id));
      if(missing.length)return;
      publish();
      published=true;
      removeUnreferenced(store,keys);
     });
    });
   }catch(error){
    // Metadata already points to Blobs committed by the first transaction.
    if(!published)throw error;
   }
   if(published){
    for(const [id,blob] of blobs){cacheBlob(id,blob);draftIds.delete(id);}
    return;
   }
   if(missing.some(id=>!blobs.has(id)))throw Error('找不到完整的本機圖片，原有資料已保留。');
   if(attempt===2)break;
   // Commit new Blobs before changing metadata. A concurrent cleanup can
   // remove staged Blobs, so publication checks their keys again.
   await transaction('readwrite',store=>{
    for(const id of missing)store.put(blobs.get(id),id);
   },{durability:'strict'});
   staged=true;
  }
  throw Error('圖片儲存尚未完成，請再試一次。');
 }catch(error){
  if(staged){
   try{
    await transaction('readwrite',(store,guard)=>{
     const request=store.getAllKeys();
     request.onsuccess=guard(()=>removeUnreferenced(store,request.result));
    });
   }catch{}
  }
  if(error.name==='QuotaExceededError')throw Error('瀏覽器圖片儲存空間不足，原有資料已保留。');
  if(error instanceof DOMException)throw Error('無法使用瀏覽器圖片儲存空間，原有資料已保留。');
  throw error;
 }
}

export async function compressPhoto(file){
 if(!MIME_TYPES.includes(file.type))throw Error('請選擇 JPG、PNG 或 WebP 圖片。');
 if(file.size>12*1024*1024)throw Error('原始照片請小於 12 MB。');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();
  img.src=url;
  try{await img.decode();}catch{throw Error('無法讀取此圖片，請確認檔案完整。');}
  const {naturalWidth:width,naturalHeight:height}=img;
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
  let scale=Math.min(1,1440/Math.max(width,height));
  for(let attempt=0;attempt<8;attempt++){
   canvas.width=Math.max(1,Math.round(width*scale));
   canvas.height=Math.max(1,Math.round(height*scale));
   ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.86));
   if(blob?.size&&blob.size<=320*1024){
    const src=newId();
    cacheBlob(src,blob);
    draftIds.add(src);
    return {src,width:canvas.width,height:canvas.height};
   }
   scale*=.8;
  }
  throw Error('無法壓縮此圖片，請選擇較小的檔案。');
 }finally{URL.revokeObjectURL(url);}
}
