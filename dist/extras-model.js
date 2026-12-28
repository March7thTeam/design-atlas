// Things people add to a section by hand: words, buttons, pictures and shapes placed anywhere on it.
// Looks live in the block's free styles under "x-<id>"; this module only knows what each one is and says.
import {normalizeLink} from './publish-model.js';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const EXTRA_LIMIT=30;
export const EXTRA_KINDS={text:'文字',title:'大标题',badge:'小标签',note:'便签',symbol:'符号',button:'按钮',image:'图片',shape:'形状'};
export const EXTRA_WORDS=['text','title','badge','note','symbol','button'];
export const SHAPES=[['square','方块'],['circle','圆形'],['pill','胶囊'],['arch','拱门'],['triangle','三角'],['diamond','菱形'],['hexagon','六边形'],['star','星形'],['burst','爆炸贴'],['blob','流体'],['ring','圆环'],['arrow','箭头'],['line','线条']];
// What the drawer offers. `w` is the starting width, used to centre the new element on the spot.
export const EXTRA_PRESETS=[
 {id:'title',kind:'title',name:'大标题',text:'写一句大标题',w:300},
 {id:'text',kind:'text',name:'一段文字',text:'双击这里，写点什么',w:200},
 {id:'badge',kind:'badge',name:'小标签',text:'新品',w:60},
 {id:'note',kind:'note',name:'便签',text:'记得带上好心情',w:190,look:{rotate:-3}},
 {id:'button',kind:'button',name:'按钮',text:'点我看看',w:110},
 {id:'image',kind:'image',name:'图片',w:220},
 {id:'symbol',kind:'symbol',name:'符号',text:'✳',w:72},
 ...SHAPES.map(([shape,name])=>({id:'shape-'+shape,kind:'shape',shape,name,w:shape==='pill'?200:shape==='arrow'?150:shape==='line'?220:120}))
];
export function normalizeExtras(raw){
 const out=[],seen=new Set();if(!Array.isArray(raw))return out;
 for(const x of raw){if(out.length>=EXTRA_LIMIT)break;if(!x||typeof x!=='object'||!/^[a-z0-9]{4,12}$/.test(x.id||'')||seen.has(x.id)||!Object.hasOwn(EXTRA_KINDS,x.kind))continue;seen.add(x.id);const e={id:x.id,kind:x.kind};
  if(EXTRA_WORDS.includes(x.kind))e.text=typeof x.text==='string'?x.text.slice(0,1000):'';
  if(x.kind==='shape')e.shape=SHAPES.some(s=>s[0]===x.shape)?x.shape:'square';
  if(x.kind==='image'){if(/^a-[\w-]{4,40}$/.test(x.asset||''))e.asset=x.asset;if(typeof x.alt==='string'&&x.alt.trim())e.alt=x.alt.trim().slice(0,200)}
  const link=normalizeLink(x.link);if(link)e.link=link;out.push(e)}
 return out;
}
export const extraId=()=>Math.random().toString(36).slice(2,8).padEnd(6,'0');
export const extraName=x=>x?.kind==='shape'?SHAPES.find(s=>s[0]===x.shape)?.[1]||'形状':EXTRA_KINDS[x?.kind]||'元素';
export function renderExtras(b,assets={}){return (b.extras||[]).map(x=>{
 const attrs=`data-x="${x.id}"${x.kind==='shape'?` data-shape="${x.shape}"`:''}${x.kind==='image'&&assets[x.asset]?' data-set':''}`,href=x.link?` href="${esc(x.link)}"${/^https?:/i.test(x.link)?' target="_blank" rel="noopener noreferrer"':''}`:'',words=esc(x.text||'');
 if(x.kind==='button')return href?`<a class="btn fx-x x-button" ${attrs}${href}>${words}</a>`:`<button type="button" class="btn fx-x x-button" ${attrs} data-demo>${words}</button>`;
 if(x.kind==='image'){const label=x.alt?` aria-label="${esc(x.alt)}"`:'';return href?`<a class="fx-x x-image" ${attrs}${href}${label||' aria-label="图片链接"'}></a>`:`<div class="fx-x x-image" ${attrs}${label?` role="img"${label}`:''}>${assets[x.asset]?'':'选一张图片'}</div>`}
 const tag=href?'a':'div';return `<${tag} class="fx-x x-${x.kind}" ${attrs}${href}>${words}</${tag}>`}).join('')}
const star=(n,inner,turn=-90)=>`polygon(${Array.from({length:n*2},(_,i)=>{const r=i%2?inner:50,a=(turn+i*180/n)*Math.PI/180;return `${(50+r*Math.cos(a)).toFixed(1)}% ${(50+r*Math.sin(a)).toFixed(1)}%`}).join(',')})`;
export const EXTRA_SHAPE_CSS=`.x-shape[data-shape=circle]{border-radius:50%}.x-shape[data-shape=pill]{width:200px;height:72px;border-radius:999px}.x-shape[data-shape=arch]{height:160px;border-radius:999px 999px 0 0}.x-shape[data-shape=triangle]{clip-path:polygon(50% 0,100% 100%,0 100%)}.x-shape[data-shape=diamond]{clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}.x-shape[data-shape=hexagon]{clip-path:polygon(25% 5%,75% 5%,100% 50%,75% 95%,25% 95%,0 50%)}.x-shape[data-shape=star]{clip-path:${star(5,21)}}.x-shape[data-shape=burst]{clip-path:${star(14,41)}}.x-shape[data-shape=blob]{border-radius:42% 58% 63% 37%/41% 44% 56% 59%}.x-shape[data-shape=ring]{border-radius:50%;-webkit-mask:radial-gradient(closest-side,transparent 74%,#000 75%);mask:radial-gradient(closest-side,transparent 74%,#000 75%)}.x-shape[data-shape=arrow]{width:150px;height:60px;clip-path:polygon(0 38%,66% 38%,66% 5%,100% 50%,66% 95%,66% 62%,0 62%)}.x-shape[data-shape=line]{width:220px;height:4px;border-radius:4px}`;
