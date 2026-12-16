// Member 5: /api/users/*  - every route needs a logged-in user (Member 1's `protect`).
// In server.js (Member 1):  app.use('/api/users', require('./routes/userRoutes'));
const express = require('express');
const { getMe, updateMe, changePassword, deleteMe } = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/me').get(getMe).put(updateMe).delete(deleteMe);
router.put('/me/password', changePassword);

module.exports = router;
