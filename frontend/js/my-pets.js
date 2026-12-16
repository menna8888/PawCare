(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const ICON = { Dog: '🐕', Cat: '🐈', Other: '🐾' };
  let data = [], appointments = [], user = null, tab = '', busy = false;
  const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = m => {
    const t = $('#toast'); if (!t) return;
    t.textContent = m; t.classList.add('show');
    clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2600);
  };
  const token = () => window.PawCareAuth?.getAuthToken?.() || '';
  const api = async (url, options = {}) => {
    const headers = { ...(options.body ? { 'Content-Type': 'application/json' } : {}), Authorization: `Bearer ${token()}`, ...(options.headers || {}) };
    const response = await fetch(url, { ...options, headers });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 401) {
        window.PawCareAuth?.clearSession?.();
        showGate();
      }
      throw new Error(result.message || `Request failed (${response.status})`);
    }
    return result;
  };
  // Upcoming visits are loaded from the protected MongoDB API, never from localStorage.
  const nextVisit = name => appointments
    .filter(a => a.pet?.name === name && ['confirmed', 'pending'].includes(a.status) && new Date(`${a.appointmentDate}T${a.appointmentTime}`) >= new Date())
    .sort((a, b) => new Date(`${a.appointmentDate}T${a.appointmentTime}`) - new Date(`${b.appointmentDate}T${b.appointmentTime}`))[0];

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
  function vaxState(p) {
    if (!p.vaccine) return { cls: 'due', text: 'No vaccine recorded', due: true };
    const due = new Date(p.vaccine); due.setFullYear(due.getFullYear() + 1);
    const left = Math.ceil((due - new Date()) / 864e5);
    if (left < 0) return { cls: 'over', text: 'Vaccine overdue', due: true };
    if (left <= 30) return { cls: 'due', text: `Vaccine due in ${left} day${left === 1 ? '' : 's'}`, due: true };
    return { cls: 'confirmed', text: 'Vaccines up to date', due: false };
  }
  const fmt = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  const speciesOf = p => ICON[p.species] ? p.species : 'Other';

  function render() {
    const q = $('#q').value.trim().toLowerCase();
    $('#cAll').textContent = data.length;
    $('#cDog').textContent = data.filter(p => speciesOf(p) === 'Dog').length;
    $('#cCat').textContent = data.filter(p => speciesOf(p) === 'Cat').length;
    $('#cOth').textContent = data.filter(p => speciesOf(p) === 'Other').length;
    $('#sPets').textContent = data.length;
    $('#sVisits').textContent = data.filter(p => nextVisit(p.name)).length;
    $('#sVax').textContent = data.filter(p => vaxState(p).due).length;

    const rows = data.filter(p => (!tab || speciesOf(p) === tab) &&
      (!q || [p.name, p.breed, p.species].join(' ').toLowerCase().includes(q)));
    $('#list').innerHTML = rows.length ? rows.map((p, i) => {
      const v = vaxState(p), n = nextVisit(p.name);
      return `<article class="pet" style="animation-delay:${i * 60}ms">
        <div class="pet-head"><div class="avatar" aria-hidden="true">${ICON[speciesOf(p)]}</div>
          <div><h3>${esc(p.name)}</h3><p>${esc(p.breed || p.species)}</p></div></div>
        <div class="pet-tags"><span class="badge ${v.cls}">${esc(v.text)}</span>${n ? `<span class="badge confirmed">Next visit ${fmt(n.appointmentDate)}</span>` : ''}</div>
        <div class="pet-body">
          <div><span>Age</span><b>${age(p.birth)}</b></div>
          <div><span>Weight</span><b>${p.weight != null ? esc(p.weight) + ' kg' : '—'}</b></div>
          <div><span>Gender</span><b>${esc(p.gender || '—')}</b></div>
          <div><span>Last vaccine</span><b>${fmt(p.vaccine)}</b></div>
          ${p.notes ? `<div class="full notes">“${esc(p.notes)}”</div>` : ''}
        </div>
        <div class="acts"><button data-a="book" data-id="${esc(p._id)}">Book a visit</button><button data-a="edit" data-id="${esc(p._id)}">Edit</button><button class="danger" data-a="del" data-id="${esc(p._id)}">Remove</button></div>
      </article>`;
    }).join('') : `<div class="empty" style="grid-column:1/-1"><h3>${data.length ? 'No pets match' : 'No pets yet'}</h3>
      <p>${data.length ? 'Try clearing the search or switching tabs.' : 'Add your first pet to keep their details and visits in one place.'}</p>
      ${data.length ? '' : '<button class="btn-dark" data-a="add">+ Add a pet</button>'}</div>`;
  }

  function showGate() {
    $('#gate').hidden = false; $('#app').hidden = true;
    $('#authLink').textContent = 'Log In'; $('#hello').textContent = '';
  }
  function openModal(html) { $('#mBody').innerHTML = html; $('#modal').hidden = false; const f = $('#modal input, #modal button'); f && f.focus(); }
  const closeModal = () => { $('#modal').hidden = true; };
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.dataset.close != null) closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  function form(p = null) {
    const editing = !!p;
    const current = p || { species: 'Dog', gender: 'Male' };
    const opt = (list, v) => list.map(x => `<option value="${x}" ${x === v ? 'selected' : ''}>${x}</option>`).join('');
    openModal(`<h2 id="mTitle">${editing ? 'Edit ' + esc(current.name) : 'Add a pet'}</h2><p>${editing ? 'Update your pet’s details.' : 'Tell us about your pet so our groomers are ready.'}</p>
      <label for="fn">Name</label><input class="field" id="fn" maxlength="30" value="${esc(current.name || '')}" placeholder="e.g. Max" required>
      <div class="row"><div><label for="fs">Species</label><select class="field" id="fs">${opt(['Dog', 'Cat', 'Other'], current.species)}</select></div>
        <div><label for="fg">Gender</label><select class="field" id="fg">${opt(['Male', 'Female'], current.gender)}</select></div></div>
      <label for="fb">Breed</label><input class="field" id="fb" maxlength="40" value="${esc(current.breed || '')}" placeholder="e.g. Golden Retriever">
      <div class="row"><div><label for="fd">Birth date</label><input class="field" id="fd" type="date" max="${day(0)}" value="${current.birth ? dayValue(current.birth) : ''}"></div>
        <div><label for="fw">Weight (kg)</label><input class="field" id="fw" type="number" min="0.1" max="120" step="0.1" value="${current.weight ?? ''}"></div></div>
      <label for="fv">Last vaccination</label><input class="field" id="fv" type="date" max="${day(0)}" value="${current.vaccine ? dayValue(current.vaccine) : ''}">
      <label for="ft">Notes (allergies, temperament)</label><textarea class="field" id="ft" maxlength="200">${esc(current.notes || '')}</textarea>
      <p class="err" id="ferr" role="alert"></p>
      <div class="acts"><button data-close type="button">Cancel</button><button class="danger" id="fok" type="button">${editing ? 'Save changes' : 'Add pet'}</button></div>`);
    $('#fok').onclick = async () => {
      if (busy) return;
      const name = $('#fn').value.trim(), weightRaw = $('#fw').value;
      const out = { name, species: $('#fs').value, gender: $('#fg').value, breed: $('#fb').value.trim(),
        birth: $('#fd').value || null, weight: weightRaw === '' ? null : Number(weightRaw),
        vaccine: $('#fv').value || null, notes: $('#ft').value.trim() };
      if (!name) { $('#ferr').textContent = 'Please enter your pet’s name.'; return; }
      if (out.weight !== null && (!Number.isFinite(out.weight) || out.weight < 0.1 || out.weight > 120)) { $('#ferr').textContent = 'Weight must be between 0.1 and 120 kg.'; return; }
      if ([out.birth, out.vaccine].some(d => d && d > day(0))) { $('#ferr').textContent = 'Dates cannot be in the future.'; return; }
      busy = true; $('#fok').disabled = true;
      try {
        if (editing) await api(`/api/pets/${encodeURIComponent(current._id)}`, { method: 'PUT', body: JSON.stringify(out) });
        else await api('/api/pets', { method: 'POST', body: JSON.stringify(out) });
        await loadPets(); closeModal(); toast(editing ? 'Changes saved' : `${name} was added`);
      } catch (err) { $('#ferr').textContent = err.message; }
      finally { busy = false; if ($('#fok')) $('#fok').disabled = false; }
    };
  }
  function dayValue(value) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  async function loadPets() {
    const [petsResult, appointmentsResult] = await Promise.all([
      api('/api/pets'),
      api('/api/appointments')
    ]);
    data = Array.isArray(petsResult.pets) ? petsResult.pets : [];
    appointments = Array.isArray(appointmentsResult.appointments) ? appointmentsResult.appointments : [];
    render();
  }

  $('#addBtn').onclick = () => form();
  $('#list').addEventListener('click', async e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    if (b.dataset.a === 'add') return form();
    const p = data.find(x => x._id === b.dataset.id); if (!p) return;
    if (b.dataset.a === 'edit') return form(p);
    if (b.dataset.a === 'book') return location.href = `booking.html?pet=${encodeURIComponent(p.name)}`;
    if (b.dataset.a === 'del') {
      openModal(`<h2 id="mTitle">Remove ${esc(p.name)}?</h2><p>This deletes ${esc(p.name)}’s profile. Existing appointments are not affected.</p>
        <p class="err" id="derr" role="alert"></p><div class="acts"><button data-close type="button">Keep</button><button class="danger" id="yes" type="button">Yes, remove</button></div>`);
      $('#yes').onclick = async () => {
        if (busy) return; busy = true; $('#yes').disabled = true;
        try { await api(`/api/pets/${encodeURIComponent(p._id)}`, { method: 'DELETE' }); await loadPets(); closeModal(); toast(`${p.name} was removed`); }
        catch (err) { $('#derr').textContent = err.message; }
        finally { busy = false; if ($('#yes')) $('#yes').disabled = false; }
      };
    }
  });
  document.querySelectorAll('.tab').forEach(t => t.onclick = () => {
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === t));
    tab = t.dataset.tab; render();
  });
  $('#q').oninput = render;

  const root = document.documentElement, themeBtn = $('#theme');
  const setTheme = t => { root.dataset.theme = t; themeBtn.textContent = t === 'dark' ? '☀️' : '🌙'; try { localStorage.setItem('pawcare-theme', t); } catch {} };
  let saved = null; try { saved = localStorage.getItem('pawcare-theme') || localStorage.getItem('pawcare.theme'); } catch {}
  setTheme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  themeBtn.onclick = () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');

  async function init() {
    user = window.PawCareAuth?.getCurrentUser?.() || null;
    const authenticated = !!user && !!token();
    if (!authenticated) { showGate(); data = []; return; }
    const nm = user.name || (user.email || '').split('@')[0] || 'there';
    $('#gate').hidden = true; $('#app').hidden = false;
    $('#authLink').textContent = 'Log Out'; $('#hello').textContent = `Hi, ${nm}`;
    try { await loadPets(); }
    catch (err) { $('#list').innerHTML = `<div class="empty" role="alert" style="grid-column:1/-1"><h3>Could not load your pets</h3><p>${esc(err.message)}</p><button class="btn-dark" id="retryPets" type="button">Try again</button></div>`; $('#retryPets').onclick = init; }
    document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x.dataset.tab === tab));
  }
  $('#authLink').onclick = async e => {
    if (!token()) return;
    e.preventDefault(); await window.PawCareAuth.logoutUser(); closeModal(); showGate(); toast('You have been logged out');
  };
  window.addEventListener('storage', e => {
    if (['pawcare_token', 'pawcare_user', 'pawcare-session', 'pawcare_session'].includes(e.key)) init();
  });
  init();
})();
