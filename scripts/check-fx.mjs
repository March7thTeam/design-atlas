import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Script} from 'node:vm';
import {FONTS} from '../dist/font-model.js';
import {BLOCKS,THEMES,TEMPLATES,STYLES,DEMO_JS,sameTheme,createBlock,createProject,validateProject,generateDocument,generateParts,normalizeTheme,editorProps,mediaSlots} from '../dist/engine.js';
import {MEDIA_BLOCKS} from '../dist/media-blocks.js';
import {FX_BLOCKS} from '../dist/fx-blocks.js';
import {FX_OPTIONS,STYLE_DEFAULTS,ASSET_LIMITS,normalizeBlockStyle,normalizeEffects,normalizeAssets,normalizeElementStyle,normalizeFree,normalizeFreeM,sectionFx,EDITOR_JS,EDITOR_CSS} from '../dist/fx-runtime.js';
import {RECIPES,validateRecipe,recipePlan} from '../dist/case-model.js';
import {replaceProjectBlock,replacementOptions} from '../dist/studio-model.js';
import {createBuilderUI,renderFxLab} from '../dist/builder-ui.js';
let assertions=0;const check=(v,m)=>{assert.ok(v,m);assertions++};
const registry={blocks:BLOCKS,themes:THEMES};
const scripts=html=>[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);

// Every new module renders, escapes, keeps duplicate instances unique and ships parseable JS.
for(const b of FX_BLOCKS){const p=createProject();p.blocks=[createBlock(b.id),createBlock(b.id)];const html=generateDocument(validateProject(p)),ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);check(ids.length===new Set(ids).size,'unique IDs '+b.id);check(!html.includes('undefined'),'complete output '+b.id);scripts(html).forEach(code=>new Script(code));
 const x=createProject();x.blocks=[createBlock(b.id)];for(const k of Object.keys(x.blocks[0].props))x.blocks[0].props[k]='<img src=x onerror=alert(1)>|<b>|"q"';check(!/<img src=x/.test(generateDocument(x)),'escaped fields '+b.id);}
check(BLOCKS.length>=81&&TEMPLATES.length>=24&&THEMES.length>=16,'expanded registry');
for(const t of TEMPLATES){const p=createProject(t.id),html=generateDocument(p);check(!html.includes('undefined'),'template renders '+t.id);check(validateProject(JSON.parse(JSON.stringify(p))).blocks.every((b,i)=>JSON.stringify(b.style)===JSON.stringify(p.blocks[i].style)),'template styles round-trip '+t.id)}

// Block styles accept only known values; anything else falls back to defaults.
const hostile={tone:'evil',bg:'red;}body{display:none',bg2:'#12345g',accent:'#ABCDEF',pattern:'stars',patternOpacity:900,padTop:-50,padBottom:'64',width:'huge',radius:99,zoom:5,enter:'url(x)',duration:'9999',delay:-3,stagger:'yes',hover:'tilt',text:'split',css:'a{color:red}</style><script>alert(1)</script>'.repeat(400)};
const s=normalizeBlockStyle(hostile);
check(!('tone' in s)&&!('bg' in s)&&!('bg2' in s)&&s.accent==='#abcdef','colors and tones validated');
check(s.patternOpacity===100&&!('padTop' in s)&&s.padBottom===64&&s.radius===64&&s.zoom===50&&s.duration===2400&&!('delay' in s),'numbers clamped');
check(!('enter' in s)&&!('stagger' in s)&&s.hover==='tilt'&&s.text==='split'&&s.css.length===8000,'enums and text limits');
check(JSON.stringify(normalizeBlockStyle(null))==='{}'&&JSON.stringify(normalizeBlockStyle([]))==='{}','non-objects normalize to empty');
check(Object.keys(STYLE_DEFAULTS).every(k=>k in STYLE_DEFAULTS),'defaults complete');
const t=normalizeTheme(THEMES[0]);for(const tone of FX_OPTIONS.tone.map(x=>x[0])){const fx=sectionFx({tone,bg:'#101010',pattern:'aurora',divider:'wave',enter:'fade-up',stagger:true},t,{});check(!/"[^"]*"[^ >]/.test(fx.style.slice(8,-1))&&fx.attrs.includes('data-enter="fade-up"'),'section attributes are well formed '+tone)}
check(sectionFx({},t,{reveal:'zoom-in'}).attrs.includes('data-enter="zoom-in"'),'page default reveal applies');
check(sectionFx({enter:'blur'},t,{reveal:'zoom-in'}).attrs.includes('data-enter="blur"'),'block entrance overrides page default');

// Projects keep styles, labels and effects through validation; custom CSS cannot close the style element.
const p=createProject('ai-launch');p.blocks[1].style={...p.blocks[1].style,css:'& h1{color:red}</style><script>alert(1)</script>'};p.blocks[1].label='  我的首屏 '+'x'.repeat(80);p.effects.cursor='laser';
const q=validateProject(JSON.parse(JSON.stringify(p)));
check(q.blocks[1].label.length===60&&q.blocks[1].label.startsWith('我的首屏'),'labels trimmed and capped');
check(q.effects.cursor==='none'&&q.effects.progress===true,'effects normalized');
const doc=generateDocument(q);check(!/<\/style><script>alert/i.test(doc),'block CSS cannot break out of style');check(doc.includes(`#s-${q.blocks[1].uid}{`),'block CSS is scoped');
check(doc.includes('class="fx-progress"')&&doc.includes('class="fx-cursor"')===false,'effect markup follows settings');
const old={version:1,name:'v1',theme:{id:'atelier',accent:'#123456',font:'serif',radius:10,space:60,style:'flat'},blocks:[{type:'faq',props:{title:'旧'},hidden:false}],customCSS:''};const v1=validateProject(old);check(v1.blocks[0].props.title==='旧'&&JSON.stringify(v1.blocks[0].style)==='{}'&&v1.effects.progress===false&&v1.theme.headingFont==='same','v1 projects open with defaults');
for(const f of FONTS){const x=createProject();x.theme={...x.theme,font:f[0],headingFont:f[0]};check(normalizeTheme(x.theme).font===f[0],'font '+f[0])}
for(const st of STYLES){check(generateParts({...createProject(),theme:{...THEMES[0],style:st[0]}}).css.includes('--shadow:'),'surface style '+st[0])}
check(normalizeTheme({id:'atelier',font:'comic',style:'neon',headingScale:999,weight:1}).font==='sans'&&normalizeTheme({id:'atelier',headingScale:999}).headingScale===240,'theme options validated');

// The canvas editor is only present in the builder preview, and its config cannot inject markup.
check(!doc.includes('atlas-insert')&&!doc.includes('atlas-ghost'),'exports contain no editor bridge');
const e=createProject();e.blocks[0].label='</script><script>alert(1)</script>';e.blocks[0].props.title='</script><img src=x>';
const ed=generateDocument(e,{editor:{mode:'edit',selected:e.blocks[0].uid,token:'t',scroll:120}});
check(scripts(ed).length===1&&!ed.includes('</script><script>alert'),'editor config is script-safe');scripts(ed).forEach(code=>new Script(code));
const props=editorProps(createBlock('stats'));check(props.button.t==='list'&&props.button.s==='c'&&props.title.t==='text'&&props.title.m===true,'editable field map');

// Recipes, layout replacement and the studio modules keep v3 data.
const recipe=validateRecipe({id:'user-x',name:'带样式',theme:{...THEMES[9],font:'rounded',style:'glass',accent2:'#123456',headingFont:'kai',weight:500},blocks:[{type:'hero-gradient',props:{},style:{enter:'blur',pattern:'stars'}},{type:'faq',props:{}}]},registry,'recipe',true);
check(recipe.blocks[0].style.enter==='blur'&&!('style' in recipe.blocks[1]),'recipe block styles kept compactly');check(recipe.theme.font==='rounded'&&recipe.theme.style==='glass'&&recipe.theme.headingFont==='kai'&&recipe.theme.weight===500,'recipe accepts v3 theme options');
check(recipePlan(createProject(),recipe,'append',registry).newBlocks[0].style.pattern==='stars','plans carry block styles');
const r=createProject();r.blocks=[createBlock('hero-editorial',{enter:'zoom-in',tone:'dark'}),createBlock('footer')];r.blocks[0].label='首屏';const alt=replacementOptions('hero-editorial')[0];const rr=replaceProjectBlock(r,r.blocks[0].uid,alt.id);check(rr.blocks[0].style.enter==='zoom-in'&&rr.blocks[0].label==='首屏','layout replacement keeps style and label');
check(typeof createBuilderUI==='function'&&typeof renderFxLab==='function','studio modules load without a DOM');

// v3.1: image assets, element styles, image slots and the new modules.
const PNG='data:image/png;base64,'+'iVBORw0KGgo'.padEnd(400,'A')+'==';
const assets=normalizeAssets({'a-ok001':{d:PNG,n:'图'.repeat(90),w:99999,h:20},'a-svg01':{d:'data:image/svg+xml;base64,PHN2Zz4=',n:'x'},'a-js0001':{d:'javascript:alert(1)'},'bad id':{d:PNG},'a-big001':{d:'data:image/png;base64,'+'A'.repeat(ASSET_LIMITS.bytes)},'a-url001':{d:'https://example.com/x.png'},'a-inj001':{d:'data:image/png;base64,AAAA")}body{display:none}/*'}});
check(Object.keys(assets).join()==='a-ok001'&&assets['a-ok001'].n.length===60&&assets['a-ok001'].w===8000,'only bounded raster data URLs are kept');
check(Object.keys(normalizeAssets(Object.fromEntries(Array.from({length:40},(_,i)=>[`a-n${String(i).padStart(4,'0')}`,{d:PNG}])))).length===ASSET_LIMITS.count,'asset count capped');
const es=normalizeElementStyle({color:'red',size:999,weight:550,align:'justify',tracking:-50,italic:'yes',upper:true,hidden:true});
check(!('color' in es)&&es.size===240&&!('weight' in es)&&!('align' in es)&&es.tracking===-10&&!('italic' in es)&&es.upper&&es.hidden,'element styles validated');
const st=normalizeBlockStyle({els:{title:{color:'#ABCDEF'},hack:{color:'#000000'}},media:{photo:'a-ok001','Bad Slot':'a-ok001',x:'not-an-id'},image:'a-ok001',scroll:'parallax',gradType:'conic',gradAngle:999,bg3:'#123456'});
check(st.els.title.color==='#abcdef'&&!st.els.hack&&Object.keys(st.media).join()==='photo'&&st.gradAngle===360&&st.scroll==='parallax','block media, element and gradient keys validated');
const mp=createProject('photographer');mp.assets={'a-ok001':{d:PNG,n:'a',w:10,h:10}};mp.blocks[1].style={...mp.blocks[1].style,media:{bg:'a-ok001'},els:{title:{color:'#ff0000',size:120,hidden:false},eyebrow:{hidden:true}},image:'a-missing1'};
const mv=validateProject(JSON.parse(JSON.stringify(mp))),md=generateDocument(mv);
check(Object.keys(mv.assets).length===1,'projects keep validated assets');
check(md.includes(`[data-media="bg"]{background:url("${PNG}")`)&&md.includes('[data-f="title"]{color:#ff0000')&&md.includes('zoom:1.2')&&md.includes('[data-f="eyebrow"]{display:none!important}'),'image slots and element styles become scoped CSS');
check(!md.includes('class="fx-img"'),'missing background asset renders nothing');
const unref=createProject();unref.assets={'a-ok001':{d:PNG,n:'a',w:1,h:1}};check(!generateDocument(unref).includes('iVBORw0KGgo'),'unreferenced assets are not exported');
check(mediaSlots(createBlock('gallery-masonry')).length===6&&mediaSlots(createBlock('hero-split'))[0]==='visual'&&mediaSlots(createBlock('faq')).length===0,'image slots discovered from markup');
for(const b of MEDIA_BLOCKS){const p=createProject();p.blocks=[createBlock(b.id),createBlock(b.id)];const html=generateDocument(validateProject(p)),ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);check(ids.length===new Set(ids).size&&!html.includes('undefined'),'media module complete '+b.id);scripts(html).forEach(code=>new Script(code));
 const x=createProject();x.blocks=[createBlock(b.id)];for(const k of Object.keys(x.blocks[0].props))x.blocks[0].props[k]='<img src=x onerror=alert(1)>|<b>|"q"';check(!/<img src=x/.test(generateDocument(x)),'media module escapes '+b.id)}
for(const id of ['photographer','boutique','motion-studio','analytics','link-in-bio','travel-journal'])check(TEMPLATES.some(t=>t.id===id)&&!generateDocument(createProject(id)).includes('undefined'),'template '+id);
check(generateDocument(e,{editor:{mode:'edit',field:'title',token:'t'}}).includes('"field":"title"'),'editor receives the selected element');
// v6: the workbench has one stylesheet, no colour of its own, and shows works only as real renders.
const shellCSS=await readFile(new URL('../dist/atlas.css',import.meta.url),'utf8'),indexHTML=await readFile(new URL('../dist/index.html',import.meta.url),'utf8'),[shellRules,demoRules]=shellCSS.split('/* ---------- effect demos');
check((indexHTML.match(/<link rel="stylesheet"/g)||[]).length===1&&indexHTML.includes('href="atlas.css"')&&!!demoRules,'the shell ships one stylesheet');
check(!/gradient\(|backdrop-filter|text-shadow/.test(shellRules),'no gradients or glass in the shell');
check(!/(?:^|\n)body\[data-place=home\]\{[^}]*--(?:tx|sel|ln)/.test(shellRules),'the home wall does not leak its ink into dialogs');
const sizes=[...shellCSS.matchAll(/font-size:([^;}]+)/g)].map(m=>m[1]);check(sizes.every(x=>['12px','13px','15px','20px','28px','40px'].includes(x)||x.startsWith('clamp(40px,')),'type stays on the scale: '+[...new Set(sizes)].join());
const lightVars=shellRules.slice(shellRules.indexOf(':root{'),shellRules.indexOf('}',shellRules.indexOf(':root{'))),darkVars=shellRules.slice(shellRules.indexOf(':root[data-ui=dark]{'),shellRules.indexOf('}',shellRules.indexOf(':root[data-ui=dark]{')));
for(const v of ['--wall','--panel','--raise','--tx','--tx2','--ln','--sel','--on-sel','--danger','--lift'])check(lightVars.includes(v+':')&&darkVars.includes(v+':'),'token defined for light and dark: '+v);
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(x=>x<=.03928?x/12.92:((x+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]},ratio=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05)},hexOf=(vars,k)=>{const h=vars.match(new RegExp('(?:^|[{;])'+k+':(#[0-9a-f]{3,6})'))[1];return h.length===4?'#'+[...h.slice(1)].map(c=>c+c).join(''):h};
for(const [mode,vars] of [['light',lightVars],['dark',darkVars]])for(const [a,b] of [['--tx','--wall'],['--tx2','--wall'],['--tx2','--panel'],['--tx','--raise'],['--sel','--panel'],['--on-sel','--sel'],['--danger','--raise']])check(ratio(hexOf(vars,a),hexOf(vars,b))>=4.5,`${mode} ${a} on ${b} is readable`);
const shell=await import('../dist/shell-ui.js');
for(const t of THEMES){const r=shell.roomOf(t);check(ratio(r.accent.toLowerCase(),r.ink)>=4.5,'text on the accent is readable: '+t.id);check(ratio(r.soft,'#15171a')>=7&&ratio(r.deep,'#f1f2f3')>=7,'room text is readable: '+t.id);
 const spread=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));return Math.max(...v)-Math.min(...v)};check(spread(r.soft)<=48&&spread(r.deep)<=48,'the room never glares: '+t.id+' '+r.soft+' '+r.deep)}
for(const t of TEMPLATES){const d=shell.stillDocument(createProject(t.id));check(!/<script/i.test(d)&&d.includes('Content-Security-Policy')&&!d.includes('undefined'),'still preview runs no script: '+t.id)}
check(shell.stillDocument({...createProject(),customCSS:'</style><script>alert(1)</script>'}).split('</style>').length===2,'custom CSS cannot close the preview style');

// v4: free editing of any element by child path.
const fr=normalizeFree({x:12.6,y:-9999,rotate:400,scale:1,w:-5,opacity:150,z:3,color:'red',bg:'#ABCDEF',size:999,weight:450,align:'justify',lh:20,tracking:99,radius:-3,pad:12,border:3,borderColor:'#000000',shadow:'neon',blur:5,hidden:true,evil:'x'});
check(fr.x===13&&fr.y===-2400&&fr.rotate===180&&fr.scale===10&&!('w' in fr)&&!('opacity' in fr)&&fr.z===3&&!('color' in fr)&&fr.bg==='#abcdef'&&fr.size===400&&!('weight' in fr)&&!('align' in fr)&&fr.lh===80&&fr.tracking===60&&!('radius' in fr)&&fr.pad===12&&!('shadow' in fr)&&fr.hidden&&!('evil' in fr),'free element styles clamped and filtered');
const fs1=normalizeBlockStyle({free:{'2/1':{x:10},'0/1':{x:1},'1/a':{x:1},'1/2}body{display:none':{x:1},'3':{},'1/1/1/1/1/1/1/1/1/1/1/1/1':{x:1}}});
check(Object.keys(fs1.free).join()==='2/1','free paths validated (no zero, letters, injection, empty or too deep)');
const fp=createProject();fp.blocks=[createBlock('hero-editorial',{free:{'2/1':{x:24,y:-8,rotate:-6,scale:120,bg:'#112233',shadow:'soft',hidden:false},'2/2':{hidden:true}}})];
const fd=generateDocument(validateProject(JSON.parse(JSON.stringify(fp))));
check(fd.includes(`>:nth-child(2 of :not(.fx-bg,.fx-img,.fx-divider))>:nth-child(1){translate:24px -8px;rotate:-6deg;scale:1.2;background:#112233;box-shadow:`)&&fd.includes('>:nth-child(2)'+'{display:none!important}'),'free styles become scoped CSS with decor-safe selectors');
check(generateDocument(fp,{editor:{mode:'edit',free:'2/1',token:'t'}}).includes('"free":"2/1"')&&generateDocument(fp,{editor:{mode:'edit',free:'2/1"};alert(1);//',token:'t'}}).includes('"free":""'),'editor keeps a valid selected path only');

// v4.1: phone overrides keep explicit defaults, and only the groups they touch move into media queries.
const fm=normalizeFreeM({x:0,y:-9999,color:'',bg:'#ABCDEF',hidden:false,evil:1});
check(fm.x===0&&fm.y===-2400&&!('color' in fm)&&fm.bg==='#abcdef'&&fm.hidden===false&&!('evil' in fm)&&!('rotate' in fm),'phone overrides keep set keys (even defaults), clamp and drop empty colours');
const fs2=normalizeBlockStyle({freeM:{'2/1':{x:0},'0/1':{x:1},'1/x':{y:2},'3':{}}});
check(Object.keys(fs2.freeM).join()==='2/1'&&fs2.freeM['2/1'].x===0&&!('free' in fs2),'phone override paths validated like desktop paths');
const mpj=createProject();mpj.blocks=[createBlock('hero-editorial',{free:{'2/1':{x:200,y:10,rotate:5,hidden:true}},freeM:{'2/1':{x:0,hidden:false},'2/2':{size:18}}})];
const mdoc=generateDocument(validateProject(JSON.parse(JSON.stringify(mpj)))),mSel='>:nth-child(2 of :not(.fx-bg,.fx-img,.fx-divider))>:nth-child(1)';
const mq=(q,sel,body)=>mdoc.split('@media('+q+'){#s-').slice(1).some(x=>x.slice(x.indexOf('>')).startsWith(sel+'{'+body+'}}'));
check(mdoc.includes(mSel+'{rotate:5deg}')&&mq('min-width:761px',mSel,'translate:200px 10px;display:none!important')&&mq('max-width:760px',mSel,'translate:0px 10px'),'untouched groups stay global; overridden groups split into desktop and phone queries');
check(mq('max-width:760px','>:nth-child(2 of :not(.fx-bg,.fx-img,.fx-divider))>:nth-child(2)','font-size:18px'),'phone-only element styles need no desktop rule');
check(EDITOR_JS.includes('snapTargets')&&EDITOR_JS.includes('ev.altKey')&&EDITOR_CSS.includes('.atlas-guide')&&EDITOR_CSS.includes('touch-action:none'),'editor ships smart guides, Alt to bypass and touch-safe handles');

const offline=await readFile(new URL('../dist/offline.html',import.meta.url),'utf8');
check(offline.includes('MEDIA_BLOCK_JS')&&offline.includes('--wall:')&&offline.includes('data-ui'),'offline bundle contains 3.1 modules, tokens and theme bootstrap');
check(offline.includes('createBuilderUI')&&offline.includes('FX_BLOCK_JS')&&offline.includes('.studio-bar'),'offline bundle contains v3 studio, effects and styles');
// Home: every purpose points at real templates, and naming a sheet gives a valid, personalised v1 project.
const home=await import('../dist/home-ui.js');
check(home.GOALS.length===8&&home.GOALS.every(g=>g.tpls.length>=2&&g.tpls.every(id=>TEMPLATES.some(t=>t.id===id))),'home purposes map to existing templates');
const np=home.buildProject({tpl:'photographer',theme:'mint',name:'窗边的镜头<script>'});
check(np.name==='窗边的镜头<script>'&&np.theme.id==='mint'&&np.blocks.find(b=>b.type==='navbar').props.title===np.name&&validateProject(JSON.parse(JSON.stringify(np))).blocks.length===np.blocks.length&&!generateDocument(np).includes('<script>'+'</'),'named project is personalised, themed, valid and escaped');
check(home.buildProject({tpl:'saas',theme:'',name:'  '}).name===createProject('saas').name,'a blank name keeps template defaults');
check(offline.includes('createHomeUI')&&offline.includes('__atlasModules["shell-ui.js"]')&&offline.includes('atlas-plate')&&offline.includes('data-room-sheet')&&!/<link[^>]+stylesheet/.test(offline),'offline bundle contains the v6 home, plates and styles');

{
// v5.1: exported pages work for visitors — links resolve, forms can reach a mailbox, every sentence is editable.
const pub=await import('../dist/publish-model.js'),ses=await import('../dist/session-model.js');
for(const [raw,href] of [['mysite.cn','https://mysite.cn/'],['https://a.com/x?y=1','https://a.com/x?y=1'],[' me@a.com ','mailto:me@a.com'],['138 0000 1234','tel:13800001234'],['#pricing','#pricing'],['javascript:alert(1)',''],['data:text/html,x',''],['//evil.com',''],['https://u:p@x.com',''],['a"b.com',''],['foo',''],[null,'']])check(pub.normalizeLink(raw)===href,'link typed as '+raw);
const lp=createProject('studio'),lb=t=>lp.blocks.find(b=>b.type===t);lb('hero-editorial').links={button:'mysite.cn',secondary:'javascript:alert(1)',evil:'x'};lb('contact').links={form:'me@mysite.cn'};lb('footer').links={form:'"><img src=x>'};
const lv=validateProject(JSON.parse(JSON.stringify(lp))),lh=generateDocument(lv);
check(JSON.stringify(lv.blocks.find(b=>b.type==='hero-editorial').links)==='{"button":"https://mysite.cn/"}'&&!lv.blocks.find(b=>b.type==='footer').links,'saved links are validated and unknown keys dropped');
check(/<a class="btn" href="https:\/\/mysite\.cn\/" target="_blank" rel="noopener noreferrer" data-f="button">/.test(lh)&&lh.includes('data-mail="me@mysite.cn"')&&!lh.includes('<img src=x'),'custom link and form mailbox reach the exported page');
check(!('links' in validateProject(createProject()).blocks[0])&&!('texts' in validateProject(createProject()).blocks[0]),'untouched blocks stay free of new fields');
const recipePages=RECIPES.map(r=>{const plan=recipePlan(createProject(),r,'replace',registry);return {...createProject(),blocks:pub.fitNavigation(plan.newBlocks.map(b=>{const n=createBlock(b.type,b.style);n.props={...n.props,...b.props};return n}),id=>BLOCKS.find(b=>b.id===id).props)}});
for(const p of [...TEMPLATES.map(t=>createProject(t.id)),...recipePages]){const html=generateParts(p).html,anchors=new Set([...html.matchAll(/data-anchor="([^"]+)"/g)].map(m=>m[1])),used=[...html.matchAll(/<a[^>]* href="#([^"]+)"[^>]*(?:data-f|data-nav-link)/g)].map(m=>m[1]).filter(x=>x!=='top');check(used.every(x=>anchors.has(x)),'every link lands on a section: '+p.name);
 const nav=p.blocks.find(b=>b.type==='navbar');if(nav){const menu=[...html.slice(html.indexOf('nav-links'),html.indexOf('</nav>')).matchAll(/href="([^"]+)" data-nav-link/g)].map(m=>m[1]);check(menu.length>0&&menu.every(x=>x!=='#top')&&new Set(menu).size===menu.length,'menu entries lead to different sections: '+p.name)}}
const dup=createProject('saas');dup.blocks.push(createBlock('pricing'));dup.blocks[0].hidden=true;check([...pub.anchorMap(dup.blocks).values()].join().endsWith('footer,pricing-2')&&!pub.anchorMap(dup.blocks).has(dup.blocks[0].uid),'anchors are readable, unique and skip hidden blocks');
// A link picked by hand stays with its block through moving, hiding, deleting, swapping layouts and saving.
const twin=()=>{const p=createProject();p.blocks=['navbar','hero-split','pricing','pricing'].map(t=>createBlock(t));p.blocks[2].props.title='甲方案';p.blocks[3].props.title='乙方案';p.blocks[0].props.subtitle='价格|#pricing';p.blocks[1].links={button:'#pricing-2'};pub.keepAnchors(p.blocks);return p};
const leads=(p,label)=>{const html=generateParts(p).html,part=html.split('<section ').find(s=>s.includes(label==='button'?'block-hero-split"':'block-navbar"')),href=(label==='button'?/href="#([^"]+)"[^>]*data-f="button"/:/href="#([^"]+)"[^>]*data-nav-link[^>]*>价格/).exec(part)?.[1],to=html.split('<section ').find(s=>s.includes(`data-anchor="${href}"`));return to?/甲方案|乙方案/.exec(to)?.[0]||'别的模块':'无'};
const both=p=>leads(p,'button')+leads(p,'menu'),again=p=>validateProject(JSON.parse(JSON.stringify(p)));
const t1=twin();check(both(t1)==='乙方案甲方案','picked links start at the chosen blocks');
t1.blocks=[t1.blocks[0],t1.blocks[1],t1.blocks[3],t1.blocks[2]];pub.keepAnchors(t1.blocks);check(both(t1)==='乙方案甲方案'&&both(again(t1))==='乙方案甲方案','links follow their block when it moves and after saving');
const t2=twin();t2.blocks[2].hidden=true;pub.keepAnchors(t2.blocks);check(both(t2)==='乙方案无'&&ses.publishCheck(t2).some(x=>x.kind==='link'&&x.uid===t2.blocks[0].uid),'hiding a target leaves the other link alone and is reported');
const t2b=again(t2);t2b.blocks[2].hidden=false;check(both(t2b)==='乙方案甲方案','showing the block again restores its link');
const t3=twin();t3.blocks.splice(2,1);pub.keepAnchors(t3.blocks);check(both(t3)==='乙方案无','deleting a target never hands its link to a neighbour');
const t4=twin(),t4b=replaceProjectBlock(t4,t4.blocks[3].uid,'comparison');check(t4b.blocks[3].type==='comparison'&&t4b.blocks[3].anchor==='pricing-2','a swapped layout keeps its anchor');
const t5=twin();t5.blocks.splice(2,0,createBlock('pricing'));pub.keepAnchors(t5.blocks);check(both(t5)==='乙方案甲方案'&&new Set(t5.blocks.map(b=>b.anchor)).size===t5.blocks.length,'a new block takes a free anchor');
check(again({...t5,blocks:t5.blocks.map((b,i)=>({...b,anchor:i===2?'"><img>':i===3?'top':b.anchor}))}).blocks.every(b=>/^[\w-]+$/.test(b.anchor)&&b.anchor!=='top')&&again(createProject('saas')).blocks.every(b=>!('anchor' in b)),'anchors are validated, and stored only on pages that need them');
// Picking the same palette again brings back its own colours.
check(sameTheme({...THEMES[3]},THEMES[3])&&!sameTheme({...THEMES[3],accent:'#123456'},THEMES[3])&&!sameTheme({...THEMES[3],space:THEMES[3].space+8},THEMES[3])&&THEMES.every(t=>sameTheme(normalizeTheme(t),t)),'a customised palette differs from its preset');
// Runtime: the form hands the message to the visitor's mail app once published, and only explains itself in a preview.
function linkRuntime(protocol){const on={},toastEl={textContent:'',classList:{add(){},remove(){}}},location={protocol,hash:'',href:''};new Script(pub.LINK_JS).runInNewContext({location,setTimeout:()=>0,clearTimeout(){},encodeURIComponent,decodeURIComponent,FormData:class{*[Symbol.iterator](){yield ['姓名','访客'];yield ['想法','a&b']}},addEventListener(){},scrollTo(){},matchMedia:()=>({matches:true}),document:{title:'我的站',querySelector:()=>toastEl,querySelectorAll:()=>[],addEventListener:(t,f)=>(on[t]??=[]).push(f)}});const form={dataset:{mail:'me@a.cn'},matches:()=>true,querySelector:()=>null};let stopped=0;on.submit.forEach(f=>f({target:form,preventDefault(){stopped++}}));return {location,toast:toastEl.textContent,stopped}}
const live=linkRuntime('https:'),inside=linkRuntime('about:');
check(live.stopped===1&&live.location.href==='mailto:me@a.cn?subject='+encodeURIComponent('来自「我的站」的留言')+'&body='+encodeURIComponent('姓名：访客\n想法：a&b'),'published form opens a prefilled mail');
check(inside.location.href===''&&inside.toast.includes('me@a.cn'),'preview explains the form instead of leaving the page');
// Every formerly fixed sentence has a field, and any other sentence can be swapped safely.
for(const id of ['features','pricing','testimonials','faq','footer','footer-giant','gallery','profile','bento','timeline','tabs']){const p=createProject();p.blocks=[createBlock(id)];const b=p.blocks[0],key=b.props.items!==undefined?'items':'button',sep=key==='items'?'\n':',';b.props[key]=b.props[key].split(sep).map((r,i)=>r.split('|').map((c,j)=>id==='pricing'&&j===1?c:id==='gallery'&&j===2?c:`改${i}${j}`).join('|')).join(sep);const h=generateParts(p).html;check(b.props[key].split(sep).slice(0,3).every((r,i)=>h.includes(`改${i}0`)),'list content is editable: '+id)}
const sw=createProject();sw.blocks=[createBlock('pricing')];sw.blocks[0].texts={'最受欢迎':'<b>推荐</b>','不存在':'x'};const swh=generateParts(validateProject(sw)).html;check(swh.includes('&lt;b&gt;推荐&lt;/b&gt;')&&!swh.includes('最受欢迎'),'fixed copy can be swapped and stays escaped');
check(EDITOR_JS.includes("'@text'")&&EDITOR_JS.includes('data-cell')&&editorProps(sw.blocks[0])['@text'].v['最受欢迎']==='<b>推荐</b>','editor receives swapped copy');
const free=createProject();free.blocks=[createBlock('pricing')];free.blocks[0].props.items='定制|面议|按需报价|一对一沟通';const fr=generateParts(free).html;check(fr.includes('>面议</span>')&&!fr.includes('data-price')&&!fr.includes('data-billing'),'non-numeric prices show as written, without the yearly switch');
// Runtime: switching the billing period keeps the price as typed and never drops the cents.
function billing(prices){const p=createProject();p.blocks=[createBlock('pricing')];p.blocks[0].props.items=prices.map((x,i)=>`方案${i}|${x}|说明|一项`).join('\n');const cells=[...generateParts(p).html.matchAll(/data-price="([^"]+)"[^>]*>([^<]+)</g)].map(m=>({dataset:{price:m[1]},textContent:m[2]}));const on={};new Script(DEMO_JS).runInNewContext({setTimeout:()=>0,clearTimeout(){},document:{querySelector:()=>null,querySelectorAll:()=>[],addEventListener:(t,f)=>(on[t]??=[]).push(f)}});const section={querySelectorAll:s=>s==='[data-price]'?cells:[]},shown=()=>cells.map(c=>c.textContent).join(' ');const press=period=>{const el={dataset:{period},matches:s=>s==='[data-period]',closest:s=>s==='section'?section:el};on.click.forEach(f=>f({target:el,preventDefault(){}}));return shown()};return {first:shown(),year:press('year'),month:press('month')}}
const bill=billing(['0','29.99','99','100','9.5']);
check(bill.first==='¥0 ¥29.99 ¥99 ¥100 ¥9.5'&&bill.month===bill.first,'monthly prices come back exactly as typed');
check(bill.year==='¥0 ¥23.99 ¥79.20 ¥80 ¥7.60','yearly prices keep their cents');
// Swapping layouts maps columns by meaning.
const tm=createProject();tm.blocks=[createBlock('testimonials')];tm.blocks[0].links={button:'#top'};const wall=replaceProjectBlock(tm,tm.blocks[0].uid,'team-grid').blocks[0];check(wall.props.items.startsWith('独立设计师|')&&wall.links.button==='#top','layout swap keeps people and links');
check(replaceProjectBlock(tm,tm.blocks[0].uid,'faq').blocks[0].props.items===BLOCKS.find(b=>b.id==='faq').props.items,'layout swap never pours names into questions');
// Navigation, shortcuts, draft recovery and the pre-publish report.
for(const h of ['home','library/templates','builder','projects'])check(ses.routeOf(ses.parseRoute('#'+h))===h,'route round trip '+h);
check(ses.parseRoute('').name==='home'&&ses.parseRoute('#nope')===null&&ses.parseRoute('#library/x').section==='templates','unknown routes are handled');
check(ses.keyText('按 Ctrl / ⌘ + Z，Ctrl+Shift+Z，Ctrl K',true)==='按 ⌘Z，⇧⌘Z，⌘K'&&ses.keyText('按 Ctrl / ⌘ + Z',false)==='按 Ctrl + Z','shortcuts match the keyboard');
const d1=createProject('saas');d1.name='一';const d2=createProject('studio');d2.name='二';let list=ses.pushRecent(ses.pushRecent([],d1,1),d2,2);check(list.map(x=>x.project.name).join()==='二,一'&&ses.pushRecent(list,JSON.parse(JSON.stringify(d1)),3).length===2,'recent drafts are newest first and deduplicated');
for(let i=0;i<9;i++){const p=createProject();p.name='草稿'+i;list=ses.pushRecent(list,p,10+i)}check(list.length===ses.RECENT_LIMITS.count&&ses.readRecent(JSON.stringify(list)).length===list.length&&ses.readRecent('{bad').length===0&&ses.readRecent('[{"id":1}]').length===0,'recent drafts are capped and damaged storage is ignored');
const big=createProject();big.assets={a1:{d:'data:image/png;base64,'+'A'.repeat(ses.RECENT_LIMITS.chars),w:1,h:1,n:'x'}};check(ses.pushRecent(list,big,99).length===0||JSON.stringify(ses.pushRecent(list,big,99)).length<=ses.RECENT_LIMITS.chars,'recent drafts respect the storage budget');
const s1=createProject('saas'),s2=validateProject(JSON.parse(JSON.stringify(s1)));check(ses.signature(s1)===ses.signature(s2)&&(s2.blocks[1].props.title='x',ses.signature(s1)!==ses.signature(s2)),'signature ignores ids and notices edits');
const report=ses.publishCheck(lv),kinds=(r,t)=>r.filter(x=>x.uid===lv.blocks.find(b=>b.type===t)?.uid).map(x=>x.kind);
check(kinds(report,'footer').includes('contact')&&!kinds(report,'contact').includes('form')&&kinds(ses.publishCheck(createProject('studio')),'x').length===0&&ses.publishCheck(createProject('studio')).some(x=>x.kind==='form'),'publish check finds placeholders and unwired forms');
const gone=createProject('saas');gone.blocks[1].links={button:'#gallery'};check(ses.publishCheck(gone).some(x=>x.kind==='link'&&x.uid===gone.blocks[1].uid),'publish check finds links to removed sections');
const done={...createProject(),blocks:[createBlock('hero-editorial')]};for(const k of Object.keys(done.blocks[0].props))done.blocks[0].props[k]='我自己的文字';check(ses.publishCheck(done).length===0,'a finished page passes the publish check');
check(offline.includes('__atlasModules["publish-model.js"]')&&offline.includes('__atlasModules["session-model.js"]')&&offline.includes('.export-side')&&offline.includes('popover="manual"'),'offline bundle contains 5.1 modules and styles');
}
{
// v6.1: fonts, finer typography and things placed by hand.
const F=await import('../dist/font-model.js'),X=await import('../dist/extras-model.js'),E=await import('../dist/engine.js'),R=await import('../dist/fx-runtime.js'),ses=await import('../dist/session-model.js'),pub=await import('../dist/publish-model.js');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fails=async(f,re)=>{try{await f();return false}catch(e){return re.test(e.message)}};
// --- the list itself
check(FONTS.length>=24&&new Set(FONTS.map(f=>f[0])).size===FONTS.length&&FONTS.every(f=>f.length===4&&F.FONT_GROUPS.some(g=>g[0]===f[3])&&!/url\(|https?:/.test(f[2])),'every font has a group and none is fetched');
for(const f of FONTS)check(/(?:sans-serif|serif|monospace|cursive)$/.test(f[2].trim())&&(f[2].match(/"/g)||[]).length%2===0,'font ends in a generic family: '+f[0]);
for(const [id,,p] of F.FONT_PAIRS)check(Object.keys(p).every(k=>Object.hasOwn(F.PAIR_KEYS,k))&&F.builtinFont(p.font)&&['headingFont','uiFont'].every(k=>p[k]===undefined||p[k]==='same'||F.builtinFont(p[k])),'pairing uses known fonts and keys: '+id);
for(const [id,,p] of F.FONT_PAIRS){const t=normalizeTheme({...THEMES[0],...F.PAIR_KEYS,...p}),back={...E.THEME_EXTRA,...t};check(Object.entries({...F.PAIR_KEYS,...p}).every(([k,v])=>back[k]===v),'pairing survives validation: '+id)}
// --- names people type
check(F.localRef('霞鹜文楷')==='@霞鹜文楷'&&F.localRef(' Fira  Sans ')==='@Fira Sans'&&F.localRef('')===''&&F.fontRef('@x"}body{color:red')===''&&F.fontRef('f-ab')===''&&F.fontRef('comic')==='','font references are validated');
check(!/[{};]/.test(F.fontStack(F.localRef('a"};body{display:none}'))),'a typed font name cannot leave its declaration');
// --- a small font drawn here: 700 boxes, one accent made of two others, one listed but never drawn
const make=()=>{const N=704,g=[],box=n=>{const u=new Uint8Array(60),d=new DataView(u.buffer);d.setInt16(0,1);d.setInt16(6,500+n%300);d.setInt16(8,700);d.setUint16(10,3);d.setUint16(12,0);u.set([1,1,1,1],14);[0,500+n%300,0,-(500+n%300)].forEach((v,i)=>d.setInt16(18+i*2,v));[0,0,700,0].forEach((v,i)=>d.setInt16(26+i*2,v));for(let i=34;i<60;i++)u[i]=(n*i*7)&255;return u};
 for(let i=0;i<N;i++)g.push(box(i));const comp=new Uint8Array(24),cd=new DataView(comp.buffer);cd.setInt16(0,-1);cd.setUint16(10,0x23);cd.setUint16(12,34);cd.setInt16(14,0);cd.setInt16(16,0);cd.setUint16(18,3);cd.setUint16(20,600);g[700]=comp;g[701]=new Uint8Array(0);
 const loca=new Uint8Array((N+1)*4),ld=new DataView(loca.buffer);let off=0;g.forEach((x,i)=>{ld.setUint32(i*4,off);off+=x.length});ld.setUint32(N*4,off);const glyf=new Uint8Array(off);off=0;for(const x of g){glyf.set(x,off);off+=x.length}
 const T=(n,f)=>{const u=new Uint8Array(n);f(new DataView(u.buffer),u);return u};
 const map=[];for(let c=0x21;c<0x7f;c++)map.push([c,c-0x20]);map.push([0xe9,700],[0x3b1,701]);for(let i=0;i<600;i++)map.push([0x4e00+i,97+i]);
 const seg=map.length+1,cmap=T(12+16+seg*8,d=>{d.setUint16(2,1);d.setUint16(4,3);d.setUint16(6,1);d.setUint32(8,12);d.setUint16(12,4);d.setUint16(14,16+seg*8);d.setUint16(18,seg*2);[...map,[0xffff,0]].forEach(([c,x],i)=>{d.setUint16(26+i*2,c);d.setUint16(28+seg*2+i*2,c);d.setUint16(28+seg*4+i*2,c===0xffff?1:(x-c)&0xffff)})});
 const name=[...'测试黑体'].map(c=>c.charCodeAt(0));
 return {t:{glyf,loca,cmap,head:T(54,d=>{d.setUint32(0,0x10000);d.setUint32(12,0x5f0f3cf5);d.setUint16(18,1000);d.setInt16(50,1)}),hhea:T(36,d=>{d.setUint32(0,0x10000);d.setInt16(4,800);d.setInt16(6,-200);d.setUint16(34,N)}),hmtx:T(N*4,d=>{for(let i=0;i<N;i++)d.setUint16(i*4,500+i%300)}),maxp:T(32,d=>{d.setUint32(0,0x10000);d.setUint16(4,N)}),'OS/2':T(96,d=>{d.setUint16(0,3);d.setUint16(8,2)}),name:T(18+name.length*2,d=>{d.setUint16(2,1);d.setUint16(4,18);d.setUint16(6,3);d.setUint16(8,1);d.setUint16(10,2052);d.setUint16(12,1);d.setUint16(14,name.length*2);name.forEach((c,i)=>d.setUint16(18+i*2,c))})}}};
const src=make().t,ttf=F.writeSfnt(src);
check(F.sniffFont(ttf)==='ttf'&&F.sniffFont(new Uint8Array(200))===''&&F.sniffFont(new Uint8Array(3))==='','file type is read from the bytes, not the name');
const cut=F.trimTables(src,new Set([0x41,0xe9,0x3b1,0x4e00,0x9fa5]));
check(cut.count===3,'trimming keeps only wanted characters the font really draws');
const cg=new DataView(cut.tables.loca.buffer),glyphCount=new DataView(cut.tables.maxp.buffer).getUint16(4);check(glyphCount===6&&cg.getUint32(glyphCount*4)===cut.tables.glyf.length,'parts of an accented letter come along, everything else goes');
const compAt=[...Array(glyphCount).keys()].map(i=>cg.getUint32(i*4)).find(o=>new DataView(cut.tables.glyf.buffer,cut.tables.glyf.byteOffset).getInt16(o)<0),cd=new DataView(cut.tables.glyf.buffer,cut.tables.glyf.byteOffset);check(compAt>=0&&cd.getUint16(compAt+12)<glyphCount&&cd.getUint16(compAt+18)<glyphCount,'accent parts point at renumbered glyphs');
const full=await F.prepareFont(ttf,'My Font.ttf','永');check(full.n==='测试黑体'&&full.r===true&&!full.s&&/^data:font\/ttf;base64,AAEAA/.test(full.d),'a small file goes in untouched, with its own name and its embedding flag');
const slim=await F.prepareFont(ttf,'x.ttf','一丁',30000);check(/^data:font\/woff;base64,d09GR/.test(slim.d)&&slim.s>90&&slim.d.length<=30000,'a file over the limit is trimmed and packed');
const heavy=await F.prepareFont(ttf,'Foo-Bold.ttf','');check(!full.b&&heavy.b===true&&F.fontFace('f-heavy',heavy).includes('font-weight:100 900')&&F.fontFace('f-plain',full).includes('font-weight:400')&&F.normalizeFonts({'f-heavy':heavy})['f-heavy'].b===true,'bold files are not thickened twice');
const again=await F.prepareFont(Uint8Array.from(atob(slim.d.split(',')[1]),c=>c.charCodeAt(0)),'x.woff','一');check(again.n==='测试黑体'&&!again.s,'the packed file reads back as a valid font');
check(await fails(()=>F.prepareFont(new Uint8Array(500),'a.ttf',''),/不是能用的字体/)&&await fails(()=>F.prepareFont(ttf,'a.ttf','',100),/用完/),'bad files and a full budget give a reason');
check(F.commonChars().size>4200&&['的','永','，','€','é'].every(c=>F.commonChars().has(c.codePointAt(0))),'common characters cover everyday Chinese');
// --- storage
const good=full.d,okFonts=F.normalizeFonts({'f-good1':{d:good,n:'好'.repeat(90),s:3},'f-js0001':{d:'javascript:alert(1)'},'bad':{d:good},'f-mime1':{d:good.replace('font/ttf','text/html')},'f-magic':{d:'data:font/ttf;base64,'+'Q'.repeat(400)},'f-inj01':{d:good+'");}body{'}});
check(Object.keys(okFonts).join()==='f-good1'&&okFonts['f-good1'].n.length===60,'only real font data is stored');
const fp=createProject('saas');fp.fonts={'f-good1':{d:good,n:'甲'},'f-unused':{d:good,n:'乙'}};fp.theme={...fp.theme,headingFont:'f-good1',uiFont:'f-gone1'};fp.blocks[1].style={font:'f-gone1',free:{'2/1':{font:'f-good1'}}};
const fv=validateProject(JSON.parse(JSON.stringify(fp))),fh=generateDocument(fv);
check(!('uiFont' in fv.theme)&&!fv.blocks[1].style.font&&fv.theme.headingFont==='f-good1','references to missing files are dropped');
check(fh.split('@font-face').length===2&&fh.includes('font-family:"atlas-f-good1"')&&!fh.includes('atlas-f-unused')&&/<style data-fonts>/.test(fh),'only fonts in use are written into the page');
check(/font-src data:;/.test(fh)&&!/font-src [^;]*(?:https?|\*)/.test(fh)&&!/@import|url\(["']?https?:/.test(fh),'fonts travel inside the page, never from a server');
check(!('fonts' in validateProject(createProject()))&&!generateDocument(createProject()).includes('@font-face'),'pages without uploads carry nothing extra');
check(F.fontUses(fv,'f-good1')===2&&!JSON.stringify(F.dropFont(fv.blocks[1].style,'f-good1')).includes('f-good1'),'deleting a font finds every use');
check(shell.stillDocument(fv).includes('@font-face')&&!/<script/i.test(shell.stillDocument(fv)),'thumbnails show uploaded fonts');
// --- typography and layout: silent until used
for(const t of THEMES)check(Object.keys(normalizeTheme(t)).every(k=>!Object.hasOwn(E.THEME_EXTRA,k)),'palettes store no fine tuning: '+t.id);
const wild=normalizeTheme({...THEMES[0],textSize:9999,lineHeight:-5,tracking:'x',headingLine:5000,headingTracking:-98,headingItalic:'yes',headingUpper:true,headingColor:'red',btnColor:'#ABCDEF',btnShape:'x"',btnStyle:'evil',btnSize:1,maxWidth:1e9,gap:-4,border:99,line:-1,shadow:9999,bg2:'#12',bgAngle:720});
check(same(Object.fromEntries(Object.keys(E.THEME_EXTRA).filter(k=>k in wild).map(k=>[k,wild[k]])),{textSize:170,lineHeight:70,headingLine:220,headingTracking:-12,headingUpper:true,btnColor:'#abcdef',btnSize:70,maxWidth:1920,gap:0,border:8,line:0,shadow:400,bgAngle:360}),'fine tuning is clamped or ignored');
const cssOf=x=>generateParts({...createProject('saas'),theme:normalizeTheme({...THEMES[0],...x})}).css,plain=cssOf({});
for(const [k,v,want] of [['maxWidth',1400,'(100% - 1400px)'],['border',3,'3px solid var(--line)'],['headingColor','#ff0000','--heading:#ff0000'],['btnColor','#00ff00','--btn:#00ff00'],['btnShape','pill','main .btn{border-radius:999px}'],['btnStyle','outline','border:1.5px solid var(--btn,var(--accent))'],['btnSize',150,'main .btn{zoom:1.5}'],['line',50,'var(--ink) 50%'],['bg2','#123456','linear-gradient(160deg,var(--bg),#123456)'],['uiFont','mono','font-family:'+F.fontStack('mono')],['headingLine',150,'line-height:1.5'],['headingTracking',10,'letter-spacing:0.1em'],['tracking',5,'body{letter-spacing:0.05em}'],['headingItalic',true,'font-style:italic'],['headingUpper',true,'text-transform:uppercase'],['gap',200,'*2)'],['shadow',0,'--shadow:none']]){const css=cssOf({[k]:v});check(css.includes(want)&&!css.includes('undefined')&&!css.includes('NaN')&&css.split('{').length===css.split('}').length,'setting reaches the page: '+k)}
const pxOf=css=>[...css.matchAll(/font-size:([\d.]+)px/g)].map(m=>Number(m[1])),before=pxOf(plain),after=pxOf(cssOf({textSize:150}));check(before.length===after.length&&before.some(x=>x<=26)&&before.every((x,i)=>after[i]===(x>26?x:x*1.5)),'text size scales body text and leaves display sizes alone');
for(const st of STYLES)for(const v of [0,50,400]){const css=cssOf({style:st[0],shadow:v,border:v?2:0});check(!/NaN|undefined/.test(css)&&css.split('{').length===css.split('}').length,'surfaces stay valid: '+st[0]+v)}
// --- trying palettes keeps what was tuned
const mine={...THEMES[0],font:'kai',textSize:120,headingColor:'#ff0000',btnStyle:'outline'},sw=E.switchTheme(mine,THEMES[7]);
check(sw.id===THEMES[7].id&&sw.accent===THEMES[7].accent&&sw.font==='kai'&&sw.textSize===120&&sw.btnStyle==='outline'&&!sw.headingColor,'another palette brings its colours and leaves the typography alone');
check(same(E.switchTheme(mine,THEMES[0]),normalizeTheme(THEMES[0]))&&same(E.switchTheme(THEMES[0],THEMES[7]),normalizeTheme(THEMES[7])),'the same palette resets, an untouched one switches cleanly');
// --- things placed by hand
const raw=[{id:'aaaa1',kind:'title',text:'<b>大</b>',link:'mysite.cn'},{id:'aaaa1',kind:'text',text:'重复'},{id:'bbbb2',kind:'shape',shape:'star"onload="x'},{id:'cccc3',kind:'button',text:'去看看',link:'#pricing'},{id:'dddd4',kind:'image',asset:'a-ok001',alt:'  山  '},{id:'eeee5',kind:'script',text:'x'},{id:'../x',kind:'text'},{id:'ffff6',kind:'text',text:'x'.repeat(5000),link:'javascript:alert(1)'}];
const ex=X.normalizeExtras(raw);check(ex.map(x=>x.id).join()==='aaaa1,bbbb2,cccc3,dddd4,ffff6'&&ex[1].shape==='square'&&ex[3].alt==='山'&&ex[4].text.length===1000&&!ex[4].link,'added elements are validated');
check(X.normalizeExtras(Array.from({length:99},(_,i)=>({id:'n'+String(i).padStart(4,'0'),kind:'text'}))).length===X.EXTRA_LIMIT&&X.normalizeExtras('x').length===0,'added elements are capped');
const xp=createProject('saas');xp.assets={'a-ok001':{d:PNG,n:'a',w:1,h:1}};xp.blocks[1].extras=raw;xp.blocks[1].style={free:{'x-aaaa1':{x:250,y:40,rotate:5,font:'kai',grad:'#ff0000',color:'#0000ff'},'x-../a':{x:1}},freeM:{'x-aaaa1':{x:0}}};
const xv=validateProject(JSON.parse(JSON.stringify(xp))),xh=generateDocument(xv);
check(Object.keys(xv.blocks[1].style.free).join()==='x-aaaa1','added elements have their own style path');
check(xh.includes('&lt;b&gt;大&lt;/b&gt;')&&!xh.includes('<b>大</b>')&&xh.includes('left:25%')&&xh.includes('top:40px')&&/>\[data-x="aaaa1"\]/.test(xh)&&!xh.includes('javascript:alert'),'added elements are escaped and placed');
check(/href="https:\/\/mysite\.cn\/" target="_blank" rel="noopener noreferrer"/.test(xh)&&xh.includes('[data-x="dddd4"]{background-image:url("'+PNG),'added links and pictures work in the export');
const hid=createProject('saas');hid.blocks[1].extras=[{id:'aaaa1',kind:'button',text:'x',link:'#gone'}];check(ses.publishCheck(hid).some(x=>x.uid===hid.blocks[1].uid&&x.kind==='link'),'publish check follows links on added elements');
const pic=createProject('saas');pic.assets={'a-ok001':{d:PNG,n:'a',w:1,h:1}};pic.blocks[1].extras=[{id:'aaaa1',kind:'image',asset:'a-ok001'}];const notes=p=>ses.publishCheck(p).filter(x=>x.uid===p.blocks[1].uid&&/自己/.test(x.text)).map(x=>x.text);check(notes(pic).length===0,'a finished picture raises no note');delete pic.blocks[1].extras[0].asset;check(notes(pic).length===1,'an empty picture frame raises one');
check(/\.x-image:not\(\[data-set\]\)\{display:none/.test(xh)&&/\.x-image:not\(\[data-set\]\)\{display:grid\}/.test(EDITOR_CSS),'visitors never see an empty picture frame');
const near=createProject('saas');near.blocks[1].extras=[{id:'aaaa1',kind:'text',text:'x'},{id:'bbbb2',kind:'text',text:'y'}];near.blocks[1].style={free:{'x-aaaa1':{x:800,y:1},'x-bbbb2':{x:800,y:1}},freeM:{'x-bbbb2':{x:20}}};const nh=generateDocument(validateProject(near));check(/data-x="aaaa1"\]\{translate:-80% 0\}/.test(nh)&&!/data-x="bbbb2"\]\{translate/.test(nh),'phones pull elements back inside unless they have a phone position');
near.blocks[1].style.freeM={'x-aaaa1':{y:90},'x-bbbb2':{x:20,y:90}};const ny=generateDocument(validateProject(near));check(/data-x="aaaa1"\]\{translate:-80% 0\}/.test(ny)&&!/data-x="bbbb2"\]\{translate/.test(ny),'moving an element only up or down on phones keeps it inside');
{const p=createProject();p.blocks=[createBlock('bento-media',{cols:1,colsM:1})];const h=generateDocument(validateProject(p));check(/\.block\[data-cols\] :is\([^)]*\.bm-q[^)]*\)\{grid-column:auto\}/.test(h),'a chosen column count wins over tiles with a fixed place');check(/\.block\[data-cols\] \.bm-grid\{grid-auto-rows:minmax\(220px,auto\)\}/.test(h)&&/\.block\[data-cols-m\] \.bm-grid\{grid-auto-rows:minmax\(160px,auto\)\}/.test(h),'extra picture rows keep their height')}
for(const p of X.EXTRA_PRESETS){const one=X.normalizeExtras([{...p,id:'demo0'}]);const html=X.renderExtras({extras:one});check(one.length===1&&!html.includes('undefined')&&html.includes('data-x="demo0"'),'preset renders: '+p.id)}
check(!('extras' in validateProject(createProject()).blocks[0]),'blocks without additions stay as they were');
const swap=replaceProjectBlock(xv,xv.blocks[1].uid,replacementOptions(xv.blocks[1].type)[0].id);check(swap.blocks[1].extras.length===ex.length,'changing the layout keeps added elements');
// --- recipes are text: no files, no private fonts
const rc=validateRecipe({id:'user-y',name:'x',theme:{...THEMES[0],font:'f-good1',headingFont:'@霞鹜文楷',textSize:120},blocks:[{type:'faq',props:{},style:{font:'f-good1',headFont:'kai'},extras:[{id:'aaaa1',kind:'image',asset:'a-ok001'}]}]},registry,'recipe',true);
check(rc.theme.font!=='f-good1'&&rc.theme.headingFont==='@霞鹜文楷'&&rc.theme.textSize===120&&!rc.blocks[0].style.font&&rc.blocks[0].style.headFont==='kai'&&!rc.blocks[0].extras[0].asset,'recipes keep the look but no uploaded files');
// --- drafts
const big={...createProject(),fonts:{'f-big01':{d:'data:font/ttf;base64,AAEAA'+'A'.repeat(1900000),n:'大'}}},kept=ses.pushRecent([],big);check(kept.length===1&&kept[0].fontless===true&&!kept[0].project.fonts,'a draft too heavy with fonts is kept without them, and says so');
check(ses.localFonts({theme:{font:'@霞鹜文楷'},blocks:[{style:{free:{'1':{font:'@Foo'}}}},{hidden:true,style:{font:'@Bar'}}]}).join()==='霞鹜文楷,Foo','fonts that exist only on this computer are reported');
// --- block options
const bs=normalizeBlockStyle({cols:9,colsM:2,gap:12,minH:99999,inset:20,corner:30,pull:40,ink:'#ABCDEF',surface:'bad',font:'kai',headFont:'x{',headScale:999});check(bs.cols===6&&bs.colsM===2&&bs.minH===1200&&bs.ink==='#abcdef'&&!bs.surface&&bs.font==='kai'&&!bs.headFont&&bs.headScale===260,'section options validated');
check(BLOCKS.filter(b=>R.hasGrid(E.renderBlock(createBlock(b.id)))).length>=20,'column controls find the blocks with grids');
for(const b of BLOCKS){const p=createProject();p.blocks=[createBlock(b.id,{cols:3,colsM:1,gap:10,minH:400,inset:20,corner:20,pull:30,ink:'#112233',surface:'#eeeeee',font:'kai',headFont:'song',headScale:150})];const h=generateDocument(validateProject(p));check(!/undefined|NaN/.test(h)&&/ data-cols data-cols-m data-gap style="[^"]*--cols:3;--cols-m:1;--gap:10px/.test(h),'section options render on '+b.id)}
check(EDITOR_JS.includes('atlas-spot')&&EDITOR_JS.includes('data-x')&&!generateDocument(xv).includes('atlas-spot'),'placing elements lives in the editor only');
for(const m of ['font-model.js','extras-model.js'])check(offline.includes('__atlasModules["'+m+'"]'),'offline bundle contains '+m);
}
console.log(JSON.stringify({status:'PASS',assertions,blocks:BLOCKS.length,newBlocks:FX_BLOCKS.length+MEDIA_BLOCKS.length,templates:TEMPLATES.length,themes:THEMES.length,effects:Object.fromEntries(Object.entries(FX_OPTIONS).map(([k,v])=>[k,v.length-1]))},null,2));
