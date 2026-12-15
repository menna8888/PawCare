// Use AFTER `protect`. Only admins may add / edit / delete services.
// Admins = the emails listed in ADMIN_EMAILS (comma separated) in .env.
// SECURE BY DEFAULT: if ADMIN_EMAILS is empty nobody can change services,
// because signup is open to everyone and "any logged-in user" would mean "anyone".
function adminOnly(req, res, next) {
    const admins = (process.env.ADMIN_EMAILS || '')
        .split(',')
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean);

    // req.user comes from the database (see protect), not from the token payload.
    if (!admins.includes(String(req.user.email).toLowerCase())) {
        return res.status(403).json({ message: 'Only admins can manage services' });
    }
    next();
}

module.exports = { adminOnly };
