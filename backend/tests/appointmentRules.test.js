// Member 4: tests for the booking rules (no server or database needed).
//   cd backend && node --test tests/appointmentRules.test.js
const test = require('node:test');
const assert = require('node:assert');
const rules = require('../utils/appointmentRules');

const NOW = new Date(2026, 11, 16, 12, 0, 0); // 16 Dec 2026, 12:00 local
const ok = (d, t) => assert.strictEqual(rules.checkDateTime(d, t, NOW), '');
const bad = (d, t, re) => assert.match(rules.checkDateTime(d, t, NOW), re);

test('accepts a future slot', () => { ok('2026-12-17', '10:00'); ok('2026-12-16', '16:00'); });
test('rejects malformed or impossible dates', () => {
    bad('17-12-2026', '10:00', /YYYY-MM-DD/);
    bad('2026-02-31', '10:00', /real date/);
    bad('2026-13-01', '10:00', /real date/);
    bad(undefined, '10:00', /real date/);
    bad({ $gt: '' }, '10:00', /real date/);
});
test('rejects times that are not a slot', () => { bad('2026-12-17', '10:30', /one of/); bad('2026-12-17', undefined, /one of/); });
test('rejects the past', () => { bad('2026-12-15', '10:00', /past/); bad('2026-12-16', '09:00', /passed/); });
test('rejects more than 60 days ahead', () => { ok('2027-02-14', '10:00'); bad('2027-02-15', '10:00', /60 days/); });
test('picks the first free groomer', () => {
    assert.strictEqual(rules.firstFreeGroomer([]), 'Nour Hassan');
    assert.strictEqual(rules.firstFreeGroomer(['Nour Hassan']), 'Omar Said');
    assert.strictEqual(rules.firstFreeGroomer(rules.GROOMERS), null);
});
