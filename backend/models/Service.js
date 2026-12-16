const mongoose = require('mongoose');

// Defence in depth against stored XSS: text fields can never contain HTML tags.
// (The frontend ALSO escapes everything it prints.)
const noHtml = {
    validator: (v) => !/[<>]/.test(v),
    message: 'Text must not contain < or >'
};

// Images: a file name (svc1.jpg), a path under assets/images/, or a plain http(s) link.
// This blocks javascript:, data:, file: and path traversal (..).
const imageOk = {
    validator: (v) =>
        !v.includes('..') &&
        /^([\w\-]+\.(jpe?g|png|webp|gif|svg)|assets\/images\/[\w\-./]+|https?:\/\/[^\s"'<>]+)$/i.test(v),
    message: 'Image must be a file name (svc1.jpg), a path like assets/images/svc1.jpg, or an http(s) link'
};

const DEFAULT_IMAGE = 'assets/images/svc1.jpg';

const serviceSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Service name is required'],
            unique: true,
            trim: true,
            minlength: [2, 'Service name must be at least 2 characters'],
            maxlength: [80, 'Service name must be 80 characters or less'],
            validate: noHtml
        },
        // Free text (e.g. Grooming, Bathing, Spa...) so the admin can add new categories.
        category: {
            type: String,
            required: [true, 'Category is required'],
            trim: true,
            maxlength: [50, 'Category must be 50 characters or less'],
            validate: noHtml
        },
        description: {
            type: String,
            required: [true, 'Description is required'],
            trim: true,
            maxlength: [1000, 'Description must be 1000 characters or less'],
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
            max: [600, 'Duration must be 10 hours or less']
        },
        image: {
            type: String,
            trim: true,
            maxlength: [300, 'Image link is too long'],
            // an empty value means "use the default picture"
            set: (v) => (typeof v === 'string' && v.trim() === '' ? DEFAULT_IMAGE : v),
            validate: imageOk,
            default: DEFAULT_IMAGE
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

module.exports = mongoose.model('Service', serviceSchema);
