import {icon} from './icons.js';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function tagsMarkup(tags=[]){return tags.length?`<div class="hashtag-list">${tags.map(tag=>`<span class="hashtag" title="#${esc(tag)}">#${esc(tag)}</span>`).join('')}</div>`:'';}
export function tagEditorMarkup(label='標籤'){return `<div class="tag-editor"><label for="tag-input">${esc(label)} <span>選填</span></label><div class="editable-tags"></div><div class="tag-entry"><input id="tag-input" maxlength="660" placeholder="輸入標籤，以空白或逗號分隔"><button class="button secondary" type="button" data-add-tags>${icon('plus')}加入</button></div><small>按 Enter 加入，可設定最多 20 個標籤，每個最多 32 字。</small><p class="tag-error" role="alert"></p></div>`;}
export function bindTagEditor(form,initial=[]){
 const root=form.querySelector('.tag-editor'),input=root.querySelector('input');let tags=[...initial];
 const paint=()=>{root.querySelector('.editable-tags').innerHTML=tags.map((tag,index)=>`<span class="hashtag">#${esc(tag)}<button type="button" class="tag-remove" data-remove-tag="${index}" aria-label="移除標籤 ${esc(tag)}">${icon('x')}</button></span>`).join('');};
 const add=()=>{const proposed=[...tags];for(const tag of input.value.split(/[\s,#＃，]+/).filter(Boolean)){if(tag.length>32)throw Error('每個標籤最多 32 字。');if(!proposed.some(t=>t.toLocaleLowerCase()===tag.toLocaleLowerCase()))proposed.push(tag);}if(proposed.length>20)throw Error('最多可加入 20 個標籤。');tags=proposed;input.value='';root.querySelector('.tag-error').textContent='';paint();};
 const tryAdd=()=>{try{add();}catch(e){root.querySelector('.tag-error').textContent=e.message;}input.focus();};
 root.querySelector('[data-add-tags]').onclick=tryAdd;
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();tryAdd();}};
 root.addEventListener('click',e=>{const b=e.target.closest('[data-remove-tag]');if(!b)return;tags.splice(Number(b.dataset.removeTag),1);paint();input.focus();});
 paint();return {value:()=>{add();return [...tags];}};
}
