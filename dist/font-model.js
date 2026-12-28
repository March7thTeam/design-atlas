// Fonts: built-in system stacks, pairings, names typed by hand, and uploaded files that travel inside the page.
// Pure functions without DOM access. Nothing here downloads a font; a page never contacts a font service.
export const FONT_GROUPS=[['sans','黑体'],['serif','宋体与衬线'],['hand','楷体与手写'],['show','标题与等宽']];
const CN='"PingFang SC", "Microsoft YaHei"';
// [id, name, CSS stack, group]. Each stack names the macOS and the Windows face, then a generic fallback.
export const FONTS=[
 ['sans','现代无衬线','Inter, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif','sans'],
 ['serif','编辑式衬线','Georgia, "Noto Serif SC", "Songti SC", "SimSun", serif','serif'],
 ['mono','等宽技术感','"Cascadia Code", "SFMono-Regular", Consolas, "Microsoft YaHei", monospace','show'],
 ['rounded','圆润亲和','ui-rounded, "SF Pro Rounded", Nunito, "Varela Round", "PingFang SC", "Microsoft YaHei", sans-serif','sans'],
 ['grotesk','瑞士怪诞','"Helvetica Neue", Helvetica, Arial, "PingFang SC", "Microsoft YaHei", sans-serif','sans'],
 ['humanist','人文无衬线','Optima, Candara, "Segoe UI", "Noto Sans", "PingFang SC", "Microsoft YaHei", sans-serif','sans'],
 ['condensed','窄体标题','"Bahnschrift SemiCondensed", "Arial Narrow", "Roboto Condensed", "PingFang SC", "Microsoft YaHei", sans-serif','show'],
 ['kai','楷体书写','KaiTi, STKaiti, "Kaiti SC", "楷体", serif','hand'],
 ['system','系统默认','system-ui, -apple-system, "Segoe UI", sans-serif','sans'],
 ['geometric','几何无衬线',`Futura, "Avenir Next", "Century Gothic", ${CN}, sans-serif`,'sans'],
 ['heiti','端正黑体','"Heiti SC", "Source Han Sans SC", "Noto Sans SC", SimHei, "Microsoft YaHei", sans-serif','sans'],
 ['yuan','圆体','"Yuanti SC", YouYuan, "幼圆", ui-rounded, "PingFang SC", sans-serif','sans'],
 ['song','宋体','"Songti SC", STSong, "Source Han Serif SC", "Noto Serif SC", SimSun, serif','serif'],
 ['fangsong','仿宋','STFangsong, FangSong, "仿宋", FangSong_GB2312, serif','serif'],
 ['didone','时装衬线','Didot, "Bodoni 72", "Bodoni MT", "Playfair Display", "Songti SC", SimSun, serif','serif'],
 ['bookish','书籍衬线','"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", "Songti SC", SimSun, serif','serif'],
 ['slab','粗衬线','Rockwell, "Rockwell Nova", "Roboto Slab", "Sitka Heading", "Songti SC", "Microsoft YaHei", serif','serif'],
 ['xingkai','行楷','"Xingkai SC", STXingkai, "华文行楷", KaiTi, "Kaiti SC", cursive','hand'],
 ['lishu','隶书','"Baoli SC", STLiti, LiSu, "隶书", "Kaiti SC", KaiTi, serif','hand'],
 ['handnote','手写便签','"HanziPen SC", "Hannotate SC", "Segoe Print", "Bradley Hand", KaiTi, cursive','hand'],
 ['playful','活泼手绘','"Wawati SC", "Chalkboard SE", "Comic Sans MS", "Hannotate SC", YouYuan, cursive','hand'],
 ['script','花体英文','"Snell Roundhand", "Segoe Script", "Brush Script MT", "Xingkai SC", STXingkai, cursive','hand'],
 ['impact','海报粗体','Impact, Haettenschweiler, "Arial Black", "Heiti SC", SimHei, sans-serif','show'],
 ['typewriter','打字机','"American Typewriter", "Courier Prime", "Courier New", STFangsong, FangSong, monospace','show']
];
// Ready-made combinations: heading, body and label fonts with the spacing that suits them.
export const FONT_PAIRS=[
 ['modern','现代简洁',{font:'sans',headingFont:'same',uiFont:'same',weight:600}],
 ['magazine','杂志编辑',{font:'grotesk',headingFont:'didone',uiFont:'same',weight:500,headingTracking:-1}],
 ['literary','文艺书卷',{font:'song',headingFont:'kai',uiFont:'fangsong',weight:500,lineHeight:112,tracking:2,headingTracking:4}],
 ['ink','东方笔墨',{font:'fangsong',headingFont:'xingkai',uiFont:'same',weight:400,lineHeight:112,tracking:3,headingTracking:6}],
 ['poster','海报大字',{font:'grotesk',headingFont:'impact',uiFont:'condensed',weight:800,headingTracking:0,headingLine:110}],
 ['cute','圆润可爱',{font:'yuan',headingFont:'yuan',uiFont:'same',weight:700,headingTracking:0}],
 ['note','手写日记',{font:'yuan',headingFont:'handnote',uiFont:'handnote',weight:600,headingTracking:0}],
 ['code','技术文档',{font:'sans',headingFont:'mono',uiFont:'mono',weight:600,headingTracking:-4}],
 ['typed','复古打字',{font:'bookish',headingFont:'typewriter',uiFont:'typewriter',weight:600,headingTracking:-2}]
];
// Every key a pairing may touch, so picking another one first clears what the last one set.
export const PAIR_KEYS={font:'sans',headingFont:'same',uiFont:'same',weight:600,lineHeight:100,tracking:0,headingTracking:-99,headingLine:0};

export const FONT_LIMITS={count:6,bytes:3400000,total:3600000,file:40*1024*1024};
export const uploadedFont=v=>typeof v==='string'&&/^f-[\w-]{4,40}$/.test(v);
const localFont=v=>typeof v==='string'&&/^@[\p{L}\p{N}][\p{L}\p{N} ._+-]{0,59}$/u.test(v);
export const builtinFont=v=>FONTS.some(f=>f[0]===v);
// A font reference is a built-in id, "f-…" for an uploaded file, or "@Name" for one installed on the reader's computer.
export const fontRef=v=>builtinFont(v)||uploadedFont(v)||localFont(v)?v:'';
export const localRef=name=>{const v='@'+String(name||'').replace(/["'\\;{}<>]/g,'').replace(/\s+/g,' ').trim();return localFont(v)?v:''};
const FALLBACK=`"PingFang SC", "Microsoft YaHei", sans-serif`;
export function fontStack(ref){if(uploadedFont(ref))return `"atlas-${ref}", ${FALLBACK}`;if(localFont(ref))return `"${ref.slice(1).trim()}", ${FALLBACK}`;return (FONTS.find(f=>f[0]===ref)||FONTS[0])[2]}
export function fontName(ref,fonts={}){if(uploadedFont(ref))return fonts[ref]?.n||'已删除的字体';if(localFont(ref))return ref.slice(1);return FONTS.find(f=>f[0]===ref)?.[1]||''}

// ---------- uploaded files ----------
const MAGIC={woff2:/^d09GM/,woff:/^d09GR/,ttf:/^(?:AAEAA|dHJ1Z)/,otf:/^T1RUT/};
export function normalizeFonts(raw){
 const out={};let total=0;if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
 for(const [id,f] of Object.entries(raw)){if(Object.keys(out).length>=FONT_LIMITS.count)break;if(!uploadedFont(id)||!f||typeof f!=='object')continue;const d=f.d;if(typeof d!=='string'||d.length>FONT_LIMITS.bytes)continue;
  const m=/^data:font\/(woff2|woff|ttf|otf);base64,/.exec(d);if(!m)continue;const body=d.slice(m[0].length);if(!MAGIC[m[1]].test(body)||!/^[A-Za-z0-9+/]+=*$/.test(body))continue;if(total+d.length>FONT_LIMITS.total)continue;
  total+=d.length;out[id]={d,n:typeof f.n==='string'&&f.n.trim()?f.n.trim().slice(0,60):'我的字体'};if(Number(f.s)>0)out[id].s=Math.round(Math.min(99999,Number(f.s)));if(f.v===true)out[id].v=true;if(f.b===true)out[id].b=true;if(f.r===true)out[id].r=true}
 return out;
}
const FORMAT={woff2:'woff2',woff:'woff',ttf:'truetype',otf:'opentype'};
// A file that is already bold is offered for every weight; otherwise the browser would thicken it a second time.
export const fontWeights=f=>f.v||f.b?'100 900':'400';
export function fontFace(id,f){const kind=/^data:font\/(\w+)/.exec(f.d)[1];return `@font-face{font-family:"atlas-${id}";src:url("${f.d}") format("${FORMAT[kind]}");font-weight:${fontWeights(f)};font-display:swap}`}
// Only fonts the page really uses are written into it.
export function usedFonts(project){const ids=Object.keys(project.fonts||{});if(!ids.length)return ids;const text=JSON.stringify([project.theme,(project.blocks||[]).map(b=>b.style||0),project.customCSS||'']);return ids.filter(id=>text.includes(id))}
export const fontFaces=project=>usedFonts(project).map(id=>fontFace(id,project.fonts[id])).join('\n');
// Recipes are shared as text, so they never carry a file someone uploaded.
export function withoutUploads(v){if(Array.isArray(v))return v.map(withoutUploads);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).filter(([,x])=>!uploadedFont(x)).map(([k,x])=>[k,withoutUploads(x)]));return v}
export function fontUses(project,id){const count=v=>JSON.stringify(v||0).split(`"${id}"`).length-1;return count(project.theme)+(project.blocks||[]).reduce((n,b)=>n+count(b.style),0)}
// Removes every mention of an uploaded font, so nothing points at a file that is gone.
export function dropFont(value,id){if(Array.isArray(value))return value.map(v=>dropFont(v,id));if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([,v])=>v!==id).map(([k,v])=>[k,dropFont(v,id)]));return value}

// ---------- font files: reading, trimming, packing ----------
const tagOf=(d,o)=>String.fromCharCode(d.getUint8(o),d.getUint8(o+1),d.getUint8(o+2),d.getUint8(o+3));
const view=u=>new DataView(u.buffer,u.byteOffset,u.byteLength);
export function sniffFont(bytes){if(bytes.length<64)return '';const t=tagOf(view(bytes),0);return t==='wOF2'?'woff2':t==='wOFF'?'woff':t==='OTTO'?'otf':t==='ttcf'?'ttc':t==='true'||t==='\0\x01\0\0'?'ttf':''}
function readTables(bytes){const d=view(bytes),base=tagOf(d,0)==='ttcf'?d.getUint32(12):0,n=d.getUint16(base+4),out={};for(let i=0;i<n;i++){const r=base+12+i*16,off=d.getUint32(r+8),len=d.getUint32(r+12);if(off+len<=bytes.length)out[tagOf(d,r)]=bytes.subarray(off,off+len)}return out}
async function pipe(bytes,stream){return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer())}
async function readWoff(bytes){const d=view(bytes),n=d.getUint16(12),out={};for(let i=0;i<n;i++){const r=44+i*20,off=d.getUint32(r+4),comp=d.getUint32(r+8),len=d.getUint32(r+12),part=bytes.subarray(off,off+comp);out[tagOf(d,r)]=comp<len?await pipe(part,new DecompressionStream('deflate')):part}return out}
// WOFF2 keeps its table list readable, which is enough to see whether the font is variable.
function woff2Variable(bytes){try{const d=view(bytes),n=d.getUint16(12);let p=48;const num=()=>{let v=0;for(let i=0;i<5;i++){const b=bytes[p++];v=v*128+(b&127);if(!(b&128))break}return v};for(let i=0;i<n;i++){const flag=bytes[p++],known=flag&63;let tag='';if(known===63){tag=tagOf(d,p);p+=4}if(known===47||tag==='fvar')return true;num();const ver=flag>>6;if(known===10||known===11?ver!==3:ver!==0)num()}}catch{}return false}
function readNames(t){if(!t.name)return '';const d=view(t.name),n=d.getUint16(2),base=d.getUint16(4);let best='',rank=-1;for(let i=0;i<n;i++){const r=6+i*12,pid=d.getUint16(r),lang=d.getUint16(r+4),id=d.getUint16(r+6),len=d.getUint16(r+8),off=base+d.getUint16(r+10);if(![1,4,16].includes(id)||pid!==3&&pid!==0||off+len>t.name.length)continue;const score=(lang===2052?4:lang===1033?2:0)+(id===4?1.5:id===16?1:0);if(score<=rank)continue;let s='';for(let k=0;k+1<len;k+=2)s+=String.fromCharCode(d.getUint16(off+k));if(s.trim()){best=s.trim();rank=score}}return best}
function readCmap(t){const d=view(t.cmap),n=d.getUint16(2);let best=0,rank=-1;for(let i=0;i<n;i++){const r=4+i*8,pid=d.getUint16(r),enc=d.getUint16(r+2),off=d.getUint32(r+4),fmt=d.getUint16(off),score=fmt===12?(pid===3&&enc===10||pid===0?3:-1):fmt===4&&(pid===3&&enc===1||pid===0)?2:-1;if(score>rank){rank=score;best=off}}
 const map=new Map();if(rank<0)return map;
 if(d.getUint16(best)===12){const g=d.getUint32(best+12);for(let i=0;i<g;i++){const r=best+16+i*12,a=d.getUint32(r),b=d.getUint32(r+4),s=d.getUint32(r+8);if(b<a||b-a>70000)continue;for(let c=a;c<=b;c++)map.set(c,s+c-a)}return map}
 const x2=d.getUint16(best+6),end=best+14,start=end+x2+2,delta=start+x2,range=delta+x2;for(let i=0;i<x2;i+=2){const a=d.getUint16(start+i),b=d.getUint16(end+i),dl=d.getUint16(delta+i),ro=d.getUint16(range+i);if(a===0xffff)break;for(let c=a;c<=b;c++){let g=c;if(ro){const p=range+i+ro+(c-a)*2;if(p+2>t.cmap.length)continue;g=d.getUint16(p);if(!g)continue}g=(g+dl)&0xffff;if(g)map.set(c,g)}}return map}
// The 3,755 most common Chinese characters (GB 2312 level 1), plus Latin letters and everyday punctuation.
export function commonChars(){const set=new Set();for(let c=0x20;c<0x17f;c++)if(c<0x7f||c>0xa0)set.add(c);for(const [a,b] of [[0x2010,0x2027],[0x2030,0x203b],[0x20ac,0x20ac],[0x2116,0x2122],[0x2190,0x2199],[0x2460,0x2473],[0x25a0,0x25cf],[0x2600,0x2606],[0x3000,0x3017],[0xff01,0xff5e],[0xffe5,0xffe5]])for(let c=a;c<=b;c++)set.add(c);
 const dec=new TextDecoder('gb2312'),row=new Uint8Array(188);for(let hi=0xb0;hi<=0xd7;hi++){for(let i=0;i<94;i++){row[i*2]=hi;row[i*2+1]=0xa1+i}for(const ch of dec.decode(row)){const c=ch.codePointAt(0);if(c>=0x4e00&&c<=0x9fff)set.add(c)}}return set}
const join=parts=>{const n=parts.reduce((s,p)=>s+p.length,0),out=new Uint8Array(n);let o=0;for(const p of parts){out.set(p,o);o+=p.length}return out};
const pad4=n=>(n+3)&~3;
// Runs of neighbouring characters whose glyphs are neighbours too share one entry.
function runs(pairs){const out=[];for(const [c,g] of pairs){const l=out.at(-1);if(l&&c===l[1]+1&&g===l[2]+c-l[0])l[1]=c;else out.push([c,c,g])}return out}
function writeCmap(pairs){const all=runs(pairs),bmp=runs(pairs.filter(x=>x[0]<0xffff)),subs=[];
 if(bmp.length<8000){const seg=bmp.length+1,len=16+seg*8,u=new Uint8Array(len),d=view(u),es=Math.floor(Math.log2(seg)),sr=2*2**es;d.setUint16(0,4);d.setUint16(2,len);d.setUint16(6,seg*2);d.setUint16(8,sr);d.setUint16(10,es);d.setUint16(12,seg*2-sr);[...bmp,[0xffff,0xffff,0]].forEach(([a,b,g],i)=>{d.setUint16(14+i*2,b);d.setUint16(16+seg*2+i*2,a);d.setUint16(16+seg*4+i*2,a===0xffff?1:(g-a)&0xffff)});subs.push([3,1,u])}
 const u=new Uint8Array(16+all.length*12),d=view(u);d.setUint16(0,12);d.setUint32(4,u.length);d.setUint32(12,all.length);all.forEach(([a,b,g],i)=>{d.setUint32(16+i*12,a);d.setUint32(20+i*12,b);d.setUint32(24+i*12,g)});subs.push([3,10,u]);
 const head=new Uint8Array(4+subs.length*8),h=view(head);h.setUint16(2,subs.length);let off=head.length;subs.forEach(([p,e,b],i)=>{h.setUint16(4+i*8,p);h.setUint16(6+i*8,e);h.setUint32(8+i*8,off);off+=b.length});return join([head,...subs.map(x=>x[2])])}
// Some fonts list characters they never drew. Leaving those out lets the next font in the stack draw them.
const BLANK=c=>c===0x20||c===0xa0||c===0x3000||c>=0x2000&&c<=0x200b;
// Keeps only the wanted characters of a TrueType font. Glyphs are renumbered, so the result stays small. Returns null when the outlines are not TrueType.
export function trimTables(t,wanted){
 if(!t.glyf||!t.loca||!t.head||!t.hhea||!t.hmtx||!t.maxp||!t.cmap)return null;
 const long=view(t.head).getInt16(50)===1,total=view(t.maxp).getUint16(4),ld=view(t.loca),at=g=>long?ld.getUint32(g*4):ld.getUint16(g*2)*2,gd=view(t.glyf),map=readCmap(t),pairs=[];
 const keep=new Set([0]),queue=[0];for(const c of [...wanted].sort((a,b)=>a-b)){const g=map.get(c);if(g&&g<total&&(at(g+1)>at(g)||BLANK(c))){pairs.push([c,g]);if(!keep.has(g)){keep.add(g);queue.push(g)}}}
 const parts=g=>{const o=at(g),e=at(g+1),out=[];if(e<=o||gd.getInt16(o)>=0)return out;let p=o+10,flag;do{flag=gd.getUint16(p);out.push([p+2-o,gd.getUint16(p+2)]);p+=4+(flag&1?4:2)+(flag&8?2:flag&64?4:flag&128?8:0)}while(flag&32&&p<e);return out};
 while(queue.length)for(const [,g] of parts(queue.pop()))if(g<total&&!keep.has(g)){keep.add(g);queue.push(g)}
 const order=[...keep].sort((a,b)=>a-b),renum=new Map(order.map((g,i)=>[g,i])),glyphs=[],loca=new Uint8Array((order.length+1)*4),lv=view(loca);let off=0;
 order.forEach((g,i)=>{lv.setUint32(i*4,off);const o=at(g),e=at(g+1);if(e<=o)return;const u=new Uint8Array(pad4(e-o));u.set(t.glyf.subarray(o,e));const d=view(u);for(const [p,old] of parts(g))d.setUint16(p,renum.get(old)??0);glyphs.push(u);off+=u.length});lv.setUint32(order.length*4,off);
 const hd=view(t.hhea),many=hd.getUint16(34),hv=view(t.hmtx),hmtx=new Uint8Array(order.length*4),ho=view(hmtx);order.forEach((g,i)=>{ho.setUint16(i*4,hv.getUint16(Math.min(g,many-1)*4));ho.setInt16(i*4+2,g<many?hv.getInt16(g*4+2):many*4+(g-many)*2+2<=t.hmtx.length?hv.getInt16(many*4+(g-many)*2):0)});
 const head=t.head.slice(),hhea=t.hhea.slice(),maxp=t.maxp.slice(),post=new Uint8Array(32);view(head).setInt16(50,1);view(hhea).setUint16(34,order.length);view(maxp).setUint16(4,order.length);view(post).setUint32(0,0x30000);if(t.post?.length>=16)post.set(t.post.subarray(4,16),4);
 const out={cmap:writeCmap(pairs.map(([c,g])=>[c,renum.get(g)])),glyf:join(glyphs),head,hhea,hmtx,loca,maxp,post};for(const k of ['OS/2','cvt ','fpgm','gasp','name','prep'])if(t[k])out[k]=t[k];
 return {tables:out,count:pairs.length};
}
// Some old fonts lack the metrics table browsers insist on; a plain one is derived from the line metrics.
function plainOS2(t){const u=new Uint8Array(96),d=view(u),up=view(t.hhea).getInt16(4),down=view(t.hhea).getInt16(6),em=view(t.head).getUint16(18);d.setUint16(0,3);d.setInt16(2,em>>1);d.setUint16(4,400);d.setUint16(6,5);d.setUint16(62,64);d.setUint16(64,32);d.setUint16(66,65535);d.setInt16(68,up);d.setInt16(70,down);d.setUint16(74,Math.max(0,up));d.setUint16(76,Math.max(0,-down));d.setInt16(86,em>>1);d.setInt16(88,Math.round(em*.7));d.setUint16(92,32);return u}
// OpenType (CFF) outlines keep their numbering: unwanted drawings become a single "end" byte and the freed space is zeroed, which packs down to almost nothing.
function trimCFF(cff,keep){const d=view(cff),index=o=>{const n=d.getUint16(o);if(!n)return {n,end:o+2};const size=cff[o+2],raw=i=>{let v=0;for(let k=0;k<size;k++)v=v*256+cff[o+3+i*size+k];return v},data=o+2+(n+1)*size;return {n,size,table:o+3,at:i=>data+raw(i),end:data+raw(n)}};
 const top=index(index(cff[2]).end);let p=top.at(0),start=0,args=[];const end=top.at(1);while(p<end){const b=cff[p++];if(b===28){args.push(d.getInt16(p));p+=2}else if(b===29){args.push(d.getInt32(p));p+=4}else if(b===30){while((cff[p]&15)!==15&&cff[p]>>4!==15)p++;p++;args.push(0)}else if(b>=32&&b<=246)args.push(b-139);else if(b>=247&&b<=250)args.push((b-247)*256+cff[p++]+108);else if(b>=251&&b<=254)args.push(-(b-251)*256-cff[p++]-108);else{if(b===12)p++;else if(b===17)start=args[0];args=[]}}
 if(!start)return null;const list=index(start),out=cff.slice(),base=list.table+(list.n+1)*list.size;out.fill(0,list.table,list.end);let off=1;const put=(i,v)=>{for(let k=list.size-1;k>=0;k--){out[list.table+i*list.size+k]=v&255;v=Math.floor(v/256)}};
 for(let g=0;g<list.n;g++){put(g,off);if(keep.has(g)){const a=list.at(g),b=list.at(g+1);out.set(cff.subarray(a,b),base+off-1);off+=b-a}else{out[base+off-1]=14;off++}}put(list.n,off);return base+off-1<=list.end?out:null}
export function trimCFFTables(t,wanted){
 if(!t['CFF ']||!t.head||!t.hhea||!t.hmtx||!t.maxp||!t.cmap)return null;const map=readCmap(t),pairs=[],keep=new Set([0]);for(const c of [...wanted].sort((a,b)=>a-b)){const g=map.get(c);if(g){pairs.push([c,g]);keep.add(g)}}
 const cff=trimCFF(t['CFF '],keep);if(!cff)return null;const many=view(t.hhea).getUint16(34),hmtx=t.hmtx.slice(),post=new Uint8Array(32);for(let g=0;g<many-1;g++)if(!keep.has(g))hmtx.fill(0,g*4,g*4+4);view(post).setUint32(0,0x30000);
 const out={'CFF ':cff,cmap:writeCmap(pairs),head:t.head,hhea:t.hhea,hmtx,maxp:t.maxp,post};for(const k of ['OS/2','name'])if(t[k])out[k]=t[k];return {tables:out,count:pairs.length}}
const sum=u=>{const d=view(u);let s=0,i=0;for(;i+4<=u.length;i+=4)s=(s+d.getUint32(i))>>>0;if(i<u.length){let v=0;for(let k=0;k<4;k++)v=v*256+(u[i+k]||0);s=(s+v)>>>0}return s};
const FLAVOR={otf:0x4f54544f};
export function writeSfnt(tables,kind='ttf'){const tags=Object.keys(tables).sort(),n=tags.length,es=Math.floor(Math.log2(n)),sr=16*2**es,size=12+n*16+tags.reduce((s,k)=>s+pad4(tables[k].length),0),out=new Uint8Array(size),d=view(out);d.setUint32(0,FLAVOR[kind]||0x10000);d.setUint16(4,n);d.setUint16(6,sr);d.setUint16(8,es);d.setUint16(10,n*16-sr);let off=12+n*16,headAt=0;
 tags.forEach((k,i)=>{const r=12+i*16;for(let j=0;j<4;j++)out[r+j]=k.charCodeAt(j);out.set(tables[k],off);if(k==='head'){headAt=off;d.setUint32(off+8,0)}d.setUint32(r+4,sum(out.subarray(off,off+tables[k].length)));d.setUint32(r+8,off);d.setUint32(r+12,tables[k].length);off+=pad4(tables[k].length)});
 if(headAt)d.setUint32(headAt+8,(0xb1b0afba-sum(out))>>>0);return out}
export async function writeWoff(tables,kind='ttf'){const sfnt=writeSfnt(tables,kind),sd=view(sfnt),n=sd.getUint16(4),rows=[];for(let i=0;i<n;i++){const r=12+i*16,off=sd.getUint32(r+8),len=sd.getUint32(r+12),raw=sfnt.subarray(off,off+len),z=len>64?await pipe(raw,new CompressionStream('deflate')):raw;rows.push([sfnt.subarray(r,r+4),z.length<len?z:raw,len,sd.getUint32(r+4)])}
 const size=44+n*20+rows.reduce((s,x)=>s+pad4(x[1].length),0),out=new Uint8Array(size),d=view(out);d.setUint32(0,0x774f4646);d.setUint32(4,sd.getUint32(0));d.setUint32(8,size);d.setUint16(12,n);d.setUint32(16,sfnt.length);d.setUint16(20,1);let off=44+n*20;rows.forEach(([tag,data,len,cs],i)=>{const r=44+i*20;out.set(tag,r);d.setUint32(r+4,off);d.setUint32(r+8,data.length);d.setUint32(r+12,len);d.setUint32(r+16,cs);out.set(data,off);off+=pad4(data.length)});return out}
export function toBase64(bytes){let s='';for(let i=0;i<bytes.length;i+=24573)s+=btoa(String.fromCharCode(...bytes.subarray(i,i+24573)));return s}
const chars=bytes=>Math.ceil(bytes.length/3)*4+32;
const HEAVY=/bold|heavy|black|粗|超黑/i;
const mb=n=>(n/1048576).toFixed(1)+' MB';
// Turns a picked file into something small enough to live inside the page. `text` is what the page says now, so those characters are always kept.
export async function prepareFont(bytes,fileName='',text='',room=FONT_LIMITS.bytes){
 const kind=sniffFont(bytes),limit=Math.min(room,FONT_LIMITS.bytes),most=mb(limit*.75);if(!kind)throw Error('这不是能用的字体文件，请选 TTF、OTF、WOFF 或 WOFF2。');
 if(limit<20000)throw Error('字体空间已经用完，先删掉一款再上传。');
 const fallback=String(fileName).replace(/\.[^.]+$/,'').slice(0,60)||'我的字体',pack=(b,k,extra)=>({d:`data:font/${k};base64,${toBase64(b)}`,...extra});
 if(kind==='woff2'){if(chars(bytes)>limit)throw Error(`这个 WOFF2 有 ${mb(bytes.length)}，超过了 ${most}。换成同款的 TTF 文件上传，会自动精简到常用字。`);const v=woff2Variable(bytes);return pack(bytes,'woff2',{n:fallback,...(v?{v:true}:HEAVY.test(fallback)?{b:true}:{})})}
 const t=kind==='woff'?await readWoff(bytes):readTables(bytes);if(!t.cmap||!t.head)throw Error('这个字体文件不完整，换一个试试。');
 const bare=!t['OS/2'];if(bare&&t.hhea)t['OS/2']=plainOS2(t);
 const meta={n:(readNames(t)||fallback).slice(0,60)};if(t['OS/2']?.length>=10){const o=view(t['OS/2']);if((o.getUint16(8)&15)===2)meta.r=true;if(!t.fvar&&(o.getUint16(4)>=600||HEAVY.test(fallback)))meta.b=true}
 if(kind!=='ttc'&&!bare&&chars(bytes)<=limit)return pack(bytes,kind,{...meta,...(t.fvar?{v:true}:{})});
 // Too large as it is: keep common characters first, then only what the page uses.
 const page=new Set([...String(text)].map(c=>c.codePointAt(0)));for(let c=0x20;c<0x7f;c++)page.add(c);
 const cff=!t.glyf&&!!t['CFF '];if(!t.glyf&&!cff)throw Error(`这款字体有 ${mb(bytes.length)}，轮廓格式又比较特殊，没法自动精简。换成同款的 TTF 或 OTF 版本再上传。`);
 for(const wanted of [new Set([...commonChars(),...page]),page]){const cut=cff?trimCFFTables(t,wanted):trimTables(t,wanted);if(!cut||!cut.count)continue;const w=await writeWoff(cut.tables,cff?'otf':'ttf');if(chars(w)<=limit)return pack(w,'woff',{...meta,s:cut.count,...(wanted===page?{only:true}:{})})}
 throw Error(`这款字体太大，精简后仍超过 ${most}。换一款轻一些的字体试试。`);
}
