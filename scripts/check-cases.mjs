import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Script} from 'node:vm';
import {BLOCKS,THEMES,TEMPLATES,createProject,createBlock,validateProject,generateDocument} from '../dist/engine.js';
import {EXTRA_BLOCKS} from '../dist/pattern-engine.js';
import {RECIPES,CASE_TYPES,LIBRARY_TYPES,CASE_PACK_KIND,emptyCasePack,validateRecipe,validateCase,validateCasePack,mergeCasePacks,filterCases,recipePlan,publicURL} from '../dist/case-model.js';
import {backupUnreadablePack} from '../dist/case-ui.js';
import {LANGS,MORE,readSources,filterSources} from '../dist/source-model.js';
let assertions=0;const check=(v,m)=>{assert.ok(v,m);assertions++},reject=(fn,m)=>{assert.throws(fn,undefined,m);assertions++};
const registry={blocks:BLOCKS,themes:THEMES};
const catalog=JSON.parse(await readFile(new URL('../dist/data/site-cases.json',import.meta.url)));
const cases=catalog.cases.map(c=>validateCase(c,registry,RECIPES));
check(cases.length>=110,'substantial catalog expansion');
check(new Set(cases.map(c=>c.id)).size===cases.length,'unique case IDs');
check(new Set(cases.map(c=>new URL(c.url).hostname.replace(/^www\./,''))).size===cases.length,'distinct website origins');
check(cases.filter(c=>c.type==='产品页').length>=35,'product coverage');
check(cases.every(c=>c.takeaways.length>=3&&c.evidence.checkedAt),'traceable, useful per-case notes');
for(const r of RECIPES){const recipe=validateRecipe(r,registry),base=createProject();base.customCSS='/* preserved */';const frozen=JSON.stringify(base);for(const mode of ['theme','append','replace']){const plan=recipePlan(base,recipe,mode,registry);check(JSON.stringify(base)===frozen,'plan must not mutate original '+mode);check(plan.existingBlocks.length===(mode==='replace'?0:base.blocks.length),'existing blocks '+mode);check(plan.newBlocks.length===(mode==='theme'?0:r.blocks.length),'new blocks '+mode);if(mode!=='replace')check(plan.existingBlocks[0].uid===base.blocks[0].uid,'existing UID preserved');if(mode==='append')check(plan.theme.id===base.theme.id&&plan.customCSS===base.customCSS,'append keeps current theme and CSS');}}
const full=createProject();full.blocks=Array.from({length:99},()=>createBlock('quote'));reject(()=>recipePlan(full,RECIPES[0],'append',registry),'100 block cap');
const custom={...RECIPES[0],id:'user-recipe',theme:{...THEMES[0],accent:'#654321'},blocks:[{type:'intro-index',props:{title:'',items:'一|<script>alert(1)</script>\n二|safe'}}]};
const sample={...cases[0],id:'user-case',recipe:custom.id};
const pack={kind:CASE_PACK_KIND,schemaVersion:1,cases:[sample],recipes:[custom],user:{notes:{[cases[0].id]:'属于我的笔记'},favorites:[cases[0].id]}};
const round=validateCasePack(JSON.parse(JSON.stringify(pack)),registry);
check(round.recipes[0].theme.accent==='#654321','custom color survives round trip');
check(round.recipes[0].blocks[0].props.title==='','empty editable properties survive');
check(round.user.notes[cases[0].id]==='属于我的笔记','learning notes survive');
check(round.cases[0].evidence.level==='user-added','import cannot forge verified evidence');
const incoming=structuredClone(round);incoming.cases[0].name='Collision';incoming.user.notes[cases[0].id]='Incoming';
const conflict=structuredClone(round);conflict.recipes[0].blocks=[{type:'faq',props:{}}];reject(()=>mergeCasePacks(round,conflict,registry),'conflicting recipe cannot silently change imported cases');
const merged=mergeCasePacks(round,incoming,registry);check(merged.skipped===2&&merged.pack.cases[0].name===round.cases[0].name,'collision keeps local record');check(merged.pack.user.notes[cases[0].id]==='属于我的笔记','collision keeps local note');check(mergeCasePacks(emptyCasePack(),round,registry).pack.cases.length===1,'atomic valid import');
for(const url of ['http://example.com','javascript:alert(1)','https://x:secret@example.com','https://127.1','https://0x7f000001','https://10.1.2.3','https://192.168.1.1','https://[::1]','https://localhost','https://foo.local','https://foo.internal'])reject(()=>publicURL(url),'reject unsafe/local URL '+url);
check(publicURL('https://example.com')==='https://example.com/','normalize public URL');
for(const bad of [{...pack,schemaVersion:2},{...pack,cases:[{...sample,id:'site-collision'}]},{...pack,cases:[{...sample,recipe:'missing'}]},{...pack,recipes:[{...custom,blocks:[{type:'unknown',props:{}}]}]},{...pack,recipes:[{...custom,theme:{...THEMES[0],accent:'url(https://example.com)'}}]},{...pack,recipes:[{...custom,blocks:[{type:'quote',props:{title:{}}}]}]}])reject(()=>validateCasePack(bad,registry),'invalid pack is rejected');
const selected=filterCases(cases,{type:'产品页',style:'极简',q:'产品'});check(selected.every(c=>c.type==='产品页'&&c.styles.includes('极简')),'AND facets');check(filterCases(cases,{favoriteOnly:true},[cases[0].id]).length===1,'favorite only');check(filterCases(cases,{q:'nonexistent-zzzz-123'}).length===0,'empty results');
for(const b of EXTRA_BLOCKS){const p=createProject();p.blocks=[createBlock(b.id),createBlock(b.id)];const html=generateDocument(validateProject(p)),ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);check(ids.length===new Set(ids).size,'duplicated pattern IDs '+b.id);check(!html.includes('undefined'),'pattern complete '+b.id);for(const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(match[1]);}
const escaped=createProject();escaped.blocks=[createBlock('project-index')];escaped.blocks[0].props.items='0|2026|<img src=x onerror=alert(1)>|Text';check(generateDocument(escaped).includes('&lt;img'),'pattern field escaping');
const v1={version:1,name:'Old project',theme:null,blocks:[{type:'hero-editorial',props:{title:'旧项目'},hidden:false}],customCSS:''};check(validateProject(v1).blocks[0].props.title==='旧项目','v1 and null-theme compatibility');
const memory=new Map([['design-atlas.case-pack.v2','{broken']]);const storage={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,value)};const recoveryKey=backupUnreadablePack(storage,'{broken');check(memory.get(recoveryKey)==='{broken'&&memory.get('design-atlas.case-pack.v2')==='{broken','unreadable raw data preserved before commit');check(memory.get('design-atlas.case-pack.v2.recovery.latest')===recoveryKey,'recovery backup remains discoverable');reject(()=>backupUnreadablePack({getItem:()=>'{broken',setItem:()=>{throw Error('quota')}},'{broken'),'backup failure blocks overwrite');
const offline=await readFile(new URL('../dist/offline.html',import.meta.url),'utf8');check(offline.includes('design-atlas.case-pack')&&cases.every(c=>offline.includes(c.id)),'new code and all cases embedded');
// The library holds no site that belongs to one person; what people add themselves may still use those two types.
check(cases.every(c=>LIBRARY_TYPES.includes(c.type))&&LIBRARY_TYPES.every(type=>cases.some(c=>c.type===type)),'library covers its own types and nothing personal');
for(const type of CASE_TYPES.filter(x=>!LIBRARY_TYPES.includes(x))){const mine=validateCasePack({...pack,cases:[{...sample,type}]},registry).cases;check(mine[0].type===type&&filterCases([...cases,...mine],{type}).length===1,'own entries keep the type '+type)}
const samples=JSON.stringify([BLOCKS.map(b=>b.defaults||b.props),TEMPLATES.map(t=>createProject(t.id).blocks.map(b=>b.props)),RECIPES.map(r=>r.blocks)]);
check(!/[小阿老][林陈王李张刘周赵吴黄]|\bLin\b/.test(samples),'sample copy names no person');
// ---------- the directory of public design sites ----------
const directory=JSON.parse(await readFile(new URL('../dist/data/design-sites.json',import.meta.url))),shelf=readSources(directory),sites=shelf.items;
check(directory.sites.length>=160&&sites.length===directory.sites.length,'every source row is readable');
check(new Set(sites.map(s=>s.id)).size===sites.length&&new Set(sites.map(s=>s.url)).size===sites.length,'unique source ids and addresses');
check(shelf.groups.length===15&&shelf.groups.every(g=>g.lead&&sites.some(s=>s.category===g.name)),'every source group is explained and filled');
for(const s of sites){check(publicURL(s.url)&&s.description.length>5&&s.tip.length>5&&LANGS[s.lang]&&/^\d{4}-\d\d-\d\d$/.test(s.verifiedAt),'source is complete: '+s.id);check(!['free','credit'].includes(s.use)||s.license,'reusable source names its licence: '+s.id);check(!s.licenseUrl||publicURL(s.licenseUrl),'licence link: '+s.id);check(s.blocks.every(id=>BLOCKS.some(b=>b.id===id)),'source points at real blocks: '+s.id)}
for(const m of Object.values(MORE))check(shelf.groups.some(g=>g.name===m.group)&&m.ids.every(id=>sites.some(s=>s.id===id)),'shelf links lead somewhere: '+m.group);
check(filterSources(sites,{group:'图标'}).every(s=>s.category==='图标')&&filterSources(sites,{use:'free',lang:'zh'}).every(s=>s.use==='free'&&s.lang==='zh')&&filterSources(sites,{q:'可直接用 图标'}).length>3&&!filterSources(sites,{q:'zzzz-nope'}).length,'source filters');
check(readSources(null).items.length===0&&readSources({groups:[{name:'甲'}],sites:[{id:'x',name:'x',url:'http://x.com',category:'甲',use:'free'}]}).items.length===0,'bad source data is ignored');
check(sites.every(s=>offline.includes(JSON.stringify(s.url).slice(1,-1))),'offline bundle contains every source');
check(!JSON.stringify(catalog).match(/C:\\Users|luomo0712|sk-proj-|Bearer /i),'no local identity or credentials in case catalog');
console.log(JSON.stringify({status:'PASS',assertions,cases:cases.length,sources:sites.length,recipes:RECIPES.length,newModules:EXTRA_BLOCKS.length},null,2));
