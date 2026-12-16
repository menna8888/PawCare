/* Member 6: صفحة services.html — بتعرض كل الخدمات من الـ API مع بحث وفلتر تصنيف وترتيب */
(function () {
  'use strict';
  const C = window.PawCareServices;
  const { $, esc } = C;

  const grid = $('#grid');
  const status = $('#status');
  const chips = $('#chips');
  const search = $('#q');
  const sortSelect = $('#sort');
  const count = $('#count');

  let category = 'all';   // التصنيف المختار
  let items = [];         // الخدمات الجاية من السيرفر
  let chipsBuilt = false;
  let requestId = 0;      // عشان لو ضغطتي على تصنيفين بسرعة نعرض آخر واحد بس

  C.watchImages(grid);

  function card(s) {
    const available = C.isAvailable(s);
    const duration = C.durationText(s.duration);
    return `<article class="svc-card ${available ? '' : 'is-off'}">
      <a class="svc-img" href="${C.detailsUrl(s)}"><img src="${esc(C.imgSrc(s.image))}" alt="${esc(s.name)}" loading="lazy"></a>
      <div class="svc-body">
        <span class="tag">${esc(s.category)}</span>
        <h3><a href="${C.detailsUrl(s)}">${esc(s.name)}</a></h3>
        <p class="clamp">${esc(s.description)}</p>
        <div class="svc-meta"><b>${esc(C.money(s.price))}</b>${duration ? `<span>${esc(duration)}</span>` : ''}</div>
        <div class="svc-actions">
          <a class="btn-ghost" href="${C.detailsUrl(s)}">Details</a>
          ${available ? `<a class="btn-dark" href="${esc(C.bookUrl(s))}">Book Now</a>` : '<span class="btn-off">Unavailable</span>'}
        </div>
      </div></article>`;
  }

  function visibleItems() {
    const text = search.value.trim().toLowerCase();
    const rows = items.filter((s) => !text || `${s.name} ${s.description} ${s.category}`.toLowerCase().includes(text));
    const by = sortSelect.value;
    if (by === 'price-asc') rows.sort((a, b) => a.price - b.price);
    else if (by === 'price-desc') rows.sort((a, b) => b.price - a.price);
    else if (by === 'name') rows.sort((a, b) => String(a.name).localeCompare(String(b.name)));
    return rows;
  }

  function render() {
    const rows = visibleItems();
    count.textContent = `${rows.length} ${rows.length === 1 ? 'service' : 'services'}`;
    status.textContent = '';
    if (!rows.length) {
      grid.innerHTML = '<div class="empty"><h3>No services found</h3><p>Try a different word or choose another category.</p></div>';
      return;
    }
    grid.innerHTML = rows.map(card).join('');
  }

  function buildChips() {
    const categories = [...new Set(items.map((s) => s.category).filter(Boolean))].sort();
    chips.innerHTML = ['all', ...categories]
      .map((c) => `<button type="button" class="chip ${c === category ? 'on' : ''}" data-cat="${esc(c)}">${c === 'all' ? 'All' : esc(c)}</button>`)
      .join('');
    chipsBuilt = true;
  }

  function showError(message) {
    count.textContent = '';
    status.textContent = '';
    grid.innerHTML = `<div class="empty"><h3>Could not load services</h3><p>${esc(message)}</p><button type="button" class="btn-dark" id="retry">Try again</button></div>`;
    $('#retry').addEventListener('click', load);
  }

  async function load() {
    const mine = ++requestId;
    status.textContent = 'Loading services…';
    grid.innerHTML = '';
    // الفلتر بيتعمل في السيرفر: GET /api/services?category=...
    const path = category === 'all' ? '/api/services' : '/api/services?category=' + encodeURIComponent(category);
    const r = await C.api(path);
    if (mine !== requestId) return;
    if (!r.ok) return showError(C.errMessage(r));
    items = C.list(r.data);
    if (!chipsBuilt && category === 'all') buildChips();
    render();
  }

  chips.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    category = b.dataset.cat;
    chips.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === b));
    load();
  });
  search.addEventListener('input', render);
  sortSelect.addEventListener('change', render);

  // زرار "Manage services" بيظهر للأدمن بس
  C.checkAdmin().then((role) => { if (role === 'admin') $('#manageLink').hidden = false; });

  load();
})();
