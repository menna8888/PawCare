(() => {
  const $ = s => document.querySelector(s);
  const SESSION_KEYS = ['pawcare-session', 'pawcare.user'];
  const SLOTS = ['09:00', '10:00', '11:00', '12:00', '13:30', '14:30', '16:00', '17:00']; // same as My Appointments
  const GROOMERS = ['Nour Hassan', 'Omar Said', 'Mariam Adel'];
  const SERVICES = [
    ['Pet Grooming', 450, 'svc1.jpg'], ['Bathing', 300, 'svc2.jpg'], ['Hair Trimming', 280, 'svc3.jpg'], ['Nail Care', 120, 'svc4.jpg'],
    ['Ear Cleaning', 90, 'guide-ear.jpg'], ['Teeth Care', 150, 'guide-dental.jpg'], ['Flea Treatment', 200, 'art-flea.svg'], ['Spa Massage', 350, 'dog-bath.jpg']
  ];
  // Same sample pets My Pets shows before anything is saved
  const SAMPLE_PETS = [
    { name: 'Max', species: 'Dog', breed: 'Golden Retriever' }, { name: 'Luna', species: 'Cat', breed: 'British Shorthair' },
    { name: 'Coco', species: 'Dog', breed: 'Shih Tzu' }, { name: 'Milo', species: 'Cat', breed: 'Tabby' }
  ];
  const ICON = { Dog: '🐕', Cat: '🐈', Other: '🐾' };

  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; // local date
  const plus = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
  const at = (date, time) => new Date(`${date}T${time}`);
  const fmtDate = d => new Date(`${d}T12:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const fmtTime = t => new Date(`2000-01-01T${t}`).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

  /* Theme */
  const root = document.documentElement, tbtn = $('#theme');
  const setTheme = t => { root.dataset.theme = t; tbtn.textContent = t === 'dark' ? '☀️' : '🌙'; try { localStorage.setItem('pawcare-theme', t); } catch {} };
  setTheme(root.dataset.theme || 'light');
  tbtn.onclick = () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');

  /* Session */
  const user = SESSION_KEYS.map(read).find(Boolean);
  $('#gate').hidden = !!user; $('#app').hidden = !user;
  if (!user) return;
  $('#hello').textContent = `Hi, ${user.name || (user.email || '').split('@')[0] || 'there'}`;
  $('#authLink').textContent = 'Log Out';
  $('#authLink').href = 'logout.html';

  const uid = user.email || 'guest';
  const apptKey = 'pawcare.appointments.' + uid;
  const pets = read('pawcare.pets.' + uid) || SAMPLE_PETS;
  const appts = () => read(apptKey) || [];
  const params = new URLSearchParams(location.search);
  let time = '';

  /* Build choices */
  const wanted = params.get('service');
  $('#services').innerHTML = SERVICES.map(([name, price, img]) =>
    `<label><input type="radio" name="service" value="${name}" ${name === wanted ? 'checked' : ''}><span class="svc"><img src="assets/images/${img}" alt=""><b>${name}</b><small>${price} EGP</small></span></label>`).join('');

  const wantedPet = params.get('pet');
  const petChip = (value, text, on) => `<label><input type="radio" name="pet" value="${value}" ${on ? 'checked' : ''}><span>${text}</span></label>`;
  $('#pets').innerHTML = pets.map((p, i) => petChip(i, `${ICON[p.species] || ICON.Other} ${esc(p.name)}`, p.name === wantedPet)).join('') +
    petChip('new', '+ Another pet', !pets.length);

  $('#groomer').innerHTML += GROOMERS.map(g => `<option>${g}</option>`).join('');
  const date = $('#date');
  date.min = plus(0); date.max = plus(60);
  date.value = SLOTS.some(t => at(plus(0), t) > new Date()) ? plus(0) : plus(1);

  /* State */
  const checked = n => document.querySelector(`input[name="${n}"]:checked`);
  const service = () => SERVICES.find(s => s[0] === checked('service')?.value);
  function pet() {
    const v = checked('pet')?.value;
    if (v === undefined) return null;
    if (v !== 'new') return pets[v];
    const name = $('#npName').value.trim(), species = $('#npType').value;
    return name ? { name, species, breed: species } : null;
  }
  const dateOk = () => date.value >= date.min && date.value <= date.max;
  // A groomer is free if they have no active visit at that date and time
  const freeGroomers = t => GROOMERS.filter(g => !appts().some(a => a.groomer === g && a.date === date.value && a.time === t && ['confirmed', 'pending'].includes(a.status)));
  const petBusy = t => appts().some(a => a.pet === pet()?.name && a.date === date.value && a.time === t && ['confirmed', 'pending'].includes(a.status));
  const available = t => {
    const free = freeGroomers(t), g = $('#groomer').value;
    return dateOk() && at(date.value, t) > new Date() && !petBusy(t) && (g ? free.includes(g) : free.length > 0);
  };

  function render() {
    if (time && !available(time)) time = '';
    $('#slots').innerHTML = SLOTS.map(t => `<button type="button" class="slot ${t === time ? 'on' : ''}" data-t="${t}" aria-pressed="${t === time}" ${available(t) ? '' : 'disabled'}>${fmtTime(t)}</button>`).join('');
    $('#slotHint').textContent = !dateOk() ? 'Choose a date within the next 60 days.' : SLOTS.some(available) ? '' : 'No times left on this day. Try another date or groomer.';
    const s = service(), p = pet(), pay = checked('pay').value;
    $('#newPet').hidden = checked('pet')?.value !== 'new';
    $('#payHint').hidden = pay !== 'Online';
    $('#oService').textContent = s ? s[0] : '—';
    $('#oPet').textContent = p ? p.name : '—';
    $('#oWhen').textContent = time ? `${fmtDate(date.value)}, ${fmtTime(time)}` : '—';
    $('#oGroomer').textContent = $('#groomer').value || 'No preference';
    $('#oPay').textContent = pay;
    $('#oTotal').textContent = `${s ? s[1] : 0} EGP`;
  }

  $('#slots').addEventListener('click', e => {
    const b = e.target.closest('.slot');
    if (b && !b.disabled) { time = b.dataset.t; $('#err').textContent = ''; render(); $(`[data-t="${time}"]`).focus(); }
  });
  $('#app').addEventListener('input', () => { $('#err').textContent = ''; render(); });
  $('#app').addEventListener('change', render);

  $('#app').addEventListener('submit', e => {
    e.preventDefault();
    const s = service(), p = pet();
    const missing = !s ? 'Choose a service.' : !p ? 'Choose a pet or enter its name.' : !time || !available(time) ? 'Pick an available time.' : '';
    if (missing) { $('#err').textContent = missing; render(); return; }
    const groomer = $('#groomer').value || freeGroomers(time)[0];
    const list = appts();
    list.push({
      id: Date.now(), service: s[0], pet: p.name, breed: p.breed || p.species, icon: ICON[p.species] || ICON.Other,
      groomer, date: date.value, time, price: s[1], status: 'pending',
      notes: $('#notes').value.trim(), payment: checked('pay').value
    });
    try { localStorage.setItem(apptKey, JSON.stringify(list)); }
    catch { $('#err').textContent = 'Your booking could not be saved. Check that browser storage is allowed.'; return; }
    $('#doneText').textContent = `${s[0]} for ${p.name} on ${fmtDate(date.value)} at ${fmtTime(time)} with ${groomer}. We will confirm it shortly.`;
    $('#app').hidden = true; $('#done').hidden = false;
    scrollTo(0, 0); $('#doneTitle').focus({ preventScroll: true });
  });

  render();
})();
