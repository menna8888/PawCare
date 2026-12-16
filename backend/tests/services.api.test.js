// Member 6: اختبارات الـ Services API (400 / 401 / 403 / 404 / الفلتر / الحذف ...)
//
// التشغيل (والسيرفر شغال):
//   ADMIN_EMAIL=admin@pawcare.com ADMIN_PASSWORD=Admin@123 node --test tests/
// اختياري: BASE_URL=http://localhost:5000
//
// لازم يكون في حساب أدمن موجود (إيميله في ADMIN_EMAILS جوه .env) — لو مفيش ADMIN_EMAIL اختبارات الأدمن بتتخطى.
const test = require('node:test');
const assert = require('node:assert');

const BASE = process.env.BASE_URL || 'http://localhost:5000';
const MISSING_ID = '000000000000000000000000';

async function call(method, path, { body, token } = {}) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    const res = await fetch(BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
}
const list = (d) => (Array.isArray(d) ? d : d.services || d.data || d.items || []);
const one = (d) => d.service || d.data || d.item || d;
const idOf = (s) => String(s._id || s.id);

const validService = () => ({ name: 'Test Service ' + Date.now(), category: 'Testing', description: 'Created by the automated API test.', price: 123, duration: 30, available: true });

let adminToken = '';
let userToken = '';
let createdId = '';

test.before(async () => {
    // مستخدم عادي جديد
    const email = `user${Date.now()}@test.com`;
    const signup = await call('POST', '/api/auth/signup', { body: { name: 'Test User', email, password: 'Test@1234' } });
    assert.strictEqual(signup.status, 201, 'signup of a normal user should work');
    userToken = signup.data.token;

    if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
        const login = await call('POST', '/api/auth/login', { body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } });
        assert.strictEqual(login.status, 200, 'admin login should work');
        adminToken = login.data.token;
    }
});

test('GET /api/services returns at least 10 services (seed)', async () => {
    const r = await call('GET', '/api/services');
    assert.strictEqual(r.status, 200);
    assert.ok(list(r.data).length >= 10, 'run npm run seed first');
});

test('GET /api/services?category= filters correctly', async () => {
    const all = list((await call('GET', '/api/services')).data);
    const category = all[0].category;
    const r = await call('GET', '/api/services?category=' + encodeURIComponent(category));
    assert.strictEqual(r.status, 200);
    const rows = list(r.data);
    assert.ok(rows.length >= 1);
    assert.ok(rows.every((s) => s.category === category));
});

test('GET /api/services?category=NoSuchCategory returns an empty list', async () => {
    const r = await call('GET', '/api/services?category=NoSuchCategory');
    assert.strictEqual(r.status, 200);
    assert.strictEqual(list(r.data).length, 0);
});

test('GET /api/services/:id returns one service', async () => {
    const first = list((await call('GET', '/api/services')).data)[0];
    const r = await call('GET', '/api/services/' + idOf(first));
    assert.strictEqual(r.status, 200);
    assert.strictEqual(one(r.data).name, first.name);
});

test('GET /api/services/:id with a wrong id returns 400', async () => {
    assert.strictEqual((await call('GET', '/api/services/abc')).status, 400);
});

test('GET /api/services/:id with a missing id returns 404', async () => {
    assert.strictEqual((await call('GET', '/api/services/' + MISSING_ID)).status, 404);
});

test('POST without a token returns 401', async () => {
    assert.strictEqual((await call('POST', '/api/services', { body: validService() })).status, 401);
});

test('POST / PUT / DELETE as a normal user return 403', async () => {
    const first = list((await call('GET', '/api/services')).data)[0];
    assert.strictEqual((await call('POST', '/api/services', { body: validService(), token: userToken })).status, 403);
    assert.strictEqual((await call('PUT', '/api/services/' + idOf(first), { body: { price: 1 }, token: userToken })).status, 403);
    assert.strictEqual((await call('DELETE', '/api/services/' + idOf(first), { token: userToken })).status, 403);
});

test('GET /api/admin/check: 401 guest, 403 user', async () => {
    assert.strictEqual((await call('GET', '/api/admin/check')).status, 401);
    assert.strictEqual((await call('GET', '/api/admin/check', { token: userToken })).status, 403);
});

const adminTest = (name, fn) => test(name, { skip: !process.env.ADMIN_EMAIL && 'set ADMIN_EMAIL and ADMIN_PASSWORD' }, fn);

adminTest('admin: GET /api/admin/check returns 200', async () => {
    assert.strictEqual((await call('GET', '/api/admin/check', { token: adminToken })).status, 200);
});

adminTest('admin: POST with missing or invalid data returns 400', async () => {
    const bad = [{}, { ...validService(), name: '' }, { ...validService(), price: -5 }, { ...validService(), price: 'abc' }, { ...validService(), duration: 0 }, { ...validService(), category: '' }, { ...validService(), available: 'maybe' }];
    for (const body of bad) {
        const r = await call('POST', '/api/services', { body, token: adminToken });
        assert.strictEqual(r.status, 400, 'expected 400 for ' + JSON.stringify(body));
        assert.ok(r.data.message, 'error must have a clear message');
    }
});

adminTest('admin: POST with valid data returns 201', async () => {
    const r = await call('POST', '/api/services', { body: validService(), token: adminToken });
    assert.strictEqual(r.status, 201);
    createdId = idOf(one(r.data));
    assert.ok(createdId);
});

adminTest('admin: PUT updates the service', async () => {
    const r = await call('PUT', '/api/services/' + createdId, { body: { price: 999, available: false }, token: adminToken });
    assert.strictEqual(r.status, 200);
    const after = one((await call('GET', '/api/services/' + createdId)).data);
    assert.strictEqual(Number(after.price), 999);
    assert.strictEqual(after.available, false);
});

adminTest('admin: PUT errors (400 invalid id / invalid data, 404 missing)', async () => {
    assert.strictEqual((await call('PUT', '/api/services/abc', { body: { price: 5 }, token: adminToken })).status, 400);
    assert.strictEqual((await call('PUT', '/api/services/' + createdId, { body: { price: -1 }, token: adminToken })).status, 400);
    assert.strictEqual((await call('PUT', '/api/services/' + createdId, { body: {}, token: adminToken })).status, 400);
    assert.strictEqual((await call('PUT', '/api/services/' + MISSING_ID, { body: { price: 5 }, token: adminToken })).status, 404);
});

adminTest('admin: DELETE removes the service, then 404', async () => {
    assert.strictEqual((await call('DELETE', '/api/services/abc', { token: adminToken })).status, 400);
    assert.strictEqual((await call('DELETE', '/api/services/' + createdId, { token: adminToken })).status, 200);
    assert.strictEqual((await call('GET', '/api/services/' + createdId)).status, 404);
    assert.strictEqual((await call('DELETE', '/api/services/' + createdId, { token: adminToken })).status, 404);
});
