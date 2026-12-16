const mongoose = require('mongoose');
const { SLOTS, GROOMERS, STATUSES, PAYMENTS } = require('../utils/appointmentRules');

const noHtml = { validator: (v) => !/[<>]/.test(v), message: 'Text must not contain < or >' };

// Member 4 owns creation. Member 7 adds read / update / cancel on top of this model.
const appointmentSchema = new mongoose.Schema(
    {
        owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
        pet: { type: mongoose.Schema.Types.ObjectId, ref: 'Pet', required: true },
        service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
        // Plain strings on purpose ("2026-12-20", "10:00"): no time-zone surprises.
        appointmentDate: { type: String, required: [true, 'Appointment date is required'], match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'] },
        appointmentTime: { type: String, required: [true, 'Appointment time is required'], enum: { values: SLOTS, message: 'Choose one of the available time slots' } },
        groomer: { type: String, required: [true, 'Groomer is required'], enum: { values: GROOMERS, message: 'Unknown groomer' } },
        status: { type: String, enum: STATUSES, default: 'pending' },
        payment: { type: String, enum: PAYMENTS, default: 'At the salon' },
        notes: { type: String, trim: true, maxlength: [200, 'Notes must be 200 characters or less'], default: '', validate: noHtml }
    },
    { timestamps: true }
);

appointmentSchema.index({ appointmentDate: 1, appointmentTime: 1, groomer: 1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
