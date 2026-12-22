// DOM-free helpers for the directory of public design sites (data/design-sites.json).
// `use` answers the one question that matters before copying anything: may I put this on my own page?
export const USES={
 free:['可直接用','核对过许可，个人和商业网站都能用。'],
 credit:['用时署名','可以用，但要在页面上写明出处。'],
 check:['逐项看许可','每件素材的授权不一样，下载前看清那一件的说明。'],
 look:['只作参考','看思路和结构就好。里面的截图和作品归原作者所有，不要直接拿来用。'],
 tool:['在线工具','在它的网站上生成或检查，再把结果拿回来用。'],
 read:['文章与规范','用来读和对照，不是可以下载的素材。']
};
export const LANGS={zh:'中文',ja:'日文',en:'英文'};
export const useLabel=s=>USES[s.use]?.[0]||'只作参考';
export const hostOf=url=>{try{return new URL(url).hostname.replace(/^www\./,'')}catch{return ''}};
// Bad rows are dropped instead of breaking the shelf; the check script keeps the shipped file clean.
export function readSources(data){const groups=(Array.isArray(data?.groups)?data.groups:[]).filter(g=>typeof g?.name==='string');const known=new Set(groups.map(g=>g.name));
 return {groups,updatedAt:String(data?.updatedAt||''),items:(Array.isArray(data?.sites)?data.sites:[]).filter(s=>s&&typeof s.id==='string'&&typeof s.name==='string'&&/^https:\/\//.test(s.url)&&known.has(s.category)&&USES[s.use]).map(s=>({...s,kind:'source',tags:Array.isArray(s.tags)?s.tags:[],blocks:Array.isArray(s.blocks)?s.blocks:[]}))}}
export function filterSources(items,{q='',group='全部',use='',lang=''}={}){const words=q.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
 return items.filter(s=>(group==='全部'||s.category===group)&&(!use||s.use===use)&&(!lang||s.lang===lang)&&words.every(w=>[s.name,hostOf(s.url),s.description,s.tip,s.category,useLabel(s),LANGS[s.lang],s.license,...s.tags].join(' ').toLocaleLowerCase().includes(w)))}
export const sourcesFor=(items,blockId,limit=3)=>items.filter(s=>s.blocks.includes(blockId)).slice(0,limit);
// Short, beginner-friendly picks shown at the end of the other shelves.
export const MORE={
 templates:{group:'整站灵感',title:'还想多看看？',lead:'这些网站专门收集好看的网页。',ids:['one-page-love','minimal-gallery','sankou','uisdc-hao']},
 blocks:{group:'单个部位',title:'看看真实网站怎么做这一段',lead:'每个网站只收集一种部位。',ids:['supahero','navbar-gallery','bento-grids','pricing-pages']},
 themes:{group:'配色',title:'想自己调颜色？',lead:'挑好色值，回到编辑台的「配色」里填进去。',ids:['happy-hues','realtime-colors','zhongguose','webaim-contrast']},
 fx:{group:'动效',title:'想多学一点动效？',lead:'先看别人怎么动，再决定自己要不要动。',ids:['60fps','easings','animista','codrops']}
};
