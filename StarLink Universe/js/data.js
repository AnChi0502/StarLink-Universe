export const TYPES = ['壓克力立牌', '小卡', '徽章', '書籍', '棉花娃娃', '吊飾', '海報', '其他'];
export const COLORS = ['#b79ac8', '#86b8c4', '#d7a272', '#df9fb4', '#9cbca0', '#a6a5e3'];
export function seed() {
  return {version:1,works:[],planets:[],items:[],assets:[]};
}
// Shared front-facing merchandise illustrations: centered, consistent stroke and baseline.
export function artwork(type,color='#b79ac8'){
 const art={
  '小卡':`<rect x="41" y="18" width="78" height="126" rx="7" fill="#fffaf7"/><rect x="51" y="29" width="58" height="88" rx="3" fill="${color}" stroke="none"/><path d="m80 42 8 20 21 2-16 14 5 22-18-12-18 12 5-22-16-14 21-2Z" fill="#fff0bb" stroke="none"/><path d="M66 130h28"/>`,
  '壓克力立牌':`<path d="M46 130V55a34 34 0 0 1 68 0v75Z" fill="#e5daee"/><circle cx="80" cy="65" r="19" fill="#f8dfd5" stroke="none"/><path d="M61 61q0-27 19-27t19 27l-19-10Z" fill="#9580aa" stroke="none"/><path d="M55 118q25-35 50 0v15H55Z" fill="${color}" stroke="none"/><ellipse cx="80" cy="136" rx="48" ry="8" fill="#e5d9ed"/>`,
  '徽章':`<circle cx="80" cy="84" r="59" fill="#a5cbd0"/><circle cx="80" cy="84" r="50" fill="none" stroke="#fffaf5" stroke-dasharray="2 6"/><path d="m80 45 11 25 27 3-20 19 5 27-23-14-23 14 5-27-20-19 27-3Z" fill="#fff1bf" stroke="none"/>`,
  '棉花娃娃':`<circle cx="51" cy="39" r="18" fill="${color}"/><circle cx="109" cy="39" r="18" fill="${color}"/><ellipse cx="80" cy="111" rx="37" ry="32" fill="${color}"/><circle cx="80" cy="77" r="44" fill="#fff8f0"/><g fill="#6e5c7b" stroke="none"><circle cx="67" cy="76" r="3.5"/><circle cx="93" cy="76" r="3.5"/></g><path d="M74 89q6 7 12 0" fill="none"/>`,
  '書籍':`<rect x="36" y="18" width="88" height="126" rx="7" fill="#a6c8ca"/><path d="M50 19v124" stroke="#fffaf2"/><path d="M91 45a27 27 0 1 0 14 47 29 29 0 0 1-14-47" fill="#fff0bf" stroke="none"/><path d="M61 131h49" stroke="#fffaf2"/>`,
  '吊飾':`<circle cx="80" cy="27" r="16" fill="none" stroke-width="5"/><path d="M80 43v19"/><path d="m80 61 14 26 29 4-21 21 5 30-27-14-27 14 5-30-21-21 29-4Z" fill="#ebcf91"/>`,
  '海報':`<rect x="34" y="18" width="92" height="126" rx="6" fill="#fffaf7"/><rect x="44" y="28" width="72" height="104" fill="#e5bfd3" stroke="none"/><circle cx="93" cy="56" r="13" fill="#fff0b7" stroke="none"/><path d="m44 110 22-25 22 17 28-25v55H44Z" fill="${color}" stroke="none"/>`,
  '其他':`<rect x="36" y="59" width="88" height="85" rx="7" fill="#d7c4e4"/><path d="m36 60 44-27 44 27-44 27Z" fill="#eee3f5"/><path d="M80 87v57M36 60l44 27 44-27" fill="none"/>`
 };
 const aliases={'娃娃':'棉花娃娃','立牌':'壓克力立牌'},key=Object.hasOwn(aliases,type)?aliases[type]:type,known=Object.hasOwn(art,key),label=known?key:'收藏';
 return `<svg viewBox="0 0 160 160" role="img" aria-label="${label}示意圖"><g stroke="#9782ac" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${known?art[key]:art['其他']}</g></svg>`;
}
