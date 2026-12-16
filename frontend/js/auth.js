const AUTH_TOKEN_KEY = 'pawcare_token';
const AUTH_USER_KEY = 'pawcare_user';
const LEGACY_SESSION_KEY = 'pawcare_session';
const UI_SESSION_KEY = 'pawcare-session';
const LEGACY_USERS_KEY = 'pawcare_users';

function normalizeUser(user) {
    if (!user) return null;
    const id = user.id || user._id || user.email || '';
    return {
        ...user,
        id: String(id),
        _id: String(id),
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        address: user.address || ''
    };
}

function getAuthToken() {
    try {
        return localStorage.getItem(AUTH_TOKEN_KEY) || '';
    } catch (_e) {
        return '';
    }
}

function getCurrentUser() {
    try {
        const raw =
            localStorage.getItem(AUTH_USER_KEY) ||
            localStorage.getItem(UI_SESSION_KEY) ||
            localStorage.getItem(LEGACY_SESSION_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return normalizeUser(parsed && parsed.user ? parsed.user : parsed);
    } catch (_e) {
        return null;
    }
}

function currentUser() {
    return getCurrentUser();
}

function getSession() {
    return getCurrentUser();
}

function isLoggedIn() {
    return Boolean(getCurrentUser());
}

function setSession(token, user) {
    const normalized = normalizeUser(user);
    try {
        if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
        if (normalized) {
            const serialized = JSON.stringify(normalized);
            localStorage.setItem(AUTH_USER_KEY, serialized);
            localStorage.setItem(UI_SESSION_KEY, serialized);
            localStorage.setItem(LEGACY_SESSION_KEY, serialized);
            const existing = JSON.parse(localStorage.getItem(LEGACY_USERS_KEY) || '[]');
            const filtered = Array.isArray(existing)
                ? existing.filter((u) => u && u.email !== normalized.email)
                : [];
            filtered.push(normalized);
            localStorage.setItem(LEGACY_USERS_KEY, JSON.stringify(filtered));
        }
    } catch (_e) {}
}

function clearSession() {
    try {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem(AUTH_USER_KEY);
        localStorage.removeItem(UI_SESSION_KEY);
        localStorage.removeItem(LEGACY_SESSION_KEY);
    } catch (_e) {}
}

function validatePasswordStrength(password) {
    if (typeof password !== 'string' || password.length < 6) {
        return 'Password must be at least 6 characters long.';
    }
    if (!/[A-Z]/.test(password)) {
        return 'Password must include at least one capital letter.';
    }
    if (!/[0-9]/.test(password)) {
        return 'Password must include at least one number.';
    }
    if (!/[^A-Za-z0-9]/.test(password)) {
        return 'Password must include at least one special character.';
    }
    return '';
}

async function signupUser(payload) {
    const pwError = validatePasswordStrength(payload.password || '');
    if (pwError) {
        return { ok: false, message: pwError };
    }

    const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        return { ok: false, message: data.message || 'Could not create account.' };
    }

    setSession(data.token, data.user);
    return { ok: true, user: normalizeUser(data.user), token: data.token };
}

async function loginUser(email, password) {
    const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
        return { ok: false, message: data.message || 'Invalid email or password.' };
    }

    setSession(data.token, data.user);
    return { ok: true, user: normalizeUser(data.user), token: data.token };
}

async function logoutUser() {
    const token = getAuthToken();
    try {
        await fetch('/api/auth/logout', {
            method: 'POST',
            headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
    } catch (_e) {}
    clearSession();
    return { ok: true };
}

window.PawCareAuth = {
    getAuthToken,
    getCurrentUser,
    currentUser,
    getSession,
    isLoggedIn,
    setSession,
    clearSession,
    signupUser,
    loginUser,
    logoutUser
};