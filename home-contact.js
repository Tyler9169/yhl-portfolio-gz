(() => {
 const dialog=document.querySelector('#contact-dialog');
 if(!dialog)return;
 const openers=[...document.querySelectorAll('[data-contact-open]')];
 const closeBtn=dialog.querySelector('[data-contact-close]');
 const status=dialog.querySelector('.contact-status');
 const wechat=dialog.querySelector('[data-copy-wechat]');
 const WECHAT='alpha-deadpool';
 let trigger=null,locked='';

 function open(event){
  trigger=event.currentTarget;
  locked=document.body.style.overflow;
  document.body.style.overflow='hidden';
  if(typeof dialog.showModal==='function')dialog.showModal();
  else dialog.setAttribute('open','');           /* very old browsers: at least visible */
  dialog.classList.add('is-open');
  closeBtn.focus({preventScroll:true});
 }
 function close(){
  if(dialog.open){
   if(typeof dialog.close==='function')dialog.close();
   else dialog.removeAttribute('open');
  }
  dialog.classList.remove('is-open');
  document.body.style.overflow=locked;
  if(status)status.textContent='';
  trigger?.focus({preventScroll:true});
 }
 openers.forEach(b=>b.addEventListener('click',open));
 closeBtn?.addEventListener('click',close);
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
 dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
 });
 dialog.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const items=[...dialog.querySelectorAll('button,a[href],[tabindex]:not([tabindex="-1"])')].filter(n=>!n.disabled);
  if(!items.length)return;
  const first=items[0],last=items.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
 });
 wechat?.addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(WECHAT);status.textContent='微信号已复制：'+WECHAT}
  catch{window.prompt('复制微信号，在微信中搜索添加',WECHAT);status.textContent='可以手动复制微信号 '+WECHAT}
 });
})();
