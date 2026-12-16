/* Member 4: Booking page. Services, pets and appointments all come from / go to the API (MongoDB). */
(() => {
  const $ = s => document.querySelector(s);
  const API_BASE = location.protocol === 'file:' ? 'http://localhost:5000' : '';
  const ICON = { dog: '🐕', cat: '🐈', other: '🐾' };

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; // local date
  const plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
  const at = (date, time) => new Date(`${date}T${time}`);
  const fmtDate = d => new Date(`${d}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const fmtTime = t => new Date(`2000-01-01T${t}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const idOf = o => String((o && (o._id || o.id)) || '');
  const imgSrc = v => !v ? 'assets/images/svc1.jpg' : (/^(https?:)?\/\//.test(v) || String(v).includes('/') ? v : 'assets/images/' + v);
  const listOf = (data, key) => Array.isArray(data) ? data : (data && Array.isArray(data[key]) ? data[key] : []);
  const petIcon = p => ICON[String(p.species || '').toLowerCase()] || '🐾';

  const getToken = () => { try { return localStorage.getItem('pawcare_token') || ''; } catch { return ''; } };
  const getUser = () => {
    for (const k of ['pawcare_user', 'pawcare-session']) {
      try { const u = JSON.parse(localStorage.getItem(k)); if (u) return u; } catch {}
    }
    return null;
  };

  // One helper for every request: always returns { ok, status, data }, never throws.
  async function api(path, options = {}) {
    const headers = { Authorization: 'Bearer ' + getToken() };
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    try {
      const res = await fetch(API_BASE + path, { method: options.method || 'GET', headers, body: options.body !== undefined ? JSON.stringify(options.body) : undefined });
      return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
    } catch {
      return { ok: false, status: 0, data: { message: 'Cannot reach the server. Make sure it is running and open the site from http://localhost:5000.' } };
    }
  }

  /* Theme */
  const root = document.documentElement, tbtn = $('#theme');
  const setTheme = t => { root.dataset.theme = t; tbtn.textContent = t === 'dark' ? '☀️' : '🌙'; try { localStorage.setItem('pawcare-theme', t); } catch {} };
  setTheme(root.dataset.theme || 'light');
  tbtn.onclick = () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');

  /* Session: a real token is required now (the API rejects everything else) */
  const user = getToken() ? (getUser() || {}) : null;
  $('#gate').hidden = !!user; $('#app').hidden = !user;
  if (!user) return;
  $('#hello').textContent = `Hi, ${user.name || (user.email || '').split('@')[0] || 'there'}`;
  $('#authLink').textContent = 'Log Out';
  $('#authLink').href = 'logout.html';

  const params = new URLSearchParams(location.search);
  const date = $('#date');
  let SERVICES = [], PETS = [], SLOTS = [], GROOMERS = [];
  let busy = [], myPets = [];   // from /api/appointments/availability for the chosen date
  let time = '';

  /* State */
  const checked = n => document.querySelector(`input[name="${n}"]:checked`);
  const service = () => SERVICES.find(s => idOf(s) === checked('service')?.value);
  const pet = () => PETS.find(p => idOf(p) === checked('pet')?.value) || null;
  const dateOk = () => date.value >= date.min && date.value <= date.max;
  const freeGroomers = t => GROOMERS.filter(g => !busy.some(b => b.groomer === g && b.time === t));
  const petBusy = t => !!pet() && myPets.some(b => b.pet === idOf(pet()) && b.time === t);
  const available = t => {
    const g = $('#groomer').value;
    return dateOk() && at(date.value, t) > new Date() && !petBusy(t) && (g ? freeGroomers(t).includes(g) : freeGroomers(t).length > 0);
  };

  function render() {
    if (time && !available(time)) time = '';
    $('#slots').innerHTML = SLOTS.map(t => `<button type="button" class="slot ${t === time ? 'on' : ''}" data-t="${t}" aria-pressed="${t === time}" ${available(t) ? '' : 'disabled'}>${fmtTime(t)}</button>`).join('');
    $('#slotHint').textContent = !dateOk() ? 'Choose a date within the next 60 days.' : SLOTS.some(available) ? '' : 'No times left on this day. Try another date or groomer.';
    const s = service(), p = pet(), pay = checked('pay').value;
    $('#payHint').hidden = pay !== 'Online';
    $('#oService').textContent = s ? s.name : '—';
    $('#oPet').textContent = p ? p.name : '—';
    $('#oWhen').textContent = time ? `${fmtDate(date.value)}, ${fmtTime(time)}` : '—';
    $('#oGroomer').textContent = $('#groomer').value || 'No preference';
    $('#oPay').textContent = pay;
    $('#oTotal').textContent = `${s ? Number(s.price).toLocaleString('en-US') : 0} EGP`;
  }

  async function loadAvailability() {
    if (!dateOk()) { busy = []; myPets = []; return render(); }
    const r = await api('/api/appointments/availability?date=' + encodeURIComponent(date.value));
    if (r.status === 401) return sessionExpired();
    if (r.ok) { SLOTS = r.data.slots || SLOTS; busy = r.data.busy || []; myPets = r.data.myPets || []; }
    else $('#err').textContent = r.data.message || 'Could not load available times.';
    render();
  }

  function sessionExpired() {
    $('#app').hidden = true; $('#gate').hidden = false;
    $('#gate h2').textContent = 'Your session has expired';
  }

  /* Load services + pets from the API */
  async function init() {
    const [sr, pr] = await Promise.all([api('/api/services?available=true'), api('/api/pets')]);
    if (sr.status === 401 || pr.status === 401) return sessionExpired();

    SERVICES = sr.ok ? listOf(sr.data, 'services') : [];
    PETS = pr.ok ? listOf(pr.data, 'pets') : [];

    const wanted = params.get('serviceId') || '';
    const wantedName = params.get('service') || '';
    $('#services').innerHTML = SERVICES.length ? SERVICES.map(s => {
      const on = wanted ? idOf(s) === wanted : s.name === wantedName;
      return `<label><input type="radio" name="service" value="${esc(idOf(s))}" ${on ? 'checked' : ''}><span class="svc"><img src="${esc(imgSrc(s.image))}" alt=""><b>${esc(s.name)}</b><small>${Number(s.price).toLocaleString('en-US')} EGP</small></span></label>`;
    }).join('') : `<p class="hint">${sr.ok ? 'No services are available right now.' : esc(sr.data.message || 'Could not load services.')}</p>`;

    const wantedPet = params.get('petId') || '', wantedPetName = params.get('pet') || '';
    $('#pets').innerHTML = PETS.map(p => {
      const on = wantedPet ? idOf(p) === wantedPet : p.name === wantedPetName;
      return `<label><input type="radio" name="pet" value="${esc(idOf(p))}" ${on ? 'checked' : ''}><span>${petIcon(p)} ${esc(p.name)}</span></label>`;
    }).join('') + `<a class="hint" href="my-pets.html">${PETS.length ? '+ Add another pet' : (pr.ok ? 'You have no pets yet. Add one in My Pets first.' : esc(pr.data.message || 'Could not load your pets.'))}</a>`;

    $('#groomer').innerHTML = '<option value="">No preference</option>';
    const meta = await api('/api/appointments/availability?date=' + plus(1));
    if (meta.ok) { SLOTS = meta.data.slots; GROOMERS = meta.data.groomers; }
    $('#groomer').innerHTML += GROOMERS.map(g => `<option>${esc(g)}</option>`).join('');

    date.min = plus(0); date.max = plus(60);
    date.value = SLOTS.some(t => at(plus(0), t) > new Date()) ? plus(0) : plus(1);
    await loadAvailability();
  }

  $('#slots').addEventListener('click', e => {
    const b = e.target.closest('.slot');
    if (b && !b.disabled) { time = b.dataset.t; $('#err').textContent = ''; render(); $(`[data-t="${time}"]`).focus(); }
  });
  date.addEventListener('change', () => { time = ''; $('#err').textContent = ''; loadAvailability(); });
  $('#app').addEventListener('input', () => { $('#err').textContent = ''; render(); });
  $('#app').addEventListener('change', e => { if (e.target !== date) render(); });

  $('#app').addEventListener('submit', async e => {
    e.preventDefault();
    const s = service(), p = pet();
    const missing = !s ? 'Choose a service.' : !p ? 'Choose a pet.' : !time || !available(time) ? 'Pick an available time.' : '';
    if (missing) { $('#err').textContent = missing; render(); return; }

    const btn = $('#app button[type="submit"]');
    btn.disabled = true;
    const r = await api('/api/appointments', {
      method: 'POST',
      body: { service: idOf(s), pet: idOf(p), appointmentDate: date.value, appointmentTime: time, groomer: $('#groomer').value, notes: $('#notes').value.trim(), payment: checked('pay').value }
    });
    btn.disabled = false;

    if (r.status === 401) return sessionExpired();
    if (!r.ok) {
      $('#err').textContent = r.data.message || 'Your booking could not be saved. Please try again.';
      if (r.status === 409) loadAvailability();   // someone took the slot: refresh the times
      return;
    }
    const a = r.data.appointment || {};
    $('#doneText').textContent = `${s.name} for ${p.name} on ${fmtDate(date.value)} at ${fmtTime(time)} with ${a.groomer || 'our team'}. We will confirm it shortly.`;
    $('#app').hidden = true; $('#done').hidden = false;
    scrollTo(0, 0); $('#doneTitle').focus({ preventScroll: true });
  });

  init();
})();
