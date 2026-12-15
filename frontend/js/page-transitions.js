/* Shared page transition: identical to the behavior in js/main.js. */
(function(){
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const css=document.createElement('style');
 css.textContent='@keyframes pcIn{from{opacity:0;transform:translateY(14px)}}'+
  'body{animation:pcIn .5s ease backwards}'+
  'html.pc-leaving body{opacity:0;transform:translateY(-10px);transition:opacity .3s ease,transform .3s ease}';
 document.head.appendChild(css);
 document.addEventListener('click',function(e){
  if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const a=e.target.closest('a[href]');
  if(!a||a.target==='_blank'||a.hasAttribute('download'))return;
  const u=new URL(a.href,location.href);
  if(u.origin!==location.origin&&u.protocol.indexOf('http')===0&&location.protocol!=='file:')return;
  if(u.protocol!=='http:'&&u.protocol!=='https:'&&u.protocol!=='file:')return;
  if(u.pathname===location.pathname&&u.search===location.search)return;
  e.preventDefault();
  document.documentElement.classList.add('pc-leaving');
  setTimeout(function(){location.href=u.href;},300);
 });
 window.addEventListener('pageshow',function(e){if(e.persisted)document.documentElement.classList.remove('pc-leaving');});
})();
