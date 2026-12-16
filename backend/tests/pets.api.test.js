// Member 3 integration tests. Requires the API and MongoDB to be running.
// Run: npm run test:api
const test = require('node:test');
const assert = require('node:assert/strict');
const BASE = process.env.BASE_URL || 'http://localhost:5000';

async function call(method, path, { body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(BASE + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: response.status, data: await response.json().catch(() => ({})) };
}

async function signup(label) {
  const r = await call('POST', '/api/auth/signup', { body: { name: label, email: `${label.toLowerCase().replace(/[^a-z]/g,'')}_${Date.now()}_${Math.random().toString(36).slice(2)}@test.com`, password: 'Test@1234' } });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return r.data.token;
}

test('Member 3: pet CRUD is private to its owner and ignores client-supplied owner IDs', async () => {
  const ownerToken = await signup('PetOwner');
  const otherToken = await signup('OtherOwner');
  const created = await call('POST', '/api/pets', { token: ownerToken, body: { name: 'Milo', species: 'Dog', breed: 'Beagle', owner: '000000000000000000000000' } });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  const pet = created.data.pet;
  assert.ok(pet?._id);

  const ownList = await call('GET', '/api/pets', { token: ownerToken });
  assert.equal(ownList.status, 200);
  assert.ok(ownList.data.pets.some(p => p._id === pet._id));
  const otherList = await call('GET', '/api/pets', { token: otherToken });
  assert.equal(otherList.status, 200);
  assert.ok(!otherList.data.pets.some(p => p._id === pet._id));

  assert.equal((await call('GET', `/api/pets/${pet._id}`, { token: otherToken })).status, 404);
  assert.equal((await call('PUT', `/api/pets/${pet._id}`, { token: otherToken, body: { name: 'Stolen' } })).status, 404);
  assert.equal((await call('DELETE', `/api/pets/${pet._id}`, { token: otherToken })).status, 404);
  assert.equal((await call('GET', `/api/pets/${pet._id}`, { token: ownerToken })).status, 200);

  const updated = await call('PUT', `/api/pets/${pet._id}`, { token: ownerToken, body: { name: 'Milo Updated', weight: 8.5 } });
  assert.equal(updated.status, 200, JSON.stringify(updated.data));
  assert.equal(updated.data.pet.name, 'Milo Updated');
  assert.equal(Number(updated.data.pet.weight), 8.5);
  assert.equal((await call('GET', `/api/pets/not-an-object-id`, { token: ownerToken })).status, 400);
  assert.equal((await call('POST', '/api/pets', { token: ownerToken, body: { name: '', species: 'Dragon' } })).status, 400);
  assert.equal((await call('DELETE', `/api/pets/${pet._id}`, { token: ownerToken })).status, 200);
  assert.equal((await call('GET', `/api/pets/${pet._id}`, { token: ownerToken })).status, 404);
});
