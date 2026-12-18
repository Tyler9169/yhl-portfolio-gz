/* Keep same-page navigation stable while images and ScrollTrigger refresh layout. */
(()=>{
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0;
  const stop=()=>{cancelAnimationFrame(frame);frame=0;};
  ['wheel','touchstart','pointerdown'].forEach(type=>addEventListener(type,stop,{passive:true}));
  addEventListener('keydown',event=>{if(['Escape','ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' '].includes(event.key))stop();});
  addEventListener('pagehide',stop);
  function destination(target){
    const padding=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;
    const margin=parseFloat(getComputedStyle(target).scrollMarginTop)||0;
    const top=target.getBoundingClientRect().top+scrollY-padding-margin;
    return Math.max(0,Math.min(top,document.documentElement.scrollHeight-innerHeight));
  }
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href]');
    if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||link.target||link.hasAttribute('download'))return;
    const url=new URL(link.href,location.href);
    if(url.origin!==location.origin||url.pathname!==location.pathname||url.search!==location.search||!url.hash)return;
    let target;try{target=document.getElementById(decodeURIComponent(url.hash.slice(1)));}catch{return;}
    if(!target||target.closest('dialog'))return;
    event.preventDefault();stop();
    if(location.hash!==url.hash)history.pushState(null,'',url.hash);
    const start=scrollY,begin=performance.now();
    function tick(now){
      const progress=reduce.matches?1:Math.min(1,(now-begin)/650);
      const eased=1-Math.pow(1-progress,3);
      scrollTo({top:start+(destination(target)-start)*eased,behavior:'instant'});
      if(progress<1)frame=requestAnimationFrame(tick);
      else{
        frame=0;
        const hadTabindex=target.hasAttribute('tabindex');
        if(!hadTabindex)target.setAttribute('tabindex','-1');
        target.focus({preventScroll:true});
        if(!hadTabindex)target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true});
      }
    }
    frame=requestAnimationFrame(tick);
  });
})();
