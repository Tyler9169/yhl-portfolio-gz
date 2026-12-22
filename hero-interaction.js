(() => {
 const fine=matchMedia('(hover:hover) and (pointer:fine)'),reduce=matchMedia('(prefers-reduced-motion:reduce)');
 // Title and portrait are homepage-only extras: both are optional so the same pointer
 // also runs on the portfolio page, where neither element exists.
 const title=document.querySelector('.hero-type'),letters=[...document.querySelectorAll('.hero-title-replay i')],portrait=document.querySelector('.webgl-host');
 if(document.querySelector('.yhl-cursor'))return; // one instance only, even if the script is included twice
 const intro=document.querySelector('.hero-note.home-introduction');
 const glyphs=[];
 if(intro){
  intro.querySelectorAll('h2 span,.intro-practice').forEach(block=>{
   for(const node of [...block.childNodes]){
    if(node.nodeType!==Node.TEXT_NODE)continue;
    const fragment=document.createDocumentFragment();
    for(const char of node.data){
     if(/\s/.test(char)){fragment.append(char);continue;}
     const glyph=document.createElement('i');
     glyph.textContent=char;
     glyph.style.setProperty('--letter',glyphs.length/3);
     glyphs.push(glyph);
     fragment.append(glyph);
    }
    node.replaceWith(fragment);
   }
  });
  const replay=document.createElement('button');
  replay.type='button';
  replay.className='intro-replay';
  replay.setAttribute('aria-label','重播个人介绍和标题动效');
  intro.append(replay);
 }
 // Real targets for the 44px state: form controls plus anything exposed as a control to
 // assistive tech. Nothing here matches a bare container, so blank space stays at 26px.
 const TARGETS='a[href],button,summary,select,textarea,input,label[for],[role="button"],[role="link"],[role="tab"],[role="radio"],[role="checkbox"],[role="switch"],[role="menuitem"],[role="option"],[contenteditable="true"]';
 // Two thin square outlines, nothing else (merged from cursor-study 01 + 06 + 07):
 // outer square 26px on its edge, inner square 17.3px sitting 8/100 units (2.1px) off
 // centre, both spinning continuously in opposite directions — outer 1.6s clockwise,
 // inner 1.2s counter-clockwise, 45deg apart at rest — so no two edges ever align.
 // No solid core, no glow, no morph, no trail: the only hover change is scale.
 // The <i> layers carry the pointer translation, the <svg> inside carries rotation and
 // scale, so the drawn frame stays centred on the real hit point at every size.
 const square=(cls,pts)=>'<svg class="yhl-frame '+cls+'" viewBox="-50 -50 100 100" aria-hidden="true" focusable="false"><polygon points="'+pts+'"/></svg>';
 const cursor=document.createElement('div');cursor.className='yhl-cursor';cursor.setAttribute('aria-hidden','true');
 cursor.innerHTML='<i class="yhl-layer">'+square('yhl-frame--out','-50,-50 50,-50 50,50 -50,50')+'</i>'+
  '<i class="yhl-layer">'+square('yhl-frame--in','-25.33,-33.33 41.33,-33.33 41.33,33.33 -25.33,33.33')+'</i>';
 document.body.append(cursor);
 const layers=[...cursor.querySelectorAll('.yhl-layer')];
 let x=0,y=0,placeRaf=0,hoverRaf=0,active=false;
 const enabled=()=>fine.matches&&!reduce.matches;
 // Enter the top layer so dialogs opened with showModal() can never bury the cursor;
 // when a dialog opens it is stacked later, so re-enter to get back on top.
 // The system pointer may only be hidden (body.has-yhl-cursor) while the popover
 // is actually live — a failed/unsupported show must keep the native cursor.
 let popoverLive=false;
 const canPopover=typeof cursor.showPopover==='function';
 if(canPopover){cursor.setAttribute('popover','manual');try{cursor.showPopover();popoverLive=true}catch{document.documentElement.classList.add('yhl-no-popover')}}
 else document.documentElement.classList.add('yhl-no-popover');
 const restack=()=>{if(!canPopover)return;try{cursor.hidePopover()}catch{}try{cursor.showPopover()}catch{}};
 const dialogObs=new MutationObserver(muts=>{for(const m of muts)if(m.target.hasAttribute('open'))restack();});
 document.querySelectorAll('dialog').forEach(d=>{dialogObs.observe(d,{attributes:true,attributeFilter:['open']});d.addEventListener('close',restack);});
 let current=[];
 function clearLetters(){current.forEach(l=>{l.style.removeProperty('--lift');l.style.removeProperty('--magnify');l.style.removeProperty('--letter-color');});current=[];}
 function animateLetters(group){
  if(current!==group){clearLetters();current=group;}
  const weights=group.map(l=>{
   const r=l.getBoundingClientRect();
   const dx=Math.abs(x-r.left-r.width/2);
   if(group===letters)return [Math.max(0,1-dx/140),12];
   const dy=Math.max(0,Math.abs(y-r.top-r.height/2)-r.height*.45);
   return [Math.max(0,1-Math.hypot(dx/Math.min(95,r.height*2.3),dy/(r.height*.65))),Math.min(10,r.height*.16)];
  });
  group.forEach((l,i)=>{
   const [weight,lift]=weights[i];
   l.style.setProperty('--lift',-lift*weight+'px');
   l.style.setProperty('--magnify',1+.12*weight);
   l.style.setProperty('--letter-color',weight>.65?'#d2ec87':'inherit');
  });
 }
 // Exactly the pointer position on both layers — no lag, so there is no second copy to
 // smear behind the box and nothing to leave a ghost when the frame scales.
 function place(){placeRaf=0;const t='translate3d('+x+'px,'+y+'px,0)';for(const l of layers)l.style.transform=t;}
 function schedulePlace(){if(!placeRaf)placeRaf=requestAnimationFrame(place);}
 // Shared by pointermove / scroll / resize: recompute hover for the current fixed coordinates.
 function updateHover(){
  hoverRaf=0;
  cursor.classList.add('is-visible');if(popoverLive)document.body.classList.add('has-yhl-cursor');
  // An open modal disables ALL background hover (its backdrop is not hit-testable,
  // so elementFromPoint falls through to the page beneath): only interactive
  // elements inside the dialog can register as links; title/portrait never fire.
  const modal=document.querySelector('dialog[open]');
  const el=document.elementFromPoint(x,y);
  const overIntro=!modal&&intro&&intro.contains(el);
  let overTitle=false,overPortrait=false,nx=0,ny=0;
  if(!modal){
   if(title){
    const tr=title.getBoundingClientRect();
    overTitle=x>=tr.left&&x<=tr.right&&y>=tr.top&&y<=tr.bottom;
   }
   // Portrait hover is a raycast against the drawn points, never its bounding box,
   // so the empty area around the figure cannot enlarge the frame.
   if(portrait&&!overTitle&&!overIntro&&typeof window.yhlPortraitHitTest==='function'){
    const pr=portrait.getBoundingClientRect();
    if(pr.width>0&&pr.height>0){nx=(x-pr.left)/pr.width;ny=(y-pr.top)/pr.height;overPortrait=window.yhlPortraitHitTest(x,y);}
   }
  }
  const hit=el&&el.closest&&el.closest(TARGETS);
  const overLink=!!hit&&(!modal||modal.contains(hit));
  cursor.dataset.mode=overTitle||overIntro?'title':overPortrait?'portrait':overLink?'link':'idle';
  if(overTitle)animateLetters(letters);
  else if(overIntro)animateLetters(glyphs);
  else if(current.length)clearLetters();
  if(portrait)window.dispatchEvent(new CustomEvent('yhl-portrait-hover',{detail:{active:overPortrait,nx,ny}}));
 }
 function scheduleHover(){if(!hoverRaf)hoverRaf=requestAnimationFrame(updateHover);}
 function leave(){if(!active)return;active=false;cancelAnimationFrame(hoverRaf);cancelAnimationFrame(placeRaf);hoverRaf=0;placeRaf=0;cursor.classList.remove('is-visible');document.body.classList.remove('has-yhl-cursor');clearLetters();if(portrait)window.dispatchEvent(new CustomEvent('yhl-portrait-hover',{detail:{active:false}}));}
 window.addEventListener('pointermove',e=>{
  if(!enabled()||e.pointerType!=='mouse'){leave();return;}
  x=e.clientX;y=e.clientY;active=true;
  schedulePlace();scheduleHover();
 },{passive:true});
 // Scrolling keeps the frame at the current coordinates and the system pointer hidden;
 // only the hover mode is recomputed against the live layout and portrait projection.
 // Capture phase so the portfolio's inner scroll containers (rails, records, benchmark
 // list) also refresh the hover mode, not just the window scroll.
 document.addEventListener('scroll',()=>{if(active&&enabled())scheduleHover();},{passive:true,capture:true});
 window.addEventListener('resize',()=>{if(active&&enabled())scheduleHover();});
 window.addEventListener('axing-intro-start',leave);document.documentElement.addEventListener('pointerleave',leave);window.addEventListener('blur',leave);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)leave();});fine.addEventListener('change',leave);reduce.addEventListener('change',leave);
 window.addEventListener('keydown',e=>{if(e.key==='Tab')leave();});
})();
