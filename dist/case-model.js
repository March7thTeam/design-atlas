// Declarative catalog protocol. This module never fetches URLs or executes imported code.
import {STYLES,themeExtras} from './engine.js';
import {fontRef,uploadedFont,withoutUploads} from './font-model.js';
import {normalizeExtras} from './extras-model.js';
import {normalizeBlockStyle} from './fx-runtime.js';
export const CASE_PACK_KIND='design-atlas.case-pack';
export const CASE_LIMITS={bytes:4*1024*1024,cases:500,recipes:100,blocks:40,note:4000};
export const LIBRARY_TYPES=['品牌与商店','文化机构','产品页','媒体与数据','工作室','旅行与活动','文档与学习','公共与公益'];
// The library itself holds no site that belongs to one person. The last two types stay for what people add themselves, and so older packs still open.
export const CASE_TYPES=[...LIBRARY_TYPES,'作品集','个人网站'];
// A block is a type, or [type, props] when the recipe brings its own sample copy.
const recipe=(id,name,description,theme,blocks)=>({id,name,description,theme,blocks:blocks.map(b=>typeof b==='string'?{type:b,props:{}}:{type:b[0],props:b[1]})});
export const RECIPES=[
 recipe('portfolio-index','作品索引','用自我介绍、项目目录和项目叙事建立可信度。','editorial',['navbar','intro-index','project-index','case-story','contact','footer']),
 recipe('developer-home','开发者主页','以经历、作品和文章连接技术能力与个人观点。','precision',['intro-index','resume','project-index','article-list','footer']),
 recipe('digital-garden','数字花园','以文章目录和近况为中心，给持续生长的内容一个家。','atelier',['navbar','hero-editorial','article-list','now-board','newsletter','footer']),
 recipe('editorial-story','编辑式叙事','大字、引言与分步叙事交替，控制阅读节奏。','editorial',['navbar','split-manifesto','quote','case-story','project-index','contact','footer']),
 recipe('creative-studio','创意工作室','从明确立场进入作品，再解释方法与合作入口。','brutal',['navbar','split-manifesto','gallery','case-story','testimonial-wall','contact','footer']),
 recipe('product-launch','新品发布','让用户先看到产品，再看功能与下一步。','lavender',['navbar','app-window','stats','feature-demo','testimonial-wall','cta','footer']),
 recipe('saas-conversion','SaaS 转化页','价值、试用、方案和疑问逐层展开。','precision',['navbar','hero-aurora','feature-demo','comparison','pricing','faq','cta','footer']),
 recipe('tool-demo','工具演示页','把产品交互放在中心，辅以功能与持续更新。','ocean',['navbar','app-window','feature-demo','release-log','faq','footer']),
 recipe('app-showcase','应用介绍','让真实任务与界面关系成为页面的叙事。','swiss',['navbar','hero-split','feature-demo','bento','testimonial-wall','cta','footer']),
 recipe('commerce-story','物件与故事','通过产品细节、设计原则与简洁对比讲述价值。','atelier',['navbar','product','split-manifesto','features','comparison','faq','footer']),
 recipe('community-hub','社区与内容','把观点、成员声音和新进展放在一起。','lavender',['navbar','hero-editorial','article-list','testimonial-wall','release-log','newsletter','footer']),
 recipe('minimal-profile','极简名片','一个人、一些作品、此刻近况，保留最重要的内容。','swiss',['profile','project-index','now-board','contact','footer']),
 recipe('museum-visit','展馆与参观','先说几点开门、要不要预约，再请人看展和逛藏品。','mono-paper',[
  ['navbar',{title:'临江展馆',button:'预约参观'}],
  ['image-hero',{eyebrow:'今日开放 · 10:00–18:00',title:'今天，\n来看看光。',subtitle:'常设展免费入场，特展需要提前一天预约。',button:'预约参观',secondary:'正在展出'}],
  ['blog-cards',{eyebrow:'正在展出',title:'这个季节的展览。',subtitle:'每场都标明结束日期和票价。',items:'至 3 月 8 日|特展|河流的一百种画法|从古地图到卫星影像，看人怎样描绘一条河。|60 元\n常设|免费|一座城市的旧物|门牌、车票和搪瓷杯，拼出普通人的一天。|免费\n1 月 18 日起|新展|纸的重量|二十件纸作品，可以亲手摸一摸。|40 元'}],
  ['gallery-masonry',{eyebrow:'馆藏',title:'从一件藏品逛起。',subtitle:'点开任意一件，看看它的来历。',items:'青釉小碗|陶瓷\n渡口的清晨|绘画\n竹编提篮|日用\n老式路牌|城市\n蓝印花布|织物\n木刻版画|版画'}],
  ['contact-card',{eyebrow:'来之前',title:'开放时间与路线。',subtitle:'最晚 17:30 入场，周一闭馆。',items:'时间|周二至周日 10:00–18:00\n地址|示例市 江边路 1 号\n电话|+86 000 0000 0000\n邮箱|hello@example.com'}],
  ['faq',{eyebrow:'常见问题',title:'出发前，先看这里。',subtitle:'停车、存包和带孩子来的安排。',button:'联系展馆',items:'需要提前订票吗？|常设展不用。特展请至少提前一天预约，现场余票不保证。\n可以拍照吗？|可以，请关闭闪光灯。个别借展作品会在旁边标明不能拍。\n适合带孩子来吗？|适合。二楼有动手区，婴儿车可以走电梯。\n大概要看多久？|只看重点约 30 分钟，慢慢逛请留出两小时。'}],
  'footer']),
 recipe('data-story','数据故事','用几个数字开头，一段话讲清变化，再请人看完整篇。','editorial',[
  ['navbar',{title:'数见',button:'订阅'}],
  ['hero-editorial',{eyebrow:'第 12 号 · 示例数据',title:'一座城市，\n怎样慢慢变安静。',subtitle:'我们把十年的夜间声音记录画成图，发现安静不是一下子来的。',button:'开始阅读',secondary:'数据从哪来'}],
  ['counter-stats',{eyebrow:'先看三个数',title:'十年之间。',subtitle:'以下均为演示数据。',items:'3650|晚|连续记录\n42|处|监测点\n6|分贝|平均下降'}],
  ['scroll-text',{eyebrow:'发生了什么',title:'最先安静下来的，不是郊外，而是老城中心的几条小路。路变窄了，车慢了，人们重新听见了鸟叫和邻居的说话声。'}],
  ['kpi-sparkline',{eyebrow:'三条街',title:'同一座城，不同的速度。',subtitle:'演示数据，可直接改写数字与曲线。',items:'河沿街|48 分贝|-9|57,56,54,53,51,49,48\n中山路|61 分贝|-3|64,64,63,63,62,62,61\n环城路|70 分贝|0|70,71,70,69,70,70,70'}],
  ['article-list',{eyebrow:'往期',title:'还有这些故事。',subtitle:'每一篇都附上数据和做法。',items:'第 11 号|出行|早高峰从几点开始变早|7 分钟\n第 10 号|食物|一碗面，二十年涨了多少|5 分钟\n第 9 号|天气|去年的雨都下在了哪几天|6 分钟'}],
  'newsletter','footer']),
 recipe('service-guide','办事指南','用来办事的人的话分类，把步骤和要带的东西写清楚。','ocean',[
  ['navbar',{title:'便民服务',button:'查进度'}],
  ['hero-editorial',{eyebrow:'线上办理 · 全天开放',title:'今天，\n想办哪件事？',subtitle:'不知道归哪个部门管也没关系，从你要做的事开始。',button:'开始办理',secondary:'看看要带什么'}],
  ['features',{eyebrow:'大家常办',title:'最多人来办的三件事。',subtitle:'点进去就能看到材料、时间和费用。',button:'看全部事项',items:'搬家后改地址|约 5 分钟，需要身份证件和新住址证明。\n给孩子报名|每年春天开放，提前准备好照片。\n申请场地使用|至少提前三个工作日，审核后会发通知。'}],
  ['steps-numbered',{eyebrow:'怎么办',title:'三步办完。',subtitle:'中途离开也不会丢，下次接着填。',items:'确认条件|回答三个问题，看看你是否适用。\n上传材料|手机拍照就行，看得清四个角即可。\n等待结果|一般两个工作日，会发短信告诉你。'}],
  ['faq',{eyebrow:'问得最多',title:'也许你也想问。',subtitle:'没找到答案，可以直接打电话。',button:'联系我们',items:'没有电脑可以办吗？|可以。所有步骤都能在手机上完成，也可以到窗口办理。\n材料拍糊了怎么办？|我们会告诉你是哪一张，重新上传那一张就好。\n要收费吗？|不收费。如果有人向你收取代办费，请告诉我们。'}],
  ['contact-card',{eyebrow:'需要帮忙',title:'找人问一问。',subtitle:'信息为演示内容。',items:'电话|+86 000 0000 0000\n时间|周一至周五 9:00–17:00\n地址|示例市 示例路 1 号\n邮箱|help@example.com'}],
  'footer']),
 recipe('collection-browse','馆藏与检索','先给几条逛的路，再给搜索框，不要求来的人知道名字。','atelier',[
  ['navbar',{title:'拾光馆藏',button:'开始检索'}],
  ['hero-stack',{eyebrow:'馆藏在线 · 演示数据',title:'不知道名字，\n也能找到。',subtitle:'从颜色、年代或用途逛起。看中哪一件，再去读它的来历。',button:'随便看一件',secondary:'按年代逛',items:'陶瓷|碗、瓶与瓦|◎\n织物|蓝印花布与绣片|◈\n纸上|地图、版画与信|✳'}],
  ['gallery-masonry',{eyebrow:'按用途逛',title:'它们原来是用来做什么的。',subtitle:'点开看大图。',items:'盛汤的碗|餐桌\n过河的船票|出门\n记账的本子|工作\n哄孩子的布虎|家里\n报时的铜铃|街上\n包书的蓝布|读书'}],
  ['article-list',{eyebrow:'馆藏检索',title:'也可以直接找。',subtitle:'年代、材质、用途都能搜。',button:'试试“布”或“地图”…',items:'清末|织物|布店账本的蓝布封面|可自由使用\n1950 年代|搪瓷|三十只单位搪瓷杯|可自由使用\n1930 年代|纸上|手绘的渡口地图|仅供浏览\n1980 年代|底片|小镇照相馆的一箱底片|仅供浏览\n民国|陶瓷|盛汤的青釉大碗|可自由使用'}],
  ['faq',{eyebrow:'使用图片',title:'下载之前。',subtitle:'规则写在前面，不用到处找。',button:'写信给馆藏部',items:'图片可以用在自己的网页上吗？|标着“可自由使用”的可以，标着“仅供浏览”的不行。\n要不要写出处？|写上馆名和藏品编号，方便别人找回来。\n发现写错了怎么办？|每件藏品下面都有“指出错误”，我们会回信。'}],
  ['footer',{title:'拾光馆藏'}]]),
 recipe('learning-path','课程与路径','先说学完能做什么，再把第一课摆到眼前。','ocean',[
  ['navbar',{title:'慢慢学',button:'从第一课开始'}],
  ['hero-glass',{eyebrow:'每天 15 分钟 · 免费',title:'不用学很多，\n每天学一点。',subtitle:'一节课只讲一件事，讲完马上动手。中断几天也没关系，回来接着上次那一步。',button:'从第一课开始',secondary:'看完整目录',items:'第 3 课|15 分钟|进行中\n已完成|2 课|共 12 课\n下一个作品|小台灯|第 4 课'}],
  ['steps-numbered',{eyebrow:'怎么学',title:'看一段，做一步，存下来。',subtitle:'每节课都是这个顺序。',items:'看一段演示|三分钟以内，可以反复看。\n跟着做一步|旁边就是练习区，做错了会提示。\n存成作品|学完一章，手里就多一件能用的东西。'}],
  ['project-index',{eyebrow:'课程目录',title:'三条路，按目标选。',subtitle:'不确定就从第一条开始。',items:'01|入门|做一张自己的名片|四节课，认识排版和颜色。\n02|进阶|做一个小店首页|六节课，学会安排图片和价格。\n03|练手|把旧作品重做一遍|两节课，对照着改，看见自己的进步。'}],
  ['faq',{eyebrow:'开始之前',title:'大家常问的。',subtitle:'不用注册也能先看前两课。',button:'写信问问',items:'没有基础可以学吗？|可以，第一课从打开浏览器讲起。\n要花多少时间？|一节课十五分钟左右，一周三次就能跟上。\n会不会忘？|每章开头有一页回顾，隔多久回来都接得上。'}],
  ['cta',{eyebrow:'第一课只要 15 分钟',title:'现在就做第一张。',subtitle:'做完可以直接保存成图片。',button:'从第一课开始',secondary:'先看目录'}],
  ['footer',{title:'慢慢学'}]]),
 recipe('docs-home','文档首页','按“想做成什么”给入口，命令和结果放在一起。','precision',[
  ['navbar',{title:'Quill 文档',button:'快速上手'}],
  ['hero-terminal',{eyebrow:'5 分钟上手',title:'先跑起来，\n再慢慢读。',subtitle:'复制这三行，就能看到第一个结果。下列命令为界面演示。',button:'快速上手',secondary:'看示例'}],
  ['features',{eyebrow:'你想做什么',title:'按目标找。',subtitle:'不用先懂全部概念。',button:'看全部主题',items:'从零开始|装好环境，写出第一个页面。\n接到现有项目|不改原来的结构，先加一小块。\n从别的工具搬过来|对照表和常见的坑都在这里。'}],
  ['tabs',{eyebrow:'三种读法',title:'查、学、照着做。',subtitle:'同一个主题，按你现在的需要来读。',button:'查语法|每个选项一段说明、一个例子，读完就走。,跟着学|从第一课开始，每课只加一个新概念。,照着做|一篇只解决一件事，步骤可以直接复制。'}],
  ['article-list',{eyebrow:'操作方案',title:'别人常问的做法。',subtitle:'每篇都有能直接运行的例子。',items:'入门|内容|给文章加上阅读时间|3 分钟\n入门|图片|让图片按屏幕大小加载|5 分钟\n进阶|搬家|从旧版本升级要改哪几处|8 分钟'}],
  'release-log','footer']),
 recipe('shop-front','小店橱窗','先摆商品，再讲做法和售后，结账前把疑问说完。','terracotta',[
  ['navbar',{title:'小满杂货',button:'逛一逛'}],
  ['hero-split',{eyebrow:'这一季 · 新到 12 件',title:'用得久的，\n日常小东西。',subtitle:'每样都自己先用上三个月，再拿出来卖。',button:'看看新到的',secondary:'我们怎么挑'}],
  'product-grid','split-media',
  ['faq',{eyebrow:'买之前',title:'把话说在前面。',subtitle:'配送、退换和维修。',button:'问问店主',items:'多久能收到？|现货两天内寄出，一般三到五天送到。\n不喜欢可以退吗？|七天内没用过都可以退，运费我们出。\n用坏了怎么办？|寄回来修。能修的都修，修不了告诉你原因。'}],
  'testimonials','footer-giant']),
 recipe('event-page','活动与大会','时间、票价和去不了怎么办，先说清楚，再介绍日程。','aurora-night',[
  ['navbar',{title:'小城设计周',button:'我要报名'}],
  ['hero-gradient',{eyebrow:'4 月 12—18 日 · 示例市',title:'七天，\n把一座城逛成展览。',subtitle:'大部分活动免费。来不了现场，也可以在线看。',button:'我要报名',secondary:'看日程',items:'展览\n工作坊\n夜游\n市集\n线上直播'}],
  ['countdown',{eyebrow:'距离开幕',title:'日子近了。',subtitle:'早鸟票在倒计时结束时恢复原价。'}],
  ['timeline-vertical',{eyebrow:'日程',title:'每天一个主题。',subtitle:'向下滚动，看看哪天有空。',items:'周六|开幕与市集|上午十点，老码头见。\n周日|亲子工作坊|用回收材料做一盏灯，限二十组。\n周三|夜游工厂|平时不开放的三处厂房。\n周五|闭幕放映|自带坐垫，下雨改到室内。'}],
  'image-marquee',
  ['faq',{eyebrow:'来之前',title:'先解答几个问题。',subtitle:'票、交通和天气。',button:'联系组委会',items:'要买票吗？|大部分活动免费，工作坊需要报名。\n来不了现场怎么办？|三场讲座会在线直播，之后可以回看。\n下雨怎么办？|户外活动会改到备用场地，当天早上八点前通知。'}],
  'cta-glow','footer']),
 recipe('type-specimen','样张与目录','把字放大给人看，列表只留名字和一个动作。','swiss',[
  ['navbar',{title:'字作',button:'免费试用'}],
  ['rotating-words',{eyebrow:'字体与样张',title:'这个字，适合',subtitle:'先免费试用，满意了再买授权。',button:'看全部字体',items:'路牌\n菜单\n诗集\n海报\n药盒'}],
  ['marquee',{eyebrow:'一行看清',title:'横平竖直，也有脾气。',subtitle:'放大看笔画，缩小看灰度。',button:'永 · 东 · 国 · 酬 · 爱 · 郁 · 灵 · 鹰'}],
  ['project-index',{eyebrow:'目录',title:'目前有这几款。',subtitle:'点开看字重、用法和授权。',items:'01|黑体|码头黑|笔画厚实，收口干净，适合路牌和大标题。\n02|宋体|晚读宋|横细竖稳，小字号依然清楚，适合长文章。\n03|手写|便条体|像随手写在纸上的字，适合菜单和贺卡。'}],
  ['scroll-text',{eyebrow:'我们怎么做字',title:'先写在纸上，再搬进电脑；先看一页字的深浅，再改一个字的笔画。好看不难，难的是连看十页也不累。'}],
  'cta','footer-giant']),
 recipe('motion-showcase','沉浸式作品集','作品说话，自己少说；每个不常见的操作都写明白。','neon',[
  ['navbar',{title:'夜航工作室',button:'联系我们'}],
  ['parallax-hero',{eyebrow:'网站 · 三维 · 动态',title:'按住，\n往里走。',subtitle:'移动鼠标，看看这片空间。赶时间的话，可以直接看作品。',button:'直接看作品',secondary:'关于我们'}],
  ['hover-reveal',{eyebrow:'作品',title:'最近做的几件。',subtitle:'把鼠标移到卡片上看看。',items:'走进一间温室|让一瓶香水的来历变成可以逛的房间。|网站体验\n跟着潮水走|一家海边旅店，页面随当天潮汐变化。|品牌\n揭开一块表|拆到第七层，才看见最小的齿轮。|三维'}],
  'sticky-stack','marquee','cta-glow','footer-giant']),
 recipe('reading-magazine','读物与期刊','按期组织文章，写明读几分钟，留几篇完整试读。','sakura',[
  ['navbar',{title:'慢读',button:'订阅'}],
  ['split-manifesto',{eyebrow:'第 8 期 · 房间',title:'一间屋子，\n放得下多少事。',subtitle:'这一期去看了六间屋子。前三篇完整试读，读完再决定要不要订。',button:'开始读',items:'01|朝北的书桌 · 6 分钟\n02|阳台上的菜园 · 4 分钟\n03|搬了七次家的椅子 · 9 分钟'}],
  ['blog-cards',{eyebrow:'试读',title:'先读这三篇。',subtitle:'都是完整文章。',items:'第 8 期|居住|朝北的书桌|光线不好的房间，反而让人坐得住。|6 分钟\n第 8 期|园艺|阳台上的菜园|两平方米，一年四季，一共收了十一斤。|4 分钟\n第 8 期|物件|搬了七次家的椅子|它比我更清楚这些年去过哪里。|9 分钟'}],
  'quote-image',
  ['article-list',{eyebrow:'往期',title:'翻翻旧的。',subtitle:'过了期的杂志，也还能读。',items:'第 7 期|走路|下班后绕一点远路|5 分钟\n第 6 期|吃饭|食堂里的四十年|8 分钟\n第 5 期|声音|雨天的十二种声音|4 分钟'}],
  'newsletter','footer'])
];
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const fail=(path,message)=>{throw Error(`${path}：${message}`)};
function str(v,path,max=300,required=false){if(typeof v!=='string')return required?fail(path,'需要文本'):'';if(v.length>max)fail(path,`最多 ${max} 字符`);const s=v.trim();if(required&&!s)fail(path,'不能为空');return s;}
function list(v,path,max=12){if(v==null)return [];if(!Array.isArray(v)||v.length>max)fail(path,`需要不超过 ${max} 项的数组`);return [...new Set(v.map((s,i)=>str(s,`${path}[${i}]`,300,true)))];}
const validID=(v,path)=>{if(typeof v!=='string'||!/^[-a-zA-Z0-9_]{1,100}$/.test(v))fail(path,'ID 只能包含字母、数字、短横线与下划线，最长 100 字符');return v;};
export function publicURL(value,path='url'){
 const text=str(value,path,2048,true);let u;try{u=new URL(text)}catch{fail(path,'需要有效网址')}
 if(u.protocol!=='https:'||u.username||u.password)fail(path,'仅支持不含用户名和密码的 HTTPS 链接');
 const h=u.hostname.toLowerCase().replace(/\.$/,'');
 if(!h.includes('.')||h==='localhost'||h.endsWith('.localhost')||h.endsWith('.local')||h.endsWith('.internal')||h.endsWith('.test')||h.startsWith('['))fail(path,'请使用公开网站域名');
 if(/^\d+\.\d+\.\d+\.\d+$/.test(h)){const n=h.split('.').map(Number);if(n[0]===0||n[0]===10||n[0]===127||n[0]>=224||(n[0]===169&&n[1]===254)||(n[0]===172&&n[1]>=16&&n[1]<=31)||(n[0]===192&&n[1]===168)||(n[0]===100&&n[1]>=64&&n[1]<=127))fail(path,'不支持本地或私有 IP 地址');}
 return u.href;
}
export function validateRecipe(raw,registry,path='recipe',user=false){
 if(!obj(raw))fail(path,'需要对象');const id=validID(raw.id,`${path}.id`);if(user&&!id.startsWith('user-'))fail(`${path}.id`,'自定义配方 ID 需以 user- 开头');
 if(!Array.isArray(raw.blocks)||raw.blocks.length<1||raw.blocks.length>CASE_LIMITS.blocks)fail(`${path}.blocks`,`需要 1–${CASE_LIMITS.blocks} 个模块`);
 const blocks=raw.blocks.map((b,i)=>{const p=`${path}.blocks[${i}]`;if(!obj(b))fail(p,'需要模块对象');const def=registry.blocks.find(x=>x.id===b.type);if(!def)fail(p+'.type','未注册的模块');if(b.props!=null&&!obj(b.props))fail(p+'.props','需要属性对象');const props={};for(const k of Object.keys(def.props)){if(b.props?.[k]!=null){if(typeof b.props[k]!=='string')fail(p+'.props.'+k,'需要文本');props[k]=str(b.props[k],p+'.props.'+k,4000)}}if(b.style!=null&&!obj(b.style))fail(p+'.style','需要样式对象');const style=normalizeBlockStyle(withoutUploads(b.style||{})),extras=normalizeExtras(b.extras).map(({asset,...x})=>x),out={type:def.id,props};if(Object.keys(style).length)out.style=style;if(extras.length)out.extras=extras;return out;});
 // Recipes travel without files, so a font someone uploaded falls back to the palette's own.
 const travels=v=>fontRef(v)&&!uploadedFont(v);
 let theme;if(typeof raw.theme==='string'){if(!registry.themes.some(t=>t.id===raw.theme))fail(path+'.theme','未知主题');theme=raw.theme}else if(obj(raw.theme)){const base=registry.themes.find(t=>t.id===raw.theme.id);if(!base)fail(path+'.theme.id','未知主题');theme={...base};for(const key of ['accent','bg','surface','ink','muted'])if(raw.theme[key]!=null){if(typeof raw.theme[key]!=='string'||!/^#[a-f0-9]{6}$/i.test(raw.theme[key]))fail(path+'.theme.'+key,'需要六位十六进制色值');theme[key]=raw.theme[key]}for(const key of ['radius','space'])if(raw.theme[key]!=null){const value=raw.theme[key];if(typeof value!=='number'||!Number.isFinite(value)||value<(key==='radius'?0:8)||value>(key==='radius'?64:220))fail(path+'.theme.'+key,'数值超出范围');theme[key]=value}if(raw.theme.style!=null){if(!STYLES.some(x=>x[0]===raw.theme.style))fail(path+'.theme.style','不支持的选项');theme.style=raw.theme.style}if(raw.theme.font!=null){if(!fontRef(raw.theme.font))fail(path+'.theme.font','不支持的选项');if(travels(raw.theme.font))theme.font=raw.theme.font}if(/^#[a-f0-9]{6}$/i.test(raw.theme.accent2||''))theme.accent2=raw.theme.accent2;if(raw.theme.headingFont==='same'||travels(raw.theme.headingFont))theme.headingFont=raw.theme.headingFont;for(const [key,min,max] of [['headingScale',40,240],['weight',100,900]])if(Number.isFinite(raw.theme[key])&&raw.theme[key]>=min&&raw.theme[key]<=max)theme[key]=raw.theme[key];Object.assign(theme,themeExtras({...raw.theme,uiFont:travels(raw.theme.uiFont)?raw.theme.uiFont:'same'}));}else fail(path+'.theme','需要主题 ID 或主题对象');
 return {id,name:str(raw.name,path+'.name',100,true),description:str(raw.description,path+'.description',500),theme,blocks};
}
export function validateCase(raw,registry,recipes,path='case',user=false){
 if(!obj(raw))fail(path,'需要对象');const id=validID(raw.id,path+'.id');if(user&&!id.startsWith('user-'))fail(path+'.id','自定义案例 ID 需以 user- 开头');
 if(!CASE_TYPES.includes(raw.type))fail(path+'.type','类型应为：'+CASE_TYPES.join('、'));
 if(!recipes.some(r=>r.id===raw.recipe))fail(path+'.recipe','引用的配方不存在');if(!registry.themes.some(t=>t.id===raw.theme))fail(path+'.theme','引用的主题不存在');
 const evidence=user?{level:'user-added',checkedAt:'',title:'用户添加',notes:'由使用者整理，工作台未核实原站。'}:obj(raw.evidence)?{level:['content-reviewed','browser-sampled'].includes(raw.evidence.level)?raw.evidence.level:'content-reviewed',checkedAt:str(raw.evidence.checkedAt,path+'.evidence.checkedAt',30,true),title:str(raw.evidence.title,path+'.evidence.title',300),notes:str(raw.evidence.notes,path+'.evidence.notes',1200),...(raw.evidence.observations?{observations:list(raw.evidence.observations,path+'.evidence.observations',12)}:{})}:fail(path+'.evidence','需要来源核对信息');
 return {id,name:str(raw.name,path+'.name',100,true),url:publicURL(raw.url,path+'.url'),type:raw.type,category:str(raw.category,path+'.category',60,true),summary:str(raw.summary,path+'.summary',1200,true),tags:list(raw.tags,path+'.tags'),patterns:list(raw.patterns,path+'.patterns'),styles:list(raw.styles,path+'.styles'),takeaways:list(raw.takeaways,path+'.takeaways',8),caution:str(raw.caution,path+'.caution',1000),recipe:raw.recipe,theme:raw.theme,evidence,rights:{type:'reference-only',note:'公开网站设计参考；未获得页面源码与品牌资产再分发授权。'},kind:'site'};
}
export function validateCasePack(raw,registry){
 if(!obj(raw)||raw.kind!==CASE_PACK_KIND||raw.schemaVersion!==1)fail('文件','需要 design-atlas.case-pack / schemaVersion:1 案例包');
 if(!Array.isArray(raw.cases)||raw.cases.length>CASE_LIMITS.cases)fail('cases','案例最多 500 项');
 if(!Array.isArray(raw.recipes)||raw.recipes.length>CASE_LIMITS.recipes)fail('recipes','配方最多 100 项');
 const recipes=raw.recipes.map((r,i)=>validateRecipe(r,registry,`recipes[${i}]`,true));
 if(new Set(recipes.map(r=>r.id)).size!==recipes.length)fail('recipes','含重复 ID');
 const cases=raw.cases.map((c,i)=>validateCase(c,registry,[...RECIPES,...recipes],`cases[${i}]`,true));
 if(new Set(cases.map(c=>c.id)).size!==cases.length)fail('cases','含重复 ID');
 const notes={};if(raw.user?.notes!=null){if(!obj(raw.user.notes)||Object.keys(raw.user.notes).length>1000)fail('user.notes','备注过多或格式错误');for(const [k,v] of Object.entries(raw.user.notes)){validID(k,'user.notes ID');Object.defineProperty(notes,k,{value:str(v,'user.notes.'+k,CASE_LIMITS.note),enumerable:true,writable:true,configurable:true})}}
 const favorites=list(raw.user?.favorites,'user.favorites',1000).map(x=>validID(x,'favorite'));
 return {kind:CASE_PACK_KIND,schemaVersion:1,cases,recipes,user:{notes,favorites}};
}
export function emptyCasePack(){return {kind:CASE_PACK_KIND,schemaVersion:1,cases:[],recipes:[],user:{notes:{},favorites:[]}}}
export function mergeCasePacks(current,incoming,registry){
 const base=validateCasePack(current,registry),next=validateCasePack(incoming,registry);let skipped=0;
 for(const recipe of next.recipes){const existing=base.recipes.find(r=>r.id===recipe.id);if(existing&&JSON.stringify(existing)!==JSON.stringify(recipe))fail('recipes.'+recipe.id,'相同 ID 的配方内容不同。请为导入配方换一个 ID，并同步案例的 recipe 引用；本次没有导入任何内容。');}
 for(const key of ['cases','recipes']){const ids=new Set(base[key].map(x=>x.id));for(const item of next[key]){if(ids.has(item.id)){skipped++;continue}base[key].push(item);ids.add(item.id)}}
 base.user.notes={...next.user.notes,...base.user.notes};base.user.favorites=[...new Set([...base.user.favorites,...next.user.favorites])];
 return {pack:validateCasePack(base,registry),skipped};
}
// Deal the library out one type at a time, so the first screen shows its range instead of one kind of site.
export function mixByType(items){const piles=CASE_TYPES.map(t=>items.filter(c=>c.type===t)),out=[];for(let i=0;out.length<items.length;i++)for(const pile of piles)if(pile[i])out.push(pile[i]);return out}
export function filterCases(items,{q='',type='',style='',pattern='',favoriteOnly=false,sort='recommended'}={},favorites=[]){
 const words=q.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean),fav=new Set(favorites);
 const found=items.filter(c=>(!type||c.type===type)&&(!style||c.styles.includes(style))&&(!pattern||c.patterns.includes(pattern))&&(!favoriteOnly||fav.has(c.id))&&words.every(w=>[c.name,c.url,c.summary,c.category,...c.tags,...c.styles,...c.patterns,...c.takeaways].join(' ').toLocaleLowerCase().includes(w)));
 if(sort==='name')found.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'));else if(sort==='favorites')found.sort((a,b)=>Number(fav.has(b.id))-Number(fav.has(a.id)));
 return found;
}
export function recipePlan(project,rawRecipe,mode,registry){
 const r=validateRecipe(rawRecipe,registry);if(!['theme','append','replace'].includes(mode))fail('应用方式','不支持');
 if(mode==='append'&&project.blocks.length+r.blocks.length>100)fail('页面','追加后超过 100 个模块');
 const t=typeof r.theme==='string'?registry.themes.find(t=>t.id===r.theme):r.theme;
 return {mode,name:mode==='replace'?r.name:project.name,theme:mode==='append'?{...project.theme}:{...t},customCSS:mode==='replace'?'':project.customCSS,existingBlocks:mode==='replace'?[]:project.blocks.map(b=>({...b,props:{...b.props}})),newBlocks:mode==='theme'?[]:r.blocks.map(b=>({...b,props:{...b.props}}))};
}
