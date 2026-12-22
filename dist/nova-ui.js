import {THEMES,TEMPLATES,BLOCKS,esc,createProject,generateDocument,sandboxDocument} from './engine.js';
import {publishCheck} from './session-model.js';

// Design Atlas 5 · "Nova": a launchpad home, a three-step page wizard, a builder tour and a one-click style dock.
// Everything that changes the project goes through ctx.startProject / ctx.applyTheme so undo and autosave keep working.

const TOUR_KEY='design-atlas.tour.v5',DOCK_KEY='design-atlas.dock.v5';
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const G={
 me:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
 card:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 10h6M7 14h10"/><circle cx="17" cy="9.5" r="1.5"/>',
 works:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/>',
 product:'<path d="M12 2c3 2 5 6 5 10l-2 4H9l-2-4c0-4 2-8 5-10Z"/><circle cx="12" cy="10" r="2"/><path d="M9 16l-2 5 3-2M15 16l2 5-3-2"/>',
 shop:'<path d="M4 8h16l-1.5 12h-13L4 8Z"/><path d="M8.5 8V6a3.5 3.5 0 0 1 7 0v2"/>',
 event:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4m8-4v4"/><path d="m12 13 1 2 2 .3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1L9 15.3l2-.3 1-2Z"/>',
 blog:'<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
 team:'<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2.5 20c1-3.5 3-5 5.5-5s4.5 1.5 5.5 5M14 15.5c2.5-.5 5 .5 6.5 4"/>',
 wand:'<path d="m4 20 11-11m2-6v3m0 4v1m-4-6h-1m6 0h3M12 8l-1-1m7 0 1-1m-1 7 1 1"/>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',close:'<path d="m6 6 12 12M6 18 18 6"/>',dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.3" fill="currentColor"/><circle cx="16" cy="16" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="16" cy="8" r="1.3" fill="currentColor"/><circle cx="8" cy="16" r="1.3" fill="currentColor"/>',
 layers:'<path d="m12 3 10 5-10 5L2 8l10-5Zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',pointer:'<path d="m5 3 14 7-6 2-2 6-6-15Z"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
 palette:'<path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 0-4h-1a1 1 0 0 1 0-2h4a5 5 0 0 0 5-5c0-4-4-7-9-7Z"/><path d="M7 9h.01M10 6h.01M15 7h.01M6 13h.01" stroke-width="3"/>',spark:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"/>',check:'<path d="m5 12 4 4L19 6"/>',minus:'<path d="M5 12h14"/>',history:'<path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5"/><path d="M4 4v4.5h4.5M12 8v4.5l3 1.8"/>',alert:'<path d="M12 4 2.8 20h18.4L12 4Z"/><path d="M12 10v4.5M12 17.2v.1"/>',desktop:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/>',phone:'<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',out:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'
};
const g=(n,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${G[n]||G.spark}</svg>`;

export const GOALS=[
 {id:'me',name:'个人主页',desc:'介绍自己，放上经历、项目和文章',tpls:['personal-index','digital-garden','minimal-maker']},
 {id:'card',name:'链接名片',desc:'一页放下社交账号、照片和近况',tpls:['link-in-bio','minimal-maker']},
 {id:'works',name:'作品集',desc:'展示设计、插画或摄影作品',tpls:['portfolio','photographer','editorial-studio']},
 {id:'product',name:'产品 / App',desc:'讲清功能和价格，吸引用户试用',tpls:['saas','ai-launch','maker-product','dev-tool','analytics','glass-app']},
 {id:'shop',name:'小店 / 品牌',desc:'商品、品牌故事与预约',tpls:['boutique','wellness','studio']},
 {id:'event',name:'活动 / 发布会',desc:'倒计时、嘉宾阵容与日程',tpls:['launch-event','music-artist']},
 {id:'blog',name:'博客 / 杂志',desc:'长期写作，文章列表与订阅',tpls:['magazine','digital-garden','travel-journal']},
 {id:'team',name:'工作室 / 团队',desc:'大胆展示团队、作品和联系方式',tpls:['studio','creative-agency','motion-studio']}
].map(x=>({...x,tpls:x.tpls.filter(id=>TEMPLATES.some(t=>t.id===id))}));
const HERO_TPLS=['ai-launch','boutique','photographer','motion-studio','portfolio','glass-app'].filter(id=>TEMPLATES.some(t=>t.id===id));
const SHOWCASE=['ai-launch','portfolio','boutique','glass-app','photographer','creative-agency'].filter(id=>TEMPLATES.some(t=>t.id===id));
const tplOf=id=>TEMPLATES.find(t=>t.id===id);
const themeOf=id=>THEMES.find(t=>t.id===id);
const dot=t=>`--d1:${t.bg};--d2:${t.accent}`;

// Replace the placeholder brand everywhere a visitor would read it first.
export function personalize(p,name){const n=String(name||'').trim().slice(0,40);if(!n)return p;p.name=n;for(const b of p.blocks){if(['navbar','footer','footer-giant','profile'].includes(b.type))b.props.title=n;else if(b.type==='intro-index')b.props.title=`你好，我是 ${n}。`}return p}
export function buildProject({tpl,theme,name}){const p=createProject(tpl);if(theme){const t=themeOf(theme);if(t)p.theme={...t}}return personalize(p,name)}

export function createNovaUI(ctx){
 const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
 let deckTimer=0,wiz=null,wizDialog=null,tour=null,previewTimer=0,pendingTour=0,goalTimer=0;

 // ---------- live previews: a 1280px page scaled into any box ----------
 const fit=new ResizeObserver(entries=>{for(const e of entries){const box=e.target,w=box.clientWidth,h=box.clientHeight,base=Number(box.dataset.base||1280),tall=Number(box.dataset.tall||0);if(!w)continue;const s=w/base;box.style.setProperty('--s',s);if(tall)box.style.setProperty('--ty',`${-Math.max(0,tall-h/s)}px`)}});
 const lazy=new IntersectionObserver(entries=>{for(const e of entries){if(!e.isIntersecting)continue;const box=e.target;lazy.unobserve(box);paint(box)}},{rootMargin:'240px'});
 function paint(box){const f=box.querySelector('iframe');if(!f)return;const id=box.dataset.tpl;let doc='';try{doc=box.dataset.current?generateDocument(ctx.getProject()):generateDocument(createProject(id))}catch{return}f.srcdoc=doc;f.addEventListener('load',()=>box.classList.add('is-ready'),{once:true})}
 function watch(root){$$('[data-nv-live]',root).forEach(box=>{fit.observe(box);if(box.dataset.eager!==void 0)paint(box);else lazy.observe(box)})}
 const live=(tpl,{tall=0,eager=false,current=false,label=''}={})=>`<div class="nv-live" data-nv-live data-tpl="${esc(tpl||'')}" ${tall?`data-tall="${tall}"`:''} ${eager?'data-eager':''} ${current?'data-current="1"':''}><iframe title="${esc(label||'模板实时预览')}" sandbox="allow-scripts" referrerpolicy="no-referrer" tabindex="-1" aria-hidden="true" ${tall?`style="height:${tall}px"`:''}></iframe><span class="nv-live-shimmer" aria-hidden="true"></span></div>`;
 const chrome=(inner,title='')=>`<div class="nv-window"><div class="nv-window-bar"><i></i><i></i><i></i><span>${esc(title)}</span></div>${inner}</div>`;

 // ---------- home ----------
 function renderHome(){clearInterval(deckTimer);const draft=ctx.hasDraft(),p=ctx.getProject(),cases=ctx.caseCount(),kept=ctx.recentCount(),warning=ctx.warning();
  const deck=HERO_TPLS.slice(0,3).map((id,i)=>`<div class="nv-deck-card" data-pos="${i}">${chrome(live(id,{eager:true,label:tplOf(id).name+'预览'}),tplOf(id).name)}</div>`).join('');
  ctx.root.innerHTML=`<div class="nv-home">${warning?`<div class="restore-banner">${esc(warning)}</div>`:''}
  <section class="nv-hero" data-nv-hero>
   <div class="nv-aurora" aria-hidden="true"><i></i><i></i><i></i><b></b></div>
   <div class="nv-hero-copy">
    <span class="nv-kicker"><i></i>DESIGN ATLAS 5 · 给每一个想做网页的人</span>
    <h1>做一个漂亮的网页，<br><em class="nv-grad">只需要三步。</em></h1>
    <p>不用写代码，也不用学设计。选个用途、挑个样子、填上名字，就能得到一张完整的网页；改字、换色、加动效都在画布上点一点，做完下载，再照着步骤放到网上。</p>
    <div class="nv-cta"><button class="nv-btn nv-btn-glow" data-nova="wizard">${g('wand')}<span>三步生成我的网页</span></button><button class="nv-btn nv-btn-glass" data-nova="scroll-showcase"><span>逛逛 ${TEMPLATES.length} 套模板</span>${g('arrow')}</button></div>
    <ul class="nv-trust"><li>${g('check')}免费，无需注册</li><li>${g('check')}自动保存在本机浏览器</li><li>${g('check')}导出原生 HTML，双击就能打开</li></ul>
   </div>
   <div class="nv-hero-stage" aria-hidden="true"><div class="nv-orbit"><i></i><i></i></div><div class="nv-deck" data-nv-deck data-next="3">${deck}</div><div class="nv-float nv-float-a"><b>✳</b><span>16 套配色<br>一键切换</span></div><div class="nv-float nv-float-b"><b>${BLOCKS.length}</b><span>个可拖拽组件</span></div></div>
  </section>
  ${draft?`<section class="nv-resume"><div class="nv-resume-preview">${chrome(live('',{eager:true,current:true,label:'当前草稿预览'}),p.name)}</div><div class="nv-resume-copy"><span class="nv-label">继续上次的作品</span><h2>${esc(p.name)}</h2><p>${p.blocks.length} 个模块 · 配色「${esc(p.theme?.name||'自定义')}」 · 已自动保存在这个浏览器</p><div class="nv-cta"><button class="nv-btn nv-btn-solid" data-view="builder">继续编辑 ${g('arrow')}</button><button class="nv-btn nv-btn-glass" data-action="project-code">${g('download')}导出网页</button></div></div></section>`:''}${kept?`<button class="nv-recent" data-view="projects">${g('history')}<span><b>有 ${kept} 份被替换的草稿可以找回</b><small>换模板或重新生成时自动留的底，在「我的项目」里</small></span>${g('arrow')}</button>`:''}
  <section class="nv-steps" aria-labelledby="nv-steps-title"><header class="nv-section-head"><span class="nv-label">HOW IT WORKS</span><h2 id="nv-steps-title">从零到上线，就这么简单。</h2></header><ol>
   <li><span class="nv-step-no">01</span><div class="nv-step-art nv-art-1" aria-hidden="true"><i></i><i></i><i></i></div><h3>选一个起点</h3><p>${TEMPLATES.length} 套整页模板，覆盖个人主页、作品集、产品页、小店和活动页。</p></li>
   <li><span class="nv-step-no">02</span><div class="nv-step-art nv-art-2" aria-hidden="true"><i></i><b>Aa</b><span></span></div><h3>点一点就能改</h3><p>双击改文字，点色点换风格，拖动调位置。每一步都能用 ${ctx.keys('Ctrl+Z')} 撤销。</p></li>
   <li><span class="nv-step-no">03</span><div class="nv-step-art nv-art-3" aria-hidden="true">${g('download')}<small>index.html</small></div><h3>下载你的网页</h3><p>一键导出完整 HTML。下载页会提醒你还有哪些示例文字没改，并一步步教你放到网上。</p></li>
  </ol><button class="nv-btn nv-btn-glow nv-steps-cta" data-nova="wizard">${g('wand')}<span>现在就试试</span></button></section>
  <section class="nv-showcase" id="nv-showcase" aria-labelledby="nv-show-title"><header class="nv-section-head"><span class="nv-label">FEATURED TEMPLATES</span><h2 id="nv-show-title">精选模板，<em class="nv-grad">移上去看整页。</em></h2><button class="nv-link" data-section="templates">查看全部 ${TEMPLATES.length} 套 ${g('arrow')}</button></header>
   <div class="nv-shots">${SHOWCASE.map(id=>{const t=tplOf(id),th=themeOf(t.theme)||THEMES[0];return `<article class="nv-shot" data-nv-glow><div class="nv-shot-frame">${live(id,{tall:2600,label:t.name+'整页预览'})}</div><div class="nv-shot-body"><div><span class="nv-dot" style="${dot(th)}"></span><h3>${esc(t.name)}</h3><p>${esc(t.description)}</p></div><div class="nv-shot-actions"><button class="nv-chip" data-preview="${esc(id)}" data-kind="template">预览</button><button class="nv-chip nv-chip-hot" data-nova="wizard-tpl" data-id="${esc(id)}">用它开始 ${g('arrow')}</button></div></div></article>`}).join('')}</div>
  </section>
  <section class="nv-explore" aria-labelledby="nv-explore-title"><header class="nv-section-head"><span class="nv-label">KEEP EXPLORING</span><h2 id="nv-explore-title">还想多看看？</h2></header><div class="nv-tiles">
   ${[['cases','globe',cases||80,'公开网站案例','拆解真实好网站的结构和配色，一键套用对应的配方。'],['library','grid',BLOCKS.length,'组件与模板','首屏、定价、图集、表单……挑喜欢的拖进页面。'],['themes','palette',THEMES.length,'主题实验室','同一张页面，换一套颜色和字体，气质完全不同。'],['fx','spark','80+','特效实验室','入场、悬停、标题、背景动效，点「应用」就生效。']].map(([v,ic,n,t,d])=>`<button class="nv-tile" data-view="${v}" data-nv-glow><span class="nv-tile-icon">${g(ic)}</span><strong>${n}</strong><b>${t}</b><p>${d}</p><span class="nv-tile-go">${g('arrow')}</span></button>`).join('')}
  </div></section>
  <section class="nv-band"><div class="nv-aurora nv-aurora-soft" aria-hidden="true"><i></i><i></i><i></i></div><h2>你的下一个网页，<em class="nv-grad">现在就能开始。</em></h2><p>三分钟就能做出第一版，之后慢慢打磨。</p><button class="nv-btn nv-btn-glow" data-nova="wizard">${g('wand')}<span>三步生成我的网页</span></button></section>
 </div>`;
  watch(ctx.root);startDeck();bindTilt($('[data-nv-hero]',ctx.root));}

 function startDeck(){const deck=$('[data-nv-deck]',ctx.root);if(!deck||reduced()||HERO_TPLS.length<4)return;
  deckTimer=setInterval(()=>{if(!deck.isConnected){clearInterval(deckTimer);return}if(document.hidden)return;const cards=$$('.nv-deck-card',deck);cards.forEach(c=>c.dataset.pos=String((Number(c.dataset.pos)+2)%3));
   const back=cards.find(c=>c.dataset.pos==='2');let next=Number(deck.dataset.next||3);const id=HERO_TPLS[next%HERO_TPLS.length];deck.dataset.next=String(next+1);
   setTimeout(()=>{const box=back.querySelector('[data-nv-live]');if(!box||!box.isConnected)return;box.classList.remove('is-ready');box.dataset.tpl=id;back.querySelector('.nv-window-bar span').textContent=tplOf(id).name;paint(box)},700)},4800)}
 function bindTilt(hero){if(!hero||reduced())return;const stage=$('.nv-hero-stage',hero);hero.addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;hero.style.setProperty('--mx',`${(x+.5)*100}%`);hero.style.setProperty('--my',`${(y+.5)*100}%`);if(stage){stage.style.setProperty('--rx',`${(-y*8).toFixed(2)}deg`);stage.style.setProperty('--ry',`${(x*10).toFixed(2)}deg`)}});hero.addEventListener('pointerleave',()=>{stage?.style.setProperty('--rx','0deg');stage?.style.setProperty('--ry','0deg')})}

 // ---------- wizard ----------
 function ensureWizard(){if(wizDialog)return wizDialog;wizDialog=document.createElement('dialog');wizDialog.className='nv-wizard';wizDialog.setAttribute('aria-labelledby','nv-wiz-title');document.body.append(wizDialog);
  wizDialog.addEventListener('click',e=>{if(e.target===wizDialog){const r=wizDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeWizard()}const t=e.target.closest('[data-w]');if(!t)return;const d=t.dataset;
   if(d.w==='close')closeWizard();else if(d.w==='goal'){wiz.goal=d.id;const goal=GOALS.find(x=>x.id===d.id);if(!goal.tpls.includes(wiz.tpl))wiz.tpl=goal.tpls[0];$$('[data-w="goal"]',wizDialog).forEach(b=>b.setAttribute('aria-pressed',b===t));clearTimeout(goalTimer);goalTimer=setTimeout(()=>{if(wiz&&wiz.goal===d.id&&wiz.step===1)go(2)},reduced()?0:260)}
   else if(d.w==='tpl'){wiz.tpl=d.id;syncChoice()}
   else if(d.w==='theme'){wiz.theme=d.id;syncChoice()}
   else if(d.w==='shuffle'){const pick=(list,cur)=>{const pool=list.filter(x=>x!==cur);return pool[Math.floor(Math.random()*pool.length)]||cur};wiz.tpl=pick(GOALS.find(x=>x.id===wiz.goal).tpls,wiz.tpl);wiz.theme=pick(THEMES.map(x=>x.id),wiz.theme);syncChoice();$(`[data-w="tpl"][data-id="${wiz.tpl}"]`,wizDialog)?.scrollIntoView({block:'nearest'})}
   else if(d.w==='suggest'){const i=$('#nv-name',wizDialog);if(i){i.value=d.v;wiz.name=d.v;refreshPreview(300)}}
   else if(d.w==='back')go(wiz.step-1);else if(d.w==='next')go(wiz.step+1);else if(d.w==='finish')finish();else if(d.w==='step'){const n=Number(d.n);if(n<wiz.step||canGo(n))go(n)}});
  wizDialog.addEventListener('input',e=>{if(e.target.id==='nv-name'){wiz.name=e.target.value;refreshPreview(350)}});
  wizDialog.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='nv-name'){e.preventDefault();finish()}});
  wizDialog.addEventListener('close',()=>{clearTimeout(previewTimer);clearTimeout(goalTimer);wiz=null;if(!document.querySelector('dialog[open]'))document.body.style.overflow=''});
  return wizDialog}
 function openWizard({tpl='',step=1}={}){ensureWizard();const goal=tpl?GOALS.find(x=>x.tpls.includes(tpl))?.id||'product':'';wiz={step:1,goal,tpl:tpl||'',theme:'',name:''};if(goal&&!GOALS.find(x=>x.id===goal).tpls.includes(tpl))wiz.tpl=GOALS.find(x=>x.id===goal).tpls[0];go(tpl?Math.max(step,2):1,true);if(!wizDialog.open)wizDialog.showModal();document.body.style.overflow='hidden'}
 function closeWizard(){if(wizDialog?.open)wizDialog.close()}
 const canGo=n=>n<=1||(n>=2&&!!wiz.goal&&!!wiz.tpl);
 function go(n,first=false){if(!wiz)return;n=Math.max(1,Math.min(3,n));if(!canGo(n))return;wiz.step=n;renderWizard(first);const focus=n===3?$('#nv-name',wizDialog):$('[aria-pressed="true"][data-w],[data-w="goal"]',wizDialog);setTimeout(()=>focus?.focus({preventScroll:true}),40)}
 function syncChoice(){for(const k of ['tpl','theme'])$$(`[data-w="${k}"]`,wizDialog).forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===wiz[k]));const label=$('[data-w-theme-name]',wizDialog);if(label)label.textContent=wiz.theme?themeOf(wiz.theme).name:'模板原配色';refreshPreview()}
 function wizProject(){return buildProject({tpl:wiz.tpl,theme:wiz.theme,name:wiz.name})}
 function refreshPreview(delay=0){clearTimeout(previewTimer);previewTimer=setTimeout(()=>{const box=$('[data-w-preview]',wizDialog);if(!box||!wiz?.tpl)return;const frames=$$('iframe',box),next=frames.find(f=>!f.classList.contains('is-on'));next.onload=()=>{frames.forEach(f=>f.classList.toggle('is-on',f===next));box.classList.add('is-ready')};next.srcdoc=generateDocument(wizProject());const cnt=$('[data-w-count]',wizDialog);if(cnt)cnt.textContent=createProject(wiz.tpl).blocks.length;const nm=$('[data-w-tpl-name]',wizDialog);if(nm)nm.textContent=tplOf(wiz.tpl).name;const bar=$('.nv-window-bar span',box.closest('.nv-window')||wizDialog);if(bar)bar.textContent=(wiz.name.trim()||tplOf(wiz.tpl).name)},delay)}
 function renderWizard(first){const s=wiz.step,goal=GOALS.find(x=>x.id===wiz.goal),steps=[['选用途','你想做一个什么网站？'],['挑样子','挑一个喜欢的样子'],['起名字','最后，给它起个名字']];
  const head=`<header class="nv-w-head"><div class="nv-w-brand"><span class="nv-w-mark">✳</span><div><small>三步生成我的网页</small><h2 id="nv-wiz-title">${steps[s-1][1]}</h2></div></div><ol class="nv-w-steps">${steps.map(([n],i)=>`<li><button type="button" data-w="step" data-n="${i+1}" class="${i+1===s?'on':i+1<s?'done':''}" ${i+1>s&&!canGo(i+1)?'disabled':''} aria-current="${i+1===s?'step':'false'}"><span>${i+1<s?g('check'):i+1}</span>${n}</button></li>`).join('')}</ol><button type="button" class="nv-w-close" data-w="close" aria-label="关闭向导">${g('close')}</button><div class="nv-w-progress" aria-hidden="true"><i style="width:${(s/3)*100}%"></i></div></header>`;
  let body='';
  if(s===1)body=`<div class="nv-w-body nv-w-goals"><p class="nv-w-lead">不用想太多，选一个最接近的，之后什么都能改。</p><div class="nv-goal-grid">${GOALS.map(x=>`<button type="button" class="nv-goal" data-w="goal" data-id="${x.id}" aria-pressed="${wiz.goal===x.id}" data-nv-glow><span class="nv-goal-icon">${g(x.id)}</span><b>${x.name}</b><small>${x.desc}</small><em>${x.tpls.length} 套可选</em></button>`).join('')}</div></div>`;
  else{const themes=[['','模板原配色',null],...THEMES.map(t=>[t.id,t.name,t])];
   const side=s===2?`<div class="nv-w-side"><h3>${esc(goal.name)} · ${goal.tpls.length} 套模板<button type="button" class="nv-chip nv-w-shuffle" data-w="shuffle">${g('dice')}帮我选一套</button></h3><div class="nv-tpl-list">${goal.tpls.map(id=>{const t=tplOf(id),th=themeOf(t.theme)||THEMES[0];return `<button type="button" class="nv-tpl" data-w="tpl" data-id="${id}" aria-pressed="${wiz.tpl===id}"><span class="nv-tpl-sw" style="${dot(th)}"></span><span><b>${esc(t.name)}</b><small>${esc(t.description)}</small></span></button>`}).join('')}</div><h3>换个配色 <small data-w-theme-name>${wiz.theme?esc(themeOf(wiz.theme).name):'模板原配色'}</small></h3><div class="nv-theme-dots">${themes.map(([id,n,t])=>`<button type="button" class="nv-tdot ${id?'':'is-orig'}" data-w="theme" data-id="${id}" aria-pressed="${wiz.theme===id}" title="${esc(n)}" aria-label="${esc(n)}" ${t?`style="${dot(t)}"`:''}>${id?'':'原'}</button>`).join('')}</div></div>`
   :`<div class="nv-w-side"><label class="nv-field" for="nv-name"><b>网站叫什么名字？</b><input id="nv-name" maxlength="40" autocomplete="off" placeholder="比如：小林的设计角落" value="${esc(wiz.name)}"><small>会显示在导航栏、页脚和浏览器标签上。现在不填也行，以后随时能改。</small></label><div class="nv-suggest">${(goal.id==='me'||goal.id==='card'?['小林','Lin Studio','我的小站']:goal.id==='shop'?['山茶小铺','Moss & Co.','慢生活']:goal.id==='event'?['Nova 发布会','2027 设计周','Live Tour']:goal.id==='blog'?['周末手记','Field Notes','慢慢写']:['Nova','Orbit','Lumen']).map(v=>`<button type="button" class="nv-chip" data-w="suggest" data-v="${esc(v)}">${esc(v)}</button>`).join('')}</div><div class="nv-summary"><div><small>模板</small><b data-w-tpl-name>${esc(tplOf(wiz.tpl).name)}</b></div><div><small>配色</small><b>${wiz.theme?esc(themeOf(wiz.theme).name):'模板原配色'}</b></div><div><small>模块</small><b><span data-w-count>${createProject(wiz.tpl).blocks.length}</span> 个</b></div></div>${ctx.draftEdited()?`<p class="nv-note">${g('spark')}当前草稿「${esc(ctx.getProject().name)}」会被新页面替换。旧的会自动留底，在「我的项目」里随时找回。</p>`:''}</div>`;
   body=`<div class="nv-w-body nv-w-split">${side}<div class="nv-w-preview">${chrome(`<div class="nv-live" data-w-preview data-nv-live data-base="1280">${'<iframe title="生成效果实时预览" sandbox="allow-scripts" referrerpolicy="no-referrer" tabindex="-1"></iframe>'.repeat(2)}<span class="nv-live-shimmer" aria-hidden="true"></span></div>`,wiz.name.trim()||tplOf(wiz.tpl).name)}<p class="nv-w-hint">${s===2?'右边是实时预览，可以滚动查看整页。':'改名字时，预览会跟着变。'}</p></div></div>`}
  const foot=`<footer class="nv-w-foot"><button type="button" class="nv-btn nv-btn-ghost" data-w="${s===1?'close':'back'}">${s===1?'以后再说':'上一步'}</button><span class="nv-w-foot-tip">${s===1?'选好后会自动进入下一步':s===2?'满意就继续，不满意换一套试试':'回车也能直接生成'}</span>${s<3?`<button type="button" class="nv-btn nv-btn-solid" data-w="next" ${canGo(s+1)?'':'disabled'}>下一步 ${g('arrow')}</button>`:`<button type="button" class="nv-btn nv-btn-glow" data-w="finish">${g('wand')}<span>生成我的网页</span></button>`}</footer>`;
  wizDialog.dataset.step=s;wizDialog.innerHTML=`<div class="nv-w-shell ${first?'':'is-switch'}">${head}${body}${foot}</div>`;
  const box=$('[data-w-preview]',wizDialog);if(box){fit.observe(box);refreshPreview()}}
 function finish(){if(!wiz?.tpl)return;const p=wizProject(),name=p.name;closeWizard();const kept=ctx.startProject(p);celebrate();ctx.toast(`「${name}」已生成！双击任意文字就能修改。${kept?'旧草稿留在「我的项目」里。':''}`)}
 function celebrate(){if(reduced())return;const layer=document.createElement('div');layer.className='nv-burst';layer.setAttribute('aria-hidden','true');layer.innerHTML=Array.from({length:26},(_,i)=>`<i style="--a:${(i*360/26).toFixed(1)}deg;--d:${120+((i*53)%140)}px;--h:${(i*37)%360};--t:${(i%5)*40}ms"></i>`).join('')+'<b>✳</b>';document.body.append(layer);setTimeout(()=>layer.remove(),1600)}

 // ---------- builder tour ----------
 const seen=()=>{try{return localStorage.getItem(TOUR_KEY)==='done'}catch{return true}};
 const markSeen=()=>{try{localStorage.setItem(TOUR_KEY,'done')}catch{}};
 const TOUR=[
  ['.studio-left','layers','① 图层：页面由一块块「模块」叠成','拖动 ⋮⋮ 调整顺序；切到「组件」可以添加新模块，切到「模板」能整页换掉。'],
  ['.studio-stage','pointer','② 画布：所见即所得','单击选中一个模块，双击文字直接修改。选中后还能拖动、缩放、旋转里面任何元素。'],
  ['.studio-right','palette','③ 检查器：精细调整','「内容」改文案和按钮去向，「样式」改颜色背景，「动效」加入场动画，「页面」管全局字体和主题。'],
  ['.nv-dock','spark','④ 一键换风格','点一个色点，整页配色立刻换掉；点骰子随机试试手气。不喜欢就按 Ctrl+Z。'],
  ['[data-action="project-code"]','download','⑤ 做完了？导出网页','点这里下载网页。它会先提醒你哪些示例文字还没改，再告诉你怎么放到网上。']];
 function startTour(){if(ctx.view()!=='builder'){ctx.navigate('builder');setTimeout(startTour,500);return}endTour(false);tour={i:0,layer:document.createElement('div')};tour.layer.className='nv-tour';tour.layer.innerHTML='<div class="nv-tour-spot"></div><div class="nv-tour-pop" role="dialog" aria-modal="false" aria-labelledby="nv-tour-title"></div>';document.body.append(tour.layer);
  tour.layer.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;const a=b.dataset.t;if(a==='next')tourStep(tour.i+1);else if(a==='prev')tourStep(tour.i-1);else endTour(true)});
  addEventListener('resize',placeTour);addEventListener('scroll',placeTour,true);addEventListener('keydown',tourKeys,true);tourStep(0)}
 function tourKeys(e){if(!tour)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();endTour(true)}else if(e.key==='ArrowRight'){e.preventDefault();tourStep(tour.i+1)}else if(e.key==='ArrowLeft'){e.preventDefault();tourStep(tour.i-1)}}
 function tourStep(i){if(!tour)return;const steps=TOUR.filter(s=>{const t=$(s[0]);return t&&t.getClientRects().length});if(i>=steps.length){endTour(true);ctx.toast('引导完成！想再看一遍，点画布下方的「？」。');return}tour.i=Math.max(0,i);tour.steps=steps;const [,ic,title,text]=steps[tour.i];
  $('.nv-tour-pop',tour.layer).innerHTML=`<span class="nv-tour-icon">${g(ic)}</span><h3 id="nv-tour-title">${title}</h3><p>${ctx.keys(text)}</p><div class="nv-tour-foot"><span class="nv-tour-dots">${steps.map((_,k)=>`<i class="${k===tour.i?'on':''}"></i>`).join('')}</span><button type="button" class="nv-btn nv-btn-ghost nv-btn-sm" data-t="skip">跳过</button>${tour.i?'<button type="button" class="nv-btn nv-btn-ghost nv-btn-sm" data-t="prev">上一步</button>':''}<button type="button" class="nv-btn nv-btn-solid nv-btn-sm" data-t="next">${tour.i===steps.length-1?'开始创作':'下一步'}</button></div>`;
  // On small screens the panels are stacked, so bring the one being explained into view first.
  const target=$(steps[tour.i][0]),box=target.getBoundingClientRect();if(box.bottom>innerHeight||box.top<0)target.scrollIntoView({block:box.height>innerHeight*.6?'start':'center',behavior:'auto'});placeTour();$('[data-t="next"]',tour.layer)?.focus({preventScroll:true})}
 function placeTour(){if(!tour?.steps)return;const t=$(tour.steps[tour.i][0]);if(!t){endTour(true);return}const r=t.getBoundingClientRect(),pad=8,spot=$('.nv-tour-spot',tour.layer),pop=$('.nv-tour-pop',tour.layer);
  const x=Math.max(6,r.left-pad),y=Math.max(6,r.top-pad),w=Math.max(0,Math.min(innerWidth-6,r.right+pad)-x),h=Math.max(0,Math.min(innerHeight-6,r.bottom+pad)-y);Object.assign(spot.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
  const pw=Math.min(340,innerWidth-24),ph=pop.offsetHeight||200;let px,py;const room={right:innerWidth-(x+w),left:x,bottom:innerHeight-(y+h),top:y};
  if(room.right>pw+24){px=x+w+16;py=y+Math.min(40,h/2-ph/2)}else if(room.left>pw+24){px=x-pw-16;py=y+Math.min(40,h/2-ph/2)}else if(room.bottom>ph+24){px=x+w/2-pw/2;py=y+h+16}else if(room.top>ph+24){px=x+w/2-pw/2;py=y-ph-16}else{px=x+w/2-pw/2;py=y+h-ph-16}
  Object.assign(pop.style,{width:pw+'px',left:Math.max(12,Math.min(innerWidth-pw-12,px))+'px',top:Math.max(12,Math.min(innerHeight-ph-12,py))+'px'})}
 function endTour(done){if(!tour)return;tour.layer.remove();tour=null;removeEventListener('resize',placeTour);removeEventListener('scroll',placeTour,true);removeEventListener('keydown',tourKeys,true);if(done)markSeen()}

 // ---------- builder: one-click style dock ----------
 let dockOpen=(()=>{try{return localStorage.getItem(DOCK_KEY)!=='closed'}catch{return true}})();
 function afterBuilder(){const stage=$('.studio-stage');if(!stage)return;let dock=$('.nv-dock',stage);if(!dock){dock=document.createElement('div');dock.className='nv-dock';dock.setAttribute('role','toolbar');dock.setAttribute('aria-label','一键换风格');stage.append(dock);
   dock.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.dockTheme){ctx.applyTheme(b.dataset.dockTheme);syncDock()}else if(b.dataset.dock==='dice'){const cur=ctx.getProject().theme?.id,pool=THEMES.filter(t=>t.id!==cur),t=pool[Math.floor(Math.random()*pool.length)];b.classList.remove('is-roll');void b.offsetWidth;b.classList.add('is-roll');ctx.applyTheme(t.id,true);syncDock()}else if(b.dataset.dock==='toggle'){dockOpen=!dockOpen;try{localStorage.setItem(DOCK_KEY,dockOpen?'open':'closed')}catch{}syncDock()}else if(b.dataset.dock==='tour')startTour()})}
  syncDock();if(!seen()&&!tour&&!pendingTour){pendingTour=setTimeout(()=>{pendingTour=0;if(!seen()&&!tour&&ctx.view()==='builder'&&!document.querySelector('dialog[open]'))startTour()},1100)}}
 function syncDock(){const dock=$('.nv-dock');if(!dock)return;const cur=ctx.getProject().theme?.id;dock.classList.toggle('is-min',!dockOpen);
  dock.innerHTML=dockOpen?`<span class="nv-dock-label">${g('palette')}换风格</span><div class="nv-dock-dots">${THEMES.map(t=>`<button type="button" class="nv-tdot" data-dock-theme="${t.id}" style="${dot(t)}" aria-pressed="${cur===t.id}" title="${esc(t.name)}" aria-label="换成「${esc(t.name)}」配色"></button>`).join('')}</div><button type="button" class="nv-dock-btn" data-dock="dice" title="随机换一套配色" aria-label="随机换一套配色">${g('dice')}</button><button type="button" class="nv-dock-btn" data-dock="tour" title="新手引导" aria-label="重新看新手引导">?</button><button type="button" class="nv-dock-btn" data-dock="toggle" title="收起" aria-label="收起换风格工具条">${g('minus')}</button>`
   :`<button type="button" class="nv-dock-open" data-dock="toggle" aria-label="展开换风格工具条">${g('palette')}<span>换风格</span></button>`}

 // ---------- export: download first, then what to fix and how to go live ----------
 const KINDS=[['contact','联系方式还是示例的','访客会联系不上你。'],['form','表单还收不到留言','选中表单，在右侧「内容」里填上收件邮箱。'],['link','链接指向的模块已经不在了','重新选一下「点击后去哪」。'],['sample','还留着示例文字','双击画布上的文字就能改。'],['demo','只作展示的模块','看起来能点，但不会真的登录、下单或预约。']];
 const HOSTS=[
  ['Netlify Drop','最快，不用注册','https://app.netlify.com/drop',['下载 index.html，放进一个新建的文件夹','打开 Netlify Drop，把整个文件夹拖进去','等几秒就会得到网址；没登录时网址带临时密码，注册认领后才对所有人公开']],
  ['GitHub Pages','免费长期托管，要有 GitHub 账号','https://docs.github.com/zh/pages/getting-started-with-github-pages/creating-a-github-pages-site',['新建一个公开仓库，把 index.html 上传到最外层','进入仓库的 Settings → Pages，Source 选「Deploy from a branch」','选好分支和 /(root) 后保存，最多等 10 分钟就能打开']]];
 const sizeText=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
 function checkHTML(state){if(!state.current)return '';const p=ctx.getProject();if(!p.blocks.some(b=>!b.hidden))return `<section class="nv-check"><h3>${g('alert')}页面还是空的</h3><p class="nv-check-ok">先从左侧「组件」拖一个模块进来，再导出。</p></section>`;
  const issues=publishCheck(p),rows=KINDS.map(k=>[k,issues.filter(x=>x.kind===k[0])]).filter(x=>x[1].length);
  return `<section class="nv-check" aria-labelledby="nv-check-title"><h3 id="nv-check-title">${g(rows.length?'alert':'check')}${rows.length?'上线前，再看一眼':'可以上线了'}</h3>${rows.length?`<p class="nv-check-tip">点模块名，直接跳过去改。不改也能下载。</p><ul>${rows.map(([[kind,title,tip],list])=>`<li data-kind="${kind}"><b>${title}</b><small>${tip}</small><div>${list.map(x=>`<button type="button" class="nv-chip" data-nova="fix" data-uid="${esc(x.uid)}" title="${esc(x.text)}">${esc(x.name)}</button>`).join('')}</div></li>`).join('')}</ul>`:'<p class="nv-check-ok">示例文字、联系方式、表单和链接都检查过了。</p>'}</section>`}
 function exportHTML(state,file){const size=new Blob([state.files.full]).size;
  return `<div class="nv-export"><div class="nv-export-view"><div class="nv-export-bar"><span>成品预览 · 可以滚动、点按钮</span><div role="group" aria-label="预览尺寸">${[['desktop','电脑'],['phone','手机']].map(([v,l])=>`<button type="button" data-nova="export-device" data-v="${v}" aria-pressed="${v==='desktop'}">${g(v)}${l}</button>`).join('')}</div></div>${chrome(`<div class="nv-live" data-nv-export data-base="1280"><iframe title="成品预览" sandbox="allow-scripts" referrerpolicy="no-referrer"></iframe><span class="nv-live-shimmer" aria-hidden="true"></span></div>`,file)}</div>
  <div class="nv-export-side"><section class="nv-export-get"><button type="button" class="nv-btn nv-btn-glow" data-action="download-full">${g('download')}<span>下载网页</span></button><p><b>${esc(file)}</b><small>${sizeText(size)} · 图片和动效都在里面，双击就能打开</small></p></section>
  ${checkHTML(state)}
  <section class="nv-publish" aria-labelledby="nv-publish-title"><h3 id="nv-publish-title">${g('globe')}放到网上，发给别人看</h3><p class="nv-check-tip">网站的首页文件要叫 index.html，这里可以直接下载改好名的。</p><button type="button" class="nv-btn nv-btn-ghost nv-btn-sm" data-action="download-index">${g('download')}下载 index.html</button>${HOSTS.map(([name,tip,url,steps],i)=>`<details name="nv-host" ${i?'':'open'}><summary><b>${name}</b><small>${tip}</small></summary><ol>${steps.map(x=>`<li>${x}</li>`).join('')}</ol><a href="${url}" target="_blank" rel="noopener noreferrer">${i?'查看官方步骤':'打开 Netlify Drop'}${g('out')}</a></details>`).join('')}</section></div></div>`}
 function mountExport(root,state){const box=$('[data-nv-export]',root),f=$('iframe',box);fit.observe(box);f.addEventListener('load',()=>box.classList.add('is-ready'),{once:true});f.srcdoc=sandboxDocument(state.files.full)}
 function showPublish(){const s=$('.nv-publish');if(!s)return;s.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'nearest'});s.classList.remove('is-hot');void s.offsetWidth;s.classList.add('is-hot')}

 // ---------- shared listeners ----------
 document.addEventListener('click',e=>{const b=e.target.closest('[data-nova]');if(!b)return;const a=b.dataset.nova;
  if(a==='wizard'||a==='tour'||a==='wizard-tpl')document.querySelectorAll('dialog[open]').forEach(d=>{if(d!==wizDialog)d.close()});
  if(a==='wizard')openWizard();else if(a==='wizard-tpl')openWizard({tpl:b.dataset.id,step:2});else if(a==='tour')startTour();else if(a==='fix')ctx.fixBlock(b.dataset.uid);else if(a==='export-device'){const box=$('[data-nv-export]');box.dataset.base=b.dataset.v==='phone'?'390':'1280';box.closest('.nv-export-view').dataset.device=b.dataset.v;$$('[data-nova="export-device"]').forEach(x=>x.setAttribute('aria-pressed',x===b));fit.unobserve(box);fit.observe(box)}else if(a==='scroll-showcase')$('#nv-showcase')?.scrollIntoView({behavior:reduced()?'auto':'smooth',block:'start'})});
 // A soft spotlight follows the pointer across any card marked data-nv-glow.
 document.addEventListener('pointermove',e=>{const c=e.target.closest?.('[data-nv-glow],.design-card,.case-card,.theme-card,.recipe-card,.project-card');if(!c)return;const r=c.getBoundingClientRect();c.style.setProperty('--gx',`${e.clientX-r.left}px`);c.style.setProperty('--gy',`${e.clientY-r.top}px`)},{passive:true});

 return {renderHome,openWizard,startTour,exportHTML,mountExport,showPublish,afterBuilder,syncDock,leave:()=>{clearInterval(deckTimer);clearTimeout(pendingTour);pendingTour=0;endTour(false)}};
}
