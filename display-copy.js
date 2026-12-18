(() => {
 const skip='script,style,code,pre,textarea,input,.record-section';
 const clean=text=>text.replace(/。/g,'');
 function visit(root){
  if(root.nodeType===3){if(!root.parentElement?.closest(skip)&&root.data.includes('。'))root.data=clean(root.data);return}
  if(root.nodeType!==1||root.closest(skip))return;
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  let node;while((node=walker.nextNode()))if(!node.parentElement.closest(skip)&&node.data.includes('。'))node.data=clean(node.data);
 }
 function start(){visit(document.body);new MutationObserver(records=>{for(const record of records){if(record.type==='characterData')visit(record.target);else record.addedNodes.forEach(visit)}}).observe(document.body,{subtree:true,childList:true,characterData:true})}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
