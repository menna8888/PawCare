// Member 5: user profile & account.
// Uses the User model created by Member 1 (models/User.js) - no second model is created here.
// Every handler works ONLY on req.user (set by Member 1's `protect` middleware from the JWT),
// never on an id coming from the URL or the body, so a user can only ever touch their own account.
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');

const PHONE_RE = /^[+()\d\s-]{7,20}$/;
const UNSAFE_TEXT = /[<>]/;

const currentId = (req) => String((req.user && (req.user._id || req.user.id)) || '');

// Only these fields are ever sent to the browser (never the password hash).
function publicUser(u) {
    return {
        _id: u._id,
        name: u.name,
        email: u.email,
        phone: u.phone || '',
        address: u.address || '',
        createdAt: u.createdAt
    };
}

function passwordProblem(pw) {
    if (typeof pw !== 'string') return 'Password must be text';
    if (pw.length < 6) return 'Password must be at least 6 characters';
    if (pw.length > 72) return 'Password must be at most 72 characters';
    if (!/[A-Z]/.test(pw)) return 'Password needs at least one capital letter (A-Z)';
    if (!/\d/.test(pw)) return 'Password needs at least one number (0-9)';
    if (!/[^A-Za-z0-9]/.test(pw)) return 'Password needs at least one symbol';
    return null;
}

// GET /api/users/me
exports.getMe = async (req, res, next) => {
    try {
        const user = await User.findById(currentId(req));
        if (!user) return res.status(404).json({ message: 'Account not found' });
        res.status(200).json({ user: publicUser(user) });
    } catch (err) { next(err); }
};

// PUT /api/users/me   body: { name?, phone?, address? }   (email and password cannot be changed here)
exports.updateMe = async (req, res, next) => {
    try {
        const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
        const changes = {};
        const errors = [];

        if (body.name !== undefined) {
            const name = typeof body.name === 'string' ? body.name.trim() : '';
            if (!name) errors.push('Name is required');
            else if (name.length > 60) errors.push('Name must be at most 60 characters');
            else if (UNSAFE_TEXT.test(name)) errors.push('Name cannot contain < or >');
            else changes.name = name;
        }
        if (body.phone !== undefined) {
            const phone = typeof body.phone === 'string' ? body.phone.trim() : null;
            if (phone === null) errors.push('Phone must be text');
            else if (phone && !PHONE_RE.test(phone)) errors.push('Please enter a valid phone number');
            else changes.phone = phone;
        }
        if (body.address !== undefined) {
            const address = typeof body.address === 'string' ? body.address.trim() : null;
            if (address === null) errors.push('Address must be text');
            else if (address.length > 200) errors.push('Address must be at most 200 characters');
            else if (UNSAFE_TEXT.test(address)) errors.push('Address cannot contain < or >');
            else changes.address = address;
        }

        if (errors.length) return res.status(400).json({ message: errors[0], errors });
        if (!Object.keys(changes).length) return res.status(400).json({ message: 'Nothing to update: send name, phone or address' });

        const user = await User.findById(currentId(req));
        if (!user) return res.status(404).json({ message: 'Account not found' });
        Object.assign(user, changes);
        await user.save();
        res.status(200).json({ message: 'Profile updated', user: publicUser(user) });
    } catch (err) {
        if (err && err.name === 'ValidationError') return res.status(400).json({ message: Object.values(err.errors)[0].message });
        next(err);
    }
};

// PUT /api/users/me/password   body: { currentPassword, newPassword }
exports.changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body || {};
        if (typeof currentPassword !== 'string' || !currentPassword) return res.status(400).json({ message: 'Current password is required' });
        const problem = passwordProblem(newPassword);
        if (problem) return res.status(400).json({ message: problem });
        if (newPassword === currentPassword) return res.status(400).json({ message: 'Choose a password different from your current one' });

        const user = await User.findById(currentId(req)).select('+password');
        if (!user) return res.status(404).json({ message: 'Account not found' });
        if (!(await bcrypt.compare(currentPassword, user.password))) {
            return res.status(401).json({ message: 'Your current password is incorrect' });
        }
        user.password = newPassword; // hashed by the User model's pre-save hook (Member 1)
        await user.save();
        res.status(200).json({ message: 'Password updated' });
    } catch (err) { next(err); }
};

// DELETE /api/users/me   body: { password }   - removes the account and the user's own pets / appointments
exports.deleteMe = async (req, res, next) => {
    try {
        const { password } = req.body || {};
        if (typeof password !== 'string' || !password) return res.status(400).json({ message: 'Password is required to delete your account' });

        const user = await User.findById(currentId(req)).select('+password');
        if (!user) return res.status(404).json({ message: 'Account not found' });
        if (!(await bcrypt.compare(password, user.password))) return res.status(401).json({ message: 'Incorrect password' });

        // Pets / Appointments belong to other members: clean them up only if their models exist.
        for (const name of ['Appointment', 'Pet']) {
            if (mongoose.models[name]) await mongoose.models[name].deleteMany({ owner: user._id });
        }
        await User.deleteOne({ _id: user._id });
        res.status(200).json({ message: 'Account deleted' });
    } catch (err) { next(err); }
};
