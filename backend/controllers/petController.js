const mongoose = require('mongoose');
const Pet = require('../models/Pet');

const ALLOWED_FIELDS = ['name', 'species', 'breed', 'gender', 'birth', 'weight', 'vaccine', 'notes'];

function isValidDate(value) {
    if (value === '' || value === null || value === undefined) return true;
    return !Number.isNaN(new Date(value).getTime());
}

function validatePetInput(body, partial = false) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) return 'A valid request body is required.';
    const keys = Object.keys(body);
    if (keys.some((key) => !ALLOWED_FIELDS.includes(key))) return 'Request contains unsupported fields.';
    if (!partial && (!String(body.name || '').trim() || !body.species)) return 'Name and species are required.';
    if (body.name !== undefined && (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 30)) {
        return 'Name must contain 1–30 characters.';
    }
    if (body.species !== undefined && !['Dog', 'Cat', 'Other'].includes(body.species)) return 'Species must be Dog, Cat, or Other.';
    if (body.gender !== undefined && !['Male', 'Female'].includes(body.gender)) return 'Gender must be Male or Female.';
    if (body.breed !== undefined && (typeof body.breed !== 'string' || body.breed.length > 40)) return 'Breed must be 40 characters or fewer.';
    if (body.notes !== undefined && (typeof body.notes !== 'string' || body.notes.length > 200)) return 'Notes must be 200 characters or fewer.';
    for (const field of ['birth', 'vaccine']) {
        if (body[field] !== undefined && !isValidDate(body[field])) return `${field} must be a valid date.`;
        if (body[field] && new Date(body[field]) > new Date()) return `${field} cannot be in the future.`;
    }
    if (body.weight !== undefined && body.weight !== '' && body.weight !== null) {
        const weight = Number(body.weight);
        if (!Number.isFinite(weight) || weight < 0.1 || weight > 120) return 'Weight must be between 0.1 and 120 kg.';
    }
    return '';
}

function normalizeDatesAndNumbers(input) {
    const out = {};
    for (const key of ALLOWED_FIELDS) {
        if (!Object.prototype.hasOwnProperty.call(input, key)) continue;
        let value = input[key];
        if (['birth', 'vaccine'].includes(key)) value = value ? new Date(value) : null;
        if (key === 'weight') value = value === '' || value === null ? null : Number(value);
        if (typeof value === 'string' && ['name', 'breed', 'notes'].includes(key)) value = value.trim();
        out[key] = value;
    }
    return out;
}

// GET /api/pets — only the authenticated user's pets
async function getMyPets(req, res) {
    try {
        const pets = await Pet.find({ owner: req.user._id }).sort({ createdAt: -1 });
        return res.status(200).json({ count: pets.length, pets });
    } catch (_err) {
        return res.status(500).json({ message: 'Could not retrieve pets.' });
    }
}

// GET /api/pets/:id — a pet owned by the authenticated user
async function getPetById(req, res) {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid pet ID.' });
    try {
        const pet = await Pet.findOne({ _id: req.params.id, owner: req.user._id });
        if (!pet) return res.status(404).json({ message: 'Pet not found.' });
        return res.status(200).json({ pet });
    } catch (_err) {
        return res.status(500).json({ message: 'Could not retrieve pet.' });
    }
}

// POST /api/pets — owner is always taken from the verified token
async function createPet(req, res) {
    const error = validatePetInput(req.body);
    if (error) return res.status(400).json({ message: error });
    try {
        const pet = await Pet.create({ ...normalizeDatesAndNumbers(req.body), owner: req.user._id });
        return res.status(201).json({ message: 'Pet created successfully.', pet });
    } catch (err) {
        if (err.name === 'ValidationError' || err.name === 'CastError') return res.status(400).json({ message: err.message });
        return res.status(500).json({ message: 'Could not create pet.' });
    }
}

// PUT /api/pets/:id — ownership is part of the database query
async function updatePet(req, res) {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid pet ID.' });
    const error = validatePetInput(req.body, true);
    if (error) return res.status(400).json({ message: error });
    if (!Object.keys(req.body || {}).length) return res.status(400).json({ message: 'At least one field is required to update a pet.' });
    try {
        const pet = await Pet.findOneAndUpdate(
            { _id: req.params.id, owner: req.user._id },
            { $set: normalizeDatesAndNumbers(req.body) },
            { new: true, runValidators: true }
        );
        if (!pet) return res.status(404).json({ message: 'Pet not found.' });
        return res.status(200).json({ message: 'Pet updated successfully.', pet });
    } catch (err) {
        if (err.name === 'ValidationError' || err.name === 'CastError') return res.status(400).json({ message: err.message });
        return res.status(500).json({ message: 'Could not update pet.' });
    }
}

// DELETE /api/pets/:id — a user cannot delete another user's pet
async function deletePet(req, res) {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid pet ID.' });
    try {
        const pet = await Pet.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
        if (!pet) return res.status(404).json({ message: 'Pet not found.' });
        return res.status(200).json({ message: 'Pet deleted successfully.' });
    } catch (_err) {
        return res.status(500).json({ message: 'Could not delete pet.' });
    }
}

module.exports = { getMyPets, getPetById, createPet, updatePet, deletePet };
