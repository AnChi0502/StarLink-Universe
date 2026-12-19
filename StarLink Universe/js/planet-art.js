// 可替換的獨立星球素材入口。固定視角、左上光源與星環角度。
// 日後可在這裡改回傳透明背景的 <img>，不影響星圖布局或資料。
export const PLANET_SHAPES=[['ring','星環'],['moon','衛星'],['crater','環形山'],['stripes','條紋'],['starlight','星光'],['double-ring','雙星環']];
export function planetArt(color,shape='ring') {
  return `<svg class="world-art" viewBox="0 0 260 230" aria-hidden="true">
    <ellipse cx="129" cy="214" rx="62" ry="11" fill="${color}" opacity=".09"/>
    <circle cx="130" cy="106" r="87" fill="${color}" opacity=".08"/>
    <circle cx="130" cy="106" r="75" fill="${color}"/>
    <path d="M66 67a75 75 0 0 1 116-14c-20-17-51-11-58 8-13 35 12 72-19 93-19-8-35-22-43-41-6-15-7-30 4-46Z" fill="white" opacity=".2"/>
    <path d="M56 116c34 30 87 38 136-1-9 26-32 55-66 64-33-2-62-28-70-63Z" fill="#4c3c66" opacity=".15"/>
    ${shape==='stripes'?`<path d="M66 102c36 23 75 31 115 7M77 132c33 20 60 20 88 0" fill="none" stroke="white" stroke-width="8" opacity=".25"/>`:shape==='crater'?`<g fill="#4c3c66" opacity=".16"><circle cx="102" cy="74" r="16"/><circle cx="157" cy="122" r="20"/><circle cx="98" cy="147" r="10"/></g><g fill="white" opacity=".2"><ellipse cx="98" cy="70" rx="12" ry="9"/><ellipse cx="152" cy="117" rx="15" ry="12"/></g>`:''}
    ${['ring','double-ring'].includes(shape)?`<ellipse cx="130" cy="109" rx="109" ry="19" transform="rotate(-26 130 109)" fill="none" stroke="${color}" stroke-width="8" opacity=".65"/>
    <path d="M32 157C64 163 172 112 225 64" fill="none" stroke="#fff4ff" stroke-width="6" stroke-linecap="round" opacity=".85"/>`:''}
    ${shape==='double-ring'?`<ellipse cx="130" cy="111" rx="117" ry="29" transform="rotate(-26 130 111)" fill="none" stroke="#fff4ff" stroke-width="3" opacity=".65"/>`:''}
    ${shape==='moon'?`<circle cx="219" cy="65" r="19" fill="${color}"/><circle cx="213" cy="60" r="13" fill="white" opacity=".25"/>`:''}
    ${shape==='starlight'?`<g fill="#fff4ff"><path d="m58 48 5 12 12 5-12 5-5 12-5-12-12-5 12-5Z"/><path d="m196 137 4 9 9 4-9 4-4 9-4-9-9-4 9-4Z"/><circle cx="169" cy="72" r="4"/></g>`:''}
    <path d="m213 20 5 11 11 5-11 5-5 11-5-11-11-5 11-5Z" fill="${color}"/>
    <circle cx="40" cy="69" r="3" fill="white" opacity=".5"/>
  </svg>`;
}
