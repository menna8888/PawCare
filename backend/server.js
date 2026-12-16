require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const serviceRoutes = require('./routes/serviceRoutes'); // Member 2
const petRoutes = require('./routes/petRoutes'); // Member 3

// Refuse to start with a missing/weak JWT secret (anyone could forge tokens otherwise)
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
    console.error('JWT_SECRET is missing or too short (use at least 16 characters, ideally 32+) in .env');
    process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 5000;

app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false })); // security headers (CSP off: pages use inline scripts + Google Fonts)
// The frontend is served by this same server, so cross-origin access is OFF unless CORS_ORIGIN is set.
app.use(cors({ origin: process.env.CORS_ORIGIN || false }));
app.use(express.json({ limit: '10kb' }));

// Slow down brute-force / abuse
const apiLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 600, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many requests, please try again later' } });
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many login attempts, please try again in 15 minutes' } });
app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/signup', authLimiter);

// Serve the frontend/ folder (HTML, CSS, JS, images)
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Auth API routes
app.use('/api/auth', authRoutes);

// User profile API (Member 5)
app.use('/api/users', require('./routes/userRoutes'));

// Services API (Member 2)
app.use('/api/services', serviceRoutes);

// Pets API (Member 3)
app.use('/api/pets', petRoutes);

// Appointments API (Member 4 creates bookings; Member 7 can extend it)
app.use('/api/appointments', require('./routes/appointmentRoutes'));

// Admin check used by the services pages (Member 6)
app.use('/api/admin', require('./routes/adminRoutes'));

// Health check
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
});

// Unknown API route -> JSON 404 (instead of an HTML page)
app.use('/api', (_req, res) => {
    res.status(404).json({ message: 'API route not found' });
});

// Bad JSON bodies and any other error -> JSON
app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
        return res.status(400).json({ message: 'Invalid JSON in request body' });
    }
    if (err.type === 'entity.too.large') {
        return res.status(413).json({ message: 'Request body is too large' });
    }
    console.error(err);
    res.status(err.status || 500).json({ message: 'Server error' });
});

connectDB()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`PawCare server running on http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('Failed to connect to MongoDB:', err.message);
        process.exit(1);
    });