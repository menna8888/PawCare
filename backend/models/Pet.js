const mongoose = require('mongoose');

const petSchema = new mongoose.Schema({
    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: [true, 'Pet owner is required'],
        index: true
    },
    name: { type: String, required: [true, 'Pet name is required'], trim: true, minlength: 1, maxlength: 30 },
    species: { type: String, required: [true, 'Species is required'], enum: ['Dog', 'Cat', 'Other'] },
    breed: { type: String, trim: true, maxlength: 40, default: '' },
    gender: { type: String, enum: ['Male', 'Female'], default: 'Male' },
    birth: { type: Date, default: null },
    weight: { type: Number, min: 0.1, max: 120, default: null },
    vaccine: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 200, default: '' }
}, { timestamps: true });

petSchema.index({ owner:  1, name: 1 });

module.exports = mongoose.model('Pet', petSchema);
