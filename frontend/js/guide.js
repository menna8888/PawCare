/* PawCare – Pet Care Guide page (member 7): articles, search, topic filter, favorites.
   Favorites are saved in the browser (localStorage) so they are still there after refresh. */
(function(){
 const $=id=>document.getElementById(id);

 /* ---------- 1) The articles (to add one, copy a block and change the text) ---------- */
 const ARTICLES=[
  {id:1,title:'How Often Should You Bathe Your Dog?',tag:'Bathing',time:4,img:'assets/images/dog-bath.jpg',
   sum:'Too many baths dry out the skin, too few leave a smell. Here is a simple schedule.',
   body:['Most healthy dogs are happy with a bath every four to six weeks. Dogs that swim, roll in dirt or have oily coats may need one a little more often.','Washing too often removes the natural oils that protect the skin, which can cause dryness and itching. Always use a shampoo made for dogs, never human shampoo.'],
   tips:['Brush before the bath to remove loose hair','Use lukewarm water, never hot','Rinse until the water runs clear','Dry the ears gently to avoid infections']},
  {id:2,title:'Brushing 101: Match the Brush to the Coat',tag:'Grooming',time:5,img:'assets/images/svc1.jpg',
   sum:'Short, long or curly coats each need a different brush and a different routine.',
   body:['Regular brushing keeps the coat shiny, spreads natural oils and helps you notice lumps, fleas or sore spots early.','Short coats do well with a rubber brush once a week. Long and curly coats need a slicker brush and a comb every day or two to stop painful tangles.'],
   tips:['Brush in the direction the hair grows','Be extra gentle behind the ears and under the legs','Praise and treat to make it a happy routine']},
  {id:3,title:'Trimming Nails Safely at Home',tag:'Nail Care',time:4,img:'assets/images/svc4.jpg',
   sum:'Short nails mean comfortable walking. Learn how to trim without hurting your pet.',
   body:['Nails that are too long can curl, crack and change the way your pet walks. Most pets need a trim every three to four weeks.','Cut only the tip, away from the pink area inside the nail (the quick). On dark nails, trim a tiny bit at a time and stop when you see a grey or black dot in the center.'],
   tips:['Use clippers made for pets','Keep styptic powder nearby just in case','If you feel nervous, book a nail care visit with us']},
  {id:4,title:'Making the First Grooming Visit Calm',tag:'Grooming',time:5,img:'assets/images/svc3.jpg',
   sum:'A few easy steps at home help your pet feel safe at the salon.',
   body:['A first visit can feel strange. Get your pet used to being touched on the paws, ears and tail a few days before, with plenty of treats.','Take a short walk before the appointment so your pet arrives relaxed, and let us know if your pet is shy or has any health problems.'],
   tips:['Do not feed a big meal just before the visit','Bring a favorite blanket or toy','Stay calm yourself, pets copy our mood']},
  {id:5,title:'Do Cats Really Need Baths?',tag:'Bathing',time:3,img:'assets/images/svc2.jpg',
   sum:'Cats clean themselves, but some situations call for a little help.',
   body:['Most cats keep themselves clean and rarely need a bath. Long-haired cats, older cats and cats with skin problems may need help from time to time.','Keep it short and quiet: warm water, a cat-safe shampoo, a soft towel and lots of reassurance. Never pour water over the face.'],
   tips:['Trim the nails first to protect yourself','Brush before and after bathing','Choose a calm, warm room']},
  {id:6,title:'Food for a Healthy Skin and Shiny Coat',tag:'Nutrition',time:6,img:'assets/images/guide-food.jpg',
   sum:'What your pet eats shows on the outside. Simple food choices that help.',
   body:['A dull coat and flaky skin can be a sign that the diet is missing something. Good quality protein and healthy fats such as omega-3 help the coat stay soft and strong.','Change food slowly over a week to avoid an upset stomach, and ask your vet before adding supplements.'],
   tips:['Always keep fresh water available','Avoid chocolate, grapes, onions and xylitol','Measure portions to keep a healthy weight']},
  {id:7,title:'Keeping Your Dog Cool in Summer',tag:'Health',time:4,img:'assets/images/hero-light.jpg',
   sum:'Hot Alexandria summers can be risky. Spot the signs of overheating early.',
   body:['Dogs cool down mainly by panting, so hot and humid days are hard for them. Walk early in the morning or after sunset, and never leave a pet in a parked car.','Heavy panting, drooling, weakness or a very red tongue are warning signs. Move your dog to shade, offer small sips of water and call a vet right away.'],
   tips:['Test the pavement with your hand before a walk','Keep shade and water everywhere','A clean, brushed coat helps air flow']},
  {id:8,title:'Dental Care Basics for Cats and Dogs',tag:'Health',time:5,img:'assets/images/guide-dental.jpg',
   sum:'Healthy teeth mean fresher breath and a happier pet. Start with these habits.',
   body:['Bad breath is often the first sign of plaque. Brushing a few times a week with pet toothpaste is the best way to protect teeth and gums.','Start slowly: let your pet taste the toothpaste, then touch the teeth with a finger, then use a soft brush. Never use human toothpaste.'],
   tips:['Chew toys can help reduce plaque','Book a yearly check with your vet','Watch for red or bleeding gums']},
  {id:9,title:'How to Reduce Shedding at Home',tag:'Grooming',time:4,img:'assets/images/faq.jpg',
   sum:'You cannot stop shedding, but you can make it much easier to live with.',
   body:['Shedding is normal, and it grows in spring and autumn. Brushing often takes hair out before it reaches your sofa.','A balanced diet and regular baths with a good conditioner also help loosen dead hair and keep the skin healthy.'],
   tips:['Use a de-shedding brush once or twice a week','Wash pet bedding every week','Vacuum slowly and often']},
{id:10,title:'Gentle Ear Cleaning: When and How',tag:'Health',time:4,img:'assets/images/guide-ear.jpg',
   sum:'Clean ears prevent itching and infections. Learn the safe way to do it.',
   body:['Healthy ears are light pink, clean and almost odor-free. Dogs with floppy ears and cats with lots of wax need a quick check every week or two.','Use only a cleaner made for pets and a soft cotton pad. Fill the ear canal with the cleaner, massage the base of the ear for a few seconds, let your pet shake, then wipe away what you can see.'],
   tips:['Never push cotton swabs deep into the ear','Stop and call a vet if you see redness, a bad smell or dark discharge','Dry the ears well after every bath','Our groomers can clean the ears during any visit']},
  {id:11,title:'Protecting Your Pet from Fleas and Ticks',tag:'Health',time:5,img:'assets/images/art-flea.svg',
   sum:'Fleas are small but cause big itching. Prevent them with a simple routine.',
   body:['Fleas jump from the garden, other animals or even your shoes. Signs include constant scratching, small black specks in the coat and red irritated skin.','Use a flea and tick product made for your pet\'s species and weight, and treat the home as well: wash bedding in hot water and vacuum often. Ask your vet before using any new product, especially on cats.'],
   tips:['Never use a dog product on a cat','Check the neck, belly and ears after outdoor walks','Treat all pets in the home at the same time']},
  {id:12,title:'Helping a Nervous Pet Relax',tag:'Grooming',time:5,img:'assets/images/cat-dark.jpg',
   sum:'Calm routines and gentle touch make grooming easier for shy pets.',
   body:['Some pets feel scared of noise, water or strangers. Short, positive sessions help them learn that grooming is safe.','Speak softly, move slowly and give a treat after each small step. A gentle massage along the back and shoulders can help a nervous pet breathe and relax.'],
   tips:['Keep sessions short and end on a happy note','Choose a quiet room with no sudden sounds','Tell our team if your pet is anxious so we can plan extra time']}
 ];
 const TAGS=['All','Grooming','Bathing','Nail Care','Health','Nutrition'];

 /* ---------- 2) State + favorites saved in the browser ---------- */
 const KEY='pawcare-favorites';
 let favs=new Set();
 try{favs=new Set(JSON.parse(localStorage.getItem(KEY)||'[]'))}catch(e){}
 function saveFavs(){try{localStorage.setItem(KEY,JSON.stringify([...favs]))}catch(e){}}
 const st={tag:'All',q:'',onlyFav:false};

 const grid=$('gdGrid'),chips=$('gdChips'),result=$('gdResult'),empty=$('gdEmpty');

 /* ---------- 3) Draw everything ---------- */
 const heart='<svg class="ic" aria-hidden="true"><use href="#i-heart"/></svg>';
 const clock='<svg class="ic" aria-hidden="true"><use href="#i-clock"/></svg>';

 function drawChips(){
  chips.innerHTML=TAGS.map(t=>'<button class="gd-chip'+(t===st.tag?' on':'')+'" data-tag="'+t+'" aria-pressed="'+(t===st.tag)+'">'+t+'</button>').join('');
 }
 function card(a){
  const on=favs.has(a.id);
  return '<article class="gd-card" data-id="'+a.id+'">'+
   '<div class="gd-card__img" data-open="'+a.id+'"><img src="'+a.img+'" alt="" loading="lazy">'+
   '<button class="gd-fav" data-fav="'+a.id+'" aria-pressed="'+on+'" aria-label="'+(on?'Remove from favorites: ':'Save to favorites: ')+a.title+'">'+heart+'</button></div>'+
   '<div class="gd-card__body"><div class="gd-meta"><span class="gd-tag">'+a.tag+'</span><span class="gd-time">'+clock+a.time+' min read</span></div>'+
   '<h2>'+a.title+'</h2><p>'+a.sum+'</p><button class="gd-read" data-open="'+a.id+'">Read article</button></div></article>';
 }
 function render(){
  const q=st.q.trim().toLowerCase();
  const list=ARTICLES.filter(a=>
   (!st.onlyFav||favs.has(a.id))&&(st.tag==='All'||a.tag===st.tag)&&
   (!q||(a.title+' '+a.sum+' '+a.tag+' '+a.body.join(' ')).toLowerCase().includes(q)));
  grid.innerHTML=list.map(card).join('');
  $('favCount').textContent=favs.size;
  result.textContent=list.length+(list.length===1?' article':' articles');
  empty.hidden=list.length>0;
  if(!list.length){
   if(st.onlyFav&&!favs.size){$('emptyTitle').textContent='No favorites yet';$('emptyText').textContent='Tap the heart on any article to save it here.';}
   else{$('emptyTitle').textContent='No articles found';$('emptyText').textContent='Try a different word or choose another topic.';}
  }
 }

 /* ---------- 4) Favorite on/off ---------- */
 function toggleFav(id){favs.has(id)?favs.delete(id):favs.add(id);saveFavs();render();if(openId===id)modalFav();}

 /* ---------- 5) Article pop-up ---------- */
 const modal=$('gdModal');let openId=null;
 function modalFav(){
  const on=favs.has(openId);
  $('mFav').setAttribute('aria-pressed',on);
  $('mFav').querySelector('span').textContent=on?'Saved to favorites':'Save to favorites';
 }
 function openArticle(id){
  const a=ARTICLES.find(x=>x.id===id);if(!a)return;openId=id;
  $('mImg').src=a.img;$('mTag').textContent=a.tag;$('mTime').textContent=a.time+' min read';$('mTitle').textContent=a.title;
  $('mText').innerHTML=a.body.map(p=>'<p>'+p+'</p>').join('')+'<h3>Quick tips</h3><ul>'+a.tips.map(t=>'<li>'+t+'</li>').join('')+'</ul>';
  modalFav();modal.showModal();
 }
 $('mClose').addEventListener('click',()=>modal.close());
 $('mFav').addEventListener('click',()=>toggleFav(openId));
 modal.addEventListener('click',e=>{if(e.target===modal)modal.close();});   /* click outside = close */
 modal.addEventListener('close',()=>{openId=null;});

 /* ---------- 6) Clicks ---------- */
 grid.addEventListener('click',e=>{
  const f=e.target.closest('[data-fav]');
  if(f){e.stopPropagation();toggleFav(+f.dataset.fav);return;}
  const o=e.target.closest('[data-open]');
  if(o)openArticle(+o.dataset.open);
 });
 chips.addEventListener('click',e=>{const b=e.target.closest('[data-tag]');if(!b)return;st.tag=b.dataset.tag;drawChips();render();});
 function setTab(fav){
  st.onlyFav=fav;
  $('tabAll').classList.toggle('on',!fav);$('tabAll').setAttribute('aria-selected',!fav);
  $('tabFav').classList.toggle('on',fav);$('tabFav').setAttribute('aria-selected',fav);
  render();
 }
 $('tabAll').addEventListener('click',()=>setTab(false));
 $('tabFav').addEventListener('click',()=>setTab(true));
 $('gdSearch').addEventListener('input',e=>{st.q=e.target.value;render();});

 drawChips();render();
})();
