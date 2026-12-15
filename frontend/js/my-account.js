(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const SESSION_KEY = 'pawcare-session';
  const PREF_DEFAULT = { visit: true, vaccine: true, offers: false };
  let user = null;

  const readSession = () => { try { const u = JSON.parse(localStorage.getItem(SESSION_KEY)); return u && u.email ? u : null; } catch { return null; } };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2600); };
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const prefKey = () => 'pawcare.prefs.' + user.email;

  function openModal(html) { $('#mBody').innerHTML = html; $('#modal').hidden = false; const f = $('#modal input, #modal button'); f && f.focus(); }
  const closeModal = () => { $('#modal').hidden = true; };
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.dataset.close != null) closeModal(); });
  document.addEventListener('keydown', e => e.key === 'Escape' && closeModal());

  function render() {
    const nm = user.name || user.email.split('@')[0];
    $('#hello').textContent = `Hi, ${nm}`;
    $('#initial').textContent = nm.trim().charAt(0) || '?';
    $('#pName').textContent = nm;
    $('#pEmail').textContent = user.email;
    $('#aName').value = user.name || '';
    $('#aEmail').value = user.email;
    $('#aPhone').value = user.phone || '';
    const pets = read('pawcare.pets.' + user.email), appts = read('pawcare.appointments.' + user.email) || [];
    const now = new Date();
    $('#sPets').textContent = pets ? pets.length : 0;
    $('#sAll').textContent = appts.length;
    $('#sUp').textContent = appts.filter(a => ['confirmed', 'pending'].includes(a.status) && new Date(`${a.date}T${a.time}`) >= now).length;
    const prefs = { ...PREF_DEFAULT, ...(read(prefKey()) || {}) };
    document.querySelectorAll('[data-pref]').forEach(i => { i.checked = !!prefs[i.dataset.pref]; });
  }

  // Keep the users list and the active session in sync.
  function updateUser(changes) {
    const users = getUsers();
    const rec = users.find(u => u.email === user.email);
    if (!rec) return false;
    Object.assign(rec, changes); saveUsers(users);
    const { name, email, phone } = rec;
    user = { name, email, phone };
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    return true;
  }

  $('#profileForm').addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#aName').value.trim(), phone = $('#aPhone').value.trim(), err = $('#profErr');
    err.className = 'err';
    if (!name) { err.textContent = 'Please enter your name.'; return; }
    if (phone && !/^[+()\d\s-]{7,20}$/.test(phone)) { err.textContent = 'Please enter a valid phone number.'; return; }
    if (!updateUser({ name, phone })) { err.textContent = 'We couldn’t find your account. Please log in again.'; return; }
    err.textContent = ''; render(); toast('Your details were saved');
  });

  $('#pwForm').addEventListener('submit', e => {
    e.preventDefault();
    const cur = $('#pwOld').value, n1 = $('#pwNew').value, n2 = $('#pwNew2').value, err = $('#pwErr');
    err.className = 'err';
    const rec = getUsers().find(u => u.email === user.email);
    if (!rec) { err.textContent = 'We couldn’t find your account. Please log in again.'; return; }
    if (rec.password !== cur) { err.textContent = 'Your current password is incorrect.'; return; }
    const pe = validatePassword(n1);
    if (pe) { err.textContent = pe; return; }
    if (n1 === cur) { err.textContent = 'Choose a password different from your current one.'; return; }
    if (n1 !== n2) { err.textContent = 'The new passwords do not match.'; return; }
    updateUser({ password: n1 });
    e.target.reset(); $('#showPw').checked = false; showPw(false);
    err.textContent = ''; toast('Password updated');
  });

  const showPw = on => ['#pwOld', '#pwNew', '#pwNew2'].forEach(s => { $(s).type = on ? 'text' : 'password'; });
  $('#showPw').onchange = e => showPw(e.target.checked);

  document.querySelectorAll('[data-pref]').forEach(i => i.onchange = () => {
    const prefs = { ...PREF_DEFAULT, ...(read(prefKey()) || {}) };
    prefs[i.dataset.pref] = i.checked;
    try { localStorage.setItem(prefKey(), JSON.stringify(prefs)); } catch {}
    toast('Reminder settings saved');
  });

  const logout = msg => { logoutUser(); closeModal(); init(); if (msg) toast(msg); };
  $('#logoutBtn').onclick = () => logout('You have been logged out');
  $('#authLink').onclick = e => { if (user) { e.preventDefault(); logout('You have been logged out'); } };

  $('#delBtn').onclick = () => {
    openModal(`<h2 id="mTitle">Delete your account?</h2><p>This permanently removes <b>${esc(user.email)}</b> along with your pets, appointments and settings.</p>
      <label for="dpw">Enter your password to confirm</label><input class="field" id="dpw" type="password" autocomplete="current-password">
      <p class="err" id="derr" role="alert"></p>
      <div class="acts"><button data-close type="button">Keep my account</button><button class="danger" id="dyes" type="button">Delete forever</button></div>`);
    $('#dyes').onclick = () => {
      const rec = getUsers().find(u => u.email === user.email);
      if (!rec || rec.password !== $('#dpw').value) { $('#derr').textContent = 'Incorrect password.'; return; }
      const email = user.email;
      saveUsers(getUsers().filter(u => u.email !== email));
      ['pawcare.pets.', 'pawcare.appointments.', 'pawcare.prefs.'].forEach(p => { try { localStorage.removeItem(p + email); } catch {} });
      logout('Your account was deleted');
    };
  };

  const root = document.documentElement, btn = $('#theme');
  const setTheme = t => { root.dataset.theme = t; btn.textContent = t === 'dark' ? '☀️' : '🌙'; try { localStorage.setItem('pawcare-theme', t); } catch {} };
  let saved = null; try { saved = localStorage.getItem('pawcare-theme'); } catch {}
  setTheme(saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  btn.onclick = () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');

  function init() {
    user = readSession();
    const on = !!user;
    $('#gate').hidden = on; $('#app').hidden = !on;
    $('#authLink').textContent = on ? 'Log Out' : 'Log In';
    if (!on) { $('#hello').textContent = ''; return; }
    render();
  }
  addEventListener('storage', init);
  init();
})();
