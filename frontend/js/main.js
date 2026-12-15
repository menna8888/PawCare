(function(){
 /* ---------- Smooth page transitions (fade in on load, fade out when leaving) ---------- */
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
   if(u.protocol!=='http:'&&u.protocol!=='https:'&&u.protocol!=='file:')return;   /* mailto:, tel: ... */
   if(u.pathname===location.pathname&&u.search===location.search)return;          /* same page (#section) */
   e.preventDefault();
   document.documentElement.classList.add('pc-leaving');
   setTimeout(function(){location.href=u.href;},300);
  });
  window.addEventListener('pageshow',function(e){if(e.persisted)document.documentElement.classList.remove('pc-leaving');});
 })();

 const root=document.documentElement,KEY='pawcare-theme',$=id=>document.getElementById(id);

 /* ---------- Theme ---------- */
 const tbtn=$('themeToggle');
 function label(){const d=root.dataset.theme==='dark';tbtn.setAttribute('aria-label',d?'Switch to light theme':'Switch to dark theme');tbtn.title=tbtn.getAttribute('aria-label');}
 tbtn.addEventListener('click',()=>{const n=root.dataset.theme==='dark'?'light':'dark';root.dataset.theme=n;try{localStorage.setItem(KEY,n)}catch(e){}label();});
 label();

 /* ---------- Fit the 1280px design to narrower screens (821–1279px) ---------- */
 /* This file is shared by every page, so each block below only runs if its elements exist. */
 const fit=$('fit'),page=$('page');
 if(fit&&page){
  function scale(){
   const w=window.innerWidth;
   if(w<=820||w>=1280){page.style.transform='';fit.style.height='';return;}
   const s=w/1280;page.style.transform='scale('+s+')';fit.style.height=(4888*s)+'px';
  }
  scale();window.addEventListener('resize',scale);
 }

 /* ---------- Mobile menu ---------- */
 const nt=$('navToggle'),nl=$('navLinks');
 if(nt&&nl){
  nt.addEventListener('click',()=>{const o=nl.classList.toggle('open');nt.setAttribute('aria-expanded',o);});
  nl.addEventListener('click',e=>{if(e.target.closest('a')){nl.classList.remove('open');nt.setAttribute('aria-expanded','false');}});
 }

 /* ---------- Links to pages the team is still building ---------- */
 const PAGES={'my-pets':'my-pets.html','my-appointments':'my-appointments.html','pet-care-guide':'pet-care-guide.html','login':'login.html','logout':'logout.html','signout':'signout.html','my-account':'my-account.html','book-appointment':'booking.html','privacy-policy':'privacy-policy.html','terms-of-service':''};
 const toast=$('toast');let tt;
 function showToast(m){toast.textContent=m;toast.hidden=false;requestAnimationFrame(()=>toast.classList.add('show'));clearTimeout(tt);tt=setTimeout(()=>{toast.classList.remove('show');setTimeout(()=>{toast.hidden=true},300)},2600);}
 document.querySelectorAll('[data-page]').forEach(a=>{
  const f=PAGES[a.dataset.page];
  if(f){a.setAttribute('href',f);return;}
  a.addEventListener('click',e=>{e.preventDefault();showToast('This page is coming soon.');});
 });

 /* ---------- Section links (sections use display:contents on desktop, so scroll by Figma Y) ---------- */
 const Y={home:0,about:820,services:1180,faq:2430,gallery:3450,contact:4400};
 const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(fit&&page)document.querySelectorAll('a[href*="#"]:not([data-page])').forEach(a=>{
  const u=new URL(a.getAttribute('href'),location.href);
  if(!u.hash||u.pathname!==location.pathname)return;
  const id=u.hash.slice(1);if(!(id in Y))return;
  a.addEventListener('click',e=>{
   e.preventDefault();
   scrollToSection(id,reduce?'auto':'smooth');
   history.pushState(null,'',u.hash);
  });
 });
 function scrollToSection(id,behavior){
  const mobile=window.innerWidth<=820,el=$(id);
  const top=mobile&&el?el.getBoundingClientRect().top+scrollY:Y[id]*(page.getBoundingClientRect().width/1280)+fit.getBoundingClientRect().top+scrollY;
  scrollTo({top:Math.max(0,top),behavior});
 }
 /* Arriving from another page with a hash (e.g. privacy-policy.html → index.html#about) */
 if(fit&&page&&location.hash.slice(1) in Y)window.addEventListener('load',()=>scrollToSection(location.hash.slice(1),'auto'));

 /* ---------- FAQ accordion (one open at a time) ---------- */
 const fqs=[...document.querySelectorAll('.fq')];
 fqs.forEach(f=>f.querySelector('.fq-q').addEventListener('click',()=>{
  const open=!f.classList.contains('open');
  fqs.forEach(x=>{x.classList.remove('open');x.querySelector('.fq-q').setAttribute('aria-expanded','false');});
  if(open){f.classList.add('open');f.querySelector('.fq-q').setAttribute('aria-expanded','true');}
 }));

 /* ---------- Testimonials (2 per page, 4 pages; sample content) ---------- */
 if($('revTrack')){
 const R=[
  ['Nour','N','Dog owner','9 visits','The groomers were so gentle and my dog came home looking fresh and happy. Highly recommended.'],
  ['Mona','M','Cat parent','6 visits','Booking was quick and the bath was so calm that my cat did not mind at all.'],
  ['Omar','O','Dog owner','12 visits','The service was impeccable, the products were pet-safe and my dog was relaxed the whole time.'],
  ['Ahmed','A','Dog owner','27 visits','The attention to detail and the welcoming atmosphere made every visit stress free for us.'],
  ['Karim','K','Dog owner','5 visits','A careful hair trim and a friendly team. We will definitely be coming back.'],
  ['Youssef','Y','Cat parent','8 visits','They were patient and gentle during nail care. Easy to recommend to any pet owner.'],
  ['Tarek','T','Dog owner','14 visits','My dog is usually nervous, but the staff made him feel relaxed from the very start.'],
  ['Hossam','H','Cat parent','10 visits','Professional service from booking to pickup. Our go-to place for pet care.']];
 const track=$('revTrack'),dots=$('revDots'),mq=window.matchMedia('(max-width:820px)'),PAGESN=4;
 let p=2;                       // starts on the third page, like the Figma frame
 const per=()=>mq.matches?1:2;
 const star='<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-star"/></svg>';
 function card(r){return '<article class="rv"><span class="rv-av" aria-hidden="true">'+r[1]+'</span><h4 class="rv-name">'+r[0]+'</h4><div class="rv-meta"><span>'+r[2]+'</span><b>'+r[3]+'</b></div><div class="rv-stars" role="img" aria-label="5 out of 5 stars">'+star.repeat(5)+'</div><span class="rv-ago">6 months ago</span><p class="rv-txt">'+r[4]+'</p><span class="rv-g" aria-hidden="true"><svg class="ic"><use href="#i-paw"/></svg></span></article>';}
 function render(){
  const n=per(),count=Math.ceil(R.length/n),idx=((p%count)+count)%count;
  track.innerHTML=R.slice(idx*n,idx*n+n).map(card).join('');
  dots.innerHTML='';
  for(let k=0;k<count;k++){const d=document.createElement('i');if(k===idx)d.className='on';d.addEventListener('click',()=>{p=k;render();});dots.appendChild(d);}
  track.classList.remove('fade');void track.offsetWidth;track.classList.add('fade');
 }
 function go(s){const count=Math.ceil(R.length/per());p=((p+s)%count+count)%count;render();}
 $('revPrev').addEventListener('click',()=>go(-1));$('revNext').addEventListener('click',()=>go(1));
 mq.addEventListener('change',()=>{p=Math.min(p,Math.ceil(R.length/per())-1);render();});
 let sx=null;track.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});
 track.addEventListener('touchend',e=>{if(sx===null)return;const d=e.changedTouches[0].clientX-sx;sx=null;if(Math.abs(d)>40)go(d<0?1:-1);});
 render();
 }

 /* ---------- Services: landing cards + slider (loaded from the API) ---------- */
 const cardsBox=$('services'),stage=$('stage');
 if(cardsBox||stage){
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const imgSrc=s=>s.image||'assets/images/svc1.jpg';
  function failed(){
   if(cardsBox)cardsBox.innerHTML='<p class="svc-msg">Our services could not be loaded right now. Please try again in a moment.</p>';
   if(stage)stage.style.visibility='hidden';
  }
  function cards(list){
   if(!cardsBox)return;
   cardsBox.innerHTML=list.slice(0,4).map((s,i)=>'<a class="a card c'+(i+1)+'" style="left:'+(75+292*i)+'px;top:1263px" href="service-details.html?id='+encodeURIComponent(s._id)+'"><img width="254" height="373" loading="lazy" src="'+esc(imgSrc(s))+'" alt="'+esc(s.name)+'"><span>'+esc(s.category)+'</span></a>').join('');
  }
  function slider(S){
   if(!stage||!S.length)return;
   let si=0;
   function slide(){
    const n=S.length,g=k=>S[(si+k+n)%n];
    $('sMain').src=imgSrc(g(0));$('sMain').alt=g(0).name;$('sName').textContent=g(0).category;
    $('sR').src=imgSrc(g(1));$('sL').src=imgSrc(g(-1));
    stage.classList.remove('swap');void stage.offsetWidth;stage.classList.add('swap');
   }
   const sgo=s=>{si=(si+s+S.length)%S.length;slide();};
   $('sNext').addEventListener('click',()=>sgo(1));$('sPrev').addEventListener('click',()=>sgo(-1));$('sMain').addEventListener('click',()=>sgo(1));
   slide();stage.classList.remove('swap');
  }
  fetch('/api/services?featured=true&available=true')
   .then(r=>{if(!r.ok)throw new Error(r.status);return r.json();})
   .then(list=>{if(!Array.isArray(list)||!list.length)throw new Error('empty');cards(list);slider(list);})
   .catch(failed);
 }
})();
