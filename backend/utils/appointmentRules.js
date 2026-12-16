// Pure booking rules (no database): easy to test, shared by the model and controller.
const SLOTS = ['09:00', '10:00', '11:00', '12:00', '13:30', '14:30', '16:00', '17:00']; // same as the frontend
const GROOMERS = ['Nour Hassan', 'Omar Said', 'Mariam Adel'];
const STATUSES = ['pending', 'confirmed', 'done', 'cancelled']; // same words My Appointments uses
const ACTIVE_STATUSES = ['pending', 'confirmed'];                // these block a slot
const PAYMENTS = ['At the salon', 'Online'];
const MAX_DAYS_AHEAD = 60;

const pad = (n) => String(n).padStart(2, '0');
const isoLocal = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// "2026-12-20" -> true only for a real calendar day (rejects 2026-02-31, 2026-13-01 ...)
function isRealDate(str) {
    if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
    const [y, m, d] = str.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

// Returns '' when the date+time can be booked, otherwise a message for a 400 response.
function checkDateTime(date, time, now = new Date()) {
    if (!isRealDate(date)) return 'Appointment date must be a real date in the format YYYY-MM-DD';
    if (typeof time !== 'string' || !SLOTS.includes(time)) return `Appointment time must be one of: ${SLOTS.join(', ')}`;

    const max = new Date(now);
    max.setDate(max.getDate() + MAX_DAYS_AHEAD);
    if (date < isoLocal(now)) return 'Appointment date cannot be in the past';
    if (date > isoLocal(max)) return `You can only book up to ${MAX_DAYS_AHEAD} days ahead`;

    const [h, m] = time.split(':').map(Number);
    const start = new Date(`${date}T00:00:00`);
    start.setHours(h, m, 0, 0);
    if (start <= now) return 'That time has already passed. Choose a later time';
    return '';
}

// Picks the first groomer with no active booking in that slot.
function firstFreeGroomer(busyGroomers) {
    return GROOMERS.find((g) => !busyGroomers.includes(g)) || null;
}

module.exports = { SLOTS, GROOMERS, STATUSES, ACTIVE_STATUSES, PAYMENTS, MAX_DAYS_AHEAD, isRealDate, checkDateTime, firstFreeGroomer, isoLocal };
