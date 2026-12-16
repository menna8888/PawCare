// Member 5: tests for /api/users/me (run with the server running):
//   node --test tests/users.api.test.js        (optional BASE_URL=http://localhost:5000)
const test = require('node:test');
const assert = require('node:assert');

const BASE = process.env.BASE_URL || 'http://localhost:5000';

async function call(method, path, { body, token } = {}) {
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    const res = await fetch(BASE + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
    return { status: res.status, data: await res.json().catch(() => ({})) };
}

const email = `member5_${Date.now()}@test.com`;
const PASS = 'Test@1234';
let token = '';

test.before(async () => {
    const r = await call('POST', '/api/auth/signup', { body: { name: 'Profile Tester', email, password: PASS } });
    assert.strictEqual(r.status, 201, 'signup should work');
    token = r.data.token;
});

test('no token -> 401', async () => {
    assert.strictEqual((await call('GET', '/api/users/me')).status, 401);
    assert.strictEqual((await call('PUT', '/api/users/me', { body: { name: 'x' } })).status, 401);
});

test('GET /me returns my profile without the password', async () => {
    const r = await call('GET', '/api/users/me', { token });
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.data.user.email, email);
    assert.strictEqual(r.data.user.password, undefined);
});

test('PUT /me updates name, phone, address and persists', async () => {
    const r = await call('PUT', '/api/users/me', { token, body: { name: 'New Name', phone: '+20 100 000 0000', address: 'Alexandria' } });
    assert.strictEqual(r.status, 200);
    const again = await call('GET', '/api/users/me', { token });
    assert.strictEqual(again.data.user.name, 'New Name');
    assert.strictEqual(again.data.user.phone, '+20 100 000 0000');
    assert.strictEqual(again.data.user.address, 'Alexandria');
});

test('PUT /me cannot change email / password / role (ignored)', async () => {
    await call('PUT', '/api/users/me', { token, body: { name: 'Same', email: 'hacker@evil.com', role: 'admin', password: 'x' } });
    const r = await call('GET', '/api/users/me', { token });
    assert.strictEqual(r.data.user.email, email);
});

test('PUT /me rejects bad data with 400', async () => {
    for (const body of [{}, { name: '' }, { name: '<b>x</b>' }, { phone: 'abc' }, { name: { $ne: 1 } }, { address: 'x'.repeat(300) }]) {
        assert.strictEqual((await call('PUT', '/api/users/me', { token, body })).status, 400, JSON.stringify(body));
    }
});

test('password change: wrong current 401, weak new 400, ok 200, old password stops working', async () => {
    assert.strictEqual((await call('PUT', '/api/users/me/password', { token, body: { currentPassword: 'Wrong@123', newPassword: 'Newer@1234' } })).status, 401);
    assert.strictEqual((await call('PUT', '/api/users/me/password', { token, body: { currentPassword: PASS, newPassword: 'weak' } })).status, 400);
    assert.strictEqual((await call('PUT', '/api/users/me/password', { token, body: { currentPassword: PASS, newPassword: 'Newer@1234' } })).status, 200);
    assert.strictEqual((await call('POST', '/api/auth/login', { body: { email, password: PASS } })).status, 401);
    assert.strictEqual((await call('POST', '/api/auth/login', { body: { email, password: 'Newer@1234' } })).status, 200);
});

test('DELETE /me needs the right password, then the account is gone', async () => {
    assert.strictEqual((await call('DELETE', '/api/users/me', { token, body: { password: 'nope' } })).status, 401);
    assert.strictEqual((await call('DELETE', '/api/users/me', { token, body: { password: 'Newer@1234' } })).status, 200);
    assert.notStrictEqual((await call('GET', '/api/users/me', { token })).status, 200);
});
