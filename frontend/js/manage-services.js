/* Member 6: صفحة manage-services.html — إضافة / تعديل / حذف الخدمات (للأدمن فقط) */
(function () {
  'use strict';
  const C = window.PawCareServices;
  const { $, esc } = C;

  const gateLogin = $('#gateLogin');
  const gateDenied = $('#gateDenied');
  const gateError = $('#gateError');
  const app = $('#app');
  const rowsEl = $('#rows');
  const modal = $('#modal');
  const form = $('#svcForm');
  const confirmModal = $('#confirm');

  let services = [];
  let editId = '';       // فاضي = إضافة جديدة، غير كده = تعديل
  let deleteId = '';

  C.watchImages(rowsEl);

  /* ---------- الأول نتأكد إن المستخدم Admin ---------- */
  async function start() {
    const role = await C.checkAdmin();
    if (role === 'guest') { gateLogin.hidden = false; return; }
    if (role === 'user') { gateDenied.hidden = false; return; }
    if (role === 'unknown') {
      gateError.hidden = false;
      $('#gateErrorText').textContent = 'The server did not answer the admin check (GET /api/admin/check). Make sure the server is running and the admin route is added in server.js.';
      return;
    }
    app.hidden = false;
    load();
  }

  /* ---------- عرض الخدمات ---------- */
  async function load() {
    rowsEl.innerHTML = '<tr><td colspan="6" class="cell-msg">Loading services…</td></tr>';
    const r = await C.api('/api/services');
    if (!r.ok) {
      rowsEl.innerHTML = `<tr><td colspan="6" class="cell-msg">${esc(C.errMessage(r))}</td></tr>`;
      return;
    }
    services = C.list(r.data);
    fillCategories();
    render();
  }

  function fillCategories() {
    const cats = [...new Set(services.map((s) => s.category).filter(Boolean))].sort();
    const current = $('#catFilter').value;
    $('#catFilter').innerHTML = '<option value="">All categories</option>' + cats.map((c) => `<option>${esc(c)}</option>`).join('');
    $('#catFilter').value = cats.includes(current) ? current : '';
    $('#catList').innerHTML = cats.map((c) => `<option value="${esc(c)}">`).join('');
  }

  function render() {
    const text = $('#q').value.trim().toLowerCase();
    const cat = $('#catFilter').value;
    const rows = services.filter((s) => (!cat || s.category === cat) && (!text || `${s.name} ${s.category}`.toLowerCase().includes(text)));

    $('#sTotal').textContent = services.length;
    $('#sOn').textContent = services.filter(C.isAvailable).length;
    $('#sOff').textContent = services.filter((s) => !C.isAvailable(s)).length;

    if (!rows.length) {
      rowsEl.innerHTML = `<tr><td colspan="6" class="cell-msg">${services.length ? 'No services match your search.' : 'No services yet. Click “Add service” to create the first one.'}</td></tr>`;
      return;
    }
    rowsEl.innerHTML = rows.map((s) => {
      const id = esc(C.idOf(s));
      const on = C.isAvailable(s);
      return `<tr>
        <td><div class="who"><img src="${esc(C.imgSrc(s.image))}" alt=""><span><b>${esc(s.name)}</b></span></div></td>
        <td>${esc(s.category)}</td>
        <td>${esc(C.money(s.price))}</td>
        <td>${esc(C.durationText(s.duration) || '—')}</td>
        <td><button type="button" class="badge-btn ${on ? 'on' : 'off'}" data-act="toggle" data-id="${id}" title="Click to change availability">${on ? 'Available' : 'Unavailable'}</button></td>
        <td class="row-acts"><button type="button" data-act="edit" data-id="${id}">Edit</button><button type="button" class="danger" data-act="delete" data-id="${id}">Delete</button></td>
      </tr>`;
    }).join('');
  }

  const find = (id) => services.find((s) => C.idOf(s) === id);

  /* ---------- نافذة الإضافة / التعديل ---------- */
  function openForm(service) {
    editId = service ? C.idOf(service) : '';
    $('#formTitle').textContent = service ? 'Edit service' : 'Add service';
    $('#fName').value = service ? service.name || '' : '';
    $('#fCategory').value = service ? service.category || '' : '';
    $('#fDescription').value = service ? service.description || '' : '';
    $('#fPrice').value = service && service.price != null ? service.price : '';
    const minutes = service ? parseInt(service.duration, 10) : NaN;
    $('#fDuration').value = Number.isFinite(minutes) ? minutes : '';
    $('#fImage').value = service ? service.image || '' : '';
    $('#fAvailable').checked = service ? C.isAvailable(service) : true;
    $('#formErr').textContent = '';
    modal.hidden = false;
    $('#fName').focus();
  }
  const closeForm = () => { modal.hidden = true; };

  function readForm() {
    return {
      name: $('#fName').value.trim(),
      category: $('#fCategory').value.trim(),
      description: $('#fDescription').value.trim(),
      price: $('#fPrice').value.trim() === '' ? NaN : Number($('#fPrice').value),
      duration: $('#fDuration').value.trim() === '' ? NaN : Number($('#fDuration').value),
      image: $('#fImage').value.trim(),
      available: $('#fAvailable').checked
    };
  }

  // نفس قواعد السيرفر (validateService.js) عشان المستخدم يشوف الغلط قبل الإرسال
  function validate(d) {
    if (d.name.length < 2 || d.name.length > 80) return 'Name must be between 2 and 80 characters.';
    if (!d.category) return 'Category is required.';
    if (!d.description) return 'Description is required.';
    if (d.description.length > 1000) return 'Description must be 1000 characters or fewer.';
    if (!Number.isFinite(d.price) || d.price <= 0) return 'Price must be a number greater than 0.';
    if (!Number.isInteger(d.duration) || d.duration < 5 || d.duration > 600) return 'Duration must be a whole number of minutes between 5 and 600.';
    return '';
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = readForm();
    const problem = validate(data);
    if (problem) { $('#formErr').textContent = problem; return; }

    const save = $('#saveBtn');
    save.disabled = true;
    const editing = Boolean(editId);
    const r = await C.api(editing ? '/api/services/' + encodeURIComponent(editId) : '/api/services', { method: editing ? 'PUT' : 'POST', body: data, auth: true });
    save.disabled = false;

    if (!r.ok) { $('#formErr').textContent = C.errMessage(r); return; }
    closeForm();
    C.toast(editing ? 'Service updated.' : 'Service added.');
    load();
  });

  /* ---------- الحذف ---------- */
  function askDelete(service) {
    deleteId = C.idOf(service);
    $('#confirmText').textContent = `Delete “${service.name}”? This cannot be undone.`;
    $('#confirmErr').textContent = '';
    confirmModal.hidden = false;
  }
  const closeConfirm = () => { confirmModal.hidden = true; };

  $('#confirmYes').addEventListener('click', async () => {
    const btn = $('#confirmYes');
    btn.disabled = true;
    const r = await C.api('/api/services/' + encodeURIComponent(deleteId), { method: 'DELETE', auth: true });
    btn.disabled = false;
    if (!r.ok && r.status !== 404) { $('#confirmErr').textContent = C.errMessage(r); return; }
    closeConfirm();
    C.toast('Service deleted.');
    load();
  });

  /* ---------- تغيير حالة التوفر بضغطة ---------- */
  async function toggle(service) {
    const r = await C.api('/api/services/' + encodeURIComponent(C.idOf(service)), { method: 'PUT', body: { available: !C.isAvailable(service) }, auth: true });
    if (!r.ok) { C.toast(C.errMessage(r)); return; }
    C.toast('Availability updated.');
    load();
  }

  /* ---------- الأحداث ---------- */
  rowsEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const s = find(b.dataset.id);
    if (!s) return;
    if (b.dataset.act === 'edit') openForm(s);
    else if (b.dataset.act === 'delete') askDelete(s);
    else toggle(s);
  });
  $('#addBtn').addEventListener('click', () => openForm(null));
  $('#cancelBtn').addEventListener('click', closeForm);
  $('#confirmNo').addEventListener('click', closeConfirm);
  $('#q').addEventListener('input', render);
  $('#catFilter').addEventListener('change', render);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeForm(); });
  confirmModal.addEventListener('click', (e) => { if (e.target === confirmModal) closeConfirm(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeForm(); closeConfirm(); }
  });

  start();
})();
