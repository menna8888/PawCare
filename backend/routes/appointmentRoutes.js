const express = require('express');
const { createAppointment, getAvailability, getMyAppointments, getAppointmentById, updateAppointment, cancelAppointment } = require('../controllers/appointmentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// Every appointment route needs a logged-in user.
router.use(protect);

// Member 4
router.get('/availability', getAvailability);   // must stay ABOVE '/:id' routes
router.post('/', createAppointment);

// Member 7: user-owned appointment management. Keep /availability above /:id.
router.get('/', getMyAppointments);
router.get('/:id', getAppointmentById);
router.put('/:id', updateAppointment);
router.delete('/:id', cancelAppointment);

module.exports = router;
