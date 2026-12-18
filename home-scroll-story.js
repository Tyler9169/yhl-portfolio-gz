(() => {
 if(!window.gsap||!window.ScrollTrigger)return;
 gsap.registerPlugin(ScrollTrigger);
 const media=gsap.matchMedia();
 media.add('(min-width: 901px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)',()=>{
  const ids=['home','experience','work','introduction'],panels=ids.map(id=>document.getElementById(id));
  const host=document.getElementById('webgl-host'),parent=host.parentNode,next=host.nextSibling;
  const stage=document.createElement('div');stage.className='story-stage';panels[0].before(stage);panels.forEach(p=>stage.append(p));stage.append(host);
  document.body.classList.add('portrait-story');host.classList.add('story-portrait');
  const cards=[...stage.querySelectorAll('.file-box')],nav=[...document.querySelectorAll('.site-nav a,.visual-nav a,header nav a')];
  const clamp=gsap.utils.clamp(0,1),mix=gsap.utils.interpolate,smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
  const state={p:0};let active=-1;
  const title=panels[0].querySelector('.hero-type'),type=title.querySelector('.hero-title-replay');
  const previousFont=title.style.fontSize;
  function fitTitle(){
   title.style.fontSize='100px';
   const natural=[...type.children].reduce((n,e)=>n+e.getBoundingClientRect().width,0);
   if(natural)title.style.fontSize=((innerWidth*.88-8)/natural*100)+'px';
  }
  fitTitle();document.fonts.ready.then(fitTitle);window.addEventListener('resize',fitTitle);
  const board=panels[2].querySelector('.file-boxes');
  const dock=document.createElement('button');dock.type='button';dock.className='toolbox-dock';dock.innerHTML='<span class="dock-kicker">YHL / CREATIVE SYSTEM</span><span class="dock-title">创作<br>工具</span><span class="dock-rule"></span><span class="dock-meta"><span>IDEA → STORY → FILM</span><span>04 / TOOLS ↗</span></span>';dock.setAttribute('aria-label','展开创作工具');dock.setAttribute('aria-expanded','false');dock.setAttribute('aria-controls','toolbox-links');
  board.id='toolbox-links';board.before(dock);
  const area=board.parentElement;
  const bookmarks=document.createElement('div');bookmarks.className='tool-bookmarks';area.append(bookmarks);
  function selectTool(index){if(index>=0&&(state.p<3.35||state.p>=5.35))return;cards.forEach((card,i)=>{const selected=i===index;card.classList.toggle('tool-selected',selected);card.inert=!selected;buttons[i]?.setAttribute('aria-expanded',String(selected))})}
  const buttons=cards.map((card,i)=>{const button=document.createElement('button');button.type='button';button.textContent=card.querySelector('.fb-name').textContent;button.setAttribute('aria-expanded','false');button.addEventListener('pointerenter',()=>selectTool(i));button.addEventListener('focus',()=>selectTool(i));button.addEventListener('click',()=>{selectTool(i);if(card.matches('a[href]'))card.click()});bookmarks.append(button);return button});
  function expand(open){area.classList.toggle('tools-open',open);dock.setAttribute('aria-expanded',String(open));if(!open)selectTool(-1)}
  const enter=()=>{if(state.p>=3.35&&state.p<5.35)expand(true)},leave=()=>{if(!area.contains(document.activeElement))expand(false)},focusout=()=>requestAnimationFrame(()=>{if(!area.contains(document.activeElement)&&!area.matches(':hover'))expand(false)});
  const toggle=()=>expand(true),escape=e=>{if(e.key==='Escape'){dock.focus();expand(false)}};
  dock.addEventListener('pointerenter',enter);area.addEventListener('focusin',enter);area.addEventListener('mouseleave',leave);area.addEventListener('focusout',focusout);area.addEventListener('keydown',escape);dock.addEventListener('click',toggle);expand(false);
  const revealTargets=[panels[3].querySelector('figure'),panels[3].querySelector('.introduction-copy')];
  const particleLayer=document.createElement('canvas');particleLayer.setAttribute('aria-hidden','true');Object.assign(particleLayer.style,{position:'absolute',inset:'0',width:'100%',height:'100%',zIndex:'6',pointerEvents:'none'});stage.append(particleLayer);
  const particleCtx=particleLayer.getContext('2d');let particleSamples=[],sampleW=0,sampleH=0;
  function prepareParticles(w,h){
   const source=document.createElement('canvas');source.width=Math.ceil(w/3);source.height=Math.ceil(h/3);const ctx=source.getContext('2d',{willReadFrequently:true});ctx.scale(1/3,1/3);
   const origin=stage.getBoundingClientRect(),img=revealTargets[0].querySelector('img'),box=img.getBoundingClientRect();
   if(!img.complete||!img.naturalWidth)return false;
   const ratio=Math.max(box.width/img.naturalWidth,box.height/img.naturalHeight),sw=box.width/ratio,sh=box.height/ratio;
   ctx.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,box.left-origin.left,box.top-origin.top,box.width,box.height);
   revealTargets[1].querySelectorAll('h2,p,button').forEach(el=>{
    const style=getComputedStyle(el),walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let node;
    const elementBox=el.getBoundingClientRect();let firstTextTop=null;ctx.fillStyle=style.color;ctx.font=`${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;ctx.textBaseline='alphabetic';
    while((node=walker.nextNode()))for(let i=0;i<node.length;i++){if(!node.data[i].trim())continue;const range=document.createRange();range.setStart(node,i);range.setEnd(node,i+1);const r=range.getBoundingClientRect();if(r.width&&r.height){if(firstTextTop===null)firstTextTop=r.top;const metrics=ctx.measureText(node.data[i]),ascent=metrics.fontBoundingBoxAscent||parseFloat(style.fontSize)*.8,descent=metrics.fontBoundingBoxDescent||parseFloat(style.fontSize)*.2;ctx.fillText(node.data[i],r.left-origin.left,elementBox.top-origin.top+(r.top-firstTextTop)+(parseFloat(style.lineHeight)-ascent-descent)/2+ascent)}}
   });
   const data=ctx.getImageData(0,0,source.width,source.height).data;particleSamples=[];
   for(let y=0;y<source.height;y+=2)for(let x=0;x<source.width;x+=2){const i=(y*source.width+x)*4;if(data[i+3]<80)continue;const seed=((x*173+y*137)%101)/101;particleSamples.push([x*3,y*3,data[i],data[i+1],data[i+2]])}
   particleLayer.width=w;particleLayer.height=h;sampleW=w;sampleH=h;window.dispatchEvent(new CustomEvent('yhl-portrait-target',{detail:{samples:particleSamples,width:w,height:h}}));return true;
  }
  function revealParticles(progress){
   const w=stage.clientWidth,h=stage.clientHeight;panels[3].style.backgroundColor=`rgba(23,27,25,${smooth((progress-.35)/.65)})`;
   const settled=smooth((progress-.32)/.68);revealTargets.forEach(target=>{target.style.opacity=settled});
   if(!particleSamples.length||sampleW!==w||sampleH!==h)prepareParticles(w,h);
   particleCtx.clearRect(0,0,w,h);
  }
  function draw(){
   const p=state.p,w=document.documentElement.clientWidth,h=innerHeight,a=smooth((p-.03)/.65),b=smooth((p-2.9)/.45),exit=smooth((p-5.35)/.4),burst=clamp((p-5.35)/.8),reveal=smooth((p-5.75)/.65);
   // Opaque directional exits: never crossfade two reading surfaces.
   const op=[p<.68?1:0,p>=.03&&p<3.35?1:0,p>=2.9&&p<5.75?1:0,reveal>0?1:0];
   panels.forEach((el,i)=>{gsap.set(el,{autoAlpha:op[i]});el.inert=op[i]<.5;el.style.pointerEvents=op[i]>.5?'auto':'none'});
   gsap.set(panels[0],{x:-w*a});
   gsap.set(title,{y:-h*smooth((p-.03)/.58)});
   gsap.set(panels[1],{x:w*(1-a)+w*smooth((p-2.9)/.45)});
   gsap.set(panels[2],{x:-w*(1-smooth((p-2.9)/.45))-w*exit});
   gsap.set(revealTargets,{clearProps:'transform'});
   revealParticles(reveal);
   let left=mix(w*.27,-w*.16,a);left=mix(left,w*.51,b);left=mix(left,w*.19,smooth(burst*5));
   // Keep the same portrait and full-viewport canvas through the explosion.
   gsap.set(host,{left:0,top:0,width:w,height:h,autoAlpha:1-smooth((p-6.25)/.35)});
   window.dispatchEvent(new CustomEvent('yhl-portrait-frame',{detail:{left,top:mix(h*.37,h*.06,a),width:mix(mix(w*.54,w*.78,a),w*.59,b),height:mix(mix(h*.78,h*1.48,a),h*1.24,b),yaw:-.16*a,burst,morph:smooth(burst),opacity:1-smooth((p-6.25)/.35)}}));
   gsap.set(revealTargets,{clearProps:'transform'});
   const chapter=p<1.15?0:p<3.35?1:p<6.6?2:3;
   if(chapter!==active){active=chapter;nav.forEach(a=>{const yes=a.getAttribute('href')==='#'+ids[chapter];a.classList.toggle('active',yes);if(yes)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}
  }
  const sequence=gsap.to(state,{p:8,ease:'none',onUpdate:draw,scrollTrigger:{trigger:stage,start:'top top',end:()=>'+='+innerHeight*3.2,pin:true,scrub:.2,invalidateOnRefresh:true,onRefresh:draw}});
  const positions={home:0,experience:2,work:4.2,introduction:7.4};
  function goToChapter(id){
   const trigger=sequence.scrollTrigger;
   const target=trigger.start+(trigger.end-trigger.start)*positions[id]/8;
   window.scrollTo({top:target,behavior:'instant'});
   ScrollTrigger.update();
  }
  const jump=e=>{const anchor=e.target.closest('a[href^="#"]');if(!anchor)return;const id=anchor.hash.slice(1);if(!(id in positions))return;e.preventDefault();e.stopImmediatePropagation();if(location.hash!==anchor.hash)history.pushState(null,'',anchor.hash);goToChapter(id)};
  const resample=()=>{particleSamples=[];draw()};
  window.addEventListener('yhl-portrait-ready',resample);document.fonts.ready.then(resample);revealTargets[0].querySelector('img').addEventListener('load',resample);
 const followHash=()=>{const id=location.hash.slice(1)||'home';if(id in positions)goToChapter(id)};
  window.addEventListener('hashchange',followHash);document.addEventListener('click',jump,true);draw();ScrollTrigger.refresh();
  const hash=location.hash.slice(1);if(hash in positions)requestAnimationFrame(()=>goToChapter(hash));
  return()=>{window.removeEventListener('yhl-portrait-ready',resample);revealTargets[0].querySelector('img').removeEventListener('load',resample);dock.remove();bookmarks.remove();particleLayer.remove();area.classList.remove('tools-open');dock.removeEventListener('pointerenter',enter);area.removeEventListener('mouseleave',leave);area.removeEventListener('focusin',enter);area.removeEventListener('focusout',focusout);area.removeEventListener('keydown',escape);window.removeEventListener('resize',fitTitle);title.style.fontSize=previousFont;panels[3].style.backgroundColor='';revealTargets.forEach(target=>{target.style.maskImage='';target.style.webkitMaskImage='';target.style.opacity=''});window.dispatchEvent(new CustomEvent('yhl-portrait-frame',{detail:null}));document.removeEventListener('click',jump,true);window.removeEventListener('hashchange',followHash);window.dispatchEvent(new CustomEvent('yhl-portrait-burst',{detail:0}));host.classList.remove('story-portrait');parent.insertBefore(host,next);panels.forEach(p=>{stage.before(p);p.inert=false;p.style.pointerEvents=''});cards.forEach(c=>{c.inert=false;c.style.pointerEvents=''});stage.remove();document.body.classList.remove('portrait-story')};
 });
 window.addEventListener('load',()=>ScrollTrigger.refresh(),{once:true});document.fonts.ready.then(()=>ScrollTrigger.refresh());
})();
