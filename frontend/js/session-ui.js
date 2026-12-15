/* Shared PawCare authentication UI. Uses the same localStorage session as auth.js. */
(() => {
  'use strict';
  const SESSION_KEY = 'pawcare-session';
  const getSession = () => {
    try {
      const user = JSON.parse(localStorage.getItem(SESSION_KEY));
      return user && (user.email || user.name) ? user : null;
    } catch (_) {
      return null;
    }
  };

  const user = getSession();
  const loginLinks = document.querySelectorAll('[data-page="login"], #authLink');

  loginLinks.forEach((link) => {
    if (user) {
      link.textContent = 'Log Out';
      link.href = 'logout.html';
      link.dataset.page = 'logout';
      link.removeAttribute('aria-current');
    } else {
      link.textContent = link.id === 'authLink' ? 'Log In' : 'Log In';
      link.href = 'login.html';
      link.dataset.page = 'login';
    }
  });

  // Add a small greeting beside the account action where the page has an account nav.
  if (user && !document.getElementById('hello')) {
    const authLink = document.querySelector('#authLink, [data-page="logout"]');
    const accountNav = authLink && authLink.closest('nav');
    if (accountNav && !accountNav.querySelector('[data-session-greeting]')) {
      const greeting = document.createElement('span');
      greeting.dataset.sessionGreeting = 'true';
      greeting.className = 'pawcare-session-greeting';
      greeting.style.cssText = 'display:inline-block; white-space:nowrap; font-size:12px; line-height:1.2; vertical-align:middle; flex-shrink:0;';
      greeting.textContent = `Hi, ${user.name || (user.email || '').split('@')[0] || 'there'}`;
      greeting.setAttribute('aria-label', greeting.textContent);
      accountNav.insertBefore(greeting, authLink);
    }
  }
})();
