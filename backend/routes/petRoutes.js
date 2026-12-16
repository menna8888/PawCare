const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { getMyPets, getPetById, createPet, updatePet, deletePet } = require('../controllers/petController');

const router = express.Router();

// Every Pet endpoint requires a valid JWT.
router.use(protect);
router.route('/')
    .get(getMyPets)
    .post(createPet);
router.route('/:id')
    .get(getPetById)
    .put(updatePet)
    .delete(deletePet);

module.exports = router;
