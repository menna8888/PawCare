const mongoose = require('mongoose');

// Categories the landing page and the services pages filter by.
const CATEGORIES = ['Grooming', 'Bathing', 'Trimming', 'Nail Care', 'Health Care', 'Spa'];

// Defence in depth against stored XSS: text fields can never contain HTML tags.
// (The frontend ALSO escapes everything it prints.)
const noHtml = {
    validator: (v) => !/[<>]/.test(v),
    message: 'Text must not contain < or >'
};

// Images are either a local path under assets/images/ or a plain http(s) link.
// This blocks javascript:, data:, file: and path traversal (..).
const imageOk = {
    validator: (v) => !v.includes('..') && /^(assets\/images\/[\w\-./]+|https?:\/\/[^\s"'<>]+)$/i.test(v),
    message: 'Image must be a path like assets/images/svc1.jpg or an http(s) link'
};

const serviceSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Service name is required'],
            unique: true,
            trim: true,
            maxlength: [80, 'Service name must be 80 characters or less'],
            validate: noHtml
        },
        category: {
            type: String,
            required: [true, 'Category is required'],
            enum: { values: CATEGORIES, message: `Category must be one of: ${CATEGORIES.join(', ')}` }
        },
        description: {
            type: String,
            required: [true, 'Description is required'],
            trim: true,
            maxlength: [600, 'Description must be 600 characters or less'],
            validate: noHtml
        },
        price: {
            type: Number,
            required: [true, 'Price is required'],
            min: [0, 'Price cannot be negative'],
            max: [100000, 'Price is too high']
        },
        // Minutes
        duration: {
            type: Number,
            required: [true, 'Duration (in minutes) is required'],
            min: [5, 'Duration must be at least 5 minutes'],
            max: [480, 'Duration must be 8 hours or less']
        },
        image: {
            type: String,
            trim: true,
            maxlength: [300, 'Image link is too long'],
            validate: imageOk,
            default: 'assets/images/svc1.jpg'
        },
        available: {
            type: Boolean,
            default: true
        },
        // Shown as a card / slide on the landing page (one per main category).
        featured: {
            type: Boolean,
            default: false
        }
    },
    { timestamps: true }
);

serviceSchema.index({ category: 1 });

const Service = mongoose.model('Service', serviceSchema);
Service.CATEGORIES = CATEGORIES;
module.exports = Service;
