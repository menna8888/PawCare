(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const USER = 'pawcare.user', SLOTS = ['09:00','10:00','11:00','12:00','13:30','14:30','16:00','17:00'];
  const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const seed = () => [
    { id: 1, service: 'Pet Grooming', pet: 'Max', breed: 'Golden Retriever', icon: '🐕', groomer: 'Nour Hassan', date: day(2), time: '10:00', price: 450, status: 'confirmed' },
    { id: 2, service: 'Bathing', pet: 'Luna', breed: 'British Shorthair', icon: '🐈', groomer: 'Omar Said', date: day(6), time: '13:30', price: 300, status: 'pending' },
    { id: 3, service: 'Nail Care', pet: 'Coco', breed: 'Shih Tzu', icon: '🐕', groomer: 'Mariam Adel', date: day(11), time: '16:00', price: 120, status: 'confirmed' },
    { id: 4, service: 'Hair Trimming', pet: 'Coco', breed: 'Shih Tzu', icon: '🐕', groomer: 'Nour Hassan', date: day(-12), time: '11:00', price: 280, status: 'done' },
    { id: 5, service: 'Ear Cleaning', pet: 'Milo', breed: 'Tabby', icon: '🐈', groomer: 'Omar Said', date: day(-30), time: '12:00', price: 90, status: 'done' },
    { id: 6, service: 'Spa Massage', pet: 'Max', breed: 'Golden Retriever', icon: '🐕', groomer: 'Mariam Adel', date: day(-45), time: '14:30', price: 350, status: 'done' },
    { id: 7, service: 'Flea Treatment', pet: 'Luna', breed: 'British Shorthair', icon: '🐈', groomer: 'Omar Said', date: day(-8), time: '09:00', price: 200, status: 'cancelled' }
  ];
  let data = [], user = null, tab = 'upcoming';
  const getUser = () => { for (const k of ['pawcare-session', USER]) { try { const u = JSON.parse(localStorage.getItem(k)); if (u) return u; } catch {} } return null; };
  const key = () => 'pawcare.appointments.' + (user.email || 'guest');
  const save = () => { try { localStorage.setItem(key(), JSON.stringify(data)); } catch {} };
  const at = a => new Date(`${a.date}T${a.time}`);
  const isUp = a => ['confirmed', 'pending'].includes(a.status) && at(a) >= new Date();
  const groups = {
    upcoming: isUp,
    past: a => a.status === 'done' || (['confirmed', 'pending'].includes(a.status) && at(a) < new Date()),
    cancelled: a => a.status === 'cancelled'
  };
  const fmtDate = a => at(a).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtTime = t => new Date(`2000-01-01T${t}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const label = { confirmed: 'Confirmed', pending: 'Awaiting confirmation', done: 'Completed', cancelled: 'Cancelled' };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2600); }

  function render() {
    const q = $('#q').value.trim().toLowerCase(), pet = $('#petF').value;
    $('#cUp').textContent = data.filter(groups.upcoming).length;
    $('#cPast').textContent = data.filter(groups.past).length;
    $('#cCan').textContent = data.filter(groups.cancelled).length;
    const rows = data.filter(groups[tab])
      .filter(a => (!pet || a.pet === pet) && (!q || [a.service, a.pet, a.groomer, a.breed].join(' ').toLowerCase().includes(q)))
      .sort((a, b) => tab === 'upcoming' ? at(a) - at(b) : at(b) - at(a));
    $('#list').innerHTML = rows.length ? rows.map((a, i) => {
      const d = at(a);
      return `<article class="appt" style="animation-delay:${i * 60}ms">
        <div class="date"><b>${d.getDate()}</b><span>${d.toLocaleDateString('en-GB', { month: 'short' })}</span></div>
        <div class="info"><h3>${esc(a.service)} <span class="badge ${a.status}">${label[a.status]}</span></h3>
          <div class="meta"><span>${a.icon} <b>${esc(a.pet)}</b> · ${esc(a.breed)}</span><span>🕘 <b>${fmtTime(a.time)}</b>, ${fmtDate(a)}</span><span>✂️ ${esc(a.groomer)}</span></div></div>
        <div class="side"><div class="price">${a.price} <small>EGP</small></div>
          <div class="acts">${isUp(a)
            ? `<button data-a="cal" data-id="${a.id}">Add to calendar</button><button data-a="re" data-id="${a.id}">Reschedule</button><button class="danger" data-a="cx" data-id="${a.id}">Cancel</button>`
            : `<button data-a="again" data-id="${a.id}">Book again</button>`}</div></div></article>`;
    }).join('') : `<div class="empty"><h3>${tab === 'upcoming' ? 'No upcoming visits' : tab === 'past' ? 'No past visits yet' : 'Nothing cancelled'}</h3>
      <p>${q || pet ? 'No appointments match your search. Try clearing the filters.' : tab === 'upcoming' ? 'Your pet is due some pampering. Pick a service and a time.' : 'Completed visits will show up here.'}</p>
      ${tab === 'upcoming' ? '<a class="btn-dark" href="booking.html">Book a service</a>' : ''}</div>`;
    stats();
  }

  function stats() {
    const up = data.filter(groups.upcoming).sort((a, b) => at(a) - at(b)), done = data.filter(a => a.status === 'done');
    $('#sUp').textContent = up.length; $('#sDone').textContent = done.length;
    $('#sSpent').textContent = done.reduce((s, a) => s + a.price, 0).toLocaleString();
    const n = up[0];
    $('#nextTitle').textContent = n ? `${n.service} for ${n.pet}` : 'No visit booked';
    $('#nextMeta').textContent = n ? `${fmtDate(n)} at ${fmtTime(n.time)} with ${n.groomer}` : 'Book a service to see your countdown here.';
    tick();
  }
  function tick() {
    if (!user) return;
    const n = data.filter(groups.upcoming).sort((a, b) => at(a) - at(b))[0], c = $('#countdown');
    if (!n) { c.innerHTML = ''; return; }
    let s = Math.max(0, Math.floor((at(n) - new Date()) / 1000));
    const p = [['days', 86400], ['hours', 3600], ['min', 60]].map(([l, v]) => { const x = Math.floor(s / v); s -= x * v; return `<span><b>${x}</b>${l}</span>`; });
    c.innerHTML = p.join('');
  }
  setInterval(tick, 30000);

  function openModal(html) { $('#mBody').innerHTML = html; $('#modal').hidden = false; const f = $('#modal button, #modal input'); f && f.focus(); }
  const closeModal = () => { $('#modal').hidden = true; };
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.dataset.close != null) closeModal(); });
  document.addEventListener('keydown', e => e.key === 'Escape' && closeModal());

  function reschedule(a) {
    let sel = a.time, date = a.date;
    const taken = d => data.filter(x => x.id !== a.id && x.groomer === a.groomer && x.date === d && isUp(x)).map(x => x.time);
    const draw = () => {
      $('#slots').innerHTML = SLOTS.map(t => `<button class="slot ${t === sel ? 'on' : ''}" data-t="${t}" ${taken(date).includes(t) || at({ date, time: t }) < new Date() ? 'disabled' : ''}>${fmtTime(t)}</button>`).join('');
    };
    openModal(`<h2 id="mTitle">Reschedule visit</h2><p>${esc(a.service)} for ${esc(a.pet)} with ${esc(a.groomer)}</p>
      <label for="nd">New date</label><input class="field" id="nd" type="date" min="${day(0)}" value="${date}">
      <label>Available times</label><div class="slots" id="slots"></div>
      <div class="acts"><button data-close>Keep current time</button><button class="danger" id="ok">Confirm new time</button></div>`);
    draw();
    $('#nd').onchange = e => { date = e.target.value || date; sel = null; draw(); };
    $('#slots').onclick = e => { const b = e.target.closest('.slot'); if (b && !b.disabled) { sel = b.dataset.t; draw(); } };
    $('#ok').onclick = () => {
      if (!sel) return toast('Pick an available time first');
      Object.assign(a, { date, time: sel, status: 'pending' }); save(); closeModal(); render();
      toast('Rescheduled. We will confirm shortly.');
    };
  }

  function ics(a) {
    const d = at(a), e = new Date(+d + 3600000), f = x => x.toISOString().replace(/[-:]|\.\d{3}/g, '');
    const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', `DTSTART:${f(d)}`, `DTEND:${f(e)}`, `SUMMARY:PawCare – ${a.service} for ${a.pet}`, 'LOCATION:PawCare, Alexandria, Egypt', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); l.download = 'pawcare-appointment.ics'; l.click();
    toast('Calendar file downloaded');
  }

  $('#list').addEventListener('click', e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const a = data.find(x => x.id == b.dataset.id);
    if (b.dataset.a === 'cal') ics(a);
    if (b.dataset.a === 're') reschedule(a);
    if (b.dataset.a === 'again') location.href = `booking.html?service=${encodeURIComponent(a.service)}&pet=${encodeURIComponent(a.pet)}`;
    if (b.dataset.a === 'cx') {
      openModal(`<h2 id="mTitle">Cancel this visit?</h2><p>${esc(a.service)} for ${esc(a.pet)} on ${fmtDate(a)} at ${fmtTime(a.time)}. Free cancellation is available up to 24 hours before.</p>
        <div class="acts"><button data-close>Keep appointment</button><button class="danger" id="yes">Yes, cancel it</button></div>`);
      $('#yes').onclick = () => { a.status = 'cancelled'; save(); closeModal(); render(); toast('Appointment cancelled'); };
    }
  });

  document.querySelectorAll('.tab').forEach(t => t.onclick = () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === t)); tab = t.dataset.tab; render();
  });
  $('#q').oninput = render; $('#petF').onchange = render;

  const root = document.documentElement, btn = $('#theme');
  const setTheme = t => { root.dataset.theme = t; btn.textContent = t === 'dark' ? '☀️' : '🌙'; try { localStorage.setItem('pawcare-theme', t); } catch {} };
  let saved = null; try { saved = localStorage.getItem('pawcare-theme'); } catch {}
  setTheme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  btn.onclick = () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
  function init() {
    user = getUser();
    const on = !!user, nm = on && (user.name || (user.email || '').split('@')[0] || 'there');
    $('#gate').hidden = on; $('#app').hidden = !on;
    $('#authLink').textContent = on ? 'Log Out' : 'Log In';
    $('#hello').textContent = on ? `Hi, ${nm}` : '';
    if (!on) { data = []; return; }
    try { data = JSON.parse(localStorage.getItem(key())) || seed(); } catch { data = seed(); }
    save();
    tab = 'upcoming';
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x.dataset.tab === tab));
    $('#petF').innerHTML = '<option value="">All pets</option>' + [...new Set(data.map(a => a.pet))].map(p => `<option>${esc(p)}</option>`).join('');
    render();
  }
  $('#authLink').onclick = e => {
    if (!user) return; // logged out: the link just opens the login page
    e.preventDefault();
    try { localStorage.removeItem(USER); localStorage.removeItem('pawcare-session'); } catch {}
    closeModal(); init(); toast('You have been logged out');
  };
  addEventListener('storage', init);
  init();
})();
