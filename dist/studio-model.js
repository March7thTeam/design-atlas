import {LIST_PROPS,BLOCKS,createBlock,validateProject} from './engine.js';

export function writeWorkspaceAtomically(storage,locks,key,expected,text){
  if(!locks?.request)return Promise.reject(Error('当前浏览器暂不支持项目库保存。请下载项目 JSON 备份，或用最新版浏览器打开。'));
  return locks.request(key,{mode:'exclusive'},()=>{
    if(storage.getItem(key)!==expected)throw Error('另一个标签页更新了项目库。请重新打开「项目」后再操作。');
    storage.setItem(key,text);
    if(storage.getItem(key)!==text)throw Error('项目库保存校验失败，请导出当前草稿。');
  });
}

export function searchStudio(items,query='',kind='all',limit=60){
  const terms=String(query).trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return items.map((item,index)=>{
    const title=String(item.name||'').toLocaleLowerCase();
    const hay=[title,item.id,item.description,item.descriptionZh,item.summary,item.category,...(item.tags||[]),...(item.highlights||[])].filter(Boolean).join(' ').toLocaleLowerCase();
    const score=terms.reduce((n,t)=>n+(title===t?100:title.startsWith(t)?30:title.includes(t)?15:1),0);
    return {item,index,hay,score};
  }).filter(x=>(kind==='all'||x.item.kind===kind)&&terms.every(t=>x.hay.includes(t)))
    .sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,limit).map(x=>x.item);
}

export function replacementOptions(type){
  const current=BLOCKS.find(x=>x.id===type);
  return current?BLOCKS.filter(x=>x.category===current.category&&x.id!==type):[];
}

// What each list column means. Swapping layouts moves every column to its counterpart instead of copying raw cells.
const ROLES=Object.fromEntries(Object.entries({bento:'title desc',features:'title desc','steps-numbered':'title desc',faq:'title desc','feature-zigzag':'title desc tag',gallery:'title desc tag','gallery-masonry':'title desc','bento-media':'title','split-media':'title','timeline-vertical':'date title desc',resume:'date title desc','release-log':'date tag title desc','article-list':'date tag title time','blog-cards':'date tag title desc time','project-index':'no date title desc','case-story':'tag title desc','now-board':'tag title symbol','sticky-stack':'title desc no','tilt-cards':'title desc symbol','hover-reveal':'title desc tag','accordion-panels':'no title desc symbol',testimonials:'name role quote','testimonial-wall':'name role quote',carousel:'quote name role','team-grid':'name role desc',footer:'group links','footer-giant':'group links'}).map(([k,v])=>[k,v.split(' ')]));
const CORE=['title','name','quote','group','links'];
function convertItems(value,from,to,fallback){const a=ROLES[from],b=ROLES[to];if(!a||!b)return fallback;if(a.join()===b.join())return value;if(b.some(r=>CORE.includes(r)&&!a.includes(r)))return fallback;
  const sample=fallback.split('\n').map(x=>x.split('|')),rows=value.split('\n').filter(x=>x.trim()).map((line,i)=>{const cells=line.split('|');return b.map((r,j)=>a.includes(r)?(cells[a.indexOf(r)]||'').trim():['symbol','no'].includes(r)?sample[i%sample.length][j]||'':'').join('|')});return rows.join('\n')||fallback}
export function replaceProjectBlock(project,blockId,nextType){
  const index=project.blocks.findIndex(b=>b.uid===blockId),next=validateProject(project);
  next.blocks.forEach((block,i)=>block.uid=project.blocks[i].uid);
  if(index<0)throw Error('找不到待替换的图层。');
  const old=next.blocks[index];
  if(!replacementOptions(old.type).some(x=>x.id===nextType))throw Error('请选择同一类别中的其他布局。');
  const block=createBlock(nextType,old.style);block.uid=old.uid;block.hidden=old.hidden;if(old.label)block.label=old.label;
  const isList=(type,key)=>!!LIST_PROPS[type]?.includes(key);
  for(const key of Object.keys(block.props)){if(!Object.hasOwn(old.props,key))continue;if(key==='items')block.props.items=convertItems(old.props.items,old.type,nextType,block.props.items);else if(!isList(old.type,key)&&!isList(nextType,key))block.props[key]=old.props[key]}
  if(old.links)block.links={...old.links};if(old.extras)block.extras=old.extras;if(old.anchor)block.anchor=old.anchor;
  next.blocks[index]=block;return next;
}
