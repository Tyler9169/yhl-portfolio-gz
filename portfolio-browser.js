(async()=>{
 const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let data;try{const r=await fetch('portfolio-browser-data.json?v=intuition-20261105');if(!r.ok)throw Error();data=await r.json()}catch{$('#account-panel').textContent='资料暂时加载失败，请刷新重试。';return}
 const dialog=$('#analysis-dialog');
 let active,trigger=null,triggerKey='';

/* ---------- small helpers ---------- */
 const AD={commercial:{label:'广告 / 商业合作'},organic:{label:'非广告'},pending:{label:'待确认'}};
 const adOf=w=>(w.ad&&AD[w.ad.status]?w.ad.status:'pending');
 const num=n=>n==null||Number.isNaN(n)?'—':(n>=10000?(n/10000).toFixed(1).replace(/\.0$/,'')+'万':Math.round(n).toLocaleString('zh-CN'));
 const mv=n=>{const v=parseCn(n);return v==null?'—':num(v)};
 const dateValue=d=>{const t=Date.parse(String(d).replaceAll('/','-'));return Number.isNaN(t)?0:t};
 const dstr=d=>String(d).replaceAll('/','.');
 const shortBrief=s=>{const text=String(s||'').trim();const sentence=text.split(/(?<=[。！？；])/)[0];return sentence.length>72?sentence.slice(0,72).replace(/[，、：；\s]+$/,'')+'…':sentence};
 const titleHead=w=>{const raw=String(w.title||'');const cut=raw.indexOf('#');const head=(cut>0?raw.slice(0,cut):raw).replace(/[\s·|｜,，、:：\-]+$/,'').trim();return head.length>=4?head:raw};
 const hasTags=w=>String(w.title||'').indexOf('#')>=0;
 const monthKey=d=>{const m=String(d).match(/(\d{4})[/\-.](\d{1,2})(?:[/\-.](\d{1,2}))?/);return m?+m[1]*10000+ +m[2]*100+ +(m[3]||1):0};
 const tenureRange=a=>{const m=String(a&&(a.archiveWindow||a.dates)||'').match(/(\d{4})\.(\d{2})(?:\.(\d{2}))?\s*[—–\-]\s*(\d{4})\.(\d{2})(?:\.(\d{2}))?/);return m?{start:+m[1]*10000+ +m[2]*100+ +(m[3]||1),end:+m[4]*10000+ +m[5]*100+ +(m[6]||31)}:null};
 const parseCn=s=>{if(s==null||s==='')return null;const m=String(s).replace(/[,，]/g,'').trim().match(/^(\d+(?:\.\d+)?)\s*(万|w|W)?$/);if(!m)return null;const v=Number(m[1])*(m[2]?10000:1);return Number.isFinite(v)?Math.round(v):null};
 const avatar=(a,key)=>key==='bin'?`<span class="avatar bin-avatar"><img src="${esc(a.avatar)}" alt="斌的世界头像"></span>`:a.avatar?`<img class="avatar avatar-${key}" src="${esc(a.avatar)}" alt="${esc(a.name)}">`:'<span class="avatar monogram" aria-label="直觉向量标识">IV</span>';

 function currentWorks(){const a=data[active],r=tenureRange(a);return (a.works||[]).filter(w=>{const k=monthKey(w.date);return r&&k>=r.start&&k<=r.end})}
 const nodeKey=w=>w&&w.url?String(w.url):`${(w&&w.date)||''}|${(w&&w.title)||''}`;

 $('.account-strip').innerHTML=Object.entries(data).map(([k,a])=>`<button class="account-choice" data-account="${k}" aria-pressed="false">${avatar(a,k)}<span><strong>${esc(a.name)}</strong><small>${esc(a.profile)}</small></span><b>↗</b></button>`).join('');

/* ---------- loaders ---------- */
 const BILI={},BENCH={};
 function loadBili(){return Promise.resolve(null)}
 function loadBench(){
  if(BENCH.ok)return Promise.resolve(BENCH.ok);
  if(!BENCH.loading)BENCH.loading=fetch('portfolio-gaohan-benchmarks.json?v=revision-25').then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{BENCH.ok=d;return d}).catch(()=>{BENCH.loading=null;return null});
  return BENCH.loading;
 }

/* ---------- platform identity ----------
   A Douyin work and a B站 work are the same piece only when an explicit,
   recorded mapping proves it. Similar titles or close dates are NOT enough,
   Mappings below come from the recorded 2026-11-01 manual comparison.
   Corresponding versions retain separate platform metrics. */
 const SAME_AS={"https://www.douyin.com/video/7588539816623623450":"https://www.bilibili.com/video/BV1zaByBXEm1/","https://www.douyin.com/video/7569862928107588902": "https://www.bilibili.com/video/BV18R2uB8EUv/", "https://www.douyin.com/video/7572853678604881158": "https://www.bilibili.com/video/BV1DgCCB2E5i/", "https://www.douyin.com/video/7575210540860050707": "https://www.bilibili.com/video/BV1WLULBMEJw/", "https://www.douyin.com/video/7578016670883532072": "https://www.bilibili.com/video/BV1wjUfB4EE1/", "https://www.douyin.com/video/7580416044196515122": "https://www.bilibili.com/video/BV1vp2JBwES4/", "https://www.douyin.com/video/7582898540595170587": "https://www.bilibili.com/video/BV1d8mEBhEKT/", "https://www.douyin.com/video/7601054316484447498": "https://www.bilibili.com/video/BV1vA6iBtELG/", "https://www.douyin.com/video/7585547132069825830": "https://www.bilibili.com/video/BV1YjqdBzE2o/", "https://www.douyin.com/video/7590651916317756714": "https://www.bilibili.com/video/BV1V1vZBrEYe/", "https://www.douyin.com/video/7593623611559202058": "https://www.bilibili.com/video/BV1qPrGBYEaQ/", "https://www.douyin.com/video/7595864395968728360": "https://www.bilibili.com/video/BV1dNkTBnESx/", "https://www.douyin.com/video/7598467900541914418": "https://www.bilibili.com/video/BV1CPzKBHEsG/", "https://www.douyin.com/video/7603632717418253619": "https://www.bilibili.com/video/BV19RFrzdEhR/", "https://www.douyin.com/video/7606598810579651880": "https://www.bilibili.com/video/BV1FqcpznEBM/", "https://www.douyin.com/video/7609047575014051124": "https://www.bilibili.com/video/BV1HHfLB8En1/"};
 const MATCH_EVIDENCE={"https://www.douyin.com/video/7569862928107588902": "用废料做珍贵的XO；11:47/11:48；开头黑衣人物、厨房灶台和锅画面一致", "https://www.douyin.com/video/7572853678604881158": "满级煎鱼技能12个不为人知的细节；抖音 28:33；开头同一灰衣蓝围裙人物、厨房和鱼盘", "https://www.douyin.com/video/7575210540860050707": "8个厨房不可思议技巧；14:41/14:42；厨房、人物及话题接续一致，截图已核；未逐秒比对", "https://www.douyin.com/video/7578016670883532072": "英国假鹅肝；19:07/19:08；开头厨房、人物及字幕一致，截图已核；未逐秒比对", "https://www.douyin.com/video/7580416044196515122": "老年小笼包；均 24:17；开头厨房、高寒及字幕一致，截图已核；未逐帧比对", "https://www.douyin.com/video/7582898540595170587": "纯素牛扒；29:22/29:27；开头成品特写及字幕一致，截图已核；时长差 5 秒，未证实剪辑完全一致", "https://www.douyin.com/video/7601054316484447498": "参加牛扒节，听听从业者现状；两端均17:32；开头均出现牛扒节现场、同一犬只/牵犬人物和灰衣高寒；截图由同任务执行者保存并已逐张查看。B站无字幕；抖音页仅有AI章节摘要", "https://www.douyin.com/video/7585547132069825830": "我的调味哲学：用废料；15:34/15:34；开头均为高寒白衣抬臂在深蓝厨房讲到差评，服装、构图、动作及场景一致；截图 cross-dy-7585547132069825830.png、cross-bili-BV1YjqdBzE2o.png，未逐秒比较。；参考 B 站公开 AI 字幕做同作版本摘要，互动指标按平台分别注明。", "https://www.douyin.com/video/7590651916317756714": "决定餐厅生死的一个环节；21:05/21:05；两端开头高寒在同一汽车驾驶位、黑衣系安全带的同段场景。截图 cross-dy-7590651916317756714.png、cross-bili-BV1V1vZBrEYe.png；未逐秒比较。；参考 B 站公开 AI 字幕做同作版本摘要，互动指标分别标注平台。", "https://www.douyin.com/video/7593623611559202058": "减少钱包压力的食材改造大法；12:58/12:59；两端开头黑衣高寒在同一蓝色厨房，站在高压锅旁同样姿态。截图 cross-dy-7593623611559202058.png、cross-bili-BV1qPrGBYEaQ.png；未逐秒比较。；参考 B 站公开 AI 字幕做同作版本摘要，互动指标分别标注平台。", "https://www.douyin.com/video/7595864395968728360": "进阶牛扒技能要搞懂的奇怪理论；17:03/17:04；两端开头灰衣高寒坐餐厅、双手抱头，背景桌椅酒瓶一致。截图 cross-dy-7595864395968728360.png、cross-bili-BV1dNkTBnESx.png；未逐秒比较。；可参考 B 站字幕进行同作版本摘要；平台互动指标分别标注。", "https://www.douyin.com/video/7598467900541914418": "一道甜品搞懂糯米和大米的底层区别；20:46/22:02；两端开头高寒黑衣在同一狭长厨房、相同机位讲话。截图 cross-dy-7598467900541914418.png、cross-bili-BV1CPzKBHEsG.png；未逐秒比较。；两端时长相差 76 秒，明显存在版本差异；只把 B 站字幕用于已确认共有部分的线索，不能把完整字幕或全片结论直接回填为抖音版；平台互动指标分别标注。", "https://www.douyin.com/video/7603632717418253619": "为了这颗糖，那个女孩背叛了全家；22:31/22:32；两端开头高寒穿黑衣在同一店铺，向画面右侧伸手。截图 cross-dy-7603632717418253619.png、cross-bili-BV19RFrzdEhR.png；未逐秒比较。；参考 B 站公开 AI 字幕做同作版本摘要；互动指标分平台注明。", "https://www.douyin.com/video/7606598810579651880": "当厨师前，你得学会什么？；26:08/26:09；两端开头高寒穿灰衬衫蓝围裙，在同一蓝色厨房整理衣服。截图 cross-dy-7606598810579651880.png、cross-bili-BV1FqcpznEBM.png；未逐秒比较。；参考 B 站公开 AI 字幕做同作版本摘要；互动指标分平台注明。", "https://www.douyin.com/video/7609047575014051124": "触类旁通的美食技能，做个不普通泡芙；29:04/29:05；两端开头灰衣高寒背对镜头在相同餐厅台面、同一中英字幕欢迎来到喜鹊派。截图 cross-dy-7609047575014051124.png、cross-bili-BV1HHfLB8En1.png；未逐秒比较。；参考 B 站公开 AI 字幕做同作版本摘要；互动指标分平台注明。"};

/* ---------- unified timeline data ---------- */
 const TL={items:[],sel:null,tab:'likes',hover:-1,ready:false,platform:'all',query:'',coverOnly:false};
 let railCleanup=()=>{};

 function biliWorks(){
  if(active!=='gaohan')return[];
  return (data[active].biliWorks||[]).filter(w=>{const r=tenureRange(data[active]),k=monthKey(w.date);return r&&k>=r.start&&k<=r.end}).map(w=>({platform:'bili',key:w.url,date:w.date,title:w.title,url:w.url,cover:w.cover||'',plays:parseCn(w.metrics?.plays??w.plays_display),playsText:w.plays_display,danmu:w.danmu_display,duration:w.duration,kind:w.kind,raw:w}));
 }
 function buildItems(){
  const dy=currentWorks().map(w=>({platform:'douyin',key:nodeKey(w),date:String(w.date).replaceAll('/','-'),title:w.title,url:w.url,
   cover:w.cover||'',plays:parseCn(w.metrics?.plays??w.metrics?.views),likes:parseCn(w.metrics?.likes),comments:parseCn(w.metrics?.comments),shares:parseCn(w.metrics?.shares),raw:w}));
  const bl=biliWorks(),byBvid=new Map(bl.map(b=>[b.key,b])),used=new Set(),out=[];
  dy.forEach(d=>{
   const b=byBvid.get(SAME_AS[d.url]);
   if(b){used.add(b.key);out.push({platform:'both',key:b.key,date:b.date,title:b.title,cover:b.cover||d.cover,douyin:d,bili:b})}
   else out.push({platform:'douyin',key:d.key,date:d.date,title:d.title,cover:d.cover,douyin:d});
  });
  bl.forEach(b=>{if(!used.has(b.key))out.push({platform:'bili',key:b.key,date:b.date,title:b.title,cover:b.cover,bili:b})});
  return out.sort((x,y)=>Date.parse(x.date)-Date.parse(y.date));
 }

/* ---------- account hero: intro / tenure / role on the left, portrait on the right ---------- */
 const archiveLabel=()=> '查看代表作品';
 const archiveTitle=key=>key==='intuition'?'内容制作与发布':'任职期账号作品';
 const accountProfiles = {
  gaohan: [{label:'鞑厨高寒 · 抖音主页', url:'https://www.douyin.com/user/MS4wLjABAAAA30pszVkKUounli_QXcGDDdvtSS95Ty3EVIC9rUfc7A8', image:'research/gaohan/portrait/gaohan-user-selected.png', alt:'鞑厨高寒在厨房中的肖像'}],
  bin: [{label:'斌的世界 · 抖音主页', url:'https://www.douyin.com/user/MS4wLjABAAAAyPJgvG9us2BPCv3dIjoh1ILAOQIBBzYajuFSn6u3FmvPXehXwJFMDmakdfIyS8j4', image:'assets/creator-portraits/bin-upperbody-ai.png', alt:'斌的世界人物半身像（AI 扩图）'}],
  intuition: [
   {label:'AI 破局者 · B站主页', url:'https://space.bilibili.com/270086306', image:'assets/intuition/breaker-clean.png', alt:'AI 破局者的 B站主页留存截图'},
   {label:'AI 航海员 · B站主页', url:'https://space.bilibili.com/3494378312042839', image:'assets/intuition/navb-clean.png', alt:'AI 航海员的 B站主页留存截图'},
   {label:'AI 航海员 · YouTube 频道', url:'https://www.youtube.com/channel/UCoP3AJXVGpgvzUDH9WcfSEw', image:'assets/intuition/navy-clean.png', alt:'AI 航海员的 YouTube 频道主页截图'}
  ]
 };
 const accountHero=(a,key)=>{
  const englishName={bin:'Bin’s World',gaohan:'Gao Han',intuition:'Intuition Vector'}[key];
  const figures=accountProfiles[key].map(profile=>`<figure><a href="${profile.url}" target="_blank" rel="noopener noreferrer"><span class="profile-snapshot"><img src="${profile.image}" alt="${profile.alt}"></span><span>${profile.label} ↗</span></a></figure>`).join('');
  return `<header class="profile-intro"><div class="ah-copy"><p class="ah-kicker">${esc(a.profile)}</p><h1>${esc(a.name)}<span class="ah-name-en">${englishName}</span></h1><dl class="ah-facts"><div><dt>${esc(a.dateLabel)}</dt><dd>${esc(a.dates)}</dd></div><div><dt>职责</dt><dd>${esc(a.role)}</dd></div></dl><p class="ah-line">${esc(a.summary)}</p><div class="profile-links"><a href="#portfolio-works">${archiveLabel(key)} ↓</a></div></div><div class="profile-media">${figures}</div></header>`;
 };
/* ---------- source chips: every screenshot shrinks to a small entry ---------- */
 const EVID_DIMS={'gaohan-creative-views.jpg':[995,610],'gaohan-creative-list90-1.jpg':[1018,630]};
 const dimsOf=src=>EVID_DIMS[String(src).split('/').pop()]||[1018,630];
 const srcChip=(src,label,alt)=>{const [w,h]=dimsOf(src);return `<button type="button" class="src-chip ev-zoom" data-src="${esc(src)}" data-alt="${esc(alt||label)}" data-w="${w}" data-h="${h}" aria-label="查看来源：${esc(alt||label)}">
   <img src="${esc(src)}" alt="" width="${w}" height="${h}" loading="lazy" decoding="async"><span>${esc(label)}</span><b aria-hidden="true">↗</b></button>`};

/* ---------- case blocks ---------- */
 const block=(n,title,lead,body)=>`<section${title==='代表案例与制作判断'?' id="case-review"':title==='调整前后，看具体画面'?' id="case-visual-compare"':''} class="case-block ${title==='受众画像'?'audience-section':title==='内容参考'?'reference-section':''}"><div class="case-main"><h3>${esc(title)}</h3>${lead?`<p class="case-lead">${esc(lead)}</p>`:''}<div class="case-body">${body}</div></div></section>`;

 function worksBlock(){
   const dyN=currentWorks().length,biliN=biliWorks().length;
   return {t:'作品浏览',l:'',b:`
    <p class="case-lead" id="works-count"></p>
    <div class="tl-wrap">
     <div class="tl-plot" id="works-timeline" tabindex="0" role="group" aria-label="账号资料目录：左右方向键切换，回车打开详情"></div>
     
    </div>
`};
 }
 function performanceBlock(){
   const dyN=currentWorks().length,biliN=biliWorks().length;
   return {t:'作品数据',l:'',b:`
    <div class="bars-head">
     <div class="bars-tabs" id="bars-tabs" role="group" aria-label="图表指标">
      <button type="button" data-tab="likes" aria-pressed="true">抖音点赞 <b>${dyN}</b></button>
      <button type="button" data-tab="plays" aria-pressed="false">B站播放 <b>${biliN}</b></button>
     </div>
     <div class="performance-count" id="performance-count"></div><div class="performance-total" id="performance-total"></div>
    </div>
    <div class="bars-plot" id="works-bars" tabindex="0" role="region" aria-label="作品数据图表，可左右滚动"></div>
`};
 }

 function caseToolsBlock(account){
  const cooking=account==='gaohan';
  const example=cooking?['从《东京大饭店》里挑出后厨分工和评星话题','用翻面动作和鱼皮特写拆解煎鱼步骤','把煎鱼火候和翻面时机写成口播提示']:['梳理 X 注册与会员订阅的常见问题','按操作顺序拆解 Claude Pro 订阅分镜','对照三种订阅方式，整理讲解词'];
  const items=account==='bin'?[
   {name:'动效镜头库',image:'assets/toolbox/motion-workbench-live.png',desc:'查找转场与镜头参考，辅助视频初剪。',url:'https://tyler9169.github.io/motion-shot-library/'},
   {name:'音效库',image:'assets/toolbox/sound-workbench-live.png',desc:'搜索、试听与下载转场音效。',url:'https://zup2885-cell.github.io/sound-effects-library/'}
  ]:[
   {name:'选题雷达',image:`assets/edition1218/${account}-radar.png`,desc:example[0],url:'https://wild-ai-topic-radar.yefengtage614.chatgpt.site'},
   {name:'创造',image:`assets/edition1218/${account}-studio.png`,desc:example[1],url:'creator-studio/'},
   {name:'文案工具',image:`assets/edition1218/${account}-script.png`,desc:example[2],url:'https://story-workbench-tyler-20261014.yefengtage614.chatgpt.site'}
  ];
  return {t:'小工具',l:'',b:`<div class="case-tools">${items.map((item,i)=>{
   const tag=item.url?'a':'article';
   return `<${tag} class="case-tool${item.image?' has-preview':''}"${item.url?` href="${esc(item.url)}" target="_blank" rel="noopener noreferrer"`:''}>${item.image?`<img class="tool-preview" src="${esc(item.image)}" alt="${esc(item.name)} · ${esc(item.desc)}" loading="lazy">`:''}<span class="case-tool-number">0${i+1}</span><div><h4>${esc(item.name)}</h4><p>${esc(item.desc)}</p></div>${item.url?'<span class="case-tool-arrow" aria-hidden="true">↗</span>':''}</${tag}>`;
  }).join('')}</div>`};
 }

 function renderPanel(){
  railCleanup();TL.platform='all';TL.query='';TL.coverOnly=false;
  const a=data[active],arc=a.archive||null,all=a.works||[];
  const head=accountHero(a,active);
  const cover=document.querySelector('.native-case-heading');
  if(cover)cover.innerHTML=head;

  if(active!=='intuition'&&!all.length&&!arc){$('#account-panel').innerHTML=`${head}`;return}

  const blocks=[];

  if(active!=='intuition')blocks.push(worksBlock(),performanceBlock());
  blocks.push(caseToolsBlock(active));
  $('#account-panel').innerHTML=(active==='intuition'?'':'<h2 class="archive-title">'+archiveTitle(active)+'</h2>')+blocks.map((x,i)=>block(String(i+1).padStart(2,'0'),x.t,x.l,x.b)).join('');
  if(active==='intuition')return;
  bindBizEntry();
  TL.items=buildItems();TL.sel=TL.sel&&TL.items.some(i=>i.key===TL.sel)?TL.sel:(TL.items.length?TL.items[0].key:null);TL.hover=-1;TL.ready=true;
  drawAll();
  bindBarsTabs();
  bindBarsNavigation();
  drawDonut();
  bindBenchEntry();
  return loadBili().then(()=>{if(active==='gaohan'){const before=TL.items.length;TL.items=buildItems();if(TL.items.length!==before){drawAll();bindBarsTabs()}}});
 }

/* ---------- selected work browser ---------- */
 const PL={douyin:{label:'抖音',color:'#e0a377'},bili:{label:'B站',color:'#ddc79e'},both:{label:'双平台',color:'#dbc398'}};
 const fdate=d=>String(d).slice(5).replace('-','.');
 const fdateFull=d=>String(d).replaceAll('-','.').replaceAll('/','.');

 function drawAll(){
  if(TL.tab==='likes'&&TL.items.find(i=>i.key===TL.sel)?.platform==='bili')TL.tab='plays';
  drawTimeline();drawBars();syncMetrics();
 }
 function syncMetrics(){
  if(active==='intuition')return;
  const dy=TL.items.filter(i=>i.douyin).map(i=>i.douyin),bl=TL.items.filter(i=>i.bili).map(i=>i.bili);
  const count=$('#works-count');if(count)count.textContent=`抖音 ${dy.length} 条${bl.length?` · B站 ${bl.length} 条`:''}`;
  const pc=$('#performance-count');if(pc)pc.innerHTML=`<strong>${TL.items.length}</strong><span>项作品记录</span>`;
  const total=(list,key)=>{const nums=list.map(x=>x[key]).filter(Number.isFinite);return {value:nums.length?mv(nums.reduce((a,b)=>a+b,0)):'—',n:nums.length}};
  const play=total(bl,'plays'),like=total(dy,'likes');
  $('#performance-total').innerHTML=`${bl.length?`<div><strong>${play.value}</strong><span>B站累计播放 · ${play.n}/${bl.length} 条</span></div>`:''}<div><strong>${like.value}</strong><span>抖音累计点赞 · ${like.n}/${dy.length} 条</span></div>`;
  const tabs=$('#bars-tabs');if(tabs){tabs.closest('.bars-head').hidden=!TL.items.length;tabs.querySelector('[data-tab="plays"]').hidden=!bl.length;tabs.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.tab===TL.tab));b.querySelector('b').textContent=b.dataset.tab==='plays'?`${play.n} 条`:`${like.n} 条`})}
 }


 function drawTimeline(){
  railCleanup();
  const host=$('#works-timeline');if(!host)return;
  if(!TL.items.length){host.innerHTML='<p class="case-idle">范围内资料整理中</p>';return}
  const months=[...new Set(TL.items.map(it=>String(it.date).slice(0,7)))];
  host.innerHTML=`<div class="works-toolbar"><label class="works-search"><span class="sr-only">搜索作品标题</span><input type="search" aria-label="搜索作品标题" placeholder="搜索作品标题" value="${esc(TL.query)}"></label><label class="works-month-label"><span class="sr-only">跳至月份</span><select class="works-month" aria-label="跳至月份"><option value="">跳至月份</option>${months.map(m=>`<option value="${esc(m)}">${esc(m.replace('-', ' 年 '))} 月</option>`).join('')}</select></label><button type="button" class="works-cover-filter" aria-pressed="${TL.coverOnly}">有封面</button><div class="works-navigation"><span class="works-count-visible" aria-live="polite" aria-atomic="true"></span><button type="button" class="works-prev" aria-label="上一组作品" aria-controls="work-rail">←</button><button type="button" class="works-next" aria-label="下一组作品" aria-controls="work-rail">→</button></div></div><div class="work-rail" id="work-rail" tabindex="0" role="region" aria-label="作品卡片，左右方向键切换，回车查看详情"></div><div class="works-empty" hidden><p>没有找到匹配的作品</p><button type="button">清除筛选</button></div>`;
  const rail=host.querySelector('.work-rail'),label=host.querySelector('.works-count-visible'),search=host.querySelector('input'),month=host.querySelector('.works-month'),coverFilter=host.querySelector('.works-cover-filter'),prev=host.querySelector('.works-prev'),next=host.querySelector('.works-next');
  let cards=[],visible=[],edgeRaf=0,edgeSpeed=0,edgeLast=0;
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stopEdge=()=>{edgeSpeed=0;edgeLast=0;if(edgeRaf)cancelAnimationFrame(edgeRaf);edgeRaf=0;rail.classList.remove('is-edge-scrolling')};
  const update=()=>{
   if(!cards.length){label.textContent='0 条';prev.disabled=next.disabled=true;return}
   const r=rail.getBoundingClientRect();
   const first=cards.findIndex(c=>c.getBoundingClientRect().right>r.left+2);
   const last=cards.findLastIndex(c=>c.getBoundingClientRect().left<r.right-2);
   label.textContent=`${Math.max(0,first)+1}–${Math.max(0,last)+1} / ${cards.length}`;
   prev.disabled=rail.scrollLeft<=2;next.disabled=rail.scrollLeft>=rail.scrollWidth-rail.clientWidth-2;
  };
  const mark=()=>cards.forEach(c=>{const selected=c.dataset.key===TL.sel;c.setAttribute('aria-current',String(selected))});
  const go=(i,focus=false,instant=false)=>{
   const card=cards[Math.max(0,Math.min(cards.length-1,i))];if(!card)return;
   TL.sel=card.dataset.key;mark();
   const left=card.getBoundingClientRect().left-rail.getBoundingClientRect().left+rail.scrollLeft;
   rail.scrollTo({left,behavior:instant||reduced()?'instant':'smooth'});
   if(focus)card.focus({preventScroll:true});update();
  };
  const renderCards=(restore=false)=>{
   stopEdge();
   const query=TL.query.trim().toLocaleLowerCase();
   visible=TL.items.map((it,index)=>({it,index})).filter(({it})=>(!query||`${it.title} ${it.date}`.toLocaleLowerCase().includes(query))&&(!TL.coverOnly||it.cover));
   rail.innerHTML=visible.map(({it,index})=>`<button type="button" class="work-feature" data-open-index="${index}" data-key="${esc(it.key)}" aria-label="查看作品：${esc(titleHead(it))}"><span class="work-cover">${it.cover?`<img src="${esc(it.cover)}" alt="" loading="lazy" decoding="async">`:'<span class="cover-missing">暂无封面</span>'}</span><span class="work-card-title">${esc(titleHead(it)).replace(/\s*(【[^】]+】)/g,'<span class="work-series">$1</span>')}</span></button>`).join('');
   cards=[...rail.querySelectorAll('[data-open-index]')];
   host.querySelector('.works-empty').hidden=!!cards.length;
   rail.hidden=!cards.length;
   month.querySelectorAll('option[value]').forEach(o=>{if(o.value)o.disabled=!visible.some(({it})=>it.date.startsWith(o.value))});
   const selected=restore?cards.findIndex(c=>c.dataset.key===TL.sel):-1;
   if(cards.length)go(selected>=0?selected:0,false,true);else update();
  };
  search.addEventListener('input',()=>{TL.query=search.value;month.value='';renderCards()});
  coverFilter.addEventListener('click',()=>{TL.coverOnly=!TL.coverOnly;coverFilter.setAttribute('aria-pressed',String(TL.coverOnly));month.value='';renderCards()});
  host.querySelector('.works-empty button').addEventListener('click',()=>{TL.query='';TL.coverOnly=false;search.value='';month.value='';coverFilter.setAttribute('aria-pressed','false');renderCards();search.focus({preventScroll:true})});
  month.addEventListener('change',()=>{const i=visible.findIndex(({it})=>it.date.startsWith(month.value));if(i>=0)go(i)});
  const page=direction=>{stopEdge();rail.scrollBy({left:direction*Math.max(1,rail.clientWidth-(cards[0]?.offsetWidth||0)*.25),behavior:reduced()?'instant':'smooth'})};
  prev.addEventListener('click',()=>page(-1));next.addEventListener('click',()=>page(1));
  rail.addEventListener('click',e=>{const b=e.target.closest('[data-open-index]');if(!b)return;stopEdge();TL.sel=b.dataset.key;mark();openItem(TL.items[Number(b.dataset.openIndex)],b)});
  rail.addEventListener('focusin',e=>{const card=e.target.closest('[data-open-index]');if(card){TL.sel=card.dataset.key;mark()}});
  host.onkeydown=e=>{
   if(e.target!==host&&e.target!==rail&&!e.target.closest('.work-feature'))return;
   if(!cards.length||!['ArrowLeft','ArrowRight','Home','End','Enter',' '].includes(e.key))return;
   const cur=Math.max(0,cards.findIndex(c=>c.dataset.key===TL.sel));
   if(e.key==='Enter'||e.key===' '){if(e.target.closest('.work-feature'))return;e.preventDefault();cards[cur].click();return}
   e.preventDefault();stopEdge();
   go(e.key==='Home'?0:e.key==='End'?cards.length-1:cur+(e.key==='ArrowLeft'?-1:1),true);
  };
  rail.addEventListener('scroll',update,{passive:true});
  const edgeTick=t=>{if(!rail.isConnected||document.hidden||dialog.open||!edgeSpeed){stopEdge();return}if(edgeLast)rail.scrollLeft+=edgeSpeed*Math.min(t-edgeLast,40)/1000;edgeLast=t;edgeRaf=requestAnimationFrame(edgeTick)};
  rail.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||reduced()||dialog.open)return;const rect=rail.getBoundingClientRect(),x=e.clientX-rect.left,edge=Math.min(150,rect.width*.18);edgeSpeed=x<edge?-520*(1-x/edge):x>rect.width-edge?520*(1-(rect.width-x)/edge):0;if(edgeSpeed&&!edgeRaf){rail.classList.add('is-edge-scrolling');edgeRaf=requestAnimationFrame(edgeTick)}if(!edgeSpeed)stopEdge()});
  rail.addEventListener('pointerleave',stopEdge);rail.addEventListener('pointerdown',stopEdge);
  const observer=new ResizeObserver(update);observer.observe(rail);
  railCleanup=()=>{stopEdge();observer.disconnect();host.onkeydown=null};
  renderCards(true);
 }
 function pickWork(index){if(!TL.items[index])return;TL.sel=TL.items[index].key;drawAll()}
 function idxOf(key){return TL.items.findIndex(i=>i.key===key)}
 function setHover(i){TL.hover=i}
/* ---------- bar chart, linked to the selected work ---------- */
 function barsData(){
  if(TL.tab==='plays')return TL.items.filter(i=>i.bili).map((i,j)=>({key:i.key,label:String(j+1),value:i.bili.plays,text:mv(i.bili.plays),title:titleHead(i)}));
  return TL.items.filter(i=>i.douyin).map((i,j)=>({key:i.key,label:String(j+1),value:i.douyin.likes,text:mv(i.douyin.likes),title:titleHead(i)}));
 }
 function drawBars(){
  const host=$('#works-bars');if(!host)return;
  const list=barsData(),mobile=window.innerWidth<=700;
  const note=$('#bars-note');
  if(note)note.textContent=TL.tab==='plays'
   ?`归档作品播放量 · 采集时累计值 · 未收录的数据不绘制柱体`
   :`抖音 · ${list.length} 条 · 归档累计点赞`;
  if(!list.length){host.innerHTML='<p class="bars-empty">该指标下暂无作品。</p>';return}
  const W=Math.max(600,host.clientWidth||640,list.length*64),H=mobile?220:260,L=mobile?30:44,R=mobile?8:16,T=18,B=mobile?26:30,base=H-B;
  if(!list.some(d=>d.value!=null)){host.innerHTML='<p class="bars-empty">该指标尚无已核验数据。</p>';return}
  const max=Math.max(1,...list.map(d=>d.value||0))*1.12;
  const step=(W-L-R)/list.length,bw=Math.max(16,Math.min(30,step-12));
  const color=TL.tab==='plays'?'#e3d1af':'#f1b989';
  const bars=list.map((d,i)=>{
   if(d.value==null)return '';
   const x=L+step*i+step/2,h=Math.max(3,(d.value||0)/max*(base-T-12)),sel=d.key===TL.sel;
   const half=Math.min(29,step*.44), y=base-h;
   const outline=`M${x-half},${base} C${x-half*.42},${base} ${x-half*.32},${y} ${x},${y} C${x+half*.32},${y} ${x+half*.42},${base} ${x+half},${base}`;
   return `<g class="bar-col light-peak${sel?' is-sel':''}" data-key="${esc(d.key)}" tabindex="0" role="button" aria-label="${esc(d.label)} ${esc(d.title)} ${TL.tab==='plays'?'播放':'点赞'}${esc(d.text)}">
    <rect x="${L+step*i}" y="${T}" width="${step}" height="${base-T+8}" fill="transparent"/>
    <path class="peak-fill" d="${outline}Z" fill="url(#work-peak-gradient)"/>
    <path class="peak-rim" d="${outline}" fill="none" stroke="${color}" stroke-width="1"/>
    <ellipse cx="${x}" cy="${base}" rx="${half*.72}" ry="3" fill="${color}" opacity=".13"/>
    <circle class="peak-tip" cx="${x}" cy="${y}" r="3" fill="${color}"/>
    <text class="bars-axis" x="${x}" y="${H-8}" text-anchor="middle">${esc(d.label)}</text><text class="bars-value" x="${x}" y="${Math.max(12,y-11)}" text-anchor="middle">${esc(d.text)}</text>
   </g>`;
  }).join('');
  const grid=[.25,.5,.75,1].map(f=>`<path d="M${L} ${base-f*(base-T-12)}H${W-R}" stroke="#b4aea2" stroke-opacity=".09" fill="none"/>`).join('');
  const oldScroll=host.scrollLeft;
  host.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="group" aria-label="${TL.tab==='plays'?'播放量':'抖音点赞'}作品光峰图"><defs><linearGradient id="work-peak-gradient" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".85"/><stop offset=".45" stop-color="${color}" stop-opacity=".38"/><stop offset="1" stop-color="${color}" stop-opacity=".025"/></linearGradient></defs>${grid}<path d="M${L} ${base}H${W-R}" stroke="${color}" stroke-opacity=".25"/>${bars}</svg>`;
  host.scrollLeft=oldScroll;
  host.querySelectorAll('.bar-col').forEach(g=>{
   const pick=()=>{TL.sel=g.dataset.key;TL.query='';TL.coverOnly=false;setHover(idxOf(TL.sel));drawTimeline();drawBars();const next=[...host.querySelectorAll('.bar-col')].find(n=>n.dataset.key===TL.sel);openItem(TL.items[idxOf(TL.sel)],next||g)};
   g.addEventListener('click',pick);
   g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}});
  });
 }
 function bindBarsTabs(){
  const tabs=$('#bars-tabs');if(!tabs||tabs.dataset.bound)return;tabs.dataset.bound='1';
  tabs.addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b||b.disabled)return;TL.tab=b.dataset.tab;
   const inTab=barsData().some(d=>d.key===TL.sel);
   if(!inTab){const list=barsData();if(list.length){TL.sel=list[list.length-1].key;setHover(idxOf(TL.sel));drawTimeline()}}
   tabs.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));drawBars();syncMetrics()});
 }

function bindBarsNavigation(){
  const host=$('#works-bars');if(!host)return;
  let raf=0,speed=0,last=0;
  const stop=()=>{speed=0;last=0;if(raf)cancelAnimationFrame(raf);raf=0};
  const tick=t=>{if(!host.isConnected||document.hidden||dialog.open||!speed){stop();return}if(last)host.scrollLeft+=speed*Math.min(t-last,40)/1000;last=t;raf=requestAnimationFrame(tick)};
  host.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const r=host.getBoundingClientRect(),x=e.clientX-r.left,edge=Math.min(150,r.width*.18);speed=x<edge?-520*(1-x/edge):x>r.width-edge?520*(1-(r.width-x)/edge):0;if(speed&&!raf)raf=requestAnimationFrame(tick);if(!speed)stop()});
  host.addEventListener('pointerleave',stop);host.addEventListener('pointerdown',stop);
 }


/* ---------- audience donut (one source, four stages) ---------- */
 function drawDonut(){
  const host=$('#aud-donut');if(!host){const chart=$('.gender-chart');if(chart){if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){chart.classList.add('is-visible');observer.disconnect()}},{threshold:.2});observer.observe(chart)}else chart.classList.add('is-visible')}return;}
  const parts=[['了解',291987,'#ddc79e'],['兴趣',87597,'#dbc398'],['喜欢',22372,'#e4d8c1'],['追随',193,'#e0a377']];
  const total=parts.reduce((s,p)=>s+p[1],0);
  const R=54,C=2*Math.PI*R;let off=0;
  const arcs=parts.map(([n,v,c])=>{const len=v/total*C;const a=`<circle class="donut-arc" r="${R}" cx="70" cy="70" fill="none" stroke="${c}" stroke-width="19" stroke-dasharray="${len} ${C-len}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`;off+=len;return a}).join('');
  const legend=parts.map(([n,v,c])=>`<li><i style="background:${c}"></i><span>${n}</span><b>${v/total*100<0.1?'&lt;0.1':(v/total*100).toFixed(1)}%</b><em>${v.toLocaleString('zh-CN')}</em></li>`).join('');
  host.innerHTML=`<svg viewBox="0 0 140 140" width="140" height="140" role="presentation" focusable="false">${arcs}
    <text x="70" y="66" text-anchor="middle" class="donut-num">${total.toLocaleString('zh-CN')}</text>
    <text x="70" y="84" text-anchor="middle" class="donut-lab">连接用户</text></svg>
   <ul class="donut-legend">${legend}</ul>`;
  if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){host.classList.add('is-visible');document.querySelector('.gender-chart')?.classList.add('is-visible');observer.disconnect()}},{threshold:.2});observer.observe(host)}else {host.classList.add('is-visible');document.querySelector('.gender-chart')?.classList.add('is-visible')};
 }

/* ---------- bench entry → modal ---------- */
 function bindBenchEntry(){
  const btn=$('#bench-entry');if(!btn||btn.dataset.bound)return;btn.dataset.bound='1';
  btn.addEventListener('click',openBench);
 }
 function openBench(){
  const d=$('#bench-dialog');if(!d)return;
  if(!d.open)d.showModal();document.body.style.overflow='hidden';$('.bd-close').focus();
  const body=$('#bd-body');
  if(d.dataset.loaded)return;
  body.innerHTML='<p class="detail-note">正在读取对标明细…</p>';
  loadBench().then(b=>{
   if(!b){body.innerHTML='<p class="detail-note">读取失败，刷新重试。</p>';return}
   d.dataset.loaded='1';buildBench(body,b);
  }).catch(()=>{body.innerHTML='<p class="detail-note">读取失败，刷新重试。</p>'});
 }
 function closeBench(){
  const d=$('#bench-dialog');if(!d)return;if(d.open)d.close();document.body.style.overflow='';
  ($('#bench-entry')||document.activeElement)?.focus?.({preventScroll:true});
 }
 function buildBench(body,b){
  const accs=b.accounts||[];
  body.innerHTML=`<div class="bd-tabs" role="group" aria-label="参考范围">
    <button type="button" data-region="priority" aria-pressed="true">优先 <b>${accs.filter(a=>a.star).length}</b></button>
    <button type="button" data-region="domestic" aria-pressed="false">国内／华语 <b>${accs.filter(a=>a.region==='domestic').length}</b></button>
    <button type="button" data-region="international" aria-pressed="false">国外 <b>${accs.filter(a=>a.region==='international').length}</b></button>
   </div>
   <p class="bd-meta"><span class="bd-count" aria-live="polite"></span></p>
   <div class="bd-list">${accs.map(a=>`<article class="bd-acc" data-region="${esc(a.region)}" data-star="${a.star?'1':'0'}" data-text="${esc([a.name,a.meta].join(' '))}">
     <header><span class="bd-rank">${String(a.rank).padStart(2,'0')}</span><b>${esc(a.name)}</b>${a.star?'<i class="bd-star">优先</i>':''}<span class="bd-sub">${esc(a.meta)}</span></header>
     <p class="bd-links">${a.accountUrl?`<a href="${esc(a.accountUrl)}" target="_blank" rel="noopener noreferrer">账号入口 ↗</a>`:''}${a.workUrl?`<a href="${esc(a.workUrl)}" target="_blank" rel="noopener noreferrer">核验原作 ↗</a>`:''}</p>
    </article>`).join('')}</div>
   <p class="detail-note bd-empty" hidden>没有符合条件的账号。</p>`;
  const state={region:'priority',q:''};
  const count=body.querySelector('.bd-count'),empty=body.querySelector('.bd-empty'),search=$('#bd-search');
  function apply(){
   const q=state.q.trim().toLowerCase();let shown=0;
   body.querySelectorAll('.bd-acc').forEach(el=>{
    const okR=state.region==='priority'?el.dataset.star==='1':el.dataset.region===state.region;
    const okQ=!q||el.dataset.text.toLowerCase().includes(q);
    el.hidden=!(okR&&okQ);if(okR&&okQ)shown++;
   });
   count.textContent=`${state.region==='priority'?'优先拆解':state.region==='domestic'?'国内／华语':'国外'} · ${shown} 个账号`;
   empty.hidden=shown>0;
   body.querySelectorAll('.bd-tabs button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.region===state.region)));
  }
  body.querySelector('.bd-tabs').addEventListener('click',e=>{const t=e.target.closest('[data-region]');if(!t)return;state.region=t.dataset.region;state.q='';if(search)search.value='';apply()});
  if(search){search.oninput=()=>{state.q=search.value;apply()}}
  apply();
 }

/* ---------- business (商单) compact overview → modal ---------- */
 function bindBizEntry(){
  const btn=$('#biz-open');if(!btn||btn.dataset.bound)return;btn.dataset.bound='1';
  btn.addEventListener('click',openBiz);$('#biz-open-text')?.addEventListener('click',openBiz);
 }
 function openBiz(){
  const a=data[active],arc=a&&a.archive,d=$('#biz-dialog'),body=$('#biz-body');
  if(!d||!arc||!(arc.deals||[]).length)return;
  const range=tenureRange(a);
  const rows=arc.deals.filter(x=>{const k=monthKey(x.date);return x.verified&&range&&k>=range.start&&k<=range.end}).map(x=>{
   const w=a.works.find(w=>w.url===x.url);
   return `<article class="biz-case">${w?.cover?`<img class="biz-case-cover" src="${esc(w.cover)}" alt="账号合作视频封面">`:''}<p class="eyebrow">${esc(fdateFull(x.date))} · 账号合作资料</p><h2>${esc(x.brand)}</h2><h3>${esc(x.title)}</h3><dl class="analysis-metrics"><div><dt>产品</dt><dd>国窖 1573 白酒</dd></div><div><dt>合作方式</dt><dd>巨量星图付费投放</dd></div></dl><p>${esc(x.evidence)}</p><p>${esc(x.note)}</p><a class="original-link" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">抖音原视频 ↗</a><p class="detail-note"><a href="research/account-data/gaohan.html" target="_blank" rel="noopener noreferrer">查看账号归档资料 ↗</a><br>来源：飞瓜商单详情 · 采集 ${esc(arc.sourceDate)}<br>账号合作参考 · 非本人已确认商单业绩</p></article>`;
  }).join('');
  body.innerHTML=rows;
  if(!d.open)d.showModal();document.body.style.overflow='hidden';$('.biz-close').focus();
 }
 function closeBiz(){
  const d=$('#biz-dialog');if(!d)return;if(d.open)d.close();document.body.style.overflow='';
  ($('#biz-open')&&$('#biz-open').isConnected?$('#biz-open'):$('.account-strip button[aria-pressed="true"]'))?.focus?.({preventScroll:true});
 }

/* ---------- work dialog (one item, per-platform metrics kept apart) ---------- */
 function openItem(it,node){
  trigger=node||null;triggerKey=it.key;
  const versions=[it.bili,it.douyin].filter(Boolean);
  const cover=it.cover?`<figure class="analysis-cover"><img src="${esc(it.cover)}" alt="${esc(titleHead(it))} 封面"></figure>`:'';
  const sections=versions.map(v=>{
   const w=v.raw,bili=v.platform==='bili',op=w.opening||{};
   const metrics=(bili?[['播放',v.plays],['点赞',w.interaction_display?.likes],['评论',w.interaction_display?.comments],['投币',w.interaction_display?.coins],['收藏',w.interaction_display?.favorites],['分享',w.interaction_display?.shares],['弹幕',v.danmu]]:[['播放',v.plays],['点赞',v.likes],['评论',v.comments],['收藏',w.metrics?.collections],['分享',v.shares]]).filter(([,n])=>parseCn(n)!=null);
   return `<section class="an-plat"><h3>${bili?'B站':'抖音'}</h3>${metrics.length?`<dl class="analysis-metrics">${metrics.map(([k,n])=>`<div><dt>${k}</dt><dd>${mv(n)}</dd></div>`).join('')}</dl>`:''}${w.description&&w.description!==titleHead(it)?`<p class="library-description">${esc(w.description)}</p>`:''}${w.analysis?.length?`<details class="analysis-more"><summary>内容拆解</summary>${w.analysis.map(([label,text])=>`<h4>${esc(label)}</h4><p>${esc(text)}</p>`).join('')}</details>`:''}${op.subtitle_based_analysis?`<details class="analysis-more"><summary>开头字幕分析</summary><p>${esc(op.subtitle_based_analysis)}</p><ul class="subtitle-evidence">${(op.subtitle_cues||[]).map(c=>`<li><time>${Number(c.start).toFixed(2)}–${Number(c.end).toFixed(2)}s</time> ${esc(c.text)}</li>`).join('')}</ul></details>`:''}</section>`;
  }).join('');
  $('#analysis-content').innerHTML=`${cover}<header class="analysis-heading"><p class="eyebrow">${esc(PL[it.platform].label)}</p><h2 id="analysis-title">${esc(titleHead(it))}</h2><div class="analysis-originals">${versions.map(v=>`<a class="original-link" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">打开${v.platform==='bili'?'B站':'抖音'}作品 ↗</a>`).join('')}</div>${sections}</header>`;
  if(!dialog.open)dialog.showModal();document.body.style.overflow='hidden';dialog.scrollTop=0;$('.close').focus();
 }

 function close(){
  if(dialog.open)dialog.close();
  document.body.style.overflow='';
  const rail=$('#works-timeline');
  const same=triggerKey&&rail?[...rail.querySelectorAll('.work-feature')].find(n=>n.dataset.key===triggerKey):null;
  const bar=triggerKey?[...document.querySelectorAll('.bar-col')].find(n=>n.dataset.key===triggerKey):null;
  const back=(trigger&&trigger.isConnected)?trigger:bar||same||rail?.querySelector('[data-open-index]')||rail||$('.account-strip button[aria-pressed="true"]');
  if(back&&back.focus)back.focus({preventScroll:true});
  trigger=null;triggerKey='';
 }

/* ---------- evidence lightbox ---------- */
 const evDialog=$('#evidence-dialog'),evImg=$('#evidence-img'),evCap=$('#evidence-caption'),evOrig=$('#evidence-original');
 let evTrigger=null;
 function openEvidence(btn){
  const src=btn.dataset.src;if(!src||!evDialog)return;
  evTrigger=btn;evImg.src=src;evImg.alt=btn.dataset.alt||'来源截图';
  if(btn.dataset.w)evImg.width=btn.dataset.w;if(btn.dataset.h)evImg.height=btn.dataset.h;
  evCap.textContent=btn.dataset.alt||'';evOrig.href=src;
  if(!evDialog.open)evDialog.showModal();
  document.body.style.overflow='hidden';$('.ev-close').focus();
 }
 function closeEvidence(){
  if(evDialog.open)evDialog.close();
  evImg.src='';document.body.style.overflow='';
  (evTrigger&&evTrigger.isConnected?evTrigger:$('.account-strip button[aria-pressed="true"]'))?.focus?.({preventScroll:true});
  evTrigger=null;
 }

/* ---------- wiring ---------- */
 document.addEventListener('click',e=>{const z=e.target.closest('.ev-zoom');if(z)openEvidence(z)});
 $('.close').addEventListener('click',close);
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}});
 dialog.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const items=[...dialog.querySelectorAll('button,a[href],summary')].filter(el=>el.getClientRects().length),first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}});
 $('.ev-close').addEventListener('click',closeEvidence);
 evDialog.addEventListener('cancel',e=>{e.preventDefault();closeEvidence()});
 evDialog.addEventListener('click',e=>{if(e.target===evDialog)closeEvidence()});
 evDialog.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const items=[...evDialog.querySelectorAll('button,a[href]')],first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}});
 const benchDialog=$('#bench-dialog');
 if(benchDialog){
  $('.bd-close').addEventListener('click',closeBench);
  benchDialog.addEventListener('cancel',e=>{e.preventDefault();closeBench()});
  benchDialog.addEventListener('click',e=>{if(e.target===benchDialog)closeBench()});
  benchDialog.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const items=[...benchDialog.querySelectorAll('button,a[href],input')],first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}});
 }
 const bizDialog=$('#biz-dialog');
 if(bizDialog){
  $('.biz-close').addEventListener('click',closeBiz);
  bizDialog.addEventListener('cancel',e=>{e.preventDefault();closeBiz()});
  bizDialog.addEventListener('click',e=>{if(e.target===bizDialog)closeBiz()});
  bizDialog.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const items=[...bizDialog.querySelectorAll('button,a[href]')],first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}});
 }
 $('.account-strip').addEventListener('click',e=>{const b=e.target.closest('[data-account]');if(!b)return;history.replaceState(null,'','#'+b.dataset.account);select(b.dataset.account,true)});
 document.addEventListener('click',e=>{
  const link=e.target.closest('.ah-explore');if(!link)return;
  const target=$('#works-timeline');if(!target)return;
  e.preventDefault();
  target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  target.focus({preventScroll:true});
 });
 window.addEventListener('hashchange',()=>{const key=location.hash.slice(1);if(data[key])select(key,true)});
 let rt;window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(TL.ready){drawBars();syncMetrics()}},160)});

 let selectionVersion=0;
 async function select(key,fromUser){
  const version=++selectionVersion;
  active=data[key]?key:'bin';
  document.body.dataset.account=active;
  $('.account-strip').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.account===active)));
  if(active==='gaohan')await loadBili();
  if(version!==selectionVersion)return;
  TL.sel=null;TL.hover=-1;TL.tab='likes';TL.ready=false;
  renderPanel();revealSections();
  if(fromUser){const p=$('.account-hero');if(p)p.scrollIntoView({block:'start'})}
 }
 let revealObserver;
 function revealSections(){
  revealObserver?.disconnect();
  const nodes=[...document.querySelectorAll('.case-main,.ah-copy')];
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  revealObserver=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('is-shown');revealObserver.unobserve(e.target)}}),{threshold:0});
  nodes.forEach(el=>{el.classList.add('t-stagger');[...el.children].forEach((c,i)=>{c.classList.add('t-stagger-line');if(i)c.classList.add('t-stagger-line--2')});revealObserver.observe(el)});
 }
 select(document.body.dataset.nativeCase || location.hash.slice(1));
})();
