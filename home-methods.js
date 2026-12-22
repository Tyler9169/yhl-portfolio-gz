// Keep the full-screen introduction in place when changing its disclosure.
document.querySelectorAll('.working-methods summary').forEach(summary => {
  summary.addEventListener('click', event => {
    event.preventDefault();
    const scrollX = window.scrollX;
    const section = summary.closest('.introduction-page');
    const sectionTop = section.getBoundingClientRect().top;
    // Browser focus may reveal a summary before dispatching click.
    const scrollY = window.scrollY + (window.innerWidth > 700 && Math.abs(sectionTop) < 100 ? sectionTop : 0);
    const details = summary.parentElement;
    const shouldOpen = !details.open;
    document.querySelectorAll('.working-methods details').forEach(item => {
      item.open = item === details && shouldOpen;
    });
    requestAnimationFrame(() => window.scrollTo({left: scrollX, top: scrollY, behavior: 'instant'}));
  });
});

// Reveal brand and navigation as one unit after leaving the resting hero.
(() => {
  const mast = document.querySelector('.mast');
  if (!mast) return;
  const links = [...mast.querySelectorAll('nav a[href^="#"]')];
  const sections = links.map(link => document.querySelector(link.getAttribute('href')));
  let frame = 0;
  function update() {
    frame = 0;
    const visible = window.scrollY > 80 && !document.body.classList.contains('intro-running');
    mast.dataset.open = String(visible);
    mast.inert = !visible;
    mast.setAttribute('aria-hidden', String(!visible));
    if (document.body.classList.contains('portrait-story')) return;
    let current = 0;
    sections.forEach((section, index) => {
      if (section && section.getBoundingClientRect().top <= mast.offsetHeight + 40) current = index;
    });
    links.forEach((link, index) => {
      if (index === current) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  }
  function schedule() { if (!frame) frame = requestAnimationFrame(update); }
  const observer = new MutationObserver(schedule);
  observer.observe(document.body, {attributes:true, attributeFilter:['class']});
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
  window.addEventListener('axing-intro-end', schedule);
  update();
})();

// A replayable typographic entrance follows the existing particle opening.
(() => {
  const title = document.querySelector('.hero-title-replay');
  if (!title) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function reveal() {
    title.classList.remove('is-entering');
    if (reduced.matches) return;
    void title.offsetWidth;
    title.classList.add('is-entering');
  }
  title.addEventListener('click', reveal);
  document.querySelector('.intro-replay')?.addEventListener('click', reveal);
  window.addEventListener('axing-intro-start', reveal);
  window.addEventListener('axing-intro-end', () => title.classList.remove('is-entering')); 
  window.addEventListener('pageshow', () => {
    if (!document.body.classList.contains('intro-running')) reveal();
  });
  reduced.addEventListener('change', () => title.classList.remove('is-entering'));
})();
