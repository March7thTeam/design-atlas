// What makes an exported page work for real visitors: links, form mail, section anchors and edits to fixed copy.
// Pure string helpers without imports or DOM access, shared by the engine, the inspector and the checks.
const escapeText=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const unescapeText=v=>String(v).replace(/&(amp|lt|gt|quot|#39);/g,(_,n)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"}[n]));
const EMAIL=/^[^\s@"'<>?&,|/:]+@[^\s@"'<>?&,|/:]+\.\p{L}{2,}$/u;
export function isEmail(v){return typeof v==='string'&&v.length<=200&&EMAIL.test(v.trim())}

// Accepts what people actually type (example.com, me@site.com, 138 0000 0000, #pricing) and returns a safe href or ''.
export function normalizeLink(raw){
 const v=typeof raw==='string'?raw.trim().slice(0,500):'';if(!v)return '';
 if(v[0]==='#')return /^#[\w-]{1,60}$/.test(v)?v:'';
 const mail=v.replace(/^mailto:/i,'');if(isEmail(mail))return 'mailto:'+mail;
 const phone=v.replace(/^tel:/i,'').replace(/[\s()-]/g,'');if(/^\+?\d{5,15}$/.test(phone))return 'tel:'+phone;
 if(/[\s"'<>\\`|]/.test(v))return '';
 const typed=/^https?:\/\//i.test(v);if(!typed&&!/^[\p{L}\p{N}-]+(\.[\p{L}\p{N}-]+)*\.\p{L}{2,}(:\d+)?([/?#].*)?$/u.test(v))return '';
 try{const u=new URL(typed?v:'https://'+v);return (u.protocol==='https:'||u.protocol==='http:')&&u.hostname&&!u.username?u.href:''}catch{return ''}
}
export function normalizeLinks(raw){const out={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;for(const k of ['button','secondary']){const v=normalizeLink(raw[k]);if(v)out[k]=v}if(isEmail(raw.form))out.form=raw.form.trim();return out}
export function isPlaceholder(v){return /(^|[@./\s])example\.(com|org|net)\b|000[ -]?0000[ -]?0000/i.test(String(v||''))}

// Fixed copy inside a block (captions, sample cards…) is stored as {original: replacement}.
export function normalizeTexts(raw){const out={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;for(const [k,v] of Object.entries(raw)){if(Object.keys(out).length>=60)break;if(!k.trim()||k.length>500||typeof v!=='string'||k==='__proto__')continue;out[k]=v.slice(0,1000)}return out}
export function applyTexts(html,texts){for(const [from,to] of Object.entries(texts||{})){const pattern=new RegExp('(>\\s*)'+escapeText(from).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(\\s*<)','g');html=html.replace(pattern,(_,a,b)=>a+escapeText(to)+b)}return html}

// Every visible block gets a readable anchor: #pricing, then #pricing-2 for the next one of its kind.
// A block that already carries its own anchor keeps it wherever it moves, and a hidden one keeps it reserved.
export function normalizeAnchor(v){return typeof v==='string'&&/^[a-z][\w-]{0,59}$/i.test(v)&&v!=='top'?v:''}
function anchorOwners(blocks){const owners=new Map();for(const b of blocks){const a=normalizeAnchor(b.anchor);if(a&&!owners.has(a))owners.set(a,b)}return owners}
function freeAnchor(type,taken){let n=1,name=type;while(taken.has(name))name=type+'-'+ ++n;return name}
export function anchorMap(blocks){const list=blocks||[],taken=anchorOwners(list),out=new Map();for(const b of list){if(b.hidden)continue;const a=taken.get(b.anchor)===b?b.anchor:freeAnchor(b.type,taken);taken.set(a,b);out.set(b.uid,a)}return out}
// Links someone picked by hand that lead to a section of this page.
export function pageLinks(b){const menu=b.type==='navbar'?String(b.props?.subtitle||'').split(','):b.type==='social-links'?String(b.props?.items||'').split('\n'):[];return [...Object.entries(b.links||{}).filter(([k])=>k!=='form').map(x=>x[1]),...(b.extras||[]).map(x=>x.link||'').filter(Boolean),...menu.map(x=>(x.split('|')[1]||'').trim())].filter(v=>v[0]==='#'&&v!=='#top')}
// Once a page has such a link, every block holds on to its current anchor. Moving, hiding or deleting blocks can then never point the link at a different one.
export function keepAnchors(blocks){if(!blocks.some(b=>pageLinks(b).length))return blocks;const shown=anchorMap(blocks),taken=anchorOwners(blocks);for(const [uid,a] of shown)taken.set(a,blocks.find(b=>b.uid===uid));for(const b of blocks){if(!b.hidden)b.anchor=shown.get(b.uid);else if(taken.get(b.anchor)!==b){b.anchor=freeAnchor(b.type,taken);taken.set(b.anchor,b)}}return blocks}

const FRAME=['navbar','footer','footer-giant','marquee'];
// Interfaces drawn for show: their buttons stay inert until someone sets a link.
const SHOW_ONLY=['notifications','dashboard','app-window','feature-demo','buttons','product','login'];
const ACTION=['contact','booking-calendar','pricing','product-grid','product','newsletter','contact-card','social-links','footer','footer-giant'];
const WORDS=[
 [/顶部|top/i,['#top']],
 [/价格|定价|套餐|方案|pric/i,['pricing','comparison']],
 [/联系|招呼|预约|contact|招聘/i,['contact','contact-card','booking-calendar','footer-giant','footer']],
 [/问答|问题|常见|帮助|faq|help/i,['faq']],
 [/作品|案例|项目|图集|展示|work|portfolio/i,['gallery','project-index','gallery-masonry','hover-reveal','case-story','image-marquee']],
 [/评价|口碑|故事/i,['testimonials','testimonial-wall','carousel','case-story','quote-image','split-manifesto']],
 [/订阅|简报|newsletter/i,['newsletter']],
 [/日志|更新/i,['release-log','blog-cards','article-list']],
 [/博客|文章|手记|blog/i,['blog-cards','article-list','release-log']],
 [/商品|商店|店铺|shop|store/i,['product-grid','product']],
 [/日程|议程|时间|schedule/i,['timeline-vertical','timeline','countdown']],
 [/方式|流程|步骤|如何|怎么|运作|how/i,['steps-numbered','timeline','feature-demo','progress','feature-zigzag']],
 [/功能|特性|产品|feature|product/i,['features','bento','feature-zigzag','feature-demo','spotlight-grid','product-grid','product','app-window']],
 [/关于|我们|团队|about|team/i,['team-grid','split-manifesto','intro-index','profile','resume','testimonials','footer-giant','footer']]
];
// Plain menu names for each kind of section, used to give new pages a menu that matches what is on them.
const MENU={features:'功能','feature-zigzag':'功能','spotlight-grid':'功能',bento:'亮点','feature-demo':'演示','chat-demo':'演示',pricing:'价格',comparison:'方案对比',testimonials:'评价','testimonial-wall':'评价',carousel:'评价',faq:'常见问题',gallery:'作品','gallery-masonry':'图集','project-index':'作品','hover-reveal':'作品','case-story':'案例','blog-cards':'文章','article-list':'文章','release-log':'更新日志',timeline:'历程','timeline-vertical':'历程','steps-numbered':'流程','team-grid':'团队',profile:'关于','split-manifesto':'理念','split-media':'故事',resume:'经历','product-grid':'商品','booking-calendar':'预约',newsletter:'订阅',contact:'联系','contact-card':'联系','now-board':'近况',kanban:'看板','music-player':'试听',countdown:'倒计时','counter-stats':'数据','stats-rings':'数据','kpi-sparkline':'数据',stats:'数据','tilt-cards':'服务','sticky-stack':'方法','accordion-panels':'流程','orbit-icons':'生态'};
const NAV_ACTION={contact:'联系我们','contact-card':'联系我','booking-calendar':'立即预约',pricing:'查看价格','product-grid':'去逛逛',product:'去看看',newsletter:'订阅更新'};
const menuTarget=blocks=>ACTION.find(t=>blocks.some(b=>b.type===t));
// The menu a page would get: up to four sections in page order, without the one the button already leads to.
export function menuLabels(blocks){const shown=(blocks||[]).filter(b=>!b.hidden),labels=[...new Set(shown.slice(1).map(b=>MENU[b.type]).filter(Boolean))];return labels.filter(x=>x!==MENU[menuTarget(shown)]||labels.length<4).slice(0,4)}
// Only fills navigation that still holds the block's own default copy.
export function fitNavigation(blocks,defaults){const nav=blocks.find(b=>b.type==='navbar'),target=menuTarget(blocks),labels=[...new Set(blocks.slice(1).map(b=>MENU[b.type]).filter(Boolean))];if(!labels.length)return blocks;
 if(nav){const d=defaults('navbar');if(nav.props.subtitle===d.subtitle)nav.props.subtitle=menuLabels(blocks).join(',');if(nav.props.button===d.button)nav.props.button=NAV_ACTION[target]||'联系我们'}
 for(const b of blocks)if(['footer','footer-giant'].includes(b.type)&&b.props.items===defaults(b.type).items){const half=labels.length>5?Math.ceil(labels.length/2):labels.length,group=(name,list)=>list.length?[name+'|'+list.join(',')]:[];b.props.items=[...group('浏览',labels.slice(0,half).slice(0,5)),...group('更多',labels.slice(half).slice(0,5)),'联系|联系我们,回到顶部'].slice(0,3).join('\n')}
 return blocks}
export function linkContext(blocks){
 const anchors=anchorMap(blocks),shown=(blocks||[]).filter(b=>!b.hidden),content=shown.filter((b,i)=>!FRAME.includes(b.type)&&i>0&&!/hero/.test(b.type)),first=types=>{for(const t of types){const b=shown.find(x=>x.type===t);if(b)return '#'+anchors.get(b.uid)}return ''};
 // Words on the button or menu entry say where it should lead; a block never links to itself.
 const self=b=>'#'+anchors.get(b.uid);
 const byLabel=(raw,own)=>{const label=raw.replace(/[↗↑→\s]+$/,'').trim(),exact=shown.find((b,i)=>i>0&&MENU[b.type]===label);if(exact&&self(exact)!==own)return self(exact);for(const [re,types] of WORDS)if(re.test(label)){if(types[0]==='#top')return '#top';const hit=first(types);if(hit&&hit!==own)return hit}return ''};
 return {anchors,
  // A menu entry without its own link goes where its label suggests, then to the section in the same position.
  nav(label,index,fallback=true){const hit=byLabel(label);if(hit)return hit;const b=fallback&&content[index];return b?'#'+anchors.get(b.uid):'#top'},
  button(b){if(SHOW_ONLY.includes(b.type))return '';return byLabel(String(b.props?.button||''),self(b))||first(ACTION.filter(t=>t!==b.type))},
  secondary(b){if(SHOW_ONLY.includes(b.type))return '';const hit=byLabel(String(b.props?.secondary||''),self(b));if(hit)return hit;const i=shown.indexOf(shown.find(x=>x.uid===b.uid)),next=shown.slice(i+1).find(x=>!FRAME.includes(x.type));return next?'#'+anchors.get(next.uid):first(ACTION.filter(t=>t!==b.type))}};
}
const hrefAttrs=href=>`href="${escapeText(href)}"${/^https?:/i.test(href)?' target="_blank" rel="noopener noreferrer"':''}`;
const FORM_NOTE='本地演示 · 不会发送邮件或保存邮箱';
export function applyLinks(html,b,ctx){
 if(!ctx)return html;const own=b.links||{};let i=0;
 html=html.replace(/<button(?: type="button")? class="([^"]*)" data-demo data-f="(button|secondary)">([\s\S]*?)<\/button>/g,(all,cls,field,inner)=>{const href=own[field]||ctx[field](b);return href?`<a class="${cls}" ${hrefAttrs(href)} data-f="${field}">${inner}</a>`:all});
 html=html.replace(/<a((?: class="[^"]*")?) href="#(?:contact|top)" data-nav-link(?: data-link="([^"]*)")?((?: data-cell="[^"]*")?)>([\s\S]*?)<\/a>/g,(_,cls,raw,cell,inner)=>{const typed=unescapeText(raw||''),label=unescapeText(inner.replace(/<[^>]*>/g,' ')),set=isPlaceholder(typed)?'':normalizeLink(typed),href=set||(b.type==='social-links'?'#top':ctx.nav(label,i,b.type==='navbar'));i++;return `<a${cls} ${hrefAttrs(href)} data-nav-link${cell}>${inner}</a>`});
 if(isEmail(own.form)&&['contact','newsletter'].includes(b.type))html=html.replace(' data-demo-form',` data-demo-form data-mail="${escapeText(own.form)}"`).replace(FORM_NOTE,'提交后会打开你的邮件 App，点发送即可');
 const anchor=ctx.anchors.get(b.uid);return anchor?html.replace(' data-block-id="',` data-anchor="${escapeText(anchor)}" data-block-id="`):html;
}
// Which link controls the inspector offers, read from the block's own markup so new blocks need no registration.
export function linkFields(rawHTML,type){const out=[];for(const k of ['button','secondary'])if(new RegExp(` data-demo data-f="${k}"`).test(rawHTML))out.push(k);if(['contact','newsletter'].includes(type))out.push('form');return out}

export const LINK_JS=String.raw`
(()=>{const preview=location.protocol==='about:',smooth=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';let timer;
const say=m=>{const el=document.querySelector('.demo-toast');if(!el)return;el.textContent=m;el.classList.add('visible');clearTimeout(timer);timer=setTimeout(()=>el.classList.remove('visible'),3200)};
const jump=(hash,behavior)=>{let id=hash.slice(1);try{id=decodeURIComponent(id)}catch{}if(id==='top'){scrollTo({top:0,behavior});return true}const dest=[...document.querySelectorAll('[data-anchor]')].find(x=>x.dataset.anchor===id);if(dest)dest.scrollIntoView({behavior,block:'start'});return !!dest};
document.addEventListener('click',e=>{const el=e.target.closest('a[href]');if(!el||el.matches('[data-pattern-jump]'))return;const href=el.getAttribute('href');
if(href[0]==='#'){e.preventDefault();const menu=el.closest('.nav-links.expanded');if(menu){menu.classList.remove('expanded');const t=menu.closest('nav').querySelector('.mobile-menu');if(t){t.setAttribute('aria-expanded','false');t.textContent='☰'}}if(jump(href,smooth())&&!preview)try{history.replaceState(null,'',href)}catch{}}
else if(preview){e.preventDefault();say('预览里不会跳转。网页发布后会打开：'+href.replace(/^(mailto|tel):/,''))}});
document.addEventListener('click',e=>{const el=e.target.closest('[data-demo]');if(el&&preview)say('「'+el.textContent.replace('↗','').trim()+'」还没设置点击后去哪。在编辑台选中这个模块，就能填链接。')});
document.addEventListener('submit',e=>{const form=e.target;if(!form.matches('[data-demo-form]'))return;e.preventDefault();const mail=form.dataset.mail;
if(!mail){say(form.querySelector('[type=password]')?'这是展示用的登录界面，不会验证或保存任何信息。':preview?'这个表单还没接通。在编辑台选中它，填上收件邮箱就能收到留言。':'这个表单还没有接通，请用页面上的其他方式联系。');return}
if(preview){say('预览里不会发送。发布后会打开访客的邮件 App，写给 '+mail);return}
const body=[...new FormData(form)].map(([k,v])=>k+'：'+v).join('\n');location.href='mailto:'+mail+'?subject='+encodeURIComponent('来自「'+document.title+'」的留言')+'&body='+encodeURIComponent(body)});
if(!preview&&location.hash.length>1)addEventListener('load',()=>jump(location.hash,'auto'));
})();`;
