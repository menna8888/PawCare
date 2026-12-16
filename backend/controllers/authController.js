const jwt = require('jsonwebtoken');
const User = require('../models/User');

function signToken(userId) {
    return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    });
}

// Same rules as js/auth.js, enforced on the server too.
function passwordError(password) {
    if (typeof password !== 'string' || password.length < 6) return 'Password must be at least 6 characters long.';
    if (!/[A-Z]/.test(password)) return 'Password must include at least one capital letter.';
    if (!/[0-9]/.test(password)) return 'Password must include at least one number.';
    if (!/[^A-Za-z0-9]/.test(password)) return 'Password must include at least one special character.';
    return '';
}

function sanitizeUser(user) {
    return {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        createdAt: user.createdAt
    };
}

// POST /api/auth/signup
async function signup(req, res) {
    try {
        const { name, email, password, phone, address } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Name, email, and password are required' });
        }

        const pwError = passwordError(password);
        if (pwError) {
            return res.status(400).json({ message: pwError });
        }

        const normalizedEmail = String(email).toLowerCase().trim();
        const existing = await User.findOne({ email: normalizedEmail });
        if (existing) {
            return res.status(409).json({ message: 'An account with this email already exists' });
        }

        const user = await User.create({
            name: String(name).trim(),
            email: normalizedEmail,
            password,
            phone: phone ? String(phone).trim() : '',
            address: address ? String(address).trim() : ''
        });

        const token = signToken(user._id);
        return res.status(201).json({
            message: 'Account created successfully',
            token,
            user: sanitizeUser(user)
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ message: 'An account with this email already exists' });
        }
        if (err.name === 'ValidationError') {
            return res.status(400).json({ message: Object.values(err.errors).map((e) => e.message).join('. ') });
        }
        return res.status(500).json({ message: 'Server error during signup' });
    }
}

// POST /api/auth/login
async function login(req, res) {
    try {
        const { email, password } = req.body;

        if (!email || !password || typeof password !== 'string') {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const normalizedEmail = String(email).toLowerCase().trim();
        const user = await User.findOne({ email: normalizedEmail });
        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const isMatch = await user.matchPassword(password);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const token = signToken(user._id);
        return res.status(200).json({
            message: 'Logged in successfully',
            token,
            user: sanitizeUser(user)
        });
    } catch (err) {
        return res.status(500).json({ message: 'Server error during login' });
    }
}

// POST /api/auth/logout
async function logout(_req, res) {
    return res.status(200).json({ message: 'Logged out successfully' });
}

// GET /api/auth/me
async function getMe(req, res) {
    return res.status(200).json({ user: sanitizeUser(req.user) });
}

module.exports = { signup, login, logout, getMe };