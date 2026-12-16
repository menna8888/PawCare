const express = require('express');
const {
    getServices,
    getServiceById,
    createService,
    updateService,
    deleteService
} = require('../controllers/serviceController');
const { protect } = require('../middleware/authMiddleware');
const { adminOnly } = require('../middleware/adminMiddleware');                                  // Member 6
const { validateServiceId, validateServiceBody } = require('../middleware/validateService');     // Member 6

const router = express.Router();

// Anyone can browse services.
router.get('/', getServices);
router.get('/:id', validateServiceId, getServiceById);

// Only logged-in admins can change them.
router.post('/', protect, adminOnly, validateServiceBody(false), createService);
router.put('/:id', protect, adminOnly, validateServiceId, validateServiceBody(true), updateService);
router.delete('/:id', protect, adminOnly, validateServiceId, deleteService);

module.exports = router;
