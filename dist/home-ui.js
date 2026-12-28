import {THEMES,TEMPLATES,esc,createProject,generateDocument,sandboxDocument} from './engine.js';
import {publishCheck} from './session-model.js';
import {icon,reducedMotion,roomOf,spineStyle,themeSpines} from './shell-ui.js';

// Home is one room: a sheet on the wall, a quiet tone of its colour on the walls, and the edges of every other sheet along the floor.
// Picking a sheet, naming it and opening it in the studio all happen in place. The guide and the export pane live here too.

const TOUR_KEY='design-atlas.tour.v5';
export const GOALS=[
 {id:'me',name:'个人主页',names:['我的小站','我的主页','一人工作室'],tpls:['personal-index','digital-garden','minimal-maker']},
 {id:'card',name:'链接名片',names:['我的名片','我的小站','都在这里'],tpls:['link-in-bio','minimal-maker']},
 {id:'works',name:'作品集',names:['我的作品集','作品间','窗边的镜头'],tpls:['photographer','portfolio','editorial-studio']},
 {id:'product',name:'产品',names:['Nova','Orbit','Lumen'],tpls:['glass-app','ai-launch','maker-product','saas','analytics','dev-tool','product-doc','workspace']},
 {id:'shop',name:'小店',names:['山茶小铺','Moss & Co.','慢生活'],tpls:['boutique','wellness']},
 {id:'event',name:'活动',names:['2027 设计周','Live Tour','新品发布会'],tpls:['launch-event','music-artist']},
 {id:'blog',name:'博客',names:['周末手记','Field Notes','慢慢写'],tpls:['travel-journal','magazine','digital-garden']},
 {id:'team',name:'工作室',names:['Nova','半山设计','Orbit'],tpls:['creative-agency','motion-studio','studio']}
].map(x=>({...x,tpls:x.tpls.filter(id=>TEMPLATES.some(t=>t.id===id))}));
// Neighbouring sheets differ in colour, so turning one always repaints the room.
const ORDER=['boutique','creative-agency','glass-app','photographer','motion-studio','launch-event','maker-product','portfolio','wellness','ai-launch','magazine','music-artist','studio','analytics','minimal-maker','workspace','travel-journal','dev-tool','digital-garden','link-in-bio','editorial-studio','product-doc','personal-index','saas'];
const SHEETS=[...ORDER.filter(id=>TEMPLATES.some(t=>t.id===id)),...TEMPLATES.map(t=>t.id).filter(id=>!ORDER.includes(id))];
const tplOf=id=>TEMPLATES.find(t=>t.id===id),themeOf=id=>THEMES.find(t=>t.id===id);

// Replace the placeholder brand everywhere a visitor would read it first.
export function personalize(p,name){const n=String(name||'').trim().slice(0,40);if(!n)return p;p.name=n;for(const b of p.blocks){if(['navbar','footer','footer-giant','profile'].includes(b.type))b.props.title=n;else if(b.type==='intro-index')b.props.title=`你好，这里是${/^[\w]/.test(n)?' ':''}${n}。`}return p}
export function buildProject({tpl,theme,name}){const p=createProject(tpl);if(theme){const t=themeOf(theme);if(t)p.theme={...t}}return personalize(p,name)}

export function createHomeUI(ctx){
 const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
 const room={goal:'all',at:'',step:'pick',theme:'',name:''};
 let el=null,redraw=0,tour=null,pendingTour=0;

 // ---------- the room ----------
 const sheets=()=>[...(ctx.hasDraft()?['draft']:[]),...SHEETS];
 const inGoal=id=>room.goal==='all'||id==='draft'||GOALS.find(g=>g.id===room.goal)?.tpls.includes(id);
 const themeAt=id=>id==='draft'?ctx.getProject().theme:themeOf(room.step==='name'&&room.theme||tplOf(id).theme)||THEMES[0];
 const projectAt=id=>id==='draft'?ctx.getProject():room.step==='name'?buildProject({tpl:id,theme:room.theme,name:room.name}):createProject(id);
 const nameAt=id=>id==='draft'?ctx.getProject().name:tplOf(id).name;
 function paint(){const t=themeAt(room.at),r=roomOf(t),s=document.documentElement.style;s.setProperty('--room-soft',r.soft);s.setProperty('--room-deep',r.deep);const spine=el&&$(`.rail [data-id="${room.at}"]`,el);if(spine)spine.style.cssText=spineStyle(t)}
 function sideHTML(){const id=room.at,draft=id==='draft',p=ctx.getProject();
  if(room.step==='name'){const goal=GOALS.find(g=>g.id===room.goal)||GOALS.find(g=>g.tpls.includes(id))||GOALS[0];
   return `<h1>叫它什么？</h1><p class="room-lead">名字会出现在导航栏、页脚和浏览器标签上。先随便起，之后都能改。</p>
   <label class="room-name"><span class="sr-only">网站名称</span><input id="room-name" maxlength="40" autocomplete="off" placeholder="${esc(goal.names[0])}" value="${esc(room.name)}"></label>
   <div class="goals" role="group" aria-label="名字建议">${goal.names.map(n=>`<button type="button" data-room="suggest" data-v="${esc(n)}">${esc(n)}</button>`).join('')}</div>
   <div class="room-now"><h2>配色 <span data-room-theme>${esc(themeAt(id).name)}</span></h2>${themeSpines(themeAt(id).id,'data-room-pick')}</div>
   <div class="room-acts"><button type="button" class="btn big solid" data-room="start">开始编辑${icon('arrow')}</button><button type="button" class="btn big line" data-room="back">换一张</button></div>
   ${ctx.draftEdited()?`<p class="room-note">「${esc(p.name)}」会留底，在「项目」里随时找回。</p>`:''}`}
  const kept=ctx.recentCount();
  return `<h1>${draft?`接着做<br><span class="room-draft">${esc(p.name)}</span>`:'挑一张，<br>改成你的。'}</h1>
   <p class="room-lead">${draft?`${p.blocks.length} 个模块，已自动保存在这个浏览器。想换个方向，往后翻。`:`${TEMPLATES.length} 张整页模板，双击改字就能用。不用注册，也不用写代码。`}</p>
   <div class="goals" role="group" aria-label="想做什么网站">${[{id:'all',name:'全部'},...GOALS].map(g=>`<button type="button" data-room="goal" data-id="${g.id}" aria-pressed="${room.goal===g.id}">${g.name}</button>`).join('')}</div>
   <div class="room-now" aria-live="polite">${draft?(kept?`<button type="button" class="room-link" data-view="projects">还有 ${kept} 份被替换的草稿可以找回${icon('arrow')}</button>`:''):`<h2>${esc(tplOf(id).name)}</h2><p>${esc(tplOf(id).description)}</p>`}</div>
   <div class="room-acts">${draft?`<button type="button" class="btn big solid" data-room="continue">继续编辑${icon('arrow')}</button><button type="button" class="btn big line" data-action="project-code">导出网页</button>`:`<button type="button" class="btn big solid" data-room="use">用这张开始${icon('arrow')}</button><button type="button" class="btn big line" data-preview="${esc(id)}" data-kind="template">看大图</button>`}</div>`}
 function railHTML(){const all=sheets();return `<button type="button" class="ic" data-room="prev" aria-label="上一张">${icon('back')}</button><div class="rail" role="group" aria-label="全部模板">${all.map(id=>`<button type="button" class="spine" data-room="go" data-id="${id}" style="${spineStyle(id==='draft'?ctx.getProject().theme:themeOf(tplOf(id).theme))}" aria-label="${esc(id==='draft'?'你的作品：'+nameAt(id):nameAt(id))}" title="${esc(nameAt(id))}">${id==='draft'?icon('edit'):''}</button>`).join('')}</div><button type="button" class="ic" data-room="next" aria-label="下一张">${icon('arrow')}</button>`}
 function renderHome(){const all=sheets();if(!all.includes(room.at)||room.fresh!==false&&ctx.hasDraft())room.at=all[0];room.fresh=false;room.step='pick';const warning=ctx.warning();
  ctx.root.innerHTML=`<section class="room" data-step="pick">${warning?`<p class="warn">${esc(warning)}</p>`:''}<div class="room-side"></div><div class="room-stage"><div class="sheet" data-room-sheet></div></div><div class="room-rail">${railHTML()}</div></section>`;
  el=$('.room',ctx.root);fit.observe($('[data-room-sheet]',el));side();sync();draw(0)}
 function side(){el.dataset.step=room.step;$('.room-side',el).innerHTML=sideHTML()}
 function sync(){paint();$$('.rail .spine',el).forEach(b=>{const on=b.dataset.id===room.at;b.setAttribute('aria-current',on?'true':'false');b.classList.toggle('off',!inGoal(b.dataset.id));if(on){const rail=b.parentElement;rail.scrollTo({left:b.offsetLeft-rail.clientWidth/2,behavior:reducedMotion()?'auto':'smooth'})}})}
 // The sheet is live: it scrolls and its buttons answer. Each turn builds a new frame and slides it over the old one.
 const fit=new ResizeObserver(list=>{for(const {target:b} of list){const w=b.clientWidth,h=b.clientHeight,base=Number(b.dataset.base)||(innerWidth<760?390:1280);if(!w)continue;b.style.setProperty('--s',w/base);b.style.setProperty('--b',base+'px');b.style.setProperty('--h',Math.ceil(h/(w/base))+'px')}});
 function draw(dir=0){const box=$('[data-room-sheet]',el);if(!box)return;const f=document.createElement('iframe');f.title=nameAt(room.at)+'，可以滚动查看';f.setAttribute('sandbox','allow-scripts');f.setAttribute('referrerpolicy','no-referrer');f.dataset.dir=dir;f.srcdoc=generateDocument(projectAt(room.at));f.addEventListener('load',()=>{if(!f.isConnected)return;requestAnimationFrame(()=>f.classList.add('on'));setTimeout(()=>{$$('iframe',box).forEach(x=>{if(x!==f&&x.compareDocumentPosition(f)&Node.DOCUMENT_POSITION_FOLLOWING)x.remove()})},reducedMotion()?0:650)},{once:true});box.append(f)}
 function go(id,dir){if(!id||id===room.at)return;const all=sheets();dir??=Math.sign(all.indexOf(id)-all.indexOf(room.at));if(room.theme){room.theme='';paint()}room.at=id;if(room.step==='name'&&id==='draft')room.step='pick';side();sync();draw(dir)}
 function step(n){const list=sheets().filter(inGoal),i=list.indexOf(room.at);go(list[(i<0?0:i+n+list.length)%list.length],n)}
 function start(){const p=buildProject({tpl:room.at,theme:room.theme,name:room.name||''}),name=p.name;room.fresh=true;ctx.enter(()=>{const kept=ctx.startProject(p);ctx.toast(`「${name}」准备好了，双击文字就能改。${kept?'上一份草稿留在「项目」里。':''}`)})}
 function pickTemplate(id,theme=''){room.goal='all';room.at=id;if(ctx.view()!=='home'){room.fresh=false;ctx.navigate('home')}room.step='name';room.theme=theme===tplOf(id).theme?'':theme;side();sync();draw(1);$('#room-name')?.focus({preventScroll:true})}
 document.addEventListener('click',e=>{const pick=e.target.closest('[data-room-pick]');if(pick&&el?.isConnected){room.theme=pick.dataset.roomPick;$$('[data-room-pick]',el).forEach(b=>b.setAttribute('aria-pressed',b===pick));$('[data-room-theme]',el).textContent=themeOf(room.theme).name;paint();later(0);return}
  const b=e.target.closest('[data-room]');if(!b||!el?.isConnected)return;const a=b.dataset.room;
  if(a==='go')go(b.dataset.id);else if(a==='prev')step(-1);else if(a==='next')step(1);
  else if(a==='goal'){room.goal=b.dataset.id;const list=sheets().filter(id=>inGoal(id)&&id!=='draft');if(room.goal!=='all'&&!list.includes(room.at))go(list[0],1);else{side();sync()}$(`[data-room=goal][data-id="${room.goal}"]`,el)?.focus({preventScroll:true})}
  else if(a==='use'){room.step='name';room.theme='';side();$('#room-name',el)?.focus({preventScroll:true})}
  else if(a==='back'){const changed=room.theme||room.name;room.step='pick';room.theme='';side();sync();if(changed)draw(-1)}
  else if(a==='suggest'){room.name=b.dataset.v;$('#room-name',el).value=room.name;later(0)}
  else if(a==='start')start();else if(a==='continue')ctx.enter(()=>ctx.navigate('builder'))});
 const later=ms=>{clearTimeout(redraw);redraw=setTimeout(()=>{if(el?.isConnected)draw(0)},ms)};
 document.addEventListener('input',e=>{if(e.target.id==='room-name'){room.name=e.target.value;later(320)}});
 document.addEventListener('keydown',e=>{if(ctx.view()!=='home'||$('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey)return;if(e.target.id==='room-name'){if(e.key==='Enter'&&!e.isComposing){e.preventDefault();start()}return}if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}});

 // ---------- studio guide ----------
 const seen=()=>{try{return localStorage.getItem(TOUR_KEY)==='done'}catch{return true}};
 const markSeen=()=>{try{localStorage.setItem(TOUR_KEY,'done')}catch{}};
 const TOUR=[
  ['.studio-stage','双击文字就能改','单击选中一块，再点里面的元素可以拖动、缩放。改错了按 Ctrl+Z。'],
  ['.studio-left','页面从上到下排在这里','拖动换顺序，点「添加」放进新的模块。点最上面的「整个页面」，改全局字体和颜色。'],
  ['.studio-right','选中什么，这里就调什么','文案、图片、按钮点了去哪，都在这里。'],
  ['.studio-foot .spines','换一套配色','点一条就换，整页一起变。不喜欢再点回来。'],
  ['.studio-bar [data-action="project-code"]','做完了，从这里导出','会先提醒你哪些示例内容还没改，再告诉你怎么放到网上。']];
 function startTour(){if(ctx.view()!=='builder'){ctx.navigate('builder');setTimeout(startTour,500);return}endTour(false);tour={i:0,layer:document.createElement('div')};tour.layer.className='tour';tour.layer.innerHTML='<div class="tour-spot"></div><div class="tour-pop" role="dialog" aria-modal="false" aria-labelledby="tour-title"></div>';document.body.append(tour.layer);
  tour.layer.addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;const a=b.dataset.t;if(a==='next')tourStep(tour.i+1);else if(a==='prev')tourStep(tour.i-1);else endTour(true)});
  addEventListener('resize',placeTour);addEventListener('scroll',placeTour,true);addEventListener('keydown',tourKeys,true);tourStep(0)}
 function tourKeys(e){if(!tour)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();endTour(true)}else if(e.key==='ArrowRight'){e.preventDefault();tourStep(tour.i+1)}else if(e.key==='ArrowLeft'){e.preventDefault();tourStep(tour.i-1)}}
 function tourStep(i){if(!tour)return;const steps=TOUR.filter(s=>{const t=$(s[0]);return t&&t.getClientRects().length&&getComputedStyle(t).visibility!=='hidden'});if(i>=steps.length){endTour(true);return}tour.i=Math.max(0,i);tour.steps=steps;const [,title,text]=steps[tour.i];
  $('.tour-pop',tour.layer).innerHTML=`<h3 id="tour-title">${title}</h3><p>${ctx.keys(text)}</p><div class="tour-foot"><span>${tour.i+1} / ${steps.length}</span><button type="button" class="btn quiet" data-t="skip">跳过</button><button type="button" class="btn solid" data-t="next">${tour.i===steps.length-1?'开始编辑':'下一步'}</button></div>`;placeTour();$('[data-t="next"]',tour.layer)?.focus({preventScroll:true})}
 function placeTour(){if(!tour?.steps)return;const t=$(tour.steps[tour.i][0]);if(!t){endTour(true);return}const r=t.getBoundingClientRect(),pad=4,spot=$('.tour-spot',tour.layer),pop=$('.tour-pop',tour.layer);
  const x=Math.max(4,r.left-pad),y=Math.max(4,r.top-pad),w=Math.max(0,Math.min(innerWidth-4,r.right+pad)-x),h=Math.max(0,Math.min(innerHeight-4,r.bottom+pad)-y);Object.assign(spot.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
  const pw=Math.min(320,innerWidth-24),ph=pop.offsetHeight||180,room={right:innerWidth-(x+w),left:x,bottom:innerHeight-(y+h),top:y};let px=x+w/2-pw/2,py;
  if(room.right>pw+24){px=x+w+14;py=y+Math.min(40,h/2-ph/2)}else if(room.left>pw+24){px=x-pw-14;py=y+Math.min(40,h/2-ph/2)}else if(room.bottom>ph+24)py=y+h+14;else if(room.top>ph+24)py=y-ph-14;else py=y+h-ph-16;
  Object.assign(pop.style,{width:pw+'px',left:Math.max(12,Math.min(innerWidth-pw-12,px))+'px',top:Math.max(12,Math.min(innerHeight-ph-12,py))+'px'})}
 function endTour(done){if(!tour)return;tour.layer.remove();tour=null;removeEventListener('resize',placeTour);removeEventListener('scroll',placeTour,true);removeEventListener('keydown',tourKeys,true);if(done)markSeen()}
 function afterBuilder(){if(seen()||tour||pendingTour)return;pendingTour=setTimeout(()=>{pendingTour=0;if(!seen()&&!tour&&ctx.view()==='builder'&&!$('dialog[open]'))startTour()},1400)}

 // ---------- export: download first, then what to fix and how to go live ----------
 const KINDS=[['contact','联系方式还是示例的','访客会联系不上你。'],['form','表单还收不到留言','选中表单，在右侧「内容」里填上收件邮箱。'],['link','有链接还没设置好','选中它，重新选一下「点击后去哪」。'],['font','有字体只装在你的电脑上','没装这款字体的访客，会看到相近的系统字体。把字体文件传上来，就会一起打包进网页。'],['sample','还留着示例文字','双击画布上的文字就能改。'],['demo','只作展示的模块','看起来能点，但不会真的登录、下单或预约。']];
 const HOSTS=[
  ['Netlify Drop','最快，不用注册','https://app.netlify.com/drop',['下载 index.html，放进一个新建的文件夹','打开 Netlify Drop，把整个文件夹拖进去','等几秒就会得到网址；没登录时网址带临时密码，注册认领后才对所有人公开']],
  ['GitHub Pages','免费长期托管，要有 GitHub 账号','https://docs.github.com/zh/pages/getting-started-with-github-pages/creating-a-github-pages-site',['新建一个公开仓库，把 index.html 上传到最外层','进入仓库的 Settings → Pages，Source 选「Deploy from a branch」','选好分支和 /(root) 后保存，最多等 10 分钟就能打开']]];
 const sizeText=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';
 function checkHTML(state){if(!state.current)return '';const p=ctx.getProject();if(!p.blocks.some(b=>!b.hidden))return `<section><h3>页面还是空的</h3><p>先添加一个模块，再导出。</p></section>`;
  const issues=publishCheck(p),rows=KINDS.map(k=>[k,issues.filter((x,i)=>x.kind===k[0]&&issues.findIndex(y=>y.kind===x.kind&&y.uid===x.uid)===i)]).filter(x=>x[1].length);
  return `<section class="check" aria-labelledby="check-title"><h3 id="check-title">${rows.length?'上线前，再看一眼':'可以上线了'}</h3>${rows.length?`<p>点名字直接跳过去改。不改也能下载。</p><ul>${rows.map(([[kind,title,tip],list])=>`<li data-kind="${kind}"><b>${title}</b><small>${tip}</small><div class="chips">${list.map(x=>`<button type="button" data-export="fix" data-uid="${esc(x.uid)}" title="${esc(x.text)}">${esc(x.name)}</button>`).join('')}</div></li>`).join('')}</ul>`:'<p>示例文字、联系方式、表单和链接都检查过了。</p>'}</section>`}
 function exportHTML(state,file){const size=new Blob([state.files.full]).size;
  return `<div class="export"><div class="export-view" data-device="desktop"><div class="seg" role="group" aria-label="预览尺寸">${[['desktop','电脑'],['mobile','手机']].map(([v,l])=>`<button type="button" data-export="device" data-v="${v}" aria-pressed="${v==='desktop'}">${l}</button>`).join('')}</div><div class="export-stage"><div class="sheet" data-export-sheet data-base="1280"></div></div></div>
  <div class="export-side"><section><button type="button" class="btn big solid wide" data-action="download-full">${icon('download')}下载网页</button><p>${esc(file)}，${sizeText(size)}。图片和动效都在里面，双击就能打开。</p></section>
  ${checkHTML(state)}
  <section class="publish" aria-labelledby="publish-title"><h3 id="publish-title">放到网上，发给别人看</h3><p>网站的首页文件要叫 index.html，这里可以直接下载改好名的。</p><button type="button" class="btn" data-action="download-index">${icon('download')}下载 index.html</button>${HOSTS.map(([name,tip,url,steps],i)=>`<details name="host" ${i?'':'open'}><summary><b>${name}</b><small>${tip}</small></summary><ol>${steps.map(x=>`<li>${x}</li>`).join('')}</ol><a class="link" href="${url}" target="_blank" rel="noopener noreferrer">${i?'查看官方步骤':'打开 Netlify Drop'}${icon('external')}</a></details>`).join('')}</section></div></div>`}
 function mountExport(root,state){const box=$('[data-export-sheet]',root),f=document.createElement('iframe');f.title='成品预览';f.setAttribute('sandbox','allow-scripts');f.setAttribute('referrerpolicy','no-referrer');f.srcdoc=sandboxDocument(state.files.full);f.addEventListener('load',()=>f.classList.add('on'),{once:true});box.append(f);fit.observe(box)}
 function showPublish(){$('.publish')?.scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'nearest'})}
 document.addEventListener('click',e=>{const b=e.target.closest('[data-export]');if(!b)return;if(b.dataset.export==='fix')ctx.fixBlock(b.dataset.uid);else{const box=$('[data-export-sheet]'),v=b.dataset.v;box.dataset.base=v==='mobile'?'390':'1280';box.closest('.export-view').dataset.device=v;$$('[data-export="device"]').forEach(x=>x.setAttribute('aria-pressed',x===b));fit.unobserve(box);fit.observe(box)}});

 return {renderHome,pickTemplate,startTour,exportHTML,mountExport,showPublish,afterBuilder,endTour(){clearTimeout(pendingTour);pendingTour=0;endTour(false)},leave(){clearTimeout(redraw);room.fresh=true}};
}
