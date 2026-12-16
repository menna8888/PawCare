// Member 7 integration tests (plus Member 4 booking setup). Requires MongoDB + API.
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
  const email = `${label}_${Date.now()}_${Math.random().toString(36).slice(2)}@test.com`;
  const r = await call('POST', '/api/auth/signup', { body: { name: label, email, password: 'Test@1234' } });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return { email, token: r.data.token };
}
function dateAfter(days) { const d = new Date(); d.setDate(d.getDate()+days); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }

test('Member 7: appointment ownership, retrieval, reschedule, status permissions and cancellation', async () => {
  const owner = await signup('AppointmentOwner');
  const other = await signup('AppointmentOther');
  // Exercise login as a distinct step in the required user journey.
  const login = await call('POST', '/api/auth/login', { body: { email: owner.email, password: 'Test@1234' } });
  assert.equal(login.status, 200, JSON.stringify(login.data));
  const ownerToken = login.data.token;
  const otherToken = other.token;
  const petResult = await call('POST', '/api/pets', { token: ownerToken, body: { name: 'Luna', species: 'Cat', breed: 'Persian' } });
  assert.equal(petResult.status, 201, JSON.stringify(petResult.data));
  const petId = petResult.data.pet._id;
  const servicesResult = await call('GET', '/api/services?available=true');
  assert.equal(servicesResult.status, 200);
  const services = Array.isArray(servicesResult.data) ? servicesResult.data : servicesResult.data.services || [];
  assert.ok(services.length, 'Run npm run seed before API tests');

  const booked = await call('POST', '/api/appointments', { token: ownerToken, body: { pet: petId, service: services[0]._id, appointmentDate: dateAfter(10), appointmentTime: '09:00', notes: 'API test booking' } });
  assert.equal(booked.status, 201, JSON.stringify(booked.data));
  const appointment = booked.data.appointment;
  const id = appointment._id;
  assert.ok(id);

  const list = await call('GET', '/api/appointments', { token: ownerToken });
  assert.equal(list.status, 200);
  assert.ok(list.data.appointments.some(a => a._id === id));
  assert.equal((await call('GET', `/api/appointments/${id}`, { token: ownerToken })).status, 200);

  assert.equal((await call('GET', `/api/appointments/${id}`, { token: otherToken })).status, 404);
  assert.equal((await call('PUT', `/api/appointments/${id}`, { token: otherToken, body: { notes: 'unauthorized' } })).status, 404);
  assert.equal((await call('DELETE', `/api/appointments/${id}`, { token: otherToken })).status, 404);

  const statusAttempt = await call('PUT', `/api/appointments/${id}`, { token: ownerToken, body: { status: 'confirmed' } });
  assert.equal(statusAttempt.status, 403, JSON.stringify(statusAttempt.data));
  const notesUpdate = await call('PUT', `/api/appointments/${id}`, { token: ownerToken, body: { notes: 'Updated notes', payment: 'Online' } });
  assert.equal(notesUpdate.status, 200, JSON.stringify(notesUpdate.data));
  assert.equal(notesUpdate.data.appointment.notes, 'Updated notes');
  assert.equal(notesUpdate.data.appointment.status, 'pending');

  const newDate = dateAfter(11);
  const rescheduled = await call('PUT', `/api/appointments/${id}`, { token: ownerToken, body: { appointmentDate: newDate, appointmentTime: '10:00' } });
  assert.equal(rescheduled.status, 200, JSON.stringify(rescheduled.data));
  assert.equal(rescheduled.data.appointment.appointmentDate, newDate);
  assert.equal(rescheduled.data.appointment.status, 'pending');
  assert.equal((await call('PUT', `/api/appointments/not-an-id`, { token: ownerToken, body: { notes: 'bad id' } })).status, 400);

  const cancelled = await call('DELETE', `/api/appointments/${id}`, { token: ownerToken });
  assert.equal(cancelled.status, 200, JSON.stringify(cancelled.data));
  assert.equal(cancelled.data.appointment.status, 'cancelled');
  const after = await call('GET', `/api/appointments/${id}`, { token: ownerToken });
  assert.equal(after.status, 200);
  assert.equal(after.data.appointment.status, 'cancelled');
});
