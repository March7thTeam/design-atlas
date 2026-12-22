import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Script} from 'node:vm';
import {BLOCKS,THEMES,TEMPLATES,FONTS,STYLES,DEMO_JS,sameTheme,createBlock,createProject,validateProject,generateDocument,generateParts,normalizeTheme,editorProps,mediaSlots} from '../dist/engine.js';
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
check(s.patternOpacity===100&&!('padTop' in s)&&s.padBottom===64&&s.radius===48&&s.zoom===70&&s.duration===2400&&!('delay' in s),'numbers clamped');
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
check(normalizeTheme({id:'atelier',font:'comic',style:'neon',headingScale:999,weight:1}).font==='sans'&&normalizeTheme({id:'atelier',headingScale:999}).headingScale===150,'theme options validated');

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
for(const t of THEMES){const r=shell.roomOf(t);check(ratio(r.wall.toLowerCase(),r.ink)>=4.5,'room text is readable: '+t.id)}
for(const t of TEMPLATES){const d=shell.stillDocument(createProject(t.id));check(!/<script/i.test(d)&&d.includes('Content-Security-Policy')&&!d.includes('undefined'),'still preview runs no script: '+t.id)}
check(shell.stillDocument({...createProject(),customCSS:'</style><script>alert(1)</script>'}).split('</style>').length===2,'custom CSS cannot close the preview style');

// v4: free editing of any element by child path.
const fr=normalizeFree({x:12.6,y:-9999,rotate:400,scale:1,w:-5,opacity:150,z:3,color:'red',bg:'#ABCDEF',size:999,weight:450,align:'justify',lh:20,tracking:99,radius:-3,pad:12,border:3,borderColor:'#000000',shadow:'neon',blur:5,hidden:true,evil:'x'});
check(fr.x===13&&fr.y===-2400&&fr.rotate===180&&fr.scale===10&&!('w' in fr)&&!('opacity' in fr)&&fr.z===3&&!('color' in fr)&&fr.bg==='#abcdef'&&fr.size===240&&!('weight' in fr)&&!('align' in fr)&&fr.lh===80&&fr.tracking===60&&!('radius' in fr)&&fr.pad===12&&!('shadow' in fr)&&fr.hidden&&!('evil' in fr),'free element styles clamped and filtered');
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
console.log(JSON.stringify({status:'PASS',assertions,blocks:BLOCKS.length,newBlocks:FX_BLOCKS.length+MEDIA_BLOCKS.length,templates:TEMPLATES.length,themes:THEMES.length,effects:Object.fromEntries(Object.entries(FX_OPTIONS).map(([k,v])=>[k,v.length-1]))},null,2));
