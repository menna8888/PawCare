// Member 5: My Account page - profile, password and account deletion are stored in MongoDB
// through /api/users/me (the old localStorage "users list" is no longer used).
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const API_BASE = location.protocol === 'file:' ? 'http://localhost:5000' : '';
  const SESSION_KEY = 'pawcare-session';
  const TOKEN_KEYS = ['pawcare_token', 'pawcare-token'];
  const PREF_DEFAULT = { visit: true, vaccine: true, offers: false };
  let user = null;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2600); };
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const prefKey = () => 'pawcare.prefs.' + (user && user._id);

  // ---- token / API ---------------------------------------------------------------
  function token() {
    try { if (window.PawCareAuth && window.PawCareAuth.getAuthToken) { const t = window.PawCareAuth.getAuthToken(); if (t) return t; } } catch {}
    for (const k of TOKEN_KEYS) { try { const t = localStorage.getItem(k); if (t) return t; } catch {} }
    return '';
  }
  // Always resolves to { ok, status, data } - never throws.
  async function api(path, method = 'GET', body) {
    const headers = {};
    const t = token();
    if (t) headers.Authorization = 'Bearer ' + t;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    try {
      const res = await fetch(API_BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
      return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
    } catch {
      return { ok: false, status: 0, data: { message: 'Cannot reach the server. Make sure it is running and open the site from http://localhost:5000.' } };
    }
  }
  const msg = r => (r.data && (r.data.message || (r.data.errors && r.data.errors[0]))) || 'Something went wrong. Please try again.';
  const asList = (d, key) => Array.isArray(d) ? d : (d && Array.isArray(d[key]) ? d[key] : []);

  // ---- modal ---------------------------------------------------------------------
  function openModal(html) { $('#mBody').innerHTML = html; $('#modal').hidden = false; const f = $('#modal input, #modal button'); f && f.focus(); }
  const closeModal = () => { $('#modal').hidden = true; };
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.dataset.close != null) closeModal(); });
  document.addEventListener('keydown', e => e.key === 'Escape' && closeModal());

  // ---- session helpers -------------------------------------------------------------
  function syncSession() { // keep the shared authentication session in sync with MongoDB
    try {
      if (window.PawCareAuth && typeof window.PawCareAuth.setSession === 'function') {
        window.PawCareAuth.setSession(token(), user);
      } else {
        localStorage.setItem(SESSION_KEY, JSON.stringify({ name: user.name, email: user.email, phone: user.phone || '' }));
      }
    } catch {}
  }
  function clearSession() {
    try { localStorage.removeItem(SESSION_KEY); TOKEN_KEYS.forEach(k => localStorage.removeItem(k)); } catch {}
    try {
      if (window.PawCareAuth && typeof window.PawCareAuth.clearSession === 'function') {
        window.PawCareAuth.clearSession();
      }
    } catch {}
  }

  // ---- render --------------------------------------------------------------------
  function render() {
    const nm = user.name || user.email.split('@')[0];
    $('#hello').textContent = `Hi, ${nm}`;
    $('#initial').textContent = nm.trim().charAt(0) || '?';
    $('#pName').textContent = nm;
    $('#pEmail').textContent = user.email;
    $('#aName').value = user.name || '';
    $('#aEmail').value = user.email;
    $('#aPhone').value = user.phone || '';
    $('#aAddress').value = user.address || '';
    const prefs = { ...PREF_DEFAULT, ...(read(prefKey()) || {}) };
    document.querySelectorAll('[data-pref]').forEach(i => { i.checked = !!prefs[i.dataset.pref]; });
  }

  // Pets / appointments counters come from the other members' APIs; if they are not ready they stay 0.
  async function loadStats() {
    const [p, a] = await Promise.all([api('/api/pets'), api('/api/appointments')]);
    const pets = p.ok ? asList(p.data, 'pets') : [];
    const appts = a.ok ? asList(a.data, 'appointments') : [];
    const now = new Date();
    $('#sPets').textContent = pets.length;
    $('#sAll').textContent = appts.length;
    $('#sUp').textContent = appts.filter(x => {
      const d = new Date(x.appointmentDate);
      const [h, m] = String(x.appointmentTime || '00:00').split(':');
      if (!isNaN(d)) d.setHours(+h || 0, +m || 0);
      return ['confirmed', 'pending'].includes(String(x.status).toLowerCase()) && d >= now;
    }).length;
  }

  // ---- profile -------------------------------------------------------------------
  $('#profileForm').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('#aName').value.trim(), phone = $('#aPhone').value.trim(), address = $('#aAddress').value.trim(), err = $('#profErr');
    err.className = 'err';
    if (!name) { err.textContent = 'Please enter your name.'; return; }
    if (phone && !/^[+()\d\s-]{7,20}$/.test(phone)) { err.textContent = 'Please enter a valid phone number.'; return; }
    const r = await api('/api/users/me', 'PUT', { name, phone, address });
    if (r.status === 401) { err.textContent = 'Your session expired. Please log in again.'; return init(); }
    if (!r.ok) { err.textContent = msg(r); return; }
    user = r.data.user; syncSession();
    err.textContent = ''; render(); toast('Your details were saved');
  });

  // ---- password ------------------------------------------------------------------
  const passwordProblem = pw => {
    if (pw.length < 6) return 'Password must be at least 6 characters.';
    if (!/[A-Z]/.test(pw)) return 'Password needs a capital letter (A-Z).';
    if (!/\d/.test(pw)) return 'Password needs a number (0-9).';
    if (!/[^A-Za-z0-9]/.test(pw)) return 'Password needs a symbol.';
    return '';
  };
  $('#pwForm').addEventListener('submit', async e => {
    e.preventDefault();
    const cur = $('#pwOld').value, n1 = $('#pwNew').value, n2 = $('#pwNew2').value, err = $('#pwErr');
    err.className = 'err';
    if (!cur) { err.textContent = 'Enter your current password.'; return; }
    const pe = passwordProblem(n1);
    if (pe) { err.textContent = pe; return; }
    if (n1 === cur) { err.textContent = 'Choose a password different from your current one.'; return; }
    if (n1 !== n2) { err.textContent = 'The new passwords do not match.'; return; }
    const r = await api('/api/users/me/password', 'PUT', { currentPassword: cur, newPassword: n1 });
    if (!r.ok) { err.textContent = msg(r); return; }
    e.target.reset(); $('#showPw').checked = false; showPw(false);
    err.textContent = ''; toast('Password updated');
  });
  const showPw = on => ['#pwOld', '#pwNew', '#pwNew2'].forEach(s => { $(s).type = on ? 'text' : 'password'; });
  $('#showPw').onchange = e => showPw(e.target.checked);

  // ---- reminders (a per-browser preference, not part of the user document) -------------
  document.querySelectorAll('[data-pref]').forEach(i => i.onchange = () => {
    const prefs = { ...PREF_DEFAULT, ...(read(prefKey()) || {}) };
    prefs[i.dataset.pref] = i.checked;
    try { localStorage.setItem(prefKey(), JSON.stringify(prefs)); } catch {}
    toast('Reminder settings saved');
  });

  // ---- logout / delete -----------------------------------------------------------
  async function logout(message) {
    await api('/api/auth/logout', 'POST');
    clearSession(); closeModal(); await init(); if (message) toast(message);
  }
  $('#logoutBtn').onclick = () => logout('You have been logged out');
  $('#authLink').onclick = e => { if (user) { e.preventDefault(); logout('You have been logged out'); } };

  $('#delBtn').onclick = () => {
    openModal(`<h2 id="mTitle">Delete your account?</h2><p>This permanently removes <b>${esc(user.email)}</b> along with your pets and appointments.</p>
      <label for="dpw">Enter your password to confirm</label><input class="field" id="dpw" type="password" autocomplete="current-password">
      <p class="err" id="derr" role="alert"></p>
      <div class="acts"><button data-close type="button">Keep my account</button><button class="danger" id="dyes" type="button">Delete forever</button></div>`);
    $('#dyes').onclick = async () => {
      const r = await api('/api/users/me', 'DELETE', { password: $('#dpw').value });
      if (!r.ok) { $('#derr').textContent = msg(r); return; }
      try { localStorage.removeItem(prefKey()); } catch {}
      clearSession(); closeModal(); await init(); toast('Your account was deleted');
    };
  };

  // ---- theme ---------------------------------------------------------------------
  const root = document.documentElement, btn = $('#theme');
  const setTheme = t => { root.dataset.theme = t; btn.textContent = t === 'dark' ? '☀️' : '🌙'; try { localStorage.setItem('pawcare-theme', t); } catch {} };
  let saved = null; try { saved = localStorage.getItem('pawcare-theme'); } catch {}
  setTheme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  btn.onclick = () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');

  // ---- start: ask the server who is logged in ----------------------------------------
  async function init() {
    user = null;
    if (token()) {
      const r = await api('/api/users/me');
      if (r.ok && r.data.user) user = r.data.user;
      else if (r.status === 401) clearSession(); // expired / invalid token
    }
    const on = !!user;
    $('#gate').hidden = on; $('#app').hidden = !on;
    $('#authLink').textContent = on ? 'Log Out' : 'Log In';
    if (!on) { $('#hello').textContent = ''; return; }
    syncSession(); render(); loadStats();
  }
  addEventListener('storage', init);
  init();
})();
