const mongoose = require('mongoose');
const Service = require('../models/Service');

// Fields a client is allowed to set (everything else in the body is ignored).
const FIELDS = ['name', 'category', 'description', 'price', 'duration', 'image', 'available', 'featured'];

const pick = (body) => {
    const out = {};
    FIELDS.forEach((f) => {
        if (body && body[f] !== undefined) out[f] = body[f];
    });
    return out;
};

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const parseBool = (v) => (v === 'true' || v === true ? true : v === 'false' || v === false ? false : undefined);

// Turns Mongoose / MongoDB errors into the right HTTP status + a clear message.
function handleError(res, err, fallback) {
    if (err.name === 'ValidationError') {
        const message = Object.values(err.errors).map((e) => e.message).join('. ');
        return res.status(400).json({ message });
    }
    if (err.name === 'CastError') {
        return res.status(400).json({ message: `Invalid value for "${err.path}"` });
    }
    if (err.code === 11000) {
        return res.status(409).json({ message: 'A service with this name already exists' });
    }
    console.error(fallback, err);
    return res.status(500).json({ message: fallback });
}

function checkId(req, res) {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        res.status(400).json({ message: 'Invalid service id' });
        return false;
    }
    return true;
}

// GET /api/services
//   ?category=Grooming  &available=true  &featured=true  &q=bath
//   &minPrice=100 &maxPrice=400  &sort=price|-price|name|-name  &limit=4
async function getServices(req, res) {
    try {
        const { category, available, featured, q, minPrice, maxPrice, sort, limit } = req.query;
        const filter = {};

        if (category) {
            const match = Service.CATEGORIES.find((c) => c.toLowerCase() === String(category).toLowerCase());
            if (!match) {
                return res.status(400).json({ message: `Unknown category. Use one of: ${Service.CATEGORIES.join(', ')}` });
            }
            filter.category = match;
        }

        for (const [key, value] of [['available', available], ['featured', featured]]) {
            if (value !== undefined) {
                const b = parseBool(value);
                if (b === undefined) return res.status(400).json({ message: `"${key}" must be true or false` });
                filter[key] = b;
            }
        }

        if (q) {
            const text = String(q).trim().slice(0, 50); // short + escaped = no regex tricks
            if (text) filter.name = { $regex: escapeRegex(text), $options: 'i' };
        }

        if (minPrice !== undefined || maxPrice !== undefined) {
            filter.price = {};
            if (minPrice !== undefined) {
                if (minPrice === '' || Number.isNaN(Number(minPrice))) return res.status(400).json({ message: '"minPrice" must be a number' });
                filter.price.$gte = Number(minPrice);
            }
            if (maxPrice !== undefined) {
                if (maxPrice === '' || Number.isNaN(Number(maxPrice))) return res.status(400).json({ message: '"maxPrice" must be a number' });
                filter.price.$lte = Number(maxPrice);
            }
        }

        // Map + .get(): only these exact keys work ("constructor", "__proto__"... are ignored)
        const sorts = new Map([
            ['price', { price: 1 }], ['-price', { price: -1 }],
            ['name', { name: 1 }], ['-name', { name: -1 }]
        ]);
        let query = Service.find(filter).sort(sorts.get(String(sort)) || { createdAt: 1, _id: 1 });

        if (limit !== undefined) {
            const n = Number(limit);
            if (!Number.isInteger(n) || n < 1) return res.status(400).json({ message: '"limit" must be a positive whole number' });
            query = query.limit(Math.min(n, 100));
        }

        return res.status(200).json(await query);
    } catch (err) {
        return handleError(res, err, 'Server error while loading services');
    }
}

// GET /api/services/:id
async function getServiceById(req, res) {
    if (!checkId(req, res)) return;
    try {
        const service = await Service.findById(req.params.id);
        if (!service) return res.status(404).json({ message: 'Service not found' });
        return res.status(200).json(service);
    } catch (err) {
        return handleError(res, err, 'Server error while loading the service');
    }
}

// POST /api/services
async function createService(req, res) {
    try {
        const data = pick(req.body);
        if (!Object.keys(data).length) {
            return res.status(400).json({ message: 'Request body is empty or missing required fields' });
        }
        const service = await Service.create(data);
        return res.status(201).json(service);
    } catch (err) {
        return handleError(res, err, 'Server error while creating the service');
    }
}

// PUT /api/services/:id
async function updateService(req, res) {
    if (!checkId(req, res)) return;
    try {
        const data = pick(req.body);
        if (!Object.keys(data).length) {
            return res.status(400).json({ message: 'Send at least one field to update' });
        }
        const service = await Service.findByIdAndUpdate(req.params.id, data, {
            new: true,
            runValidators: true
        });
        if (!service) return res.status(404).json({ message: 'Service not found' });
        return res.status(200).json(service);
    } catch (err) {
        return handleError(res, err, 'Server error while updating the service');
    }
}

// DELETE /api/services/:id
async function deleteService(req, res) {
    if (!checkId(req, res)) return;
    try {
        const service = await Service.findByIdAndDelete(req.params.id);
        if (!service) return res.status(404).json({ message: 'Service not found' });
        return res.status(200).json({ message: 'Service deleted', service });
    } catch (err) {
        return handleError(res, err, 'Server error while deleting the service');
    }
}

module.exports = { getServices, getServiceById, createService, updateService, deleteService };
