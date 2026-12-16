// Member 6: route صغير بتسأله صفحة manage-services.html: "هل المستخدم الحالي Admin؟"
// GET /api/admin/check  ->  200 لو Admin | 401 لو مش مسجل دخول | 403 لو مستخدم عادي
const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');

const router = express.Router();

router.get('/check', protect, adminOnly, (_req, res) => {
    res.status(200).json({ admin: true });
});

module.exports = router;
