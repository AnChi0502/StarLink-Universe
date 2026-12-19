const SOFT_PALETTES=[['cream','奶油白','#f7f4ed','#eee9df'],['rose','霧粉','#f5e9ee','#ede4eb'],['lilac','淡紫','#eeebf6','#e5e4f0'],['blue','淺藍','#eaf2f7','#e2eaf1'],['mint','薄荷綠','#eaf3ee','#e1ece6']];
const SOFT_PATTERNS=[['solid','純色'],['duo','雙色漸層'],['plaid','淡色格紋'],['cloud','朦朧雲朵'],['stars','極簡星光']];
export const BACKGROUND_THEME_GROUPS=[
 ['基本背景',[['auto','自動配色'],['custom','自訂顏色'],['dream','夢幻星空'],['sunset','粉紅晚霞'],['cloud','棉花糖天空'],['mint','薄荷花園'],['cream','奶油星光'],['beach','海邊假日'],['night','深夜宇宙'],['ribbon','蝴蝶結格紋'],['dots','童趣圓點']]],
 ...SOFT_PALETTES.map(([id,name])=>[name,SOFT_PATTERNS.map(([pattern,label])=>[`soft-${pattern}-${id}`,label])])
];
export const BACKGROUND_THEMES=BACKGROUND_THEME_GROUPS.flatMap(([name,themes],index)=>
 index?themes.map(([id,label])=>[id,`${name}｜${label}`]):themes
);
export function mixColor(a,b,t){return '#'+[1,3,5].map(n=>Math.round(parseInt(a.slice(n,n+2),16)*(1-t)+parseInt(b.slice(n,n+2),16)*t).toString(16).padStart(2,'0')).join('');}
const cloud=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})" fill="#fff" opacity=".55"><ellipse cx="0" cy="5" rx="105" ry="22"/><ellipse cx="-35" cy="-12" rx="44" ry="30"/><ellipse cx="22" cy="-22" rx="47" ry="38"/><ellipse cx="65" cy="-4" rx="37" ry="24"/></g>`;
const star=(x,y,s=1,color='#fff6da')=>`<path transform="translate(${x} ${y}) scale(${s})" d="M0-10 3-3 10 0 3 3 0 10-3 3-10 0-3-3Z" fill="${color}" opacity=".65"/>`;
function scene(theme){
 const colors={dream:['#dcd7ef','#ebdff3'],sunset:['#eac7de','#f8dfcb'],cloud:['#d9e9f6','#f4e3f3'],mint:['#e4f0e8','#d4e8dd'],cream:['#faf0d6','#f1e5ce'],beach:['#d6eaf2','#e7f4f3'],night:['#2f3552','#555477'],ribbon:['#f6e7ed','#f8eff1'],dots:['#f5edf5','#e9edf8']}[theme];
 if(!colors)return '';
 let art='';
 if(['dream','night','cream'].includes(theme)){
  art=Array.from({length:35},(_,n)=>star(25+(n*197)%1150,24+(n*113)%650,n%3===0?1.2:.45)).join('');
  if(theme!=='cream')art+='<path d="M1020 75a65 65 0 1 0 74 88 56 56 0 0 1-74-88Z" fill="#fff1d5" opacity=".6"/>';
 }
 if(['cloud','sunset'].includes(theme))art=cloud(120,110,1.5)+cloud(1030,210,1.7)+cloud(450,580,2)+cloud(1140,610,1.3)+(theme==='sunset'?'<circle cx="975" cy="485" r="75" fill="#fff1cf" opacity=".65"/><path d="M0 580Q250 500 480 580T1200 560V700H0Z" fill="#d8bfd9" opacity=".5"/>':'');
 if(theme==='mint')art='<path d="M0 550Q280 450 600 570T1200 510V700H0Z" fill="#bfdccc" opacity=".6"/>'+Array.from({length:15},(_,n)=>`<g transform="translate(${n*91} ${590+(n%3)*32})" opacity=".65"><path d="M0 70V0" stroke="#a9c6ae" stroke-width="3"/><ellipse cx="-13" cy="25" rx="20" ry="9" transform="rotate(30 -13 25)" fill="#b4cdb5"/><ellipse cx="13" cy="45" rx="20" ry="9" transform="rotate(-30 13 45)" fill="#a9c7b5"/><circle r="8" fill="#fff4dd"/><circle cx="6" cy="-5" r="7" fill="#f4dce4"/></g>`).join('');
 if(theme==='beach')art=cloud(160,100,1.3)+'<circle cx="1010" cy="125" r="52" fill="#fff2d1" opacity=".75"/><path d="M0 420Q300 390 600 420T1200 410V700H0Z" fill="#bddde2"/><path d="M0 520Q280 470 600 520T1200 510" fill="none" stroke="#f7fffb" stroke-width="12" opacity=".7"/><path d="M0 590Q350 540 700 595T1200 570V700H0Z" fill="#f3e6cc"/><path d="M980 636q25-40 50 0Z" fill="#e6c9cc" stroke="#fff3e9" stroke-width="3"/>';
 if(theme==='ribbon')art='<defs><pattern id="p" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M0 0H100V100" fill="none" stroke="#dcbacb" stroke-width="1" opacity=".5"/><path d="M50 0V100M0 50H100" stroke="#fffaf8" stroke-width="10" opacity=".55"/><path d="M50 50Q19 23 24 48q4 17 26 2Q80 23 76 48q-4 17-26 2m-3 2-8 19m14-19 8 19" fill="#dfb7ca" stroke="#cfa5bb" stroke-width="2" opacity=".6"/></pattern></defs><path d="M0 0H1200V700H0Z" fill="url(#p)"/>';
 if(theme==='dots')art='<defs><pattern id="p" width="115" height="100" patternUnits="userSpaceOnUse"><circle cx="25" cy="25" r="8" fill="#dbc6e9"/><circle cx="80" cy="75" r="6" fill="#efd2d9"/><circle cx="100" cy="20" r="4" fill="#d1e4dd"/></pattern></defs><path d="M0 0H1200V700H0Z" fill="url(#p)" opacity=".6"/>';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${colors[0]}"/><stop offset="1" stop-color="${colors[1]}"/></linearGradient></defs><path d="M0 0H1200V700H0Z" fill="url(#g)"/>${art}</svg>`;
}
function softBackground(theme){
 const [,pattern,id]=theme.split('-'),palette=SOFT_PALETTES.find(([key])=>key===id);
 if(!palette||!SOFT_PATTERNS.some(([key])=>key===pattern))return null;
 const [,,base,shade]=palette,gradient=`linear-gradient(135deg,${base},${shade})`;
 if(pattern==='solid')return base;
 if(pattern==='duo')return gradient;
 if(pattern==='plaid')return `linear-gradient(90deg,#a99fac12 1px,transparent 1px) 0 0 / 64px 64px,linear-gradient(#a99fac12 1px,transparent 1px) 0 0 / 64px 64px,${gradient}`;
 if(pattern==='cloud')return `radial-gradient(ellipse at 18% 24%,#ffffff99,transparent 38%),radial-gradient(ellipse at 78% 64%,#ffffff88,transparent 36%),${gradient}`;
 const points=Array.from({length:12},(_,n)=>`<path transform="translate(${50+n*197%1100} ${40+n*113%620})" d="M0-3 .7-.7 3 0 .7.7 0 3-.7.7-3 0-.7-.7Z" fill="#a49bac" opacity=".24"/>`).join('');
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="${base}"/><stop offset="1" stop-color="${shade}"/></linearGradient></defs><path d="M0 0H1200V700H0Z" fill="url(#g)"/>${points}</svg>`;
 return `url('data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g,'%27')}') center / cover no-repeat`;
}
const backgrounds=new Map();
export function roomBackground(p,r){
 if(r.backgroundTheme==='auto')return mixColor(mixColor(p.color,r.wall,.65),r.floor,.15);
 if(!r.backgroundTheme||r.backgroundTheme==='custom')return r.background;
 if(!backgrounds.has(r.backgroundTheme)){const soft=r.backgroundTheme.startsWith('soft-')?softBackground(r.backgroundTheme):null;if(soft){backgrounds.set(r.backgroundTheme,soft);return soft;}const svg=scene(r.backgroundTheme);backgrounds.set(r.backgroundTheme,svg?`url('data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g,'%27')}') center / cover no-repeat`:r.background);}
 return backgrounds.get(r.backgroundTheme);
}
