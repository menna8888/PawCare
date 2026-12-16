/* Member 6: صفحة service-details.html?id=...  — بتعرض خدمة واحدة + خدمات مشابهة */
(function () {
  'use strict';
  const C = window.PawCareServices;
  const { $, esc } = C;

  const status = $('#status');
  const detail = $('#detail');
  const related = $('#related');

  C.watchImages(document.body);

  function showProblem(title, message) {
    detail.hidden = true;
    related.hidden = true;
    status.innerHTML = `<div class="empty"><h3>${esc(title)}</h3><p>${esc(message)}</p><a class="btn-dark" href="services.html">Back to services</a></div>`;
  }

  function relatedCard(s) {
    return `<a class="mini" href="${C.detailsUrl(s)}"><img src="${esc(C.imgSrc(s.image))}" alt=""><b>${esc(s.name)}</b><small>${esc(C.money(s.price))}</small></a>`;
  }

  async function loadRelated(service) {
    const r = await C.api('/api/services?category=' + encodeURIComponent(service.category));
    if (!r.ok) return;
    const others = C.list(r.data).filter((s) => C.idOf(s) !== C.idOf(service)).slice(0, 3);
    if (!others.length) return;
    $('#relatedGrid').innerHTML = others.map(relatedCard).join('');
    related.hidden = false;
  }

  function show(s) {
    document.title = `${s.name} – PawCare`;
    $('#dImg').src = C.imgSrc(s.image);
    $('#dImg').alt = s.name;
    $('#dCat').textContent = s.category || '';
    $('#dName').textContent = s.name;
    $('#dDesc').textContent = s.description || '';
    $('#dPrice').textContent = C.money(s.price);
    $('#dDur').textContent = C.durationText(s.duration) || '—';
    const available = C.isAvailable(s);
    $('#dAvail').textContent = available ? 'Available' : 'Currently unavailable';
    const book = $('#dBook');
    if (available) {
      book.href = C.bookUrl(s);
    } else {
      book.removeAttribute('href');
      book.textContent = 'Currently unavailable';
      book.classList.add('btn-off');
      book.setAttribute('aria-disabled', 'true');
    }
    status.textContent = '';
    detail.hidden = false;
    loadRelated(s);
  }

  async function load() {
    const id = new URLSearchParams(location.search).get('id');
    if (!id) return showProblem('No service selected', 'Choose a service from the list to see its details.');
    status.textContent = 'Loading…';
    const r = await C.api('/api/services/' + encodeURIComponent(id));
    if (r.status === 400) return showProblem('Invalid link', 'This service link is not valid.');
    if (r.status === 404) return showProblem('Service not found', 'This service may have been removed.');
    if (!r.ok) return showProblem('Could not load the service', C.errMessage(r));
    const service = C.one(r.data);
    if (!service || !service.name) return showProblem('Service not found', 'This service may have been removed.');
    show(service);
  }

  C.checkAdmin().then((role) => { if (role === 'admin') $('#manageLink').hidden = false; });
  load();
})();
