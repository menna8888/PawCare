/* Member 6: دوال مشتركة بين صفحات الخدمات الثلاثة (services / service-details / manage-services).
   كل الصفحات بتستخدم window.PawCareServices */
(function () {
  'use strict';

  // لو فتحتي الصفحة بـ http://localhost:5000 بيشتغل مباشرة. لو فتحتيها كملف (file://) بنكلم السيرفر بالعنوان الكامل.
  const API_BASE = location.protocol === 'file:' ? 'http://localhost:5000' : '';
  const FALLBACK_IMG = 'assets/images/svc1.jpg';

  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function token() {
    return window.PawCareAuth ? window.PawCareAuth.getAuthToken() : '';
  }

  // دالة واحدة لكل طلبات الـ API. دايماً بترجّع { ok, status, data } ومبترميش error.
  async function api(path, options = {}) {
    const headers = {};
    if (options.body !== undefined) headers['Content-Type'] = 'application/json';
    if (options.auth) {
      const t = token();
      if (t) headers.Authorization = 'Bearer ' + t;
    }
    try {
      const res = await fetch(API_BASE + path, {
        method: options.method || 'GET',
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined
      });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok, status: res.status, data };
    } catch (_e) {
      return { ok: false, status: 0, data: { message: 'Cannot reach the server. Make sure it is running (npm run dev) and open the site from http://localhost:5000.' } };
    }
  }

  function errMessage(result) {
    const d = result && result.data;
    if (d && d.message) return d.message;
    if (d && Array.isArray(d.errors) && d.errors.length) return d.errors[0];
    return 'Something went wrong. Please try again.';
  }

  // الـ API ممكن يرجّع array مباشرة أو { services: [...] } أو { data: [...] } — بنتعامل مع الاتنين
  function list(data) {
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object') {
      for (const key of ['services', 'data', 'items', 'results']) {
        if (Array.isArray(data[key])) return data[key];
      }
    }
    return [];
  }
  function one(data) {
    if (data && typeof data === 'object') {
      for (const key of ['service', 'data', 'item']) {
        if (data[key] && typeof data[key] === 'object' && !Array.isArray(data[key])) return data[key];
      }
    }
    return data;
  }

  const idOf = (s) => String((s && (s._id || s.id)) || '');
  const isAvailable = (s) => s.available !== false;
  const money = (price) => Number(price).toLocaleString('en-US') + ' EGP';

  function durationText(d) {
    if (d === undefined || d === null || d === '') return '';
    return /^\d+$/.test(String(d).trim()) ? d + ' min' : String(d);
  }
  function imgSrc(value) {
    if (!value) return FALLBACK_IMG;
    const v = String(value);
    return /^(https?:)?\/\//.test(v) || v.includes('/') ? v : 'assets/images/' + v;
  }
  const detailsUrl = (s) => 'service-details.html?id=' + encodeURIComponent(idOf(s));
  // booking.html بيقرأ ?service=<الاسم>  (وبنبعت كمان serviceId لو Member 4 احتاجه)
  const bookUrl = (s) => 'booking.html?service=' + encodeURIComponent(s.name) + '&serviceId=' + encodeURIComponent(idOf(s));

  // لو صورة اتكسرت نحط صورة بديلة (error مبتعملش bubble، فبنسمعه بالـ capture)
  function watchImages(root) {
    root.addEventListener('error', (e) => {
      const img = e.target;
      if (img && img.tagName === 'IMG' && !img.dataset.fallback) {
        img.dataset.fallback = '1';
        img.src = FALLBACK_IMG;
      }
    }, true);
  }

  // guest = مش مسجل | user = مستخدم عادي | admin = أدمن | unknown = السيرفر مش جاهز
  async function checkAdmin() {
    if (!token()) return 'guest';
    const r = await api('/api/admin/check', { auth: true });
    if (r.ok) return 'admin';
    if (r.status === 401) return 'guest';
    if (r.status === 403) return 'user';
    return 'unknown';
  }

  let toastTimer;
  function toast(message) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
  }

  // زرار الثيم (نفس مفتاح باقي الصفحات: pawcare-theme)
  function initTheme() {
    const root = document.documentElement;
    const btn = $('#theme');
    if (!btn) return;
    const set = (t) => {
      root.dataset.theme = t;
      btn.textContent = t === 'dark' ? '☀️' : '🌙';
      try { localStorage.setItem('pawcare-theme', t); } catch (_e) { /* ignore */ }
    };
    set(root.dataset.theme || 'light');
    btn.addEventListener('click', () => set(root.dataset.theme === 'dark' ? 'light' : 'dark'));
  }

  initTheme();
  window.PawCareServices = { $, esc, api, errMessage, list, one, idOf, isAvailable, money, durationText, imgSrc, detailsUrl, bookUrl, watchImages, checkAdmin, toast };
})();
