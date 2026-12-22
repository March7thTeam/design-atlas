import {BLOCKS,TEMPLATES,createProject,validateProject,blockLabel} from './engine.js';
import {anchorMap,isPlaceholder} from './publish-model.js';
import {RECIPES} from './case-model.js';

// DOM-free helpers behind navigation, shortcut labels, draft recovery and the pre-publish check.
const VIEWS=['home','cases','library','builder','themes','fx','favorites','projects'];
const SECTIONS=['blocks','templates','sources','references','opensource','skills'];
export function routeOf(view){return view.name==='library'?`library/${view.section||'templates'}`:view.name}
export function parseRoute(hash){const [name,section]=String(hash||'').replace(/^#\/?/,'').split('/');if(!name)return {name:'home'};if(!VIEWS.includes(name))return null;return name==='library'?{name,section:SECTIONS.includes(section)?section:'templates'}:{name}}

// Copy is written once with "Ctrl / ⌘"; each visitor sees only the keys on their own keyboard.
export function keyText(text,mac){const s=String(text);return mac?s.replace(/Ctrl ?\/ ?⌘/g,'Ctrl').replace(/Ctrl ?\+ ?Shift ?\+ ?/g,'⇧⌘').replace(/Ctrl(?: ?\+ ?| (?=[A-Z↵E]))/g,'⌘').replace(/Alt ?\+ ?/g,'⌥'):s.replace(/Ctrl ?\/ ?⌘/g,'Ctrl')}

// ---------- draft recovery ----------
export const RECENT_LIMITS=Object.freeze({count:6,chars:2000000});
export function signature(project){let p;try{p=validateProject(JSON.parse(JSON.stringify(project)))}catch{return ''}
 const text=JSON.stringify([p.name,p.theme,p.effects,p.customCSS,Object.keys(p.assets),p.blocks.map(b=>[b.type,b.props,b.hidden,b.style,b.label||'',b.links||{},b.texts||{}])]);
 let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return (4294967296*(2097151&b)+(a>>>0)).toString(36)}
export function readRecent(text){let raw;try{raw=JSON.parse(text||'[]')}catch{return []}if(!Array.isArray(raw))return [];const out=[];for(const x of raw){if(out.length>=RECENT_LIMITS.count)break;try{if(typeof x.id!=='string'||!Number.isFinite(x.at))continue;out.push({id:x.id.slice(0,60),at:x.at,sig:String(x.sig||'').slice(0,40),project:validateProject(x.project)})}catch{}}return out}
// Newest first, one entry per distinct draft, trimmed until it fits the storage budget.
export function pushRecent(list,project,at=Date.now()){const sig=signature(project);let next=[{id:`draft-${at.toString(36)}-${sig.slice(0,6)}`,at,sig,project:JSON.parse(JSON.stringify(project))},...list.filter(x=>x.sig!==sig)].slice(0,RECENT_LIMITS.count);while(next.length&&JSON.stringify(next).length>RECENT_LIMITS.chars)next=next.slice(0,-1);return next}

// ---------- pre-publish check ----------
let samples=null;
function sampleTexts(){if(samples)return samples;samples=new Set(['告诉我们你正在构思什么。此处为本地演示，不上传任何数据。','有意思的灵感与新鲜事。演示表单，不会发送邮件。','发送演示消息']);const add=p=>{for(const [k,v] of Object.entries(p))if(!['button','secondary'].includes(k)&&String(v).trim())samples.add(String(v).trim())};for(const b of BLOCKS)add(b.props);for(const t of TEMPLATES)for(const b of createProject(t.id).blocks)add(b.props);for(const r of RECIPES)for(const b of r.blocks)add(b.props);return samples}
const SHOWCASE_ONLY={login:'登录面板只是展示，不能真的登录。','product-grid':'购物袋只是展示，不能真的下单。','booking-calendar':'预约日历只是展示，不会真的提交预约。','chat-demo':'对话框只是展示，不会真的回复访客。'};
// Menus are generated from the sections on the page, so they never count as leftovers.
const GENERATED={navbar:'subtitle',footer:'items','footer-giant':'items'};
// Returns issues in page order; each names one block, so the interface can jump straight to it.
export function publishCheck(project){const known=sampleTexts(),anchors=anchorMap(project.blocks),targets=new Set([...anchors.values()].map(x=>'#'+x)),issues=[];
 for(const b of project.blocks){if(b.hidden)continue;const name=blockLabel(b),add=(kind,text)=>issues.push({uid:b.uid,name,kind,text});
  const props=Object.entries(b.props).filter(([k,v])=>!['button','secondary'].includes(k)&&k!==GENERATED[b.type]&&String(v).trim()),same=props.filter(([,v])=>known.has(String(v).trim())).length+(/^原创演示/.test(b.props.secondary||'')?1:0);
  if(same)add('sample',same>=props.length?'还是示例文字':`还有 ${same} 处示例文字`);
  if(Object.values(b.props).some(isPlaceholder))add('contact','联系方式还是示例的');
  if(['contact','newsletter'].includes(b.type)&&!b.links?.form)add('form','表单还没填收件邮箱，访客的留言会丢失');
  const broken=[...Object.entries(b.links||{}).filter(([k])=>k!=='form').map(x=>x[1]),...(b.type==='navbar'?String(b.props.subtitle).split(',').map(x=>(x.split('|')[1]||'').trim()):[])].some(v=>v[0]==='#'&&v!=='#top'&&!targets.has(v));
  if(broken)add('link','有链接指向的模块已经不在页面里了');
  if(SHOWCASE_ONLY[b.type])add('demo',SHOWCASE_ONLY[b.type])}
 return issues}
