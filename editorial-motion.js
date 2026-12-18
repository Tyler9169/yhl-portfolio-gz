/* GSAP stages the existing layout; native scrolling and the entry fire stay independent. */
(()=>{
  'use strict';
  const root=document.documentElement;
  const all=s=>[...document.querySelectorAll(s)];
  const headings=all('.t-stagger');
  const blocks=all('[data-reveal], .project-card, .research-link, .heading-note');
  const header=document.querySelector('.site-header');
  const bar=document.querySelector('.reading-progress');
  const sections=all('main>section[id]');
  const nav=all('.desktop-nav a, .case-nav nav a');
  headings.forEach(el=>el.classList.add('is-shown'));
  blocks.forEach(el=>el.classList.add('is-visible'));
  if(!window.gsap || !window.ScrollTrigger)return;
  const {gsap,ScrollTrigger}=window;
  gsap.registerPlugin(ScrollTrigger);
  let media;
  function mount(){
    if(media || document.hidden)return;
    root.classList.add('gsap-motion');
    media=gsap.matchMedia();
    media.add({desktop:'(min-width: 801px)',mobile:'(max-width: 800px)',reduce:'(prefers-reduced-motion: reduce)'},context=>{
      const {desktop,reduce}=context.conditions;
      const distance=desktop?36:18;
      const entrances=[];
      if(!reduce){
        headings.forEach(heading=>{
          const lines=[...heading.querySelectorAll('.t-stagger-line')];
          const timeline=gsap.timeline({defaults:{duration:.75,ease:'power3.out'},scrollTrigger:{trigger:heading,start:'top 92%',once:true}});
          timeline.from(lines,{y:distance,opacity:0,stagger:.1,clearProps:'transform,opacity'},0);
          entrances.push([heading,timeline]);
        });
        blocks.forEach((el,index)=>{
          // Avoid double-moving children when their parent already reveals.
          if(el.parentElement.closest('[data-reveal]'))return;
          const tween=gsap.from(el,{y:distance,opacity:0,duration:.85,ease:'power3.out',delay:el.matches('.research-link')?(index%4)*.035:0,clearProps:'transform,opacity',scrollTrigger:{trigger:el,start:'top 94%',once:true}});
          entrances.push([el,tween]);
        });
        all('.project-card').forEach(card=>{
          gsap.fromTo(card,{'--art-shift':'18px'},{'--art-shift':'-18px',ease:'none',scrollTrigger:{trigger:card,start:'clamp(top bottom)',end:'clamp(bottom top)',scrub:.55}});
        });
        const work=document.querySelector('.work-visual');
        if(work)gsap.fromTo(work,{'--screen-shift':'24px'},{'--screen-shift':'-24px',ease:'none',scrollTrigger:{trigger:work,start:'clamp(top bottom)',end:'clamp(bottom top)',scrub:.65}});
        const portrait=document.querySelector('.about-portrait');
        if(portrait)gsap.fromTo(portrait,{'--portrait-shift':'14px'},{'--portrait-shift':'-14px',ease:'none',scrollTrigger:{trigger:portrait,start:'clamp(top bottom)',end:'clamp(bottom top)',scrub:.65}});
      }
      function sync(){
        header?.classList.toggle('is-scrolled',scrollY>40);
        let active=sections[0]?.id;
        for(const section of sections)if(section.getBoundingClientRect().top<innerHeight*.38)active=section.id;
        nav.forEach(link=>link.hash===`#${active}`?link.setAttribute('aria-current','location'):link.removeAttribute('aria-current'));
      }
      ScrollTrigger.create({start:0,end:'max',onUpdate:self=>{if(bar)bar.style.transform=`scaleX(${self.progress})`;sync();},onRefresh:sync});
      // Keyboard navigation must never land on a still-transparent entrance.
      const focus=event=>entrances.forEach(([el,animation])=>{if(el.contains(event.target))animation.progress(1);});
      document.addEventListener('focusin',focus);
      sync();
      return()=>document.removeEventListener('focusin',focus);
    });
    ScrollTrigger.refresh();
  }
  function unmount(){media?.revert();media=null;root.classList.remove('gsap-motion');}
  mount();
  const refresh=()=>{if(media)ScrollTrigger.refresh();};
  document.fonts?.ready.then(refresh);
  all('img').filter(img=>!img.complete).forEach(img=>img.addEventListener('load',refresh,{once:true}));
  document.addEventListener('visibilitychange',()=>document.hidden?unmount():mount());
  addEventListener('pagehide',unmount);
  addEventListener('pageshow',mount);
})();
