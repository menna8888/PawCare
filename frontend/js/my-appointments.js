(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const SLOTS = ['09:00','10:00','11:00','12:00','13:30','14:30','16:00','17:00'];
  let data = [], tab = 'upcoming', loading = false;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const token = () => window.PawCareAuth?.getAuthToken?.() || localStorage.getItem('pawcare_token') || '';
  const api = async (url, options = {}) => {
    const headers = { Authorization: `Bearer ${token()}`, ...(options.body ? {'Content-Type':'application/json'} : {}), ...(options.headers || {}) };
    const response = await fetch(url, { ...options, headers });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.message || `Request failed (${response.status})`);
    return result;
  };
  const dateOf = a => a.appointmentDate;
  const timeOf = a => a.appointmentTime;
  const at = a => new Date(`${dateOf(a)}T${timeOf(a)}`);
  const serviceName = a => a.service?.name || 'Grooming service';
  const petName = a => a.pet?.name || 'Pet';
  const petBreed = a => a.pet?.breed || a.pet?.species || '';
  const price = a => Number(a.service?.price || 0);
  const isUp = a => ['confirmed','pending'].includes(a.status) && at(a) >= new Date();
  const groups = {
    upcoming: isUp,
    past: a => a.status === 'done' || (['confirmed','pending'].includes(a.status) && at(a) < new Date()),
    cancelled: a => a.status === 'cancelled'
  };
  const fmtDate = a => at(a).toLocaleDateString('en-GB', { weekday:'long', day:'numeric', month:'long' });
  const fmtTime = t => new Date(`2000-01-01T${t}`).toLocaleTimeString('en-US', { hour:'numeric', minute:'2-digit' });
  const labels = { confirmed:'Confirmed', pending:'Awaiting confirmation', done:'Completed', cancelled:'Cancelled' };
  function toast(message) { const el = $('#toast'); el.textContent = message; el.classList.add('show'); clearTimeout(el._timer); el._timer = setTimeout(() => el.classList.remove('show'), 2800); }
  function localDay(offset = 0) { const d = new Date(); d.setDate(d.getDate()+offset); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }

  function render() {
    const q = $('#q').value.trim().toLowerCase(), pet = $('#petF').value;
    $('#cUp').textContent = data.filter(groups.upcoming).length;
    $('#cPast').textContent = data.filter(groups.past).length;
    $('#cCan').textContent = data.filter(groups.cancelled).length;
    const rows = data.filter(groups[tab]).filter(a => (!pet || petName(a) === pet) && (!q || [serviceName(a), petName(a), petBreed(a), a.groomer].join(' ').toLowerCase().includes(q))).sort((a,b) => tab === 'upcoming' ? at(a)-at(b) : at(b)-at(a));
    $('#list').innerHTML = loading ? '<div class="empty"><h3>Loading appointments…</h3></div>' : rows.length ? rows.map((a,i) => {
      const d = at(a), id = esc(a._id);
      return `<article class="appt" style="animation-delay:${i*60}ms"><div class="date"><b>${d.getDate()}</b><span>${d.toLocaleDateString('en-GB',{month:'short'})}</span></div>
        <div class="info"><h3>${esc(serviceName(a))} <span class="badge ${esc(a.status)}">${labels[a.status] || esc(a.status)}</span></h3>
        <div class="meta"><span>${a.pet?.species === 'Cat' ? '🐈' : '🐕'} <b>${esc(petName(a))}</b>${petBreed(a) ? ' · '+esc(petBreed(a)) : ''}</span><span>🕘 <b>${fmtTime(timeOf(a))}</b>, ${fmtDate(a)}</span><span>✂️ ${esc(a.groomer || 'PawCare team')}</span></div></div>
        <div class="side"><div class="price">${price(a).toLocaleString()} <small>EGP</small></div><div class="acts">${isUp(a) ? `<button data-a="cal" data-id="${id}">Add to calendar</button><button data-a="re" data-id="${id}">Reschedule</button><button class="danger" data-a="cx" data-id="${id}">Cancel</button>` : ''}</div></div></article>`;
    }).join('') : `<div class="empty"><h3>${tab==='upcoming'?'No upcoming visits':tab==='past'?'No past visits yet':'Nothing cancelled'}</h3><p>${q||pet?'No appointments match your search. Try clearing the filters.':'Your appointments from MongoDB will appear here.'}</p>${tab==='upcoming'?'<a class="btn-dark" href="booking.html">Book a service</a>':''}</div>`;
    stats();
  }
  function stats() {
    const upcoming = data.filter(groups.upcoming).sort((a,b)=>at(a)-at(b));
    const done = data.filter(a=>a.status==='done');
    $('#sUp').textContent=upcoming.length; $('#sDone').textContent=done.length;
    $('#sSpent').textContent=done.reduce((sum,a)=>sum+price(a),0).toLocaleString();
    const next=upcoming[0]; $('#nextTitle').textContent=next?`${serviceName(next)} for ${petName(next)}`:'No visit booked';
    $('#nextMeta').textContent=next?`${fmtDate(next)} at ${fmtTime(timeOf(next))} with ${next.groomer}`:'Book a service to see your next visit here.';
    tick();
  }
  function tick() {
    const next=data.filter(groups.upcoming).sort((a,b)=>at(a)-at(b))[0], el=$('#countdown');
    if(!next){el.innerHTML='';return;}
    let seconds=Math.max(0,Math.floor((at(next)-new Date())/1000));
    el.innerHTML=[['days',86400],['hours',3600],['min',60]].map(([label,n])=>{const v=Math.floor(seconds/n);seconds-=v*n;return `<span><b>${v}</b>${label}</span>`;}).join('');
  }
  async function loadAppointments() {
    loading=true; render();
    try {
      const result=await api('/api/appointments');
      data=Array.isArray(result)?result:(result.appointments||[]);
      const pets=[...new Set(data.map(petName))];
      $('#petF').innerHTML='<option value="">All pets</option>'+pets.map(p=>`<option value="${esc(p)}">${esc(p)}</option>`).join('');
    } catch(err) { data=[]; $('#list').innerHTML=`<div class="empty"><h3>Couldn't load appointments</h3><p>${esc(err.message)}</p><button class="btn-dark" id="retry">Try again</button></div>`; }
    loading=false; render();
  }
  function openModal(html) { $('#mBody').innerHTML=html; $('#modal').hidden=false; const f=$('#modal button, #modal input'); if(f)f.focus(); }
  const closeModal=()=>{$('#modal').hidden=true;};
  $('#modal').addEventListener('click',e=>{if(e.target.id==='modal'||e.target.dataset.close!=null)closeModal();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal();});
  function reschedule(a) {
    openModal(`<h2 id="mTitle">Reschedule visit</h2><p>${esc(serviceName(a))} for ${esc(petName(a))}. Your new time will be pending confirmation.</p><label for="nd">New date</label><input class="field" id="nd" type="date" min="${localDay()}" max="${localDay(60)}" value="${esc(a.appointmentDate)}"><label for="nt">New time</label><select class="field" id="nt">${SLOTS.map(t=>`<option value="${t}" ${t===a.appointmentTime?'selected':''}>${fmtTime(t)}</option>`).join('')}</select><div class="err" id="resErr"></div><div class="acts"><button data-close>Keep current time</button><button class="danger" id="ok">Confirm new time</button></div>`);
    $('#ok').onclick=async()=>{const date=$('#nd').value,time=$('#nt').value;if(!date){$('#resErr').textContent='Please choose a date.';return;}$('#ok').disabled=true;try{await api(`/api/appointments/${encodeURIComponent(a._id)}`,{method:'PUT',body:JSON.stringify({appointmentDate:date,appointmentTime:time})});closeModal();toast('Appointment rescheduled. Awaiting confirmation.');await loadAppointments();}catch(err){$('#resErr').textContent=err.message;$('#ok').disabled=false;}};
  }
  function calendar(a) {
    const start=new Date(`${a.appointmentDate}T${a.appointmentTime}`),end=new Date(+start+3600000),fmt=d=>d.toISOString().replace(/[-:]|\.\d{3}/g,'');
    const content=['BEGIN:VCALENDAR','VERSION:2.0','BEGIN:VEVENT',`DTSTART:${fmt(start)}`,`DTEND:${fmt(end)}`,`SUMMARY:PawCare - ${serviceName(a)} for ${petName(a)}`,'LOCATION:PawCare, Alexandria, Egypt','END:VEVENT','END:VCALENDAR'].join('\r\n');
    const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([content],{type:'text/calendar'}));link.download='pawcare-appointment.ics';link.click();URL.revokeObjectURL(link.href);toast('Calendar file downloaded');
  }
  $('#list').addEventListener('click',async e=>{
    if(e.target.id==='retry'){loadAppointments();return;}
    const button=e.target.closest('button[data-a]');if(!button)return;
    const appointment=data.find(a=>a._id===button.dataset.id);if(!appointment)return;
    if(button.dataset.a==='cal')calendar(appointment);
    if(button.dataset.a==='re')reschedule(appointment);
    if(button.dataset.a==='cx'){
      openModal(`<h2 id="mTitle">Cancel this visit?</h2><p>${esc(serviceName(appointment))} for ${esc(petName(appointment))} on ${fmtDate(appointment)} at ${fmtTime(appointment.appointmentTime)}.</p><div class="err" id="cancelErr"></div><div class="acts"><button data-close>Keep appointment</button><button class="danger" id="yes">Yes, cancel it</button></div>`);
      $('#yes').onclick=async()=>{const b=$('#yes');b.disabled=true;try{await api(`/api/appointments/${encodeURIComponent(appointment._id)}`,{method:'DELETE'});closeModal();toast('Appointment cancelled');await loadAppointments();}catch(err){$('#cancelErr').textContent=err.message;b.disabled=false;}};
    }
  });
  document.querySelectorAll('.tab').forEach(button=>button.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x===button));tab=button.dataset.tab;render();});
  $('#q').oninput=render;$('#petF').onchange=render;
  const root=document.documentElement,themeButton=$('#theme');
  const setTheme=t=>{root.dataset.theme=t;themeButton.textContent=t==='dark'?'☀️':'🌙';try{localStorage.setItem('pawcare-theme',t);}catch{}};
  let saved=null;try{saved=localStorage.getItem('pawcare-theme');}catch{}
  setTheme(saved||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));
  themeButton.onclick=()=>setTheme(root.dataset.theme==='dark'?'light':'dark');
  function init(){
    const loggedIn=Boolean(token());
    const current=window.PawCareAuth?.getCurrentUser?.()||{};
    $('#gate').hidden=loggedIn;$('#app').hidden=!loggedIn;
    $('#authLink').textContent=loggedIn?'Log Out':'Log In';$('#hello').textContent=loggedIn?`Hi, ${current.name||current.email?.split('@')[0]||'there'}`:'';
    if(loggedIn)loadAppointments();
  }
  $('#authLink').addEventListener('click',e=>{if(token()){e.preventDefault();window.PawCareAuth?.clearSession?.();location.href='login.html';}});
  init();
})();
