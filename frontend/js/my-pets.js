(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const SESSION_KEYS = ['pawcare-session', 'pawcare.user']; // auth.js writes the first one
  const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const ICON = { Dog: '🐕', Cat: '🐈', Other: '🐾' };
  const seed = () => [
    { id: 1, name: 'Max', species: 'Dog', breed: 'Golden Retriever', gender: 'Male', birth: day(-365 * 4 - 40), weight: 31, vaccine: day(-120), notes: 'Loves water, nervous around dryers.' },
    { id: 2, name: 'Luna', species: 'Cat', breed: 'British Shorthair', gender: 'Female', birth: day(-365 * 2 - 90), weight: 4.6, vaccine: day(-345), notes: 'Sensitive skin: use the gentle shampoo.' },
    { id: 3, name: 'Coco', species: 'Dog', breed: 'Shih Tzu', gender: 'Female', birth: day(-365 * 3), weight: 6.2, vaccine: day(-200), notes: '' },
    { id: 4, name: 'Milo', species: 'Cat', breed: 'Tabby', gender: 'Male', birth: day(-365 * 5), weight: 5.1, vaccine: day(-400), notes: 'Needs regular ear cleaning.' }
  ];
  let data = [], user = null, tab = '';

  const readUser = () => { for (const k of SESSION_KEYS) { try { const u = JSON.parse(localStorage.getItem(k)); if (u) return u; } catch {} } return null; };
  const uid = () => (user.email || 'guest');
  const key = () => 'pawcare.pets.' + uid();
  const save = () => { try { localStorage.setItem(key(), JSON.stringify(data)); } catch {} };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2600); };

  // Appointments are owned by my-appointments.js; we only read them to show each pet's next visit.
  const appts = () => { try { return JSON.parse(localStorage.getItem('pawcare.appointments.' + uid())) || []; } catch { return []; } };
  const nextVisit = name => appts()
    .filter(a => a.pet === name && ['confirmed', 'pending'].includes(a.status) && new Date(`${a.date}T${a.time}`) >= new Date())
    .sort((a, b) => new Date(`${a.date}T${a.time}`) - new Date(`${b.date}T${b.time}`))[0];

  function age(birth) {
    if (!birth) return '—';
    const b = new Date(birth), n = new Date();
    let m = (n.getFullYear() - b.getFullYear()) * 12 + n.getMonth() - b.getMonth();
    if (n.getDate() < b.getDate()) m--;
    if (m < 0) return '—';
    const y = Math.floor(m / 12), r = m % 12;
    if (!y) return `${r} month${r === 1 ? '' : 's'}`;
    return `${y} yr${y > 1 ? 's' : ''}${r ? ` ${r} mo` : ''}`;
  }
  // Vaccines are assumed to be yearly.
  function vaxState(p) {
    if (!p.vaccine) return { cls: 'due', text: 'No vaccine recorded', due: true };
    const due = new Date(p.vaccine); due.setFullYear(due.getFullYear() + 1);
    const left = Math.ceil((due - new Date()) / 864e5);
    if (left < 0) return { cls: 'over', text: 'Vaccine overdue', due: true };
    if (left <= 30) return { cls: 'due', text: `Vaccine due in ${left} day${left === 1 ? '' : 's'}`, due: true };
    return { cls: 'confirmed', text: 'Vaccines up to date', due: false };
  }
  const fmt = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  function render() {
    const q = $('#q').value.trim().toLowerCase();
    const sp = p => ICON[p.species] ? p.species : 'Other';
    $('#cAll').textContent = data.length;
    $('#cDog').textContent = data.filter(p => sp(p) === 'Dog').length;
    $('#cCat').textContent = data.filter(p => sp(p) === 'Cat').length;
    $('#cOth').textContent = data.filter(p => sp(p) === 'Other').length;
    $('#sPets').textContent = data.length;
    $('#sVisits').textContent = data.filter(p => nextVisit(p.name)).length;
    $('#sVax').textContent = data.filter(p => vaxState(p).due).length;

    const rows = data.filter(p => (!tab || sp(p) === tab) && (!q || [p.name, p.breed, p.species].join(' ').toLowerCase().includes(q)));
    $('#list').innerHTML = rows.length ? rows.map((p, i) => {
      const v = vaxState(p), n = nextVisit(p.name);
      return `<article class="pet" style="animation-delay:${i * 60}ms">
        <div class="pet-head"><div class="avatar" aria-hidden="true">${ICON[p.species] || ICON.Other}</div>
          <div><h3>${esc(p.name)}</h3><p>${esc(p.breed || p.species)}</p></div></div>
        <div class="pet-tags"><span class="badge ${v.cls}">${v.text}</span>${n ? `<span class="badge confirmed">Next visit ${fmt(n.date)}</span>` : ''}</div>
        <div class="pet-body">
          <div><span>Age</span><b>${age(p.birth)}</b></div>
          <div><span>Weight</span><b>${p.weight ? esc(p.weight) + ' kg' : '—'}</b></div>
          <div><span>Gender</span><b>${esc(p.gender || '—')}</b></div>
          <div><span>Last vaccine</span><b>${p.vaccine ? fmt(p.vaccine) : '—'}</b></div>
          ${p.notes ? `<div class="full notes">“${esc(p.notes)}”</div>` : ''}
        </div>
        <div class="acts"><button data-a="book" data-id="${p.id}">Book a visit</button><button data-a="edit" data-id="${p.id}">Edit</button><button class="danger" data-a="del" data-id="${p.id}">Remove</button></div>
      </article>`;
    }).join('') : `<div class="empty" style="grid-column:1/-1"><h3>${data.length ? 'No pets match' : 'No pets yet'}</h3>
      <p>${data.length ? 'Try clearing the search or switching tabs.' : 'Add your first pet to keep their details and visits in one place.'}</p>
      ${data.length ? '' : '<button class="btn-dark" data-a="add">+ Add a pet</button>'}</div>`;
  }

  function openModal(html) { $('#mBody').innerHTML = html; $('#modal').hidden = false; const f = $('#modal input, #modal button'); f && f.focus(); }
  const closeModal = () => { $('#modal').hidden = true; };
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.dataset.close != null) closeModal(); });
  document.addEventListener('keydown', e => e.key === 'Escape' && closeModal());

  function form(p) {
    const e = !!p; p = p || { species: 'Dog', gender: 'Male' };
    const opt = (list, v) => list.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('');
    openModal(`<h2 id="mTitle">${e ? 'Edit ' + esc(p.name) : 'Add a pet'}</h2><p>${e ? 'Update your pet’s details.' : 'Tell us about your pet so our groomers are ready.'}</p>
      <label for="fn">Name</label><input class="field" id="fn" maxlength="30" value="${esc(p.name || '')}" placeholder="e.g. Max">
      <div class="row"><div><label for="fs">Species</label><select class="field" id="fs">${opt(['Dog', 'Cat', 'Other'], p.species)}</select></div>
        <div><label for="fg">Gender</label><select class="field" id="fg">${opt(['Male', 'Female'], p.gender)}</select></div></div>
      <label for="fb">Breed</label><input class="field" id="fb" maxlength="40" value="${esc(p.breed || '')}" placeholder="e.g. Golden Retriever">
      <div class="row"><div><label for="fd">Birth date</label><input class="field" id="fd" type="date" max="${day(0)}" value="${esc(p.birth || '')}"></div>
        <div><label for="fw">Weight (kg)</label><input class="field" id="fw" type="number" min="0.1" max="120" step="0.1" value="${esc(p.weight || '')}"></div></div>
      <label for="fv">Last vaccination</label><input class="field" id="fv" type="date" max="${day(0)}" value="${esc(p.vaccine || '')}">
      <label for="ft">Notes (allergies, temperament)</label><textarea class="field" id="ft" maxlength="200">${esc(p.notes || '')}</textarea>
      <p class="err" id="ferr" role="alert"></p>
      <div class="acts"><button data-close type="button">Cancel</button><button class="danger" id="fok" type="button">${e ? 'Save changes' : 'Add pet'}</button></div>`);
    $('#fok').onclick = () => {
      const name = $('#fn').value.trim();
      if (!name) { $('#ferr').textContent = 'Please enter your pet’s name.'; return; }
      if (data.some(x => x.id !== p.id && x.name.toLowerCase() === name.toLowerCase())) { $('#ferr').textContent = 'You already have a pet with this name.'; return; }
      const w = parseFloat($('#fw').value);
      const out = { name, species: $('#fs').value, gender: $('#fg').value, breed: $('#fb').value.trim(), birth: $('#fd').value, weight: isNaN(w) ? '' : w, vaccine: $('#fv').value, notes: $('#ft').value.trim() };
      if (e) Object.assign(p, out); else data.push({ id: Date.now(), ...out });
      save(); closeModal(); render(); toast(e ? 'Changes saved' : `${name} was added`);
    };
  }

  $('#addBtn').onclick = () => form();
  $('#list').addEventListener('click', e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    if (b.dataset.a === 'add') return form();
    const p = data.find(x => x.id == b.dataset.id);
    if (b.dataset.a === 'edit') form(p);
    if (b.dataset.a === 'book') location.href = `booking.html?pet=${encodeURIComponent(p.name)}`;
    if (b.dataset.a === 'del') {
      openModal(`<h2 id="mTitle">Remove ${esc(p.name)}?</h2><p>This deletes ${esc(p.name)}’s profile. Existing appointments are not affected.</p>
        <div class="acts"><button data-close>Keep</button><button class="danger" id="yes">Yes, remove</button></div>`);
      $('#yes').onclick = () => { data = data.filter(x => x !== p); save(); closeModal(); render(); toast(`${p.name} was removed`); };
    }
  });
  document.querySelectorAll('.tab').forEach(t => t.onclick = () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === t)); tab = t.dataset.tab; render();
  });
  $('#q').oninput = render;

  const root = document.documentElement, btn = $('#theme');
  const setTheme = t => { root.dataset.theme = t; btn.textContent = t === 'dark' ? '☀️' : '🌙'; try { localStorage.setItem('pawcare-theme', t); } catch {} };
  let saved = null; try { saved = localStorage.getItem('pawcare-theme') || localStorage.getItem('pawcare.theme'); } catch {}
  setTheme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  btn.onclick = () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');

  function init() {
    user = readUser();
    const on = !!user, nm = on && (user.name || (user.email || '').split('@')[0] || 'there');
    $('#gate').hidden = on; $('#app').hidden = !on;
    $('#authLink').textContent = on ? 'Log Out' : 'Log In';
    $('#hello').textContent = on ? `Hi, ${nm}` : '';
    if (!on) { data = []; return; }
    try { data = JSON.parse(localStorage.getItem(key())) || seed(); } catch { data = seed(); }
    tab = ''; document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x.dataset.tab === tab));
    render();
  }
  $('#authLink').onclick = e => {
    if (!user) return;
    e.preventDefault();
    SESSION_KEYS.forEach(k => { try { localStorage.removeItem(k); } catch {} });
    closeModal(); init(); toast('You have been logged out');
  };
  addEventListener('storage', init);
  init();
})();
